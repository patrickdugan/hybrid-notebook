#!/usr/bin/env python3
"""Exact upper certificates for arbitrary block covectors in carry row lifts.

NumPy for integer modular elimination and integer verification. A modular
nullspace is only a proposal for a rational annihilator. Reconstruct and check
annihilator vectors over Z before using any resulting rank lower bound.
"""
from fractions import Fraction as F
from math import gcd, lcm, isqrt
from itertools import product
from functools import lru_cache
from hashlib import sha256
import json
import numpy as np

P, Q = 1009, 1013
PARENT = 'dbfe6cda875a790049e93e6dcb57a3b08b70f16d'
W = np.array([[(-1)**((i&j).bit_count()%2) for j in range(4)] for i in range(4)], dtype=np.int64)
B = np.zeros((2,2,4,4), dtype=np.int64)
for c in range(2):
    for i in range(4):
        x,y=i&1,i>>1; s=x+y+c
        B[c,s>>1,x+2*(s&1),i]=1
B=B@W
I=tuple(tuple(int(i==j) for j in range(4)) for i in range(4))
S=((1,0,0,-1),(0,1,0,1))
ELL=((0,1),(1,0),(1,-1),(1,1))

def digest(x):
    return sha256(json.dumps(x,sort_keys=True,separators=(',',':')).encode()).hexdigest()

def rational_rref(rows,n):
    A=[list(map(F,r)) for r in rows if any(r)]; k=0; piv=[]
    for j in range(n):
        i=next((i for i in range(k,len(A)) if A[i][j]),None)
        if i is None: continue
        A[k],A[i]=A[i],A[k]; a=A[k][j]; A[k]=[x/a for x in A[k]]
        for i in range(len(A)):
            if i!=k and A[i][j]:
                a=A[i][j]; A[i]=[x-a*y for x,y in zip(A[i],A[k])]
        piv.append(j); k+=1
    return A[:k],piv

def rational_null(rows,n):
    A,p=rational_rref(rows,n); R=[]
    for j in range(n):
        if j in p: continue
        v=[F(0)]*n; v[j]=F(1)
        for i,k in enumerate(p):v[k]=-A[i][j]
        R.append(v)
    return R

def lift(sp,a,f):
    if not sp:return ()
    sp=np.array(sp,dtype=np.int64)
    X=np.einsum('cdij,sj->csdi',B,sp) if f else np.einsum('si,cdij->csdj',sp,B)
    N=rational_null(X.reshape(-1,8),8)
    A=[[ELL[a][0]*r[i]+ELL[a][1]*r[4+i] for i in range(4)] for r in N]
    R,_=rational_rref(rational_null(A,4),4)
    assert all(v.denominator==1 for r in R for v in r)
    return tuple(tuple(int(v) for v in r) for r in R)

def orbit(f):
    states=[I]; ix={I:0};T=[]
    for sp in states:
        row=[]
        for a in range(4):
            s=lift(sp,a,f)
            if s not in ix:
                assert len(states)<16
                ix[s]=len(states); states.append(s)
            row.append(ix[s])
        T.append(row)
    assert len(states)==16 and () in ix
    return [s for s in states if s], T

def rr(A,p=P):
    A=np.array(A,dtype=np.int64)%p; m,n=A.shape; k=0; piv=[]
    for j in range(n):
        z=np.flatnonzero(A[k:,j])
        if not len(z):continue
        i=k+int(z[0]); A[[i,k]]=A[[k,i]]
        A[k,j:]=A[k,j:]*pow(int(A[k,j]),-1,p)%p
        a=A[:,j].copy(); a[k]=0
        A[:,j:]=(A[:,j:]-a[:,None]*A[k,j:])%p
        piv.append(j); k+=1
        if k==m:break
    return A[:k],piv

def mod_null(A,p):
    R,piv=rr(A,p); n=A.shape[1]; other=[j for j in range(n) if j not in piv]
    X=np.zeros((len(other),n),dtype=np.int64)
    X[np.arange(len(other)),other]=1; X[:,piv]=-R[:,other].T%p
    return X,piv

