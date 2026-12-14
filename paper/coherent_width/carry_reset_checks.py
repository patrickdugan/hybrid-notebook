#!/usr/bin/env python3
"""Targeted carry endpoint/reset and matrix-lift composition certificates.

Exact integers and prime-field elimination; NumPy only. No full Gram or
operator Schmidt rank sweep. Only the depth-ten endpoint matrix is ranked.
"""
from hashlib import sha256
from itertools import product
from math import isqrt
import json
import numpy as np

PARENT = '949a21dea3d5297b11bafe33854cd830221b6192'
P = 1009
W = np.array([[(-1)**((i & j).bit_count()%2) for j in range(4)] for i in range(4)], dtype=np.int64)
I = np.eye(4, dtype=np.int64)
B = np.zeros((2,2,4,4), dtype=np.int64)
for c in range(2):
    for i in range(4):
        x,y=i&1,i>>1; z=x+y+c
        B[c,z>>1,x+2*(z&1),i]=1
B=B@W
s=np.array([0,1,0,0], dtype=np.int64)
t=np.array([1,-1,-1,1], dtype=np.int64)
S=np.array([[1,0,0,-1],[0,1,0,1]], dtype=np.int64)


def physical(n,c,d):
    R=I.copy()
    for j in range(n):
        R=B[(c>>j)&1,(d>>j)&1]@R
    return R


def determinant(M):
    # 4x4, permutation formula over unbounded Python integers.
    from itertools import permutations
    return sum((-1)**sum(p[i]>p[j] for i in range(4) for j in range(i+1,4)) *
               int(M[0,p[0]])*int(M[1,p[1]])*int(M[2,p[2]])*int(M[3,p[3]])
               for p in permutations(range(4)))


def reset_and_boundary():
    assert np.array_equal(B[0,1],np.outer(s,t)) and int(t@s)==-1
    # Lexicographic c,d pairs; temporal bits are little endian.
    choices=((0,0),(0,1),(0,2),(1,0))
    kets=np.stack([physical(2,c,d)@s for c,d in choices]); bras=np.stack([t@physical(2,c,d) for c,d in choices])
    kd,bd=determinant(kets),determinant(bras)
    assert kd==8 and bd==-192
    # Direct exact checks of reset factorization (illustrative; proof is general).
    count=0
    for n,m in [(0,0),(0,2),(1,1),(2,2),(2,3),(3,2)]:
        for c0,d0,c1,d1 in product(range(1<<n),range(1<<n),range(1<<m),range(1<<m)):
            c=c0+(c1<<(n+1));d=d0+(1<<n)+(d1<<(n+1))
            lhs=int(t@physical(n+m+1,c,d)@s)
            rhs=int(t@physical(m,c1,d1)@s)*int(t@physical(n,c0,d0)@s)
            assert lhs==rhs;count+=1
    return dict(reset=B[0,1].tolist(), choices=[list(x) for x in choices],
                ket_basis=kets.tolist(),bra_basis=bras.tolist(),ket_det=kd,bra_det=bd,
                reset_factorization_checks=count)


