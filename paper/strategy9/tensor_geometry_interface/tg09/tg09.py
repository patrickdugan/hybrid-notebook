#!/usr/bin/env python3
"""Exact multiresolution interfaces for four generic periodic projections."""
import json
import random
import struct
from itertools import product

P = 65537


def aligned_rank(m):
    return 4*m - (3 if m % 2 else 4)


def shifted_rank(n, k):
    return 4*(n-k)+1-int(n % 2 == 0 and k % 2 == 1)


def profile(n, k, d):
    a = [0]*n
    for x in range(k):
        for y in range(k):
            a[(x, y, x+y, x-y)[d] % n] += 1
    return [(i,v) for i,v in enumerate(a) if v]


def incidence(n, profiles, x, y):
    out = {}
    for d, t in enumerate((x,y,x+y,x-y)):
        for j,v in profiles[d]:
            out[d*n+(t+j)%n] = v % P
    return out


def witness_rank(n, m, shifted):
    k = n//m
    p = [profile(n,k,d) for d in range(4)]
    points = list(product(range(0,n,1 if shifted else k),repeat=2))
    random.Random(20261229+n*100+m+int(shifted)).shuffle(points)
    goal = shifted_rank(n,k) if shifted else aligned_rank(m)
    basis = {}
    for count,(x,y) in enumerate(points,1):
        row = incidence(n,p,x,y)
        while row:
            j = min(row); a = row[j]
            if j not in basis:
                inv = pow(a,-1,P)
                basis[j] = {i:v*inv%P for i,v in row.items()}
                break
            for i,v in basis[j].items():
                z = (row.get(i,0)-a*v)%P
                if z: row[i] = z
                elif i in row: del row[i]
        if len(basis) == goal:
            return dict(n=n,m=m,shifted=shifted,rank_lower=len(basis),rows_examined=count,rows_available=len(points))
    raise AssertionError((n,m,shifted,len(basis),goal))


def normalize(lines):
    x,y,s,d = lines; m = len(x); q = 1 if m%2 else 2
    a,b = x[0],y[0]; c = s[:q]
    return ([v-a for v in x],[v-b for v in y],
            [v-c[i%q] for i,v in enumerate(s)],
            [v+a+b+c[i%q] for i,v in enumerate(d)])


def raw(n,m,c):
    k=n//m
    return tuple([sum(v*c[d*n+(k*a+j)%n] for j,v in profile(n,k,d)) for a in range(m)] for d in range(4))


def pack(g):
    x,y,s,d=g; q=1 if len(x)%2 else 2
    assert x[0]==y[0]==0 and all(v==0 for v in s[:q])
    return x[1:]+y[1:]+s[q:]+d


def unpack(m,p):
    q=1 if m%2 else 2
    assert len(p)==aligned_rank(m)
    return ([0]+p[:m-1],[0]+p[m-1:2*m-2],
            [0]*q+p[2*m-2:3*m-2-q],p[3*m-2-q:])


def coarsen(g):
    x,y,s,d=g; n=len(x); m=n//2
    assert m>=2 and m%2==0
    return normalize(([2*(x[2*i]+x[2*i+1]) for i in range(m)],
        [2*(y[2*i]+y[2*i+1]) for i in range(m)],
        [s[2*i]+2*s[2*i+1]+s[(2*i+2)%n] for i in range(m)],
        [d[(2*i-1)%n]+2*d[2*i]+d[2*i+1] for i in range(m)]))


def details(g):
    x,y,s,d=g; n=len(x); m=n//2
    assert m>=2 and m%2==0
    return x[1::2]+y[1::2]+s[2::2]+[s[3]]+d[1::2]


def half(v):
    assert v%2==0
    return v//2


def refine(coarse,detail):
    X,Y,S,D=coarse; m=len(X); n=2*m
    assert m>=2 and m%2==0 and len(detail)==4*m
    x,y,s,d=([0]*n for _ in range(4))
    x[1::2]=detail[:m]; y[1::2]=detail[m:2*m]
    s[2::2]=detail[2*m:3*m-1]; s[3]=detail[3*m-1]
    d[1::2]=detail[3*m:]
    for i in range(1,m):
        x[2*i]=half(X[i])+x[1]-x[2*i+1]
        y[2*i]=half(Y[i])+y[1]-y[2*i+1]
    x0,y0=2*x[1],2*y[1]
    sp=[s[2],s[2]+2*s[3]+s[4%n]]
    for i in range(2,m):
        s[2*i+1]=half(S[i]+sp[i%2]-s[2*i]-s[(2*i+2)%n])
    for i in range(m):
        d[2*i]=half(D[i]-x0-y0-sp[i%2]-d[(2*i-1)%n]-d[2*i+1])
    return x,y,s,d


def tile_values(g):
    x,y,s,d=g; m=len(x)
    return [x[a]+y[b]+s[(a+b)%m]+d[(a-b)%m] for a,b in product(range(m),repeat=2)]


