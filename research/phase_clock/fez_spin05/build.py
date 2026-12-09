"""Fixed public spin-clock phase estimation. CPU preparation only.

The public product unitary has known order five. This example contains
no arithmetic oracle or configurable cryptographic input.
"""
import argparse
from collections import Counter
import gzip
import hashlib
import json
import math
from pathlib import Path
import numpy as np
from qiskit import QuantumCircuit, qpy, transpile, __version__
from qiskit.circuit import Clbit
from qiskit.circuit.library import QFTGate
from qiskit.quantum_info import Operator
from qiskit.transpiler import CouplingMap

HERE=Path(__file__).resolve().parent
P=json.loads((HERE/"protocol.json").read_text())
BITS=P["phaseBits"]
WORK=P["initialWorkSites"]
WEIGHTS=P["weights"]
BASE=P["basis"]
def ck(ok,msg):
    if not ok:raise ValueError(msg)
def sha(b):return hashlib.sha256(b).hexdigest()
def blob(b):return hashlib.sha1(f"blob {len(b)}\0".encode()+b).hexdigest()
def write(path,obj):path.write_text(json.dumps(obj,indent=2,allow_nan=False)+"\n")

def reference():
    # Distribution of the eigenphase residue for |+>^16.
    residues=np.zeros(5);residues[0]=1
    for w in WEIGHTS:residues=(residues+np.roll(residues,w))/2
    # Independently enumerate the sixteen-spin basis to check the residue DP.
    counts=np.zeros(5,dtype=int)
    for z in range(1<<16):
        counts[sum(w*((z>>j)&1) for j,w in enumerate(WEIGHTS))%5]+=1
    ck(np.array_equal(residues,counts/(1<<16)),"residue count")
    k=np.arange(16);out=np.zeros(16)
    for r,p in enumerate(residues):
        out+=p*abs(np.exp(2j*np.pi*np.outer(k,r/5-k/16)).sum(axis=0)/16)**2
    ck(abs(float(out.sum())-1)<1e-12,"reference norm")
    ck(abs(float(out[P["peakBins"]].sum())-P["expectedIdealPeakMass"])<1e-12,"registered reference")
    return residues,out

def historical_path():
    path=HERE.parents[2]/P["source"]["propertiesPath"]
    b=path.read_bytes()
    ck(blob(b)==P["source"]["propertiesBlob"],"historical calibration identity")
    d=json.loads(gzip.decompress(b))
    def params(rows):return {x["name"]:x["value"] for x in rows}
    usable={i for i,x in enumerate(d["qubits"]) if params(x).get("operational",1)!=0}
    edges=set()
    for g in d["gates"]:
        if g["gate"]!="cz" or len(g["qubits"])!=2:continue
        a,z=g["qubits"];p=params(g["parameters"])
        if a in usable and z in usable and p.get("operational",1)!=0 and 0<=p.get("gate_error",1)<.5:
            edges.add(tuple(sorted((a,z))))
    neighbors={i:set() for i in usable}
    for a,z in edges:neighbors[a].add(z);neighbors[z].add(a)
    def visit(path):
        if len(path)==20:return True
        for q in sorted(neighbors[path[-1]]-set(path)):
            if visit(path+[q]):return True
        return False
    exists=any(visit([i]) for i in sorted(usable))
    return {"propertiesBlob":blob(b),"timestamp":str(d.get("last_update_date")),
        "usableSites":len(usable),"undirectedCZEdges":len(edges),
        "twentySitePathExists":exists,"historicalOnly":True,"liveMappingSelected":False}

def logical(arm):
    n=P["widths"][arm];ctrl=P["controls"][arm]
    c=QuantumCircuit(n,BITS,name=arm)
    c.h(WORK)
    def power(q,k):
        for site,w in zip(WORK,WEIGHTS,strict=True):
            c.cp(2*math.pi*((w*(1<<k))%5)/5,q,site)
    if arm=="coherent":
        c.h(ctrl)
        for k,q in enumerate(ctrl):power(q,k)
        c.append(QFTGate(BITS).inverse(),ctrl)
        c.measure(ctrl,range(BITS))
    else:
        q=ctrl[0]
        for j in range(BITS):
            if j:c.reset(q)
            c.h(q);power(q,BITS-1-j)
            for l in range(j):
                with c.if_test((c.clbits[l],1)):
                    c.p(-2*math.pi/(1<<(j+1-l)),q)
            c.h(q);c.measure(q,j)
    return c

