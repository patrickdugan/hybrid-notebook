#!/usr/bin/env python3
"""Exact modular carry-algebra certificates and a posteriori dyadic weight bounds.
NumPy only. Float stationary iterates propose dyadic matrices; acceptance is rational.
"""
import argparse
import json
from fractions import Fraction as F
from math import isqrt
import numpy as np

P=1009
Q=1<<58
LIMB=1<<20
WORDS=('0202133121','1212133121','0203302121','0203302020')
VECTORS=((1,0),(0,1),(1,1),(1,-1))


def tensor(k):
    # Independent temporal product, growing the two history indices.
    H=np.array([[(-1)**((i&j).bit_count()%2) for j in range(4)] for i in range(4)],dtype=np.int64)
    A=np.zeros((2,2,4,4),dtype=np.int64)
    for c in range(2):
        for i in range(4):
            x,y=i&1,i>>1;s=x+y+c
            A[c,s>>1,x+2*(s&1),i]=1
    U=np.eye(4,dtype=np.int64)[None,None,:,:]
    for j in range(k):
        if j:U=H@U
        assert int(np.max(np.abs(U)))<4**k
        U=np.concatenate([np.concatenate([A[c,d]@U for d in range(2)],axis=1) for c in range(2)],axis=0)
    D=1<<k
    for a in (0,1,D//2,D-1,D//3):
        for d in (0,1,D//2,D-1,D//3):
            W=np.eye(4,dtype=np.int64)
            for j in range(k):W=A[(a>>j)&1,(d>>j)&1]@(H@W if j else W)
            assert np.array_equal(U[a,d],W)
    return U.transpose(2,3,0,1).reshape(16,D,D)


def wordvec(w):
    v=np.ones(1,dtype=np.int64)
    for ch in w:v=np.concatenate([VECTORS[int(ch)][b]*v for b in (0,1)])
    return v


def mm_mod(a,b):
    a=np.asarray(a,dtype=np.int64)%P;b=np.asarray(b,dtype=np.int64)%P
    assert a.shape[1]*(P-1)**2<2**53
    z=a.astype(float)@b.astype(float)
    assert np.array_equal(z,z.astype(np.int64))
    return z.astype(np.int64)%P


def rref(M):
    a=np.array(M,dtype=np.int64,copy=True)%P;k=0;piv=[]
    for j in range(a.shape[1]):
        v=np.flatnonzero(a[k:,j])
        if not len(v):continue
        i=k+int(v[0]);a[[k,i]]=a[[i,k]];a[k,j:]=(a[k,j:]*pow(int(a[k,j]),-1,P))%P
        vv=a[:,j].copy();vv[k]=0
        a[:,j:]=(a[:,j:]-vv[:,None]*a[None,k,j:])%P
        k+=1;piv.append(j)
        if k==len(a):break
    return a[:k],piv


def nullvec(M):
    a,piv=rref(M);D=M.shape[1]
    assert len(piv)==D-1
    j=next(i for i in range(D) if i not in piv)
    v=np.zeros(D,dtype=np.int64);v[j]=1;v[piv]=-a[:,j]%P
    assert not np.any(mm_mod(M,v[:,None]))
    return v


def add_rows(B,mat):
    M=np.array(mat,dtype=np.int64,copy=True)%P
    for j in range(len(B)):
        v=M[:,j];nz=np.flatnonzero(v)
        if not len(nz):continue
        if B[j] is None:
            i=int(nz[0]);B[j]=M[i].copy()*pow(int(v[i]),-1,P)%P
        M[:,j:]=(M[:,j:]-v[:,None]*B[j][None,j:])%P
        M=M[np.any(M[:,j+1:]!=0,axis=1)]
        if not len(M):break


def orbit(T,v,target):
    B=[None]*len(v);add_rows(B,v[None,:]);ranks=[1]
    for h in range(1,7):
        V=np.array([x for x in B if x is not None])
        for A in T:
            for start in range(0,len(V),64):
                add_rows(B,mm_mod(V[start:start+64],A.T))
                if sum(x is not None for x in B)>=target:break
            if sum(x is not None for x in B)>=target:break
        ranks.append(sum(x is not None for x in B))
        if ranks[-1]>=target:break
    assert ranks[-1]==target
    return ranks


def algebra(k,T):
    D=1<<k;assert k in (9,10)
    nullity=0 if k==9 else 4
    if nullity:
        W=np.array([wordvec(w) for w in WORDS]).T
        assert np.array_equal(W.T@W,32*np.eye(4,dtype=np.int64))
        assert not np.any(T@W)
    M=T[4]%P;lam=258 if k==9 else 256
    shift=(M-lam*np.eye(D,dtype=np.int64))%P
    r=nullvec(shift);l=nullvec(shift.T)
    dot=int(l@r)%P;assert dot!=0 and lam!=0
    right=orbit(T%P,r,D);left=orbit(T.transpose(0,2,1)%P,l,D-nullity)
    return dict(depth=k,dimension=D,common_kernel_dimension=nullity,prime=P,
                generator=4,eigenvalue=lam,eigenvector_pairing=dot,
                right_orbit=right,left_orbit=left,algebra_dimension=D*(D-nullity))


def ceil(x):return -(-x.numerator//x.denominator)
def floor(x):return x.numerator//x.denominator

def rownorm(A):return max(sum(abs(int(x)) for x in row) for row in A)
def op(A):return F(max(rownorm(A),rownorm(A.T)),Q)

def digits(a):
    s=np.sign(a);m=np.abs(a);j=0
    while np.any(m):
        yield j,((m%LIMB)*s).astype(float)
        m//=LIMB;j+=1


def exact_numerator(T,Z,reverse):
    # Every operation is on exactly representable signed integers.
    # For T^T Z T bound by column absolute sums; for T Z T^T use row sums.
    sums=np.abs(T).sum(axis=2 if reverse else 1).max(axis=1)
    bound=(LIMB-1)*sum(int(x)**2 for x in sums)
    assert bound<2**53
    Tf=T.astype(float);N=np.zeros(Z.shape,dtype=object)
    for j,X in digits(Z):
        Y=np.zeros(Z.shape)
        for a in Tf:Y+=a@X@a.T if reverse else a.T@X@a
        assert np.max(np.abs(Y))<=bound and np.array_equal(Y,Y.astype(np.int64))
        N+=Y.astype(np.int64).astype(object)*(LIMB**j)
    return N


def certify_candidate(k,T,X,reverse):
    D=1<<k;den=D*D
    # Force exact trace, preserving symmetry. Float is used only to propose X.
    Z=np.rint(Q*(X+X.T)/2).astype(np.int64)
    if reverse:np.fill_diagonal(Z,Q)
    else:Z[0,0]+=Q-sum(int(x) for x in Z.diagonal())
    assert np.array_equal(Z,Z.T) and sum(int(x) for x in Z.diagonal())==(D if reverse else 1)*Q
    assert np.max(np.abs(Z))<(1<<60)
    N=exact_numerator(T,Z,reverse)-den*Z.astype(object)
    assert np.array_equal(N,N.T)
    s=D*sum(int(x)**2 for x in N.ravel());u=isqrt(s);u+=u*u<s
    residual=F(u,Q*den) # trace-norm upper bound
    b=120;q=2*k+1;R=(2*q+1)*b
    root=isqrt(q+1);root+=root*root<q+1
    delta=F(32*k*root,1<<(b//2))
    error=2*(D*R*residual+D*delta*op(Z))
    return Z,error,residual


def exact_product(A,B):
    assert A.shape[1]*(LIMB-1)**2<2**53
    M=np.zeros((A.shape[0],B.shape[1]),dtype=object)
    for i,a in digits(A):
        for j,b in digits(B):
            C=a@b
            assert np.max(np.abs(C))<=A.shape[1]*(LIMB-1)**2 and np.array_equal(C,C.astype(np.int64))
            M+=C.astype(np.int64).astype(object)*(LIMB**(i+j))
    return M


def product_interval(A,B,C,eA,eB,eC):
    # tr(A C B C^T), square A,B and compatible rectangular C here all square.
    # All errors are trace norm, hence also operator norm.
    a,b,c=op(A)+eA,op(B)+eB,op(C)+eC
    err=eA*b*c*c+eB*a*c*c+2*eC*a*b*c
    X=exact_product(A,C);Y=exact_product(B,C.T)
    mid=F(sum(int(x) for x in (X*Y.T).ravel()),Q**4)
    return max(F(0),mid-err),mid+err


def purity(G,H,eg,eh):return product_interval(G,G,H,eg,eg,eh)


def matrix_frac(A,den):return [[F(int(x),den) for x in row] for row in A]
def shift(A,s):return [[x+(s if i==j else 0) for j,x in enumerate(row)] for i,row in enumerate(A)]

def positive(A):
    # Exact symmetric elimination (LDL^T).
    A=[row.copy() for row in A]
    for k in range(len(A)):
        assert A[k][k]>0
        for i in range(k+1,len(A)):
            for j in range(k+1,len(A)):A[i][j]-=A[i][k]*A[k][j]/A[k][k]


def tr_solve(A,B):
    n=len(A);M=[a.copy()+b.copy() for a,b in zip(A,B)]
    for i in range(n):
        assert M[i][i]!=0
        p=M[i][i];M[i]=[x/p for x in M[i]]
        for j in range(n):
            if j!=i:
                q=M[j][i];M[j]=[x-q*y for x,y in zip(M[j],M[i])]
    return sum(M[i][n+i] for i in range(n))


def deterministic_mass(G,H,eg,eh,pi):
    D=len(G);assert D==512
    V=np.array([wordvec(w[:-1]) for w in WORDS],dtype=np.int64).T
    assert np.array_equal(V.T@V,32*np.eye(4,dtype=np.int64))
    V=V.astype(object);GG=G.astype(object);HH=H.astype(object)
    Z=matrix_frac(V.T@GG@V,Q)
    Y=HH@GG@V
    W=matrix_frac(Y.T@GG@Y,Q**5)
    s=sum(int(x)**2 for x in Y.ravel());u=isqrt(s);u+=u*u<s
    yn=F(u,Q**2)
    dy=6*(eh*op(G)+(op(H)+eh)*eg) # sqrt(32)<6
    dw=eg*(yn+dy)**2+op(G)*dy*(2*yn+dy)
    dz=32*eg
    Zlo,Zhi=shift(Z,-dz),shift(Z,dz);Wlo,Whi=shift(W,-dw),shift(W,dw)
    positive(Zlo);positive(Wlo)
    return tr_solve(Zhi,Wlo)/pi[1],tr_solve(Zlo,Whi)/pi[0]


def proposals(k,T):
    D=1<<k;Tf=T.astype(float)/D
    g=np.zeros((D,D));g[0,0]=1;h=np.ones((D,D))
    for _ in range(55):
        g=sum(a.T@g@a for a in Tf);h=sum(a@h@a.T for a in Tf)
    G,eg,rg=certify_candidate(k,T,g,False);H,eh,rh=certify_candidate(k,T,h,True)
    return G,H,eg,eh


def gram_row(k,T):
    G,H,eg,eh=proposals(k,T)
    d=len(G)//2
    assert not np.any(G[:d,d:]) and not np.any(G[d:,:d])
    # The exact limiting diagonal blocks of H agree. Either candidate
    # block is a valid approximation to their common value.
    p=purity(G,H,eg,eh)
    A,B=G[:d,:d],G[d:,d:];M,C=H[:d,:d],H[:d,d:]
    prev=purity(A+B,M,eg*2,eh)
    beta=product_interval(A,B,M,eg,eg,eh)
    gamma=product_interval(A,B,C,eg,eg,eh)
    ratio=(p[0]/prev[1],p[1]/prev[0])
    beta=(beta[0]/prev[1],beta[1]/prev[0]);gamma=(gamma[0]/prev[1],gamma[1]/prev[0])
    def out(a,scale=10**6):return [floor(a[0]*scale),ceil(a[1]*scale)]
    row=dict(depth=k,G_error_ceiling_1e12=ceil(eg*10**12),H_error_ceiling_1e9=ceil(eh*10**9),purity_millionths=out(p),prefix_purity_millionths=out(prev),ratio_millionths=out(ratio),beta_millionths=out(beta),gamma_millionths=out(gamma))
    if k==9:row['depth10_deterministic_mass_millionths']=out(deterministic_mass(G,H,eg,eh,p))
    return row


def main():
    a=argparse.ArgumentParser();a.add_argument('--depth',type=int,choices=(9,10),required=True);a.add_argument('--mode',choices=('algebra','gram','both'),default='both');args=a.parse_args()
    assert all(P%i for i in range(2,isqrt(P)+1))
    T=tensor(args.depth);r=dict(status='PASS_WEIGHTED_CARRY_CERTIFICATES')
    if args.mode in ('algebra','both'):r['algebra']=algebra(args.depth,T)
    if args.mode in ('gram','both'):r['gram']=gram_row(args.depth,T)
    print(json.dumps(r,indent=2,sort_keys=True))

if __name__=='__main__':main()
