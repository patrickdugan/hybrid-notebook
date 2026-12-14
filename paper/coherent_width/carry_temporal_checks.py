#!/usr/bin/env python3
"""Temporal purity identity, certified stationary intervals, and balance obstructions.

Run beside the pinned carry_spectrum_checks.py (NumPy required).
All reported certificates use integer or rational arithmetic.
"""
import argparse
import itertools as it
import json
from fractions import Fraction as F
from math import isqrt
import numpy as np
from carry_spectrum_checks import Q, maps, rounded, rownorm


def ceil(x):
    return -(-x.numerator // x.denominator)


def floor(x):
    return x.numerator // x.denominator


def outward(lo, hi, scale=10**6):
    assert lo <= hi
    return [floor(lo*scale), ceil(hi*scale)]


def fixed_gram(k, reverse):
    """Certified operator-norm error to the stationary Gram, not just a finite iterate."""
    D = 1 << k
    gates = maps(k, [1]*k)
    g = np.ones((D,D),dtype=np.int64)*Q if reverse else np.zeros((D,D),dtype=np.int64)
    if not reverse:
        g[0,0] = Q
    n, b, q = 40, 80, 2*k+1
    R = q*b
    for _ in range(n):
        g = rounded(g,gates,reverse)
    residual = rownorm(rounded(g,gates,reverse)-g)
    # Power bound ||S^l||_{op->op} <= D on Hermitian matrices.
    err = F(D*(n*(D//2)+(R-n)*(residual+D//2)),Q)
    # CARRY_STATIONARY, Sec. 4: ||G_R-G_inf||_1,
    # ||H_R/D-H_inf/D||_1 <= 8*k*ceil(sqrt(q+1))*2^(-b/2).
    root = isqrt(q+1)
    root += root*root < q+1
    tail = F(8*k*root,1<<(b//2))
    err += tail*(D if reverse else 1)
    return g,err,residual


def norm_bound(a):
    return F(max(rownorm(a),rownorm(a.T)),Q)


def interval(A,B,M,e):
    """Bound tr(A_true M_true B_true M_true^*) for PSD A_true,B_true, trace <=1.
    e=(operator norm errors of A,B,M), each rounded matrix scaled by Q.
    """
    ea,eb,em=e
    r=norm_bound(M)
    rb=min(F(1),norm_bound(B)+eb)
    d=len(A)
    err=em*(2*r+em)*rb + ea*r*r + eb*r*r*(1+d*ea)
    X=A.astype(object)@M.astype(object)
    Y=B.astype(object)@M.T.astype(object)
    center=F(sum((X*Y.T).ravel()),Q**4)
    return max(F(0),center-err),center+err


def row(k):
    G,eg,rg=fixed_gram(k,False);H,eh,rh=fixed_gram(k,True)
    d=len(G)//2
    # Exact structural identities should survive integer rounded iterates.
    assert not np.any(G[:d,d:]) and not np.any(G[d:,:d])
    assert np.array_equal(H[:d,:d],H[d:,d:])
    A,B=G[:d,:d],G[d:,d:];M,C=H[:d,:d],H[:d,d:]
    p0=interval(A,A,M,(eg,eg,eh));p1=interval(B,B,M,(eg,eg,eh))
    x=interval(A,B,M,(eg,eg,eh));y=interval(A,B,C,(eg,eg,eh))
    prev=(p0[0]+p1[0]+2*x[0],p0[1]+p1[1]+2*x[1])
    curr=(p0[0]+p1[0]+2*y[0],p0[1]+p1[1]+2*y[1])
    assert prev[0]>0 and x[0]>0
    overlap=(x[0]/prev[1],x[1]/prev[0])
    coherence=(y[0]/prev[1],y[1]/prev[0])
    ratio=(1-2*overlap[1]+2*coherence[0],1-2*overlap[0]+2*coherence[1])
    ratio=(max(ratio[0],curr[0]/prev[1]),min(ratio[1],curr[1]/prev[0]))
    assert ratio[0]<=ratio[1] and ratio[1]<F(61,100)
    assert overlap[0]>F(22,100) and coherence[1]<F(3,100)
    return dict(depth=k,purity_millionths=outward(*curr),
                prefix_purity_millionths=outward(*prev),overlap_millionths=outward(*overlap),
                coherence_millionths=outward(*coherence),ratio_millionths=outward(*ratio),
                G_error_units=ceil(eg*Q),H_error_units=ceil(eh*Q),
                G_residual_units=rg,H_residual_units=rh)


def had4():
    return np.array([[(-1)**((x&y).bit_count()&1) for y in range(4)] for x in range(4)],dtype=np.int64)


def local_A(c,d):
    A=np.zeros((4,4),dtype=np.int64)
    for a in range(4):
        x,y=a&1,a>>1;s=x+y+c
        if s>>1==d:A[x+2*(s&1),a]=1
    return A


def tensor(k):
    """Integral T_{o,i}[incoming,outgoing], via independent basis map.
    The full array is used only for K<=10. Guard the int32 accumulators.
    """
    D=1<<k;N=4*D
    U=np.eye(N,dtype=np.int32)
    a=np.arange(N,dtype=np.int64);x,y,c=a&1,(a>>1)&1,a>>2
    for j in range(k):
        s=x+y+((c>>j)&1)
        z=4*((c&~(1<<j))|((s>>1)<<j))+x+2*(s&1)
        p=np.zeros((2,N),dtype=np.int64);v=np.zeros((2,N),dtype=np.int32);cnt=np.zeros(N,dtype=np.int32)
        for i,q in enumerate(z):
            assert cnt[q]<2
            p[cnt[q],q]=i;v[cnt[q],q]=1;cnt[q]+=1
        assert 2*int(np.max(np.abs(U)))<1<<30
        U=U[p[0],:]*v[0,:,None]+U[p[1],:]*v[1,:,None]
        if j+1<k:
            assert 4*int(np.max(np.abs(U)))<1<<30
            zz=U.reshape(D,4,N);a0,a1,a2,a3=(zz[:,i].copy() for i in range(4))
            zz[:,0]=a0+a1+a2+a3;zz[:,1]=a0-a1+a2-a3
            zz[:,2]=a0+a1-a2-a3;zz[:,3]=a0-a1-a2+a3
    return U.reshape(D,4,D,4).transpose(1,3,2,0).reshape(16,D,D)


def oracle():
    H=had4();cases=0;entries=0
    for k in (1,2,3):
        D=1<<k;T=tensor(k)
        for a in range(D):
            for d in range(D):
                V=np.eye(4,dtype=np.int64)
                for j in range(k):
                    V=local_A((a>>j)&1,(d>>j)&1)@V
                    if j+1<k:V=H@V
                assert np.array_equal(T[:,a,d],V.ravel());cases+=1;entries+=16
    return cases,entries


def add_rows(B,mat,p):
    """Exact echelon row basis over F_p, keeping accumulated pivots."""
    D=len(B);M=mat.astype(np.int64)%p
    for j in range(D):
        v=M[:,j];nz=np.flatnonzero(v)
        if not len(nz):continue
        if B[j] is None:
            i=int(nz[0]);B[j]=M[i].copy()*pow(int(v[i]),-1,p)%p
        M[:,j:]=(M[:,j:]-v[:,None]*B[j][None,j:])%p
        M=M[np.any(M[:,j+1:]!=0,axis=1)]
        if not len(M):break


def obstruction():
    # Verify all three zero products (before using the modular span certificate).
    H=had4();A={(c,d):local_A(c,d) for c in (0,1) for d in (0,1)}
    forbidden=('001000','111000','111011');zero=0
    for w in forbidden:
        for a in range(1<<11):
            V=np.eye(4,dtype=np.int64)
            for j,d in enumerate(w):
                V=A[(a>>(2*j))&1,int(d)]@V
                if j<5:
                    c=(a>>(2*j+1))&1;V=H@(A[c,0]+A[c,1])@H@V
            assert not np.any(V);zero+=1
    # A prefix v is stationary-positive if words applied to it span the whole
    # virtual space: ker G_inf is invariant under every T_alpha.
    k=10;D=1<<k;p=1009;assert all(p%i for i in range(2,isqrt(p)+1))
    assert D*(p-1)**2<1<<62
    T=tensor(k).astype(np.int64)%p
    mask=sum(1<<(2*j) for j in range(5));rows=[]
    for w in forbidden:
        value=sum(int(s)<<(2*j) for j,s in enumerate(w[:-1]))
        v=np.array([(i&mask)==value for i in range(D)],dtype=np.int64)
        B=[None]*D;add_rows(B,v[None,:],p);ranks=[1]
        for h in range(1,6):
            V=np.array([x for x in B if x is not None])
            for A0 in T:
                for start in range(0,len(V),64):
                    add_rows(B,V[start:start+64]@A0.T,p)
                    if all(x is not None for x in B):break
                if all(x is not None for x in B):break
            ranks.append(sum(x is not None for x in B))
            if ranks[-1]==D:break
        assert ranks[-1]==D
        rows.append(dict(forbidden_word=w,zero_outcome=int(w[-1]),cumulative_span_ranks=ranks))
    return dict(prime=p,prefix_depth=k,virtual_dimension=D,zero_products=zero,witnesses=rows)


def main():
    p=argparse.ArgumentParser();p.add_argument('--max-depth',type=int,default=8);p.add_argument('--min-depth',type=int,default=2);p.add_argument('--skip-obstruction',action='store_true');a=p.parse_args()
    assert 2<=a.min_depth<=a.max_depth<=8
    r=dict(status='PASS_TEMPORAL_CERTIFICATES',scale=10**6,rows=[row(k) for k in range(a.min_depth,a.max_depth+1)])
    if not a.skip_obstruction:
        c,e=oracle();r.update(tensor_fixtures=c,tensor_entries=e,balance_obstruction=obstruction())
    print(json.dumps(r,indent=2,sort_keys=True))


if __name__=='__main__':main()
