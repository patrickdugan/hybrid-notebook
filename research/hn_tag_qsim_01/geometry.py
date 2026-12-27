"""Scalar sum-product contractions and a fixed line compiler cost model."""
import numpy as np
from models import KICK, COUPLING


def orders(c):
    t, n = c.t or 1, c.n
    return [list(range(t*n)), [a*n+i for i in range(n) for a in range(t)],
            list(reversed(range(t*n)))]


def scopes(c):
    n = c.n
    for a in range(c.t or 1):
        for i in range(n):
            yield (i,) if not a else ((a-1)*n+i, a*n+i)
        for i, j in c.edges:
            yield (a*n+i, a*n+j)


def predict_bag(c, order):
    live = list(map(set, scopes(c)))
    peak = 0
    for x in order:
        union = set().union(*(s for s in live if x in s))
        peak = max(peak, len(union))
        live = [s for s in live if x not in s] + [union-{x}]
    return peak


def scalar(c, order):
    """Contract <+...+|psi> directly. No statevector or MPS."""
    a, b, d = KICK
    kick = np.array([[a, -1j*b], [-1j*b, a]])/d
    f, g, h = COUPLING.get(c.kind, (0, 0, 1))
    edge = ((f - 1j*g*np.array([[1, -1], [-1, 1]]))/h if c.t else
            np.array([[1., 1.], [1., -1.]]))
    init = kick[0] if c.t else np.ones(2)/np.sqrt(2)
    factors = []
    for s in scopes(c):
        weight = init if len(s) == 1 else (kick if s[0]//c.n != s[1]//c.n else edge)
        factors.append((s, weight))
    peak = 0
    for x in order:
        active = [(s, a) for s, a in factors if x in s]
        factors = [(s, a) for s, a in factors if x not in s]
        bag = tuple(sorted({i for s, _ in active for i in s}))
        product = np.ones([2]*len(bag), complex)
        for s, a in active:
            product *= a.reshape([2 if i in s else 1 for i in bag])
        peak = max(peak, product.size)
        factors.append((tuple(i for i in bag if i != x), product.sum(axis=bag.index(x))))
    if any(s for s, _ in factors):
        raise ValueError("Incomplete order")
    return np.prod([a for _, a in factors])/np.sqrt(2**c.n), peak


def line_cost(c):
    # Independent of route generation. Count repeated crossings of the moving site.
    count = 0
    last = [0]*c.n
    for _ in range(c.t or 1):
        for i, j in c.edges:
            entanglers = 2 if c.t else 1
            count += 6*(j-i-1) + entanglers
            hops = list(range(i, j-1))
            for k in hops + [j-1] + hops[::-1]:
                m = entanglers if k == j-1 else 3
                last[k] = last[k+1] = max(last[k], last[k+1])+m
    return count, max(last)


def lower_bounds(cuts):
    # log_2 of necessary rank, rounded up for native CZ gates.
    q = [(r["necessary"]-1).bit_length() for r in cuts]
    return sum(q), max(a+b for a, b in zip([0]+q, q+[0]))
