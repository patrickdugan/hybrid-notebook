#!/usr/bin/env python3
"""Factor the full finite N7 spectral readout. CPU and historical offline compilation only."""
import argparse, hashlib, json, math, sys, time
from collections import deque
from pathlib import Path
from itertools import product
import numpy as np
P=Path(__file__).resolve().parent
pins={'boundary/boundary.py':'864a3c3622148a60c129bb2793e417513165ad42f59e48039a5cfd1517fe70cc','boundary/spectral.py':'29eb30175f74b5a56631bccd0be10c1afc01c18213bfa24ff88360fd392ba6b9'}
for f,h in pins.items():assert hashlib.sha256((P.parent/f).read_bytes()).hexdigest()==h,f
sys.path.insert(0,str(P.parent/'boundary'))
import boundary as B
import spectral as S
ORBIT=tuple(B.ORBIT); LEAK=tuple(B.LEAK)
PERM=tuple(2*x%7 if x<7 else x for x in range(8))
EDGES=((0,1),(0,2)); ARMS=('dense','factor3','factor_edge')
IDENT=(1,2,4)

def parity(n):return n.bit_count()%2

def enc(rows,x):return sum(parity(r&x)<<i for i,r in enumerate(rows))

def apply_cx(rows,c,t):
    r=list(rows);r[t]^=r[c];return tuple(r)

def bfs(edges):
    ops=sorted((c,t) for a,b in edges for c,t in ((a,b),(b,a)))
    q=deque([IDENT]);paths={IDENT:()}
    while q:
        r=q.popleft()
        for c,t in ops:
            s=apply_cx(r,c,t)
            if s not in paths:paths[s]=paths[r]+((c,t),);q.append(s)
    assert len(paths)==168
    return paths

def valid(r):return 7 in r and all(x==7 or x in (3,5,6) for x in r)

def extract(x,qs):return sum(((x>>j)&1)<<i for i,j in enumerate(qs))

def embed_two(M,qs,p):
    R=np.zeros((8,8),complex)
    for a,b in product(range(8),repeat=2):
        if ((a>>p)&1)==((b>>p)&1):R[a,b]=M[extract(a,qs),extract(b,qs)]
    return R

def build(r,ops,V):
    a=IDENT
    for c,t in ops:a=apply_cx(a,c,t)
    assert a==r and valid(r)
    p=r.index(7);qs=tuple(i for i in range(3) if i!=p)
    m=[enc(r,x) for x in range(8)];assert len(set(m))==8
    inv={x:i for i,x in enumerate(m)};qperm=[]
    for b in range(4):
        x=sum(((b>>j)&1)<<i for j,i in enumerate(qs))
        y0=m[PERM[inv[x]]];y1=m[PERM[inv[x|(1<<p)]]]
        assert not (y0>>p)&1 and (y1>>p)&1
        assert extract(y0,qs)==extract(y1,qs)
        qperm.append(extract(y0,qs))
    cyc=[1]
    for _ in range(2):cyc.append(qperm[cyc[-1]])
    assert qperm[0]==0 and qperm[cyc[-1]]==1 and set(cyc)=={1,2,3}
    F=np.eye(4,dtype=complex);F[np.ix_(cyc,cyc)]=np.exp(-2j*np.pi*np.outer(np.arange(3),np.arange(3))/3)/np.sqrt(3)
    T=np.eye(8)[:,m];R=embed_two(F,qs,p)@T
    # Compare full measurement basis projectors, not just a prepared orbit state.
    O=R@V;labels=np.argmax(abs(O),axis=1);assert sorted(labels)==list(range(8))
    z=O[np.arange(8),labels];err=float(np.max(abs(O-np.diag(z)@np.eye(8)[labels])))
    assert err<1e-12 and np.max(abs(abs(z)-1))<1e-12
    assert np.max(abs(R@R.conj().T-np.eye(8)))<1e-12
    assert all((int(labels[b]) in ORBIT)==(extract(b,qs)!=0 and ((b>>p)&1)==1) for b in range(8))
    return dict(rows=r,cx=ops,parity_wire=p,quotient_wires=qs,quotient_cycle=cyc,labels=labels,F=F,R=R,error=err)

