"""IX-44c: fixed-roster CPU stress test and offline raw-receipt audit."""
import argparse
from collections import Counter, defaultdict
import hashlib
import json
import os
from pathlib import Path
import platform
import resource
import statistics
import subprocess
import sys

HERE = Path(__file__).resolve().parent
PARENT = HERE.parent
ROOT = HERE.parents[3]
sys.path.insert(0, str(PARENT))
import benchmark as b

PIN = "5f7bd2782dc135909290316853ee44cb9f995fe0"
ARMS = ("batch", "eager", "hit", "repeat2")
ALL = (*ARMS, "reference")
LIVES = (1, 2, 3, 4, 5, 8, 16, 32)
BUDGET = 6 * 2**30
ROSTER = HERE / "proposed_roster.json"
ROSTER_BLOB = "aad2ba4733096e4b5b9e4a845f8052da20f62e36"
SOURCES = [PARENT / f for f in ("benchmark.py", "worker.cpp", "prepare.py")] + [
    PARENT.parent / d / f for d, f in (
        ("ix42_persistent_fusion", "worker.cpp"),
        ("ix42_persistent_fusion", "prepare.py"),
        ("ix40a_fused_adjoint_pilot", "stage_c/pipeline.cpp"),
        ("ix39a_integrated_pipeline", "pipeline.cpp"),
        ("ix38a_dyadic_radon", "radon.cpp"),
        ("ix37a_native_precision", "native.cpp"),
    )]
def ck(ok, msg):
    if not ok:
        raise ValueError(msg)
def read(path):
    return json.loads(path.read_text())
def write(path, data):
    with path.open("x") as f:
        json.dump(data, f, sort_keys=True, indent=2, allow_nan=False)
        f.write("\n")
def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()
def git(*args):
    return subprocess.check_output(["git", "-C", str(ROOT), *args])
def blob(path):
    data = path.read_bytes()
    return hashlib.sha1(b"blob " + str(len(data)).encode() + b"\0" + data).hexdigest()
def roster():
    ck(blob(ROSTER) == ROSTER_BLOB, "frozen roster byte hash")
    doc = read(ROSTER)
    ck(doc["source_commit"] == PIN, "roster provenance")
    expected = []
    for chart, nq in (("full", 2), ("mixed", 4)):
        for life in LIVES:
            for rep in range(4):
                i = len(expected)
                events = [{"version": j//life, "geometry":
                           "dense" if chart == "mixed" and (j % life) % 8 >= 4 else "sparse"}
                          for j in range(128)]
                expected.append(dict(id=f"{chart}-life{life}-r{rep}", side=64, chart=chart,
                                     queries=nq, lifetime=life, rep=rep,
                                     seed=442701 + 10007*rep + 101*i, events=events))
    ck(doc["items"] == expected, "frozen roster regeneration")
    old = {base + 101*i + 10007*j for base, cases, reps in (
        (440923, 10, 4), (441923, 10, 4), (440117, 6, 3), (441117, 6, 3))
        for i in range(cases) for j in range(reps)}
    new = {x["seed"] for x in expected}
    ck(len(new) == 64 and not new & old, "seed overlap")
    ck(sum(128*x["queries"]*len(ARMS) for x in expected) == 98304, "planned checks")
    return expected
def source_hashes():
    hashes = {}
    for f in SOURCES:
        name = f.relative_to(ROOT).as_posix()
        raw = f.read_bytes()
        ck(raw == git("show", f"{PIN}:{name}"), "source changed: " + name)
        hashes[name] = sha(f)
    hashes[ROSTER.relative_to(ROOT).as_posix()] = sha(ROSTER)
    hashes[Path(__file__).relative_to(ROOT).as_posix()] = sha(Path(__file__))
    return hashes
def spec(item):
    case = (item["id"], item["side"], item["chart"], "explicit", "explicit", 128, item["queries"])
    plan = [(e["version"], e["geometry"]) for e in item["events"]]
    return case, plan
def plan_text(plan):
    return "".join(f"{v} {g}\n" for v, g in plan)
