"""Freeze calibration forecasts and independently check timed IX-38 reuse runs."""

import argparse
from collections import Counter, defaultdict
import gzip
from hashlib import sha256
import json
from math import ceil
from pathlib import Path
from statistics import median

HERE = Path(__file__).resolve().parent
PLAN = json.loads((HERE / "plan.json").read_text(encoding="utf-8"))


def read(path):
    return json.loads(path.read_text(encoding="utf-8-sig"))


def fetch_rows(directory):
    raw = directory / "raw.jsonl"
    stream = raw.open(encoding="utf-8") if raw.is_file() else gzip.open(
        directory / "raw.jsonl.gz", "rt", encoding="utf-8")
    with stream:
        return [json.loads(row) for row in stream]


def check(condition, label):
    if not condition:
        raise ValueError(label)


def verify_pins(pins):
    check(set(pins) == {"plan.json", "run.js", "worker.js", "analyze.py", "../ix38_runtime_prep/kernel.js"}, "source pins")
    for name, digest in pins.items():
        body = (HERE / name).read_bytes()
        lf = body.replace(b"\r\n", b"\n")
        check(any(sha256(x).hexdigest() == digest for x in (body, lf, lf.replace(b"\n", b"\r\n"))), name)


def inputs(phase):
    calibration = phase == "calibration"
    result = []
    for shape in PLAN["shapes"]:
        for lifetime in PLAN["operator_lifetimes"]:
            seeds = [shape["calibration_seed"]] if calibration else shape["confirmation_seeds"]
            for index, seed in enumerate(seeds):
                stratum = f'{shape["id"]}/{lifetime}'
                result.append({"id": f"{stratum}/{phase}/{index}", "stratum": stratum, "lifetime": lifetime,
                               "d": shape["d"], "family": shape["family"], "pattern": shape["queries"],
                               "seed": seed, "queries": PLAN["queries_per_epoch"],
                               "epochs": PLAN["calibration_epochs"] if calibration else shape[f"{lifetime}_epochs"]})
    return result


def load_batch(root, phase):
    directory = root / phase
    manifest, rows = read(directory / "manifest.json"), fetch_rows(directory)
    specs = inputs(phase)
    check(manifest["phase"] == phase and manifest["cases"] == specs, "frozen case manifest")
    repetitions = PLAN[f"{phase}_repetitions"]
    check(manifest["repetitions"] == repetitions, "frozen repetitions")
    check(Counter((r["id"], r["rep"], r["arm"]) for r in rows) ==
          Counter((s["id"], n, arm) for s in specs for n in range(repetitions) for arm in PLAN["arms"]),
          "worker schedule")
    verify_pins(manifest["pins"])
    supervisor = read(root / f"{phase}-supervisor.json")
    check(supervisor["job_commit_limit_bytes"] == 6*2**30 and supervisor["kernel_confirmed_limit_flags"] & 0x200,
          "process tree commit bound")
    check(supervisor["total_processes"] == len(rows)+1 and supervisor["active_processes_after_root_exit"] == 0,
          "process tree supervisor coverage")
    successes = [r for r in rows if r["ok"]]
    failures = [r for r in rows if not r["ok"]]
    by_id = {s["id"]: s for s in specs}
    by_pair = defaultdict(dict)
    for r in successes:
        s = by_id[r["id"]]
        check(r["host"] == manifest["host"], "worker host")
        check(len(r["epochs"]) == s["epochs"] and len(r["values"]) == s["epochs"]*s["queries"], "stream length")
        builds = s["epochs"] if s["lifetime"] == "refresh" else 1
        check(r["builds"] == (builds if r["arm"] == "eager" else 0), "cache lifecycle")
        check(sum(x["buildNs"] > 0 for x in r["epochs"]) == r["builds"], "charged builds")
        check(r["processWallNs"] >= r["solveWallNs"] >= r["epochs"][-1]["solvePrefixNs"], "process timer ledger")
        previous = 0
        for epoch in r["epochs"]:
            prefix = epoch["solvePrefixNs"]
            check(prefix-previous >= sum(epoch[k] for k in ("operatorNs","buildNs","queryNs","serviceNs")),
                  "epoch timer ledger")
            previous = prefix
        by_pair[r["id"],r["rep"]][r["arm"]] = r
    pairs, checked = defaultdict(list), 0
    for (case, rep), pair in by_pair.items():
        if set(pair) != set(PLAN["arms"]):
            continue
        f, e = pair["forward"], pair["eager"]
        for (v,t,d), (cv,ct,cd) in zip(f["values"],e["values"],strict=True):
            check(v == cv and d == cd and 0 <= int(t) <= int(ct) and 200*int(ct) <= int(d) and int(d) > 0,
                  (case, rep, "midpoint or interval"))
            checked += 1
        pairs[by_id[case]["stratum"]].append((f,e))
    return manifest, supervisor, rows, failures, pairs, checked


def process_prefix(row, index):
    if index == len(row["epochs"])-1:
        return row["processWallNs"]
    return row["processWallNs"]-row["solveWallNs"]+row["epochs"][index]["solvePrefixNs"]


