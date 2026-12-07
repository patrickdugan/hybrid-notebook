"""TG-SHOR-04: finite, public seven-wire dynamic order-finding pilot.

No provider access. Build and verify frozen payloads on CPU.
"""
import argparse
import hashlib
import json
import math
from pathlib import Path

import numpy as np
from qiskit import QuantumCircuit, transpile, qpy, __version__
from qiskit.circuit import Clbit, Measure, Reset, Parameter, IfElseOp
from qiskit.circuit.library import RZGate, SXGate, XGate, CZGate
from qiskit.quantum_info import Operator, Statevector
from qiskit.synthesis import synth_qft_full
from qiskit.transpiler import Target

HERE=Path(__file__).resolve().parent
# The exact seven known Fez sites; all width variants use nested connected subsets.
PHYSICAL=[136,123,143,142,144,145,146]
EDGES=[(0,1),(0,2),(2,3),(2,4),(4,5),(5,6)]
SEEDS=[431240,431241]
N,A,M=7,2,4
WIDTHS={"coherent4":4,"block3":3,"block2":2,"recycle1":1}
ARMS=list(WIDTHS)+["feedback0","feedback1"]
SHOTS=1024
BASIS={"rz","sx","x","cz","measure","reset","if_else"}
def ck(x,msg):
    if not x:raise ValueError(msg)
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def jhash(x):return hashlib.sha256(json.dumps(x,sort_keys=True,separators=(",",":"),allow_nan=False).encode()).hexdigest()
def write(p,obj):
    with p.open("x") as f:json.dump(obj,f,indent=2,allow_nan=False);f.write("\n")
def table(a):
    return [a*x%7 if x<7 else x for x in range(8)]
def multiplier(a):
    """Fixed public toy arithmetic; certify every basis encoding."""
    t=table(a)
    ck(sorted(t)==list(range(8)),"reversible table")
    dest=[]
    for i in range(3):
        v=t[1<<i]
        ck(v and not (v&(v-1)),"wire permutation")
        dest.append(v.bit_length()-1)
    ck(sorted(dest)==[0,1,2] and all(sum(((x>>i)&1)<<dest[i] for i in range(3))==t[x] for x in range(8)),"full table")
    q=QuantumCircuit(4)
    pos=list(range(3));target=[dest.index(j) for j in range(3)]
    for j in range(3):
        if pos[j]!=target[j]:
            k=pos.index(target[j]);q.cswap(0,j+1,k+1);pos[j],pos[k]=pos[k],pos[j]
    expected=np.zeros((16,16),dtype=complex)
    for x in range(8):
        expected[2*x,2*x]=1
        expected[2*t[x]+1,2*x+1]=1
    ck(float(np.max(np.abs(Operator(q).data-expected)))<1e-12,"controlled multiplier")
    return q
def logical(name):
    if name.startswith("feedback"):
        bit=int(name[-1]);c=QuantumCircuit(1,M,name=name)
        if bit:c.x(0)
        c.measure(0,0)
        for i in range(1,M):
            c.reset(0)
            with c.if_test((c.clbits[i-1],1)):c.x(0)
            c.measure(0,i)
        return c
    w=WIDTHS[name];c=QuantumCircuit(3+w,M,name=name);c.x(0)
    powers=[];a=A
    for _ in range(M):
        powers.append(multiplier(a));a=a*a%N
    for i in range(0,M,w):
        b=min(w,M-i)
        for j in range(b):
            q=3+j
            if i:c.reset(q)
            c.h(q)
            c.compose(powers[M-i-b+j],[q,0,1,2],inplace=True)
            for k in range(i):
                with c.if_test((c.clbits[k],1)):
                    c.rz(-2*math.pi*(2**(j+k))/(2**(i+b)),q)
        c.compose(synth_qft_full(b,do_swaps=True,inverse=True),list(range(3,3+b)),inplace=True)
        for j in range(b):c.measure(3+j,i+j)
    return c
def ideal_distribution():
    Q=2**M;groups={}
    for x in range(Q):groups.setdefault(pow(A,x,N),[]).append(x)
    return np.array([sum(abs(sum(np.exp(-2j*np.pi*x*y/Q) for x in g))**2 for g in groups.values())/Q**2 for y in range(Q)])
def project(v,q,b,n):
    keep=((np.arange(1<<n)>>q)&1)==b
    return np.where(keep,v,0)
