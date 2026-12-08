#!/usr/bin/env python3
"""Offline Qiskit compilation on a historical finite toy topology. Never contacts a provider."""
import argparse,base64,gzip,hashlib,io,json,math,sys,time
from pathlib import Path
import numpy as np
from qiskit import QuantumCircuit, transpile, qpy, __version__
from qiskit.circuit import Clbit, Measure, Reset, Parameter, IfElseOp, Delay
from qiskit.circuit.library import RZGate, SXGate, XGate, CZGate, PhaseGate
from qiskit.quantum_info import Statevector, Operator
from qiskit.transpiler import Target
P=Path(__file__).resolve().parent
sys.path.insert(0,str(P.parent/'six_stage'))
import suite as S
import circuits as C
sys.path.insert(0,str(P))
import followup as F

# Historical seven-site connectivity from frozen TG04 build.py (local model).
EDGES=[(0,1),(0,2),(2,3),(2,4),(4,5),(5,6)]
# APP02 uses the historical spectator chain 123--136--143; the other
# templates follow the first n sites of the nested TG04 model.
BINDINGS=({'phase2':0.,'phase4':0.},{'phase2':-1.,'phase4':.9})
SEEDS=(431240,431241)

def target(n,layout):
    t=Target(num_qubits=n,dt=4e-9)
    single={(i,):None for i in range(n)}
    for op in (RZGate(Parameter('theta')),SXGate(),XGate(),Measure(),Reset(),Delay(Parameter('duration'),unit='dt')):
        t.add_instruction(op,single)
    edges=[(0,1),(1,2)] if layout=='spectator' else [(a,b) for a,b in EDGES if max(a,b)<n]
    if n>1:t.add_instruction(CZGate(),{(i,j):None for a,b in edges for i,j in ((a,b),(b,a))})
    t.add_instruction(IfElseOp,name='if_else')
    return t,{frozenset(e) for e in edges}

def operation(q,g,params):
    op=g['op']
    if op=='if':
        with q.if_test((q.clbits[g['c']],1)):operation(q,g['body'],params)
        return
    if op=='barrier':q.barrier(*g['qs']);return
    if op=='swap':q.swap(*g['qs']);return
    t=g['q']
    if op=='measure':q.measure(t,g['c']);return
    if op=='reset':q.reset(t);return
    if op=='delay':q.delay(g['ticks'],t,unit='dt');return
    if op=='h':q.h(t);return
    cs=g.get('controls',[])
    # Explicit negative-control conjugation avoids reliance on ctrl_state order.
    for i,b in cs:
        if not b:q.x(i)
    if op=='x':
        if cs:q.append(XGate().control(len(cs)),[i for i,b in cs]+[t])
        else:q.x(t)
    elif op=='p':
        angle=C.angle(g['angle'],params)
        if cs:q.append(PhaseGate(angle).control(len(cs)),[i for i,b in cs]+[t])
        else:q.p(angle,t)
    else:raise ValueError(op)
    for i,b in reversed(cs):
        if not b:q.x(i)

def logical(row,params):
    q=QuantumCircuit(row['n'],row['c'],name=row['id'])
    for g in row['ops']:operation(q,g,params)
    return q

def distribution(q):
    n=q.num_qubits;idx=np.arange(1<<n);v=np.zeros(1<<n,complex);v[0]=1
    def exec_block(c,branches,qmap,cmap):
        for ins in c.data:
            op=ins.operation;name=op.name
            qs=[qmap[c.find_bit(a).index] for a in ins.qubits]
            bs=[cmap[c.find_bit(a).index] for a in ins.clbits]
            if name in ('barrier','delay'):continue
            new=[]
            for v,mem in branches:
                if name=='if_else':
                    bit,val=op.condition
                    assert isinstance(bit,Clbit) and len(op.blocks) in (1,2)
                    take=((mem>>cmap[c.find_bit(bit).index])&1)==int(val)
                    if take or len(op.blocks)==2:new+=exec_block(op.blocks[0 if take else 1],[(v,mem)],qs,bs)
                    else:new.append((v,mem))
                elif name in ('measure','reset'):
                    for bit in (0,1):
                        x=np.where(((idx>>qs[0])&1)==bit,v,0)
                        if np.vdot(x,x).real<1e-25:continue
                        mm=mem
                        if name=='measure':mm=(mem&~(1<<bs[0]))|(bit<<bs[0])
                        elif bit:x=x[idx^(1<<qs[0])]
                        new.append((x,mm))
                else:new.append((Statevector(v).evolve(op,qargs=qs).data,mem))
            branches=new
        return branches
    p=np.zeros(1<<q.num_clbits)
    for v,mem in exec_block(q,[(v,0)],list(range(n)),list(range(q.num_clbits))):p[mem]+=np.vdot(v,v).real
    assert abs(float(p.sum())-1)<1e-9
    return p

