"""Historical calibration and small density-matrix sensitivity study.

Frozen synthetic seven-point group only. This is a CPU diagnostic, not a
physical channel fit. No new data, device client, or hardware payload.
"""
import argparse
import gzip
import hashlib
import importlib.util
import itertools
import json
import math
from pathlib import Path

import numpy as np
from qiskit import QuantumCircuit, __version__
from qiskit.circuit import Clbit, ClassicalRegister
from qiskit.quantum_info import Operator

HERE=Path(__file__).resolve().parent
P=json.loads((HERE/"protocol.json").read_text())
def ck(ok,msg):
    if not ok:raise ValueError(msg)
def blob(path):
    b=path.read_bytes()
    return hashlib.sha1(f"blob {len(b)}\0".encode()+b).hexdigest()
src=HERE.parent/"native02/study.py"
vr=HERE.parent/"native02/ci-verification.json"
ck(blob(src)==P["parent"]["studyBlob"] and blob(vr)==P["parent"]["verificationBlob"],"parent identities")
spec=importlib.util.spec_from_file_location("native02",src)
N=importlib.util.module_from_spec(spec);spec.loader.exec_module(N)
S=N.S
S.BITS=P["bits"];S.SIZE=1<<S.BITS
V=json.loads(vr.read_text())
EDGES=N.P["graphs"][P["graph"]]
D=16
IDX=np.arange(D)

def params(rows):
    return {p["name"]:p["value"] for p in rows}
def numeric(x):
    return isinstance(x,(int,float)) and math.isfinite(x) and 0<=x<.5
def historical():
    path=HERE.parents[2]/P["archive"]["path"]
    ck(blob(path)==P["archive"]["gitBlob"],"archived properties identity")
    d=json.loads(gzip.decompress(path.read_bytes()))
    qs={i:params(p) for i,p in enumerate(d["qubits"])}
    gates={}
    for row in d["gates"]:
        key=(row["gate"],tuple(row["qubits"]))
        gates[key]=params(row["parameters"])
    usable=set()
    for i,q in qs.items():
        if q.get("operational",1)==0 or not numeric(q.get("readout_error")):
            continue
        if all(gates.get((g,(i,)),{}).get("operational",1)!=0 and
               numeric(gates.get((g,(i,)),{}).get("gate_error")) for g in ("x","sx")):
            usable.add(i)
    # BackendProperties may encode an undirected coupling once. This is a
    # historical property graph only; it cannot establish target ISA support.
    edge_rows={}
    for (g,qq),v in gates.items():
        if g!="cz" or len(qq)!=2 or not set(qq)<=usable or v.get("operational",1)==0 or not numeric(v.get("gate_error")):
            continue
        edge_rows.setdefault(tuple(sorted(qq)),[]).append(float(v["gate_error"]))
    edge_errors={k:max(v) for k,v in edge_rows.items()}
    neigh={q:[] for q in usable}
    for a,b in edge_errors:
        neigh[a].append(b);neigh[b].append(a)
    stars=[(center,leaves) for center in sorted(usable)
           for leaves in itertools.combinations(sorted(neigh[center]),3)]
    ck(stars,"no historical four-site degree-three property graph")
    sites=set(q for center,leaves in stars for q in (center,)+leaves)
    used_edges={tuple(sorted((center,q))) for center,leaves in stars for q in leaves}
    one=[gates[(g,(q,))]["gate_error"] for q in sorted(sites) for g in ("x","sx")]
    two=[edge_errors[e] for e in sorted(used_edges)]
    ro=[qs[q]["readout_error"] for q in sorted(sites)]
    def summary(v):
        return {"n":len(v),"min":float(min(v)),"median":float(np.median(v)),
                "q90":float(np.quantile(v,.9)),"max":float(max(v))}
    return {"archiveBlob":blob(path),"calibrationTimestamp":str(d.get("last_update_date")),
            "usablePropertySites":len(usable),"usableUndirectedCZLinks":len(edge_errors),
            "degreeThreeStars":len(stars),"sitesInStars":len(sites),"edgesInStars":len(used_edges),
            "errorSamples":{"oneQ":summary(one),"twoQ":summary(two),"readout":summary(ro)},
            "liveTargetVerified":False,"physicalPathSelected":False}

def local_indices(qs):
    bits=sum(1<<q for q in qs)
    base=IDX[(IDX&bits)==0]
    off=np.array([sum(((k>>j)&1)<<q for j,q in enumerate(qs))
                  for k in range(1<<len(qs))])
    ix=(base[:,None]+off[None,:]).reshape(D)
    return ix,np.argsort(ix),len(off)