def arm_order(item):
    cell = (0 if item["chart"] == "full" else len(LIVES)) + LIVES.index(item["lifetime"])
    j = (cell + item["rep"]) % len(ARMS)
    return list(ARMS[j:] + ARMS[:j])
def raw_path(out, item, arm):
    return out / f'{item["id"]}-{item["seed"]}-{arm}.tsv'
def segments(trace, plan):
    starts = [i for i in range(len(plan)) if trace[i]["changed"]]
    ck(starts and starts[0] == 0, "missing initial operator change")
    return list(zip(starts, starts[1:] + [len(plan)]))
def group_key(item, plan, start, end, eligible):
    dense = next((i-start+1 for i in range(start,end) if plan[i][1] == "dense"), 0)
    return f'{item["chart"]}:planned={item["lifetime"]}:realized={end-start}:first_dense={dense}:first_eligible={int(eligible[start])}'
def accumulate_operator(bucket, trace, start, end):
    bucket["operators"] += 1
    for i in range(start,end):
        row = trace[i]
        age = i-start+1
        phase = "first" if age == 1 else "second" if age == 2 else "later"
        bucket["epochs"] += 1
        for field in ("service", "build_ns", "fallback_ns"):
            bucket[field] += row[field]
            bucket[phase+"_"+field] += row[field]
        bucket[phase+"_epochs"] += 1
        bucket["builds"] += row["built"]
        bucket["residual_service_ns"] += row["service"]-row["build_ns"]-row["fallback_ns"]
        if row["route"] == 2 and not row["built"]:
            bucket["cached_epochs"] += 1
            bucket["cached_service_ns"] += row["service"]
def verify_row(row, path, item, arm, trace, plan_path):
    ck(row["case"] == item["id"] and row["seed"] == item["seed"] and row["arm"] == arm
       and row["quote_ns"] == 0, "worker metadata")
    ck(row["sha256"] == sha(path) and row["plan_sha256"] == sha(plan_path), "receipt hashes")
    ck(row["service_ns"] == sum(t["service"] for t in trace.values()), "service replay")
    ck(row["native_ns"] == trace[len(trace)-1]["cumulative"], "native replay")
    ck(0 < row["service_ns"] <= row["native_ns"] <= row["wall_ns"], "time boundary")
    ck(row["non_epoch_ns"] == row["wall_ns"]-row["native_ns"], "non-epoch clock")
    for field in ("build_ns", "fallback_ns"):
        ck(row[field] == sum(t[field] for t in trace.values()), field+" replay")
    ck(row["queries"] == 128*item["queries"], "query count")
    rss = path.with_suffix(".rss").read_text().split()
    ck(len(rss) == 4 and int(rss[0]) == row["rss_kib"], "RSS receipt")
    ck(float(rss[1]) == row["gnu_time_elapsed_seconds"] and
       float(rss[2])+float(rss[3]) == row["gnu_time_cpu_seconds"], "GNU time receipt")
