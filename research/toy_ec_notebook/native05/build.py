"""CPU-only matched width comparison, restricted to the frozen seven-point toy.
No configurable key or curve, external input or provider submission."""
import argparse
from collections import Counter
import gzip
import hashlib
import importlib.util
import json
from pathlib import Path
import sys
from zipfile import ZipFile
from io import BytesIO

import numpy as np
from qiskit import QuantumCircuit, qpy, transpile, __version__
from qiskit.quantum_info import Statevector
from qiskit.transpiler import CouplingMap

HERE=Path(__file__).resolve().parent
P=json.loads((HERE/"protocol.json").read_text())
N4=HERE.parent/"native04"
sys.path.insert(0,str(N4))
import build as B
import audit_archive
M=B.M
N=M.N
N1=N.N
S=M.S
S.BITS=4;S.SIZE=16
NAMES=P["window1"]

def ck(v,msg):
    if not v:raise ValueError(msg)
def sha(b):return hashlib.sha256(b).hexdigest()
def blob(b):return hashlib.sha1(f"blob {len(b)}\0".encode()+b).hexdigest()
def write(p,x):p.write_text(json.dumps(x,indent=2,allow_nan=False)+"\n")

def historical():
    p=HERE.parents[2]/P["parent"]["historicalProperties"]
    raw=p.read_bytes()
    ck(blob(raw)==P["parent"]["historicalPropertiesBlob"],"historical properties identity")
    d=json.loads(gzip.decompress(raw))
    params=lambda a:{x["name"]:x["value"] for x in a}
    qs={i:params(a) for i,a in enumerate(d["qubits"])}
    good={i for i,v in qs.items() if v.get("operational",1)!=0}
    nbr={i:set() for i in good}
    for g in d["gates"]:
        if g["gate"]!="cz" or len(g["qubits"])!=2:continue
        a,b=g["qubits"];v=params(g["parameters"])
        if a in good and b in good and v.get("operational",1)!=0 and 0<=v.get("gate_error",1)<.5:
            nbr[a].add(b);nbr[b].add(a)
    parent={b:a for a,b in P["graphs"]["11"]}
    count=0;prior=0
    def visit(s):
        nonlocal count,prior
        if len(s)==11:
            count+=1;prior+=int(s[:4]==[3,4,16,2]);return
        for q in sorted(nbr[s[parent[len(s)]]]-set(s)):visit(s+[q])
    for center in sorted(good):visit([center])
    return {"archiveBlob":blob(raw),"timestamp":str(d.get("last_update_date")),
        "nestedOrderedMappings":count,"priorStarExtensions":prior,"historicalOnly":True,"liveTargetVerified":False}

def metrics(c,edges):
    allowed={frozenset(e) for e in edges}
    n=c.num_qubits;depth=[0]*n;counts=Counter();active=set()
    def walk(block,qs):
        for inst in block.data:
            op=inst.operation;name=op.name
            loc=[qs[block.find_bit(x).index] for x in inst.qubits]
            if name=="barrier":continue
            active.update(loc);counts[name]+=1
            if name=="if_else":
                ck(len(op.blocks)==1,"conditional form")
                depth[:]=[max(depth)+1]*n
                walk(op.blocks[0],loc);depth[:]=[max(depth)]*n
            else:
                ck(name in ("rz","sx","x","cz","measure","reset"),"native op "+name)
                if name=="cz":ck(frozenset(loc) in allowed,"edge")
                if name in ("measure","reset"):depth[:]=[max(depth)+1]*n
                elif loc:
                    d=max(depth[q] for q in loc)+1
                    for q in loc:depth[q]=d
    walk(c,list(range(n)))
    return {"width":n,"activeSites":len(active),"cz":counts["cz"],"depth":max(depth),"counts":dict(counts)}

def compile_width(c,seed):
    edges=P["graphs"][str(c.num_qubits)]
    cm=CouplingMap([(a,b) for x,y in edges for a,b in ((x,y),(y,x))])
    return transpile(c,basis_gates=["rz","sx","x","cz"],coupling_map=cm,
        initial_layout=list(range(c.num_qubits)),optimization_level=3,seed_transpiler=seed)

