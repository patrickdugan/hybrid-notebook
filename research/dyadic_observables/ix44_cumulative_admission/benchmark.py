"""IX-44: quote-only calibration and frozen generic streaming confirmation."""
import argparse
import hashlib
import json
import random
import statistics as st
import subprocess
import time
from pathlib import Path

# name, side, chart, geometry schedule, lifetime schedule, epochs, queries/epoch
CASES=[
    ("few-sparse-fixed",32,"few","sparse","fixed",96,2),
    ("full-sparse-fixed",64,"full","sparse","fixed",96,4),
    ("full-dense-refresh",64,"full","dense","single",64,4),
    ("full-sparse-refresh",64,"full","sparse","single",64,4),
    ("full-sparse-bursts",64,"full","sparse","bursts",128,2),
    ("mixed-sparse-first",64,"mixed","sparsefirst","bursts",128,4),
    ("cluster-rectangle-fixed",64,"cluster","rectangle","fixed",128,4),
    ("few-sparse-variable",64,"few","sparse","bursts",96,1),
    ("long-full-sparse",128,"full","sparse","fixed",256,4),
    ("long-full-alternating",128,"full","alternate","fixed",256,4),
]
COLD={"few-sparse-fixed","full-sparse-fixed","full-sparse-bursts","mixed-sparse-first","few-sparse-variable","long-full-sparse"}
ARMS=["batch","eager","hit","repeat2","rent","rent_only"]
RENT={"rent","rent_only"}
KEYS=sorted({(c[1],c[2]) for c in CASES})
REPS=4
QUOTE_REPS=3
CAL_SEED=440117
CONF_SEED=440923
FIELDS=("service","cumulative","route","built","version","changed","eligible","spent_before","spent_after","fallback_ns","build_ns","age","live")

def write(path,obj):
    path.write_text(json.dumps(obj,sort_keys=True,indent=2)+"\n")
def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()
def key(L,shape):
    return f"{L}:{shape}"
def run_command(cmd,output,err,stdin=None):
    with output.open("wb") as f,err.open("wb") as e:
        start=time.perf_counter_ns()
        subprocess.run(cmd,stdin=stdin,stdout=f,stderr=e,check=True)
        wall=time.perf_counter_ns()-start
    return wall

def calibrate(binary,out,policy):
    start=time.perf_counter_ns()
    quotes={};records=[];key_bills={};checks=0
    for i,(L,shape) in enumerate(KEYS):
        started=time.perf_counter_ns()
        samples=[]
        for rep in range(QUOTE_REPS):
            seed=CAL_SEED+101*i+10007*rep
            path=out/f"quote-{L}-{shape}-{seed}.txt"
            cmd=["/usr/bin/timeout","--kill-after=2s","120s",str(binary),"quote",str(L),shape,str(seed)]
            wall=run_command(cmd,path,path.with_suffix(".stderr"))
            marker,ns,n=path.read_text().split()
            ns,n=int(ns),int(n)
            assert marker=="QUOTE" and 0<ns<=wall and n==4
            checks+=n;samples.append(ns)
            rec={"key":key(L,shape),"seed":seed,"build_ns":ns,"wall_ns":wall,
                 "checks":n,"sha256":digest(path)}
            records.append(rec);write(path.with_suffix(".json"),rec)
        quotes[key(L,shape)]=int(st.median(samples))
        key_bills[key(L,shape)]=time.perf_counter_ns()-started
    frozen={"schema":1,"quotes_ns":quotes,"quote_records":records,
            "key_calibration_wall_ns":key_bills,
            "calibration_wall_ns":time.perf_counter_ns()-start,
            "quote_checks":checks,"calibration_seed":CAL_SEED,
            "confirmation_seed":CONF_SEED,"quote_reps":QUOTE_REPS,
            "policy":"rent: immediate geometry admission OR prior saturated fallback cost >= frozen build quote; rent_only: cost condition only"}
    assert checks==len(KEYS)*QUOTE_REPS*4
    write(policy,frozen)
    print(json.dumps({"ix44_calibration":frozen},sort_keys=True),flush=True)