def endpoint_rank():
    n=10;D=1<<n
    # Only one endpoint ket, so the temporary tensor has four coordinates,
    # rather than a 4x4 physical matrix for every pair of histories.
    V=s.astype(np.int32)[None,None,:,None]
    U=B.astype(np.int32)
    assert 4**n<2**31
    for j in range(n):
        V=np.concatenate([np.concatenate([U[c,d]@V for d in (0,1)],axis=1) for c in (0,1)],axis=0)
    M=(t@V[:,:,:,0].astype(np.int64)[...,None])[:,:,0]
    assert M.shape==(D,D)
    for c,d in product((0,1,D//2,D-1,D//3),repeat=2):
        assert int(M[c,d])==int(t@physical(n,c,d)@s)
    Z=M%P;gram_hash=sha256(np.array(Z,dtype='<i8',order='C').tobytes()).hexdigest()
    assert all(P%d for d in range(2,isqrt(P)+1))
    k=0;piv=[]
    for j in range(D):
        z=np.flatnonzero(Z[k:,j])
        if not len(z):continue
        i=k+int(z[0]); Z[[i,k]]=Z[[k,i]]; a=int(Z[k,j]);piv.append((i,j,a))
        Z[k,j:]=Z[k,j:]*pow(a,-1,P)%P
        Z[k+1:,j:]=(Z[k+1:,j:]-Z[k+1:,j,None]*Z[None,k,j:])%P
        k+=1
        if k==D:break
    assert k==638
    # Exact rational interval for the resulting exponential rate.
    q=10**7; lo=17988033; hi=17988034
    assert lo**11 < 638*q**11 < hi**11
    counts={str(L):str(638**((L+1)//11)) for L in (10,16,21,32,43,64,100,1100)}
    return dict(depth=n,dimension=D,prime=P,rank_mod=k,max_abs_entry=int(np.max(np.abs(M))),
                endpoint_sha256=sha256(np.array(M,dtype='<i8',order='C').tobytes()).hexdigest(),
                reduced_matrix_sha256=gram_hash,pivots_sha256=sha256(json.dumps(piv,separators=(',',':')).encode()).hexdigest(),
                independent_entry_checks=25,base_interval=['1.7988033','1.7988034'],all_depth_lower_bounds=counts)


def memory_failure():
    # A loop L(d) can have forward/backward lift certificates with
    # memory-dependent input coefficients. Their product need not lift.
    A=np.zeros((2,2,2),dtype=np.int64);A[0,0,1]=1
    C=np.zeros((2,2,2),dtype=np.int64);C[1]=[[1,0],[1,0]]
    # Integer coefficients for the two one-letter loops, scaled by 2.
    # X(c) has source in its row and target in its column;
    # Y(c) has target in its row and source in its column.
    X_A=np.array([[[0,0],[0,1]],[[0,0],[0,0]]]);Y_A=np.array([[[1,0],[0,0]],[[0,0],[0,0]]])
    X_C=np.array([[[0,0],[0,0]],[[1,0],[0,0]]]);Y_C=np.array([[[0,0],[0,0]],[[1,1],[1,1]]])
    for L,X,Y in [(A,X_A,Y_A),(C,X_C,Y_C)]:
        for d in (0,1):
            assert np.array_equal(sum(B[c,d]@S.T@X[c] for c in (0,1)),2*S.T@L[d])
            assert np.array_equal(sum(Y[c]@S@B[c,d] for c in (0,1)),2*L[d]@S)
    # First C then A, i.e. L(d1,d2)=A[d2] C[d1].
    bad=np.stack([A[d>>1]@C[d&1] for d in range(4)])
    f=np.array([0,0,0,0,1,0,-1,0,0,0,0,0,1,0,0,0]).reshape(4,4)
    g=np.array([1,-1,-2,0,1,1,0,0,0,0,0,0,0,0,0,0]).reshape(4,4)
    for c in range(4):
        for v in S:
            assert sum(int(f[d]@physical(2,c,d)@v) for d in range(4))==0
            assert sum(int(v@physical(2,c,d)@g[d]) for d in range(4))==0
    forward_pair=sum(f[d]@S.T@bad[d] for d in range(4))
    backward_pair=sum(bad[d]@S@g[d] for d in range(4))
    assert forward_pair.tolist()==backward_pair.tolist()==[1,0]
    return dict(plane=S.tolist(),one_letter_scale=2,
                first_loop=A.tolist(),second_loop=C.tolist(),
                first_forward_coeff=X_A.tolist(),first_backward_coeff=Y_A.tolist(),
                second_forward_coeff=X_C.tolist(),second_backward_coeff=Y_C.tolist(),
                composed_second_then_first=bad.tolist(),forward_annihilator=f.tolist(),backward_annihilator=g.tolist(),
                forward_pairing=forward_pair.tolist(),backward_pairing=backward_pair.tolist(),
                local_lift_scalar_equations=64,annihilator_equations=16)


def run():
    return dict(status='PASS_EXACT_RESET_GROWTH_AND_MEMORY_OBSTRUCTION',parent=PARENT,
                reset=reset_and_boundary(),endpoint_rank=endpoint_rank(),memory_failure=memory_failure(),
                qpu_seconds=0,native_compilations=0)

if __name__=='__main__':
    print(json.dumps(run(),indent=2,sort_keys=True))
