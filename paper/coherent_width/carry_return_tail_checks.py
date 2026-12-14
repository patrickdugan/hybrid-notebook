"""Targeted finite-width pulse returns with exact dyadic error bounds."""
import json
from fractions import Fraction as F
from math import comb,isqrt
import numpy as np

Q=1<<56
LIMB=1<<24
MAX_N=7

def check(b,m):
    if not b: raise AssertionError(m)

def maps(n):
    D=1<<n; w=np.arange(4*D,dtype=np.int64);x=w&1;y=(w>>1)&1;c=w>>2
    out=[]
    for j in range(n):
        z=y+x+((c>>j)&1);q=4*((c&~(1<<j))|((z>>1)<<j))+x+2*(z&1)
        p=np.zeros((2,4*D),np.int64);v=np.zeros_like(p);count=np.zeros(4*D,dtype=np.int64)
        for i,a in enumerate(q):
            check(count[a]<2,'preimage bound');p[count[a],a]=i;v[count[a],a]=1;count[a]+=1
        out.append((q,p,v))
    return out

def safe(a,k):
    check(max(abs(int(a.min())),abs(int(a.max())))*k<1<<62,'int64 accumulator bound')

def had(a,D,axis):
    safe(a,4)
    a=np.moveaxis(a.reshape(D,4,D,4),axis,-1);x,y,z,w=(a[...,i] for i in range(4))
    return np.moveaxis(np.stack((x+y+z+w,x-y+z-w,x+y-z-w,x-y-z+w),axis=-1),-1,axis).reshape(4*D,4*D)

def numerator(g,gates,reverse):
    D=len(g);a=(g[:,None,:,None]*np.eye(4,dtype=np.int64)[None,:,None,:]).reshape(4*D,4*D)
    for j in range(len(gates)):
        q,p,v=gates[-1-j if reverse else j]
        if reverse:a=a[np.ix_(q,q)]
        else:
            safe(a,4);a=a[p[0],:]*v[0,:,None]+a[p[1],:]*v[1,:,None];a=a[:,p[0]]*v[0,None,:]+a[:,p[1]]*v[1,None,:]
        if j+1<len(gates):a=had(had(a,D,1),D,3)
    safe(a,4);a=a.reshape(D,4,D,4)
    return sum(a[:,i,:,i] for i in range(4))

