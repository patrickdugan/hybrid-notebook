"""Frozen two-contrast phase-feedback diagnostic and prospective power controls."""
import argparse,json,math
from pathlib import Path
import numpy as np
def ck(ok,msg):
    if not ok:raise ValueError(msg)
def load(p):return json.loads(p.read_text())
def write(p,x):
    with p.open("x") as f:json.dump(x,f,indent=2,allow_nan=False);f.write("\n")
def phase(reg,p):return sum(reg["angles"][k] for k in range(2) if p>>k&1)
def predicted(reg,mode,cmd,recorded,axis):
    theta=phase(reg,recorded)-phase(reg,cmd) if mode=="dynamic" else 0.
    return math.cos(theta) if axis=="X" else math.sin(theta)
def analyze(reg,counts):
    ck(reg["id"]=="TG-SHOR-05" and reg["hardware_ready_cpu_only"] and reg["alpha"]==.05 and reg["primary_family_size"]==2 and reg["shots_per_pub"]==512 and reg["total_shots"]==8192,"contract")
    N=reg["shots_per_pub"]
    ck(len(reg["order"])==len(set(reg["order"]))==len(counts)==16 and set(reg["order"])==set(counts),"roster")
    rows={}
    for mode in ("static","dynamic"):
        for cmd in range(4):
            for axis in ("X","Y"):
                name=f"{mode}_p{cmd}_{axis}";c=counts[name]
                ck(isinstance(c,dict) and all(isinstance(k,str) and len(k)==4 and k[0]=="0" and set(k)<={"0","1"} and type(v) is int and v>=0 for k,v in c.items()) and sum(c.values())==N,"counts "+name)
                obs=0.;expected=0.;prefix=[0]*4
                for k,n in c.items():
                    y=int(k,2);u=y&3;b=y>>2
                    obs+=n*(1-2*b);expected+=n*predicted(reg,mode,cmd,u,axis);prefix[u]+=n
                rows[name]={"mode":mode,"command":cmd,"axis":axis,"mean":obs/N,"recorded_prefix_counts":prefix,"prefix_match":prefix[cmd]/N,
                            "recorded_prefix_model_mean":expected/N,"residual_mean":(obs-expected)/N}
    # Equal-weight command averages, one independent shot model, two contrasts.
    h=math.sqrt(math.log(4/.05)/N)
    means={mode:{axis:sum(rows[f"{mode}_p{cmd}_{axis}"]["mean"] for cmd in range(4))/4 for axis in ("X","Y")} for mode in ("static","dynamic")}
    contrasts={}
    for axis in ("X","Y"):
        d=means["dynamic"][axis]-means["static"][axis]
        contrasts[axis]={"estimate":d,"interval":[d-h,d+h],"excludes_zero":d-h>0 or d+h<0,
                         "recorded_prefix_adjusted_descriptive":sum(rows[f"dynamic_p{cmd}_{axis}"]["residual_mean"]-rows[f"static_p{cmd}_{axis}"]["residual_mean"] for cmd in range(4))/4}
    quality={"static_x_mean_at_least_0p85":means["static"]["X"]>=.85,"all_prefix_match_at_least_0p90":all(v["prefix_match"]>=.90 for v in rows.values())}
    return {"id":reg["id"],"scope":"two simultaneous raw mean differences, independent bounded shot model; descriptive prefix adjustment, no mechanism identification",
            "total_shots":8192,"alpha":.05,"family_size":2,"contrast_radius":h,"means":means,"contrasts":contrasts,"quality":quality,
            "primary_x_loss":contrasts["X"]["interval"][1]<0,"primary_y_bias":contrasts["Y"]["excludes_zero"],
            "interpretable_discrepancy":all(quality.values()) and (contrasts["X"]["interval"][1]<0 or contrasts["Y"]["excludes_zero"]),
            "per_pub":rows}
