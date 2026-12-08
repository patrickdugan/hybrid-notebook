"""CPU-only native circuit comparison for the fixed seven-point synthetic group.

No configurable modulus, external public keys, hardware clients or submissions.
Full finite truth-table synthesis is deliberately confined to eight work labels.
"""
import argparse
import hashlib
import heapq
import importlib.util
import itertools
import json
import math
from pathlib import Path

import numpy as np
from qiskit import QuantumCircuit, QuantumRegister, ClassicalRegister, transpile, __version__
from qiskit.circuit import Clbit, ClassicalRegister as CReg
from qiskit.circuit.library import UnitaryGate
from qiskit.quantum_info import Operator, Statevector
from qiskit.synthesis import synth_qft_full
from qiskit.transpiler import CouplingMap

HERE=Path(__file__).resolve().parent
P=json.loads((HERE/"protocol.json").read_text())
raw=(HERE.parent/"pilot.py").read_bytes()
assert hashlib.sha1(f"blob {len(raw)}\0".encode()+raw).hexdigest()==P["pilot"]["blob"]
spec=importlib.util.spec_from_file_location("frozen_pilot",HERE.parent/"pilot.py")
S=importlib.util.module_from_spec(spec);spec.loader.exec_module(S)

def ck(x,msg):
    if not x:raise ValueError(msg)

def gate_permutation(g):
    target,controls=g
    return tuple(i^((1<<target) if all((i>>q)&1 for q in controls) else 0) for i in range(8))

def synthesize_all():
    # Dijkstra on all 8! reversible permutations. Costs are frozen search
    # heuristics for their controlled versions, not hardware gate prices.
    gates=[(t,c) for t in range(3) for k in range(3)
           for c in itertools.combinations([i for i in range(3) if i!=t],k)]
    maps=[gate_permutation(g) for g in gates]
    costs=[P["oracleWeights"][("x","cx","ccx")[len(c)]] for _,c in gates]
    ident=tuple(range(8)); dist={ident:0}; prev={}; heap=[(0,ident)]
    wanted={tuple(S.translation(point)) for point in S.POINTS}
    found=set()
    while heap:
        d,v=heapq.heappop(heap)
        if dist[v]!=d:continue
        if v in wanted:
            found.add(v)
            if found==wanted:break
        for j,m in enumerate(maps):
            u=tuple(m[x] for x in v); nd=d+costs[j]
            if nd<dist.get(u,10**9):
                dist[u]=nd;prev[u]=(v,j);heapq.heappush(heap,(nd,u))
    ck(found==wanted,"reversible search completeness")
    out={}
    for goal in wanted:
        seq=[];v=goal
        while v!=ident:
            v,j=prev[v];seq.append(gates[j])
        out[goal]=(list(reversed(seq)),dist[goal])
    return out

def control_matrix(perm):
    m=np.zeros((16,16),complex)
    for i,j in enumerate(perm):
        m[2*i,2*i]=1
        m[2*j+1,2*i+1]=1
    return m

def oracle(point,synthesis,table):
    perm=tuple(S.translation(point)); expected=control_matrix(perm)
    c=QuantumCircuit(4)
    if synthesis=="dense_controlled":
        c.append(UnitaryGate(expected,label="controlled_table"),range(4))
    else:
        seq,_=table[perm]
        for t,controls in seq:
            qs=[0]+[x+1 for x in controls]
            if len(qs)==1:c.cx(qs[0],t+1)
            elif len(qs)==2:c.ccx(*qs,t+1)
            else:c.mcx(qs,t+1)
    err=float(np.max(np.abs(Operator(c).data-expected)))
    ck(err<P["tolerance"]["oracleMatrix"],"all-column oracle check")
    return c,err

def coherent_round(c,point,ctrl,work,offset,oracles,measure=True):
    c.h(ctrl)
    for j,q in enumerate(ctrl):
        c.compose(oracles[S.mul(2**j,point)],[q]+work,inplace=True)
    c.compose(synth_qft_full(S.BITS,do_swaps=True,inverse=True),ctrl,inplace=True)
    if measure:
        for j,q in enumerate(ctrl):c.measure(q,offset+j)

