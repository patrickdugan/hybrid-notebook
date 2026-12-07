"""IX-42 paired persistent-worker benchmark. Generic supplied-grid inputs only."""
import argparse
import hashlib
import json
import statistics as st
import subprocess
import time
from pathlib import Path

# (name, L, chart, geometry, operator lifetime, epochs, queries/epoch)
CAL=[
    ("cal-full-fixed",32,"full","dense",12,12,4),
    ("cal-full-refresh",32,"full","dense",1,12,4),
    ("cal-mixed-burst",64,"mixed","vary",4,12,2),
    ("cal-cluster-burst",64,"cluster","rectangle",8,16,4),
    ("cal-few-sparse",64,"few","sparse",12,12,2),
]
CONF=[
    ("few-sparse-fixed",32,"few","sparse",64,64,2),
    ("full-fixed",64,"full","dense",128,128,4),
    ("full-refresh",64,"full","dense",1,64,4),
    ("full-burst",64,"full","dense",8,64,4),
    ("mixed-vary",64,"mixed","vary",16,128,4),
    ("cluster-rectangle",64,"cluster","rectangle",128,128,4),
    ("long-full-fixed",128,"full","dense",512,512,4),
]
CANDIDATES=["batch","wait1","wait2","wait4","wait8"]
def write(path,obj):
    path.write_text(json.dumps(obj,sort_keys=True,indent=2)+"\n")

def parse(path,case,arm):
    name,L,shape,geom,period,epochs,nq=case
    q={};t={};end=None
    for line in path.read_text().splitlines():
        a=line.split()
        if a[0]=="Q":
            _,i,j,l,h,D,z=a;i,j=int(i),int(j);l,h,D=int(l),int(h),int(D)
            assert (i,j) not in q and 0<=i<epochs and 0<=j<nq
            assert D>0 and l<=h and 100*(h-l)<=D
            q[i,j]=(l,h,D,None if z=="-" else int(z))
        elif a[0]=="T":
            _,i,service,cumulative,route,built=a;i=int(i)
            assert i not in t
            t[i]=tuple(map(int,(service,cumulative,route,built)))
        elif a[0]=="END":
            assert end is None
            end=tuple(map(int,a[1:]))
        else:raise ValueError(line)
    assert list(t)==list(range(epochs)) and len(q)==epochs*nq
    assert end==(epochs,sum(x[3] for x in t.values()))
    assert all(x[0]>0 and x[1]>=x[0] for x in t.values())
    assert all(t[i][1]>t[i-1][1] for i in range(1,epochs))
    live=False;threshold=int(arm[4:]) if arm.startswith("wait") else None
    for i,(service,cumulative,route,built) in t.items():
        if i%period==0:live=False
        assert route in (0,1,2) and built in (0,1)
        if arm in ("reference","parent"):assert route==0
        if arm=="batch":assert route in (0,1)
        if arm=="eager":assert route==2
        if route==2:
            if threshold is not None:assert i%period+1>=threshold
            assert bool(built)==(not live);live=True
        else:assert not built
        for j in range(nq):
            assert (q[i,j][3] is not None)==(arm=="reference" or route in (1,2))
    return q,t,end[1]

def run(binary,out,case,seed,tag,arm):
    name,L,shape,geom,period,epochs,nq=case
    path=out/f"{name}-{seed}-{tag}.tsv"
    rss=path.with_suffix(".rss")
    err=path.with_suffix(".stderr")
    cmd=["/usr/bin/time","-f","%M","-o",str(rss),str(binary),arm,str(L),shape,geom,str(period),str(epochs),str(nq),str(seed)]
    with path.open("wb") as f,err.open("wb") as e:
        start=time.perf_counter_ns()
        subprocess.run(cmd,stdout=f,stderr=e,check=True,timeout=120)
        wall=time.perf_counter_ns()-start
    q,t,builds=parse(path,case,arm)
    rec={"name":name,"seed":seed,"tag":tag,"arm":arm,"wall_ns":wall,"rss_kib":int(rss.read_text().strip()),
         "builds":builds,"route_counts":{str(i):sum(x[2]==i for x in t.values()) for i in range(3)},
         "cumulative_ns":[x[1] for x in t.values()],"service_ns":sum(x[0] for x in t.values()),
         "sha256":hashlib.sha256(path.read_bytes()).hexdigest(),"queries":len(q)}
    assert wall>=rec["cumulative_ns"][-1]
    write(path.with_suffix(".json"),rec)
    return rec,q

def check(ref,q):
    assert set(q)==set(ref)
    n=0
    for k,(lo,hi,D,z) in q.items():
        a,b,d,c=ref[k]
        assert D==d and lo<=a<=b<=hi and c is not None,(k,lo,hi,a,b)
        if z is not None:assert z==c,(k,z,c);n+=1
    return len(q),n

def rotated(seq,i):
    k=i%len(seq);return seq[k:]+seq[:k]

