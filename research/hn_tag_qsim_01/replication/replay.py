"""Reconstruct all registered quantities from the returned Fez buffers."""
import csv
import io
from collections import Counter
import sys
import design as d
from hardware.verify import decode


def read(name):
    return d.json.loads((d.HERE/(name+".json")).read_bytes())


def main():
    schedule = read("plan")["schedule"]
    d.require(d.plan(d.build(d.compiler.target())[1]) == read("plan"), "circuit drift")
    receipt = read("receipt")
    d.require(receipt["status"] == "DONE" and receipt["plan"] == "open" and
              receipt["backend"] == "ibm_fez" and receipt["jobs"] == 1 and
              0 < receipt["usage"]["qpu_charge_time_seconds"] <= receipt["max_execution_time_s"] == 15
              and receipt["usage"]["status"] == "complete", "job")
    hist = {}
    for spec, buf, chk in zip(schedule, read("measurements"), read("preflight")["checks"], strict=True):
        k = spec["key"]
        d.require(k == chk["key"] and 0 <= chk["l2"] < 1e-10, "native check")
        hist[k] = dict(decode(buf, len(spec["sites"]), spec["shots"])[0])
    d.require(hist == read("counts"), "histogram mismatch")
    a = d.analyze(hist)
    d.require(a == read("analysis"), "registered results")
    print(a["contrasts"])
    outputs = {}
    for name in ["comparison", "sites", "controls"]:
        outputs[name] = io.StringIO()
    writer = csv.writer(outputs["comparison"], lineterminator="\n")
    writer.writerow(["circuit","observable","exact","historical","A","B","A_status","B_status"])
    for orig,x,y in zip(*a["scores"].values(),strict=True):
        writer.writerow([orig["key"], orig["observable"], orig["exact"], orig["estimate"],
                         x["estimate"],y["estimate"], x["status"],y["status"]])
    writer = csv.writer(outputs["sites"],lineterminator="\n")
    writer.writerow(["circuit","logical","physical_A","physical_B","exact","historical","A","B"])
    for key, refs in d.site_refs().items():
        for i, ref in enumerate(refs):
            writer.writerow([key,i,i,i+6,ref,*[r[key][i] for r in a["site_means"].values()]])
    writer = csv.writer(outputs["controls"],lineterminator="\n")
    writer.writerow(["physical","P(1|0)","P(0|1)","predicted_Z_from_0.28","calibration_P(1|0)","calibration_P(0|1)"])
    for i,(z,o,c) in enumerate(zip(*a["controls"], read("calibration"), strict=True)):
        writer.writerow([i,(1-z)/2,(1+o)/2,.64*z+.36*o,c["prob_meas1_prep0"],c["prob_meas0_prep1"]])
    for name, buf in outputs.items():
        p=d.HERE/(name+".csv")
        if sys.argv[1:]==["--export"]:
            p.write_bytes(buf.getvalue().encode())
        d.require(p.read_bytes()==buf.getvalue().encode(),name)
    for arm,rows in a["scores"].items():
        print(arm,Counter(r["status"] for r in rows),sum(abs(r["residual"]) for r in rows)/12)
    print("All 36,864 shots verified.")


if __name__ == "__main__":
    main()
