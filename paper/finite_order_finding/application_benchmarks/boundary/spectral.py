#!/usr/bin/env python3
"""Single-setting spectral score for the public N7 Q16 ideal continuation."""
import argparse, hashlib, json, math
from pathlib import Path
from itertools import product
import numpy as np
from scipy.stats import beta
import boundary as B
P=Path(__file__).resolve().parent
assert hashlib.sha256((P/'boundary.py').read_bytes()).hexdigest()=='864a3c3622148a60c129bb2793e417513165ad42f59e48039a5cfd1517fe70cc'
MODES=('projected','full')

def cycle_basis(mode):
    # Enumerate the complete PUBLIC finite work permutation, without any order
    # argument or factoring target. The resulting basis is an offline witness.
    perm=[2*x%7 if x<7 else x for x in range(8)];seen=set();cycles=[]
    for i in range(8):
        if i in seen:continue
        q=[];j=i
        while j not in seen:q.append(j);seen.add(j);j=perm[j]
        assert j==i;cycles.append(q)
    V=np.eye(8,dtype=complex)
    for q in cycles:
        if mode=='projected' and not set(q)<=set(B.ORBIT):continue
        m=len(q);V[np.ix_(q,q)]=np.exp(2j*np.pi*np.outer(np.arange(m),np.arange(m))/m)/np.sqrt(m)
    assert np.max(abs(V.conj().T@V-np.eye(8)))<1e-12
    return V,cycles

def plan(A,mode):
    V,cycles=cycle_basis(mode);E=A.copy()
    if mode=='projected':E[:,list(B.LEAK),:]=0;E[:,:,list(B.LEAK)]=0
    T=V.conj().T@E@V;W=np.diagonal(T,axis1=-2,axis2=-1).real.copy()
    err=float(np.max(abs(T-W[:,:,None]*np.eye(8))))
    assert err<1e-12 and W.min()>-1e-12 and W.max()<1+1e-12
    W=np.clip(W,0,1);assert np.max(abs(E-V@(W[:,:,None]*np.eye(8))@V.conj().T))<1e-12
    # The eigenbasis does not mix the one-excitation and leakage subspaces.
    assert np.max(abs(V[np.ix_(B.ORBIT,B.LEAK)]))<1e-12
    return V,W,cycles,err

def probs(r,V):return B.prob(r,np.array([V.conj().T]))[...,0,:,:]
def score(p,W):return np.sum(p*W,axis=(-1,-2))
def leak(p):return p[...,list(B.LEAK)].sum(axis=(-1,-2))