def replace_local(rhos,qs,replacement):
    ix,inv,k=local_indices(qs)
    d=D//k
    moved=rhos[:,ix][:,:,ix].reshape(-1,d,k,d,k)
    marginal=np.trace(moved,axis1=2,axis2=4)
    product=(marginal[:,:,None,:,None]*replacement[None,None,:,None,:]).reshape(-1,D,D)
    return product[:,inv][:,:,inv]

def unitary(rhos,u,qs):
    ix,inv,k=local_indices(qs)
    # A tensor product of identity on spectators and the ordered local unitary.
    full=np.kron(np.eye(D//k),u)[np.ix_(inv,inv)]
    return (full@rhos)@full.conj().T

def depol(rhos,qs,error):
    if error==0:return rhos
    k=1<<len(qs);lam=error*k/(k-1)
    ck(0<=lam<=1,"invalid depolarizing fraction")
    return (1-lam)*rhos+lam*replace_local(rhos,qs,np.eye(k)/k)

def phaseflip(rhos,q,p):
    if p==0:return rhos
    sign=1-2*((IDX>>q)&1)
    return rhos*((1-p)+p*(sign[:,None]*sign[None,:]))

def validate_density(rhos):
    tr=np.trace(rhos,axis1=1,axis2=2)
    ck(np.max(abs(tr.imag))<1e-10 and abs(tr.real.sum()-1)<P["checks"]["massTolerance"],"trace")
    ck(np.max(abs(rhos-rhos.conj().transpose(0,2,1)))<1e-9,"Hermitian")
    ck(float(np.min(tr.real))>=-P["checks"]["negativeProbabilityTolerance"],"negative mass")
    return tr.real

def replay(c,model):
    rhos=np.zeros((1,D,D),complex);rhos[0,0,0]=1
    records=np.zeros(1,dtype=np.int64)
    def spectator(except_q):
        nonlocal rhos
        for q in range(4):
            if q!=except_q:rhos=phaseflip(rhos,q,model["spectatorPhaseFlip"])
    def measurement(q,cb):
        nonlocal rhos,records
        mask=((IDX>>q)&1)==1
        z=rhos*(~mask[:,None]&~mask[None,:])
        o=rhos*(mask[:,None]&mask[None,:])
        e=model["readout"]
        # Project on the real quantum outcome, then corrupt its recorded bit.
        rhos=np.concatenate([(1-e)*z+e*o,e*z+(1-e)*o])
        records=np.concatenate([records&~(1<<cb),records|(1<<cb)])
        spectator(q)
    def reset(q):
        nonlocal rhos
        e=model["resetFlip"]
        rhos=replace_local(rhos,[q],np.diag([1-e,e]))
        spectator(q)
    def condition(op,block,cs):
        bit,val=op.condition
        if isinstance(bit,Clbit):return ((records>>cs[block.find_bit(bit).index])&1)==val
        if isinstance(bit,ClassicalRegister):
            value=np.zeros(len(records),dtype=np.int64)
            for j,b in enumerate(bit):value|=((records>>cs[block.find_bit(b).index])&1)<<j
            return value==val
        raise ValueError("condition")
    def walk(block,qs,cs,mask=None):
        nonlocal rhos
        for inst in block.data:
            op=inst.operation;name=op.name
            q=[qs[block.find_bit(x).index] for x in inst.qubits]
            b=[cs[block.find_bit(x).index] for x in inst.clbits]
            if name=="barrier":continue
            if name=="measure":
                ck(mask is None,"conditional measurement");measurement(q[0],b[0])
            elif name=="reset":
                ck(mask is None,"conditional reset");reset(q[0])
            elif name=="if_else":
                ck(mask is None and len(op.blocks)==1,"nested/else unsupported")
                walk(op.blocks[0],q,b,condition(op,block,cs))
            else:
                ck(name in N.P["basis"],"native basis")
                error=0 if name=="rz" else model["twoQ"] if len(q)==2 else model["oneQ"]
                u=Operator(op).data
                if mask is None:rhos=depol(unitary(rhos,u,q),q,error)
                elif np.any(mask):rhos[mask]=depol(unitary(rhos[mask],u,q),q,error)
    walk(c,list(range(4)),list(range(10)))
    weights=validate_density(rhos)
    hist=np.bincount(records,weights=weights,minlength=1024).reshape(32,32).T
    ck(abs(hist.sum()-hist[:16,:16].sum())<1e-12,"unused bits")
    ck(hist.min()>=-P["checks"]["negativeProbabilityTolerance"],"negative probability")
    return hist[:16,:16]

def selftest():
    zero=np.zeros((1,D,D),complex);zero[0,0,0]=1
    x=np.array([[0,1],[1,0]],complex)
    r=unitary(zero,x,[3]);ck(abs(r[0,8,8]-1)<1e-12,"ordered unitary")
    r=replace_local(r,[3],np.diag([1.,0.]));ck(abs(r[0,0,0]-1)<1e-12,"reset")
    r=depol(zero,[0],.25);ck(abs(r[0,0,0]-.75)<1e-12 and abs(r[0,1,1]-.25)<1e-12,"depolarization")
    c=QuantumCircuit(4,10);c.h(0);c.cx(0,1)
    bell=unitary(unitary(zero,Operator(c.data[0].operation).data,[0]),Operator(c.data[1].operation).data,[0,1])
    ck(abs(bell[0,0,3]-.5)<1e-12,"Bell coherence")
    ck(abs(phaseflip(bell,1,.5)[0,0,3])<1e-12,"dephasing")
    r=replace_local(bell,[0],np.diag([1.,0.]));ck(abs(r[0,0,0]-.5)<1e-12 and abs(r[0,2,2]-.5)<1e-12,"entangled reset")
    return 6

def build(public,arm,oracles,seed):
    c=QuantumCircuit(4,10)
    N.N.recycled_round(c,S.G,[1,2,3],0,oracles)
    if arm=="reset_work":c.reset([1,2,3])
    N.N.recycled_round(c,public,[1,2,3],5,oracles)
    return N.compile4(c,EDGES,seed)

def score(prob,public):
    mask=np.array([[S.decode(x,y,public)[0]=="verified" for y in range(16)] for x in range(16)])
    return float(prob[mask].sum()),float(mask.mean())

def run(out):
    ck(__version__==P["qiskit"] and np.__version__==P["numpy"],"versions")
    out.mkdir(parents=True,exist_ok=False)
    tests=selftest();hist=historical()
    models=[]
    for m in P["noise"]:
        x=dict(m)
        if x["kind"]=="archive":
            for key in ("oneQ","twoQ","readout"):x[key]=hist["errorSamples"][key]["median"]
        models.append(x)
    print(json.dumps({"historical":hist,"models":models,"selftests":tests}),flush=True)
    oracles,_=N.graph_priced(EDGES)
    ref=N.references(4);rows=[]
    with (out/"progress.jsonl").open("w") as f:
        for registered in V["selectedCircuitResources"]:
            d=registered["syntheticScalar"]
            public=S.mul(d,S.G)
            ideal=ref[d]
            sham=np.outer(ideal.sum(axis=1),ideal.sum(axis=0))
            for arm in P["arms"]:
                q=build(public,arm,oracles,registered["seed"])
                metrics=N.metrics(q,EDGES)
                if arm=="retained":
                    ck(metrics["cz"]==registered["cz"] and metrics["depth"]==registered["depth"],"parent compilation identity")
                target=ideal if arm=="retained" else sham
                for model in models:
                    prob=replay(q,model)
                    recovery,uniform=score(prob,public)
                    tv=float(np.sum(abs(prob-target))/2)
                    if model["name"]=="ideal":ck(tv<P["checks"]["idealTV"],"ideal replay")
                    row={"d":d,"arm":arm,"model":model["name"],"recovery":recovery,"uniform":uniform,
                         "tvToIdealArm":tv,"cz":metrics["cz"],"depth":metrics["depth"],"histogram":prob.tolist()}
                    rows.append(row)
                    short={k:v for k,v in row.items() if k!="histogram"}
                    line=json.dumps(short);f.write(line+"\n");f.flush();print(line,flush=True)
    ck(len(rows)==48,"complete roster")
    summaries=[]
    for model in models:
        name=model["name"]
        a=[x for x in rows if x["model"]==name and x["arm"]=="retained"]
        b=[x for x in rows if x["model"]==name and x["arm"]=="reset_work"]
        gaps=[x["recovery"]-y["recovery"] for x,y in zip(a,b,strict=True)]
        uniforms=[x["recovery"]-x["uniform"] for x in a]
        summaries.append({"model":name,"retainedMean":float(np.mean([x["recovery"] for x in a])),
                          "resetMean":float(np.mean([x["recovery"] for x in b])),
                          "minimumGap":min(gaps),"minimumUniformMargin":min(uniforms),
                          "modeledScreenPass":min(gaps)>=.05 and min(uniforms)>=.05})
    receipt={"schema":"toy-ec-native03-receipt-v1","historical":hist,"models":models,
             "selftests":tests,"rows":rows,"summary":summaries,"modelComparisons":48,
             "maxIdealTV":max(x["tvToIdealArm"] for x in rows if x["model"]=="ideal"),
             "hardwareReady":False,"qpuSeconds":0}
    for name,value in (("receipt",receipt),("summary",{k:v for k,v in receipt.items() if k!="rows"})):
        (out/(name+".json")).write_text(json.dumps(value,indent=2,allow_nan=False)+"\n")
    print(json.dumps({k:v for k,v in receipt.items() if k!="rows"}),flush=True)

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("--out",type=Path,required=True)
    run(p.parse_args().out)
