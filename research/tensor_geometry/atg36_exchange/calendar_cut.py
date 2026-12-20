"""Exact cost/error frontier for the public offer model in CHANNELS.md."""
from fractions import Fraction as F
from functools import lru_cache
from itertools import product
from channels import require


def peak(m,e,cap,epsilon):
    require(all(type(x) is int and x>=0 for x in (m,e,cap)) and m>0)
    require(0<=epsilon<=1)
    k = max(0,2*m-e)
    c = min(k,cap)
    base,top = F(1,2**k),F(1,2**(k-c))
    want = 1-F(epsilon)
    if want<=base:
        return F(0)
    if want>top:
        return None
    return c*(want-base)/(top-base)


def hull(points):
    """Upper concave envelope over cost, dropping dominated points."""
    best = {}
    for cost,score in points:
        best[cost] = max(score,best.get(cost,F(-1)))
    out = []
    for x,y in sorted(best.items()):
        if out and y<=out[-1][1]:
            continue
        while len(out)>1:
            (a,b),(c,d) = out[-2:]
            if (d-b)*(x-c) > (y-d)*(c-a):
                break
            out.pop()
        out.append((x,y))
    return tuple(out)


def frontier(k, offers):
    """Offer (probability, cost) occurs before each decision. Independent slots."""
    require(type(k) is int and k>=0 and all(isinstance(p,F) and 0<=p<=1
            and type(w) in (F,int) and w>=0 for p,w in offers))

    @lru_cache(None)
    def solve(i,r):
        if i==len(offers) or r==0:
            return ((F(0),F(1,2**r)),)
        p,w = offers[i]
        miss = solve(i+1,r)
        hit = hull(miss+tuple((x+w,y) for x,y in solve(i+1,r-1)))
        return hull(((1-p)*a+p*c,(1-p)*b+p*d)
                    for a,b in miss for c,d in hit)
    return solve(0,k)


def support(k,offers,price):
    values = [F(1,2**r) for r in range(k+1)]
    for p,w in reversed(offers):
        values = [values[0]]+[(1-p)*values[r]+p*max(values[r],values[r-1]-price*w)
                              for r in range(1,k+1)]
    return values[k]


def brute(k,offers):
    # Two offer observations are distinct histories even when their costs agree.
    # A binary decision for every history just before the next offer.
    depth = len(offers)
    require(depth<=3)
    adaptive, fixed = [], []
    for mode in ('fixed','adaptive'):
        count = depth if mode=='fixed' else 2**depth-1
        for policy in product((0,1),repeat=count):
            score = cost = F(0)
            for path in product((0,1),repeat=depth):
                hist = 1
                sent = spent = 0
                prob = F(1)
                for j,seen in enumerate(path):
                    p,w = offers[j]
                    prob *= p if seen else 1-p
                    if seen and sent<k and policy[j if mode=='fixed' else hist-1]:
                        sent += 1
                        spent += w
                    hist = 2*hist+seen
                cost += prob*spent
                score += prob*F(1,2**(k-sent))
            (fixed if mode=='fixed' else adaptive).append((cost,score))
    return hull(adaptive),hull(fixed)


def check(k,offers):
    h = frontier(k,offers)
    for (x,y),(u,v) in zip(h,h[1:]):
        price = (v-y)/(u-x)
        require(support(k,offers,price)==y-price*x)
    return h


def run():
    cases = []
    for k in (1,2,3):
        offers = ((F(1,2),1),(F(2,3),3),(F(1,2),2))
        a,b = brute(k,offers)
        require(a==check(k,offers))
        cases.append(dict(missing=k,public=a,precommit=b))
    offers = tuple((F(p,5),w) for p,w in [(2,5),(3,2),(4,1),(2,3)]*3)
    return dict(tiny=cases,twelve=check(6,offers))


if __name__=='__main__':
    import json
    print(json.dumps(run(),default=str,indent=2,sort_keys=True))
