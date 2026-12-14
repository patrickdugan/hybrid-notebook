#!/usr/bin/env python3
"""Stationary carry transfer certificates; NumPy, SymPy. Floating support proposals only."""
import itertools as it
import json
from math import gcd, isqrt, lcm
from fractions import Fraction
import numpy as np
from sympy import nextprime


def had(n):
    return np.array([[(-1)**((x & y).bit_count() & 1) for y in range(1<<n)] for x in range(1<<n)], dtype=np.int64)


def tensor(signs):
    k=len(signs); D=1<<k; w=np.arange(4*D); x=w&1; y=(w>>1)&1; c=w>>2
    U=np.eye(4*D,dtype=np.int64)
    for j,s in enumerate(signs):
        z=y+s*(x+((c>>j)&1)); d=(z>>1)&1
        q=4*((c&~(1<<j))|(d<<j))+x+2*(z&1)
        V=np.zeros_like(U); V[q,w]=1; U=V@U
        if j+1<k:U=np.kron(np.eye(D,dtype=np.int64),had(2))@U
    return U.reshape(D,4,D,4).transpose(1,3,2,0).reshape(16,D,D)


def modsolve(a,b,p):
    n=len(a); assert n*p*p<1<<62
    A=np.concatenate((a,b[:,None]),axis=1)%p
    for i in range(n):
        nz=np.flatnonzero(A[i:,i])
        if not len(nz):return None
        j=i+int(nz[0]); A[[i,j]]=A[[j,i]]
        A[i,i:]=(A[i,i:]*pow(int(A[i,i]),-1,p))%p
        A[i+1:,i:]=(A[i+1:,i:]-A[i+1:,i,None]*A[None,i,i:])%p
    x=np.empty(n,dtype=np.int64)
    for i in range(n-1,-1,-1):x[i]=(A[i,-1]-np.dot(A[i,i+1:n],x[i+1:]))%p
    return x


