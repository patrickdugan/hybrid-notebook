"""CPU-only frozen native depth diagnostic and raw count analysis."""
import argparse, hashlib, json, math, random, sys
from pathlib import Path
HERE=Path(__file__).resolve().parent
PARENT=HERE.parent/"ix42q_matched_phase"
sys.path.insert(0,str(PARENT))
from run import simulate, fingerprint

def ck(ok,msg):
    if not ok: raise ValueError(msg)
def load(p):return json.loads(p.read_text())
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def write(p,o):p.write_text(json.dumps(o,indent=2,allow_nan=False)+"\n")
def mean(c,n):
    ck(isinstance(c,dict) and set(c)<={"0","1"} and all(type(v) is int and v>=0 for v in c.values()) and sum(c.values())==n,"count schema")
    return (c.get("0",0)-c.get("1",0))/n
def history():
    c=load(PARENT/"results/counts.json")
    z0,z1=[mean(c[f"readout_z{i}"],512) for i in (0,1)]
    b,g=(z0+z1)/2,(z0-z1)/2
    a=d=0
    for p in (0,1,3,4):
        x,y=[(mean(c[f"matched_p{p}_{axis}"],512)-b)/g for axis in ("X","Y")]
        t=p*math.pi/4
        a+=(x*math.cos(t)+y*math.sin(t))/4
        d+=(y*math.cos(t)-x*math.sin(t))/4
    return dict(b=b,g=g,re=a,im=d,v=math.hypot(a,d),delta=math.atan2(d,a))

def preflight(m):
    ck(m["layout"]==[136,145,123,142,144,146,143] and m["shots_per_circuit"]==512 and len(m["circuits"])==16 and m["total_shots"]==8192,"manifest")
    for k,v in history().items():ck(abs(m["fit"][k]-v)<1e-13,"frozen fit "+k)
    p=load(PARENT/"manifest.json")
    old={s["name"]:s["gates"] for s in p["circuits"] if s["arm"]=="matched"}
    es={frozenset(x) for x in m["edges"]}
    groups={1:[],2:[]};rows=[]
    for s in m["circuits"]:
        if s["axis"]=="Z":expected=[["x",6]] if s["bit"] else []
        else:
            base=old[f'matched_p{s["p"]}_{s["axis"]}']
            k=s["k"]
            expected=base if k==1 else base[:4]+old["matched_p0_X"][4:-4]+base[4:] if k==2 else base[:4]+[["rz",6,2*s["p"]]]+base[-4:]
            if k:groups[k].append(fingerprint(s["gates"]))
        ck(s["gates"]==expected,"native intervention "+s["name"])
        z,n,leak=simulate(s["gates"],es)
        cz=sum(x[0]=="cz" for x in s["gates"])
        ck(abs(z-s["ideal"])<1e-12 and abs(n-1)<1e-12 and cz==30*s.get("k",0),"ideal "+s["name"])
        if "k" in s:ck(leak<1e-12,"coordinate support")
        rows.append({"name":s["name"],"mean":z,"cz":cz})
    ck(all(all(x==a[0] for x in a) for a in groups.values()),"within-depth skeleton")
    return {"checks":len(rows),"manifest_sha256":sha(HERE/"manifest.json"),"history":history(),"rows":rows}

def build(m,out):
    from qiskit import QuantumCircuit,qpy
    from qiskit.quantum_info import Statevector
    out.mkdir(parents=True,exist_ok=False)
    layout=m["layout"];cs={};rows=[]
    for s in m["circuits"]:
        name=s["name"];q=QuantumCircuit(156,1,name=name);small=QuantumCircuit(7,1,name=name)
        for c,ls in [(q,layout),(small,list(range(7)))]:
            for op,a,*rest in s["gates"]:
                if op=="rz":c.rz(rest[0]*math.pi/8,ls[a])
                elif op=="cz":c.cz(ls[a],ls[rest[0]])
                else:getattr(c,op)(ls[a])
        prob=Statevector.from_instruction(small).probabilities(qargs=[6])
        z=float(prob[0]-prob[1]);ck(abs(z-s["ideal"])<1e-10,"qiskit "+name)
        q.measure(layout[6],0);cs[name]=q
        rows.append({"name":name,"cz_order":[[layout[g[1]],layout[g[2]]] for g in s["gates"] if g[0]=="cz"],"depth":q.depth(),"native_counts":dict(q.count_ops()),"mean":z})
    order=list(cs);random.Random(m["order_seed"]).shuffle(order)
    with (out/"selected.qpy").open("xb") as f:qpy.dump([cs[k] for k in order],f)
    registry={"order":order,"shots":512,"rows":rows,"qpy_sha256":sha(out/"selected.qpy"),"manifest_sha256":sha(HERE/"manifest.json")}
    write(out/"registry.json",registry);return registry

