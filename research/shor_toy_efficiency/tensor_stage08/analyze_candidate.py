"""Frozen aggregate XY analysis for the CPU-only TG08 candidate.

No provider calls. All observed outcomes are retained even on a schedule-gate
failure; only matched-schedule interpretation is gated.
"""
import argparse,json,math
from pathlib import Path
from schedule_gate import audit
MODES=("static","dynamic");TIMINGS=("early","late");AXES=("X","Y")
COMMANDS=(0,3)
def ck(x,msg):
    if not x:raise ValueError(msg)
def clip(x):return max(-1.,min(1.,x))
def sub(a,b):return [a[0]-b[1],a[1]-b[0]]
def prod(a,b):
    z=[x*y for x in a for y in b];return [min(z),max(z)]
def absrange(a):return [0. if a[0]<=0<=a[1] else min(map(abs,a)),max(map(abs,a))]
def normrange(x,y):
    a,b=absrange(x),absrange(y);return [math.hypot(a[0],b[0]),math.hypot(a[1],b[1])]
def analyze(reg,counts,schedules=None):
    N=reg["shots_per_pub"];alpha=.05
    ck(reg["id"]=="TG-SHOR-08" and reg["cpu_candidate_ready"] and N==256 and reg["pubs"]==16 and reg["total_shots"]==4096,"frozen CPU contract")
    ck(len(reg["order"])==len(set(reg["order"]))==len(counts)==16 and set(reg["order"])==set(counts),"roster")
    rows={}
    for row in reg["registry_rows"]:
        name=row["name"];mode,timing,cmd,axis=(row[k] for k in ("mode","timing","command","axis"))
        c=counts[name]
        ck(name==f"{mode}_{timing}_p{cmd}_{axis}" and mode in MODES and timing in TIMINGS and cmd in COMMANDS and axis in AXES,"PUB identity")
        ck(isinstance(c,dict) and all(isinstance(k,str) and len(k)==4 and set(k)<={"0","1"} and type(v) is int and v>=0 for k,v in c.items()) and sum(c.values())==N,"counts "+name)
        prefix=[0]*4;t=w=tw=correct_t=0
        for k,v in c.items():
            y=int(k,2);u=y&3;x=1-2*((y>>2)&1);z=1-2*((y>>3)&1)
            prefix[u]+=v;t+=x*v;w+=z*v;tw+=x*z*v
            if u==cmd:correct_t+=x*v
        rows[name]={"mode":mode,"timing":timing,"command":cmd,"axis":axis,
            "prefix_match":prefix[cmd]/N,"prefix_counts":prefix,"target_X":t/N,
            "witness_sign_mean":w/N,"joint_sign_mean":tw/N,
            "target_X_correct_prefix":correct_t/prefix[cmd] if prefix[cmd] else None}
    h=math.sqrt(math.log(16/alpha)/N);means={};rectangles={};norms={}
    for mode in MODES:
        for timing in TIMINGS:
            k=f"{mode}_{timing}"
            means[k]={a:sum(rows[f"{k}_p{c}_{a}"]["witness_sign_mean"] for c in COMMANDS)/2 for a in AXES}
            rectangles[k]={a:[clip(v-h),clip(v+h)] for a,v in means[k].items()}
            norms[k]=normrange(rectangles[k]["X"],rectangles[k]["Y"])
    loss={};transverse={};flags={}
    for mode in MODES:
        late,early=f"{mode}_late",f"{mode}_early"
        loss[mode]=sub(norms[late],norms[early])
        a,b=rectangles[late],rectangles[early]
        transverse[mode]=sub(prod(a["X"],b["Y"]),prod(a["Y"],b["X"]))
        flags[mode]={"aggregate_norm_loss":loss[mode][0]>0,
            "transverse_response":transverse[mode][0]>0 or transverse[mode][1]<0}
    quality={"prefix_match_all_at_least_0p90":all(r["prefix_match"]>=.90 for r in rows.values()),
             "late_X_both_at_least_0p85":all(means[f"{m}_late"]["X"]>=.85 for m in MODES)}
    sch=audit(reg,schedules) if schedules is not None else None
    return {"id":reg["id"],"scope":"eight simultaneous bounded-sign mean intervals and derived aggregate vector bounds; no microscopic or entangled-state inference",
        "total_shots":16*N,"alpha":alpha,"family_size":8,"halfwidth":h,"means":means,
        "rectangles":rectangles,"norm_intervals":norms,"exposure_loss_intervals":loss,
        "transverse_intervals":transverse,"flags":flags,"quality":quality,
        "extra_dynamic_loss_interval":sub(loss["dynamic"],loss["static"]),
        "schedule_audit":sch,"matched_schedule_interpretation":bool(sch and sch["matched_schedule_pass"] and all(quality.values())),
        "per_pub":rows}
def selftest(reg):
    def fixture(kind):
        counts={}
        for row in reg["registry_rows"]:
            c=row["command"];axis=row["axis"];early=row["timing"]=="early"
            v=1. if axis=="X" else 0.
            if early and kind=="attenuation":v=.5 if axis=="X" else 0.
            if early and kind=="rotation":v=.5 if axis=="X" else math.sqrt(.75)
            n=round(256*(1+v)/2)
            counts[row["name"]]={format(c,"04b"):n,format(c+8,"04b"):256-n}
        return counts
    n=analyze(reg,fixture("null"));a=analyze(reg,fixture("attenuation"));p=analyze(reg,fixture("rotation"))
    ck(not any(v for row in n["flags"].values() for v in row.values()),"null control")
    ck(all(v["aggregate_norm_loss"] and not v["transverse_response"] for v in a["flags"].values()),"norm loss fixture")
    ck(all(v["transverse_response"] and not v["aggregate_norm_loss"] for v in p["flags"].values()),"rotation fixture")
    ck(not a["matched_schedule_interpretation"],"absent schedule blocks interpretation")
    bad=fixture("null");bad[reg["order"][0]]={"0000":1}
    failed=False
    try:analyze(reg,bad)
    except ValueError:failed=True
    ck(failed,"invalid shots fixture")
    return {"analyzer_controls":5,"status":"passed","halfwidth":a["halfwidth"]}
if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("registry",type=Path);p.add_argument("--counts",type=Path);p.add_argument("--schedule",type=Path);p.add_argument("--out",type=Path);p.add_argument("--selftest",action="store_true");a=p.parse_args()
    r=json.loads(a.registry.read_text())
    result=selftest(r) if a.selftest else analyze(r,json.loads(a.counts.read_text()),json.loads(a.schedule.read_text()) if a.schedule else None)
    if a.out:
        with a.out.open("x") as f:json.dump(result,f,indent=2,allow_nan=False);f.write("\n")
    print(json.dumps(result,sort_keys=True,allow_nan=False))
