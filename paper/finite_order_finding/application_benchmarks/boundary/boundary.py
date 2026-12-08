#!/usr/bin/env python3
"""Public N=7 Q16 first-block retained-work boundary diagnostic. CPU only."""
import os
for key in ('OPENBLAS_NUM_THREADS','OMP_NUM_THREADS','MKL_NUM_THREADS'):os.environ[key]='1'
import argparse, hashlib, json, math, sys
from pathlib import Path
from itertools import product
import numpy as np
from scipy.stats import beta
P=Path(__file__).resolve().parent
PARENT=P.parent/'six_stage'
PINS={'suite.py':'6b117a0aa4fd9de30ef5a4d88b40ad21df71dd09824e00f4aef7cea28b720320','circuits.py':'346d9865bdd9a5b6a892ecefe93c92bf91f1d4cf41fc2cc84fd817de68541204','inputs.json':'a5ab5cb694ea312a4e762f9259ab2ee02df3d0f395f5c0049b51c30e6d7aad11'}
for name,h in PINS.items():assert hashlib.sha256((PARENT/name).read_bytes()).hexdigest()==h,name
sys.path.insert(0,str(PARENT))
import suite as S
import circuits as C
ORBIT=(1,2,4); LEAK=(0,3,5,6,7); PAIRS=((1,2),(1,4),(2,4)); ACC=(5,6,10,11)
SETTINGS=[('Z',None)]+[(a,p) for p in PAIRS for a in ('X','Y')]
ARMS=('reference','idle','uncorrected','full','compact','sham')
BINDINGS=({'phase2':-1.,'phase4':.9},{'phase2':.37,'phase4':-2.19},{'phase2':0.,'phase4':0.})
ALPHA=.05; FAMILY=9; TRIALS=256; TRAIN_N=2048; SHOTS=(512,2048,8192,32768)

# The actual first block of the parent logical Q16 width-two circuit.
def first_block():
    g=C.circuit04(2,'uncorrected');stop=next(i for i,x in enumerate(g) if x['op']=='barrier')
    assert [(x['q'],x['c']) for x in g[:stop] if x['op']=='measure']==[(3,0),(4,1)]
    return g[:stop]

def readout(setting):
    a,p=setting
    if a=='Z':return [C.M(k,2+k) for k in range(3)],None
    g,pivot=C.pair_readout(*p,a)
    return [{**x,'c':x['c']-2} if x['op']=='measure' else x for x in g],pivot

def intervention(arm):
    if arm=='full':return C.diagonal(-1)
    if arm=='compact':return [{**x,'controls':[]} for x in C.diagonal(-1)]
    if arm=='sham':return C.diagonal(1)
    return []

def template(arm,setting,inject=False):
    g=first_block()+[C.barrier(list(range(5)))]
    if arm=='idle':g += [C.op('delay',k,ticks=1024) for k in range(3)] # nominal; not a matched physical gap
    elif arm!='reference':g += [C.reset(3),C.reset(4)]
    g += [C.barrier(list(range(5)))]
    if inject:g += C.diagonal(1) # synthetic verification only
    g += intervention(arm)+[C.barrier(list(range(5)))]+readout(setting)[0]
    return g

def registry():
    rows=[]
    for arm,s in product(ARMS,SETTINGS):
        a,p=s;g=template(arm,s)
        rows.append({'id':'boundary_'+arm+'_'+a+('' if p is None else '_'+str(p[0])+'_'+str(p[1])),'n':5,'c':5,'arm':arm,'axis':a,'pair':p,'ops':g,'qasm':C.qasm(g,5,5)})
    return rows

def initial():
    rho=np.zeros((8,8),complex);rho[1,1]=1
    return np.array([K@rho@K.conj().T for j in range(4) for K in (S.kraus(7,16,0,2,0,j),)])

def effects():
    A=[];checks=0
    for j in range(4):
        E=sum((L.conj().T@L for k in range(4) if j+4*k in ACC for L in (S.kraus(7,16,2,2,j,k),)),np.zeros((8,8),complex))
        assert np.linalg.eigvalsh(E).min()>-1e-12 and np.linalg.eigvalsh(E).max()<1+1e-12
        assert np.max(abs(E[np.ix_(ORBIT,LEAK)]))<1e-12;checks+=16
        A.append(E)
    return np.array(A),checks

