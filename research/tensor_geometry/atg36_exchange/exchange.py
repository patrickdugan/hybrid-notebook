"""Conditional finite exchange obstructions and elementary cut bounds.

All prices are in bits. Inputs use log dimensions for powers of two.
The conditional decision uses rational arithmetic, including both roots.
"""
from fractions import Fraction as Q
from math import isqrt
from functools import lru_cache


def require(test, msg='bad input'):
    if not test:
        raise ValueError(msg)


def root(x, bits=48):
    """Enclose sqrt(x) in a dyadic interval."""
    x = Q(x)
    require(x >= 0)
    unit = 1 << bits
    a = isqrt(x.numerator * unit**2 // x.denominator)
    return Q(a, unit), Q(a + (a*a*x.denominator != x.numerator*unit**2), unit)


@lru_cache(None)
def exp_neg_floor(k):
    # Smallest 24-bit dyadic upper bound on 2^(-k/256), checked by powering.
    require(type(k) is int and k >= 0)
    goal = 1 << max(0, 24*256-k)
    lo, hi = 0, 1 << 24
    while hi-lo > 1:
        mid = (lo+hi)//2
        if mid**256 >= goal:
            hi = mid
        else:
            lo = mid
    return Q(hi, 1 << 24)


def tail(gap, delta):
    if gap <= 0:
        return Q(1)
    return exp_neg_floor(int(256*gap/delta))


def row_layout(types, rows):
    """Choose the minimal uniform row capacity at a fixed row count."""
    require(type(rows) is int and rows > 0 and len(types) > 0)
    require(all(type(d) is int and d > 0 and type(n) is int and n > 0
                for d, n in types))
    width = sum(d*((n+rows-1)//rows) for d, n in types)
    a = sum(d*n for d, n in types)
    # Inflate width to a power of two for the certificate's dimension model.
    return dict(width=width, bits=(width-1).bit_length(), original=a,
                padding=rows*width-a)


def price(m, a, b, stages, loss, h2, q=Q(1,2), z=None, tree=False):
    """a,b,m are log dimensions, loss lower bounds -log2(error fraction).
    Each stage (u,w,p) has time u, log width w, log padding overhead p.
    z measures distance from A towards B as a fraction of the height.
    None for loss represents a zero error budget.
    """
    require(all(type(t) is int and t >= m > 0 for t in (m,a,b)))
    require(loss is None or type(loss) is int and 0 <= loss <= a+b)
    require(stages and all(type(t) in (int,Q) for s in stages for t in s))
    require(all(u > 0 and 0 <= w <= a+p and p >= 0 for u,w,p in stages))
    require(sum(u for u,_,_ in stages) == 1)
    require(type(h2) in (int,Q) and type(q) in (int,Q) and h2 > 0 and 0 < q < 1)
    z = Q(b,a+b) if z is None else z
    require(type(z) in (int,Q) and 0 <= z <= 1)
    h2, q, z = map(Q, (h2,q,z))
    delta = (2 if tree else 1) + root(h2)[1]
    gain = 2*m*(root(1+h2)[0]-1)
    prod = sum(u*p + w*(root(u*u+4*h2)[1]-u) for u,w,p in stages)
    d = 1-q
    err = None if loss is None else (
        a*(root(d*d+4*h2*z*z)[1]-d) +
        b*(root(d*d+4*h2*(1-z)**2)[1]-d) - q*loss)
    cost = tail(gain-prod,delta)
    if err is not None:
        cost += tail(gain-err,delta)
    return dict(gain_lo=str(gain), product_hi=str(prod),
                error_hi=None if err is None else str(err), delta_hi=str(delta),
                mass_hi=str(cost), excluded=cost < 1)


def uniform(m, layers, w, loss, x=1, q=Q(1,2), tree=False):
    require(type(layers) is int and layers > 0)
    return price(m,m,m,[(Q(1,layers),w,0)]*layers,loss,Q(x,m),q,tree=tree)


def finite_sweep():
    # Candidates are fixed independently of success. Each positive receipt
    # stands alone even though this list need not find every obstruction.
    out = []
    for m in (8,16,32,64,128,256,1024):
        for layers in (1,2,4,8):
            for tree in (False,True):
                best = None
                for loss in range(1, min(18,2*m)+1):
                    for x in (Q(1,2),1,Q(3,2),2,3,4,6,8):
                        for q in (Q(1,2),Q(1,3),Q(2,5),Q(3,5)):
                            v = uniform(m,layers,1,loss,x,q,tree)
                            if v['excluded']:
                                best = dict(loss=loss,x=str(x),q=str(q),**v)
                                break
                        if best:
                            break
                    if best:
                        break
                out.append(dict(m=m,layers=layers,tree=tree,w=1,witness=best))
    return out


def strip(n, r):
    """Elementary rank bound on SWAP minus an operator of Schmidt rank <= r."""
    require(type(n) is int and n > 0 and type(r) is int and r >= 0)
    if not r:
        return n*n
    j = n//(2*r)
    return max(k*(n-r*k) for k in (j,j+1))


def contract(n, r):
    """Integer lower bound for complex operator norm <= 1, no spectators."""
    require(type(n) is int and n > 0 and type(r) is int and 0 <= r <= n*n)
    return (n*n-isqrt(n*n*r)+1)//2