def recycled_round(c,point,work,offset,oracles):
    for l in range(S.BITS):
        c.reset(0);c.h(0)
        c.compose(oracles[S.mul(2**(S.BITS-1-l),point)],[0]+work,inplace=True)
        for j in range(l):
            with c.if_test((c.clbits[offset+j],1)):
                c.rz(-2*np.pi/(2**(l+1-j)),0)
        c.h(0);c.measure(0,offset+l)

def logical(public,arm,oracles):
    c=QuantumCircuit(P["widths"][arm],2*S.BITS,name=arm)
    if arm=="two_register":
        # Preserve both coherent control registers until the end. Deferred
        # measurements prevent the transpiler from recycling their sites.
        work=list(range(10,13))
        coherent_round(c,S.G,list(range(5)),work,0,oracles,measure=False)
        coherent_round(c,public,list(range(5,10)),work,5,oracles,measure=False)
        for j in range(10):c.measure(j,j)
    elif arm=="sequential_coherent":
        work=list(range(5,8));ctrl=list(range(5))
        coherent_round(c,S.G,ctrl,work,0,oracles)
        c.reset(ctrl)
        coherent_round(c,public,ctrl,work,5,oracles)
    else:
        work=[1,2,3]
        recycled_round(c,S.G,work,0,oracles)
        if arm=="recycled_reset_work":c.reset(work)
        recycled_round(c,public,work,5,oracles)
    return c

def compile_native(c,seed):
    n=c.num_qubits
    coupling=CouplingMap([(a,b) for i in range(n-1) for a,b in ((i,i+1),(i+1,i))])
    return transpile(c,basis_gates=P["basis"],coupling_map=coupling,
                     initial_layout=list(range(n)),optimization_level=P["optimizationLevel"],
                     seed_transpiler=seed)

def native_metrics(c):
    counts={}; depths=[0]*c.num_qubits
    def add(name):counts[name]=counts.get(name,0)+1
    def walk(block,qs):
        for inst in block.data:
            op=inst.operation; name=op.name
            loc=[qs[block.find_bit(q).index] for q in inst.qubits]
            if name=="barrier":continue
            if name=="if_else":
                add(name)
                ck(len(op.blocks)==1,"unexpected else")
                # Treat every possible conditional as present. Charge an
                # extra dependency step and serialize its entire body
                # against all wires, an intentionally conservative proxy.
                d=max(depths)+1;depths[:]=[d]*len(depths)
                walk(op.blocks[0],loc)
                depths[:]=[max(depths)]*len(depths)
            else:
                ck(name in P["basis"]+["measure","reset"],"unexpected native "+name)
                if name=="cz":ck(abs(loc[0]-loc[1])==1,"routed edge")
                add(name)
                if loc:
                    # Each measurement/reset is serialized globally so that
                    # later conditional dependencies cannot be omitted.
                    if name in ("measure","reset"):
                        d=max(depths)+1;depths[:]=[d]*len(depths)
                    else:
                        d=max(depths[q] for q in loc)+1
                        for q in loc:depths[q]=d
    walk(c,list(range(c.num_qubits)))
    return {"width":c.num_qubits,"native_counts":counts,"cz":counts.get("cz",0),
            "conservative_depth":max(depths),
            "measurements":counts.get("measure",0),"resets":counts.get("reset",0),
            "conditionals":counts.get("if_else",0)}

# Independent finite native circuit evaluator. Every row is an unnormalized
# pure trajectory with its own classical record; resets retain separate
# environment branches. It never normalizes/postselects individual outcomes.
def unitary_batch(states,op,qs,n,mask=None):
    inds=np.arange(1<<n)
    z=sum(1<<q for q in qs)
    bases=inds[(inds&z)==0]
    offsets=np.array([sum(((k>>j)&1)<<q for j,q in enumerate(qs))
                      for k in range(1<<len(qs))])
    ix=bases[:,None]+offsets[None,:]
    u=Operator(op).data
    if mask is None:
        states[:,ix]=states[:,ix]@u.T
    elif np.any(mask):
        selected=states[mask].copy()
        selected[:,ix]=selected[:,ix]@u.T
        states[mask]=selected