def plans():
    A,_=B.effects();V,W,_,_=S.plan(A,'full')
    free=bfs(((0,1),(0,2),(1,2)));edge=bfs(EDGES)
    candidates=[r for r in free if valid(r)];assert len(candidates)==18
    f=min(candidates,key=lambda r:(len(free[r]),free[r],r))
    adj=[r for r in candidates if tuple(i for i in range(3) if i!=r.index(7)) in EDGES]
    e=min(adj,key=lambda r:(len(edge[r]),edge[r],r))
    assert len(free[f])==3
    d={'R':V.conj().T,'labels':np.arange(8),'cx':(), 'rows':IDENT,'parity_wire':None,'quotient_wires':None,'quotient_cycle':None,'error':0.}
    return A,V,W,{'dense':d,'factor3':build(f,free[f],V),'factor_edge':build(e,edge[e],V)},free,edge

def serial(p):
    return {k:v.tolist() if isinstance(v,np.ndarray) else v for k,v in p.items() if k not in ('F','R')}

def cpu_audit():
    A,V,W,ps,free,edge=plans();rng=np.random.default_rng(26120843)
    err=0.;entries=0;checks=0;score_checks=0;max_score=0.;max_prob=0.;all_enc=[]
    # Complete finite GL(3,2) search; verify all 18 eligible encodings, and
    # the exact effect reconstruction including the leakage sector.
    for r in sorted(free):
        if not valid(r):continue
        p=build(r,free[r],V);R=p['R'];labels=p['labels'];z=R@V
        err=max(err,p['error']);entries+=z.size
        for j in range(4):
            E=R.conj().T@np.diag(W[j,labels])@R
            er=float(np.max(abs(E-A[j])));assert er<1e-12;err=max(err,er);entries+=64
        all_enc.append({'rows':r,'free_cx':len(free[r]),'edge_cx':len(edge[r]),'quotient_wires':p['quotient_wires'],'labels':labels.tolist()})
    for trial in range(256):
        X=rng.normal(size=(4,8,3))+1j*rng.normal(size=(4,8,3));rho=X@X.conj().transpose(0,2,1);rho/=np.trace(rho,axis1=-2,axis2=-1).sum().real
        ref=S.probs(rho,V);want=B.ideal_accept(rho,A);leak=S.leak(ref)
        for name in ARMS[1:]:
            p=ps[name];R=p['R'];labels=p['labels'];q=np.diagonal(R@rho@R.conj().T,axis1=-2,axis2=-1).real
            ep=float(np.max(abs(q-ref[:,labels])));assert ep<1e-12;max_prob=max(max_prob,ep);checks+=32
            s=float(np.sum(q*W[:,labels]));ell=float(q[:,np.isin(labels,LEAK)].sum());e=max(abs(s-want),abs(ell-leak));assert e<1e-12;max_score=max(max_score,float(e));score_checks+=2
    return {'schema':'app-spectral-factor-v1','scope':'finite public toy full-space readout equivalence, no hardware','plans':{n:serial(p) for n,p in ps.items()},'all_encoders':all_enc,'gl3_sizes':[len(free),len(edge)],'matrix_entry_checks':entries,'ensemble_probability_checks':checks,'score_leakage_checks':score_checks,'maximum_matrix_error':err,'maximum_probability_error':max_prob,'maximum_score_error':max_score,'hardware_ready':False}

