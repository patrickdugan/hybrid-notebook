"""MT07 exact integer profile scan and numerical search. Requires NumPy."""
import numpy as np, itertools as it, math, json, argparse
from functools import lru_cache
rng=np.random.default_rng(20261214)
@lru_cache(None)
def patterns(a,b,c,U):
    U=min(a*b*c,U);p,r=divmod(U,a)
    out=[]
    for cnt in it.product(range(b+1),repeat=c):
        if sum(cnt)!=p:continue
        for i in (range(c) if r else [-1]):
            if r and cnt[i]==b:continue
            x=np.zeros((c,b),int)
            for j,n in enumerate(cnt):x[j,:n]=a
            if r:x[i,cnt[i]]=r
            out.append(x)
    return out

def classical(a,b,c,e,f,U,W):
    us=patterns(a,b,c,U);vs=patterns(f,e,c,W)
    v=np.array(vs);m=b*c*e
    best=np.zeros(m,int)
    for u in us:
        t=(u[None,:,:,None]*v[:,:,None,:]).reshape(len(v),m)
        best=np.maximum(best,np.cumsum(np.sort(t,axis=-1)[:,::-1],axis=-1).max(axis=0))
    return best

def eig(A):return np.linalg.eigh((A+A.conj().T)*0.5)
def fill(a,n,U):
    p,r=divmod(min(a*n,U),a);return np.array([a]*p+([r] if r else [])+[0]*(n-p-bool(r)),float)
def overlap(b,c,e,p,q):return sum(min(b,max(0,p-b*i))*min(e,max(0,q-e*i)) for i in range(c))
def layers(a,n,U):
    p,r=divmod(min(a*n,U),a);return [(p,a-r),(p+1,r)] if r else [(p,a)]
def bounds(a,b,c,d,e,f,U,W):
    A=fill(a,b*c,U).astype(int).repeat(d*e);B=fill(f,c*e,W).astype(int).repeat(d*b);n=b*c*d*e
    spectral=np.cumsum(A*B);trace=0;layer=np.zeros(n,dtype=int)
    for p,x in layers(a,b*c,U):
        for q,y in layers(f,c*e,W):
            J=d*overlap(b,c,e,p,q);layer+=x*y*np.minimum(np.arange(1,n+1),J);trace+=x*y*J
    return spectral,np.full(n,trace),layer

def p2(n):return [1<<j for j in range((n-1).bit_length()+1)]
def fw(a,b,c,d,e,f,U,T,W):
 x=np.ones(a*b*c,dtype=np.int64);x[U:]=0;x=x.reshape(-1,a).sum(axis=1).repeat(d*e);x[T:]=0;x=x.reshape(-1,b*d).sum(axis=1).repeat(f);x[W:]=0
 return int(x.sum())
def old(a,b,c,d,e,f,U,T,W):
 dims=[a,b,c,d,e,f];act=[[0,1,2],[1,2,3,4],[2,4,5]];u=math.prod(dims)
 for m in range(8):
  hit=set();p=1
  for j,K in enumerate([U,T,W]):
   if (m>>j)&1:p*=K;hit.update(act[j])
  p*=math.prod(z for i,z in enumerate(dims) if i not in hit);u=min(u,p)
 return min(u,fw(a,b,c,d,e,f,U,T,W),fw(f,e,c,d,b,a,W,T,U))

def cl(a,b,c,d,e,f,U,W,T):
 vs=np.array(patterns(f,e,c,W));base=0
 for u in patterns(a,b,c,U):
  z=np.sort((u[None,:,:,None]*vs[:,:,None,:]).reshape(len(vs),-1),axis=-1)[:,::-1]
  k,r=divmod(T,d);v=d*z[:,:k].sum(axis=1)
  if r:v+=r*z[:,k]
  base=max(base,int(v.max()))
 return base