def native_counts(q,edges):
    counts={};used=set()
    def walk(c,qmap):
        for ins in c.data:
            op=ins.operation;name=op.name;qs=[qmap[c.find_bit(a).index] for a in ins.qubits]
            if name=='barrier':continue
            counts[name]=counts.get(name,0)+1
            if name=='if_else':
                assert len(op.blocks)==1 and isinstance(op.condition[0],Clbit)
                walk(op.blocks[0],qs);continue
            assert name in ('rz','sx','x','cz','measure','reset','delay'),name
            used.update(qs)
            if name=='cz':assert frozenset(qs) in edges
    walk(q,list(range(q.num_qubits)))
    return {'operations_worst_path':counts,'active_wires':len(used),'cz':counts.get('cz',0),'depth':q.depth()}

def roundtrip(q):
    b=io.BytesIO();qpy.dump(q,b);raw=b.getvalue();b.seek(0);r=qpy.load(b)[0];assert r==q
    return hashlib.sha256(raw).hexdigest()

def main():
    p=argparse.ArgumentParser();p.add_argument('--out',type=Path,required=True);args=p.parse_args()
    assert __version__=='2.6.2',__version__
    parent=P.parent/'six_stage'
    pins=json.loads((parent/'pins.json').read_text())
    raw=gzip.decompress(base64.b64decode((parent/'circuits-audit.json.gz.b64').read_bytes()))
    assert hashlib.sha256(raw).hexdigest()==pins['receipts']['circuits-audit.json']
    rows=json.loads(raw)['templates'];assert len(rows)==102
    compiled=[]; failures=[]; checks=0;maxerr=0.
    for row in rows:
        # Bind synthetic verification parameters only; never a device payload.
        params=BINDINGS[1] if row['id'].endswith(('corrected','sham')) else BINDINGS[0]
        try:
            q=logical(row,params)
            ref=C.distribution(row['ops'],row['n'],row['c'],params)
            error=float(np.max(abs(distribution(q)-ref)));assert error<1e-10
            checks+=len(ref)
            t,edges=target(q.num_qubits,'spectator' if row['id'].startswith('app02') else 'nested')
            trials=[]
            for seed in SEEDS:
                start=time.perf_counter_ns()
                n=transpile(q,target=t,initial_layout=list(range(q.num_qubits)),optimization_level=1,seed_transpiler=seed)
                ns=time.perf_counter_ns()-start
                err=float(np.max(abs(distribution(n)-ref)));assert err<1e-9,(row['id'],err)
                checks+=len(ref);maxerr=max(maxerr,error,err)
                trials.append({'seed':seed,'compile_ns':ns,'error':err,**native_counts(n,edges),'qpy_sha256':roundtrip(n)})
            best=min(trials,key=lambda x:(x['cz'],sum(x['operations_worst_path'].values()),x['seed']))
            compiled.append({'id':row['id'],'logical_width':q.num_qubits,'logical_error':error,'trials':trials,'selected_seed':best['seed']})
        except Exception as e:
            failures.append({'id':row['id'],'type':type(e).__name__,'error':str(e)[:1000]})
    receipt={'scope':'offline historical topology only; synthetic phase binds; no live scheduling, provider parsing, QPU or hardware authorization','qiskit':__version__,'compiled':compiled,'failures':failures,'probability_checks':checks,'maximum_error':maxerr}
    args.out.write_text(json.dumps(receipt,sort_keys=True,indent=2)+'\n')
    print(json.dumps({'templates':len(rows),'compiled':len(compiled),'failures':failures,'probability_checks':checks,'max_error':maxerr}))
    assert len(compiled)==102 and not failures
if __name__=='__main__':main()