def simulate(r,plans):
    out=[];T=B.TRIALS;train=np.full(7,B.TRAIN_N);_,maps,_=B.score_tables(B.effects()[0]);base=B.prob(r,maps)
    for si,name in enumerate(B.SCENARIOS):
        rng=np.random.default_rng(26120831+si);pt=B.prob(B.exposed(r,name,True),maps);test=B.exposed(r,name,False)
        ref=B.draw(rng,np.broadcast_to(base,(T,7,4,8)),train)/train[None,:,None,None]
        exp=B.draw(rng,np.broadcast_to(pt,(T,7,4,8)),train)/train[None,:,None,None]
        phi,closure,vis=B.phasefit(ref,exp)
        states={'reference':np.broadcast_to(r,(T,4,8,8)),'idle':np.broadcast_to(r,(T,4,8,8)),'uncorrected':np.broadcast_to(test,(T,4,8,8)),'full':B.apply_diag(test,B.diagop(-phi,'full')),'compact':B.apply_diag(test,B.diagop(-phi,'compact')),'sham':B.apply_diag(test,B.diagop(phi,'full'))}
        for mode in MODES:
            V,W,_,_=plans[mode];ps={a:probs(x,V) for a,x in states.items()};R=float(np.ptp(W));oracle={a:score(v,W) for a,v in ps.items()}
            for n in B.SHOTS:
                e=R*math.sqrt(math.log(2*B.FAMILY/B.ALPHA)/n);obs={};Ls={}
                for a in B.ARMS:
                    p=ps[a];c=rng.multinomial(n,p.reshape(T,32)).reshape(T,4,8);obs[a]=score(c/n,W);k=c[:,:,list(B.LEAK)].sum(axis=(1,2));Ls[a]=np.where(k==n,1.,beta.ppf(1-B.ALPHA/(2*B.FAMILY),k+1,n-k))
                # Full spectral effects include the leakage sector, so no
                # unmeasured leakage term enters the acceptance contrast.
                gap=lambda a:Ls[a] if mode=='projected' else 0.
                lo=np.minimum(obs['full']-obs['uncorrected']-e-gap('uncorrected'),obs['full']-obs['sham']-e-gap('sham'))
                d=obs['compact']-obs['full'];lower=d-e-gap('full');upper=d+e+gap('compact')
                quality=(np.maximum(Ls['full'],Ls['compact'])<=.05)&(abs(closure)<=.15)&(vis>=.2)
                efficacy=lo>0;equiv=(lower>=-.05)&(upper<=.05);g=quality&efficacy&equiv
                out.append({'scenario':name,'mode':mode,'shots_per_arm':n,'holdout_total_shots':6*n,'train_total_shots':2*7*B.TRAIN_N,'contrast_halfwidth':e,'quality_pass':int(quality.sum()),'full_efficacy_pass':int(efficacy.sum()),'compact_equivalence_pass':int(equiv.sum()),'joint_pass':int(g.sum()),'trials':T,'mean_score':{a:float(np.mean(x)) for a,x in oracle.items()},'mean_leakage':{a:float(np.mean(leak(x))) for a,x in ps.items()}})
    return out

def audit():
    A,_=B.effects();r=B.initial();plans={m:plan(A,m) for m in MODES};tabs,maps,_=B.score_tables(A);checks=0;maxerr=0.
    rng=np.random.default_rng(26120832)
    for k in range(256):
        x=rng.normal(size=(4,8,3))+1j*rng.normal(size=(4,8,3));rho=x@x.conj().transpose(0,2,1);rho/=np.trace(rho,axis1=-2,axis2=-1).sum().real
        p=B.prob(rho,maps);want={'projected':B.scores(p,tabs),'full':B.ideal_accept(rho,A)};ell=B.leakage(p)
        for m,(V,W,_,_) in plans.items():
            q=probs(rho,V);err=max(abs(score(q,W)-want[m]),abs(leak(q)-ell));maxerr=max(maxerr,float(err));assert err<1e-12;checks+=2
    result=simulate(r,plans)
    gates=[]
    for m in MODES:
        V,W,cycles,err=plans[m];assert abs(score(probs(r,V),W)-B.ideal_accept(r,A))<1e-12
    at=lambda name:next(x for x in result if x['scenario']==name and x['mode']=='full' and x['shots_per_arm']==8192)['joint_pass']/B.TRIALS
    gates=[float(np.ptp(plans['full'][1]))<=1+1e-12,at('stable')>=.90,all(at(s)<=.05 for s in ('leakage','drift','attenuation','prefix_phase'))]
    return {'schema':'app-boundary-spectral-v1','scope':'single-setting ideal acceptance score for public finite toy only; no live provider or physical noise inference','plans':{m:{'cycles':v[2],'diagonal_error':v[3],'matrix_real':v[0].real.tolist(),'matrix_imag':v[0].imag.tolist(),'weights':v[1].tolist(),'score_range':float(np.ptp(v[1])),'hoeffding_cost_ratio_vs_binary':float(np.ptp(v[1])**2)} for m,v in plans.items()},'random_ensemble_checks':checks,'max_random_error':maxerr,'simulation':result,'gates':gates,'hardware_ready':False}
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--out',type=Path,required=True);a=p.parse_args();a.out.write_text(json.dumps(audit(),sort_keys=True,separators=(',',':'),allow_nan=False)+'\n')
