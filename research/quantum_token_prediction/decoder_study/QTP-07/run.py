"""Small fully normalized conditional decoders. Use ../QTP-06 on PYTHONPATH."""
import os
os.environ["CACHE64"]="1"
from decoder import cached, normalized, context
from base import seeds
from scipy.optimize import minimize
from scipy.special import softmax
from threadpoolctl import threadpool_limits
from concurrent.futures import ProcessPoolExecutor
import sys,time,json
import numpy as np
from pathlib import Path

works=('moby','brown')
variants=('static','adaptive','bloch','polynomial','periodic','noX')

def tokens(p,q,which):
    a,b=np.log(p),np.log(q)
    z=(p-q)/(p+q)
    if which=='periodic':
        angle=(a-b)*(np.pi/(8*np.log(2)))
        return np.stack((a,b,np.sin(angle),np.cos(angle)))
    if which=='bloch':
        return np.stack((a,b,z,2*np.sqrt(p*q)/(p+q)))
    if which=='polynomial':
        return np.stack((a,b,z,z*z))
    if which=='noX':
        return np.stack((a,b,z))
    return np.stack((a,b))

def logits(weights,x,tok):
    return np.einsum('nf,fnj->nj',x@weights.reshape(x.shape[1],len(tok)),tok)

def objective(weights,x,tok,y,lam):
    z=logits(weights,x,tok)
    z-=z.max(1,keepdims=True)
    i=np.arange(len(y))
    good=z[i,y]
    np.exp(z,out=z)
    total=z.sum(1)
    z/=total[:,None]
    z[i,y]-=1
    grad=x.T@np.einsum('nj,fnj->nf',z,tok)
    return (np.log(total)-good).mean()+lam*.5*(weights@weights),grad.ravel()/len(y)+lam*weights

def fit(job):
    work,seed=job
    name=work+str(seed)
    (n,k,l),y,ctx,p0,q0=cached(work,seed)
    sel=np.sort(np.random.default_rng(70107).choice(n,size=16384,replace=False))
    p,q=normalized(p0[sel]),normalized(q0[sel])
    raw=context(p,q,ctx[sel])
    mu=raw.mean(0);sd=raw.std(0);mu[0]=0.;sd[sd<1e-10]=1.
    x=np.clip((raw-mu)/sd,-5,5)
    weights={}
    info=dict(mean=mu.tolist(),std=sd.tolist(),fit={})
    for h in variants:
        start=time.perf_counter()
        tok=tokens(p,q,h)
        feat=x[:,:1] if h=='static' else x
        initial=np.zeros((feat.shape[1],len(tok)))
        initial[0,:2]=.35
        result=minimize(objective,initial.ravel(),args=(feat,tok,y[sel],0 if h=='static' else .001),
                   jac=True,method='L-BFGS-B',bounds=[(0,2)]*2 if h=='static' else None,
                   options={'maxiter':180})
        assert np.all(np.isfinite(np.r_[result.fun,result.x,result.jac]))
        weights[h]=result.x
        info['fit'][h]=dict(seconds=time.perf_counter()-start,weights=result.x.tolist(),
                  objective=result.fun,nit=result.nit,success=bool(result.success),message=result.message,
                  max_grad=float(np.abs(result.jac).max()))
        print(name,h,result.success,result.nit,round(result.fun,5),round(info['fit'][h]['seconds'],2),flush=True)
        del tok
    for split,left,end in (('dev',n,n+k),('test',n+k,n+k+l)):
        metrics={h:[] for h in (*variants,'neural','notebook')}
        for i in range(left,end,4096):
            sl=slice(i,min(end,i+4096))
            p,q=normalized(p0[sl]),normalized(q0[sl])
            x=np.clip((context(p,q,ctx[sl])-mu)/sd,-5,5)
            for h in metrics:
                if h=='neural': probs=p
                elif h=='notebook': probs=q
                else:
                    probs=softmax(logits(weights[h],x[:,:1] if h=='static' else x,tokens(p,q,h)),axis=1)
                assert probs.min()>0 and abs(probs.sum(1)-1).max()<1e-12
                metrics[h].append(np.column_stack((-np.log2(probs[np.arange(len(x)),y[sl]]),
                                                      probs.argmax(1)==y[sl])))
        vals=np.array([np.vstack(t) for t in metrics.values()])
        info[split]={h:dict(bpc=a[0],top1=a[1]) for h,a in zip(metrics,vals.mean(1))}
        if split=='test':
            starts=np.arange(0,l,1024)
            np.savez('results/'+name+'_blocks.npz',heads=list(metrics),lengths=np.diff(np.r_[starts,l]),
                     sums=np.add.reduceat(vals,starts,axis=1))
    Path('results/'+name+'.json').write_text(json.dumps(info,indent=2)+'\n')

if __name__=='__main__':
    with threadpool_limits(limits=1),ProcessPoolExecutor(3) as pool:
        list(pool.map(fit,[(c,s) for c in works for s in seeds]))