def summarize(out, items):
    totals, service, life = Counter(), Counter(), defaultdict(Counter)
    groups = defaultdict(lambda: defaultdict(Counter))
    cells = defaultdict(list)
    checks = centers = refs = workers = 0
    singleton_operators = 0
    for item in items:
        case, plan = spec(item)
        plan_path = out / f'{item["id"]}-{item["seed"]}-plan.txt'
        ck(plan_path.read_text() == plan_text(plan), "plan replay")
        samples = {}
        for arm in ALL:
            path = raw_path(out,item,arm)
            rec = read(path.with_suffix(".json"))
            q, t = b.parse(path,case,arm,plan)
            verify_row(rec,path,item,arm,t,plan_path)
            samples[arm] = (rec,q,t)
        _, ref, rt = samples["reference"]
        et = samples["batch"][2]
        ck(all(et[i]["eligible"] in (0,1) for i in range(128)), "batch eligibility domain")
        eligible = [bool(et[i]["eligible"]) for i in range(128)]
        b.audit("reference",rt,eligible,plan,0)
        refs += 1
        segs = segments(et,plan)
        # Inherited audit deliberately rejects any planned version change that fails
        # to change actual operator identity; do not silently reinterpret such a stream.
        for start,end in segs:
            if end-start == 1 and not eligible[start]:
                singleton_operators += 1
                ck(samples["repeat2"][2][start]["built"] == 0,"ineligible singleton built")
        pair = {"id":item["id"],"seed":item["seed"],"arms":{}}
        for arm in ARMS:
            rec,q,t = samples[arm]
            n,c = b.check(ref,q)
            checks += n; centers += c; workers += 1
            lifecycle,_ = b.audit(arm,t,eligible,plan,0)
            ck(segments(t,plan) == segs, "operator identity disagreement")
            totals[arm] += rec["wall_ns"]; service[arm] += rec["service_ns"]
            life[arm].update(lifecycle)
            pair["arms"][arm] = dict(wall_ns=rec["wall_ns"],service_ns=rec["service_ns"],
                                      build_ns=rec["build_ns"],fallback_ns=rec["fallback_ns"],
                                      lifecycle=lifecycle)
            for start,end in segs:
                accumulate_operator(groups[group_key(item,plan,start,end,eligible)][arm],t,start,end)
        cells[f'{item["chart"]}:life{item["lifetime"]}'].append(pair)
    reports = {}
    for cell, pairs in cells.items():
        ck(len(pairs) == 4, "cell count")
        ratios = {}
        for field in ("wall_ns","service_ns"):
            ratios[field] = {
                "aggregate_repeat2_eager": sum(p["arms"]["repeat2"][field] for p in pairs)/
                                           sum(p["arms"]["eager"][field] for p in pairs),
                "median_paired_repeat2_eager": statistics.median(
                    p["arms"]["repeat2"][field]/p["arms"]["eager"][field] for p in pairs),
                "repeat2_wins": sum(p["arms"]["repeat2"][field]<p["arms"]["eager"][field] for p in pairs),
            }
        reports[cell] = {"ratios":ratios,"pairs":pairs}
    ck(checks == 98304 and refs == 64 and workers == 256, "full-roster counts")
    ck(singleton_operators > 0, "no singleton controls")
    for arm in ARMS:
        ck(sum(v[arm]["service"] for v in groups.values()) == service[arm], "group service total")
        ck(sum(v[arm]["builds"] for v in groups.values()) == life[arm]["builds"], "group build total")
    return {"scope":"prospective fixed roster; descriptive finite stress test, no universal bound",
            "timed_workers":workers,"reference_workers":refs,"interval_checks":checks,
            "integer_center_checks":centers,"new_quote_calibration_ns":0,
            "ineligible_singleton_operators":singleton_operators,"ineligible_singleton_builds":0,
            "wall_ns":dict(totals),"service_ns":dict(service),
            "repeat2_wall_to_eager":totals["repeat2"]/totals["eager"],
            "repeat2_service_to_eager":service["repeat2"]/service["eager"],
            "aggregate_1p05_gate":totals["repeat2"]<=1.05*totals["eager"],
            "lifecycle":{a:dict(life[a]) for a in ARMS},
            "cells":reports,
            "operator_groups":{k:{a:dict(v[a]) for a in ARMS} for k,v in groups.items()},
            "qpu_seconds":0}
def selftest():
    items = roster()
    ck(len(items) == 64,"roster count")
    for i in range(0,len(items),4):
        ck({arm_order(x)[0] for x in items[i:i+4]} == set(ARMS),"cyclic balance")
    # A synthetic three-epoch timing trace checks actual segment lengths and
    # decomposition; native worker correctness is tested separately.
    t = {i:dict(changed=int(i in (0,2)),service=11,build_ns=3 if i==1 else 0,
                fallback_ns=7 if i!=1 else 0,built=int(i==1),route=2 if i==1 else 0)
         for i in range(3)}
    ck(segments(t,[(0,"sparse"),(0,"sparse"),(1,"sparse")])==[(0,2),(2,3)],"segments")
    c = Counter();accumulate_operator(c,t,0,2)
    ck(c["service"]==22 and c["first_fallback_ns"]==7 and c["second_build_ns"]==3
       and c["residual_service_ns"]==12,"decomposition")
    # Validate the source receipt replay is byte-identical under Node in CI.
    return {"roster_streams":64,"planned_intervals":98304,"selftest":"passed"}