def native_marginal(c):
    n=c.num_qubits; size=1<<n
    if all(i.operation.name not in ("reset","if_else") for i in c.data):
        # All measurements commute with the rest of this fixture after
        # the measured control's last use. Defer them only after verifying.
        live=set(); meas={}
        clean=QuantumCircuit(n)
        clean.global_phase=c.global_phase
        for inst in c.data:
            qs=[c.find_bit(q).index for q in inst.qubits]
            if inst.operation.name=="measure":
                b=c.find_bit(inst.clbits[0]).index
                ck(b not in meas and qs[0] not in live,"unique measurement")
                meas[b]=qs[0];live.add(qs[0])
            elif inst.operation.name!="barrier":
                if live.intersection(qs):break
                clean.append(inst.operation,qs)
        else:
            ck(set(meas)==set(range(10)),"measurement roster")
            v=Statevector.from_instruction(clean).probabilities(qargs=[meas[i] for i in range(10)])
            return v.reshape(32,32).T,0.0
    # Dynamic case: explicit branch evolution, no provider dependency.
    states=np.zeros((1,size),complex);states[0,0]=1
    records=np.zeros(1,dtype=np.int64);lost=0.
    inds=np.arange(size)
    def split(q,cb,reset):
        nonlocal states,records,lost
        one=(inds&(1<<q))!=0
        a=states.copy();b=states.copy()
        a[:,one]=0;b[:,~one]=0
        if reset:b=b[:,inds^(1<<q)]
        ra=records.copy();rb=records.copy()
        if cb is not None:
            ra&=~(1<<cb);rb|=1<<cb
        states=np.concatenate([a,b]);records=np.concatenate([ra,rb])
        norms=np.sum(abs(states)**2,axis=1)
        keep=norms>1e-27;lost+=float(norms[~keep].sum())
        states=states[keep];records=records[keep]
    def condition(op,block,cs):
        bit,val=op.condition
        if isinstance(bit,Clbit):
            idx=cs[block.find_bit(bit).index]
            return ((records>>idx)&1)==val
        if isinstance(bit,CReg):
            value=np.zeros(len(records),dtype=np.int64)
            for k,b in enumerate(bit):value|=((records>>cs[block.find_bit(b).index])&1)<<k
            return value==val
        raise ValueError("unsupported condition")
    def walk(block,qs,cs,mask=None):
        for inst in block.data:
            op=inst.operation;name=op.name
            q=[qs[block.find_bit(x).index] for x in inst.qubits]
            b=[cs[block.find_bit(x).index] for x in inst.clbits]
            if name=="barrier":continue
            if name=="measure":
                ck(mask is None,"conditional measurement unsupported");split(q[0],b[0],False)
            elif name=="reset":
                ck(mask is None,"conditional reset unsupported");split(q[0],None,True)
            elif name=="if_else":
                ck(mask is None and len(op.blocks)==1,"unsupported branch")
                walk(op.blocks[0],q,b,condition(op,block,cs))
            else:
                ck(name in P["basis"],"unexpected replay gate "+name)
                unitary_batch(states,op,q,n,mask)
    walk(c,list(range(n)),list(range(10)))
    weights=np.sum(abs(states)**2,axis=1)
    hist=np.bincount(records,weights=weights,minlength=1024)
    ck(abs(hist.sum()+lost-1)<1e-9 and lost<1e-12,"trajectory mass")
    return hist.reshape(32,32).T,lost

def recovery(prob,public):
    # The existing frozen one-candidate verifier; no new decoder.
    return float(sum(prob[x,y] for x in range(32) for y in range(32)
                     if S.decode(x,y,public)[0]=="verified"))