def wider(public,arm,oracles):
    c=QuantumCircuit(P["widths"][arm],10)
    ctrl=P["firstControlSites"];work=P["initialWorkSites"]
    if arm=="sequential7":
        N1.coherent_round(c,S.G,ctrl,work,0,oracles)
        c.reset(ctrl)
        N1.coherent_round(c,public,ctrl,work,5,oracles)
    else:
        ctrl2=P["secondCoherentControlSites"]
        N1.coherent_round(c,S.G,ctrl,work,0,oracles,measure=False)
        N1.coherent_round(c,public,ctrl2,work,5,oracles,measure=False)
        for j,q in enumerate(ctrl):c.measure(q,j)
        for j,q in enumerate(ctrl2):c.measure(q,5+j)
    return c

def marginal(c):
    if any(i.operation.name in ("reset","if_else") for i in c.data):
        h,lost=N1.native_marginal(c)
        ck(abs(h.sum()-h[:16,:16].sum())<1e-12,"unused bits")
        return h[:16,:16],lost
    live=set();meas={};clean=QuantumCircuit(c.num_qubits);clean.global_phase=c.global_phase
    for i in c.data:
        q=[c.find_bit(x).index for x in i.qubits]
        if i.operation.name=="measure":
            b=c.find_bit(i.clbits[0]).index
            ck(b not in meas and q[0] not in live,"duplicate measurement")
            meas[b]=q[0];live.add(q[0])
        elif i.operation.name!="barrier":
            ck(not live.intersection(q),"measured site reused in static circuit")
            clean.append(i.operation,q)
    cbits=[0,1,2,3,5,6,7,8]
    ck(sorted(meas)==cbits,"static readout map")
    p=Statevector.from_instruction(clean).probabilities(qargs=[meas[b] for b in cbits])
    return p.reshape(16,16).T,0.

def control(n,value):
    c=QuantumCircuit(n,10)
    ctrl=P["firstControlSites"]
    if value:c.x(ctrl)
    for j,q in enumerate(ctrl):c.measure(q,j)
    second=ctrl if n==7 else P["secondCoherentControlSites"]
    if n==7:c.reset(second)
    if value:c.x(second)
    for j,q in enumerate(second):c.measure(q,5+j)
    return compile_width(c,431220)

