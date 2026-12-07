"""Frozen TG-SHOR-04 analysis, independent bounded shot model."""
import argparse,json,math
from pathlib import Path
def ck(x,msg):
    if not x:raise ValueError(msg)
def load(p):return json.loads(p.read_text())
def analyze(reg,counts):
    ck(reg["id"]=="TG-SHOR-04" and reg["hardware_ready"] and len(reg["groups"])==2,"frozen registry")
    arms=["coherent4","block3","block2","recycle1"];N=reg["shots_per_pub"];good=set(reg["success_bins"])
    ck(N==1024 and reg["phase_bits"]==4 and good=={5,6,10,11},"frozen contract")
    names=[n for g in reg["groups"] for n in g["order"]]
    ck(len(names)==len(set(names))==len(counts)==12 and set(names)==set(counts),"PUB roster")
    obs={};controls={}
    for name,c in counts.items():
        ck(isinstance(c,dict) and all(isinstance(k,str) and len(k)==4 and set(k)<={"0","1"} and type(v) is int and v>=0 for k,v in c.items()) and sum(c.values())==N,"counts "+name)
        if "feedback" in name:controls[name]=c.get("1111" if name.endswith("1") else "0000",0)/N
        else:obs[name]=sum(v for k,v in c.items() if int(k,2) in good)/N
    alpha=.05;family=7;h=math.sqrt(math.log(2*family/alpha)/(4*N));hd=math.sqrt(2)*h
    means={a:(obs["j1_"+a]+obs["j2_"+a])/2 for a in arms}
    intervals={a:{"estimate":x,"interval":[max(0,x-h),min(1,x+h)]} for a,x in means.items()}
    diff={}
    for a in arms[1:]:
        d=means[a]-means["coherent4"];diff[a]={"estimate":d,"interval":[d-hd,d+hd],"above_zero":d-hd>0}
    # Pilot gate only; no claim of <=2 pp noninferiority.
    widths={a:reg["arms"][a]["selected"]["active_physical_wires"] for a in arms}
    parts={"both_lower_above_uniform":all(intervals[a]["interval"][0]>.25 for a in ("coherent4","block2")),
           "block2_lower_difference_at_least_minus_0p075":diff["block2"]["interval"][0]>=-.075,
           "block2_active_width_reduction_at_least_15pct":widths["block2"]<=.85*widths["coherent4"],
           "feedback_controls_at_least_90pct":all(v>=.90 for v in controls.values()) and len(controls)==4}
    return {"scope":"public toy order recovery, seven simultaneous fixed Hoeffding contrasts, conditional on independent bounded shots; dynamic pilot only",
            "shots":sum(sum(v.values()) for v in counts.values()),"alpha":alpha,"family_size":family,
            "primary_pair":["coherent4","block2"],"success":intervals,"differences_vs_coherent":diff,
            "per_job":obs,"feedback_control_success":controls,"active_physical_wires":widths,"gate_components":parts,
            "pilot_advancement":all(parts.values())}
def selftest(reg):
    c={}
    for j in (1,2):
        for a in ("coherent4","block3","block2","recycle1"):
            c[f"j{j}_{a}"]={"0101":500,"0000":524}
        c[f"j{j}_feedback0"]={"0000":1024};c[f"j{j}_feedback1"]={"1111":1024}
    r=analyze(reg,c);ck(r["pilot_advancement"],"positive control")
    c["j1_feedback1"]={"0000":1024};ck(not analyze(reg,c)["pilot_advancement"],"feedback failure")
    c["j1_block2"]={"0000":1};failed=False
    try:analyze(reg,c)
    except ValueError:failed=True
    ck(failed,"malformed counts");return {"analyzer_controls":3,"status":"passed"}
if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("registry",type=Path);p.add_argument("--counts",type=Path);p.add_argument("--out",type=Path);p.add_argument("--selftest",action="store_true");a=p.parse_args()
    r=load(a.registry)
    if a.selftest:
        result=selftest(r) if r["hardware_ready"] else {"status":"no hardware-ready arms"}
    else:
        ck(a.counts is not None and a.out is not None,"counts and output required");result=analyze(r,load(a.counts))
        with a.out.open("x") as f:json.dump(result,f,indent=2,allow_nan=False);f.write("\n")
    print(json.dumps(result,sort_keys=True))
