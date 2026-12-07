"""IX-43 fixed-rule, fresh synthetic paired process benchmark."""
import argparse
import hashlib
import json
import statistics as st
import sys
from pathlib import Path

HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE.parent/"ix42_persistent_fusion"))
from benchmark import run,parse,check,rotated,write

CASES=[
    ("few-sparse-fixed",32,"few","sparse",96,96,2),
    ("full-sparse-fixed",64,"full","sparse",96,96,4),
    ("full-dense-fixed",64,"full","dense",128,128,4),
    ("full-dense-refresh",64,"full","dense",1,64,4),
    ("mixed-alternating",64,"mixed","vary",16,128,4),
    ("mixed-sparse-first",64,"mixed","sparsefirst",16,128,4),
    ("full-late-sparse",64,"full","late_sparse",128,128,4),
    ("full-short-lifetime",64,"full","vary",3,96,4),
    ("cluster-rectangle",64,"cluster","rectangle",128,128,4),
    ("long-full-alternating",128,"full","vary",256,256,4),
]
TRANSITIONS={"mixed-alternating","mixed-sparse-first","full-late-sparse","long-full-alternating"}
ARMS=["batch","eager","wait1","hit"]
REPS=4
SEED=430923

def trace(out,case,seed,tag):
    name=case[0]
    _,t,_=parse(out/f"{name}-{seed}-{tag}.tsv",case,tag)
    return t

def lifecycle(out,case,seed):
    """Same inputs; wait1's route reveals the unchanged admission predicate.
    Audit the full sequence on the hit-first arm, including version boundaries.
    """
    _,L,shape,geom,period,epochs,nq=case
    old=trace(out,case,seed,"wait1")
    new=trace(out,case,seed,"hit")
    live=False;counts={"builds":0,"hits":0,"gated_misses":0,"rescued_hits":0,"invalidations":0}
    for i in range(epochs):
        if i%period==0:
            counts["invalidations"]+=int(live)
            live=False
        eligible=old[i][2]==2
        route,built=new[i][2:]
        expected_build=eligible and not live
        expected_route=2 if live or eligible else 0
        assert route==expected_route and built==int(expected_build),(case[0],seed,i,route,built,expected_route,expected_build)
        if expected_build:counts["builds"]+=1
        elif live:
            counts["hits"]+=1
            counts["rescued_hits"]+=int(not eligible)
        else:counts["gated_misses"]+=1
        live=live or expected_build
    assert sum(counts[k] for k in ("builds","hits","gated_misses"))==epochs
    if case[0] in TRANSITIONS:assert counts["rescued_hits"]>0,(case[0],seed,counts)
    if "sparse-fixed" in case[0]:assert counts["builds"]==0
    if case[0]=="full-dense-refresh":assert counts["builds"]==epochs and counts["hits"]==0
    return counts

def measure(binary,out):
    rows=[];checks=centers=0;case_reports={};refs=[]
    for i,case in enumerate(CASES):
        name=case[0];paired=[]
        for rep in range(REPS):
            seed=SEED+101*i+10007*rep
            rr,r=run(binary,out,case,seed,"reference","reference");refs.append(rr)
            seen={}
            for arm in rotated(ARMS,i+rep):
                rec,q=run(binary,out,case,seed,arm,arm)
                a,b=check(r,q);checks+=a;centers+=b
                seen[arm]=rec;rows.append(rec)
            life=lifecycle(out,case,seed)
            paired.append({"seed":seed,"wall_ns":{a:seen[a]["wall_ns"] for a in ARMS},
                           "service_ns":{a:seen[a]["service_ns"] for a in ARMS},
                           "builds":{a:seen[a]["builds"] for a in ARMS},"lifecycle":life})
        med={a:st.median(p["wall_ns"][a] for p in paired) for a in ARMS}
        medservice={a:st.median(p["service_ns"][a] for p in paired) for a in ARMS}
        report={"paired_trials":len(paired),"median_wall_ns":med,"median_service_ns":medservice,
                "hit_speedup_vs_wait1":med["wait1"]/med["hit"],
                "hit_speedup_vs_eager":med["eager"]/med["hit"],
                "hit_wins_vs_wait1":sum(p["wall_ns"]["hit"]<p["wall_ns"]["wait1"] for p in paired),
                "hit_wins_vs_eager":sum(p["wall_ns"]["hit"]<p["wall_ns"]["eager"] for p in paired),
                "lifecycle":{k:sum(p["lifecycle"][k] for p in paired) for k in paired[0]["lifecycle"]},
                "paired":paired}
        case_reports[name]=report
        write(out/(name+"-summary.json"),report)
        print(json.dumps({"case":name,"report":report},sort_keys=True),flush=True)
    totals={a:sum(r["wall_ns"] for r in rows if r["tag"]==a) for a in ARMS}
    t={a:sum(r["wall_ns"] for r in rows if r["tag"]==a and r["name"] in TRANSITIONS) for a in ARMS}
    planned=sum(c[5]*c[6] for c in CASES)*REPS*len(ARMS)
    assert checks==planned and len(rows)==len(CASES)*REPS*len(ARMS)
    transition_speedup=t["wait1"]/t["hit"]
    overall_eager_ratio=totals["hit"]/totals["eager"]
    lifecycle_total={k:sum(r["lifecycle"][k] for r in case_reports.values()) for k in next(iter(case_reports.values()))["lifecycle"]}
    result={"cases":len(CASES),"paired_trials":len(CASES)*REPS,"timed_workers":len(rows),"reference_workers":len(refs),
            "interval_checks":checks,"integer_center_checks":centers,"lifecycle":lifecycle_total,
            "worker_wall_ns":totals,"transition_wall_ns":t,
            "transition_speedup_vs_wait1":transition_speedup,"overall_hit_to_eager_ratio":overall_eager_ratio,
            "advancement_gate":transition_speedup>=1.15 and overall_eager_ratio<=1.05,
            "gate_components":{"transition_speedup":transition_speedup>=1.15,"eager_cost_ratio":overall_eager_ratio<=1.05},
            "case_reports":case_reports,"max_worker_rss_kib":max(r["rss_kib"] for r in refs+rows),
            "new_calibration_seconds":0,"qpu_seconds":0}
    write(out/"summary.json",result)
    # Compact summary in job logs; complete per-pair receipts in artifact.
    compact={**result,"case_reports":{k:{a:b for a,b in v.items() if a!="paired"} for k,v in case_reports.items()}}
    print(json.dumps({"ix43_confirmation":compact},sort_keys=True),flush=True)

if __name__=="__main__":
    p=argparse.ArgumentParser()
    p.add_argument("binary",type=Path);p.add_argument("out",type=Path)
    a=p.parse_args();a.out.mkdir(parents=True,exist_ok=False)
    measure(a.binary.resolve(),a.out)
