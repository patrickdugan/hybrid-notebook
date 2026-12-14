#!/usr/bin/env python3
"""Exact local carry-history entropy certificate; Python 3.10+ and NumPy.
No stationary Gram solve or depth-dependent large carry-rank calculation.
"""
from fractions import Fraction as F
from hashlib import sha256
from itertools import product
from math import isqrt
from pathlib import Path
import json
import numpy as np

PARENT = '4f380f8df6ee96b10e6ae300965ceae45cedcb56'
I = np.eye(4,dtype=np.int64)
W = np.array([[(-1)**((i&j).bit_count()%2) for j in range(4)] for i in range(4)],dtype=np.int64)
assert np.array_equal(W@W,4*I)


def local(sign):
    A=np.zeros((2,2,4,4),dtype=np.int64)
    for c in range(2):
        for i in range(4):
            x,y=i&1,i>>1; z=y+sign*(x+c)
            A[c,(z//2)&1,x+2*(z&1),i]=1
    B=A@W
    C=np.stack((B[:,0]+B[:,1],B[:,0]-B[:,1]),axis=1)
    for c in range(2):
        assert np.array_equal(sum(B[c,d].T@B[c,d] for d in range(2)),4*I)
        for e in range(2):assert np.array_equal(C[c,e].T@C[c,e],4*I)
    return B,C


def orbit(t):
    a,b,c,d=t
    return {(a,b,c,d),(b,a,d,c),(c,d,a,b),(d,c,b,a)}


def idx(t):
    return ((t[0]*4+t[1])*4+t[2])*4+t[3]


def compressed(C):
    T=sum(np.kron(np.kron(C[c,d],C[c,e]),np.kron(C[b,d],C[b,e]))
          for c,b,d,e in product(range(2),repeat=4))
    assert not np.any(T%4)
    T=T//4
    O=[];seen=set()
    for t in product(range(4),repeat=4):
        if t in seen:continue
        u=orbit(t);seen.update(u);O.append(sorted(map(idx,u)))
    assert len(O)==76 and sorted(map(len,O))==[1]*4+[2]*18+[4]*54
    M=np.array([[sum(int(T[o[0],j]) for j in p) for p in O] for o in O],dtype=np.int64)
    for a,o in enumerate(O):
        for i in o:
            for b,p in enumerate(O):assert sum(int(T[i,j]) for j in p)==M[a,b]
    z=np.array([int(i//64==(i//16)%4 and (i//4)%4==i%4) for i in range(256)],dtype=np.int64)
    assert all(all(z[i]==z[o[0]] for i in o) for o in O)
    w=np.array(list(map(len,O)),dtype=object); v=np.array([int(z[o[0]]) for o in O],dtype=object)
    assert int(np.dot(w,v*v))==16
    return M,w,v


def digest(x):
    return sha256(json.dumps(x,separators=(',',':'),sort_keys=True).encode()).hexdigest()


def ceildiv(a,b):return -(-a//b)


def weighted_norm2(x,w):return int(np.dot(w,x*x))


def frob4(A,w):
    # Four times weighted Frobenius squared of the integer matrix.
    return sum(int(4*w[i]//w[j])*int(A[i,j])**2 for i in range(len(w)) for j in range(len(w)))


def independent_small(B,M,w,v):
    checked=0; entries=0; rows=[]
    for L in range(1,5):
        D=1<<L
        for signs in product(range(2),repeat=L):
            U=np.empty((D,D,4,4),dtype=np.int64)
            for c,d in product(range(D),repeat=2):
                R=I.copy()
                for j,a in enumerate(signs):R=B[a][c>>j&1,d>>j&1]@R
                U[c,d]=R
            X=U.transpose(0,2,3,1).reshape(16*D,D); G=X.T@X
            a=sum(int(z)**2 for z in G.ravel()); b=int(np.trace(G))**2
            y=v.copy()
            for s in signs:y=M[s].astype(object)@y
            numerator=int(np.dot(w,v*y)); denominator=16*64**L
            assert a*denominator==b*numerator
            assert int(np.trace(G))==4*8**L
            checked+=1;entries+=X.size
            if signs==(0,)*L:rows.append(dict(L=L,purity=str(F(a,b))))
    return dict(sign_words=checked,tensor_entries=entries,homogeneous_rows=rows)


def homogeneous(M,w,v):
    A=M.astype(object); isolation=None
    for h in (1,2,4,8,16,32,64,128,256,512,1024):
        if h>1:A=A@A
        if h==128:
            n=frob4(A,w)*10000**(2*h);d=4*(64*5548)**(2*h)
            assert n<2*d
            isolation=dict(power=h,threshold='5548/10000',frob_squared_ratio_upper_ppm=ceildiv(10**6*n,d))
        if h==1024:
            n=frob4(A,w)*10000**(2*h);d=4*(64*5549)**(2*h)
            assert n<d
            upper=dict(power=h,contraction='5549/10000',frob_squared_ratio_upper_ppm=ceildiv(10**6*n,d))
    y=v.copy();worst=(-1,-1)
    for r in range(1024):
        n=weighted_norm2(y,w)*10000**(2*r);d=16*(64*5549)**(2*r)
        assert 10000*n<=10201*d
        worst=max(worst,(ceildiv(10**6*n,d),r))
        y=M.astype(object)@y
    return dict(power_contraction=upper,one_eigenvalue_isolation=isolation,
                residue_count=1024,residue_norm_constant='101/100',worst_residue_squared_ratio_upper_ppm=worst[0],worst_residue=worst[1])


def mixed(M,w,v):
    N=len(w);rowbound=max(int(np.max(np.sum(np.abs(A),axis=1))) for A in M)
    worst=(-1,'');maxsafe=0;residues=0;leaves=0
    def walk(A,word):
        nonlocal worst,maxsafe,residues,leaves
        h=len(word)
        if h==8:
            val=frob4(A,w);worst=max(worst,(val,word));leaves+=1;return
        y=A.astype(object)@v
        assert weighted_norm2(y,w)*100**(2*h)<=16*(64*57)**(2*h)
        residues+=1
        for s,N0 in enumerate(M):
            bound=int(np.max(np.abs(A)))*rowbound;assert bound<2**63
            maxsafe=max(maxsafe,bound)
            walk(N0@A,word+str(s))
    walk(np.eye(N,dtype=np.int64),'')
    n=worst[0]*100**16;d=4*(64*57)**16;assert n<d and leaves==256 and residues==255
    return dict(block_length=8,contraction='57/100',block_words=leaves,residue_words=residues,
                worst_word=worst[1],frob_squared_ratio_upper_ppm=ceildiv(10**6*n,d),max_int64_accumulator_bound=maxsafe)


def trim(a,p):
    a=[int(x)%p for x in a]
    while a and not a[-1]:a.pop()
    return a


def gcd_degree_mod(a,b,p):
    a,b=trim(a,p),trim(b,p)
    while b:
        z=pow(b[-1],-1,p)
        while a and len(a)>=len(b):
            k=len(a)-len(b);c=a[-1]*z%p
            for i,x in enumerate(b):a[i+k]=(a[i+k]-c*x)%p
            a=trim(a,p)
        a,b=b,a
    return len(a)-1


def rat_sign(a,x,y):
    z=sum(c*x**i*y**(len(a)-1-i) for i,c in enumerate(a))
    return (z>0)-(z<0)


def scalar_pole(M,w,v):
    p=json.loads(Path(__file__).with_name('carry_local_entropy_poly.json').read_text())['annihilator_ascending']
    d=len(p)-1;assert d==52 and p[-1]==1 and p[0]==0
    A=M.astype(object);x=v.copy();z=np.zeros(len(v),dtype=object);mom=[]
    for i,c in enumerate(p):
        z+=c*x
        if i<d:mom.append(int(np.dot(w,v*x)))
        x=A@x
    assert not any(z)
    q=p[::-1];num=[sum(q[j]*mom[i-j] for j in range(i+1)) for i in range(d)]
    q=q[:-1];prime=1009
    assert all(prime%d for d in range(2,isqrt(prime)+1)) and len(q)==len(num)==52
    assert q[-1]%prime and num[-1]%prime and gcd_degree_mod(q,num,prime)==0
    signs=[rat_sign(q,10000,64*a) for a in (5548,5549)]
    assert signs==[-1,1]
    return dict(vector_annihilator_degree=d,denominator_degree=len(q)-1,numerator_degree=len(num)-1,
                coprimality_prime=prime,gcd_degree_mod=0,reciprocal_denominator_signs=signs,
                root_bracket=['0.5548','0.5549'],numerator_sha256=digest(num),denominator_sha256=digest(q),
                first_moment_sha256=digest(mom))


def ceil_log2_fraction(x):
    a,b=x.numerator,x.denominator
    k=max(0,a.bit_length()-b.bit_length())
    while b*(1<<k)<a:k+=1
    while k and b*(1<<(k-1))>=a:k-=1
    return k


def examples():
    rows=[]
    for L in (16,32,64,128,256):
        u=F(101,100)*F(5549,10000)**L;m=F(57,100)**L
        rows.append(dict(L=L,homogeneous_rank_lower=ceildiv(u.denominator,u.numerator),
            homogeneous_hard_crossings_at_delta_0_1=ceil_log2_fraction(F(81,100)/u),
            arbitrary_sign_hard_crossings_at_delta_0_1=ceil_log2_fraction(F(81,100)/m)))
    return rows


def run():
    B,C=zip(*(local(s) for s in (1,-1)))
    assert all(np.array_equal(4*C[1][c,e],W@C[0][c,e].T@W) for c,e in product(range(2),repeat=2))
    M0,w,v=compressed(C[0]);M1,w1,v1=compressed(C[1]);assert np.array_equal(w,w1) and np.array_equal(v,v1)
    M=(M0,M1)
    return dict(status='PASS_EXACT_LOCAL_CARRY_ENTROPY',parent=PARENT,orbit_dimension=76,
        orbit_sizes={'1':4,'2':18,'4':54},transfer_denominator=64,
        transfer_hashes=[digest(A.tolist()) for A in M],
        independent_small=independent_small(B,M,w,v),homogeneous=homogeneous(M0,w,v),
        mixed=mixed(M,w,v),scalar_pole=scalar_pole(M0,w,v),examples=examples(),qpu_seconds=0,native_compilations=0)

if __name__=='__main__':print(json.dumps(run(),sort_keys=True,indent=2))
