"""Regenerate D4 circuits, decode IBM returns, verify the analysis and CSV."""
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
        require((p["cell"],p["layout"])==(r["cell"],r["layout"]), "prediction order")
        row = dict(p)
        row.update({k:r[k] for k in ("value","error","lower","upper","decision")})
        for field in ("d3","surrogate","ideal"):
            row["value_minus_"+field] = r["value"]-p[field]
        for field in ("sites","part0","part1","blocks"):
            row.update({f"{field}_{i}":x for i,x in enumerate(r[field])})
        if table is None:
            table = csv.DictWriter(out,fieldnames=list(row),lineterminator="\n")
            table.writeheader()
        table.writerow(row)
    return out.getvalue().encode()


def main():
    _,rows,_ = d.build(d.target())
    plan, pre, r = read("plan"), read("preflight"), read("receipt")
    require(d.plan(rows)==plan and r["freeze"]=="932e02cf310c61b7d1f78d1bffe78e8fc9b28199", "freeze")
    require(r["backend"]==pre["backend"]==plan["backend"]=="ibm_fez" and
            r["plan"]==plan["plan"]=="open" and r["status"]=="DONE" and not r["dd"] and not r["twirling"] and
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
    require(counts==read("counts") and len(counts)==112 and
            sum(sum(c.values()) for c in counts.values())==plan["shots"]==344064,"SDK parity")
    estimate = 2+sum((c["target_us"]+pre["rep_delay_us"])*1e-6*d.N for c in pre["checks"])
    require(abs(estimate-pre["model_s"])<1e-9 and
            max(estimate,plan["quick_estimate_s"])<=d.CAP, "budget estimate")
    a = analyze(counts)
    require(a==read("analysis"), "analysis mismatch")
    # Independent verification using the total number of ones in each shot.
    for row in a["results"]:
        total = score = 0
        for spec in rows:
            if spec["layout"]==row["layout"] and spec["cell"]==row["cell"]:
                sign = (-1)**spec["flip"]
                for bits,k in counts[spec["key"]].items():
                    score += sign*(2-bits.count("1"))*k
                    total += k
        require(total==a["shots_per_cell"]==24576 and
                abs(score/(2*total)-row["value"])<1e-12,"independent score")
    csv = d.HERE/"comparison.csv"
    data = csv_bytes(a,plan)
    if sys.argv[1:]==["--export"]:
        csv.write_bytes(data)
    require(csv.read_bytes()==data, "comparison mismatch")
    print("Verified 112 circuits, 344064 shots,",len(durations),"timing groups and 10 comparisons.")


if __name__=="__main__":
    main()