def rounded(g,gates,reverse):
    # Exact integer limb arithmetic; no floating point proposal.
    den=4**len(gates);hi,lo=np.divmod(g,LIMB)
    A,B=numerator(hi,gates,reverse),numerator(lo,gates,reverse)
    ah,ar=np.divmod(A,den);bh,br=np.divmod(B,den)
    check(max(abs(int(ah.min())),abs(int(ah.max())))*LIMB+max(abs(int(bh.min())),abs(int(bh.max())))+LIMB+2<1<<62,'recombination bound')
    check(den*(LIMB+2)<1<<62,'remainder bound')
    z=ah*LIMB+bh+(ar*LIMB+br+den//2)//den
    check(np.array_equal(z,z.T),'symmetric Gram');return z

def small_oracle():
    checks=0
    W=np.array([[(-1)**((i&j).bit_count()%2) for j in range(4)] for i in range(4)],np.int64)
    for n in (1,2,3):
        D=1<<n;gates=maps(n);T=np.eye(4*D,dtype=np.int64)
        for j,(q,_,_) in enumerate(gates):
            B=np.zeros_like(T);B[q,np.arange(4*D)]=1;T=B@T
            if j+1<n:T=np.kron(np.eye(D,dtype=np.int64),W)@T
        T=T.reshape(D,4,D,4).transpose(1,3,2,0).reshape(16,D,D)
        for k in (1,2):
            x=np.arange(D,dtype=np.int64)-D//2;g=k*np.outer(x,x)+np.eye(D,dtype=np.int64)
            for rev in (False,True):
                a=sum((M@g@M.T if rev else M.T@g@M) for M in T)
                check(np.array_equal(numerator(g,gates,rev),a),'independent tensor')
                check(np.array_equal(rounded(Q*g,gates,rev),(Q//(4**n))*a),'exact rounded integer case');checks+=1
    return checks

def p_tail(n,N):return F(sum(comb(N,j) for j in range(n)),2**N)

def upper_root(x):
    # Upward dyadic rounding of the square root of a nonnegative rational.
    check(x>=0,'square root');a=x.numerator*Q*Q;b=x.denominator
    r=isqrt(a//b)
    if r*r*b<a:r+=1
    return F(r,Q)

def norm(a):return upper_root(F(sum(int(x)**2 for x in a.flat),Q**2))

def echo_round(gh):
    D=len(gh);n=D.bit_length()-1;out=np.empty(D*D,np.int64)
    for f in range(D):
        v=np.array([int(gh[i,i^f]) for i in range(D)],dtype=object)
        for j in range(n):
            w=v.reshape(-1,2,1<<j);x=w[:,0].copy();y=w[:,1].copy();w[:,0]=x+y;w[:,1]=x-y
        fidx=sum(((f>>j)&1)<<(2*j+1) for j in range(n))
        for s in range(D):
            idx=fidx+sum(((s>>j)&1)<<(2*j) for j in range(n));out[idx]=(int(v[s])+Q//2)//Q
    return out

def exact_heads():
    # Published stationary marginals. Scale GH by Q^2 for echo_round.
    X=np.eye(8,dtype=object);H=np.eye(8,dtype=object)
    for i in range(8):
        z=1 if (i&1)==i>>2 else -1;X[i,i]-=F(z,6);X[i,i^2]=-F(z,10)
        for p in (3,6,5):
            same=(i&p) in (0,p);H[i,i^p]=F(-119 if same else 153,945) if p==5 else (F(1,3) if same else -F(1,5))
    xs=[X];hs=[H]
    for _ in range(2):
        for l in (xs,hs):
            a=l[0];d=len(a)//2;l.insert(0,(a[:d,:d]+a[d:,d:])*F(1,2))
    vals=[]
    for n,(g,h) in enumerate(zip(xs,hs),1):
        D=1<<n;A=(g@h)*F(1,D);v=np.empty(D*D,np.int64)
        for w in range(D*D):
            f=sum(((w>>(2*j+1))&1)<<j for j in range(n));s=sum(((w>>(2*j))&1)<<j for j in range(n));a=sum((-1)**((i&s).bit_count()%2)*A[i,i^f] for i in range(D));v[w]=(a*Q+F(1,2))//1
        vals.append(v)
    return vals

def compute():
    aa=[np.array([Q],np.int64)];bb=[None];ea=[F(0)];eb=[F(0)];na=[F(1)];nb=[F(0)];rows=[]
    heads=exact_heads();prefix_lo=prefix_hi=F(0);z=F(20,39);alpha=F(10,13)
    for n in range(1,MAX_N+1):
        D=1<<n;N=10*n;p=p_tail(n,N)
        if n<=3:a=heads[n-1];err_a=F(D,2*Q)
        else:
            gates=maps(n);g=np.zeros((D,D),np.int64);g[0,0]=Q;h=np.full((D,D),Q,np.int64)
            for _ in range(N):g=rounded(g,gates,False);h=rounded(h,gates,True)
            a=echo_round(g.astype(object)@h.astype(object))
            # Exact rounding error and the common-width echo bound.
            e=F(N*D*D,2*Q)
            # ||delta GH||_F <= sqrt(D)*D*e + e + sqrt(D)*e^2.
            # Echo Parseval multiplies this by sqrt(D). Bound sqrt(D)<=D.
            err_a=D*D*e+D*e+D*e*e+F(D,2*Q)+4*D*p
        aa.append(a);ea.append(err_a);na.append(norm(a))
        b=a.copy();err_b=err_a
        for j in range(1,n):
            c=(np.outer(aa[n-j].astype(object),bb[j].astype(object))+Q//2)//Q
            check(max(abs(int(c.min())),abs(int(c.max())))+max(abs(int(b.min())),abs(int(b.max())))<1<<62,'renewal accumulator')
            b-=np.asarray(c,dtype=np.int64).ravel()
            err_b+=eb[j]*na[n-j]+(nb[j]+eb[j])*ea[n-j]+F(D,2*Q)
        if n==1:b[1:]=0;b[0]=Q;err_b=F(0)
        else:b.reshape(-1,4)[:,0]=0;b.reshape(4,-1)[0,:]=0
        bb.append(b);eb.append(err_b);nb.append(norm(b))
        if n<4:continue
        m=n-2;ix=np.arange(D*D);k=np.zeros(D*D,np.int64)
        for j in range(1,n-1):k+=((ix>>(2*j))&3)!=0
        sqs=[sum(int(v)**2 for v in b[k==j]) for j in range(m+1)]
        # Use the full vector error once, rather than adding groupwise errors.
        root=upper_root(sum(F(t,Q**2)*alpha**(m-j) for j,t in enumerate(sqs)))
        # Exact finite-box vs stationary full return-vector error from Astra (13).
        err=err_b+2*D*D*p+F(1,Q)
        lo=max(F(0),root-err)**2;hi=(root+err)**2
        # Outward rounding to millionths. No floating quantities in certificate.
        lo6=lo*10**6;hi6=hi*10**6
        lo6=lo6.numerator//lo6.denominator;hi6=-(-hi6.numerator//hi6.denominator)
        prefix_lo+=F(lo6,10**6)*F(2,3)**(m-2);prefix_hi+=F(hi6,10**6)*F(2,3)**(m-2)
        rr=[]
        for j,t in enumerate(sqs):
            v=upper_root(F(t,Q**2)); l=max(F(0),v-err_b-F(1,Q))**2;u=(v+err_b)**2
            rr.append([l.numerator*10**6//l.denominator,-(-u.numerator*10**6//u.denominator)])
        rows.append({'depth':n,'width':N,'stationary_E_groups_millionths':rr,'finite_weighted_W_millionths':[lo6,hi6], 'echo_error_upper_billionths':-(-err_a.numerator*10**9//err_a.denominator),'return_error_upper_billionths':-(-err_b.numerator*10**9//err_b.denominator)})
        print('completed',n,rows[-1],flush=True,file=__import__('sys').stderr)
    check(prefix_hi<F(121,1000),'certified finite prefix budget')
    return {'rows':rows,'prefix_lower':str(prefix_lo),'prefix_upper':str(prefix_hi),'remainder_budget_at_least':str(F(7,10)-prefix_hi)}
def tail_checks(finite):
    z=F(20,39);q=F(3,2);alpha=q*z
    # Low-density fugacity xi=1/32: base=(359/624)*32^(1/8)<8/9.
    check(F(359,624)==z*(1+3*F(1,32)/alpha),'fugacity base')
    check(F(359,624)**8*32<F(8,9)**8,'strict low-density rate')
    check(3*(1+F(1,2**20))<4,'finite endpoint prefactor')
    tail=81*F(8,9)**80
    check(tail<F(7,1000),'low-density tail budget')
    head=F(finite['prefix_upper'])
    check(head<F(104,1000),'head budget')
    check(head+tail+F(589,1000)<F(7,10),'reduced remaining budget')
    lo=F(17,225)*z**2+F(210002,4100625)*z**3;hi=lo
    for row in finite['rows']:
        a,b=row['stationary_E_groups_millionths'][0];n=row['depth']
        lo+=F(a,10**6)*z**n;hi+=F(b,10**6)*z**n
    hi+=3*z**8/(1-z)
    check(hi<F(58,1000),'all-gap V0 bound')
    return {'low_density':'k<=floor(m/8)','start_m':80,'geometric_rate':'8/9',
            'tail_upper_millionths':-(-(tail*10**6).numerator//(tail*10**6).denominator),
            'remaining_budget':'589/1000','V0_stationary_lower_millionths':(lo*10**6).numerator//(lo*10**6).denominator,
            'V0_stationary_upper_millionths':-(-(hi*10**6).numerator//(hi*10**6).denominator),
            'infinite_high_density_tail_checked':False}

if __name__=='__main__':
    import sys
    from pathlib import Path
    data=compute()
    receipt=json.dumps({'status':'PASS_EXACT_RETURN_PREFIX_AND_SPARSE_TAIL','small_oracle':small_oracle(),'finite':data,'tail':tail_checks(data)},sort_keys=True,indent=2)+'\n'
    if '--verify' in sys.argv:
        check(receipt==Path(__file__).with_name('carry_return_tail_receipt.json').read_text(),'receipt bytes')
        print('Exact return prefix and sparse tail passed. Dense tail remains open.')
    else:print(receipt,end='')
