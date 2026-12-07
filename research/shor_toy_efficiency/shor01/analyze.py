"""Analyze frozen SHOR-01 raw counting-register results; CPU only."""
import argparse,json,math
from pathlib import Path
def ck(ok,msg):
    if not ok:raise ValueError(msg)
def load(p):return json.loads(p.read_text())
def analyze(reg,counts):
    ck(reg["hardware_ready"] and len(reg["groups"])==2,"no frozen experiment")
    shots=reg["shots_per_pub"];m=reg["hardware_case"][2];good=set(reg["success_bins"])
    order=[n for g in reg["groups"] for n in g["order"]]
    ck(set(order)==set(counts) and len(order)==len(counts),"PUB roster")
    obs={}
    for name,c in counts.items():
        ck(isinstance(c,dict) and all(isinstance(k,str) and len(k)==m and set(k)<={"0","1"} and type(v) is int and v>=0 for k,v in c.items()) and sum(c.values())==shots,"counts "+name)
        obs[name]=sum(v for k,v in c.items() if int(k,2) in good)/shots
    arms=reg["selected_arms"];comparisons=[(reg["primary_pair"][0],reg["primary_pair"][1])]
    if len(arms)==3:comparisons.append(("structured_exact",arms[-1]))
    # Family: raw success for each arm plus each matched difference. Two job means equally weighted.
    tests=len(arms)+len(comparisons);alpha=.05
    h=math.sqrt(math.log(2*tests/alpha)/(4*shots));hd=math.sqrt(2)*h
    estimates={a:(obs[f"j1_{a}"]+obs[f"j2_{a}"])/2 for a in arms}
    rows={}
    for a,b in comparisons:
        d=estimates[b]-estimates[a]
        rows[f"{b}_minus_{a}"]={"estimate":d,"interval":[d-hd,d+hd],"improved":d-hd>0}
    return {"scope":"finite toy order recovery, fixed success bins, raw independent bounded shot model; no general Shor or factoring scaling claim",
            "total_shots":sum(g["total_shots"] for g in reg["groups"]),"success_bins":sorted(good),
            "primary_pair":reg["primary_pair"],"success":{a:{"estimate":v,"interval":[max(0,v-h),min(1,v+h)]} for a,v in estimates.items()},
            "differences":rows,"per_job":obs,"family_size":tests,"alpha":alpha,"readout_descriptive":{k:c for k,c in counts.items() if "_readout_" in k}}
if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("registry",type=Path);p.add_argument("counts",type=Path);p.add_argument("--out",type=Path,required=True);a=p.parse_args()
    r=analyze(load(a.registry),load(a.counts))
    with a.out.open("x") as f:json.dump(r,f,indent=2,allow_nan=False);f.write("\n")
    print(json.dumps(r,sort_keys=True))