def power(reg):
    N=reg["shots_per_pub"];trials=2500;rng=np.random.default_rng(431251);h=math.sqrt(math.log(4/.05)/N)
    cases=[
       ("matched_null",0.,.96,.96,0.),
       ("prefix_only_0p02",.02,.96,.96,0.),
       ("contrast_loss_0p10",.02,.96,.86,0.),
       ("contrast_loss_0p15",.02,.96,.81,0.),
       ("phase_bias_0p10rad",.02,.96,.96,.10),
       ("phase_bias_0p15rad",.02,.96,.96,.15)]
    result={}
    for name,flip,staticgain,dynamicgain,bias in cases:
        scores={};expect={};quality=np.ones(trials,dtype=bool)
        for mode,gain in (("static",staticgain),("dynamic",dynamicgain)):
            for axis in ("X","Y"):
                accum=np.zeros(trials);expected=0.
                for cmd in range(4):
                    p=np.zeros(8)
                    for u in range(4):
                        flips=(u^cmd).bit_count();weight=flip**flips*(1-flip)**(2-flips)
                        theta=phase(reg,u)-phase(reg,cmd)+bias if mode=="dynamic" else 0.
                        v=gain*(math.cos(theta) if axis=="X" else math.sin(theta))
                        p[u]=weight*(1+v)/2;p[u+4]=weight*(1-v)/2
                    ck(abs(float(p.sum())-1)<1e-12 and np.all(p>=0),"synthetic probabilities")
                    a=rng.multinomial(N,p,size=trials)
                    accum+=(a[:,:4].sum(axis=1)-a[:,4:].sum(axis=1))/(4*N)
                    expected+=float(p[:4].sum()-p[4:].sum())/4
                    quality&=(a[:,cmd]+a[:,cmd+4])/N>=.90
                scores[mode,axis]=accum;expect[mode,axis]=expected
        quality&=scores["static","X"]>=.85
        dx=scores["dynamic","X"]-scores["static","X"];dy=scores["dynamic","Y"]-scores["static","Y"]
        x=dx+h<0;y=np.abs(dy)>h
        result[name]={"trials":trials,"population_x_difference":expect["dynamic","X"]-expect["static","X"],"population_y_difference":expect["dynamic","Y"]-expect["static","Y"],
                      "x_loss_detection":float(np.mean(x)),"y_bias_detection":float(np.mean(y)),
                      "quality_pass":float(np.mean(quality)),"any_interpretable_discrepancy":float(np.mean(quality&(x|y)))}
    return {"seed":431251,"trials_per_scenario":trials,"total_trials":trials*len(cases),"scope":"independent synthetic shots, illustrative prefix errors, no Fez prediction","contrast_radius":h,"scenarios":result}
def selftest(reg):
    c={}
    for name in reg["order"]:
        mode,word,axis=name.split("_");cmd=int(word[1:])
        c[name]={format(cmd,"04b"):512} if axis=="X" else {format(cmd,"04b"):256,format(cmd+4,"04b"):256}
    ideal=analyze(reg,c)
    ck(not ideal["interpretable_discrepancy"] and all(ideal["quality"].values()),"ideal fixture")
    for cmd in range(4):c[f"dynamic_p{cmd}_X"]={format(cmd,"04b"):448,format(cmd+4,"04b"):64}
    ck(analyze(reg,c)["primary_x_loss"],"X loss fixture")
    for cmd in range(4):c[f"dynamic_p{cmd}_Y"]={format(cmd,"04b"):320,format(cmd+4,"04b"):192}
    ck(analyze(reg,c)["primary_y_bias"],"Y bias fixture")
    c["dynamic_p0_X"]={"1000":512};failed=False
    try:analyze(reg,c)
    except ValueError:failed=True
    ck(failed,"invalid padding fixture")
    return {"analyzer_controls":4,"status":"passed","power":power(reg)}
if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("registry",type=Path);p.add_argument("--counts",type=Path);p.add_argument("--out",type=Path,required=True);p.add_argument("--selftest",action="store_true");a=p.parse_args()
    r=load(a.registry);result=selftest(r) if a.selftest else analyze(r,load(a.counts));write(a.out,result)
    print("TG05_ANALYSIS "+json.dumps(result,sort_keys=True,separators=(",",":")),flush=True)
