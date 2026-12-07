"""TG-SHOR-05 hardware analysis: exact sample-size-only amendment."""
import argparse,json,math
from pathlib import Path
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
    ck(reg["id"]=="TG-SHOR-05" and reg["hardware_ready_cpu_only"] and reg["alpha"]==.05 and reg["primary_family_size"]==2 and reg["shots_per_pub"]==2048 and reg["total_shots"]==32768,"contract")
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
            "total_shots":32768,"alpha":.05,"family_size":2,"contrast_radius":h,"means":means,"contrasts":contrasts,"quality":quality,
            "primary_x_loss":contrasts["X"]["interval"][1]<0,"primary_y_bias":contrasts["Y"]["excludes_zero"],
            "interpretable_discrepancy":all(quality.values()) and (contrasts["X"]["interval"][1]<0 or contrasts["Y"]["excludes_zero"]),
            "per_pub":rows}

def descriptive(reg,counts,result):
    rows=result["per_pub"]
    matched={}
    for name,c in counts.items():
        k=rows[name]["command"];n=rows[name]["recorded_prefix_counts"][k]
        matched[name]=sum(v*(1-2*(int(b,2)>>2)) for b,v in c.items() if int(b,2)&3==k)/n
    def avg(a):
        a=list(a)
        return sum(a)/len(a)
    by=[]
    for k in range(4):
        row={"command":k,"prefix":format(k,"02b")}
        for axis in ("X","Y"):
            s=rows[f"static_p{k}_{axis}"];d=rows[f"dynamic_p{k}_{axis}"]
            row[axis]={"static":s["mean"],"dynamic":d["mean"],"difference":d["mean"]-s["mean"],
                "model_difference":d["recorded_prefix_model_mean"]-s["recorded_prefix_model_mean"],
                "adjusted_difference":d["residual_mean"]-s["residual_mean"],
                "matched_prefix_difference":matched[f"dynamic_p{k}_{axis}"]-matched[f"static_p{k}_{axis}"]}
        by.append(row)
    means=result["means"];c=result["contrasts"]
    return {"scope":"retrospective, no additional confirmatory contrasts; equal-weight command means and ideal recorded-prefix decomposition",
        "min_prefix_match":min(v["prefix_match"] for v in rows.values()),"max_prefix_match":max(v["prefix_match"] for v in rows.values()),
        "by_command":by,"model_contrasts":{a:avg(r[a]["model_difference"] for r in by) for a in ("X","Y")},
        "matched_prefix_contrasts":{a:avg(r[a]["matched_prefix_difference"] for r in by) for a in ("X","Y")},
        "q136_initial_one_minus_zero_x":{m:avg(rows[f"{m}_p{k}_X"]["mean"] for k in (2,3))-avg(rows[f"{m}_p{k}_X"]["mean"] for k in (0,1)) for m in ("static","dynamic")},
        "response_phase_deg":{m:math.degrees(math.atan2(means[m]["Y"],means[m]["X"])) for m in ("static","dynamic")},
        "response_magnitude":{m:math.hypot(means[m]["X"],means[m]["Y"]) for m in ("static","dynamic")},
        "difference_norm_point":math.hypot(c["X"]["estimate"],c["Y"]["estimate"]),
        "difference_norm_rectangle_upper":math.hypot(*(max(map(abs,c[a]["interval"])) for a in ("X","Y")))}

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("registry",type=Path);p.add_argument("--counts",type=Path,required=True);p.add_argument("--out",type=Path,required=True)
    a=p.parse_args()
    # The caller must construct a shot-amended registry from verified execution authorization.
    r=load(a.registry);c=load(a.counts);result=analyze(r,c)
    write(a.out,result)
    print(json.dumps(result,sort_keys=True,separators=(",",":")))