def exact():
 count=oldexact=exactn=strict=certnew=layernew=divisible=0;gaps=[];example=None
 for a,b,c,d,e,f in it.product([2,3],[2,3],[2,3],[1,2,3],[2,3],[2,3]):
  for U,W,T0 in it.product(p2(a*b*c),p2(f*c*e),p2(b*c*d*e)):
   T=min(T0,b*c*d*e);L=cl(a,b,c,d,e,f,U,W,T);O=old(a,b,c,d,e,f,U,T,W)
   s,tr,lay=bounds(a,b,c,d,e,f,U,W);S,R,Y=map(int,(s[T-1],tr[T-1],lay[T-1]));H=min(O,S,R,Y)
   assert L<=H
   count+=1;oldexact+=O==L;exactn+=H==L;strict+=H<O;certnew+=H==L and O>L;layernew+=Y<min(O,S,R)
   if min(U,a*b*c)%a==0 or min(W,f*c*e)%f==0:
    assert Y==L;divisible+=1
   row=[a,b,c,d,e,f,U,T0,W,L,H,O,S,R,Y]
   if H==L and O>L and example is None:example=row
   if H>L:gaps.append(row)
 assert (count,oldexact,exactn,strict,certnew,layernew,len(gaps))==(17681,17381,17618,300,237,183,63)
 worst=max(gaps,key=lambda x:x[10]/x[9]);assert worst[10]*6==worst[9]*7
 return dict(status='PASS',fields='a b c d e f U T W coordinate upper old spectral trace layers'.split(),profiles=count,old_certified=oldexact,new_certified=exactn,strict_improvements=strict,newly_certified=certnew,strict_layer_improvements=layernew,divisibility_cases=divisible,example=example,worst_gap=worst,gaps=gaps)

def random_psd(vals,complex_):
 z=rng.normal(size=(len(vals),len(vals)))
 if complex_:z=z+1j*rng.normal(size=z.shape)
 q,_=np.linalg.qr(z);return (q*vals)@q.conj().T,(q*np.sqrt(vals))@q.conj().T

def opt_repeat(b,c,e,vals,ws,T,d,complex_,rounds):
 X,SX=random_psd(vals,complex_);Y,SY=random_psd(ws,complex_);best=-1.;k,r=divmod(T,d)
 def step(S,A,shape,axis):
  l,v=eig(S@A@S);v=v[:,::-1];l=l[::-1];score=d*l[:k].sum()+(r*l[k] if r else 0)
  P=v[:,:k]*np.sqrt(d)
  if r:P=np.column_stack([P,v[:,k]*np.sqrt(r)])
  G=S@P;G=G@G.conj().T
  return float(score),np.trace(G.reshape(shape),axis1=axis[0],axis2=axis[1])
 for _ in range(rounds):
  score,g=step(np.kron(np.eye(b),SY),np.kron(X,np.eye(e)),(b*c,e,b*c,e),(1,3));best=max(best,score)
  _,q=eig(g);q=q[:,::-1];X=(q*vals)@q.conj().T;SX=(q*np.sqrt(vals))@q.conj().T
  score,g=step(np.kron(SX,np.eye(e)),np.kron(np.eye(b),Y),(b,c*e,b,c*e),(0,2));best=max(best,score)
  _,q=eig(g);q=q[:,::-1];Y=(q*ws)@q.conj().T;SY=(q*np.sqrt(ws))@q.conj().T
 return best

def search(receipt,starts,rounds):
 results={}
 for complex_ in [False,True]:
  close=adv=0;excess=-float('inf');rows=[]
  for p in receipt['gaps']:
   a,b,c,d,e,f,U,T,W,L,*_=p;T=min(T,b*c*d*e);vals=fill(a,b*c,U);ws=fill(f,c*e,W)
   best=max(opt_repeat(b,c,e,vals,ws,T,d,complex_,rounds) for _ in range(starts))
   delta=best-L;excess=max(excess,delta);close+=abs(delta)<1e-7;adv+=delta>1e-6
   rows.append([p[:9],L,best,delta])
  results['complex' if complex_ else 'real']=dict(profiles=len(rows),starts_per_profile=starts,rounds_per_start=rounds,total_starts=len(rows)*starts,matched_within_1e_7=close,candidates_above_1e_6=adv,maximum_excess=excess,rows=rows)
 return dict(status='NUMERICAL_SEARCH_ONLY',numpy=np.__version__,seed=20261214,results=results)

if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--search',action='store_true');p.add_argument('--starts',type=int,default=40);p.add_argument('--rounds',type=int,default=40);args=p.parse_args()
 r=exact()
 if args.search:r=search(r,args.starts,args.rounds)
 print(json.dumps(r,separators=(',',':')))