def calibrate(binary,out,policy):
    start=time.perf_counter_ns();rows=[];checks=centers=0;refs=[]
    for i,case in enumerate(CAL):
        seed=420117+101*i
        rr,r=run(binary,out,case,seed,"reference","reference");refs.append(rr)
        for arm in rotated(CANDIDATES,i):
            rec,q=run(binary,out,case,seed,arm,arm)
            a,b=check(r,q);checks+=a;centers+=b
            rows.append(rec)
    totals={a:sum(r["wall_ns"] for r in rows if r["arm"]==a) for a in CANDIDATES}
    winner=min(CANDIDATES,key=lambda a:(totals[a],CANDIDATES.index(a)))
    frozen={"selected":winner,"candidates":CANDIDATES,"candidate_wall_ns":totals,
            "calibration_wall_ns":time.perf_counter_ns()-start,"checks":checks,"center_checks":centers,
            "calibration_seed_base":420117,"confirmation_seed_base":420923,
            "calibration_receipts":[{"name":r["name"],"tag":r["tag"],"sha256":r["sha256"]} for r in refs+rows]}
    write(policy,frozen)
    print(json.dumps({"calibration":frozen},sort_keys=True),flush=True)

def prefix(rec):
    # Worker clock starts in main. Estimate the shared startup/exit overhead from endpoint.
    c=rec["cumulative_ns"]
    over=rec["wall_ns"]-c[-1]
    return [v+over for v in c]

def crossing(curve,bill):
    # One-indexed first prefix after which the paired saving stays strictly positive.
    if curve[-1]<=bill:return None
    for i in range(len(curve)-1,-1,-1):
        if curve[i]<=bill:return i+2
    return 1

def pair(a,b,bill):
    pa,pb=prefix(a),prefix(b)
    c=[x-y for x,y in zip(pa,pb)]
    return {"seed":a["seed"],"baseline_ns":a["wall_ns"],"candidate_ns":b["wall_ns"],
            "bill_ns":bill,"all_in_savings_ns":a["wall_ns"]-b["wall_ns"]-bill,
            "break_even_without_bill":crossing(c,0),"break_even_with_bill":crossing(c,bill),
            "prefix_savings_ns":c}

def summary(pairs):
    curves=list(zip(*(p["prefix_savings_ns"] for p in pairs)))
    median=[st.median(x) for x in curves]
    bill=pairs[0]["bill_ns"]
    return {"paired_trials":len(pairs),"baseline_wall_median_ns":st.median(p["baseline_ns"] for p in pairs),
            "candidate_wall_median_ns":st.median(p["candidate_ns"] for p in pairs),
            "calibration_bill_ns":bill,"all_in_median_savings_ns":st.median(p["all_in_savings_ns"] for p in pairs),
            "all_in_wins":sum(p["all_in_savings_ns"]>0 for p in pairs),
            "median_curve_break_even_without_bill":crossing(median,0),
            "median_curve_break_even_with_bill":crossing(median,bill),
            "individual_crossovers":[p["break_even_with_bill"] for p in pairs]}

def confirm(binary,out,policy):
    raw=policy.read_bytes();p=json.loads(raw)
    assert p["selected"] in CANDIDATES and p["confirmation_seed_base"]==420923
    bill=p["calibration_wall_ns"];rows=[];refs=[];checks=centers=0;comparisons={}
    for i,case in enumerate(CONF):
        name=case[0];pairs={k:[] for k in ("batch_vs_parent","eager_vs_batch","adaptive_vs_batch","adaptive_vs_parent")}
        for rep in range(2):
            seed=420923+101*i+10007*rep
            rr,r=run(binary,out,case,seed,"reference","reference");refs.append(rr);seen={}
            arms=[("parent","parent"),("batch","batch"),("eager","eager"),("adaptive",p["selected"])]
            for tag,arm in rotated(arms,i+rep):
                rec,q=run(binary,out,case,seed,tag,arm)
                a,b=check(r,q);checks+=a;centers+=b
                seen[tag]=rec;rows.append(rec)
            for key,a,b,cost in [("batch_vs_parent","parent","batch",0),("eager_vs_batch","batch","eager",0),
                                  ("adaptive_vs_batch","batch","adaptive",bill),("adaptive_vs_parent","parent","adaptive",bill)]:
                pairs[key].append(pair(seen[a],seen[b],cost))
        comparisons[name]={k:summary(v) for k,v in pairs.items()}
        write(out/(name+"-pairs.json"),pairs)
        print(json.dumps({"case":name,"comparisons":comparisons[name]},sort_keys=True),flush=True)
    assert policy.read_bytes()==raw
    totals={tag:sum(r["wall_ns"] for r in rows if r["tag"]==tag) for tag in ("parent","batch","eager","adaptive")}
    result={"policy":p["selected"],"policy_sha256":hashlib.sha256(raw).hexdigest(),"calibration_wall_ns":bill,
            "cases":len(CONF),"paired_trials":len(CONF)*2,"interval_checks":checks,"integer_center_checks":centers,
            "fresh_reference_workers":len(refs),"timed_workers":len(rows),"worker_wall_ns":totals,
            "adaptive_all_in_wall_ns":totals["adaptive"]+bill,
            "adaptive_all_in_savings_vs_batch_ns":totals["batch"]-totals["adaptive"]-bill,
            "max_worker_rss_kib":max(r["rss_kib"] for r in refs+rows),"comparisons":comparisons,
            "qpu_seconds":0}
    write(out/"summary.json",result)
    print(json.dumps({"confirmation":result},sort_keys=True),flush=True)

if __name__=="__main__":
    a=argparse.ArgumentParser();a.add_argument("mode",choices=["cal","confirm"]);a.add_argument("binary",type=Path);a.add_argument("out",type=Path);a.add_argument("policy",type=Path)
    args=a.parse_args();args.out.mkdir(parents=True,exist_ok=False)
    (calibrate if args.mode=="cal" else confirm)(args.binary.resolve(),args.out,args.policy)
