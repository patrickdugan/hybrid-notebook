"""Finite exact audits on public inputs. Python >=3.10, standard library."""
from pathlib import Path
from itertools import permutations, product
from fractions import Fraction as F
from collections import Counter
import json
from exchange import finite_sweep, uniform, price, contract, strip, row_layout, require

ROOT = Path(__file__).resolve().parent
SWAP = (0,2,1,3)


def rank2(x):
    basis = [0]*4
    for _ in range(4):
        r, x = x & 15, x >> 4
        while r:
            i = r.bit_length()-1
            if not basis[i]:
                basis[i] = r
                break
            r ^= basis[i]
    return sum(bool(r) for r in basis)


def flatten(p, axes):
    out = 0
    for i,j in enumerate(p):
        k = 4*i+j
        dest = sum(((k >> (3-v)) & 1) << (3-u) for u,v in enumerate(axes))
        out |= 1 << dest
    return out


def osr_bits(x):
    # i,j,k,l -> i,k,j,l for a 4x4 operator over F2
    return (x & 0xc3c3) | ((x & 0x0c0c) << 2) | ((x & 0x3030) >> 2)


def exhaustive():
    s = flatten(SWAP,range(4))
    bins = Counter()
    for x in range(65536):
        r = rank2(osr_bits(x))
        e = rank2(s ^ x)
        require(e >= strip(2,r), 'strip violation')
        bins[r,e] += 1
    return {str(r):[bins[r,e] for e in range(5)] for r in range(5)}


def chs(terms):
    """All reversible 2-bit tables. Flattening ranks here are over F2.
    The quadratic polynomial is evaluated over Z, not reduced mod 2.
    """
    out = []
    for p in permutations(range(4)):
        bits = flatten(p,range(4))
        ranks = [rank2(flatten(p,axes)) for axes in
                 [(0,1,2,3),(0,2,1,3),(0,3,1,2)]]
        require(ranks[1] == rank2(osr_bits(bits)))
        h = sum(c*((bits>>i)&1)*((bits>>j)&1) for i,j,c in terms)
        e = rank2(bits ^ flatten(SWAP,range(4)))
        out.append(dict(table=''.join(map(str,p)),ranks=ranks,H=h,error=e))
    return out


def cycles(p):
    seen = set()
    for start in range(len(p)):
        if start in seen:
            continue
        i, count = start, 0
        while i not in seen:
            seen.add(i)
            count += 1
            i = p[i]
        yield count


def partial_swap(d,t):
    # Dimension N=d*t. P swaps the d factor and keeps both t factors.
    # rank(S-P) = dimension minus number of cycles of P^-1 S.
    n = d*t
    rel = [((x//t)*t+y%t)*n+(y//t)*t+x%t for x in range(n) for y in range(n)]
    e = n*n-len(list(cycles(rel)))
    require(e == contract(n,d*d))
    return dict(n=n,osr=d*d,error=e)


def controls(a):
    # Three additions. Per-stage rank errors add; independent tensor copies multiply.
    n = 5
    for x,y in product(range(n),repeat=2):
        u,v = x,(x+y)%n
        u = (v-u)%n
        v = (v-u)%n
        require((u,v)==(y,x))
    # Actual diagonal projector tensor supports, including a reused-test failure.
    rows = []
    for k in range(1,10):
        tuples = list(product(range(2),repeat=k))
        good = sum(all(t) for t in tuples)
        same = sum(bool(t[0]) for t in tuples)
        require(good==1 and same==2**(k-1))
        rows.append([k,str(F(4*good,2**k)),str(F(4*same,2**k))])
    # Price a transmitted proof at x visits/byte. Compare two *composed* orders.
    decisions = {}
    for name,entry in a['controllers'].items():
        u,v = [entry['arms'][k] for k in ('mutual_prune','prune_mutual')]
        dv = v['bellmanActionVisits'] - u['bellmanActionVisits']
        db = v['contextPlusTableGzipBytes'] - u['contextPlusTableGzipBytes']
        decisions[name] = dict(visits_saved=dv,gzip_saved=db,
                               switch=str(F(-dv,db)) if dv*db<0 else None)
    # Exact independent additive perturbation tolerances for interval dominance.
    margins = {}
    for k,v in a['private'].items():
        gap = F(a['private']['choice'][0])-F(v[1])
        margins[k] = str(gap/2) if gap>0 else None
    return dict(addition_pairs=n*n,amplification=rows,
                cbs20=decisions,at09_choice_open_radius=margins)


def run():
    a = json.loads((ROOT/'inputs.json').read_text())
    rows = finite_sweep()
    # Directional schedule with unequal communication widths.
    sched = {}
    for caption,u in [('equal',F(1,2)),('sqrt',F(1,3))]:
        sched[caption] = price(128,128,128,[(u,1,0),(1-u,4,0)],6,F(1,128))
    return dict(binary_error_counts=exhaustive(),chs03=chs(a['quadratic']),
                elementary_equality=[partial_swap(d,t) for d in range(1,9) for t in range(1,9)],
                finite=rows,headline=uniform(64,2,1,6),schedules=sched,
                layout=[row_layout([(1,17),(2,6),(3,1)],r) for r in (1,2,4,8)],
                reuse=controls(a))


if __name__ == '__main__':
    print(json.dumps(run(),sort_keys=True,indent=2))