def native(c):
    n=c.num_qubits
    graph=CouplingMap([(a,b) for j in range(n-1) for a,b in ((j,j+1),(j+1,j))])
    return transpile(c,basis_gates=BASE,coupling_map=graph,initial_layout=list(range(n)),
        seed_transpiler=P["seed"],optimization_level=P["optimizationLevel"])

def signature(c):
    def walk(block,qs,cs):
        rows=[]
        for i in block.data:
            op=i.operation
            q=[qs[block.find_bit(x).index] for x in i.qubits]
            b=[cs[block.find_bit(x).index] for x in i.clbits]
            row={"op":op.name,"q":q,"c":b}
            if op.name=="if_else":
                bit,val=op.condition
                ck(isinstance(bit,Clbit) and len(op.blocks)==1,"condition form")
                row.update({"condition":[cs[block.find_bit(bit).index],int(val)],
                    "blocks":[{"phase":float(a.global_phase),"ops":walk(a,q,b)} for a in op.blocks]})
            else:
                ck(op.name in BASE+["measure","reset","barrier"],"unexpected operation "+op.name)
                row["params"]=[float(x) for x in op.params]
            rows.append(row)
        return rows
    return {"name":c.name,"width":c.num_qubits,"classicalBits":c.num_clbits,
        "registers":[[r.name,r.size] for r in c.cregs],"phase":float(c.global_phase),
        "ops":walk(c,list(range(c.num_qubits)),list(range(c.num_clbits)))}
def walk_rows(seq):
    for x in seq:
        yield x
        for b in x.get("blocks",[]):yield from walk_rows(b["ops"])
def fingerprint(s):return sha(json.dumps(s,sort_keys=True,separators=(",",":")).encode())
def metrics(c):
    sig=signature(c);n=c.num_qubits
    counts=Counter();active=set();cz_sites=set();depth=[0]*n;meas=[]
    def walk(seq):
        for op in seq:
            name=op["op"];q=op["q"]
            if name=="barrier":continue
            counts[name]+=1;active.update(q)
            if name=="cz":
                ck(len(q)==2 and abs(q[0]-q[1])==1,"nonlocal native CZ")
                cz_sites.update(q)
            if name=="measure":meas.append([q[0],op["c"][0]])
            if name=="if_else":
                depth[:]=[max(depth)+1]*n
                walk(op["blocks"][0]["ops"]);depth[:]=[max(depth)]*n
            elif name in ("measure","reset"):depth[:]=[max(depth)+1]*n
            elif q:
                k=max(depth[z] for z in q)+1
                for z in q:depth[z]=k
    walk(sig["ops"])
    ck(sorted(b for q,b in meas)==list(range(BITS)),"measurement bits")
    return {"width":n,"activeSites":sorted(active),"entanglingSites":sorted(cz_sites),
        "counts":dict(counts),"conservativeDepth":max(depth),"measurements":meas}

