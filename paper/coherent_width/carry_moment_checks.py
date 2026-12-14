#!/usr/bin/env python3
"""Depth-ten stationary certificates and two weighted-moment bounds.
Requires NumPy and carry_weighted_checks.py from the preceding study.
All acceptance bounds use dyadic integers and rational arithmetic.
"""
import argparse
import json
from fractions import Fraction as F
from math import isqrt
import numpy as np
from carry_weighted_checks import (Q, tensor, certify_candidate, exact_product,
                                  product_interval, purity, ceil, floor, rownorm)

S=1<<40


def op(A,q):
    return F(max(rownorm(A),rownorm(A.T)),q)


def grid(A,qa,B,qb):
    """Round an exact dyadic matrix product to S, with operator error <= n/(2S)."""
    assert qa*qb%S==0 and A.shape[1]==B.shape[0]
    den=qa*qb//S
    Z=exact_product(A,B)
    Z=(Z+den//2)//den
    assert max(abs(int(x)) for x in Z.ravel())<1<<62
    return Z.astype(np.int64),F(max(A.shape[0],B.shape[1]),2*S)


def sqrt_bounds(x):
    assert x>=0
    n=isqrt((x.numerator*S*S)//x.denominator)
    lo=F(n,S)
    return lo,lo if lo*lo==x else F(n+1,S)


def div(a,b):
    assert b[0]>0
    return a[0]/b[1],a[1]/b[0]


def add(*a):return sum(t[0] for t in a),sum(t[1] for t in a)

def scale(a,k):return a[0]*k,a[1]*k

def outward(a,q=10**6):return [floor(a[0]*q),ceil(a[1]*q)]


def inverse_certificate(W,ew):
    """PSD true W; verify a symmetric approximate inverse in relative Loewner order."""
    d=len(W)
    V0=np.linalg.inv(W.astype(float)/Q)
    V=np.rint(S*(V0+V0.T)/2).astype(np.int64)
    assert np.array_equal(V,V.T) and np.max(np.abs(V))<1<<62
    Z,ez=grid(W,Q,V,S)
    n=op(V,S)
    r=op(np.eye(d,dtype=np.int64)*S-Z,S)+ez+ew*n
    assert r<1
    return V,r,n


def product_candidate(A,eA,B,eB):
    X,e=grid(A,Q,B,Q)
    return X,e+eA*op(B,Q)+(op(A,Q)+eA)*eB


def moment(M,eM,W,eW,A,eA,B,eB):
    """Enclose tr(W^{-1} X^T M X), X=A B. M,W are true PSD.
    M trace is supplied by its exact trace up to the known trace radius.
    """
    V,r,n=inverse_certificate(W,eW)
    X,ex=product_candidate(A,eA,B,eB)
    Z,ez=grid(X,S,V,S)
    Y,ey=grid(Z,S,X.T,S)
    ey+=ez*op(X,S)
    middle=F(sum(int(x)*int(y) for x,y in zip(M.ravel(),Y.T.ravel())),Q*S)
    mt=F(sum(int(x) for x in M.diagonal()),Q)+eM
    err=eM*(op(Y,S)+ey)+(mt+eM)*ey
    # Y approximates X V X^T; true V is SPD by the inverse certificate.
    lo,hi=max(F(0),middle-err),middle+err
    assert hi>=0 and mt>=0
    # Triangle inequality for ||M^{1/2} X V^{1/2}||_F.
    f=sqrt_bounds(mt*n)[1]*ex
    lo=max(F(0),sqrt_bounds(lo)[0]-f)**2/(1+r)
    hi=(sqrt_bounds(hi)[1]+f)**2/(1-r)
    return (lo,hi),r


def check(k,T,g,h):
    G,eg,rg=certify_candidate(k,T,g,False)
    H,eh,rh=certify_candidate(k,T,h,True)
    d=len(G)//2
    # Exact lower last-record block structure is a theorem. Our candidate
    # also respects it; the maps to A+B and A-B contract trace norm.
    assert not np.any(G[:d,d:]) and not np.any(G[d:,:d])
    A,B=G[:d,:d],G[d:,d:];M,C=H[:d,:d],H[:d,d:]
    g=A+B;delta=A-B
    p0=purity(A,M,eg,eh);p1=purity(B,M,eg,eh)
    p=purity(g,M,eg,eh)
    b=product_interval(A,B,M,eg,eg,eh)
    c=product_interval(A,B,C,eg,eg,eh)
    pnew=add(p0,p1,scale(c,2))
    beta,gamma,ratio=div(b,p),div(c,p),div(pnew,p)
    m,rg_inv=moment(g,eg,g,eg,M,eh,delta,eg)
    w0,rh_inv=moment(M,eh,M,eh,A,eg,C,eh)
    w1,_=moment(M,eh,M,eh,B,eg,C.T,eh)
    mu=div(m,p);s=div(add(w0,w1),p)
    # The exact identity implies ratio <= 1/2 + mu/2 + s.
    bound=F(1,2)+mu[1]/2+s[1]
    # Purity-weighted mass outside [1/10,9/10] <= mu/(4/5)^2.
    tail=mu[1]/F(4,5)**2
    assert ratio[1]<F(61,100) and bound<F(3,4) and tail<F(1,3)
    return dict(status='PASS_WEIGHTED_MOMENT_CERTIFICATES',depth=k,
      grid_bits=40,G_error_ceiling_1e12=ceil(eg*10**12),H_error_ceiling_1e9=ceil(eh*10**9),
      G_inverse_relative_error_millionths=ceil(rg_inv*10**6),H_inverse_relative_error_millionths=ceil(rh_inv*10**6),
      prefix_purity_millionths=outward(p),purity_millionths=outward(pnew),
      ratio_millionths=outward(ratio),beta_millionths=outward(beta),gamma_millionths=outward(gamma),
      imbalance_second_moment_millionths=outward(mu),shift_weight_millionths=outward(s),
      moment_ratio_upper_millionths=ceil(bound*10**6),tail_tau_0p1_upper_millionths=ceil(tail*10**6))


def propose(k,T,steps,seed=None):
    D=1<<k;Tf=T.astype(float)/D
    if seed is None:
        g=np.zeros((D,D));g[0,0]=1;h=np.ones((D,D))
    else:g,h=seed
    for _ in range(steps):
        g=sum(a.T@g@a for a in Tf);h=sum(a@h@a.T for a in Tf)
    return g,h


def main():
    ap=argparse.ArgumentParser();ap.add_argument('--depth',type=int,default=10,choices=(9,10))
    ap.add_argument('--steps',type=int,default=60);ap.add_argument('--candidate');ap.add_argument('--save');ap.add_argument('--propose-only',action='store_true');ap.add_argument('--normalize',action='store_true')
    a=ap.parse_args();T=tensor(a.depth)
    seed=None
    if a.candidate:
        z=np.load(a.candidate);g,h=z['G'],z['H']
        if a.normalize:
            g=(g+g.T)/2;g/=np.trace(g);h=(h+h.T)/2;np.fill_diagonal(h,1)
        seed=(g,h)
    g,h=propose(a.depth,T,a.steps,seed)
    if a.save:np.savez(a.save,G=g,H=h)
    if not a.propose_only:print(json.dumps(check(a.depth,T,g,h),indent=2,sort_keys=True))

if __name__=='__main__':main()