def score_tables(A):
    tabs=[];maps=[]
    for a,p in SETTINGS:
        g,pivot=readout((a,p));U=np.eye(8,dtype=complex)
        for x in g:
            if x['op']!='measure':U=np.array([C.evolve(U[:,j],x,3,{}) for j in range(8)]).T
        maps.append(U)
        W=np.zeros((4,8))
        if a=='Z':
            for i in ORBIT:W[:,i]=A[:,i,i].real
        else:
            i,j=p;w=A[:,i,j].real if a=='X' else -A[:,i,j].imag
            W[:,0]=w;W[:,1<<pivot]=-w
        tabs.append(W)
    tabs=np.array(tabs);maps=np.array(maps);checks=0
    # Exact operator identity checked independently for every prefix, full 8x8.
    for j in range(4):
        reconstructed=sum(U.conj().T@np.diag(W[j])@U for U,W in zip(maps,tabs))
        target=np.zeros((8,8),complex);target[np.ix_(ORBIT,ORBIT)]=A[j][np.ix_(ORBIT,ORBIT)]
        assert np.max(abs(reconstructed-target))<1e-12;checks+=64
    return tabs,maps,checks

def prob(rhos,maps):
    # (...,prefix,work,work) -> (...,setting,prefix,decoded work)
    p=np.einsum('sai,...pij,saj->...spa',maps,rhos,maps.conj(),optimize=True).real
    assert p.min()>-1e-12 and np.max(abs(p.sum(axis=(-1,-2))-1))<1e-12
    p=np.maximum(p,0);return p/p.sum(axis=(-1,-2),keepdims=True)

def scores(p,tabs):return np.sum(p*tabs,axis=(-1,-2,-3))
def leakage(p):return p[...,0,:,:][...,list(LEAK)].sum(axis=(-1,-2))
def diagop(phi,mode):
    # phi[...,0]=phase on |2>, phi[...,1]=phase on |4>.
    phi=np.asarray(phi);D=np.zeros(phi.shape[:-1]+(8,))
    if mode=='compact':
        D=phi[...,0,None]*np.array([(i>>1)&1 for i in range(8)])+phi[...,1,None]*np.array([(i>>2)&1 for i in range(8)])
    else:D[...,2]=phi[...,0];D[...,4]=phi[...,1]
    return np.exp(1j*D)

def apply_diag(r,D):return D[...,None,:,None]*r*D[...,None,None,:].conj()

def ideal_accept(r,A):return np.einsum('pij,...pji->...',A,r).real

def draw(rng,ps,ns):
    return np.stack([rng.multinomial(int(n),ps[...,i,:,:].reshape(ps.shape[:-3]+(32,))).reshape(ps.shape[:-3]+(4,8)) for i,n in enumerate(ns)],axis=-3)

def phasefit(ref,exp):
    z=[]
    for k,p in enumerate(PAIRS):
        pivot=readout(('X',p))[1]
        def xy(x):
            y=x[...,1+2*k:3+2*k,:,:];v=y[...,0]-y[...,1<<pivot]
            return v[...,0,:]+1j*v[...,1,:]
        a,b=xy(ref),xy(exp);den=np.sum(abs(a)**2,axis=-1)
        c=np.sum(a.conj()*b,axis=-1)/np.maximum(den,1e-30);z.append(c)
    z=np.stack(z,axis=-1);theta=np.angle(z);closure=np.angle(np.exp(1j*(theta[...,0]+theta[...,2]-theta[...,1])))
    return theta[...,:2],closure,np.min(abs(z),axis=-1)