def make_plan(case,seed):
    _,L,shape,geom,life,epochs,nq=case
    rng=random.Random(seed+70913)
    out=[];version=0
    while len(out)<epochs:
        if life=="fixed":n=epochs
        elif life=="single":n=1
        elif life=="bursts":n=rng.choice([1,1,2,3,8,16,32])
        else:raise ValueError(life)
        n=min(n,epochs-len(out))
        for age in range(n):
            if geom=="sparsefirst":g="sparse" if age%8<4 else "dense"
            elif geom=="alternate":g="dense" if len(out)%8<4 else "sparse"
            else:g=geom
            out.append((version,g))
        version+=1
    assert len(out)==epochs
    return out

def parse(path,case,arm,plan):
    _,L,shape,geom,life,epochs,nq=case
    q={};t={};end=None
    for line in path.read_text().splitlines():
        a=line.split()
        if a[0]=="Q":
            _,i,j,l,h,D,z=a
            i,j,l,h,D=map(int,(i,j,l,h,D))
            assert 0<=i<epochs and 0<=j<nq and (i,j) not in q
            assert D>0 and l<=h and 100*(h-l)<=D
            q[i,j]=(l,h,D,None if z=="-" else int(z))
        elif a[0]=="T":
            i=int(a[1]);assert i not in t and len(a)==2+len(FIELDS)
            t[i]=dict(zip(FIELDS,map(int,a[2:])))
        elif a[0]=="END":
            assert end is None
            end=tuple(map(int,a[1:]))
        else:raise ValueError(line)
    assert list(t)==list(range(epochs)) and len(q)==epochs*nq
    assert end==(epochs,sum(x["built"] for x in t.values()))
    assert all(x["version"]==plan[i][0] for i,x in t.items())
    assert all(x["service"]>0 and x["service"]<=x["cumulative"] for x in t.values())
    assert all(t[i]["cumulative"]>t[i-1]["cumulative"] for i in range(1,epochs))
    for i,row in t.items():
        assert row["route"] in (0,1,2) and row["built"] in (0,1)
        assert 0<=row["build_ns"]<=row["service"] and 0<=row["fallback_ns"]<=row["service"]
        assert bool(row["build_ns"])==bool(row["built"])
        for j in range(nq):
            assert (q[i,j][3] is not None)==(arm=="reference" or row["route"] in (1,2))
    return q,t

def run(binary,out,case,seed,arm,quote,plan_path,plan):
    name,L,shape,geom,life,epochs,nq=case
    path=out/f"{name}-{seed}-{arm}.tsv"
    rss=path.with_suffix(".rss")
    cmd=["/usr/bin/timeout","--kill-after=2s","120s","/usr/bin/time","-f","%M %e %U %S","-o",str(rss),
         str(binary),arm,str(L),shape,str(nq),str(seed),str(quote)]
    with plan_path.open("rb") as plan_file:
        wall=run_command(cmd,path,path.with_suffix(".stderr"),plan_file)
    q,t=parse(path,case,arm,plan)
    peak,elapsed,user,system=rss.read_text().split()
    native=t[epochs-1]["cumulative"]
    service=sum(v["service"] for v in t.values())
    assert 0<service<=native<=wall
    rec={"case":name,"seed":seed,"arm":arm,"quote_ns":quote,"wall_ns":wall,
         "service_ns":service,"native_ns":native,"non_epoch_ns":wall-native,
         "rss_kib":int(peak),"gnu_time_elapsed_seconds":float(elapsed),
         "gnu_time_cpu_seconds":float(user)+float(system),
         "build_ns":sum(v["build_ns"] for v in t.values()),
         "fallback_ns":sum(v["fallback_ns"] for v in t.values()),
         "queries":len(q),"sha256":digest(path),"plan_sha256":digest(plan_path)}
    return rec,q,t,path

def check(ref,got):
    assert set(ref)==set(got)
    n=0
    for k,(lo,hi,D,z) in got.items():
        a,b,d,c=ref[k]
        assert D==d and lo<=a<=b<=hi and c is not None,(k,lo,hi,a,b)
        if z is not None:
            assert z==c,(k,z,c)
            n+=1
    return len(got),n

