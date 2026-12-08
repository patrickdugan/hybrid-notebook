#!/usr/bin/env python3
"""Synthetic label-assignment calibration of a fixed finite public spectral measurement.
No provider access, physical calibration, or device submission.
"""
import os
for key in ('OPENBLAS_NUM_THREADS','OMP_NUM_THREADS','MKL_NUM_THREADS'): os.environ[key]='1'
import argparse,hashlib,json,math,sys
from pathlib import Path
import numpy as np
P=Path(__file__).resolve().parent
PIN='963d80dd2081021b0f91148ade8f557ab3ee117488a588c23daa200d1f3836e1'
assert hashlib.sha256((P.parent/'spectral_factor/factor_readout.py').read_bytes()).hexdigest()==PIN
sys.path.insert(0,str(P.parent/'spectral_factor'))
import factor_readout as F
B,S=F.B,F.S
N=32; TRIALS=128; ALPHA=.05
METHODS=('raw','bit5','block4x8','group12','joint32','shrink32')
SCENARIOS=('independent','block','joint','lumpable','visible_drift','stale_drift','singular')
BUDGETS=((256,256),(1024,1024),(4096,4096),(16384,16384),(16384,131072))
SHOTS=(8192,32768)
ARMS=('uncorrected','full','compact','sham')
LABELS=np.arange(N)
BITS=((LABELS[:,None]>>np.arange(5))&1)

def assert_channel(C):
    assert C.shape==(N,N) and C.min()>=-1e-14
    assert np.max(abs(C.sum(axis=0)-1))<1e-12

def independent(e0,e1):
    def p(k):
        b=BITS[:,k];e=np.where(b,e1[k],e0[k]);return np.where(b[:,None]==b[None,:],1-e,e)
    return np.prod([p(k) for k in range(5)],axis=0)

def masks_model(m,C,rate):
    D=np.zeros_like(C);D[LABELS^m,LABELS]=1
    return C*(1-rate)[None,:]+D*rate[None,:]

def group_plan(T):
    # Exact score-equivalence classes up to the fixed finite numeric tolerance.
    reps=[];ids=[]
    for v in T:
        k=next((i for i,w in enumerate(reps) if np.max(abs(v-w))<1e-12),len(reps))
        if k==len(reps):reps.append(v.copy())
        ids.append(k)
    G=np.eye(len(reps))[ids].T;R=np.array(reps)
    assert G.shape==(12,32) and np.max(abs(G.T@R-T))<1e-12
    return G,R,np.array(ids)

def channels(G):
    e0=[.012,.023,.035,.019,.026];e1=[.019,.031,.041,.027,.033]
    I=independent(e0,e1);P=np.zeros((4,4));W=np.zeros((8,8))
    # Obtain exact product blocks; add within-block correlated bit flips.
    for x in range(4):P[:,x]=I[:,x*8].reshape(4,8).sum(axis=1)
    for x in range(8):W[:,x]=I[:,x].reshape(4,8).sum(axis=0)
    for C,m,base in ((P,3,.065),(W,3,.085)):
        for x in range(len(C)):
            a=base+.015*(x%2);C[:,x]*=1-a;C[x^m,x]+=a
    K=np.kron(P,W)
    J=masks_model(0b10001,K,.055+.025*((LABELS>>2)&1)+.025*((LABELS>>3)&1))
    J=masks_model(0b01010,J,.035+.03*((LABELS>>4)&1))
    H=masks_model(0b10101,J,.09+.04*((LABELS>>1)&1))
    # A deliberately lumpable label channel: retain a label or replace its
    # score class according to a class-specific stochastic transition.
    rng=np.random.default_rng(26120871);Q=rng.random((12,12));Q/=Q.sum(axis=0)
    L=.87*np.eye(N)+.13*(G.T/G.sum(axis=1)[None,:])@Q@G
    Z=independent([.5]+e0[1:],[.5]+e1[1:])
    out={'independent':(I,I,I),'block':(K,K,K),'joint':(J,J,J),'lumpable':(L,L,L),
         'visible_drift':(J,H,H),'stale_drift':(J,J,H),'singular':(Z,Z,Z)}
    for trip in out.values():
        for C in trip:assert_channel(C)
    assert np.max(abs(G@L-(G@L@G.T/G.sum(axis=1)[None,:])@G))<1e-12
    return out

