"""Independent standard-library verifier of the rank-three compiler receipt."""
from fractions import Fraction as Q
from itertools import permutations, product
from math import isqrt, lcm
from pathlib import Path
import json

ROOT = Path(__file__).resolve().parent
L = (Q(1, 2), Q(3, 10), Q(1, 5))
E = (0, Q(1, 2), 1)
R_FEE, F_FEE = Q(3, 4), Q(1, 2)
TARGET = Q(9, 10)
I = range(3)
TRI = tuple(tuple(Q(j < k, k) for j in I) for k in (1, 2, 3))
PERMS = tuple(permutations(I))
GROUPS = {}
for indices in product(I, repeat=4):
    GROUPS.setdefault(tuple(indices.count(k) for k in I), []).append(indices)


def dot(x, y):
    return sum(u*v for u, v in zip(x, y, strict=True))


def root_floor(x, digits=24):
    assert x >= 0
    scale = 10**digits
    return Q(isqrt(x.numerator*scale**2//x.denominator), scale)


def split(tri):
    a, b, c = tri
    def mid(u, v):
        return tuple((x+y)/2 for x, y in zip(u, v))
    l, m, n = mid(a, b), mid(b, c), mid(c, a)
    return (a, l, n), (l, b, m), (n, m, c), (l, m, n)


def primal(plan):
    """The table supplies Kraus-effect squares. No numerical matrix inputs."""
    k = Q(plan["skip"])
    p = tuple(map(Q, plan["seed"]))
    h = tuple(map(Q, plan["flow"]))
    assert 0 <= k <= L[0] and sum(p) == 1 and len(p) == 3
    assert p[0] >= p[1] >= p[2] > 0
    assert len(h) == len(PERMS) and min(h) >= 0
    # Premeasurement: skip only label zero. Bob supplies this label then.
    remaining = [L[0]-k, *L[1:]]
    supply = [[m*v for v in p] for m in remaining]
    H = [[sum(t for t, pi in zip(h, PERMS) if pi[i] == j) for j in I] for i in I]
    assert all(min(row) > 0 for row in H)
    check = [[Q(0)]*3 for _ in I]
    phases = []
    ref = [k, Q(0), Q(0)]
    floor = k*L[0]
    for t, pi in zip(h, PERMS):
        if t == 0:
            continue
        fractions = [t/H[i][pi[i]] for i in I]
        x = [supply[i][pi[i]]*fractions[i] for i in I]
        for i in I:
            check[i][pi[i]] += fractions[i]
            ref[i] += x[i]
        g = sum(root_floor(L[i]*x[i]) for i in I)**2
        floor += g
        phases.append(dict(permutation=pi, fraction=fractions, allocated=x,
                           probability_each=sum(x)/3, joint_floor=g))
    assert check == [[1]*3]*3 and tuple(ref) == L
    assert k+3*sum(row["probability_each"] for row in phases) == 1
    assert floor >= TARGET
    charge = (1-k)*(R_FEE+dot(p, E))
    return dict(upper=charge, fidelity_floor=floor, skip=k, excited=dot(p, E)*(1-k),
                fee=R_FEE*(1-k), seed=p, posterior_mass=remaining,
                filter_squares=[x/y for x, y in zip(remaining, L)],
                reference=ref, branches=phases, phases=3, invalid_mass=0)


def residuals(tri, rows, D, alpha, Y):
    """Homogenize each quartic in three barycentric coordinates.
    Products are evaluated as integers after clearing common denominators.
    """
    den = lcm(*(u.denominator for row in tri for u in row))
    p = [[int(x*den) for x in t] for t in tri]
    vals = []
    for i in I:
        z = [[v[i]+v[3], v[i]+v[4], v[i]] for v in rows]
        g = [(Y[i]+R_FEE+dot(t, E))*den for t in tri]
        a = alpha*L[i]*D
        scale = lcm(a.denominator, *(t.denominator for t in g))
        g = [int(t*scale) for t in g]
        a = int(a*scale)
        for ids in GROUPS.values():
            total = 0
            for j, k, m, n in ids:
                x, y, w = z[k][0], z[m][1], z[n][2]
                total += g[j]*x*y*w-a*(p[j][0]*y*w+p[j][1]*x*w+p[j][2]*x*y)
            vals.append(Q(total, len(ids)*den*scale*D**3))
    return vals


def cover(data, alpha, Y):
    D = data["scale"]
    assert type(D) is int and D > 0
    # One tangent per row globally upper-bounds the continuation test.
    mid = [Q(55, 100), Q(41, 100), Q(31, 100)]
    slope = [(alpha*l/(alpha*l+z/2))**2 for l, z in zip(L, mid)]
    intercept = sum(alpha*l*z/(alpha*l+z/2) for l, z in zip(L, mid))-dot(slope, mid)
    table = {}
    for point, v in data["vertices"]:
        p = tuple(map(Q, point))
        assert len(v) == 5 and all(type(x) is int for x in v)
        assert min(v[:3]) > 0 and v[3] >= v[4] >= 0 and sum(v) <= D
        assert p not in table and sum(p) == 1 and p[0] >= p[1] >= p[2] >= 0
        assert intercept+dot(slope, [Q(x+v[3], D) for x in v[:3]]) <= 1
        table[p] = v
    leaves = set(data["leaves"])
    assert len(leaves) == len(data["leaves"]) and leaves
    prefixes = {t[:i] for t in leaves for i in range(len(t))}
    assert not prefixes.intersection(leaves)
    seen, used, margins = set(), set(), []
    def visit(code, tri):
        if code in leaves:
            seen.add(code)
            used.update(tri)
            margins.extend(residuals(tri, [table[p] for p in tri], D, alpha, Y))
        else:
            assert code in prefixes
            for j, child in enumerate(split(tri)):
                visit(code+str(j), child)
    visit("", TRI)
    assert used == set(table) and seen == leaves
    assert min(margins) >= 0
    return dict(vertices=len(table), triangles=len(seen), bernstein=len(margins),
                minimum_coefficient=min(margins), max_subdivisions=max(map(len, seen)))


def verify(data):
    if not __debug__:
        raise SystemExit("verification requires Python assertions")
    p = primal(data["plan"])
    alpha = Q(data["alpha"])
    Y = tuple(map(Q, data["root"]))
    assert alpha > 0 and len(Y) == 3
    assert all(y >= alpha*l for y, l in zip(Y, L))
    cases = {}
    for name, fee, levels in [
            ("F", F_FEE, [0, 1]), ("FF", 2*F_FEE, [0, 1, 1]),
            ("FR", F_FEE+R_FEE, [0, 0, 0])]:
        peak = max(sum(alpha*L[i]/(Y[i]+fee+e) for i, e in zip(I0, levels))
                   for I0 in permutations(I, len(levels)))
        assert peak <= 1
        cases[name] = peak
    assert min(Y)+3*F_FEE >= alpha
    checked = cover(data["reverse"], alpha, Y)
    bound = dot(L, Y)
    lower = alpha*TARGET-bound
    assert 0 <= p["upper"]-lower < Q(4, 10**12)
    assert 0 <= bound-(alpha*p["fidelity_floor"]-p["upper"]) < Q(4, 10**12)
    return dict(circuit=p, alpha=alpha, score_upper=bound,
                score_gap=bound-alpha*p["fidelity_floor"]+p["upper"],
                lower=lower, upper=p["upper"], price_gap=p["upper"]-lower,
                forward=cases, reverse=checked)


if __name__ == "__main__":
    result = verify(json.loads((ROOT/"COVER.json").read_bytes()))
    print("PASS qutrit price", result["lower"], result["upper"], "gap", float(result["price_gap"]))
    print(result["reverse"])
