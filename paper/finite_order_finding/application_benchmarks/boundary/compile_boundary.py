#!/usr/bin/env python3
"""Offline historical native audit of the prefix-resolved boundary witnesses."""
import argparse,hashlib,json,sys,time
from pathlib import Path
import numpy as np
from qiskit import transpile,__version__
P=Path(__file__).resolve().parent
sys.path.insert(0,str(P))
import boundary as B
import spectral as S
sys.path.insert(0,str(P.parent/'phase_followup'))
import compile_compact as K
N=K.N
def main():
    p=argparse.ArgumentParser();p.add_argument('--out',type=Path,required=True);a=p.parse_args()
    assert __version__=='2.6.2'
    A,_=B.effects();r=B.initial()
    plans={m:S.plan(A,m) for m in S.MODES}
    rows=B.registry()
    for arm in B.ARMS:
        for mode in S.MODES:
            # All work measurements replaced by a complete block-preserving
            # eigenbasis readout. Synthetic bindings only.
            g=B.template(arm,('Z',None))
            assert [(x['q'],x['c']) for x in g[-3:]]==[(0,2),(1,3),(2,4)]
            rows.append({'id':'spectral_'+mode+'_'+arm,'n':5,'c':5,'arm':arm,'mode':mode,'ops':g[:-3]})
    assert len(rows)==54
    compiled=[];failures=[];checks=0;roundtrips=0;maxerr=0.
    for row in rows:
        for bind,params in enumerate(B.BINDINGS[:2]):
            try:
                fused,count=K.A.fuse(row['ops'])
                q=K.logical(row,fused,params)
                if 'mode' in row:
                    V,W,_,_=plans[row['mode']]
                    q.unitary(V.conj().T,[0,1,2],label='finite_spectral_readout')
                    q.measure([0,1,2],[2,3,4])
                    rho=r
                    if row['arm'] in ('full','compact','sham'):
                        theta=np.array([params['phase2'],params['phase4']])*(1 if row['arm']=='sham' else -1)
                        rho=B.apply_diag(rho,B.diagop(theta,row['arm']))
                    ref=S.probs(rho,V).T.reshape(32)
                else:ref=B.C.distribution(row['ops'],5,5,params)
                e=float(np.max(abs(N.distribution(q)-ref)));assert e<1e-10
                checks+=32;maxerr=max(maxerr,e)
                t,edges=N.target(5,'nested');trials=[]
                for seed in N.SEEDS:
                    start=time.perf_counter_ns()
                    native=transpile(q,target=t,initial_layout=list(range(5)),optimization_level=1,seed_transpiler=seed)
                    ns=time.perf_counter_ns()-start
                    error=float(np.max(abs(N.distribution(native)-ref)));assert error<1e-9,(row['id'],error)
                    checks+=32;maxerr=max(maxerr,error)
                    trials.append({'seed':seed,'compile_ns':ns,'error':error,**N.native_counts(native,edges),'qpy_sha256':N.roundtrip(native)})
                    roundtrips+=1
                best=min(trials,key=lambda x:(x['cz'],sum(x['operations_worst_path'].values()),x['seed']))
                compiled.append({'id':row['id'],'bind':bind,'fused_swaps':count,'logical_error':e,'trials':trials,'selected_seed':best['seed']})
            except Exception as ex:
                failures.append({'id':row['id'],'bind':bind,'type':type(ex).__name__,'error':str(ex)[:1000]})
    assert len(compiled)+len(failures)==108
    summary={}
    if not failures:
        cells={(row['id'],row['bind']):next(t for t in row['trials'] if t['seed']==row['selected_seed']) for row in compiled}
        for arm in B.ARMS:
            pair=[x for (i,b),x in cells.items() if i.startswith('boundary_'+arm+'_')]
            summary[arm]={'seven_setting_cz_sum':sum(x['cz'] for x in pair),'seven_setting_cz_min':min(x['cz'] for x in pair),'seven_setting_cz_max':max(x['cz'] for x in pair)}
            for mode in S.MODES:
                summary[arm][mode]=[{'bind':b,'cz':cells['spectral_'+mode+'_'+arm,b]['cz'],'depth':cells['spectral_'+mode+'_'+arm,b]['depth'],'active_wires':cells['spectral_'+mode+'_'+arm,b]['active_wires']} for b in range(2)]
    receipt={'scope':'historical local topology only; synthetic binds, no live provider, scheduling or hardware authorization','qiskit':__version__,'compiled':compiled,'failures':failures,'probability_checks':checks,'qpy_roundtrips':roundtrips,'maximum_error':maxerr,'summary':summary,'hardware_ready':False}
    a.out.write_text(json.dumps(receipt,sort_keys=True,indent=2)+'\n')
    print(json.dumps({'compiled':len(compiled),'failures':failures,'checks':checks,'roundtrips':roundtrips,'max_error':maxerr,'summary':summary}))
    assert not failures and len(compiled)==108 and roundtrips==216
if __name__=='__main__':main()
