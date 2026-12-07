#!/usr/bin/env python3
"""TG-03 frozen matched tile cache pilot; Python stdlib, synthetic integer inputs."""
import json, random, sys, time
from tile_cache import IDS, W, bits, tiles, indices, incidence, sparse, dot, certify, reference

ARMS=('forward','tile_forward','grid','lazy16','gate16','gate12','gate12_cert')
SHAPES=('stable','churn','sparse','repeat','mixed','random','burst')
SIZES=(16,32)
SEEDS=(20261211,20261212,20261213)


def roster(n,seed,shape):
    rng=random.Random(seed+100*n+SHAPES.index(shape)); crng=random.Random(seed+200*n)
    tm=tiles(n); epochs={'stable':[24],'churn':[1]*24,'sparse':[4]*6,'repeat':[12]*2,
        'mixed':[4]*6,'random':[12]*2,'burst':[1,2,5,16]}[shape]
    out=[]
    def union(s): return sum(tm[i] for i in bits(s))
    for ep,life in enumerate(epochs):
        c=tuple(crng.randrange(-10**9,10**9+1) for _ in range(4*n))
        r=tuple(crng.randrange(10**6) for _ in c)
        for b in range(life):
            qs=[]
            for j in range(8):
                if shape=='sparse': m=1<<rng.randrange(n*n) if j%2 else tm[rng.randrange(16)]
                elif shape=='repeat': m=union(rng.choice((0x3333,0xcccc,0x5555,0xaaaa)))
                elif shape=='random' or (shape=='mixed' and j%4==0):
                    m=sum(1<<p for p in range(n*n) if rng.randrange(4)==0)
                else: m=union(rng.randrange(1,65536))
                qs.append(m)
            out.append((ep,(c,r),tuple(qs)))
    assert len(out)==24
    return out


def run(n,stream,arm):
    start=time.perf_counter_ns()
    structured=arm not in ('forward','grid'); gated=arm.startswith('gate'); reduced=arm.startswith('gate12')
    tm=tiles(n) if structured else ()
    dec={}; tp={}; plans={}; weights={}; memo={}; cache={}; out=[]
    epoch=-1; verified=False; builds=terms=grid_adds=acquires=eligible_batches=certs=hits=misses=peak_cache=peak_memo=0
    purchase_epochs=[]
    def decode(m):
        if m not in dec:
            s=0
            for i,t in enumerate(tm):
                p=m&t
                if p==t: s|=1<<i
                elif p: s=None; break
            dec[m]=s
        return dec[m]
    def tile_row(i):
        if i not in tp: tp[i]=sparse(incidence(n,tm[i]))
        return tp[i]
    def direct(m,s):
        if m not in plans:
            if s is None: plans[m]=sparse(incidence(n,m))
            else:
                a={}
                for i in bits(s):
                    for j,v in tile_row(i): a[j]=a.get(j,0)+v
                plans[m]=tuple(sorted(a.items()))
        return plans[m]
    def compressed(s):
        if s not in weights:
            w=[0]*12
            for i in bits(s):
                for j,v in enumerate(W[i]): w[j]+=v
            weights[s]=tuple((IDS[j],v) for j,v in enumerate(w) if v)
        return weights[s]
    for ep,(c,r),qs in stream:
        if ep!=epoch:
            epoch=ep; memo={}; cache={}; age=0; acquired=False
            if arm=='grid':
                cache={p:(sum(c[i] for i in indices(n,p)),sum(r[i] for i in indices(n,p))) for p in range(n*n)}
                builds+=len(cache); grid_adds+=4*len(cache)
        pending=tuple(m for m in dict.fromkeys(qs) if m not in memo)
        if structured:
            for m in pending: decode(m)
        if gated and not acquired:
            eligible=sum(dec[m] is not None and dec[m].bit_count()>=4 for m in pending)>=4
            if eligible: age+=1; eligible_batches+=1
            if age>=2:
                if arm=='gate12_cert' and not verified:
                    certify(n); verified=True; certs+=1
                for i in IDS if reduced else range(16):
                    a=tile_row(i); cache[i]=dot(a,c,r); terms+=len(a); builds+=1
                acquired=True; acquires+=1; purchase_epochs.append(ep)
        for m in pending:
            s=dec[m] if structured else None
            if arm=='grid':
                z=tuple(sum(cache[p][i] for p in bits(m)) for i in (0,1)); grid_adds+=m.bit_count()
            elif s is not None and (arm=='lazy16' or acquired):
                w=compressed(s) if reduced else tuple((i,1) for i in bits(s))
                for i,_ in w:
                    if i not in cache:
                        assert arm=='lazy16'
                        a=tile_row(i); cache[i]=dot(a,c,r); terms+=len(a); builds+=1
                z=tuple(sum(v*cache[j][i] for j,v in w) for i in (0,1)); terms+=len(w); hits+=1
            else:
                a=direct(m,s); z=dot(a,c,r); terms+=len(a); misses+=1
            assert z[1]>=0
            memo[m]=z
        peak_cache=max(peak_cache,len(cache)); peak_memo=max(peak_memo,len(memo))
        out.extend(memo[m] for m in qs)
    stats=dict(builds=builds,terms=terms,grid_adds=grid_adds,acquires=acquires,eligible_batches=eligible_batches,
        certs=certs,hits=hits,misses=misses,peak_cache=peak_cache,peak_memo=peak_memo,
        decoded=len(dec),tile_rows=len(tp),tile_terms=sum(map(len,tp.values())),plans=len(plans),
        plan_terms=sum(map(len,plans.values())),weights=len(weights),weight_terms=sum(map(len,weights.values())),
        purchase_epochs=purchase_epochs)
    return time.perf_counter_ns()-start,out,stats


def main():
    audit='--audit' in sys.argv; reps=1 if audit else 3; cases=[]; checks=0
    for n in SIZES:
        for seed in SEEDS:
            for shape in SHAPES:
                stream=roster(n,seed,shape); ref=reference(n,stream); ns={a:[] for a in ARMS}; stats={}
                for rep in range(reps):
                    order=list(ARMS); random.Random(seed+n+100*SHAPES.index(shape)+rep).shuffle(order)
                    for arm in order:
                        elapsed,out,s=run(n,stream,arm); assert out==ref
                        checks+=2*len(ref); assert arm not in stats or stats[arm]==s
                        stats[arm]=s; ns[arm].append(elapsed)
                assert stats['gate16']['purchase_epochs']==stats['gate12']['purchase_epochs']==stats['gate12_cert']['purchase_epochs']
                assert stats['gate16']['builds']*3==stats['gate12']['builds']*4
                assert stats['gate12']['peak_cache']<=12 and stats['gate16']['peak_cache']<=16
                cases.append(dict(n=n,seed=seed,shape=shape,stats=stats,ns=None if audit else ns))
    print(json.dumps(dict(cases=cases,integer_checks=checks,audit_only=audit),separators=(',',':')))


if __name__=='__main__': main()
