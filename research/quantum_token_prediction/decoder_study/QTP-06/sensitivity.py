"""Post hoc iteration-limit check. Continue exactly the recorded classical gate."""
from decoder import *

def run_extra(job):
    work,seed=job
    name=work+str(seed)
    stored=json.loads(Path('results/'+name+'.json').read_text())
    initial=stored['fit']['matched']['weights']
    (n,k,l),y,ctx,p_,q_=cached(work,seed)
    stats=[]
    for i in range(0,len(y),4096):
        s=slice(i,min(len(y),i+4096))
        p,q=normalized(p_[s]),normalized(q_[s])
        idx=np.arange(len(p))
        stats.append(np.column_stack([context(p,q,ctx[s]),p[idx,y[s]],q[idx,y[s]]]))
    raw=np.vstack(stats)
    x=np.clip((raw[:,:-2]-stored['mean'])/stored['std'],-5,5)
    args=(x[:n],raw[:n,-2],raw[:n,-1],raw[:n,8],'matched')
    res=minimize(loss,initial,args=args,jac=True,method='L-BFGS-B',
                 options={'maxiter':600,'ftol':1e-12,'gtol':1e-7})
    out=dict(nit=res.nit,success=bool(res.success),weights=res.x.tolist(),message=res.message)
    a,b,_,_=signals(res.x,x[-l:],'matched')
    bpc=-np.log2((a*raw[-l:,-2]+b*raw[-l:,-1])/(a+b)).mean()
    out.update(old=stored['test']['matched']['bpc'],continued=bpc,phase=stored['test']['phase']['bpc'])
    print(name,out['nit'],out['success'],bpc-out['old'],bpc-out['phase'],flush=True)
    return name,out
if __name__=='__main__':
    with threadpool_limits(limits=1), ProcessPoolExecutor(3) as pool:
        rows=dict(pool.map(run_extra,[(w,s) for w in works for s in seeds]))
    Path('results/continued.json').write_text(json.dumps(rows,indent=2)+'\n')