def run(out):
    ck(__version__==P["qiskit"] and np.__version__==P["numpy"],"version pin")
    out.mkdir(parents=True,exist_ok=False)
    synth=synthesize_all(); rows=[]; oracle_receipts=[]
    oracles={}
    for policy in P["synthesis"]:
        oracles[policy]={}
        for point in S.POINTS:
            c,err=oracle(point,policy,synth)
            oracles[policy][point]=c
            seq,cost=synth[tuple(S.translation(point))]
            oracle_receipts.append({"synthesis":policy,"point":point,"all_columns":16,
                "matrix_error":err,"reversible_search_cost":cost,"reversible_gates":len(seq)})
    # All logical inputs are public synthetic points on the fixed group.
    # Compare all compilation trials to independent pilot reference; keep
    # all arms, including a reset-work negative control.
    for d in P["curve"]["syntheticScalars"]:
        public=S.mul(d,S.G); ideal=S.coherent(public)
        reset=np.outer(ideal.sum(axis=1),ideal.sum(axis=0))
        for arm in P["arms"]:
            expected=reset if arm=="recycled_reset_work" else ideal
            trials=[]
            for policy in P["synthesis"]:
                c=logical(public,arm,oracles[policy])
                for seed in P["seeds"]:
                    q=compile_native(c,seed)
                    met=native_metrics(q)
                    # One complete ideal replay per circuit. A routed
                    # change to measurement or condition ordering must fail.
                    p,lost=native_marginal(q)
                    tv=float(np.sum(abs(p-expected))/2)
                    ck(tv<P["tolerance"]["distributionTV"],f"native parity {d} {arm} {policy} {seed}: {tv}")
                    trials.append({"synthesis":policy,"seed":seed,**met,
                        "distribution_tv":tv,"discarded_branch_mass":lost,
                        "verified_recovery":recovery(p,public)})
            best=min(trials,key=lambda x:(x["cz"],x["conservative_depth"],x["seed"],x["synthesis"]))
            screen=best["cz"]<=P["nativeScreen"]["maxCZ"] and best["conservative_depth"]<=P["nativeScreen"]["maxConservativeDepth"]
            rows.append({"synthetic_scalar":d,"arm":arm,"expected_recovery":recovery(expected,public),
                         "selected":best,"trials":trials,"cpu_resource_screen":screen})
            print(json.dumps({"d":d,"arm":arm,"cz":best["cz"],"depth":best["conservative_depth"],
                              "synthesis":best["synthesis"],"tv":best["distribution_tv"],
                              "recovery":best["verified_recovery"],"screen":screen}),flush=True)
    ck(len(rows)==24 and sum(len(r["trials"]) for r in rows)==144,"complete roster")
    receipt={"schema":"toy-ec-native01-receipt-v1","protocol":P,"oracle_receipts":oracle_receipts,
             "rows":rows,"max_distribution_tv":max(t["distribution_tv"] for r in rows for t in r["trials"]),
             "native_trials":144,"all_oracle_columns":sum(r["all_columns"] for r in oracle_receipts),
             "qpu_seconds":0,"hardware_ready":False,
             "limits":"Path compiled CPU circuits; full-table finite toy; worst-case conditional depth proxy, not provider schedule. No optimization against a standard recycled algorithm claimed; recycled_control is that prior-art baseline."}
    (out/"receipt.json").write_text(json.dumps(receipt,indent=2,allow_nan=False)+"\n")
    summary={"rows":[{k:r[k] for k in ("synthetic_scalar","arm","expected_recovery","selected","cpu_resource_screen")} for r in rows],
             "max_distribution_tv":receipt["max_distribution_tv"],"native_trials":144,"all_oracle_columns":receipt["all_oracle_columns"],"qpu_seconds":0,"hardware_ready":False}
    (out/"summary.json").write_text(json.dumps(summary,indent=2,allow_nan=False)+"\n")
    print(json.dumps({k:summary[k] for k in ("max_distribution_tv","native_trials","all_oracle_columns","qpu_seconds")}),flush=True)

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("--out",type=Path,required=True)
    run(p.parse_args().out)
