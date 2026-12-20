"""Normalized two-path readout. NumPy arrays in float64 after reading the cache."""
import numpy as np
from scipy.special import expit,softmax
from scipy.optimize import minimize
from pathlib import Path
import sys,time,json,os
from concurrent.futures import ProcessPoolExecutor
from base import works,seeds,data,root
from threadpoolctl import threadpool_limits

def context(p,q,ctx):
    fp, fq = (np.partition(a,-2,axis=1)[:,-2:] for a in (p,q))
    return np.column_stack((np.ones(len(p)), -(p*np.log(p)).sum(1),-(q*np.log(q)).sum(1),
        fp[:,1],fq[:,1],fp[:,1]-fp[:,0],fq[:,1]-fq[:,0],p.argmax(1)==q.argmax(1),
        np.sqrt(p*q).sum(1),np.abs(p-q).sum(1)/2,ctx[:,0],np.log1p(ctx[:,1:].astype('d'))))

def signals(w,x,model):
    d=x.shape[1]
    u=x@w[:d]
    v=x@w[d:] if len(w)>d else np.zeros(len(x))
    if model=='matched':
        u+=2*np.tanh(v)
    c=.98*np.cos(np.pi*expit(v)) if model=='phase' else np.zeros(len(x))
    return np.exp(-u/2),np.exp(u/2),c,v

def loss(w,x,p,q,rho,model):
    # Target-only path. p and q are vectors of true-symbol probabilities.
    a,b,c,v=signals(w,x,model)
    j=np.sqrt(p*q)
    num=a*p+b*q+2*c*j
    den=a+b+2*c*rho
    du=.5*((b-a)/den-(b*q-a*p)/num)
    grad=x.T@du
    if model=='phase':
        s=expit(v)
        dv=2*(rho/den-j/num)*(-.98*np.pi*np.sin(np.pi*s)*s*(1-s))
        grad=np.r_[grad,x.T@dv]
    elif model=='matched':
        grad=np.r_[grad,x.T@(du*2*(1-np.tanh(v)**2))]
    return np.log(den/num).mean()+.00005*(w@w),grad/len(p)+.0001*w

def product_loss(w,lp,lq,y):
    z=w[0]*lp+w[1]*lq
    z-=z.max(1)[:,None]
    r=np.arange(len(y))
    true=z[r,y]
    np.exp(z,out=z)
    tot=z.sum(1)
    z/=tot[:,None]
    z[r,y]-=1
    return (np.log(tot)-true).mean(),np.array([np.einsum('ij,ij',z,f) for f in (lp,lq)])/len(y)

def probabilities(model,w,x,p,q):
    if model=='neural': return p
    if model=='notebook': return q
    if model=='arithmetic': return (p+q)*.5
    if model=='geometric':
        v=np.sqrt(p*q)
        return v/v.sum(1,keepdims=True)
    if model=='product': return softmax(w[0]*np.log(p)+w[1]*np.log(q),axis=1)
    a,b,c,_=signals(w,x,model)
    cross=np.sqrt(p*q)
    return (a[:,None]*p+b[:,None]*q+2*c[:,None]*cross)/(a+b+2*c*cross.sum(1))[:,None]

def cached(work,seed):
    _,chars,sets=data(work)
    lengths=[len(y) for _,y in sets[1:]]
    y=np.concatenate([y for _,y in sets[1:]])
    ctx=np.memmap(root/(work+'.ctx'),dtype='i',mode='r').reshape(-1,3)
    def read(ext):
        a=np.memmap(root/(ext),dtype='d' if ext.endswith('.p64') else 'f',mode='r').reshape(len(y),len(chars))
        return a
    return lengths,y,ctx,read(work+str(seed)+('.p64' if os.environ.get('CACHE64')=='1' else '.p')),read(work+'.q')

def normalized(a):
    v=a.astype('d')
    assert v.min()>0 and np.max(abs(v.sum(1)-1))<2e-6
    return v/v.sum(1,keepdims=True)

