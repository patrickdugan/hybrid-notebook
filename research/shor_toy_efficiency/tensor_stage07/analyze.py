"""Frozen generic Ramsey exposure estimands and synthetic mechanism-identification gym."""
import argparse,json,math
from pathlib import Path
import numpy as np
def ck(ok,msg):
    if not ok:raise ValueError(msg)
def write(p,x):
    with p.open("x") as f:json.dump(x,f,indent=2,allow_nan=False);f.write("\n")
def phase(reg,u):return sum(a for k,a in enumerate(reg["angles"]) if u>>k&1)
def analyze(reg,counts):
    N=reg["shots_per_pub"]
    ck(reg["id"]=="TG-SHOR-07" and reg["cpu_ready"] and N==512 and reg["pubs"]==16 and reg["alpha"]==.05 and reg["primary_family_size"]==2,"contract")
    ck(len(reg["order"])==len(set(reg["order"]))==len(counts)==16 and set(reg["order"])==set(counts),"roster")
    rows={}
    for name in reg["order"]:
        mode,timing,p=name.split("_");cmd=int(p[1:]);c=counts[name]
        ck(isinstance(c,dict) and all(isinstance(k,str) and len(k)==4 and set(k)<={"0","1"} and type(v) is int and v>=0 for k,v in c.items()) and sum(c.values())==N,"counts "+name)
        prefix=[0]*4;t=w=matched=nmatch=0
        for k,v in c.items():
            y=int(k,2);u=y&3;x=1-2*((y>>2)&1);z=1-2*((y>>3)&1)
            prefix[u]+=v;t+=x*v;w+=z*v
            if u==cmd:nmatch+=v;matched+=x*v
        rows[name]={"mode":mode,"timing":timing,"command":cmd,"prefix_match":nmatch/N,
                    "target_X":t/N,"witness_X":w/N,"target_X_correct_prefix":matched/nmatch if nmatch else None,
                    "prefix_counts":prefix}
    def group(mode,timing,key):
        return sum(rows[f"{mode}_{timing}_p{u}"][key] for u in range(4))/4
    h=math.sqrt(math.log(4/.05)/N)
    contrasts={}
    for mode in ("static","dynamic"):
        late=group(mode,"late","witness_X");early=group(mode,"early","witness_X")
        d=early-late
        contrasts[mode]={"early":early,"late":late,"estimate":d,"interval":[d-h,d+h],"loss_detected":d+h<0}
    quality={"all_prefix_match_at_least_0p90":all(r["prefix_match"]>=.90 for r in rows.values()),
             "late_witness_X_at_least_0p85":all(v["late"]>=.85 for v in contrasts.values())}
    return {"id":reg["id"],"shots":16*N,"contrast_radius":h,"primary_contrasts":contrasts,"quality":quality,
            "interpretable_exposure_loss":all(quality.values()) and any(v["loss_detected"] for v in contrasts.values()),"per_pub":rows,
            "scope":"two fixed early-minus-late witness X contrasts; target and prefix observations descriptive, independent bounded shots assumed"}
def law(reg,mode,timing,cmd,theta):
    eps,g,a,d,gw,w,c=theta
    dynamic=mode=="dynamic";early=timing=="early";p=np.zeros(16)
    for u in range(4):
        k=(u^cmd).bit_count();pu=eps**k*(1-eps)**(2-k)
        t=(g-a*(cmd>>1)-d*dynamic)*math.cos(phase(reg,u)-phase(reg,cmd) if dynamic else 0)
        witness=gw-w*early-c*early*dynamic
        ck(abs(t)<=1 and abs(witness)<=1,"synthetic moments")
        for x in (0,1):
            for z in (0,1):
                p[u+4*x+8*z]=pu*(1+(1-2*x)*t)*(1+(1-2*z)*witness)/4
    ck(abs(float(p.sum())-1)<1e-12 and np.all(p>=0),"joint normalization")
    return p
