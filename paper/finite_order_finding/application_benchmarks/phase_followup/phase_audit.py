#!/usr/bin/env python3
"""Public N=7 toy: exact controlled-swap fusion and orbit-scoped phase correction.
No live target, provider SDK, credentials or device submissions.
"""
import argparse, base64, gzip, hashlib, json, math, sys
from pathlib import Path
from itertools import product
import numpy as np
P=Path(__file__).resolve().parent
sys.path.insert(0,str(P.parent/'six_stage'))
import circuits as C
import suite as S
PIN='69e7a4ed62a430a2dfff56fcac1a5f548a0c473b42830fb8d98bc24e21737cee'
PARAMS=[{'phase2':-1.,'phase4':.9},{'phase2':.37,'phase4':-2.19},{'phase2':0.,'phase4':0.}]
ORBIT=(1,2,4); LEAK=(0,3,5,6,7)

def rows():
    raw=gzip.decompress(base64.b64decode((P.parent/'six_stage'/'circuits-audit.json.gz.b64').read_bytes()))
    assert hashlib.sha256(raw).hexdigest()==PIN
    return json.loads(raw)['templates']

def phase_local(g):
    out=[];n=0
    for a in g:
        if a['op']=='p' and isinstance(a.get('angle'),dict):
            q=a['q'];assert q in (1,2) and sorted(map(tuple,a['controls']))==[(j,0) for j in range(3) if j!=q]
            a={**a,'controls':[]};n+=1
        out.append(a)
    return out,n

def fuse(g):
    """Recognize exactly three positive two-control X gates making a Fredkin."""
    out=[];n=0;i=0
    while i<len(g):
        if i+2<len(g):
            a,b,c=g[i:i+3]
            if all(t['op']=='x' and len(t.get('controls',[]))==2 and all(v==1 for _,v in t['controls']) for t in (a,b,c)) and a==c:
                j,k=a['q'],b['q'];aa={q for q,_ in a['controls']};bb={q for q,_ in b['controls']};shared=aa&bb
                if len(shared)==1 and k in aa and j in bb and j!=k and j not in aa and k not in bb:
                    out.append({'op':'cswap','ctrl':next(iter(shared)),'qs':[j,k]});n+=1;i+=3;continue
        out.append(g[i]);i+=1
    return out,n

def expanded(g):
    out=[]
    for a in g:
        if a['op']=='cswap':
            c=a['ctrl'];i,j=a['qs'];out+= [C.X(i,[(c,1),(j,1)]),C.X(j,[(c,1),(i,1)]),C.X(i,[(c,1),(j,1)])]
        else:out.append(a)
    return out

def opmatrix(g,p):
    return np.array([apply(g,np.eye(8,dtype=complex)[:,i],p) for i in range(8)]).T

def apply(g,v,p):
    for a in g:v=C.evolve(v,a,3,p)
    return v

def block_with_boundary(rho,unitary):
    # Same two-block instrument as APP04, with general initial work density.
    # Public finite multiplier, out-of-range convention identical to parent.
    U=np.eye(8,dtype=complex)[:,[(2*i)%7 if i<7 else i for i in range(8)]]
    powers=[np.linalg.matrix_power(U,i) for i in range(16)]
    p=np.zeros(16)
    for j in range(4):
        K=sum(np.exp(-2j*np.pi*h*j/4)*powers[4*h] for h in range(4))/4
        t=unitary@K@rho@K.conj().T@unitary.conj().T
        for k in range(4):
            L=sum(np.exp(-2j*np.pi*l*(j+4*k)/16)*powers[l] for l in range(4))/4
            p[j+4*k]=np.trace(L@t@L.conj().T).real
    assert p.min()>-1e-12 and abs(p.sum()-1)<1e-12
    return p

def trace_distance(a,b):return float(np.abs(np.linalg.eigvalsh(a-b)).sum()/2)