def reconstruct(a,m):
    b=isqrt(m//2);r0,r1=m,a;t0,t1=0,1
    while r1>b:
        q,r=divmod(r0,r1);r0,r1=r1,r;t0,t1=t1,t0-q*t1
    if abs(t1)>b or t1==0 or gcd(r1,t1)!=1:return None
    if t1<0:r1,t1=-r1,-t1
    return r1,t1


def stationary(B,den,D,trace):
    # Float proposals merely select coordinates. Verify every equation exactly.
    i,j=np.triu_indices(D);idx=i*D+j;idx2=j*D+i;diag=i==j
    x0=np.zeros(D*D) if trace==1 else np.ones(D*D)
    if trace==1:x0[0]=1
    for _ in range(45):x0=(B@x0)/den
    keep=np.abs(x0[idx])>1e-11
    for mask in (keep,np.ones(len(keep),dtype=bool)):
        ix=idx[mask];ix2=idx2[mask];di=diag[mask];n=len(ix)
        A=B[np.ix_(ix,ix)]+B[np.ix_(ix,ix2)]*(~di)[None,:]
        A-=den*np.eye(n,dtype=np.int64); A[0,:]=di
        b=np.zeros(n,dtype=np.int64); b[0]=trace
        m=1;v=[0]*n;p=1048573
        for _ in range(80):
            p=int(nextprime(p));s=modsolve(A,b,p)
            if s is None:continue
            z=pow(m,-1,p)
            v=[x+m*(((int(y)-x)%p)*z%p) for x,y in zip(v,s)];m*=p
            rr=[reconstruct(x,m) for x in v]
            if any(x is None for x in rr):continue
            d=lcm(*(x[1] for x in rr));vals=[a*(d//q) for a,q in rr]
            x=np.zeros(D*D,dtype=object)
            for i,j,vv in zip(ix,ix2,vals):x[i]=x[j]=vv
            if sum(x[::D+1])!=trace*d:continue
            if np.array_equal(B.astype(object)@x,den*x):
                return x.reshape(D,D),d
    raise RuntimeError('stationary reconstruction failed')


def exact_rows():
    rows=[]; patterns=0
    for k in range(1,6):
        D=1<<k; den=4**k; found={}
        signs_list=list(it.product((-1,1),repeat=k)) if k<=4 else [(1,)*k]
        for s in signs_list:
            M=sum(np.kron(t,t) for t in tensor(s));G,dg=stationary(M.T,den,D,1);H,dh=stationary(M,den,D,D)
            assert all(H[i,i]==dh for i in range(D))
            Z=G@H;assert sum(Z.diagonal())==dg*dh
            p=Fraction(sum((Z*Z.T).ravel()),(dg*dh)**2)
            assert 0<p<=1
            # Full rank certificate modulo a prime, independent of floating support.
            prime=1048583
            for A in (G,H):
                A=np.array(A%prime,dtype=np.int64)
                assert modsolve(A,np.zeros(D,dtype=np.int64),prime) is not None
            found[s]=p;patterns+=1
            if s==(1,)*k:
                rows.append(dict(depth=k, purity=str(p), purity_upper_millionths=-(-p.numerator*10**6//p.denominator),
                    G_denominator_bits=dg.bit_length(),H_denominator_bits=dh.bit_length()))
        if k<=4:
            for s,p in found.items():
                for parity in (0,1):assert found[tuple(-v if i%2==parity else v for i,v in enumerate(s))]==p
                assert found[s[::-1]]==p
        rows[-1]['distinct_purities_tested']=len(set(found.values()))
    return rows,patterns


def choi_oracle():
    cases=0; entries=0
    for k in (1,2,3):
        D=1<<k
        for signs in it.product((-1,1),repeat=k):
            F=sum(np.kron(t,t) for t in tensor(signs))
            for m in (1,2):
                R=1<<m;N=R*R;w=np.arange(N);x=w%R;y=w//R
                vals=[]
                for a in range(D):
                    for d in range(D):
                        U=np.eye(N,dtype=np.int64)
                        for j,s in enumerate(signs):
                            z=y+s*(x+((a>>j)&1)); out=x+R*(z%R); good=((z//R)&1)==((d>>j)&1)
                            V=np.zeros_like(U); V[out[good],w[good]]=1;U=V@U
                            if j+1<k:U=had(2*m)@U
                        vals.append(U.reshape(-1))
                A=np.stack(vals); C=A@A.T
                B=np.linalg.matrix_power(F,m).reshape(D,D,D,D).transpose(0,2,1,3).reshape(D*D,D*D)
                assert np.array_equal(C,B)
                cases+=1;entries+=C.size
    return cases,entries


def block_oracle():
    cases=0
    for m in range(2,6):
        R=1<<m; xs=np.tile(np.arange(R),R);ys=np.repeat(np.arange(R),R)
        for mask in range(1<<(m-1)):
            cuts=[0]+[i for i in range(1,m) if mask>>(i-1)&1]+[m]
            rad=[1<<(b-a) for a,b in zip(cuts,cuts[1:])]
            xx=[(xs>>a)&(r-1) for a,r in zip(cuts,rad)]
            for s in (-1,1):
                zz=[((ys>>a)+s*x)&(r-1) for a,r,x in zip(cuts,rad,xx)]
                bad=np.zeros(len(xs),dtype=bool)
                for r,x,z in zip(rad,xx,zz):
                    bad|=((z==r-1)|(z==x-1)) if s==1 else ((z==0)|(z==r-x))
                for c in (0,1):
                    ztrue=ys+s*(xs+c); true=ztrue%R; cout=(ztrue//R)&1
                    for color in (0,1):
                        a=[z.copy() for z in zz];a[0]=(a[0]+s*c)%rad[0]
                        for col in (color,1-color):
                            for i in range(col,len(rad)-1,2):
                                bit=a[i]<xx[i] if s==1 else a[i]+xx[i]>=rad[i]
                                a[i+1]=(a[i+1]+s*bit)%rad[i+1]
                        v=sum(z<<b for z,b in zip(a,cuts));cest=(a[-1]<xx[-1]) if s==1 else (a[-1]+xx[-1]>=rad[-1])
                        mismatch=(v!=true)|(cest!=cout)
                        assert not np.any(mismatch&~bad)
                        assert Fraction(int(mismatch.sum()),len(xs))<=sum(Fraction(2,r) for r in rad)
                        cases+=len(xs)
    return cases


def automaton():
    def step(S,d):
        T=0
        for z in range(4):
            if S>>z&1:
                x=z&1;y=z>>1
                for c in (0,1):
                    v=x+y+c;p=v&1
                    if v>>1==d:T|=1<<((x^p)+2*p)
        return T
    states=[15];trans={}
    for S in states:
        for d in (0,1):
            T=step(S,d)
            for e in (0,1):
                X=T if e==0 else (15 if T else 0);trans[S,d,e]=X
                if X and X not in states:states.append(X)
    M=np.zeros((len(states),len(states)),dtype=np.int64)
    for (S,d,e),T in trans.items():
        if T:M[states.index(S),states.index(T)]+=1
    w=np.array([1000000,998042,996086,990222,980454,964852,918015,873287,748654,491935,498287],dtype=np.int64)
    margin=19971*w-5000*M@w
    assert np.min(margin)>0
    # Verify the signed even-layer matrices and all forbidden six-odd-layer words.
    H=had(2);B={}
    for c in (0,1):
        for d in (0,1):
            A=np.zeros((4,4),dtype=np.int64)
            for z in range(4):
                x=z&1;y=z>>1;v=x+y+c
                if v>>1==d:A[x+2*(v&1),z]=1
            B[c,d]=A
        A=H@(B[c,0]+B[c,1])@H;D=H@(B[c,0]-B[c,1])@H
        for z in range(4):
            x=z&1;y=z>>1
            assert A[(x^y)+2*y,z]==4*(-1)**(c*y) and np.count_nonzero(A[:,z])==1
        assert np.all(abs(D)==2)
    bad=[];checks=0
    for seq in it.product((0,1),repeat=6):
        S=15
        for d in seq:S=step(S,d)
        if not S:
            bad.append(''.join(map(str,seq)))
            for a in it.product((0,1),repeat=11):
                V=np.eye(4,dtype=np.int64)
                for i,d in enumerate(seq):
                    V=B[a[2*i],d]@V
                    if i<5:V=H@(B[a[2*i+1],0]+B[a[2*i+1],1])@H@V
                assert not np.any(V);checks+=1
    assert bad==['001000','111000','111011']
    counts=[]
    for k in range(1,23):
        a=np.zeros(len(states),dtype=object);a[0]=1
        for _ in range(k//2):a=a@M
        n=sum(a[i]*(1 if k%2==0 else sum(bool(step(S,d)) for d in (0,1))) for i,S in enumerate(states))
        counts.append(int(n))
    return dict(states=states,weights=w.tolist(),min_margin=int(np.min(margin)),forbidden_words=bad,
                kernel_products=checks,allowed_upper_by_depth=counts)


if __name__=='__main__':
    r,n=exact_rows();c,e=choi_oracle();b=block_oracle()
    print(json.dumps(dict(status='PASS_EXACT_STATIONARY_CERTIFICATES',stationary_rows=r,sign_patterns=n,
                          choi_fixtures=c,choi_entries=e,block_basis_cases=b,automaton=automaton()),indent=2,sort_keys=True))
