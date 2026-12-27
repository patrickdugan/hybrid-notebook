"""CPU replay of D1 from the IBM packed buffers, plus lossless CSV views."""
import base64
import csv
import io
import sys
import zlib
from collections import Counter
import design as d
from analyze import analyze, check


def decode(buf, width, shots):
    check(buf["dtype"] == "bool" and buf["shape"] == [shots,width], "shape")
    packed = zlib.decompress(base64.b64decode(buf["data"], validate=True))
    check(len(packed)*8 == width*shots, "packed length")
    data = int.from_bytes(packed,"little")
    mask = (1 << width) - 1
    return Counter(format((data >> (width*i)) & mask,f"0{width}b") for i in range(shots))


def read(name):
    return d.json.loads((d.HERE/(name+".json")).read_bytes())


def table(name, rows):
    stream = io.StringIO()
    writer = csv.DictWriter(stream, fieldnames=list(rows[0]), lineterminator="\n")
    writer.writeheader()
    writer.writerows(rows)
    path = d.HERE/(name+".csv")
    if sys.argv[1:] == ["--export"]:
        path.write_bytes(stream.getvalue().encode())
    check(path.read_bytes()==stream.getvalue().encode(), "table mismatch: "+name)


def main():
    _, specs, _ = d.build(d.target())
    p, pre, r = read("plan"), read("preflight"), read("receipt")
    check(p == d.plan(specs), "design drift")
    check(r["backend"] == p["backend"] == pre["backend"] == "ibm_fez"
          and r["plan"] == "open" and r["jobs"] == 1 and r["status"] == "DONE", "mode")
    check(r["usage"]["status"] == "complete" and r["usage"]["unit"] == "resource_units"
          and 0 < r["usage"]["qpu_charge_time_seconds"] <= r["max_execution_time_s"] ==
          p["cap_s"] == pre["job_limit_s"] == 75, "usage")
    check(p["quick_estimate_s"] <= p["cap_s"] and 0<pre["model_s"]<=p["cap_s"], "time screen")
    hist = {}
    for spec, buf, test in zip(specs, read("measurements"), pre["checks"], strict=True):
        key = spec["key"]
        check(test["key"] == key and test["target_us"] > 0, "preflight")
        check(r["shots"] == pre["shots"] == spec["shots"] == 1024, "shots")
        hist[key] = dict(decode(buf,len(spec["sites"]),spec["shots"]))
    check(len(hist)==140 and sum(sum(v.values()) for v in hist.values())==143360, "coverage")
    check(hist == read("counts"), "SDK count mismatch")
    result = analyze(hist)
    check(result == read("analysis"), "frozen analysis mismatch")
    check(len(result["contrasts"])==62, "family size")
    for name in ("summary","contrasts","spin"):
        table(name,result[name])
    copy_rows = []
    for spec in specs:
        if not spec["mode"].startswith("copy"):
            continue
        key, b = spec["key"], str(spec["bit"])
        counts = Counter()
        for s, num in hist[key].items():
            counts[(s[-1] != b, s[-2] != b)] += num
        copy_rows.append(dict(key=key, correct=counts[False,False], target_only=counts[True,False],
                              reporter_only=counts[False,True], both=counts[True,True]))
    table("joint",copy_rows)
    print("Verified 140 circuits, 143360 shots and 62 contrasts.",
          Counter(row["direction"] for row in result["contrasts"]))


if __name__ == "__main__":
    main()