def weights(k,angle,kind):
    c,s=math.cos(angle),math.sin(angle)
    x,y=(c,s) if kind=="R" else (-s,c)
    return {f"depth{k}_p0_X":x/2,f"depth{k}_p4_X":-x/2,f"depth{k}_p0_Y":y/2,f"depth{k}_p4_Y":-y/2}

def analyze(m,counts):
    specs={s["name"]:s for s in m["circuits"]};ck(set(counts)==set(specs),"circuit set")
    N=m["shots_per_circuit"];obs={k:mean(c,N) for k,c in counts.items()}
    d,v,g=(m["fit"][k] for k in ("delta","v","g"))
    w={f"{kind}{k}":weights(k,d,kind) for k in (1,2) for kind in ("T","R")}
    w["T2_minus_T1"]={**w["T2"],**{k:-a for k,a in w["T1"].items()}}
    rep={"T1":0,"T2":g*v*v*math.sin(d),"R1":g*v,"R2":g*v*v*math.cos(d)}
    rep["T2_minus_T1"]=rep["T2"]
    rows={}
    for k,a in w.items():
        z=sum(obs[j]*x for j,x in a.items())
        h=math.sqrt(2*math.log(2*len(w)/m["alpha"])*sum(x*x/N for x in a.values()))
        rows[k]={"estimate":z,"interval":[z-h,z+h],"halfwidth":h,"historical_repeated_channel_prediction":rep[k],"prediction_intersects":abs(z-rep[k])<=h,"zero_intersects":abs(z)<=h}
    anchors={}
    for k in (1,2):
        x=(obs[f"depth{k}_p0_X"]-obs[f"depth{k}_p4_X"])/2
        y=(obs[f"depth{k}_p0_Y"]-obs[f"depth{k}_p4_Y"])/2
        anchors[str(k)]={"x":x,"y":y,"raw_length":math.hypot(x,y),"angle_degrees":math.degrees(math.atan2(y,x))}
    b=(obs["readout_z0"]+obs["readout_z1"])/2
    gain=(obs["readout_z0"]-obs["readout_z1"])/2
    transfer={}
    for k in (0,1,2):
        theta=3*math.pi/4
        pred=(m["fit"]["b"]+g*v**k*math.cos(theta+k*d),m["fit"]["b"]+g*v**k*math.sin(theta+k*d))
        transfer[str(k)]={"observed":[obs[f"depth{k}_p3_X"],obs[f"depth{k}_p3_Y"]],"historical_model_prediction":pred}
    return {"shots":len(obs)*N,"primary_tests":len(rows),"primary":rows,"raw_means":obs,"anchor_point_estimates":anchors,"readout_offset":b,"readout_gain":gain,"transfer_descriptive":transfer,"negative_depth_effect":rows["T2"]["interval"][1]<0 and rows["T2_minus_T1"]["interval"][1]<0,"single_depth_compatible_with_historical_direction":rows["T1"]["zero_intersects"],"scope":"primary simultaneous Hoeffding intervals conditional on frozen historical direction and independent new draws; historical model prediction uncertainty, drift and correlated shots not included"}

def selftest(m):
    N=m["shots_per_circuit"]
    counts={s["name"]:{"0":round(N*(1+s["ideal"])/2),"1":N-round(N*(1+s["ideal"])/2)} for s in m["circuits"]}
    r=analyze(m,counts);ck(r["primary_tests"]==5 and not r["negative_depth_effect"],"ideal analyzer control")
    wrong=dict(counts);wrong["readout_z0"]={"0":1}
    try:analyze(m,wrong)
    except ValueError:pass
    else:raise ValueError("invalid counts accepted")
    return {"ideal_no_depth_effect":True,"invalid_count_rejection":True}

if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("mode",choices=["preflight","build","analyze"]);p.add_argument("--out",type=Path);p.add_argument("--counts",type=Path);a=p.parse_args();m=load(HERE/"manifest.json")
    print(json.dumps({"preflight":preflight(m),"selftest":selftest(m)},sort_keys=True))
    if a.mode=="build":
        ck(a.out is not None,"output");print(json.dumps(build(m,a.out),sort_keys=True))
    if a.mode=="analyze":
        ck(a.out is not None and a.counts is not None,"counts/output");r=analyze(m,load(a.counts));write(a.out,r);print(json.dumps(r,sort_keys=True))
