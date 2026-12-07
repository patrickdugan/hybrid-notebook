#!/usr/bin/env python3
"""Exact tile-interface and CPU timing pilot. Standard library only."""
import json, random, statistics, time, sys

IDS = (0,1,2,3,4,5,6,7,8,9,10,12)
REL = {11: (-1,1,-1,1,0,0,0,0,1,-1,1,0),
       13: (0,0,1,-1,0,0,-1,1,-1,1,0,1),
       14: (-1,0,1,0,1,0,-1,0,-1,0,1,1),
       15: (-1,0,0,1,0,1,-1,0,0,-1,1,1)}
W = tuple(REL[i] if i in REL else tuple(int(j==IDS.index(i)) for j in range(12)) for i in range(16))
ARMS = ('grouped','structured','grid','eager12','repeat12','rent12','lazy12')
SHAPES = ('stable','churn','sparse','mixed','random','repeat')


def bits(m):
    while m:
        b = m & -m
        yield b.bit_length()-1
        m ^= b


def tiles(n):
    k=n//4
    return tuple(sum(1<<(y*n+x) for x in range(a*k,(a+1)*k) for y in range(b*k,(b+1)*k)) for a in range(4) for b in range(4))


def indices(n,p):
    y,x=divmod(p,n)
    return (x,n+y,2*n+(x+y)%n,3*n+(x-y)%n)


def incidence(n,m):
    a=[0]*(4*n)
    for p in bits(m):
        for j in indices(n,p): a[j]+=1
    return tuple(a)


def sparse(a): return tuple((i,x) for i,x in enumerate(a) if x)


def dot(a,c,r): return (sum(x*c[i] for i,x in a),sum(x*r[i] for i,x in a))


def rank(a,p=65537):
    b={}
    for row in a:
        v=list(row)
        for i in sorted(b):
            if v[i]: v=[(x-v[i]*y)%p for x,y in zip(v,b[i])]
        j=next((j for j,x in enumerate(v) if x),None)
        if j is not None: b[j]=[(x*pow(v[j],-1,p))%p for x in v]
    return len(b)


def certify(n):
    masks=tiles(n); a=tuple(incidence(n,m) for m in masks); basis=tuple(a[i] for i in IDS)
    assert rank(basis)==12
    for i in range(16):
        assert tuple(sum(w*b[j] for w,b in zip(W[i],basis)) for j in range(4*n))==a[i]
    return masks,a,tuple(map(sparse,basis))