def reconstruct(a,m):
    b=isqrt(m//2); r0,r1=m,int(a)%m; t0,t1=0,1
    while r1>b:
        q,r=divmod(r0,r1);r0,r1=r1,r;t0,t1=t1,t0-q*t1
    if abs(t1)>b or t1==0 or gcd(r1,t1)!=1:return None
    if t1<0:r1,t1=-r1,-t1
    return r1,t1

@lru_cache(None)
def tensor(n):
    assert 1<=n<=8 and 4**n<2**62
    T=np.eye(4,dtype=np.int64)[None,None,:,:]
    for _ in range(n):
        T=np.concatenate([np.concatenate([B[c,d]@T for d in range(2)],axis=1) for c in range(2)],axis=0)
    # Independent temporal-index checks with fixed bits, including endpoints.
    D=1<<n
    for c in (0,1,D//2,D-1):
        for d in (0,1,D//2,D-1):
            U=np.eye(4,dtype=np.int64)
            for j in range(n):U=B[c>>j&1,d>>j&1]@U
            assert np.array_equal(T[c,d],U)
    return T

@lru_cache(None)
def annihilator(n,sp,f):
    T=tensor(n); D=len(T); sp=np.array(sp,dtype=np.int64)
    X=np.einsum('cdij,sj->csdi',T,sp) if f else np.einsum('si,cdij->csdj',sp,T)
    X=X.reshape(-1,4*D)
    R0,p0=mod_null(X,P);R1,p1=mod_null(X,Q)
    assert p0==p1
    R=R0+P*((R1-R0)*pow(P,-1,Q)%Q)
    cache={int(v):reconstruct(v,P*Q) for v in np.unique(R)}
    candidates=[]
    for r in R:
        a=[cache[int(v)] for v in r]
        if any(v is None for v in a):continue
        den=lcm(*(b for _,b in a));row=[a*(den//b) for a,b in a]; g=gcd(*row);row=[x//g for x in row]
        if max(map(abs,row),default=0)*int(np.max(np.abs(X)))*4*D>=2**62:continue
        candidates.append(row)
    C=np.array(candidates,dtype=np.int64).reshape(-1,4*D)
    if len(C):C=C[np.all(C@X.T==0,axis=1)]
    # Every retained row annihilates the original integer matrix exactly.
    assert np.all(C@X.T==0)
    return C.reshape(-1,D,4),len(R0),len(C)

def constraints(A,sp):
    return np.concatenate([A@v for v in sp],axis=0)

def fixed_plane():
    rows=[]
    for n in range(1,9):
        a,ap,av=annihilator(n,S,True); b,bp,bv=annihilator(n,S,False)
        R,piv=rr(np.concatenate([constraints(a,S),constraints(b,S)])); upper=2**n-len(piv)
        assert upper==(1 if n%4==0 else 0)
        if n%4==0:
            t=S
            for i in '1100'*(n//4): t=lift(t,int(i),True)
            assert t==S
            t=S
            for i in '0011'*(n//4): t=lift(t,int(i),False)
            assert t==S
        rows.append(dict(block_length=n,dimension=upper,forward_proposals=ap,forward_verified=av,
            backward_proposals=bp,backward_verified=bv,constraint_rank_mod=len(piv)))
    return rows

def graph():
    FS,FT=orbit(True);BS,BT=orbit(False); assert len(FS)==len(BS)==15
    start=(FS.index(S),BS.index(S)); assert start==(4,8)
    V=list(product(range(15),repeat=2)); E={s:[] for s in V}; counts=[]
    for n in range(1,5):
        D=1<<n
        F0=[annihilator(n,s,True) for s in FS];G0=[annihilator(n,s,False) for s in BS]
        F=[[constraints(a,t) for t in FS] for a,_,_ in F0];G=[[constraints(a,t) for t in BS] for a,_,_ in G0]
        # Only exact annihilator rows are used. The resulting graph is a
        # supergraph of all realizable complex covector edges.
        count=0
        for f,b in V:
            for i in range(15):
                fc=F[f][i]
                if len(rr(fc)[1])==D:continue
                for j in range(15):
                    C=np.concatenate([fc,G[j][b]]);R,p=rr(C); dim=D-len(p)
                    if dim:E[f,b].append(((i,j),n,dim));count+=1
        seen={start};todo=[start]
        for s in todo:
            for t,_,_ in E[s]:
                if t not in seen:seen.add(t);todo.append(t)
        back={start}
        while True:
            new=back|{s for s in seen if any(t in back for t,_,_ in E[s])}
            if new==back:break
            back=new
        cycle=[(4,8),(5,5),(8,4),(7,7)]; assert back==set(cycle)
        inside=[(s,t,k,dim) for s in sorted(back) for t,k,dim in E[s] if t in back]
        expected=sorted((s,cycle[(i+k)%4],k,1) for i,s in enumerate(cycle) for k in range(1,n+1))
        assert sorted(inside)==expected
        # Exhibit the actual product covector on each internal edge by
        # exact one-letter lifts. Hence these one-dimensional bounds are tight.
        letters='0011' # computational covectors e_0^*,e_0^*,e_1^*,e_1^*
        for i,s in enumerate(cycle):
            for k in range(1,n+1):
                t=cycle[(i+k)%4]; mask=''.join('1' if letters[(i+j)%4]=='0' else '0' for j in range(k))
                sp=FS[s[0]]
                for a in mask:sp=lift(sp,int(a),True)
                assert sp==FS[t[0]]
                sp=BS[t[1]]
                for a in mask[::-1]:sp=lift(sp,int(a),False)
                assert sp==BS[s[1]]
        counts.append(dict(block_cap=n,edges_at_length=count,reachable_states=len(seen),return_component_size=len(back),
            return_edges=len(inside),min_verified_annihilators=min(v for a,p,v in F0+G0),
            supergraph_sha256=digest([[list(s),[(list(t),k,dim) for t,k,dim in E[s]]] for s in V])))
    return dict(forward_states=FS,backward_states=BS,forward_orbit_sha256=digest(FT),backward_orbit_sha256=digest(BT),
        start=start,cycle=cycle,computational_cycle=letters,counts=counts)

def run():
    assert all(p%d for p in (P,Q) for d in range(2,isqrt(p)+1))
    return dict(status='PASS_EXACT_BLOCK_LOOP_UPPER_CERTIFICATES',parent=PARENT,primes=[P,Q],fixed_plane=fixed_plane(),
                finite_state_graph=graph(),qpu_seconds=0,native_compilations=0)

if __name__=='__main__':print(json.dumps(run(),sort_keys=True,indent=2))