def audit(arm,trace,eligibility,plan,quote):
    """Reconstruct every decision without the worker's admission state."""
    live=False;spent=0;age=0;previous=None
    counts={"builds":0,"hits":0,"fallback_epochs":0,"invalidations":0,
            "geometry_builds":0,"rent_builds":0,"repeat_builds":0}
    build_times=[]
    for i,(version,g) in enumerate(plan):
        x=trace[i];changed=version!=previous
        if changed:
            counts["invalidations"]+=int(live);live=False;spent=0;age=0
        previous=version;age+=1
        e=eligibility[i]
        expected_e=-1 if live or arm in ("eager","reference") else int(e)
        assert x["changed"]==int(changed) and x["age"]==age
        assert x["eligible"]==expected_e and x["live"]==int(live)
        assert x["spent_before"]==spent
        if arm=="reference":
            buy=False;route=0;built=False
        else:
            buy=(arm=="eager" or (arm=="hit" and e) or (arm=="repeat2" and (e or age>=2))
                 or (arm=="rent" and (e or spent>=quote)) or (arm=="rent_only" and spent>=quote))
            built=not live and buy
            route=2 if live or built else (1 if e else 0)
        assert x["route"]==route and x["built"]==int(built),(arm,i,x,buy)
        if built:
            counts["builds"]+=1;build_times.append(x["build_ns"])
            if arm in ("hit","repeat2","rent") and e:counts["geometry_builds"]+=1
            elif arm in RENT:counts["rent_builds"]+=1
            elif arm=="repeat2":counts["repeat_builds"]+=1
        elif live:counts["hits"]+=1
        if arm!="reference" and route!=2:
            counts["fallback_epochs"]+=1
            assert x["fallback_ns"]>0
            if arm in RENT:spent=min(quote,spent+x["fallback_ns"])
        else:assert x["fallback_ns"]==0
        assert x["spent_after"]==spent
        live=live or built
    if arm!="reference":assert counts["builds"]+counts["hits"]+counts["fallback_epochs"]==len(plan)
    return counts,build_times

