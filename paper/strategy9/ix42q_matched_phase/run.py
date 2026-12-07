"""CPU-only validation, native circuit export and raw count analysis. No service calls."""
import argparse
import cmath
import hashlib
import json
import math
import random
from pathlib import Path

HERE=Path(__file__).resolve().parent
PARENT=HERE.parent/"ix41q_fez_observable"/"results"/"frozen"
PARENT_QPY_SHA="4969ef703d246a7aff867d46f3d4ab55940e71774df4262b253cbff5b80d603c"

def ck(x,msg):
    if not x: raise ValueError(msg)

def load(): return json.loads((HERE/"manifest.json").read_text())
def digest(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def write(p,obj): p.write_text(json.dumps(obj,indent=2,allow_nan=False)+"\n")

def fingerprint(gates):
    return [(g[0],g[1]) if g[0]=="rz" else tuple(g) for g in gates]

def simulate(gates,edges):
    s=[1+0j]+[0j]*127
    for op,a,*rest in gates:
        ck(type(a) is int and 0<=a<7,"wire")
        if op=="rz":
            t=rest[0]*math.pi/16
            for j in range(128):s[j]*=cmath.exp(1j*t*(1 if j&(1<<a) else -1))
        elif op=="cz":
            b=rest[0];ck(frozenset((a,b)) in edges,"edge")
            for j in range(128):
                if j&(1<<a) and j&(1<<b):s[j]*=-1
        elif op in ("sx","x"):
            for j in range(128):
                if j&(1<<a):continue
                k=j|(1<<a);u,v=s[j],s[k]
                if op=="x":s[j],s[k]=v,u
                else:s[j],s[k]=((1+1j)*u+(1-1j)*v)/2,((1-1j)*u+(1+1j)*v)/2
        else:raise ValueError(op)
    p=[abs(x)**2 for x in s]
    return sum(p[:64])-sum(p[64:]),sum(p),sum(v for j,v in enumerate(p) if j%64!=1)

def preflight(m):
    ck(m["layout"]==[136,145,123,142,144,146,143],"layout")
    ck(m["total_circuits"]==len(m["circuits"])==16 and m["shots_per_circuit"]==512 and m["total_shots"]==8192,"budget")
    names=[s["name"] for s in m["circuits"]];ck(len(set(names))==16,"names")
    es={frozenset(x) for x in m["edges"]}
    first=next(s["gates"] for s in m["circuits"] if s["arm"]=="matched")
    fp=fingerprint(first);checks=[]
    for s in m["circuits"]:
        if s["axis"]=="Z":ideal=1-2*s["bit"]
        else:
            p=s["phase_units"]*math.pi/4
            ideal=math.cos(p) if s["axis"]=="X" else math.sin(p)
        ck(abs(ideal-s["ideal"])<1e-14,"ideal")
        if "gates" not in s:continue
        z,n,leak=simulate(s["gates"],es)
        ck(abs(z-ideal)<1e-12 and abs(n-1)<1e-12,s["name"])
        if s["arm"]=="matched":
            ck(fingerprint(s["gates"])==fp and sum(g[0]=="cz" for g in s["gates"])==30 and leak<1e-12,"matched skeleton or data")
        checks.append({"name":s["name"],"mean":z,"norm":n,"ideal":ideal})
    ck(len(checks)==14,"new circuits")
    return {"manifest_sha256":digest(HERE/"manifest.json"),"new_checks":len(checks),"max_abs_error":max(abs(x["mean"]-x["ideal"]) for x in checks),"checks":checks}

def build(m,out):
    from qiskit import QuantumCircuit,qpy
    from qiskit.quantum_info import Statevector
    out.mkdir(parents=True,exist_ok=False)
    ck(digest(PARENT/"selected.qpy")==PARENT_QPY_SHA,"parent QPY hash")
    with (PARENT/"selected.qpy").open("rb") as f:old=qpy.load(f)
    prior={c.name:c for c in old}
    n=old[0].num_qubits;layout=m["layout"]
    ck(n>max(layout),"parent width")
    circuits={};rows=[]
    for s in m["circuits"]:
        name=s["name"]
        if s["arm"]=="replay":
            physical=prior[s["parent_name"]].copy(name=name)
        else:
            physical=QuantumCircuit(n,1,name=name)
            for op,a,*rest in s["gates"]:
                q=layout[a]
                if op=="rz":physical.rz(rest[0]*math.pi/8,q)
                elif op=="cz":physical.cz(q,layout[rest[0]])
                else:getattr(physical,op)(q)
            physical.measure(layout[6],0)
        # Reconstruct compact native circuit without simulating the full processor.
        small=QuantumCircuit(7,1,name=name)
        cz=[];measurements=[]
        for inst in physical.data:
            op=inst.operation.name
            if op=="barrier":continue
            qs=[physical.find_bit(q).index for q in inst.qubits]
            ck(all(q in layout for q in qs),"unexpected physical wire")
            cs=[physical.find_bit(c).index for c in inst.clbits]
            ck(op in {"rz","sx","x","cz","measure"},"unexpected instruction "+op)
            small.append(inst.operation,[layout.index(q) for q in qs],cs)
            if op=="cz":cz.append(qs)
            if op=="measure":measurements.append((qs,cs))
        ck(measurements==[([layout[6]],[0])],"readout map")
        probs=Statevector.from_instruction(small.remove_final_measurements(inplace=False)).probabilities(qargs=[6])
        z=float(probs[0]-probs[1])
        ck(abs(z-s["ideal"])<1e-10,name+" Qiskit ideal")
        ck(len(cz)==(30 if s["arm"]=="matched" else 25 if s["arm"]=="replay" else 0),"CZ count")
        if s["arm"]=="replay":
            # Copy only changes name, retain the original physical instruction sequence.
            original=prior[s["parent_name"]]
            ck(physical.data==original.data,"replay sequence")
        circuits[name]=physical
        rows.append({"name":name,"cz_order":cz,"native_counts":dict(physical.count_ops()),"depth":physical.depth(),"ideal_x_or_y_or_z":z,"physical_readout":layout[6]})
    matched=[r["cz_order"] for r in rows if r["name"].startswith("matched_")]
    ck(all(x==matched[0] for x in matched),"ordered CZ mismatch")
    order=list(circuits);random.Random(m["order_seed"]).shuffle(order)
    with (out/"selected.qpy").open("xb") as f:qpy.dump([circuits[x] for x in order],f)
    result={"manifest_sha256":digest(HERE/"manifest.json"),"qpy_sha256":digest(out/"selected.qpy"),"parent_qpy_sha256":PARENT_QPY_SHA,"order":order,"shots":m["shots_per_circuit"],"rows":rows,"statevector_checks":len(rows)}
    write(out/"registry.json",result)
    return result

def contrasts():
    pairs={}
    for p in (1,3):
        for axis in ("X","Y"):
            pairs[f"matched_minus_shallow_p{p}_{axis}"]={f"matched_p{p}_{axis}":1,f"shallow_p{p}_{axis}":-1}
    pairs["matched_X_sum"]={"matched_p1_X":1,"matched_p3_X":1}
    pairs["matched_Y_difference"]={"matched_p3_Y":1,"matched_p1_Y":-1}
    for p in (1,3):pairs[f"replay_minus_matched_p{p}_X"]={f"replay_p{p}_X":1,f"matched_p{p}_X":-1}
    pairs["common_rotation_residual_readout_adjusted"]={"matched_p1_X":1,"matched_p3_X":1,"matched_p3_Y":-1,"matched_p1_Y":1,"readout_z0":-1,"readout_z1":-1}
    return pairs

def analyze(m,counts):
    spec={s["name"]:s for s in m["circuits"]}
    N=m["shots_per_circuit"]
    ck(set(counts)==set(spec),"circuit set")
    means={}
    for name,c in counts.items():
        ck(isinstance(c,dict) and set(c)<={"0","1"} and all(type(v) is int and v>=0 for v in c.values()) and sum(c.values())==N,"counts "+name)
        means[name]=(c.get("0",0)-c.get("1",0))/N
    tests={name:{name:1} for name in spec};tests.update(contrasts())
    ck(len(tests)==25,"registered family")
    # Independent circuits/draws, union of two-sided Hoeffding bounds.
    log=math.log(2*len(tests)/m["alpha"])
    rows={}
    for name,w in tests.items():
        z=sum(v*means[k] for k,v in w.items())
        ideal=sum(v*spec[k]["ideal"] for k,v in w.items())
        radius=math.sqrt(2*log*sum(v*v/N for v in w.values()))
        rows[name]={"estimate":z,"ideal":ideal,"residual":z-ideal,"halfwidth":radius,"interval":[z-radius,z+radius],"intersects":abs(z-ideal)<=radius}
    b=(means["readout_z0"]+means["readout_z1"])/2
    g=(means["readout_z0"]-means["readout_z1"])/2
    desc={}
    for arm in ("matched","shallow"):
        for p in (1,3):
            x=means[f"{arm}_p{p}_X"];y=means[f"{arm}_p{p}_Y"]
            theta=p*math.pi/4
            phi=math.atan2(y,x)
            wrap=lambda d:math.atan2(math.sin(d),math.cos(d))
            corr=None
            if g>0:
                u,v=(x-b)/g,(y-b)/g
                corr={"visibility":math.hypot(u,v),"phase_residual_radians":wrap(math.atan2(v,u)-theta)}
            desc[f"{arm}_p{p}"]={"x":x,"y":y,"visibility":math.hypot(x,y),"phase_residual_radians":wrap(phi-theta),"readout_affine_adjusted":corr}
    return {"shots":len(spec)*N,"registered_tests":len(rows),"intersections":sum(r["intersects"] for r in rows.values()),"alpha":m["alpha"],"model":"Independent bounded draws and independent circuit samples. Device bias, correlated shots and drift outside the sampling model. No postselection.","comparisons":rows,"readout_point_estimates":{"offset":b,"gain":g},"descriptive_only":desc,"historical_x":m["prior_x"]}

def selftest(m):
    ideal_counts={}
    for s in m["circuits"]:
        n=round(m["shots_per_circuit"]*(1+s["ideal"])/2)
        ideal_counts[s["name"]]={"0":n,"1":m["shots_per_circuit"]-n}
    r=analyze(m,ideal_counts)
    ck(r["intersections"]==r["registered_tests"]==25,"ideal synthetic counts")
    bad=dict(ideal_counts);bad["matched_p1_X"]={"0":1}
    try:analyze(m,bad)
    except ValueError:pass
    else:raise ValueError("bad counts not rejected")
    return {"synthetic_ideal_intersections":r["intersections"],"malformed_counts_rejected":1,"hardware":False}

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("mode",choices=["preflight","build","analyze"]);p.add_argument("--out",type=Path);p.add_argument("--counts",type=Path)
    a=p.parse_args();m=load()
    print(json.dumps({"preflight":preflight(m),"selftest":selftest(m)},sort_keys=True))
    if a.mode=="build":
        ck(a.out is not None,"output required");print(json.dumps(build(m,a.out),sort_keys=True))
    if a.mode=="analyze":
        ck(a.out is not None and a.counts is not None,"output and counts required")
        result=analyze(m,json.loads(a.counts.read_text()));write(a.out,result);print(json.dumps(result,sort_keys=True))