def replay(c):
    # Explicit branch evolution, with an efficient terminal marginal for the
    # static circuit. Uses all physical compact wires and all native operations.
    n=c.num_qubits;size=1<<n;inds=np.arange(size,dtype=np.int64)
    states=np.zeros((1,size),complex);states[0,0]=1
    records=np.zeros(1,dtype=np.int64);lost=0.
    cz_masks={}
    def unitary(a,name,params,qs):
        if name=="cz":
            key=tuple(sorted(qs))
            if key not in cz_masks:
                mask=(1<<key[0])|(1<<key[1]);cz_masks[key]=np.flatnonzero((inds&mask)==mask)
            a[:,cz_masks[key]]*=-1
            return
        ck(len(qs)==1,"one-qubit operation")
        q=qs[0];v=a.reshape(len(a),-1,2,1<<q)
        if name=="rz":
            theta=params[0];v[:,:,0,:]*=np.exp(-.5j*theta);v[:,:,1,:]*=np.exp(.5j*theta)
        elif name=="x":
            x=v[:,:,0,:].copy();v[:,:,0,:]=v[:,:,1,:];v[:,:,1,:]=x
        elif name=="sx":
            x=v[:,:,0,:].copy();y=v[:,:,1,:].copy()
            v[:,:,0,:]=(.5+.5j)*x+(.5-.5j)*y
            v[:,:,1,:]=(.5-.5j)*x+(.5+.5j)*y
        else:raise ValueError(name)
    def split(q,b,reset):
        nonlocal states,records,lost
        mask=(inds&(1<<q))!=0
        a=states.copy();z=states.copy()
        a[:,mask]=0;z[:,~mask]=0
        if reset:z=z[:,inds^(1<<q)]
        ra=records.copy();rb=records.copy()
        if b is not None:ra&=~(1<<b);rb|=1<<b
        states=np.concatenate((a,z));records=np.concatenate((ra,rb))
        norms=np.sum(abs(states)**2,axis=1);keep=norms>1e-24
        lost+=float(norms[~keep].sum());states=states[keep];records=records[keep]
    sig=signature(c);ops=sig["ops"]
    dynamic=any(i["op"] in ("reset","if_else") for i in ops)
    if not dynamic:
        used=set();measure={}
        for op in ops:
            name=op["op"]
            if name=="barrier":continue
            if name=="measure":
                q=op["q"][0];b=op["c"][0]
                ck(q not in used and b not in measure,"measurement reuse")
                used.add(q);measure[b]=q
            else:
                ck(not used.intersection(op["q"]),"nonterminal measurement")
                unitary(states,name,op["params"],op["q"])
        ck(set(measure)==set(range(BITS)),"static measurement roster")
        labels=np.zeros(size,dtype=np.int64)
        for b,q in measure.items():labels|=((inds>>q)&1)<<b
        h=np.bincount(labels,weights=abs(states[0])**2,minlength=16)
    else:
        def walk(seq,selected=None):
            nonlocal states
            for op in seq:
                name=op["op"];q=op["q"]
                if name=="barrier":continue
                if name=="measure":
                    ck(selected is None,"conditional measurement");split(q[0],op["c"][0],False)
                elif name=="reset":
                    ck(selected is None,"conditional reset");split(q[0],None,True)
                elif name=="if_else":
                    ck(selected is None,"nested branch")
                    b,val=op["condition"]
                    walk(op["blocks"][0]["ops"],((records>>b)&1)==val)
                elif selected is None:unitary(states,name,op["params"],q)
                elif selected.any():
                    a=states[selected].copy();unitary(a,name,op["params"],q);states[selected]=a
        walk(ops)
        h=np.bincount(records,weights=np.sum(abs(states)**2,axis=1),minlength=16)
    ck(abs(float(h.sum())+lost-1)<1e-8 and lost<1e-12,"trajectory norm")
    return h,lost

def control(data,arm,value,name):
    # Use exactly the compiled measurement qubits and bit indices.
    c=QuantumCircuit(data.num_qubits,BITS,name=name)
    meas=metrics(data)["measurements"]
    if arm=="hybrid":
        prev=None
        for q,b in meas:
            c.reset(q)
            if prev is None:
                if value:c.x(q)
            else:
                with c.if_test((c.clbits[prev],1)):c.x(q)
            c.measure(q,b);prev=b
    else:
        ck(len({q for q,b in meas})==BITS,"coherent readout sites")
        if value:
            for q,b in meas:c.x(q)
        for q,b in meas:c.measure(q,b)
    return c

def control_check(c,value):
    q=[0]*c.num_qubits;record=[0]*BITS
    def run(ops):
        for x in ops:
            name=x["op"];a=x["q"][0] if x["q"] else None
            if name=="reset":q[a]=0
            elif name=="x":q[a]^=1
            elif name=="measure":record[x["c"][0]]=q[a]
            elif name=="if_else":
                b,v=x["condition"]
                if record[b]==v:run(x["blocks"][0]["ops"])
            elif name!="barrier":raise ValueError(name)
    run(signature(c)["ops"])
    ck(record==[value]*BITS,"control exact")
    return "".join(map(str,reversed(record)))