def confirm(binary,out,policy):
    raw=policy.read_bytes();frozen=json.loads(raw)
    assert frozen["schema"]==1 and frozen["confirmation_seed"]==CONF_SEED
    assert set(frozen["quotes_ns"])=={key(*k) for k in KEYS}
    assert all(type(v) is int and 0<v<=10**10 for v in frozen["quotes_ns"].values())
    bill=frozen["calibration_wall_ns"]
    rows=[];refs=[];checks=centers=0;reports={}
    for i,case in enumerate(CASES):
        name,L,shape,geom,life,epochs,nq=case
        k=key(L,shape);quote=frozen["quotes_ns"][k];paired=[]
        for rep in range(REPS):
            seed=CONF_SEED+101*i+10007*rep
            plan=make_plan(case,seed)
            plan_path=out/f"{name}-{seed}-plan.txt"
            plan_path.write_text("".join(f"{v} {g}\n" for v,g in plan))
            rr,r,rt,rpath=run(binary,out,case,seed,"reference",0,plan_path,plan)
            refs.append(rr);write(rpath.with_suffix(".json"),rr)
            seen={};traces={};paths={}
            order=ARMS[(i+rep)%len(ARMS):]+ARMS[:(i+rep)%len(ARMS)]
            for arm in order:
                rec,q,t,path=run(binary,out,case,seed,arm,quote if arm in RENT else 0,plan_path,plan)
                a,b=check(r,q);checks+=a;centers+=b
                seen[arm]=rec;traces[arm]=t;paths[arm]=path
            e=[bool(traces["batch"][j]["eligible"]) for j in range(epochs)]
            audit("reference",rt,e,plan,0)
            for arm in ARMS:
                counts,times=audit(arm,traces[arm],e,plan,quote if arm in RENT else 0)
                rec=seen[arm];rec["lifecycle"]=counts
                rec["build_time_median_ns"]=st.median(times) if times else None
                rec["build_to_quote_median"]=st.median(times)/quote if times else None
                rows.append(rec);write(paths[arm].with_suffix(".json"),rec)
            paired.append({"seed":seed,"plan_sha256":digest(plan_path),"versions":plan[-1][0]+1,
                           "arms":{a:{k:seen[a][k] for k in ("wall_ns","service_ns","build_ns","fallback_ns","lifecycle","build_to_quote_median")} for a in ARMS}})
        med={a:st.median(p["arms"][a]["wall_ns"] for p in paired) for a in ARMS}
        svc={a:st.median(p["arms"][a]["service_ns"] for p in paired) for a in ARMS}
        counts={a:{k:sum(p["arms"][a]["lifecycle"][k] for p in paired) for k in paired[0]["arms"][a]["lifecycle"]} for a in ARMS}
        report={"paired_trials":REPS,"quote_ns":quote,"median_wall_ns":med,"median_service_ns":svc,
                "lifecycle":counts,"rent_speedup_vs_hit":med["hit"]/med["rent"],
                "rent_to_eager_ratio":med["rent"]/med["eager"],
                "rent_wins_vs_eager":sum(p["arms"]["rent"]["wall_ns"]<p["arms"]["eager"]["wall_ns"] for p in paired),
                "rent_median_savings_vs_hit_after_key_bill_ns":med["hit"]-med["rent"]-frozen["key_calibration_wall_ns"][k]}
        reports[name]=report
        write(out/(name+"-paired.json"),paired)
        print(json.dumps({"case":name,"report":report},sort_keys=True),flush=True)
    assert policy.read_bytes()==raw
    planned=sum(c[5]*c[6] for c in CASES)*REPS*len(ARMS)
    assert checks==planned==108288
    assert len(rows)==len(CASES)*REPS*len(ARMS) and len(refs)==len(CASES)*REPS
    totals={a:sum(r["wall_ns"] for r in rows if r["arm"]==a) for a in ARMS}
    service={a:sum(r["service_ns"] for r in rows if r["arm"]==a) for a in ARMS}
    cold={a:sum(r["wall_ns"] for r in rows if r["arm"]==a and r["case"] in COLD) for a in ARMS}
    all_in={a:totals[a]+(bill if a in RENT else 0) for a in ARMS}
    lifecycle={a:{k:sum(r["lifecycle"][k] for r in rows if r["arm"]==a) for k in rows[0]["lifecycle"]} for a in ARMS}
    assert lifecycle["rent"]["rent_builds"]>0 and lifecycle["rent_only"]["rent_builds"]>0
    gates={"cold_speedup_vs_hit":cold["hit"]/cold["rent"]>=1.15,
           "worker_cost_vs_eager":totals["rent"]<=1.05*totals["eager"],
           "all_in_cost_vs_eager":all_in["rent"]<=1.05*totals["eager"]}
    result={"policy_sha256":hashlib.sha256(raw).hexdigest(),"calibration_wall_ns":bill,
            "quotes_ns":frozen["quotes_ns"],"quote_checks":frozen["quote_checks"],
            "cases":len(CASES),"paired_trials":len(CASES)*REPS,"timed_workers":len(rows),
            "reference_workers":len(refs),"interval_checks":checks,"integer_center_checks":centers,
            "worker_wall_ns":totals,"service_ns":service,"all_in_wall_ns":all_in,"cold_wall_ns":cold,
            "cold_rent_speedup_vs_hit":cold["hit"]/cold["rent"],
            "rent_worker_to_eager_ratio":totals["rent"]/totals["eager"],
            "rent_all_in_to_eager_ratio":all_in["rent"]/totals["eager"],
            "lifecycle":lifecycle,"case_reports":reports,"gate_components":gates,
            "advancement_gate":all(gates.values()),"max_worker_rss_kib":max(r["rss_kib"] for r in rows+refs),
            "qpu_seconds":0}
    write(out/"summary.json",result)
    print(json.dumps({"ix44_confirmation":result},sort_keys=True),flush=True)

if __name__=="__main__":
    a=argparse.ArgumentParser()
    a.add_argument("mode",choices=["cal","confirm"])
    a.add_argument("binary",type=Path);a.add_argument("out",type=Path);a.add_argument("policy",type=Path)
    args=a.parse_args();args.out.mkdir(parents=True,exist_ok=False)
    (calibrate if args.mode=="cal" else confirm)(args.binary.resolve(),args.out,args.policy)
