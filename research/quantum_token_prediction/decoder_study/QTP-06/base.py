"""Next-character base pretraining and frozen probabilities, CPU."""
import os, sys, json, time, subprocess
from pathlib import Path
import numpy as np
from concurrent.futures import ProcessPoolExecutor
from scipy.special import softmax
from threadpoolctl import threadpool_limits
root=Path(os.environ.get("CACHE","cache"))
root.mkdir(exist_ok=True)
works=('shakespeare','emma')
seeds=(6001,6002,6003)

def data(work):
    raw=np.fromfile('data/'+work+'.txt',dtype='u1')
    n=len(raw)
    chars=np.array([9,10,13,*range(32,127)],dtype="u1")
    a=np.searchsorted(chars,raw).astype('u1')
    assert np.array_equal(chars[a],raw)
    parts=np.split(a,[6*n//10,8*n//10,9*n//10])
    sets=[]
    for part in parts:
        w=np.lib.stride_tricks.sliding_window_view(part,13)
        sets.append((w[:,:12].copy(),w[:,12].copy()))
    return a,chars,sets

def prepare(work):
    a,chars,sets=data(work)
    a.tofile(root/(work+'.bytes'))
    t=time.perf_counter()
    r=subprocess.run([str((root/'notebook').resolve()),str(root/(work+'.bytes')),str(len(chars)),
            str(root/(work+'.q')),str(root/(work+'.ctx'))],check=True,stderr=subprocess.PIPE,text=True)
    print(work,r.stderr.strip(),flush=True)
    return {'seconds':time.perf_counter()-t,'dictionary':r.stderr.strip(),'sizes':[len(y) for x,y in sets],'vocab':len(chars)}

def forward(w,x,wide=False):
    E,A,b,B,d=w
    z=E[x].reshape(len(x),-1)
    h=np.maximum(z@A+b,0)
    logits=h@B+d
    p=softmax(logits.astype("d") if wide else logits,axis=1)
    return z,h,p

def backward(w,x,y,z,h,p):
    E,A,b,B,d=w
    p=p.copy()
    p[np.arange(len(y)),y]-=1
    p/=len(y)
    dh=(p@B.T)*(h>0)
    de=(dh@A.T).reshape(-1,16)
    idx=x.ravel()
    dE=np.array([np.bincount(idx,weights=t,minlength=len(E)) for t in de.T],dtype=E.dtype).T
    return [dE,z.T@dh,dh.sum(0),h.T@p,p.sum(0)]

def train(job):
    work,seed=job
    a,chars,sets=data(work)
    V=len(chars)
    rng=np.random.default_rng(seed)
    rand=lambda n,m,s:rng.normal(0,s,(n,m)).astype('f')
    w=[rand(V,16,.15),rand(192,128,np.sqrt(2/192)),np.zeros(128,'f'),rand(128,V,1/np.sqrt(128)),np.zeros(V,'f')]
    m=[np.zeros_like(z) for z in w]
    v=[z.copy() for z in m]
    X,Y=sets[0]
    steps=0; losses=[]
    t=time.perf_counter()
    with threadpool_limits(limits=1):
        for epoch in range(4):
            order=rng.permutation(len(Y)); loss=0.
            for j in range(0,len(Y),512):
                ix=order[j:j+512]; x,y=X[ix],Y[ix]
                z,h,p=forward(w,x)
                loss-=float(np.log2(p[np.arange(len(y)),y]).sum())
                steps+=1
                for i,g in enumerate(backward(w,x,y,z,h,p)):
                    m[i]*=.9;m[i]+=.1*g
                    v[i]*=.999;v[i]+=.001*g*g
                    w[i]-=(.003 if epoch<3 else .001)*(m[i]/(1-.9**steps))/(np.sqrt(v[i]/(1-.999**steps))+1e-8)
            losses.append(loss/len(Y))
            print(work,seed,epoch+1,round(losses[-1],3),round(time.perf_counter()-t,2),flush=True)
        wall=time.perf_counter()-t
        path=work+str(seed)
        np.savez('results/'+path+'.npz',*w)
        wide=os.environ.get('CACHE64')=='1'
        with (root/(path+('.p64' if wide else '.p'))).open('wb') as f:
            for X,Y in sets[1:]:
                for i in range(0,len(Y),4096):
                    p=forward(w,X[i:i+4096],wide)[2]
                    assert p.dtype==(np.float64 if wide else np.float32) and p.min()>0
                    p.tofile(f)
    return dict(name=path,train_wall=wall,losses_bpc=losses,parameters=sum(t.size for t in w))
if __name__=='__main__':
    meta={work:prepare(work) for work in works}
    with ProcessPoolExecutor(3) as pool:
        meta['models']=list(pool.map(train,[(c,s) for c in works for s in seeds]))
    Path('results/base.json').write_text(json.dumps(meta,indent=2))
