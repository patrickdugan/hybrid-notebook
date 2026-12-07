"""IX-43b: replay the pinned finite generic benchmark with blocking process waits."""
import argparse
import hashlib
import importlib.util
import json
import statistics as st
import subprocess
import sys
import time
from pathlib import Path

HERE=Path(__file__).resolve().parent
P42=HERE.parent/"ix42_persistent_fusion"
P43=HERE.parent/"ix43_cache_hit_first"
sys.path.insert(0,str(P42))
import benchmark as ix42

TIME="/usr/bin/time"
WATCHDOG="/usr/bin/timeout"
def write(p,x):
    p.write_text(json.dumps(x,sort_keys=True,indent=2)+"\n")

def run_blocking(binary,out,case,seed,tag,arm):
    """Exact IX-42 runner boundary, except for an external watchdog and blocking wait.

    The watchdog wraps GNU time, so RSS and its CPU metrics refer to the native
    worker. Python measures the entire launch-to-return path, including wrappers.
    """
    name,L,shape,geom,period,epochs,nq=case
    path=out/f"{name}-{seed}-{tag}.tsv"
    rss=path.with_suffix(".rss")
    err=path.with_suffix(".stderr")
    cmd=[WATCHDOG,"--kill-after=2s","120s",TIME,"-f","%M %e %U %S","-o",str(rss),
         str(binary),arm,str(L),shape,geom,str(period),str(epochs),str(nq),str(seed)]
    with path.open("wb") as f,err.open("wb") as e:
        start=time.perf_counter_ns()
        subprocess.run(cmd,stdout=f,stderr=e,check=True) # deliberately no Python timeout
        wall=time.perf_counter_ns()-start
    q,t,builds=ix42.parse(path,case,arm)
    peak,elapsed,user,system=rss.read_text().split()
    cumulative=[x[1] for x in t.values()]
    service=sum(x[0] for x in t.values())
    assert 0<service<=cumulative[-1]<=wall
    rec={"name":name,"seed":seed,"tag":tag,"arm":arm,"wall_ns":wall,"rss_kib":int(peak),
         "builds":builds,"route_counts":{str(i):sum(x[2]==i for x in t.values()) for i in range(3)},
         "cumulative_ns":cumulative,"service_ns":service,
         "non_epoch_ns":wall-cumulative[-1],
         "gnu_time_elapsed_seconds":float(elapsed),"gnu_time_user_seconds":float(user),
         "gnu_time_system_seconds":float(system),
         "clock":"perf_counter_ns/blocking_wait/external_watchdog",
         "sha256":hashlib.sha256(path.read_bytes()).hexdigest(),"queries":len(q)}
    write(path.with_suffix(".json"),rec)
    return rec,q

def clock_summary(out):
    groups={}
    for file in sorted(out.glob("*.json")):
        r=json.loads(file.read_text())
        if r.get("clock")!="perf_counter_ns/blocking_wait/external_watchdog":continue
        groups.setdefault(r["tag"],[]).append(r)
    result={}
    for tag,rs in groups.items():
        overhead=[r["non_epoch_ns"] for r in rs]
        result[tag]={"workers":len(rs),"wall_ns":sum(r["wall_ns"] for r in rs),
                     "native_cumulative_ns":sum(r["cumulative_ns"][-1] for r in rs),
                     "native_service_ns":sum(r["service_ns"] for r in rs),
                     "non_epoch_median_ns":st.median(overhead),"non_epoch_max_ns":max(overhead),
                     "worker_cpu_seconds":sum(r["gnu_time_user_seconds"]+r["gnu_time_system_seconds"] for r in rs)}
    write(out/"clock-summary.json",result)
    print(json.dumps({"clock_diagnostics":str(out.name),"groups":result},sort_keys=True),flush=True)

