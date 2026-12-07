"""Independent, longer dense-cache validation tied to the pre-confirmation forecast."""

import argparse
from collections import Counter, defaultdict
from hashlib import sha256
import json
from pathlib import Path
import random
from statistics import median
import subprocess
from time import perf_counter_ns

from analyze import (HERE, PLAN, check, fetch_rows, inputs, metrics, read,
                     savings_curve, sustained, verify_pins)

EXTENSION = read(HERE / "long-plan.json")


def setup(root):
    file = root / "forecast.json"
    digest = sha256(file.read_bytes()).hexdigest()
    check(digest == EXTENSION["calibration_forecast_sha256"]
          == (root/"forecast.sha256").read_text(encoding="utf-8-sig").strip(), "frozen calibration identity")
    forecast = read(file)
    verify_pins(forecast["pins"])
    template = next(c for c in inputs("confirmation") if c["stratum"] == EXTENSION["stratum"])
    seeds = set(EXTENSION["seeds"])
    check(not (seeds & {c["seed"] for phase in ("calibration","confirmation") for c in inputs(phase)}), "fresh seeds")
    specs = [dict(template, id=f'{EXTENSION["stratum"]}/long/{i}', seed=s, epochs=EXTENSION["epochs"])
             for i,s in enumerate(EXTENSION["seeds"])]
    return forecast, specs


def execute(root):
    forecast,specs=setup(root)
    target=root/"long"
    target.mkdir()
    (target/"manifest.json").write_text(json.dumps({"plan":EXTENSION,"cases":specs,"host":forecast["host"]},indent=2)+"\n",
                                       encoding="utf-8",newline="\n")
    rng=random.Random(EXTENSION["order_seed"])
    failures=0
    for rep in range(EXTENSION["repetitions"]):
        queue=[(s,a) for s in specs for a in PLAN["arms"]]
        rng.shuffle(queue)
        for spec,arm in queue:
            options=["node",f'--max-old-space-size={PLAN["node_old_space_mib"]}',str(HERE/"worker.js"),json.dumps(spec),arm]
            row={"id":spec["id"],"arm":arm,"rep":rep}
            t=perf_counter_ns()
            try:
                p=subprocess.run(options,timeout=PLAN["worker_timeout_ms"]/1000,capture_output=True,check=False)
                row.update(processWallNs=perf_counter_ns()-t)
                if p.returncode:
                    row.update(ok=False,code=p.returncode,stderr=p.stderr.decode(errors="replace"),
                               stdout=p.stdout.decode(errors="replace"))
                else:
                    row.update(ok=True,**json.loads(p.stdout))
            except subprocess.TimeoutExpired as exc:
                row.update(ok=False,processWallNs=perf_counter_ns()-t,code="ETIMEDOUT",
                           stderr=(exc.stderr or b"").decode(errors="replace"),
                           stdout=(exc.stdout or b"").decode(errors="replace"))
            failures+=not row["ok"]
            with (target/"raw.jsonl").open("a",encoding="utf-8",newline="\n") as out:
                out.write(json.dumps(row)+"\n")
    print(json.dumps({"workers": len(specs)*EXTENSION["repetitions"]*len(PLAN["arms"]),"failures":failures}))
    return 1 if failures else 0


def report(root, output):
    forecast,specs=setup(root)
    rows=fetch_rows(root/"long")
    manifest=read(root/"long/manifest.json")
    check(manifest=={"plan":EXTENSION,"cases":specs,"host":forecast["host"]},"frozen long manifest")
    check(Counter((r["id"],r["rep"],r["arm"]) for r in rows)==
          Counter((s["id"],rep,arm) for s in specs for rep in range(EXTENSION["repetitions"]) for arm in PLAN["arms"]),
          "schedule")
    sup=read(root/"long-supervisor.json")
    check(sup["job_commit_limit_bytes"]==6*2**30 and sup["kernel_confirmed_limit_flags"] & 0x200
          and sup["total_processes"]==len(rows)+1 and not sup["active_processes_after_root_exit"],"supervisor")
    groups=defaultdict(dict)
    for row in rows:
        if row["ok"]:
            check(row["host"]==manifest["host"] and len(row["epochs"])==EXTENSION["epochs"]
                  and len(row["values"])==EXTENSION["epochs"]*PLAN["queries_per_epoch"],"worker host or horizon")
            check(row["builds"]==sum(e["buildNs"]>0 for e in row["epochs"])==int(row["arm"]=="eager"),"one-time build")
            check(row["processWallNs"]>=row["solveWallNs"]>=row["epochs"][-1]["solvePrefixNs"],"startup accounting")
            groups[row["id"],row["rep"]][row["arm"]]=row
    trials=[]
    checked=0
    for paired in groups.values():
        if set(paired)!=set(PLAN["arms"]):
            continue
        f,e=paired["forward"],paired["eager"]
        for (v,t,d),(cv,ct,cd) in zip(f["values"],e["values"],strict=True):
            check(v==cv and d==cd and 0<=int(t)<=int(ct) and 200*int(ct)<=int(d) and int(d)>0, "paired interval")
            checked+=1
        trials.append((f,e))
    cost=forecast["calibration_wall_ns"]
    curve=savings_curve(trials) if trials else []
    paired=[{"case":f["id"],"rep":f["rep"],"forward_process_wall_ns":f["processWallNs"],
             "eager_process_wall_ns":e["processWallNs"],"saving_after_calibration_ns":f["processWallNs"]-e["processWallNs"]-cost,
             "sustained_break_even_with_calibration":sustained(savings_curve([(f,e)]),cost)} for f,e in trials]
    result={"calibration_wall_ns":cost,"epochs":EXTENSION["epochs"],"completed_pairs":len(paired),
            "failures":[r for r in rows if not r["ok"]],"interval_checks":checked,"pairs":paired,"supervisor":sup,
            "median_horizon_saving_after_calibration_ns":median(curve[-1:])-cost if curve else None,
            "sustained_break_even_epochs":sustained(curve,cost),
            "median_saving_by_prefix_ns":curve,
            "arm_metrics":{a:metrics([pair[i] for pair in trials]) for i,a in enumerate(PLAN["arms"])} if trials else {}}
    with output.open("x",encoding="utf-8",newline="\n") as out:
        json.dump(result,out,indent=2)
        out.write("\n")


if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("phase",choices=("run","report"))
    parser.add_argument("root",type=Path)
    parser.add_argument("--output",type=Path)
    a=parser.parse_args()
    if a.phase=="run":
        raise SystemExit(execute(a.root))
    report(a.root,a.output)