def main(out):
    ck(__version__==P["qiskit"] and np.__version__==P["numpy"],"version pin")
    out.mkdir(parents=True,exist_ok=False)
    arc=(HERE/P["parent"]["native04Archive"]).resolve()
    ck(sha(arc.read_bytes())==P["parent"]["archiveSHA256"],"NATIVE04 archive")
    audit_archive.run(arc)
    with ZipFile(arc) as z:
        old=json.loads(z.read("receipt.json"))
        compact=qpy.load(BytesIO(z.read("compact.qpy")))
    frozen={}
    for c,row in zip(compact,old["registry"],strict=True):
        ck(B.signature(c)==row["signature"] and B.fingerprint(c)==row["fingerprint"],"frozen source")
        frozen[c.name]=(c,row)
    oracles={}
    search=N1.synthesize_all()
    for policy in ("dense_controlled","reversible_weighted"):
        oracles[policy]={p:N1.oracle(p,policy,search)[0] for p in S.POINTS}
    oracles["graph_priced_polarity"],_=N.graph_priced(P["graphs"]["4"])
    refs=N.references(4)
    entries={};circs={};trial_count=0
    def retain(name,c,expected,kind,d=None,arm=None,trials=None,source=None):
        c.name=name
        h,lost=marginal(c)
        tv=float(np.sum(abs(h-expected))/2)
        ck(tv<1e-9 and abs(float(h.sum())-1)<1e-9,"final ideal parity "+name)
        met=metrics(c,P["graphs"][str(c.num_qubits)])
        ck(met["width"] in (4,7,11),"width")
        sig=B.signature(c)
        row={"name":name,"kind":kind,"metrics":met,"idealTV":tv,"discardedMass":lost,
             "fingerprint":B.fingerprint(c),"signature":sig}
        if d is not None:
            row.update({"d":d,"arm":arm,"idealRecovery":M.score(h,S.mul(d,S.G))[0],"uniform":M.score(h,S.mul(d,S.G))[1]})
        else:
            v=1 if name.endswith("one") else 0
            row["expected"]="0111101111" if v else "0000000000"
        if trials is not None:row["trials"]=trials
        if source is not None:
            ck({**sig,"name":source["name"]}==source["signature"],"renaming changed source "+name)
            row["sourceFingerprint"]=source["fingerprint"]
        entries[name]=row;circs[name]=c
    for d in P["scalars"]:
        pub=S.mul(d,S.G);ideal=refs[d];sham=np.outer(ideal.sum(axis=1),ideal.sum(axis=0))
        for new,oldarm,target in (("retained4","retained",ideal),("reset4","reset_work",sham)):
            c,row=frozen[f"toy{d}_{oldarm}"]
            retain(f"toy{d}_{new}",c.copy(),target,"synthetic",d,new,source=row)
        for arm in ("sequential7","coherent11"):
            trials=[];best=None;best_q=None
            for policy in P["synthesis"]:
                c=wider(pub,arm,oracles[policy])
                for seed in P["seeds"]:
                    q=compile_width(c,seed);h,lost=marginal(q)
                    tv=float(np.sum(abs(h-ideal))/2)
                    ck(tv<1e-9 and abs(float(h.sum())-1)<1e-9,"wider native parity")
                    met=metrics(q,P["graphs"][str(q.num_qubits)])
                    row={"policy":policy,"seed":seed,**met,"idealTV":tv,"discardedMass":lost}
                    trials.append(row);trial_count+=1
                    k=(met["cz"],met["depth"],seed,policy)
                    if best is None or k<best:best=k;best_q=q
            retain(f"toy{d}_{arm}",best_q,ideal,"synthetic",d,arm,trials=trials)
            entries[f"toy{d}_{arm}"]["selected"]={"cz":best[0],"depth":best[1],"seed":best[2],"policy":best[3]}
            print(json.dumps({"d":d,"arm":arm,"selected":entries[f"toy{d}_{arm}"]["selected"]}),flush=True)
    for value,label in ((0,"zero"),(1,"one")):
        target=np.zeros((16,16));target[15*value,15*value]=1.
        c,row=frozen["control_copy_"+label]
        retain("control_copy_"+label,c.copy(),target,"control",source=row)
        for n in (7,11):retain(f"control_{n}_{label}",control(n,value),target,"control")
    ck(set(entries)==set(NAMES) and len(NAMES)==30 and trial_count==108,"roster")
    circuits=[circs[n] for n in NAMES]
    reg=[entries[n] for n in NAMES]
    path=out/"compact.qpy"
    with path.open("wb") as f:qpy.dump(circuits,f)
    with path.open("rb") as f:restored=qpy.load(f)
    ck(len(restored)==30 and all(B.signature(c)==row["signature"] for c,row in zip(restored,reg,strict=True)),"QPY")
    hist=historical()
    receipt={"schema":"toy-ec-native05-cpu-v1","protocolSha256":sha((HERE/"protocol.json").read_bytes()),
        "compactQpySha256":sha(path.read_bytes()),"registry":reg,"historical":hist,"widerTrials":trial_count,
        "windows":[P["window1"],P["window2"]],"shotsPerPub":P["shotsPerPub"],"hardwareReady":False,"qpuSeconds":0}
    write(out/"receipt.json",receipt)
    summary={**receipt,"registry":[{k:v for k,v in x.items() if k not in ("signature","trials")} for x in reg]}
    write(out/"summary.json",summary)
    print(json.dumps({"widerTrials":trial_count,"circuits":len(reg),"maxIdealTV":max([x["idealTV"] for x in reg]+[t["idealTV"] for x in reg for t in x.get("trials",[])]),"historical":hist,"compactQpySha256":receipt["compactQpySha256"],"qpuSeconds":0}),flush=True)

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("--out",type=Path,required=True)
    main(p.parse_args().out)