def timer_audit(out):
    out.mkdir(parents=True,exist_ok=False)
    records=[]
    for delay in (0,.003,.007,.015,.030,.060):
        row={"requested_ms":1000*delay}
        for mode in ("original","blocking"):
            samples=[]
            for i in range(7):
                child=["/bin/sleep",str(delay)]
                cmd=[TIME,"-f","%M","-o",str(out/"sleep.rss"),*child]
                if mode=="blocking":cmd=[WATCHDOG,"--kill-after=2s","120s",*cmd]
                begin=time.perf_counter_ns()
                if mode=="original":subprocess.run(cmd,check=True,timeout=120)
                else:subprocess.run(cmd,check=True)
                samples.append(time.perf_counter_ns()-begin)
            row[mode+"_ns"]=samples
            row[mode+"_median_ms"]=st.median(samples)/1e6
        records.append(row)
    watchdog=subprocess.run([WATCHDOG,"--kill-after=1s","0.05s","/bin/sleep","5"],check=False)
    assert watchdog.returncode==124,watchdog.returncode
    result={"python":sys.version,"watchdog_timeout_exit":watchdog.returncode,"sleep_controls":records}
    write(out/"timer-audit.json",result)
    print(json.dumps({"timer_audit":result},sort_keys=True),flush=True)

def replay42(binary,out):
    out.mkdir(parents=True,exist_ok=False)
    ix42.run=run_blocking
    cal=out/"cal";cal.mkdir()
    policy=out/"policy.json"
    ix42.calibrate(binary,cal,policy)
    raw=policy.read_bytes()
    frozen=json.loads(raw)
    (out/"policy.sha256").write_text(hashlib.sha256(raw).hexdigest()+"  policy.json\n")
    policy.chmod(0o444)
    clock_summary(cal)
    conf=out/"confirm";conf.mkdir()
    ix42.confirm(binary,conf,policy)
    assert policy.read_bytes()==raw
    clock_summary(conf)
    result=json.loads((conf/"summary.json").read_text())
    assert result["interval_checks"]==33792 and result["timed_workers"]==56
    s=result["comparisons"]["long-full-fixed"]["adaptive_vs_batch"]
    gate=s["all_in_median_savings_ns"]>0 and s["all_in_wins"]==2
    historical=None
    if frozen["selected"]!="wait1":
        # Explicit counterfactual: fixed old arm, same corrected calibration bill.
        # The actually fitted numeric policy above remains unchanged.
        p=out/"historical-wait1.json"
        write(p,{**frozen,"selected":"wait1","counterfactual_historical_rule":True,
                 "actually_selected":frozen["selected"]})
        p.chmod(0o444)
        old=out/"historical-confirm";old.mkdir()
        ix42.confirm(binary,old,p)
        clock_summary(old)
        historical=json.loads((old/"summary.json").read_text())
        assert historical["interval_checks"]==33792
    result={"selected_policy":frozen["selected"],"corrected_calibration":frozen,
            "advancement_gate":gate,"confirmation":result,
            "historical_wait1_counterfactual":historical}
    write(out/"replay-summary.json",result)
    print(json.dumps({"ix42b_confirmation":result},sort_keys=True),flush=True)

def replay43(binary,out):
    out.mkdir(parents=True,exist_ok=False)
    ix42.run=run_blocking
    spec=importlib.util.spec_from_file_location("ix43_frozen",P43/"benchmark.py")
    m=importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    assert m.run is run_blocking
    m.measure(binary,out)
    clock_summary(out)
    r=json.loads((out/"summary.json").read_text())
    assert r["interval_checks"]==76800 and r["integer_center_checks"]==55008
    assert r["lifecycle"]=={"builds":432,"gated_misses":1040,"hits":3520,"invalidations":404,"rescued_hits":1452}
    print(json.dumps({"ix43b_gate":r["advancement_gate"],"gate_components":r["gate_components"]},sort_keys=True),flush=True)

if __name__=="__main__":
    p=argparse.ArgumentParser()
    p.add_argument("mode",choices=["audit","ix42","ix43"])
    p.add_argument("out",type=Path);p.add_argument("--binary",type=Path)
    a=p.parse_args()
    if a.mode=="audit":timer_audit(a.out)
    else:
        assert a.binary is not None
        (replay42 if a.mode=="ix42" else replay43)(a.binary.resolve(),a.out)