def savings_curve(pairs):
    return [median(process_prefix(f,i)-process_prefix(e,i) for f,e in pairs)
            for i in range(len(pairs[0][0]["epochs"]))]


def sustained(curve, cost):
    last_loss = max((i for i,x in enumerate(curve) if x <= cost), default=-1)
    return last_loss+2 if last_loss+1 < len(curve) else None


def projection(anchor, saving, marginal, cost):
    return anchor+max(0,ceil((cost-saving)/marginal)) if marginal > 0 else None


def forecast(root):
    m, supervisor, rows, failures, pairs, checked = load_batch(root,"calibration")
    check(not failures and supervisor["return_code"] == 0, "failed calibration; see raw rows")
    cost=supervisor["supervised_phase_wall_ns"]
    epochs=PLAN["calibration_epochs"]
    strata={}
    for name, trials in pairs.items():
        curve=savings_curve(trials)
        tail=[(process_prefix(f,epochs-1)-process_prefix(e,epochs-1)
              -process_prefix(f,epochs//2-1)+process_prefix(e,epochs//2-1))/(epochs//2) for f,e in trials]
        rate=median(tail)
        strata[name]={"tail_saving_per_epoch_ns":rate,"anchor_saving_ns":curve[-1],
                      "estimated_epochs_with_calibration":projection(epochs,curve[-1],rate,cost)}
    return {"host":m["host"],"pins":m["pins"],"calibration_cases":[s["id"] for s in m["cases"]],
            "calibration_wall_ns":cost,"worker_process_wall_total_ns":sum(r["processWallNs"] for r in rows),
            "calibration_job_cpu_us":supervisor["job_user_cpu_us"]+supervisor["job_system_cpu_us"],
            "interval_checks":checked,"epochs":epochs,"forecast":strata}


def metrics(rows):
    return {
        "median_process_wall_ns":median(r["processWallNs"] for r in rows),
        "median_solve_wall_ns":median(r["solveWallNs"] for r in rows),
        "median_node_startup_ns":median(r["nodeStartupNs"] for r in rows),
        "median_non_solve_process_ns":median(r["processWallNs"]-r["solveWallNs"] for r in rows),
        "median_solve_cpu_us":median(r["cpuUserUs"]+r["cpuSystemUs"] for r in rows),
        "median_peak_rss_kib":median(r["peakRssKiB"] for r in rows),
        "median_total_build_ns":median(sum(x["buildNs"] for x in r["epochs"]) for r in rows),
        "max_peak_rss_kib":max(r["peakRssKiB"] for r in rows),
    }


def results(root):
    frozen=root/"forecast.json"
    cal=read(frozen)
    check(cal == forecast(root),"frozen independent forecast")
    m, supervisor, rows, failures, pairs, checked=load_batch(root,"confirmation")
    check(m["host"]==cal["host"] and m["pins"]==cal["pins"],"calibration host or pins")
    check(sha256(frozen.read_bytes()).hexdigest()==m["forecast_sha256"]
          == (root/"forecast.sha256").read_text(encoding="utf-8-sig").strip(),"pre-confirmation forecast lock")
    diff={r["seed"] for r in m["cases"]}&{r["seed"] for r in inputs("calibration")}
    check(not diff,"seeds overlap")
    cost=cal["calibration_wall_ns"]
    outcome={}
    for name, trials in pairs.items():
        curve=savings_curve(trials)
        horizons=len(curve)
        pairs_savings=[f["processWallNs"]-e["processWallNs"] for f,e in trials]
        outcome[name]={
            "epochs":horizons,"pairs":len(trials),
            **{mode:metrics([pair[i] for pair in trials]) for i,mode in enumerate(PLAN["arms"])},
            "median_paired_horizon_saving_before_calibration_ns":median(pairs_savings),
            "median_paired_horizon_saving_after_calibration_ns":median(pairs_savings)-cost,
            "observed_sustained_break_even_without_calibration":sustained(curve,0),
            "observed_sustained_break_even_with_calibration":sustained(curve,cost),
            "individual_horizon_savings_before_calibration_ns":[
                {"case":f["id"],"repetition":f["rep"],"saving_ns":s} for (f,e),s in zip(trials,pairs_savings,strict=True)],
            "all_pairs_paying_calibration_win":all(s>cost for s in pairs_savings),
            "median_saving_by_prefix_ns":curve,
        }
    return {"qpu_seconds":0,"paid_inference_calls":0,"host":m["host"],"calibration":cal,
            "confirmation_workers":len(rows),"successful_workers":len(rows)-len(failures),
            "timeouts":sum(r["code"]=="ETIMEDOUT" for r in failures),"failures":failures,
            "interval_checks":checked,"confirmation_supervisor":supervisor,"strata":outcome}


if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action",choices=("freeze","report"))
    parser.add_argument("root",type=Path)
    parser.add_argument("output",type=Path)
    args=parser.parse_args()
    result=forecast(args.root) if args.action=="freeze" else results(args.root)
    with args.output.open("x",encoding="utf-8",newline="\n") as out:
        json.dump(result,out,indent=2)
        out.write("\n")
