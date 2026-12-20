"""Post hoc solver check. Exact conditional covariance, no n × V × 52 tensor."""
from run import *

def curvature(w,x,tok,y,lam):
    n,d=x.shape
    k=len(tok)
    p=softmax(logits(w,x,tok),axis=1)
    m=np.einsum('ij,kij->ik',p,tok)
    residual=m-tok[:,np.arange(n),y].T
    grad=(x.T@residual).ravel()/n+lam*w
    H=np.empty((d,k,d,k))
    for i in range(k):
        for j in range(i+1):
            s=np.einsum('ij,ij,ij->i',p,tok[i],tok[j])-m[:,i]*m[:,j]
            h=(x.T@(s[:,None]*x))/n
            H[:,i,:,j]=h
            H[:,j,:,i]=h
    return grad,H.reshape(d*k,d*k)+np.eye(d*k)*lam

def solve(w,x,tok,y,lam=.001):
    w=w.copy()
    trace=[]
    value=lambda w: objective(w,x,tok,y,lam)[0]
    old=value(w)
    for _ in range(30):
        grad,h=curvature(w,x,tok,y,lam)
        trace.append([float(old),float(abs(grad).max())])
        if abs(grad).max()<1e-8:
            return w,trace
        step=np.linalg.solve(h,grad)
        scale=1.
        while scale>=2**-20:
            trial=w-scale*step
            v=value(trial)
            if v<=old-.0001*scale*(grad@step)+1e-14:
                old=v;w=trial
                break
            scale*=.5
        else: raise ValueError('Line search failed')
    raise ValueError('iteration cap')

def one(job):
    work,seed=job
    name=work+str(seed)
    info=json.loads(Path('results/'+name+'.json').read_text())
    (n,k,l),y,ctx,p0,q0=cached(work,seed)
    sel=np.sort(np.random.default_rng(70107).choice(n,size=16384,replace=False))
    p,q=normalized(p0[sel]),normalized(q0[sel])
    features=lambda p,q,c:np.clip((context(p,q,c)-info['mean'])/info['std'],-5,5)
    x=features(p,q,ctx[sel])
    new={}
    for h in variants[1:]:
        tok=tokens(p,q,h)
        start=np.zeros((13,len(tok)));start[0,:2]=.35
        st=time.perf_counter()
        w,trace=solve(start.ravel(),x,tok,y[sel])
        elapsed=time.perf_counter()-st
        assert trace[-1][0] <= info['fit'][h]['objective']+1e-11
        new[h]=dict(seconds=elapsed,trace=trace,weights=w.tolist(),old_seconds=info['fit'][h]['seconds'])
        del tok
    vals={h:[] for h in new}
    for i in range(n+k,n+k+l,4096):
        sl=slice(i,min(n+k+l,i+4096))
        p,q=normalized(p0[sl]),normalized(q0[sl])
        x=features(p,q,ctx[sl])
        for h in new:
            p1=softmax(logits(np.array(new[h]['weights']),x,tokens(p,q,h)),axis=1)
            vals[h].append(-np.log2(p1[np.arange(len(x)),y[sl]]))
    for h,v in vals.items():
        new[h]['bpc']=float(np.concatenate(v).mean())
        new[h]['old_bpc']=info['test'][h]['bpc']
    print(name,[len(z['trace'])-1 for z in new.values()],new['adaptive']['bpc']-new['bloch']['bpc'],flush=True)
    return name,new

if __name__=='__main__':
    with threadpool_limits(1),ProcessPoolExecutor(3) as pool:
        results=dict(pool.map(one,[(w,s) for w in works for s in seeds]))
    Path('results/newton.json').write_text(json.dumps(results,indent=2)+'\n')