def gym(reg):
    N=reg["shots_per_pub"];trials=2500;rng=np.random.default_rng(431271);h=math.sqrt(math.log(4/.05)/N)
    # Restricted linear moment design: prefix-bit error; target response
    # conditional on correct prefix; spectator response. Both readout signs
    # are conditionally independent in this synthetic family.
    design=[];old=[]
    design.append([1,0,0,0,0,0,0]);old.append(design[-1])
    for m in (0,1):
      for e in (0,1):
       for u in range(4):
        t=[0,1,-(u>>1),-m,0,0,0];v=[0,0,0,0,1,-e,-m*e]
        design.extend([t,v]);old.append(t)
    ranks=[int(np.linalg.matrix_rank(x)) for x in (old,design)]
    ck(ranks==[4,7],"restricted design rank")
    roster=[tuple(name.split("_")) for name in reg["order"]]
    null=[.015,.97,0.,0.,.97,0.,0.]
    witness_alt=[.015,.97,0.,0.,.97,.15,0.]
    for m,e,p in roster:
        cmd=int(p[1:])
        x=law(reg,m,e,cmd,null);y=law(reg,m,e,cmd,witness_alt)
        ck(np.max(np.abs(x[:8]+x[8:]-y[:8]-y[8:]))<1e-12,"exact hidden-witness marginal")
    cases={
        "matched_null":[.015,.97,0.,0.,.97,0.,0.],
        "prefix_only":[.035,.97,0.,0.,.97,0.,0.],
        "reset_dependence_only":[.015,.97,.10,0.,.97,0.,0.],
        "target_conditional_only":[.015,.97,0.,.10,.97,0.,0.],
        "shared_exposure_0p10":[.015,.97,0.,0.,.97,.10,0.],
        "shared_exposure_0p15":[.015,.97,0.,0.,.97,.15,0.],
        "dynamic_extra_0p15":[.015,.97,0.,0.,.97,0.,.15],
        "combined":[.02,.97,.05,.03,.97,.12,.06]}
    out={}
    target_rows=[];wit_rows=[]
    for m,e,p in roster:
        md=int(m=="dynamic");early=int(e=="early");u=int(p[1:])
        target_rows.append([1,-(u>>1),-md]);wit_rows.append([1,-early,-early*md])
    tp=np.linalg.pinv(np.asarray(target_rows));wp=np.linalg.pinv(np.asarray(wit_rows))
    for name,theta in cases.items():
        all_t=[];all_w=[];all_eps=[];quality=np.ones(trials,dtype=bool);prefix_rows={}
        groups={(m,e):np.zeros(trials) for m in ("static","dynamic") for e in ("early","late")}
        for m,e,p in roster:
            u=int(p[1:]);a=rng.multinomial(N,law(reg,m,e,u,theta),size=trials)
            idx=np.arange(16);mask=idx%4==u
            pref=a[:,mask].sum(axis=1)
            quality&=pref/N>=.90
            t=(a[:,mask]*(1-2*((idx[mask]>>2)&1))).sum(axis=1)/np.maximum(pref,1)
            w=(a*(1-2*((idx>>3)&1))).sum(axis=1)/N
            eps=(a*np.array([((int(k)&3)^u).bit_count() for k in idx])).sum(axis=1)/(2*N)
            all_t.append(t);all_w.append(w);all_eps.append(eps);groups[m,e]+=w/4
        quality&=(groups["static","late"]>=.85)&(groups["dynamic","late"]>=.85)
        ds=groups["static","early"]-groups["static","late"];dd=groups["dynamic","early"]-groups["dynamic","late"]
        estimates=np.vstack([np.mean(all_eps,axis=0),tp@np.asarray(all_t),wp@np.asarray(all_w)])
        err=np.mean(np.abs(estimates-np.asarray(theta)[:,None]),axis=1)
        out[name]={"parameters":theta,"static_loss_detection":float(np.mean(ds+h<0)),"dynamic_loss_detection":float(np.mean(dd+h<0)),
                   "quality_pass":float(np.mean(quality)),"interpretable_any_loss":float(np.mean(quality&((ds+h<0)|(dd+h<0)))),
                   "parameter_mae":err.tolist()}
    return {"scope":"restricted synthetic joint distributions, no hardware noise fit; 8 illustrative scenarios, no prospective physical mechanism attribution",
            "parameters":["prefix_bit_error","target_base","target_preparation_dependence","target_dynamic_difference","witness_base","shared_exposure","dynamic_extra_exposure"],
            "rank_without_witness":ranks[0],"rank_with_witness":ranks[1],"exact_hidden_witness_negative_controls":16,
            "trials_per_scenario":trials,"total_trials":trials*len(cases),"seed":431271,"contrast_radius":h,"scenarios":out}
def selftest(reg):
    c={n:{format(int(n[-1]),"04b"):512} for n in reg["order"]}
    r=analyze(reg,c);ck(all(r["quality"].values()) and not r["interpretable_exposure_loss"],"ideal null")
    for u in range(4):c[f"dynamic_early_p{u}"]={format(u,"04b"):448,format(u+8,"04b"):64}
    ck(analyze(reg,c)["primary_contrasts"]["dynamic"]["loss_detected"],"positive exposure fixture")
    c["dynamic_early_p0"]={"0000":1};failed=False
    try:analyze(reg,c)
    except ValueError:failed=True
    ck(failed,"bad shots fixture")
    return {"analyzer_controls":3,"status":"passed","gym":gym(reg)}
if __name__=="__main__":
    a=argparse.ArgumentParser();a.add_argument("registry",type=Path);a.add_argument("--counts",type=Path);a.add_argument("--out",type=Path,required=True);a.add_argument("--selftest",action="store_true");p=a.parse_args()
    r=json.loads(p.registry.read_text());x=selftest(r) if p.selftest else analyze(r,json.loads(p.counts.read_text()));write(p.out,x)
    print("TG07_ANALYSIS "+json.dumps(x,sort_keys=True,separators=(",",":")),flush=True)