SCENARIOS=('stable','leakage','drift','mixing','attenuation','prefix_phase','coherent_leakage','prefix_readout')
def exposed(r,name,train):
    out=[]
    for j,rho in enumerate(r):
        phase=[0,-1.,.9];vis=.91;ell=.01;mix=0.
        if name=='leakage':ell=.11
        if name=='drift' and not train:phase=[0,.8,-.8]
        if name=='mixing':mix=.62
        if name=='attenuation':phase=[0,-.05,.05];vis=.65
        if name=='prefix_phase':phase=[0,(-1 if j%2==0 else .8),(.9 if j<2 else -.7)]
        if name=='coherent_leakage':ell=0.
        a=S.channel(rho,phase,vis,ell,mix)
        if name=='coherent_leakage':
            U=np.eye(8,dtype=complex);c,s=math.cos(.24),math.sin(.24);U[2,2]=U[3,3]=c;U[2,3]=-s;U[3,2]=s;a=U@a@U.conj().T
        out.append(a)
    a=np.array(out)
    if name=='prefix_readout':
        a=np.array([sum((.02**((i^j).bit_count())*.98**(2-(i^j).bit_count()))*a[i] for i in range(4)) for j in range(4)])
    assert np.min(np.linalg.eigvalsh(a))>-1e-12 and abs(np.trace(a,axis1=-2,axis2=-1).sum()-1)<1e-12
    return a