def distribution(c):
    """Exact unnormalized statevector branch enumeration, including resets and conditions."""
    n=c.num_qubits;initial=np.zeros(1<<n,dtype=complex);initial[0]=1
    def execute(circ,branches,qmap,cmap):
        for inst in circ.data:
            op=inst.operation;name=op.name
            qs=[qmap[circ.find_bit(q).index] for q in inst.qubits]
            bs=[cmap[circ.find_bit(b).index] for b in inst.clbits]
            out=[]
            if name=="barrier":continue
            if name=="if_else":
                bit,val=op.condition
                ck(isinstance(bit,Clbit) and val in (0,1) and len(op.blocks) in (1,2),"condition")
                idx=cmap[circ.find_bit(bit).index]
                for vec,mem in branches:
                    take=mem[idx]==int(val)
                    if take or len(op.blocks)==2:
                        block=op.blocks[0 if take else 1]
                        out.extend(execute(block,[(vec,mem)],qs,bs))
                    else:out.append((vec,mem))
            elif name in ("measure","reset"):
                ck(len(qs)==1,"measurement/reset arity")
                for vec,mem in branches:
                    for b in (0,1):
                        vv=project(vec,qs[0],b,n)
                        if float(np.vdot(vv,vv).real)<1e-26:continue
                        mm=list(mem)
                        if name=="measure":mm[bs[0]]=b
                        elif b:vv=vv[np.arange(1<<n)^(1<<qs[0])]
                        out.append((vv,tuple(mm)))
            else:
                for vec,mem in branches:
                    out.append((Statevector(vec).evolve(op,qargs=qs).data,mem))
            branches=out
        return branches
    branches=execute(c,[(initial,(0,)*M)],list(range(n)),list(range(M)))
    p=np.zeros(1<<M)
    for v,b in branches:p[sum(x<<i for i,x in enumerate(b))]+=float(np.vdot(v,v).real)
    ck(abs(float(p.sum())-1)<1e-10,"branch probability")
    return p
def signature(c,qmap=None,cmap=None,depth=0):
    if qmap is None:qmap=list(range(c.num_qubits))
    if cmap is None:cmap=list(range(c.num_clbits))
    rows=[]
    for inst in c.data:
        op=inst.operation
        qs=[qmap[c.find_bit(q).index] for q in inst.qubits]
        bs=[cmap[c.find_bit(b).index] for b in inst.clbits]
        if op.name=="barrier":continue
        if op.name=="if_else":
            ck(depth==0 and len(op.blocks)==1,"only single-level true-only conditions")
            bit,val=op.condition
            ck(isinstance(bit,Clbit) and val in (0,1),"single-bit condition")
            rows.append({"op":"if_else","bit":cmap[c.find_bit(bit).index],"value":int(val),
                "body":signature(op.blocks[0],qs,bs,depth+1)})
        else:
            ck(op.name in BASIS and (depth==0 or op.name not in ("measure","reset","cz")),"unsupported instruction")
            rows.append({"op":op.name,"q":qs,"c":bs,"params":[float(x) for x in op.params]})
    return rows
def check_native(rows,sites,edges):
    used=set();totals={}
    for row in rows:
        op=row["op"];totals[op]=totals.get(op,0)+1
        if op=="if_else":
            a,b=check_native(row["body"],sites,edges);used|=a
            for k,v in b.items():totals[k]=totals.get(k,0)+v
            continue
        ck(set(row["q"])<=sites,"inactive site used");used.update(row["q"])
        if op=="cz":ck(frozenset(row["q"]) in edges,"illegal CZ edge")
    return used,totals
def make_target(n):
    t=Target(num_qubits=n)
    single={(i,):None for i in range(n)}
    for op in (RZGate(Parameter("theta")),SXGate(),XGate(),Measure(),Reset()):
        t.add_instruction(op,single)
    if n>1:t.add_instruction(CZGate(),{(u,v):None for a,b in EDGES if max(a,b)<n for u,v in ((a,b),(b,a))})
    t.add_instruction(IfElseOp,name="if_else")
    return t
def embed(c,sites,name):
    out=QuantumCircuit(156,M,name=name)
    def append(src,qmap,cmap):
        for inst in src.data:
            op=inst.operation
            qs=[qmap[src.find_bit(q).index] for q in inst.qubits]
            bs=[cmap[src.find_bit(b).index] for b in inst.clbits]
            if op.name=="barrier":continue
            if op.name=="if_else":
                bit,val=op.condition
                with out.if_test((out.clbits[cmap[src.find_bit(bit).index]],val)):
                    append(op.blocks[0],qs,bs)
            else:out.append(op,qs,bs)
    append(c,sites,list(range(M)))
    ck(signature(out)==signature(c,sites),"physical remap")
    return out