def main(out):
    ck(__version__==P["qiskit"] and np.__version__==P["numpy"],"version pins")
    out.mkdir(parents=True,exist_ok=False)
    residues,expected=reference()
    hist=historical_path()
    data={};replays={};met={}
    for arm in ("hybrid","coherent"):
        c=native(logical(arm));m=metrics(c)
        ck(c.num_qubits==P["widths"][arm] and len(m["activeSites"])==c.num_qubits
           and len(m["entanglingSites"])==c.num_qubits,"all wires active in entangling circuit")
        ck(m["counts"].get("measure",0)==BITS,"readout")
        ck(m["counts"].get("if_else",0)==(6 if arm=="hybrid" else 0),"conditional count")
        h,lost=replay(c);tv=float(np.sum(abs(h-expected))/2)
        ck(tv<1e-8,"native marginal parity "+arm+" "+str(tv))
        data[arm]=c;met[arm]=m
        replays[arm]={"histogram":h.tolist(),"tv":tv,"lost":lost,"peakMass":float(h[P["peakBins"]].sum())}
        print(json.dumps({"arm":arm,"metrics":m,"replay":replays[arm]}),flush=True)
    circuits=[];registry=[]
    for name in P["roster"]:
        arm=name.split("_")[0]
        if name.endswith(("_a","_b")):
            c=data[arm].copy();c.name=name;kind="data";extra={"ideal":replays[arm]}
        else:
            value=int(name.endswith("one"));c=control(data[arm],arm,value,name);kind="control"
            extra={"expected":control_check(c,value)}
        s=signature(c)
        registry.append({"name":name,"arm":arm,"kind":kind,"metrics":metrics(c),
            "signature":s,"fingerprint":fingerprint(s),**extra})
        circuits.append(c)
    path=out/"compact.qpy"
    with path.open("wb") as f:qpy.dump(circuits,f)
    with path.open("rb") as f:restored=qpy.load(f)
    ck(len(restored)==8 and all(signature(c)==r["signature"] for c,r in zip(restored,registry,strict=True)),"QPY signature parity")
    # One independent replay per unique restored data circuit; duplicates are
    # checked by normalized signature identity, not treated as new ideal tests.
    for arm in ("hybrid","coherent"):
        rows=[(c,r) for c,r in zip(restored,registry,strict=True) if r["kind"]=="data" and r["arm"]==arm]
        ck(len(rows)==2 and {**signature(rows[0][0]),"name":rows[1][0].name}==signature(rows[1][0]),"duplicate data")
        h,lost=replay(rows[0][0]);ck(float(np.sum(abs(h-expected))/2)<1e-8,"restored data replay")
    for c,r in zip(restored,registry,strict=True):
        if r["kind"]=="control":ck(control_check(c,int(r["expected"][0]))==r["expected"],"restored control")
    receipt={"schema":"fez-spin05-cpu-v1","protocolSha256":sha((HERE/"protocol.json").read_bytes()),
        "compactQpySha256":sha(path.read_bytes()),"registry":registry,"reference":{"phaseResidues":residues.tolist(),
        "histogram":expected.tolist(),"peakMass":float(expected[P["peakBins"]].sum()),"uniformPeakMass":P["uniformPeakMass"]},
        "historical":hist,"dataReplays":4,"serializedSignatures":8,"shotsPerPub":P["shotsPerPub"],
        "totalShots":P["totalShots"],"hardwareReady":False,"qpuSeconds":0}
    write(out/"receipt.json",receipt)
    write(out/"summary.json",{**receipt,"registry":[{k:v for k,v in r.items() if k!="signature"} for r in registry]})
    print(json.dumps({"schema":receipt["schema"],"metrics":met,"reference":receipt["reference"],
        "maxTV":max(x["tv"] for x in replays.values()),"historical":hist,
        "compactQpySha256":receipt["compactQpySha256"],"dataReplays":4,"serializedSignatures":8,"qpuSeconds":0}),flush=True)

if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("--out",type=Path,required=True);main(p.parse_args().out)