def direct(n,m,c):
    k=n//m; out=[0]*(m*m)
    for x,y in product(range(n),repeat=2):
        out[(x//k)*m+y//k]+=sum(c[d*n+t%n] for d,t in enumerate((x,y,x+y,x-y)))
    return out


def stream_ledger(levels, epochs):
    # All arms retain their finest received resolution in an epoch, deriving coarse queries locally.
    totals=dict(full_tiles=0,progressive_tiles=0,rank_replace=0,progressive=0,eager_finest=0)
    for requests in epochs:
        last=0
        if requests: totals['eager_finest']+=aligned_rank(levels[-1])
        for m in requests:
            if m<=last: continue
            totals['full_tiles']+=m*m
            totals['progressive_tiles']+=m*m-last*last
            totals['rank_replace']+=aligned_rank(m)
            totals['progressive']+=aligned_rank(m)-(aligned_rank(last) if last else 0)
            last=m
        assert last==max(requests,default=0)
    return totals


def run():
    rank_cases=[]
    cases=[(12,1),(12,2),(12,3),(12,4),(12,6),(12,12),
           (15,3),(15,5),(15,15),(16,2),(16,4),(16,8),(16,16),(24,3),(24,6),
           (32,4),(32,8),(32,16),(64,4),(64,8),(64,16),(64,32),(64,64)]
    for n,m in cases:
        for shifted in (False,True): rank_cases.append(witness_rank(n,m,shifted))
    rng=random.Random(20261229); checks=dict(tile=0,pack=0,wire=0,coarsen=0,refine=0,union=0,linear_basis=0); hier=[]; maxabs=0
    def wire(p):
        msg=struct.pack('<'+'q'*len(p),*p)
        z=list(struct.unpack('<'+'q'*len(p),msg)); assert z==p
        checks['wire']+=len(p); return z
    # Verify the refinement identity on an entire basis, independent of coefficient fixtures.
    for m in (4,8,16,32,64):
        for j in range(aligned_rank(m)):
            p=[0]*aligned_rank(m); p[j]=1; g=unpack(m,p)
            assert refine(coarsen(g),details(g))==g; checks['linear_basis']+=4*m
    for n,m in ((12,1),(12,3),(15,3),(15,5),(15,15)):
        for _ in range(2):
            c=[rng.randrange(-10**9,10**9+1) for _ in range(4*n)]
            g=normalize(raw(n,m,c)); p=pack(g); assert unpack(m,wire(p))==g
            checks['pack']+=4*m; maxabs=max(maxabs,max(map(abs,p)))
            assert tile_values(g)==direct(n,m,c); checks['tile']+=m*m
    for n in (16,32,64):
        levels=[2**i for i in range(1,n.bit_length())]
        for seed in range(4):
            c=[rng.randrange(-10**9,10**9+1) for _ in range(4*n)]
            r=[rng.randrange(10**6) for _ in range(4*n)]
            for lane in (c,r):
                norm={m:normalize(raw(n,m,lane)) for m in levels}
                for m in levels:
                    g=norm[m]; p=pack(g); assert len(p)==aligned_rank(m) and unpack(m,wire(p))==g
                    checks['pack']+=4*m; maxabs=max(maxabs,max(map(abs,p)))
                    got=tile_values(g); want=direct(n,m,lane); assert got==want
                    checks['tile']+=m*m
                    if lane is r: assert min(got)>=0
                    for q in range(32):
                        mask=[i for i in range(m*m) if rng.randrange(4)==0]
                        assert sum(got[i] for i in mask)==sum(want[i] for i in mask)
                        checks['union']+=1
                g=unpack(2,wire(pack(norm[2])))
                for m in levels[1:]:
                    assert coarsen(norm[m])==norm[m//2]; checks['coarsen']+=2*m
                    t=details(norm[m]); assert len(t)==aligned_rank(m)-aligned_rank(m//2)
                    maxabs=max(maxabs,max(map(abs,t))); g=refine(g,wire(t)); assert g==norm[m]; checks['refine']+=4*m
        streams={'ascending':[levels]*8,'jumps_revisit':[[2,8,4,n,2,n]]*8,
                 'short_lived':[[2,4],[2],[4],[2,8],[2],[4],[2],[2,4]],
                 'mixed':[[2,4,n],[2],[2,8],[4,2],[n],[2,4],[2],[4,n]]}
        hier.append(dict(n=n,levels=levels,ranks=[aligned_rank(m) for m in levels],
                         per_stream={name:stream_ledger(levels,ep) for name,ep in streams.items()}))
    # Exact reconstruction is a rationally invertible map, but arbitrary invalid detail can be rejected.
    bad=[0]*8; bad[0]=1; invalid=0
    g=([0,1],[0,0],[0,0],[0,0])
    try: refine(g,bad)
    except AssertionError: invalid+=1
    assert invalid==1 and maxabs<2**63
    return dict(rank_cases=rank_cases,checks=checks,invalid_detail_rejections=invalid,max_abs_coordinate=maxabs,hierarchies=hier)


if __name__=='__main__':
    print(json.dumps(run(),sort_keys=True,separators=(',',':')))