def allocation(n,ranges,mode):
    if mode=='equal':return np.full(7,n,dtype=int)
    # Reserve n for Z and n/4 for every coherence setting; allocate remaining
    # shots in proportion to the fixed coefficient ranges. Total exactly 7*n.
    floor=np.array([n]+[n//4]*6);budget=7*n-int(floor.sum());want=budget*ranges/ranges.sum();a=floor+np.floor(want).astype(int)
    for i in np.argsort(-(want-np.floor(want)),kind='stable')[:7*n-a.sum()]:a[i]+=1
    assert a.sum()==7*n and min(a)>0;return a

def simulate(r,A,tabs,maps):
    rng=np.random.default_rng(26120819);out=[];T=TRIALS;train=np.full(7,TRAIN_N);ranges=np.ptp(tabs,axis=(1,2));base=prob(r,maps)
    for name in SCENARIOS:
        ptrain=prob(exposed(r,name,True),maps);ptest=exposed(r,name,False)
        ref=draw(rng,np.broadcast_to(base,(T,7,4,8)),train)/train[None,:,None,None]
        exp=draw(rng,np.broadcast_to(ptrain,(T,7,4,8)),train)/train[None,:,None,None]
        phi,closure,visibility=phasefit(ref,exp)
        states={'reference':np.broadcast_to(r,(T,4,8,8)), 'idle':np.broadcast_to(r,(T,4,8,8)), 'uncorrected':np.broadcast_to(ptest,(T,4,8,8)), 'full':apply_diag(ptest,diagop(-phi,'full')), 'compact':apply_diag(ptest,diagop(-phi,'compact')), 'sham':apply_diag(ptest,diagop(phi,'full'))}
        ps={a:prob(x,maps) for a,x in states.items()}
        oracle={a:ideal_accept(x,A) for a,x in states.items()}
        for a in ARMS:
            sc=scores(ps[a],tabs);el=leakage(ps[a]);assert np.all(oracle[a]>=sc-1e-12) and np.all(oracle[a]<=sc+el+1e-12)
        for n,mode in product(SHOTS,('equal','weighted')):
            ns=allocation(n,ranges,mode);width=math.sqrt(math.log(2*FAMILY/ALPHA)*np.sum(ranges**2/ns)) # independent-arm contrast
            obs={};Ls={}
            for a in ARMS:
                counts=draw(rng,ps[a],ns);p=counts/ns[None,:,None,None];obs[a]=scores(p,tabs)
                k=counts[:,0,:,:][:,:,list(LEAK)].sum(axis=(1,2))
                Ls[a]=np.where(k==ns[0],1.,beta.ppf(1-ALPHA/(2*FAMILY),k+1,ns[0]-k))
            # Simultaneous two-sided contrast intervals and one-sided leak bounds.
            # True ideal-continuation difference lies within the projected-score
            # interval enlarged by the opposite arm's leakage on each side.
            full_lower=np.minimum(obs['full']-obs['uncorrected']-width-Ls['uncorrected'],obs['full']-obs['sham']-width-Ls['sham'])
            d=obs['compact']-obs['full'];lo=d-width-Ls['full'];hi=d+width+Ls['compact']
            quality=(np.maximum(Ls['full'],Ls['compact'])<=.05)&(abs(closure)<=.15)&(visibility>=.2)
            efficacy=full_lower>0;equiv=(lo>=-.05)&(hi<=.05);gate=quality&efficacy&equiv
            out.append({'scenario':name,'n_average':n,'allocation':mode,'per_setting_shots':ns.tolist(),'holdout_total_shots':6*int(ns.sum()),'train_total_shots':2*7*TRAIN_N,'contrast_halfwidth':width,'trials':T,'quality_pass':int(quality.sum()),'full_efficacy_pass':int(efficacy.sum()),'compact_equivalence_pass':int(equiv.sum()),'joint_pass':int(gate.sum()),'mean_true_ideal_acceptance':{a:float(np.mean(v)) for a,v in oracle.items()},'mean_projected_score':{a:float(np.mean(scores(v,tabs))) for a,v in ps.items()},'mean_leakage':{a:float(np.mean(leakage(v))) for a,v in ps.items()},'mean_closure_abs':float(np.mean(abs(closure)))})
    return out

def audit():
    r=initial();A,ec=effects();tabs,maps,tc=score_tables(A);base=prob(r,maps)
    prefix=np.trace(r,axis1=-2,axis2=-1).real;assert abs(prefix.sum()-1)<1e-12
    actual=ideal_accept(r,A);assert abs(actual-S.ideal_fft(7,16)[list(ACC)].sum())<1e-12
    assert abs(scores(base,tabs)-actual)<1e-12
    checks=0;err=0.;rows=registry()
    for arm,s,p,inject in product(ARMS,range(7),BINDINGS,(False,True)):
        rho=r
        if inject:rho=apply_diag(rho,diagop([p['phase2'],p['phase4']],'full'))
        if arm in ('full','compact','sham'):
            theta=np.array([p['phase2'],p['phase4']])*(1 if arm=='sham' else -1)
            rho=apply_diag(rho,diagop(theta,arm))
        expected=prob(rho,maps)[s].T.reshape(32)
        got=C.distribution(template(arm,SETTINGS[s],inject),5,5,p);e=float(np.max(abs(got-expected)));assert e<1e-12,(arm,s,p,inject,e)
        checks+=32;err=max(err,e)
    # Independent random positive semidefinite prefix-resolved ensembles, full work space.
    rng=np.random.default_rng(26120820);random_checks=0;maxboundgap=0.
    for t in range(256):
        x=rng.normal(size=(4,8,3))+1j*rng.normal(size=(4,8,3));rho=x@x.conj().transpose(0,2,1);rho/=np.trace(rho,axis1=-2,axis2=-1).sum().real
        p=prob(rho,maps);v=ideal_accept(rho,A);sc=scores(p,tabs);el=leakage(p);assert sc-1e-12<=v<=sc+el+1e-12;random_checks+=1;maxboundgap=max(maxboundgap,v-sc)
    coherences=[{'pair':list(p),'prefix_xy':[[float((2*r[j,p[1],p[0]]).real),float((2*r[j,p[1],p[0]]).imag)] for j in range(4)],'unconditional_abs':float(abs(2*r[:,p[1],p[0]].sum())),'joint_l2':float(np.linalg.norm(2*r[:,p[1],p[0]]))} for p in PAIRS]
    ranges=np.ptp(tabs,axis=(1,2));return {'schema':'app-boundary-v1','scope':'public finite toy actual logical first-block prefix-resolved witness and ideal continuation only; all channels synthetic, no live timing or hardware','templates':rows,'logical_probability_checks':checks,'max_logical_error':err,'effect_checks':ec,'tomography_operator_checks':tc,'random_ensemble_bound_checks':random_checks,'max_random_leak_contribution':maxboundgap,'prefix_probability':prefix.tolist(),'coherences':coherences,'ideal_acceptance':float(actual),'setting_names':[a+('' if p is None else '_'+str(p[0])+'_'+str(p[1])) for a,p in SETTINGS],'score_tables':tabs.tolist(),'score_ranges':ranges.tolist(),'ideal_allocated_hoeffding_cost_ratio_vs_binary':float(ranges.sum()**2),'equal_allocated_hoeffding_cost_ratio_vs_binary':float(7*np.sum(ranges**2)),'simulation':simulate(r,A,tabs,maps),'hardware_ready':False}
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--out',type=Path,required=True);a=p.parse_args();a.out.write_text(json.dumps(audit(),sort_keys=True,separators=(',',':'),allow_nan=False)+'\n')
