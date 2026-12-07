#!/usr/bin/env python3
"""TG-04 exact rational dual bases and redundant tile caches. Synthetic only."""
from collections import Counter
from fractions import Fraction as F
from itertools import combinations, product
from math import lcm
import json, random, sys, time, statistics

I=(0,1,2,3,4,5,6,7,8,9,10,12)
R={11:(-1,1,-1,1,0,0,0,0,1,-1,1,0),13:(0,0,1,-1,0,0,-1,1,-1,1,0,1),14:(-1,0,1,0,1,0,-1,0,-1,0,1,1),15:(-1,0,0,1,0,1,-1,0,0,-1,1,1)}
W=tuple(R[i] if i in R else tuple(int(j==I.index(i)) for j in range(12)) for i in range(16))
K=tuple(tuple(int(j==d)-(W[d][I.index(j)] if j in I else 0) for j in range(16)) for d in R)


def inv(m):
    n=len(m); a=[[F(x) for x in row]+[F(i==j) for j in range(n)] for i,row in enumerate(m)]
    for j in range(n):
        k=next((k for k in range(j,n) if a[k][j]),None)
        if k is None: return None
        a[j],a[k]=a[k],a[j]; d=a[j][j]; a[j]=[v/d for v in a[j]]
        for k in range(n):
            if k!=j and a[k][j]:
                d=a[k][j]; a[k]=[x-d*y for x,y in zip(a[k],a[j])]
    return tuple(tuple(row[n:]) for row in a)


def mat(a,b): return tuple(tuple(sum(x*y for x,y in zip(row,col)) for col in zip(*b)) for row in a)
def nz(v): return sum(x!=0 for x in v)
def bits(s): return (i for i in range(16) if s>>i&1)
def selectrows(a,ids): return tuple(a[i] for i in ids)
def sp(v): return tuple((i,int(x)) for i,x in enumerate(v) if x)


def independent(v,b):
    p=65537; a=[x%p for x in v]
    for j,r in sorted(b.items()):
        if a[j]: a=[(x-a[j]*y)%p for x,y in zip(a,r)]
    j=next((j for j,x in enumerate(a) if x),None)
    if j is None: return False
    d=pow(a[j],-1,p); b[j]=[(x*d)%p for x in a]; return True


def tile_rows(n):
    k=n//4; rows=[]
    for a,b in product(range(4),repeat=2):
        row=[0]*(4*n)
        for x in range(a*k,(a+1)*k):
            for y in range(b*k,(b+1)*k):
                for i in (x,n+y,2*n+(x+y)%n,3*n+(x-y)%n): row[i]+=1
        rows.append(tuple(row))
    return tuple(rows)


def dual_search():
    assert mat(K,W)==((0,)*12,)*4
    cols=tuple(zip(*K)); assert len(set(cols))==16 and all(sum(x*x for x in c)>0 and sum(c)%2 for c in cols)
    assert all(tuple(-x for x in c) in cols for c in cols)
    balanced=[]; pairs=[]
    for ids in combinations(range(16),4):
        for j in range(1,4):
            v=tuple((1 if ids.index(i) in (0,j) else -1) if i in ids else 0 for i in range(16))
            if all(sum(x*y for x,y in zip(row,v))==0 for row in K): balanced.append(v)
    for i,j in combinations(range(16),2):
        if tuple(-x for x in cols[i])==cols[j]: pairs.append(tuple(int(k in (i,j)) for k in range(16)))
    b={}; assert sum(independent(v,b) for v in balanced)==11 and len(balanced)==100 and len(pairs)==8
    # Frozen deterministic search over balanced bases; encoder score on 16,32 grids.
    a16=selectrows(tile_rows(16),I); a32=selectrows(tile_rows(32),I)
    rng=random.Random(20261215); best=None
    for trial in range(128):
        order=balanced[:]
        if trial: rng.shuffle(order)
        b={}; basis=[v for v in order if independent(v,b)]; assert len(basis)==11
        for pair in (pairs if trial==0 else (pairs[rng.randrange(len(pairs))],)):
            V=tuple(zip(*(basis+[pair]))); T=inv(selectrows(V,I)); assert T is not None and mat(V,T)==W
            d=lcm(*(x.denominator for row in T for x in row)); E=tuple(tuple(int(d*x) for x in row) for row in T)
            A=mat(E,a16); B=mat(E,a32)
            score=(sum(map(nz,A))+sum(map(nz,B)),d,max(abs(x) for row in B for x in row),sum(abs(x) for row in B for x in row))
            candidate=(score,V,E)
            if best is None or candidate<best: best=candidate
    score,V,E=best; d=score[1]; assert mat(V,E)==tuple(tuple(d*x for x in row) for row in W)
    return V,E,d,dict(balanced_candidates=len(balanced),pair_candidates=len(pairs),balanced_rank=11,search_trials=128,encoder_score=score)


