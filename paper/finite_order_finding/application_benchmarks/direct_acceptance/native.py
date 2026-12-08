#!/usr/bin/env python3
"""Historical offline compiler for the finite fixed-parity comparator; no provider."""
import argparse,hashlib,json,sys,time
from pathlib import Path
from itertools import product
import numpy as np
from qiskit import QuantumCircuit,transpile,__version__
from qiskit.quantum_info import Operator
P=Path(__file__).resolve().parent
sys.path.insert(0,str(P))
import direct as D
sys.path.insert(0,str(P.parent/'phase_followup'))
import compile_compact as K
N=K.N
BINDS=({'phase2':-1.,'phase4':.9},{'phase2':.37,'phase4':-2.19})
def main():
    p=argparse.ArgumentParser();p.add_argument('--out',type=Path,required=True);a=p.parse_args();assert __version__=='2.6.2'
    compiled=[];isolated=[];failures=[];checks=0;roundtrips=0;maxerr=0.
    def trials(q,test):
        nonlocal checks,roundtrips,maxerr
        t,edges=N.target(q.num_qubits,'nested');out=[]
        e,n=test(q);assert e<1e-10;checks+=n;maxerr=max(maxerr,e)
        for seed in N.SEEDS:
            t0=time.perf_counter_ns();u=transpile(q,target=t,initial_layout=list(range(q.num_qubits)),optimization_level=1,seed_transpiler=seed);ns=time.perf_counter_ns()-t0
            e,n=test(u);assert e<1e-9;checks+=n;maxerr=max(maxerr,e);roundtrips+=1
            out.append({'seed':seed,'compile_ns':ns,'error':e,**N.native_counts(u,edges),'qpy_sha256':N.roundtrip(u)})
        best=min(out,key=lambda x:(x['cz'],sum(x['operations_worst_path'].values()),x['seed']))
        return {'trials':out,'selected_seed':best['seed'],'cz':best['cz'],'depth':best['depth'],'active_wires':best['active_wires']}
    # Isolated full controlled permutation at each power (two unique powers
    # repeat); use full logical matrix, including control-off and fixed word.
    for encoded,i in product((False,True),range(4)):
        try:
            w=2 if encoded else 3;k=pow(2,1<<i,7);q=QuantumCircuit(w+1);ctrl=w
            g=[D.C.X(t,[(ctrl,1),(c,1)]) for c,t in D.shortest(D.quotient(k))] if encoded else D.C.mapped_multiplier(k,ctrl,[0,1,2]);g,_=K.A.fuse(g)
            for x in g:
                if x['op']=='cswap':q.cswap(x['ctrl'],*x['qs'])
                else:N.operation(q,x,{})
            M=np.zeros((1<<(w+1),1<<(w+1)),complex)
            for c,x in product((0,1),range(1<<w)):
                y=(D.quotient(k)[x] if encoded else D.perm(x,k)) if c else x;M[y+(c<<w),x+(c<<w)]=1
            def test(u):
                A=Operator.from_circuit(u).data;z=np.vdot(M,A)/len(M);return float(np.max(abs(A-z*M)))+abs(abs(z)-1),M.size
            isolated.append({'encoded':encoded,'power':i,'k':k,**trials(q,test)})
        except Exception as e:failures.append({'encoded':encoded,'power':i,'type':type(e).__name__,'error':str(e)[:1000]})
    for row,bind in product(D.registry(),range(2)):
        try:
            p=BINDS[bind];g,_=K.A.fuse(row['ops']);q=K.logical(row,g,p)
            old,n=D.build(row['width'],False,row['arm']);ref=D.C.distribution(old,n,4,p)
            def test(u):return float(np.max(abs(N.distribution(u)-ref))),16
            compiled.append({'id':row['id'],'width':row['width'],'encoded':row['encoded'],'arm':row['arm'],'bind':bind,'n':row['n'],**trials(q,test)})
        except Exception as e:failures.append({'id':row['id'],'bind':bind,'type':type(e).__name__,'error':str(e)[:1000]})
    gates=[]
    if not failures:
        assert len(compiled)==16 and len(isolated)==8 and roundtrips==48
        gate1=all(x['active_wires']==x['n'] for x in compiled)
        gate2=all(x['active_wires']==4 for x in compiled if x['encoded'] and x['width']==2)
        # New logical width comparator must not increase CZ versus its own
        # matched original three-work-wire version, arm by arm and bind.
        by={(x['width'],x['arm'],x['bind'],x['encoded']):x for x in compiled}
        gate3=all(x['cz']<=by[x['width'],x['arm'],x['bind'],False]['cz'] for x in compiled if x['encoded'])
        gates=[gate1,gate2,gate3]
    r={'schema':'app-parity-native-v1','qiskit':__version__,'scope':'historical offline local topology only; known invariant sector, no device or arbitrary physical leakage equivalence','compiled':compiled,'isolated':isolated,'failures':failures,'matrix_and_probability_checks':checks,'qpy_roundtrips':roundtrips,'maximum_error':maxerr,'gates':gates,'hardware_ready':False}
    a.out.write_text(json.dumps(r,sort_keys=True,separators=(',',':'),allow_nan=False)+'\n');print(json.dumps({k:v for k,v in r.items() if k not in ('compiled','isolated')},sort_keys=True));assert not failures
if __name__=='__main__':main()