def estimates(C,G,R,T):
    # C is column-normalized empirical calibration on every true label.
    bit=np.ones((N,N))
    for b in BITS.T:
        M=np.zeros((2,2))
        for t in (0,1):
            for y in (0,1):M[y,t]=C[np.ix_(b==y,b==t)].sum()/(b==t).sum()
        bit*=M[b[:,None],b[None,:]]
    p=LABELS//8;w=LABELS%8
    def marginal(b,k):
        A=np.eye(k)[b].T;return (A@C@A.T)/A.sum(axis=1)[None,:]
    block=np.kron(marginal(p,4),marginal(w,8));group=(G@C@G.T)/G.sum(axis=1)[None,:]
    out={};meta={}
    for name,M,target,unpack in [('raw',None,T,False),('bit5',bit,T,False),('block4x8',block,T,False),('group12',group,R,True),('joint32',C,T,False),('shrink32',.85*C+.15*block,T,False)]:
        if M is None:g=T.copy();cond=1.;fallback=False;res=0.
        else:
            cond=float(np.linalg.cond(M));fallback=not math.isfinite(cond) or cond>100
            if fallback:g=T.copy();res=None
            else:
                x=np.linalg.solve(M.T,target);res=float(np.max(abs(M.T@x-target)));assert res<1e-10
                g=G.T@x if unpack else x
        out[name]=g;meta[name]={'condition':cond if math.isfinite(cond) else None,'fallback':fallback,'solve_residual':res}
    return out,meta

def targets():
    A,V,W,ps,*_=F.plans();labels=ps['factor3']['labels'];T=np.column_stack((W[:,labels].reshape(-1),np.tile(np.isin(labels,F.LEAK),4)))
    r=B.initial();test=B.exposed(r,'stable',False);phi=np.array([-1.,.9])
    # Fixed known synthetic injected phase only. This isolates assignment calibration;
    # does not repeat or claim success of the real phase-fit/closure gate.
    states=[test,B.apply_diag(test,B.diagop(-phi,'full')),B.apply_diag(test,B.diagop(-phi,'compact')),B.apply_diag(test,B.diagop(phi,'full'))]
    prob=np.array([S.probs(x,V)[:,labels].reshape(-1) for x in states]);prob=np.maximum(prob,0);prob/=prob.sum(axis=1,keepdims=True)
    assert np.max(abs(prob.sum(axis=1)-1))<1e-12
    assert np.max(abs(prob@T[:,0]-[B.ideal_accept(x,A) for x in states]))<1e-12
    return T,prob,labels

def draw_columns(rng,n,C):return rng.multinomial(n,C.T).T/n