def tile_frontier():
    # Restore a subset of the four omitted tiles in every valid integral tile basis.
    # Remaining missing tiles use the original 12-basis reconstruction.
    best={}; valid=integral=0
    for omit in combinations(range(16),4):
        keep=tuple(i for i in range(16) if i not in omit)
        A=inv(tuple(tuple(row[i] for i in omit) for row in K))
        if A is None: continue
        valid+=1
        M=tuple(tuple(-x for x in row) for row in mat(A,tuple(tuple(row[i] for i in keep) for row in K)))
        if any(x.denominator!=1 for row in M for x in row): continue
        integral+=1; M=tuple(tuple(int(x) for x in row) for row in M)
        assert mat(M,selectrows(W,keep))==selectrows(W,omit)
        for t in range(5):
            pats=tuple(product((0,1),repeat=t)); den=2**(t+1)
            for missing in combinations(range(4),t):
                rest=tuple(omit[j] for j in range(4) if j not in missing)
                score=0
                for col in range(12):
                    for pat in pats:
                        z=sum(p*M[i][col] for p,i in zip(pat,missing)); score+=int(z!=0)+int(z+1!=0)
                score+=len(rest)*(den//2)
                val=(F(score,den),keep,rest,tuple(omit[j] for j in missing))
                if 16-t not in best or val<best[16-t][0]: best[16-t]=(val,M,omit)
    assert (valid,integral)==(928,896)
    out={}
    for k,(val,M,omit) in best.items():
        score,keep,rest,missing=val; ids=keep+rest
        V=tuple(tuple(int(i==j) for j in ids) if i in ids else M[omit.index(i)]+(0,)*len(rest) for i in range(16))
        assert mat(V,selectrows(W,ids))==W
        out[k]=(V,ids,score)
    return out


def mask_stats(V):
    cols=tuple(zip(*V)); terms=l1=nonunit=0; maxabs=0; hist=Counter()
    for mask in range(65536):
        w=[sum(col[i] for i in bits(mask)) for col in cols]
        k=nz(w); terms+=k; l1+=sum(map(abs,w)); nonunit+=sum(abs(x)>1 for x in w); maxabs=max(maxabs,max(map(abs,w))); hist[k]+=1
    return dict(terms=terms,mean=terms/65536,l1=l1,nonunit=nonunit,maxabs=maxabs,hist=sorted(hist.items()))


def verify(V,E,d,frontier):
    rng=random.Random(20261216); checks=0; enc={}
    for n in (4,8,16,32,64):
        A=tile_rows(n); assert mat(W,selectrows(A,I))==A
        C=mat(E,selectrows(A,I)); assert mat(V,C)==tuple(tuple(d*x for x in row) for row in A)
        enc[n]=dict(dual_terms=sum(map(nz,C)),tile_terms=sum(map(nz,A)),dual_l1=sum(abs(x) for row in C for x in row))
        for k,(D,ids,score) in frontier.items():
            assert mat(D,selectrows(A,ids))==A; checks+=16*4*n
        checks+=16*4*n
        c=[rng.randrange(-10**9,10**9+1) for _ in range(4*n)]; r=[rng.randrange(10**6) for _ in c]
        y=mat(A,tuple(zip(c,r))); h=mat(C,tuple(zip(c,r)))
        for mask in range(65536) if n==16 else [rng.randrange(65536) for _ in range(256)]:
            ids=tuple(bits(mask)); w=tuple(sum(V[i][j] for i in ids) for j in range(12))
            z=tuple(sum(w[j]*h[j][k] for j in range(12)) for k in range(2))
            ref=tuple(sum(y[i][k] for i in ids) for k in range(2)); assert z==tuple(d*x for x in ref) and ref[1]>=0; checks+=2
    return checks,enc


def main():
    V,E,d,meta=dual_search(); front=tile_frontier(); checks,enc=verify(V,E,d,front)
    dual=mask_stats(V); assert dual['terms']==499712
    rows={k:dict(ids=ids,score=str(score),**mask_stats(D)) for k,(D,ids,score) in sorted(front.items())}
    assert all(rows[k]['mean']==float(front[k][2]) for k in front)
    print(json.dumps(dict(dual=dual,denominator=d,decoder=V,encoder_basis=E,search=meta,frontier=rows,encoder=enc,checks=checks),sort_keys=True,separators=(',',':')))

if __name__=='__main__': main()