def native_audit():
    from qiskit import QuantumCircuit,transpile,__version__
    from qiskit.quantum_info import Operator
    sys.path.insert(0,str(P.parent/'phase_followup'))
    import compile_compact as K
    N=K.N
    assert __version__=='2.6.2'
    A,V,W,ps,_,_=plans();base=B.initial();compiled=[];standalone=[];failures=[];checks=0;roundtrips=0;maxerr=0.
    def append(q,name):
        p=ps[name]
        if name=='dense':q.unitary(p['R'],[0,1,2],label='dense_spectral')
        else:
            for c,t in p['cx']:q.cx(c,t)
            q.unitary(p['F'],list(p['quotient_wires']),label='quotient_F3')
    def trials(q,fn,edges):
        nonlocal checks,roundtrips,maxerr
        t,_=N.target(q.num_qubits,'nested');out=[]
        for seed in N.SEEDS:
            start=time.perf_counter_ns();u=transpile(q,target=t,initial_layout=list(range(q.num_qubits)),optimization_level=1,seed_transpiler=seed);ns=time.perf_counter_ns()-start
            e,n=fn(u);assert e<1e-9;checks+=n;maxerr=max(maxerr,e);roundtrips+=1
            out.append({'seed':seed,'compile_ns':ns,'error':e,**N.native_counts(u,edges),'qpy_sha256':N.roundtrip(u)})
        best=min(out,key=lambda x:(x['cz'],sum(x['operations_worst_path'].values()),x['seed']))
        return {'trials':out,'selected_seed':best['seed'],'cz':best['cz'],'depth':best['depth'],'active_wires':best['active_wires']}
    for name in ARMS:
        try:
            q=QuantumCircuit(3);append(q,name);R=ps[name]['R']
            def matrix(u):
                M=Operator.from_circuit(u).data;z=np.vdot(R,M)/8
                return float(np.max(abs(M-z*R)))+abs(abs(z)-1),64
            assert matrix(q)[0]<1e-12;checks+=64
            _,edges=N.target(3,'nested');standalone.append({'mode':name,**trials(q,matrix,edges)})
        except Exception as ex:failures.append({'id':'readout_only','mode':name,'error':str(ex)[:1000]})
    # Matched original six diagnostic arms plus two synthetic leakage controls.
    for arm,bind,name in product(B.ARMS+('complement_control','coherent_mix_control'),range(2),ARMS):
        try:
            par=B.BINDINGS[bind];actual=arm if arm in B.ARMS else 'uncorrected'
            g=B.template(actual,('Z',None))[:-3];rho=base.copy()
            if actual in ('full','compact','sham'):
                th=np.array([par['phase2'],par['phase4']])*(1 if actual=='sham' else -1);rho=B.apply_diag(rho,B.diagop(th,actual))
            extra=[B.C.X(i) for i in range(3)] if arm=='complement_control' else [B.C.H(0)] if arm=='coherent_mix_control' else []
            for x in extra:
                U=np.array([B.C.evolve(np.eye(8,dtype=complex)[:,j],x,3,{}) for j in range(8)]).T;rho=U@rho@U.conj().T
            g+=extra;fused,_=K.A.fuse(g);row={'id':'factor_'+arm+'_'+name,'n':5,'c':5};q=K.logical(row,fused,par);append(q,name);q.measure([0,1,2],[2,3,4])
            ref=S.probs(rho,V)[:,ps[name]['labels']].T.reshape(32)
            def prob(u):return float(np.max(abs(N.distribution(u)-ref))),32
            e,n=prob(q);assert e<1e-10;checks+=n;maxerr=max(maxerr,e);_,edges=N.target(5,'nested')
            compiled.append({'arm':arm,'bind':bind,'mode':name,'logical_error':e,**trials(q,prob,edges)})
        except Exception as ex:failures.append({'id':arm,'bind':bind,'mode':name,'error':str(ex)[:1000]})
    summary={};gates=[]
    if not failures:
        assert len(compiled)==48 and len(standalone)==3 and roundtrips==102
        summary={n:{'main_cz':sum(x['cz'] for x in compiled if x['mode']==n and x['arm'] in B.ARMS),'main_depth':sum(x['depth'] for x in compiled if x['mode']==n and x['arm'] in B.ARMS),'readout_cz':next(x['cz'] for x in standalone if x['mode']==n)} for n in ARMS}
        d=summary['dense'];e=summary['factor_edge'];gates=[e['main_cz']<=.85*d['main_cz'],e['readout_cz']<=.5*d['readout_cz'],all(x['active_wires']==5 for x in compiled)]
    return {'schema':'app-spectral-factor-native-v1','scope':'historical local topology, synthetic phase and leakage controls, no live provider or schedule','qiskit':__version__,'compiled':compiled,'standalone':standalone,'failures':failures,'checks':checks,'qpy_roundtrips':roundtrips,'maximum_error':maxerr,'summary':summary,'gates':gates,'hardware_ready':False}

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--out',type=Path,required=True);p.add_argument('--native',action='store_true');a=p.parse_args();z=native_audit() if a.native else cpu_audit();a.out.write_text(json.dumps(z,sort_keys=True,separators=(',',':'),allow_nan=False)+'\n');print(json.dumps({k:v for k,v in z.items() if k not in ('compiled','standalone','all_encoders')},sort_keys=True));assert not z.get('failures')
