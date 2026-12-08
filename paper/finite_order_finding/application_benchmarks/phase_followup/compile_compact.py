#!/usr/bin/env python3
"""Matched offline native gate counts, without provider credentials or calls."""
import argparse, json, sys, time, hashlib
from pathlib import Path
from itertools import product
import numpy as np
from qiskit import QuantumCircuit, transpile, __version__
from qiskit.quantum_info import Operator
P=Path(__file__).resolve().parent
sys.path.insert(0,str(P.parent/'followup'))
import native_compile as N
sys.path.insert(0,str(P))
import phase_audit as A

def logical(row,g,params):
    q=QuantumCircuit(row['n'],row['c'],name=row['id'])
    for a in g:
        if a['op']=='cswap':q.cswap(a['ctrl'],*a['qs'])
        else:N.operation(q,a,params)
    return q

def main():
    p=argparse.ArgumentParser();p.add_argument('--out',required=True,type=Path);args=p.parse_args()
    assert __version__=='2.6.2'
    # Check the SDK Fredkin matrix against the complete original triple.
    a={'op':'cswap','ctrl':0,'qs':[1,2]};q=QuantumCircuit(3);q.cswap(0,1,2)
    v=QuantumCircuit(3)
    for op in A.expanded([a]):N.operation(v,op,{})
    err=float(np.max(abs(Operator(q).data-Operator(v).data)));assert err<1e-12
    compiled=[];failures=[];checks=64;maxerr=err;roundtrips=0
    for row in A.rows():
        if not (row['id'].startswith('app04') or (row['id'].startswith('app03') and row['id'].endswith(('_corrected','_sham')))):continue
        f,k=A.fuse(row['ops']);l,n=A.phase_local(f)
        for bind,params in enumerate(A.PARAMS[:2]):
            ref=N.C.distribution(row['ops'],row['n'],row['c'],params)
            for mode,g in [('full',row['ops']),('fused',f),('local',l)]:
                try:
                    q=logical(row,g,params)
                    e=float(np.max(abs(N.distribution(q)-ref)));assert e<1e-10
                    checks+=len(ref);maxerr=max(maxerr,e)
                    t,edges=N.target(q.num_qubits,'nested')
                    trials=[]
                    for seed in N.SEEDS:
                        start=time.perf_counter_ns()
                        native=transpile(q,target=t,initial_layout=list(range(q.num_qubits)),optimization_level=1,seed_transpiler=seed)
                        ns=time.perf_counter_ns()-start
                        error=float(np.max(abs(N.distribution(native)-ref)));assert error<1e-9
                        checks+=len(ref);maxerr=max(maxerr,error)
                        trials.append({'seed':seed,'compile_ns':ns,'error':error,**N.native_counts(native,edges),'qpy_sha256':N.roundtrip(native)})
                        roundtrips+=1
                    best=min(trials,key=lambda x:(x['cz'],sum(x['operations_worst_path'].values()),x['seed']))
                    compiled.append({'id':row['id'],'bind':bind,'mode':mode,'fused_swaps':k if mode!='full' else 0,'local_phases':n if mode=='local' else 0,'logical_error':e,'trials':trials,'selected_seed':best['seed']})
                except Exception as ex:failures.append({'id':row['id'],'bind':bind,'mode':mode,'type':type(ex).__name__,'error':str(ex)[:1000]})
    g={}
    for row in compiled:
        key=row['id'],row['bind'];g.setdefault(key,{})[row['mode']]=next(t for t in row['trials'] if t['seed']==row['selected_seed'])
    assert len(compiled)+len(failures)==180
    summary={}
    if not failures:
        assert len(g)==60 and all(set(t)=={'full','fused','local'} for t in g.values())
        app3=[v for (i,b),v in g.items() if i.startswith('app03')]
        app4=[v for (i,b),v in g.items() if i in ('app04_coherent','app04_uncorrected')]
        sc=lambda v,m:sum(x[m]['cz'] for x in v)
        summary={'app03_cz':{m:sc(app3,m) for m in ('full','fused','local')},'app04_base_cz':{m:sc(app4,m) for m in ('full','fused','local')},
          'gates':[all(x['local']['cz']<=x['fused']['cz'] for x in app3),sc(app3,'local')<=.8*sc(app3,'full'),sc(app4,'fused')<=.9*sc(app4,'full')]}
    receipt={'scope':'offline historical topology only; no provider calls, live timing, physical correction or hardware claim','qiskit':__version__,'compiled':compiled,'failures':failures,'probability_and_basis_checks':checks,'maximum_error':maxerr,'qpy_roundtrips':roundtrips,'summary':summary}
    args.out.write_text(json.dumps(receipt,sort_keys=True,indent=2)+'\n')
    print(json.dumps({'compiled':len(compiled),'failures':failures,'checks':checks,'qpy_roundtrips':roundtrips,'max_error':maxerr,'summary':summary}))
    assert not failures and len(compiled)==180 and roundtrips==360
if __name__=='__main__':main()
