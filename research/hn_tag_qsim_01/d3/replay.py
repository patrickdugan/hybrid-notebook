"""Regenerate D3 circuits, decode IBM returns, verify the analysis and CSV."""
import csv
import io
import json
import sys

import design as d
from analyze import analyze
from hardware.verify import decode
from run import require


def read(name):
    return json.loads((d.HERE/(name+".json")).read_bytes())


def csv_bytes(analysis, plan):
    out = io.StringIO()
    table = None
    for r,p in zip(analysis["results"],plan["predictions"],strict=True):
        require((p["arm"],p["layout"])==(r["arm"],r["layout"]), "prediction order")
        row = {k:p[k] for k in ("layout","arm","ideal","surrogate")}
        row.update({k:r[k] for k in ("direct","error","decision","sym")})
        row.update(direct_minus_surrogate=r["direct"]-p["surrogate"],
                   direct_minus_ideal=r["direct"]-p["ideal"])
        for field in ("direct_sites","flipped_sites","sym_sites","blocks"):
            row.update({f"{field}_{i}":x for i,x in enumerate(r[field])})
        if table is None:
            table = csv.DictWriter(out,fieldnames=list(row),lineterminator="\n")
            table.writeheader()
        table.writerow(row)
    return out.getvalue().encode()


def main():
    _,rows,_ = d.build(d.target())
    plan, pre, r = read("plan"), read("preflight"), read("receipt")
    require(d.plan(rows)==plan and r["freeze"]=="78266409dfc9137603a6a8767ad14601f4a5d6f3", "freeze")
    require(r["backend"]==pre["backend"]==plan["backend"]=="ibm_fez" and
            r["plan"]==plan["plan"]=="open" and r["status"]=="DONE" and
            r["jobs"]==plan["max_jobs"]==1, "execution mode")
    usage = r["usage"]
    require(usage["unit"]=="resource_units" and usage["status"]=="complete" and
            0<usage["qpu_charge_time_seconds"]<=pre["job_limit_s"]==
            r["max_execution_time_s"]==plan["cap_s"]==d.CAP, "usage")
    counts, durations = {}, {}
    for spec,buf,check in zip(rows,read("measurements"),pre["checks"],strict=True):
        key = spec["key"]
        us = check["target_us"]
        require(key==check["key"] and us>0 and
                durations.setdefault(d.group(spec),us)==us,"ordering or time")
        require(r["shots"]==spec["shots"]==pre["shots"]==d.N, "shot count")
        counts[key] = dict(decode(buf,4,d.N)[0])
    require(counts==read("counts") and len(counts)==96 and
            sum(sum(c.values()) for c in counts.values())==plan["shots"]==294912,"SDK parity")
    estimate = 2+sum((c["target_us"]+pre["rep_delay_us"])*1e-6*d.N for c in pre["checks"])
    require(abs(estimate-pre["model_s"])<1e-9 and
            max(estimate,plan["quick_estimate_s"])<=d.CAP, "budget estimate")
    a = analyze(counts)
    require(a==read("analysis"), "analysis mismatch")
    csv = d.HERE/"comparison.csv"
    data = csv_bytes(a,plan)
    if sys.argv[1:]==["--export"]:
        csv.write_bytes(data)
    require(csv.read_bytes()==data, "comparison mismatch")
    print("Verified 96 circuits, 294912 shots,",len(durations),"timing groups and 4 decisions.")


if __name__=="__main__":
    main()