def build(out):
    ck(__version__=="2.6.2","Qiskit version")
    ref=ideal_distribution()
    success=[5,6,10,11] # frozen prior N=7 public toy evaluator, not used in synthesis
    ck(abs(float(ref.sum())-1)<1e-12 and abs(float(ref[success].sum())-.5767677536661786)<1e-12,"prior reference")
    out.mkdir(parents=True,exist_ok=False)
    arms={};selected={};logical_checks=0;native_checks=0
    for name in ARMS:
        c=logical(name);n=c.num_qubits
        ideal=ref if name in WIDTHS else np.eye(1<<M)[15 if name=="feedback1" else 0]
        actual=distribution(c);err=float(np.max(np.abs(actual-ideal)))
        ck(err<1e-10,"logical distribution "+name);logical_checks+=1
        trials=[];circuits={}
        sites=PHYSICAL[:n] if name in WIDTHS else [PHYSICAL[3]]
        allowed={frozenset((a,b)) for a,b in EDGES if max(a,b)<n}
        for seed in SEEDS:
            tc=transpile(c,target=make_target(n),initial_layout=list(range(n)),optimization_level=1,seed_transpiler=seed)
            ck(tc.num_qubits==n and tc.num_clbits==M,"compiled width")
            sig=signature(tc);used,ops=check_native(sig,set(range(n)),allowed)
            native_dist=distribution(tc);err=float(np.max(np.abs(native_dist-ideal)))
            ck(err<1e-9,"compiled distribution "+name);native_checks+=1
            ck(ops.get("measure",0)==M,"measurement count")
            if name in WIDTHS:
                ck(ops.get("reset",0)==M-WIDTHS[name],"reset count")
                ck(ops.get("if_else",0)==sum(min(WIDTHS[name],M-i)*i for i in range(0,M,WIDTHS[name])),"conditional phase count")
            physical=embed(tc,sites,name);ps=signature(physical)
            pu,po=check_native(ps,set(sites),{frozenset((PHYSICAL[a],PHYSICAL[b])) for a,b in EDGES})
            ck(len(pu)==len(used) and po==ops,"native counts")
            row={"seed":seed,"logical_width":n,"active_physical_wires":len(pu),"physical_sites":sorted(pu),
                 "native_ops_worst_path":ops,"cz":ops.get("cz",0),"conditional_ops":ops.get("if_else",0),
                 "native_instruction_count":sum(ops.values()),"max_distribution_error":err,
                 "ideal_distribution":native_dist.tolist(),"native_signature_sha256":jhash(ps)}
            trials.append(row);circuits[seed]=physical
        best=min(trials,key=lambda r:(r["cz"],r["native_instruction_count"],r["seed"]))
        selected[name]=circuits[best["seed"]]
        arms[name]={"logical_distribution":actual.tolist(),"trials":trials,"selected":best}
    ready=all(v["selected"]["cz"]<=500 and v["selected"]["native_instruction_count"]<=3000 for v in arms.values())
    ready=ready and arms["block2"]["selected"]["active_physical_wires"]<=5 and arms["coherent4"]["selected"]["active_physical_wires"]==7
    groups=[];rows=[];roundtrips=0
    if ready:
        for job in (1,2):
            order=list(ARMS[:4]) if job==1 else list(reversed(ARMS[:4]))
            order+=["feedback0","feedback1"] if job==1 else ["feedback1","feedback0"]
            cs=[]
            for name in order:
                c=selected[name].copy(name=f"j{job}_{name}");sig=signature(c)
                rows.append({"name":c.name,"job":job,"arm":name,"ordered_native":sig,
                             "ordered_native_sha256":jhash(sig),"metrics":arms[name]["selected"]})
                cs.append(c)
            path=out/f"job{job}.qpy"
            with path.open("xb") as f:qpy.dump(cs,f)
            with path.open("rb") as f:replay=qpy.load(f)
            ck([c.name for c in cs]==[c.name for c in replay] and all(signature(a)==signature(b) for a,b in zip(cs,replay)),"QPY roundtrip")
            roundtrips+=len(cs)
            groups.append({"job":job,"file":path.name,"sha256":sha(path),"order":[c.name for c in cs],
                           "pubs":6,"shots_per_pub":SHOTS,"total_shots":6*SHOTS,"conditional_qpu_cap_s":9})
    result={"id":"TG-SHOR-04","scope":"public N=7 order-finding and within-shot dynamic readout viability; no scaling or per-arm billed runtime claim",
        "qiskit":__version__,"modulus":N,"base":A,"phase_bits":M,"physical_graph":PHYSICAL,"edges":EDGES,"widths":WIDTHS,
        "logical_distribution_checks":logical_checks,"native_distribution_checks":native_checks,"qpy_roundtrip_checks":roundtrips,
        "reference_distribution":ref.tolist(),"ideal_success":float(ref[success].sum()),"success_bins":success,"uniform_success":len(success)/len(ref),
        "arms":arms,"hardware_ready":bool(ready),"groups":groups,"registry_rows":rows,"shots_per_pub":SHOTS,
        "max_jobs":2,"conditional_qpu_cap_total_s":18,"qpu_seconds":0}
    write(out/"registry.json",result)
    summary={k:v for k,v in result.items() if k!="registry_rows"}
    write(out/"summary.json",summary)
    print("TG04_RECEIPT "+json.dumps(summary,sort_keys=True,separators=(",",":")),flush=True)
if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__);parser.add_argument("--out",type=Path,required=True)
    build(parser.parse_args().out)
