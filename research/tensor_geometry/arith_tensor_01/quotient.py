"""Binary polyhedral calculations. Coordinates store 2q in Z[phi]^4."""
from collections import Counter
from functools import lru_cache
from itertools import permutations, product

from preflight import hilbert, mul_phi

O, U, V, T = (0, 0), (1, 0), (0, 1), (2, 0)
ONE = (T, O, O, O)


def scale(k, x):
    return (k*x[0], k*x[1])


def conjugate(q):
    return (q[0],) + tuple(scale(-1, x) for x in q[1:])


def vertices():
    axes = set(permutations((T, O, O, O))) | set(permutations(((-2, 0), O, O, O)))
    hurwitz = axes | {tuple(scale(k, U) for k in signs)
                      for signs in product((-1, 1), repeat=4)}
    full = hurwitz.copy()
    for perm in permutations(range(4)):
        if sum(i > j for t, i in enumerate(perm) for j in perm[t+1:]) % 2:
            continue
        for s, t, u in product((-1, 1), repeat=3):
            v = [O, scale(s, U), scale(t, V), scale(u, (-1, 1))]
            full.add(tuple(v[i] for i in perm))
    return {"1": {ONE}, "C4": {q for q in axes if q[2:] == (O, O)},
            "Q8": axes, "2T": hurwitz, "2I": full}


def multiply(q, r):
    # Hamilton product. xor gives the unsigned basis index.
    out = [[0, 0] for _ in range(4)]
    for i, x in enumerate(q):
        for j, y in enumerate(r):
            a, b = mul_phi(x, y)
            sign = 1 if not i or not j or (j-i) % 3 == 1 else -1
            out[i ^ j][0] += sign*a
            out[i ^ j][1] += sign*b
    assert all(a % 2 == b % 2 == 0 for a, b in out)
    return tuple((a//2, b//2) for a, b in out)


@lru_cache(maxsize=None)
def table(name):
    """Complete multiplication table, identity in position zero."""
    group = vertices()[name]
    basis = [ONE] + sorted(group - {ONE})
    lookup = {q: i for i, q in enumerate(basis)}
    assert len(lookup) == len(group)
    assert all(multiply(q, conjugate(q)) == ONE for q in basis)
    return tuple(tuple(lookup[multiply(x, y)] for y in basis) for x in basis)


def difference_table(name):
    t = table(name)
    return tuple(t[row.index(0)] for row in t)


def icosahedron():
    """Conjugate orbit, with imaginary coordinates extracted at trace phi."""
    group = vertices()["2I"]
    q0 = min(q for q in group if q[0] == V)
    orbit = {multiply(multiply(g, q0), conjugate(g)) for g in group}
    assert orbit == {q for q in group if q[0] == V}
    dots = Counter()
    for q in orbit:
        pairs = [mul_phi(x, y) for x, y in zip(q[1:], q0[1:])]
        dots[tuple(map(sum, zip(*pairs)))] += 1
    return dots


def average(hist, limit):
    """Trace recurrence from the enumerated points, including both lifts."""
    total = sum(hist.values())
    a = [[0, 0] for _ in range(limit+1)]
    for trace, many in hist.items():
        prev, cur = O, U
        for col in a:
            col[0] += many * cur[0]
            col[1] += many * cur[1]
            x, y = mul_phi(trace, cur)
            prev, cur = cur, (x-prev[0], y-prev[1])
    assert all(y == 0 and x >= 0 and x % total == 0 for x, y in a)
    return [x//total for x, _ in a]


def contraction_check(name):
    """Dense matrix product vs group convolution on simultaneous left orbits."""
    idx = difference_table(name)
    n = len(idx)
    a = [(3*x % 11)-5 for x in range(n)]
    b = [(7*x % 13)-6 for x in range(n)]
    c = [sum(a[y]*b[idx[y][z]] for y in range(n)) for z in range(n)]
    for x, row in enumerate(idx):
        for z in range(n):
            assert c[idx[x][z]] == sum(a[row[y]]*b[idx[y][z]] for y in range(n))
    return dict(dense_products=n**3, reduced_products=n**2,
                output_entries=n**2, checksum=sum((i+1)*v for i, v in enumerate(c)))


def receipt():
    out = {}
    for name, group in vertices().items():
        t = table(name)
        hist = Counter(q[0] for q in group)
        a = average(hist, 1024)
        if name == "2I":
            assert a == [hilbert(n) for n in range(len(a))]
        out[name] = dict(order=len(t), closure_pairs=len(t)**2,
                         traces=[[list(x), m] for x, m in sorted(hist.items())],
                         invariant_dims=a,
                         scalar_through_60=[(n+1)*v for n, v in enumerate(a[:61])],
                         contraction=contraction_check(name))
    return dict(groups=out, doubled_imaginary_dots=[
        [list(x), m] for x, m in sorted(icosahedron().items())])