def audit():
    src=rows();records=[];checks=0;maxerr=0.;fusion=0;removed_controls=0
    # Complete basis check of one Fredkin rewrite, including control off and leakage words.
    for c,a,b in product((0,1),repeat=3):
        z=c+2*a+4*b;want=c+2*(b if c else a)+4*(a if c else b)
        v=apply(expanded([{'op':'cswap','ctrl':0,'qs':[1,2]}]),np.eye(8)[:,z],{})
        assert np.array_equal(v,np.eye(8)[:,want]);checks+=8
    for row in src:
        if not (row['id'].startswith('app04') or (row['id'].startswith('app03') and row['id'].endswith(('_corrected','_sham')))):continue
        g=row['ops'];f,k=fuse(g);l,n=phase_local(f);fusion+=k;removed_controls+=2*n
        for p in PARAMS:
            ref=C.distribution(g,row['n'],row['c'],p)
            fused=C.distribution(expanded(f),row['n'],row['c'],p)
            loc=C.distribution(expanded(l),row['n'],row['c'],p)
            err=max(float(np.max(abs(ref-fused))),float(np.max(abs(ref-loc))))
            assert err<1e-12,(row['id'],err);checks+=2*len(ref);maxerr=max(maxerr,err)
        records.append({'id':row['id'],'n':row['n'],'c':row['c'],'fused_swaps':k,'local_phases':n,'full_ops':f,'local_ops':l})
    rng=np.random.default_rng(220781);tests=[];ineq=0;unitary_checks=0;leak_counter=[]
    for p in PARAMS:
        full=opmatrix(C.diagonal(-1),p);local=opmatrix(phase_local(C.diagonal(-1))[0],p)
        assert np.max(abs(full[:,ORBIT]-local[:,ORBIT]))<1e-12;unitary_checks+=24
        for U in (full,local):assert np.max(abs(U.conj().T@U-np.eye(8)))<1e-12;unitary_checks+=64
        for ell in (0.,.001,.01,.05,.1,.25,.5,.75,1.):
            mx=0.;blk=0.;mix=0.
            for t in range(32):
                def rand(n):
                    a=rng.normal(size=n)+1j*rng.normal(size=n);return a/np.linalg.norm(a)
                v=np.zeros(8,complex);v[list(ORBIT)]=rand(3)*math.sqrt(1-ell);v[list(LEAK)]=rand(5)*math.sqrt(ell)
                rho=np.outer(v,v.conj());a=full@rho@full.conj().T;b=local@rho@local.conj().T
                distance=trace_distance(a,b);bound=2*math.sqrt(ell*(1-ell)) if ell<=.5 else 1.
                assert distance<=bound+1e-12;ineq+=1;mx=max(mx,distance)
                # Incoherent block mixture with leakage mass ell has the stronger ell bound.
                rb=rho.copy();rb[np.ix_(ORBIT,LEAK)]=0;rb[np.ix_(LEAK,ORBIT)]=0
                db=trace_distance(full@rb@full.conj().T,local@rb@local.conj().T)
                assert db<=ell+1e-12;ineq+=1;mix=max(mix,db)
                q=block_with_boundary(rho,full);r=block_with_boundary(rho,local)
                tv=float(abs(q-r).sum()/2);assert tv<=bound+1e-12;ineq+=1;blk=max(blk,tv)
            tests.append({'params':p,'initial_leakage':ell,'max_trace_distance':mx,'max_incoherent_trace_distance':mix,'max_block_tv':blk,'coherent_bound':bound,'incoherent_bound':ell})
        for a,b in ((3,5),(3,6),(5,6)):
            v=np.eye(8,dtype=complex)[:,a]+np.eye(8,dtype=complex)[:,b];v/=math.sqrt(2);rho=np.outer(v,v.conj())
            q=block_with_boundary(rho,full);r=block_with_boundary(rho,local)
            leak_counter.append({'params':p,'pair':[a,b],'tv':float(abs(q-r).sum()/2),'full_accepted':float(q[[5,6,10,11]].sum()),'local_accepted':float(r[[5,6,10,11]].sum())})
    return {'schema':'app-phase-audit-v1','scope':'finite public toy logical equivalence on orbit, complete Fredkin truth table, synthetic leakage counterexamples; no native or hardware claim','rows':records,'phase_bindings':PARAMS,'logical_probability_and_basis_checks':checks,'max_abs_error':maxerr,'fused_swaps':fusion,'removed_phase_controls':removed_controls,'unitary_entry_checks':unitary_checks,'leakage_bound_checks':ineq,'leakage':tests,'leakage_counterexamples':leak_counter,'hardware_ready':False}

def main():
    p=argparse.ArgumentParser();p.add_argument('--out',type=Path,required=True);a=p.parse_args();a.out.write_text(json.dumps(audit(),sort_keys=True,separators=(',',':'))+'\n')
if __name__=='__main__':main()