def run(out, host_label):
    ck(platform.system()=="Linux","Linux or WSL2 required")
    ck(ROOT==Path(git("rev-parse","--show-toplevel").decode().strip()),"checkout root")
    ck(not git("status","--porcelain").strip(),"clean worktree required")
    ck(out!=ROOT and ROOT not in out.parents,"output must be outside checkout")
    out.mkdir(parents=True,exist_ok=False)
    cpu=min(os.sched_getaffinity(0));os.sched_setaffinity(0,{cpu})
    soft,hard=resource.getrlimit(resource.RLIMIT_AS)
    cap=min([BUDGET]+[x for x in (soft,hard) if x!=resource.RLIM_INFINITY])
    resource.setrlimit(resource.RLIMIT_AS,(cap,hard))
    items=roster(); hashes=source_hashes()
    write(out/"environment.json",{"git_commit":git("rev-parse","HEAD").decode().strip(),
          "host_label":host_label,"cpu":cpu,"address_space_cap":cap,"platform":platform.platform(),
          "python":sys.version,"compiler":subprocess.check_output(["g++","--version"],text=True),
          "source_hashes":hashes,"qpu_seconds":0})
    (out/"lscpu.txt").write_text(subprocess.check_output(["lscpu"],text=True))
    subprocess.run([sys.executable,str(PARENT/"prepare.py")],check=True)
    binary=out/"native"
    subprocess.run(["/usr/bin/timeout","--kill-after=2s","180s","g++","-std=c++17","-O3","-DNDEBUG",
                    str(PARENT/"worker.cpp"),"-o",str(binary)],check=True)
    with (out/"controls.txt").open("xb") as f:
        subprocess.run(["/usr/bin/timeout","--kill-after=2s","120s",str(binary),"controls"],stdout=f,check=True)
    ck("admission_controls=4 passed" in (out/"controls.txt").read_text(),"native controls")
    for item in items:
        case,plan=spec(item)
        plan_path=out/f'{item["id"]}-{item["seed"]}-plan.txt'
        plan_path.write_text(plan_text(plan))
        for arm in ["reference",*arm_order(item)]:
            rec,q,t,path=b.run(binary,out,case,item["seed"],arm,0,plan_path,plan)
            write(path.with_suffix(".json"),rec)
        print(json.dumps({"completed_stream":item["id"]}),flush=True)
    ck(source_hashes()==hashes,"source mutated")
    result=summarize(out,items)
    write(out/"summary.json",result)
    binary.unlink()
    return result
def verify(out):
    meta=read(out/"environment.json")
    ck(meta["address_space_cap"]<=BUDGET and meta["qpu_seconds"]==0,"resource receipt")
    ck(meta["source_hashes"]==source_hashes(),"source hash replay")
    ck("admission_controls=4 passed" in (out/"controls.txt").read_text(),"native control receipt")
    result=summarize(out,roster())
    ck(result==read(out/"summary.json"),"summary replay")
    return {k:result[k] for k in ("timed_workers","reference_workers","interval_checks",
                                  "integer_center_checks","ineligible_singleton_builds",
                                  "repeat2_wall_to_eager","repeat2_service_to_eager","aggregate_1p05_gate")}
if __name__ == "__main__":
    ck(__debug__,"do not run with Python -O")
    a=argparse.ArgumentParser(description=__doc__)
    a.add_argument("mode",choices=["selftest","run","verify"])
    a.add_argument("--out",type=Path)
    a.add_argument("--host-label",default="unspecified")
    args=a.parse_args()
    if args.mode=="selftest":
        result=selftest()
    else:
        ck(args.out is not None,"output required")
        result=run(args.out.resolve(),args.host_label) if args.mode=="run" else verify(args.out.resolve())
    print(json.dumps(result,sort_keys=True),flush=True)