def roster(n,seed,shape):
    rng=random.Random(seed); masks=tiles(n); out=[]; coeff=None
    life={'stable':12,'churn':1,'sparse':4,'mixed':4,'random':12,'repeat':12}[shape]
    def union(s): return sum(masks[i] for i in bits(s))
    for b in range(24):
        if b%life==0:
            coeff=(tuple(rng.randrange(-10**9,10**9+1) for _ in range(4*n)),tuple(rng.randrange(0,10**6) for _ in range(4*n)))
        q=[]
        for j in range(8):
            if shape=='random' or (shape=='mixed' and j%4==0): m=sum(1<<p for p in range(n*n) if rng.randrange(4)==0)
            elif shape=='sparse': m=union(1<<rng.randrange(16))
            elif shape=='repeat': m=union((0x3333,0xcccc,0x5555,0xaaaa)[rng.randrange(4)])
            else: m=union(rng.randrange(1,65536))
            q.append(m)
        out.append((b//life,coeff,tuple(q)))
    return out


def reference(n,stream):
    return [tuple(sum(v[i] for p in bits(m) for i in indices(n,p)) for v in coeff) for _,coeff,qs in stream for m in qs]


def run(n,stream,arm):
    start=time.perf_counter_ns(); structured=arm not in ('grouped','grid'); partial=arm.endswith('12')
    if structured: masks,rows,basis=certify(n)
    plans={}; results=[]; epoch=-1; cache={}; memo={}; builds=terms=peak=peak_plans=hits=misses=cap_checks=0; excess_max=0
    for ep,(c,r),qs in stream:
        if ep!=epoch:
            epoch=ep; cache={}; memo={}; acquired=False; age=R=L=spent=0; base=0
            if arm=='grid':
                cache={p:(sum(c[i] for i in indices(n,p)),sum(r[i] for i in indices(n,p))) for p in range(n*n)}; builds+=len(cache); terms+=4*len(cache)
        pending=list(dict.fromkeys(m for m in qs if m not in memo))
        for m in pending:
            if m in plans: continue
            if arm=='grid': plans[m]=((),None); continue
            w=None
            if structured:
                ids=[]
                for i,t in enumerate(masks):
                    part=m&t
                    if part==t: ids.append(i)
                    elif part: break
                else: w=sparse(tuple(sum(W[i][j] for i in ids) for j in range(12)))
            if w is None: a=sparse(incidence(n,m))
            else: a=sparse(tuple(sum(rows[i][j] for i in ids) for j in range(4*n)))
            plans[m]=(a,w)
        if partial:
            eligible=any(w is not None and len(w)<len(a) for a,w in (plans[m] for m in pending))
            age+=int(eligible)
            f=sum(len(plans[m][0]) for m in pending)
            g=sum(min(len(a),len(w)) if w is not None else len(a) for a,w in (plans[m] for m in pending))
            B=sum(map(len,basis)); rent=f-g; R+=rent; L+=f; base+=g
            buy=eligible and not acquired and (arm=='eager12' or (arm=='repeat12' and age>=2) or (arm=='rent12' and R>=B and 4*B<=4*rent+L))
            if buy:
                cache={i:dot(a,c,r) for i,a in enumerate(basis)}; terms+=B; spent+=B; builds+=12; acquired=True
        for m in pending:
            a,w=plans[m]
            if arm=='grid':
                z=tuple(sum(cache[p][i] for p in bits(m)) for i in (0,1)); terms+=m.bit_count()
            elif partial and w is not None and len(w)<len(a) and (acquired or arm=='lazy12'):
                for i,_ in w:
                    if i not in cache:
                        cache[i]=dot(basis[i],c,r); terms+=len(basis[i]); builds+=1
                z=tuple(sum(x*cache[j][i] for j,x in w) for i in (0,1)); terms+=len(w); spent+=len(w); hits+=1
            else:
                z=dot(a,c,r); terms+=len(a); spent+=len(a); misses+=1
            assert z[1]>=0; memo[m]=z
        if arm=='rent12':
            assert 4*spent<=5*L and spent-base<=5*min(B,R)
            cap_checks+=1
            if min(B,R): excess_max=max(excess_max,(spent-base)/min(B,R))
        peak=max(peak,len(cache)); peak_plans=max(peak_plans,len(plans)); results.extend(memo[m] for m in qs)
    return time.perf_counter_ns()-start,results,dict(builds=builds,terms=terms,peak_cache_pairs=peak,peak_plans=peak_plans,hits=hits,misses=misses,cap_checks=cap_checks,excess_max=excess_max)


def main():
    audit_only='--audit' in sys.argv; cases=[]; checks=0
    for n in (16,32):
        for seed in (20261208,20261209):
            for shape in SHAPES:
                stream=roster(n,seed,shape); ref=reference(n,stream); timings={a:[] for a in ARMS}; stats={}
                for rep in range(1 if audit_only else 3):
                    order=list(ARMS); random.Random(seed+n+rep).shuffle(order)
                    for arm in order:
                        elapsed,out,s=run(n,stream,arm); assert out==ref; checks+=len(out)*2
                        assert arm not in stats or stats[arm]==s
                        stats[arm]=s; timings[arm].append(elapsed)
                cases.append(dict(n=n,seed=seed,shape=shape,stats=stats,ns=None if audit_only else timings))
    print(json.dumps(dict(cases=cases,integer_checks=checks,audit_only=audit_only),indent=2))


if __name__=='__main__': main()
