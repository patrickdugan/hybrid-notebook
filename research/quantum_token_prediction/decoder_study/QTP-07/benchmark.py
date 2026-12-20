"""Single-thread paired head-only timing after constructing shared inputs."""
from newton import *
import platform
def bench(work,seed):
    name=work+str(seed)
    info=json.loads(Path('results/'+name+'.json').read_text())
    (n,k,l),y,ctx,p0,q0=cached(work,seed)
    sel=np.sort(np.random.default_rng(70107).choice(n,size=16384,replace=False))
    p,q=normalized(p0[sel]),normalized(q0[sel])
    x=np.clip((context(p,q,ctx[sel])-info['mean'])/info['std'],-5,5)
    tok=tokens(p,q,'bloch')
    initial=np.zeros((13,4));initial[0,:2]=.35
    args=(x,tok,y[sel],.001)
    w0=initial.ravel()
    curvature(w0,*args)
    objective(w0,*args)
    row={}
    for alg in (['newton','lbfgs'] if (seed+works.index(work))%2 else ['lbfgs','newton']):
        st=time.perf_counter()
        if alg=='newton':
            w,trace=solve(w0,*args)
            nit=len(trace)-1
        else:
            res=minimize(objective,w0,args=args,jac=True,method='L-BFGS-B',options={'maxiter':180})
            w,nit=res.x,res.nit
        elapsed=time.perf_counter()-st
        value,g=objective(w,*args)
        row[alg]=dict(seconds=elapsed,nit=nit,max_grad=float(abs(g).max()),obj=value)
    assert row['newton']['obj']<=row['lbfgs']['obj']+1e-12
    row['ratio']=row['lbfgs']['seconds']/row['newton']['seconds']
    print(name,row['ratio'],flush=True)
    return name,row

if __name__=='__main__':
    with threadpool_limits(1):
        records=dict(bench(w,s) for w in works for s in seeds)
    Path('results/solver_timing.json').write_text(json.dumps(records,indent=2)+'\n')