def run(job):
    work,seed=job
    name=work+str(seed)
    lengths,y,ctx,p_,q_=cached(work,seed)
    n,k,l=lengths
    # Stream expert features. Only gate-training data enter any fit.
    def chunks(start,end):
        for i in range(start,end,8192):
            s=slice(i,min(end,i+8192))
            yield s,normalized(p_[s]),normalized(q_[s])
    start=time.perf_counter()
    stats=[]
    for s,p,q in chunks(0,n):
        z=context(p,q,ctx[s])
        i=np.arange(len(p))
        stats.append(np.column_stack([z,p[i,y[s]],q[i,y[s]]]))
    scale_features=time.perf_counter()-start
    a=np.vstack(stats); del stats
    rho,pt,qt=a[:,8],a[:,-2],a[:,-1]
    raw=a[:,:-2]
    mean=raw.mean(0); mean[0]=0.
    std=raw.std(0);std[std<1e-10]=1.
    x=np.clip((raw-mean)/std,-5,5)
    assert x.shape==(n,13)
    w0=np.random.default_rng(900+seed).normal(0,.02,26)
    weights={h:None for h in ('neural','notebook','arithmetic','geometric')}
    info={'name':name,'mean':mean.tolist(),'std':std.tolist(),'features_wall':scale_features,'fit':{}}
    for h in ['matched','refit','phase','product']:
        start=time.perf_counter()
        if h=='product':
            res=minimize(product_loss,np.array([.5,.5]),args=(np.log(normalized(p_[:n])),np.log(normalized(q_[:n])),y[:n]),
                         jac=True,method='L-BFGS-B',bounds=[(0,2)]*2,options={'maxiter':100})
        else:
            res=minimize(loss,w0[:13] if h=='refit' else w0,args=(x,pt,qt,rho,h),jac=True,
                         method='L-BFGS-B',options={'maxiter':100})
        assert np.isfinite(np.r_[res.x,res.fun,res.jac]).all()
        weights[h]=res.x
        info['fit'][h]=dict(seconds=time.perf_counter()-start,weights=res.x.tolist(),obj=res.fun,
                           nfev=res.nfev,nit=res.nit,success=bool(res.success),message=res.message)
        print(name,h,res.success,round(res.fun/np.log(2),5),round(time.perf_counter()-start,3),flush=True)
    weights['frozen']=weights['phase'][:13]
    for split,left,end in (('dev',n,n+k),('test',n+k,n+k+l)):
        collected={h:[] for h in weights}
        phases=[]
        for s,p,q in chunks(left,end):
            feats=context(p,q,ctx[s])
            x=np.clip((feats-mean)/std,-5,5)
            for h,w in weights.items():
                z=probabilities(h,w,x,p,q)
                assert z.min()>0 and np.max(abs(z.sum(1)-1))<1e-11
                t=z[np.arange(len(p)),y[s]]
                if h in ('matched','phase','frozen','refit'):
                    aa,bb,cc,_=signals(w,x,h)
                    i=np.arange(len(p))
                    pv,qv=p[i,y[s]],q[i,y[s]]
                    target=(aa*pv+bb*qv+2*cc*np.sqrt(pv*qv))/(aa+bb+2*cc*feats[:,8])
                    np.testing.assert_allclose(t,target,rtol=1e-12,atol=1e-14)
                    if h=='phase':
                        phases.append(np.column_stack([cc,(aa+bb+2*cc*feats[:,8])/(2*(aa+bb))]))
                collected[h].append(np.column_stack([-np.log2(t),z.argmax(1)==y[s]]))
        vals=np.array([np.vstack(items) for items in collected.values()])
        phases=np.vstack(phases)
        info[split]={h:dict(bpc=a[0],top1=a[1]) for h,a in zip(weights,vals.mean(axis=1))}
        info[split+'_phase']=dict(c_mean=phases[:,0].mean(),negative=(phases[:,0]<0).mean(),
                       postselect_mean=phases[:,1].mean(),expected_trials=(1/phases[:,1]).mean())
        if split=='test':
            # Save sums over entire paired blocks, including the last partial block.
            starts=np.arange(0,l,1024)
            block=np.add.reduceat(vals,starts,axis=1)
            np.savez('results/'+name+'_blocks.npz',heads=list(weights),lengths=np.diff(np.r_[starts,l]),sums=block)
    Path('results/'+name+'.json').write_text(json.dumps(info,indent=2)+'\n')

if __name__=='__main__':
    with threadpool_limits(limits=1), ProcessPoolExecutor(3) as pool:
        list(pool.map(run,[(c,s) for c in works for s in seeds]))