def main():
    T,p,labels=targets();G,R,ids=group_plan(T);truth=p@T;ch=channels(G);records=[];summary=[];oracles={};coverage={};worst=0.;exact=0
    # Simultaneous conditional calibration and application error budgets.
    K=2*N*len(METHODS);Kapp=5*len(METHODS) # three contrasts plus two leakage bounds per arm
    logv=math.log(2*K/(ALPHA/2));loga=math.log(2*Kapp/(ALPHA/2))
    for si,(name,(train,val,test)) in enumerate(ch.items()):
        c=float(np.linalg.cond(test));r=None
        if c<100:
            g=np.linalg.solve(test.T,T);r=float(np.max(abs(test.T@g-T)));assert r<1e-12;exact+=T.size
        oracles[name]={'condition':c if math.isfinite(c) else None,'residual':r}
        for bi,(nt,nv) in enumerate(BUDGETS):
            rng=np.random.default_rng(26120880+100*si+bi);rows=[]
            for trial in range(TRIALS):
                E=draw_columns(rng,nt,train);V=draw_columns(rng,nv,val);gs,meta=estimates(E,G,R,T)
                samples={n:rng.multinomial(n,p@test.T)/n for n in SHOTS}
                for method,g in gs.items():
                    # Independent validation on all 32 labels, including within-group variation.
                    ran=np.ptp(g,axis=0);hat=V.T@g-T;rv=val.T@g-T;rt=test.T@g-T
                    eps=ran*np.sqrt(logv/(2*nv));valid_cover=bool(np.all(abs(hat-rv)<=eps+1e-12));test_cover=bool(np.all(abs(hat-rt)<=eps+1e-12))
                    osc=float(np.ptp(hat[:,0])+2*eps[0]);under=float(np.max(-hat[:,1])+eps[1]);
                    assert (not valid_cover) or np.ptp(rv[:,0])<=osc+1e-12
                    if valid_cover:assert np.max(-rv[:,1])<=under+1e-12
                    r=meta[method]['solve_residual'];worst=max(worst,0. if r is None else r)
                    for n,h in samples.items():
                        obs=h@g;ec=float(ran[0]*np.sqrt(loga/n));el=float(ran[1]*np.sqrt(loga/(2*n)))
                        d=obs[2,0]-obs[1,0];width=osc+ec
                        eff=min(obs[1,0]-obs[0,0],obs[1,0]-obs[3,0])-width>0
                        equiv=abs(d)+width<=.05
                        leak=max(obs[1,1],obs[2,1])+under+el<=.05
                        gate=bool(eff and equiv and leak)
                        # Absolute and pairwise certificate coverage under the current test channel.
                        contrast_err=max(abs((obs[a,0]-obs[b,0])-(truth[a,0]-truth[b,0])) for a,b in ((1,0),(1,3),(2,1)))
                        appcover=contrast_err<=width+1e-12 and all(truth[a,1]<=obs[a,1]+under+el+1e-12 for a in (1,2))
                        row={'scenario':name,'train_per_label':nt,'val_per_label':nv,'trial':trial,'method':method,'app_per_arm':n,'fallback':meta[method]['fallback'],'condition':meta[method]['condition'], 'range':ran.tolist(),'max_bias':np.max(abs(rt),axis=0).tolist(),'true_score_bias_span':float(np.ptp(rt[:,0])),'validation_bias_span_bound':osc,'leak_underestimate_bound':under,'validation_cover':valid_cover,'test_cover':test_cover,'app_cover':bool(appcover),'equiv_width':width,'score_sqerr':float(np.mean((obs[:,0]-truth[:,0])**2)),'leak_sqerr':float(np.mean((obs[:,1]-truth[:,1])**2)),'efficacy':bool(eff),'equivalence':bool(equiv),'leak_quality':bool(leak),'joint_gate':gate}
                        rows.append(row)
            records+=rows
            for n in SHOTS:
                for method in METHODS:
                    q=[r for r in rows if r['app_per_arm']==n and r['method']==method];assert len(q)==TRIALS
                    z={'scenario':name,'train_per_label':nt,'val_per_label':nv,'app_per_arm':n,'method':method,'calibration_shots':N*(nt+nv),'application_shots':4*n,'trials':len(q)}
                    for k in ('fallback','validation_cover','test_cover','app_cover','efficacy','equivalence','leak_quality','joint_gate'):z[k]=sum(r[k] for r in q)
                    for k in ('true_score_bias_span','validation_bias_span_bound','equiv_width'):z[k]=float(np.median([r[k] for r in q]))
                    z['score_rmse']=math.sqrt(np.mean([r['score_sqerr'] for r in q]));z['leak_rmse']=math.sqrt(np.mean([r['leak_sqerr'] for r in q]));z['median_max_score_bias']=float(np.median([r['max_bias'][0] for r in q]));z['median_score_range']=float(np.median([r['range'][0] for r in q]));summary.append(z)
    def get(s,nt,nv,n,m):return next(r for r in summary if (r['scenario'],r['train_per_label'],r['val_per_label'],r['app_per_arm'],r['method'])==(s,nt,nv,n,m))
    j=get('joint',16384,16384,8192,'joint32');b=get('joint',16384,16384,8192,'block4x8');l=get('lumpable',1024,1024,8192,'group12');f=get('lumpable',1024,1024,8192,'joint32')
    cheap=[r for r in summary if r['scenario']=='joint' and r['calibration_shots']<=65536 and r['app_per_arm']==8192]
    gates={'joint_bias_improvement':j['median_max_score_bias']<=.75*b['median_max_score_bias'],'lumpable_group_rmse':l['score_rmse']<=f['score_rmse'],'affordable_joint_certificate':max(r['joint_gate'] for r in cheap)>=.9*TRIALS,'stationary_validation_coverage':min(r['validation_cover'] for r in summary if r['scenario']!='stale_drift')>=.95*TRIALS}
    return {'schema':'app-readout-calibration-v1','scope':'synthetic stationary classical assignment channels for finite public spectral measurement, known labels and common arm context; no actual device calibration, SPAM, feedback correction, schedule or QPU','factor3_labels':labels.tolist(),'score_table':T.tolist(),'group_ids':ids.tolist(),'groups':R.tolist(),'application_truth':dict(zip(ARMS,truth.tolist())),'methods':METHODS,'scenarios':SCENARIOS,'budgets':BUDGETS,'app_shots':SHOTS,'trials':TRIALS,'validation_family':K,'application_family':Kapp,'alpha_split':[.025,.025],'oracle_equalities':exact,'oracles':oracles,'max_solve_residual':worst,'gates':gates,'summary':summary,'records':records,'hardware_ready':False}
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--out',type=Path,required=True);a=p.parse_args();x=main();a.out.write_text(json.dumps(x,sort_keys=True,separators=(',',':'),allow_nan=False)+'\n');print(json.dumps({'rows':len(x['records']),'gates':x['gates'],'oracle_equalities':x['oracle_equalities'],'max_solve_residual':x['max_solve_residual']}))
