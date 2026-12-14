"""Independent check of the two AT-06 price tables. No parent code imports."""
from fractions import Fraction as F
from itertools import permutations, product
import json
from math import comb, factorial, isqrt, lcm, prod
from pathlib import Path

if not __debug__:
    raise SystemExit("run with assertions enabled")

ROOT = Path(__file__).resolve().parent
PARENT = ROOT.parent/"arith_tensor_06"
LAM = (F(1, 2), F(3, 10), F(1, 5))
ENERGY = (F(0), F(1, 2), F(1))
U = F(1, 100000)
LINKS = ((3, 3), (4, 2))
MODES = ("calendar", "distance")
TIMES = {"cached": {"ready": (60, 75), "later": (46, 80)},
         "fresh": {"ready": (69, 84), "later": (54, 88)}}
TRI = ((F(1), F(0), F(0)), (F(1, 2), F(1, 2), F(0)), (F(1, 3),)*3)
I = range(3)
PERMS = list(permutations(I))
LATTICE = [t for t in product(range(5), repeat=3) if sum(t) <= 4]


def difference(alpha):
    return [(i, (-1)**(4-sum(x))*prod(comb(n, j) for n, j in zip(alpha, x)))
            for i, x in enumerate(LATTICE) if all(j <= n for j, n in zip(x, alpha))]


STENCILS = [difference(t) for t in LATTICE if sum(t) == 4]


def load(name):
    def unique(items):
        assert len(dict(items)) == len(items)
        return dict(items)
    return json.loads((PARENT/(name+".json")).read_bytes(), object_pairs_hook=unique,
                      parse_float=lambda _: (_ for _ in ()).throw(ValueError("decimal")))


def dot(x, y):
    return sum(a*b for a, b in zip(x, y, strict=True))


def down(x, digits=31):
    b = 10**digits
    m = isqrt(x.numerator*b*b//x.denominator)
    assert m*m <= x*b*b < (m+1)**2
    return F(m, b)


def tariffs(mode):
    assert mode in MODES
    distance = (7 if mode == "calendar" else 3000)*U
    return [(1+F(t, 100), F(1, 2)+d*distance, F(3, 4)+2*d*distance) for d, t in LINKS]


def children(rows):
    # Corner indices give one barycentric subdivision for points and table rows.
    v = [*rows, *(tuple((a+b)/2 for a, b in zip(rows[i], rows[(i+1)%3])) for i in I)]
    return [tuple(v[i] for i in code) for code in [(0, 3, 5), (3, 1, 4), (5, 4, 2), (3, 4, 5)]]


def partition(raw):
    scale = raw["scale"]
    assert type(scale) is int and scale > 0
    h = {}
    for point, row in raw["vertices"]:
        p = tuple(map(F, point))
        assert len(p) == 3 and 0 <= p[2] <= p[1] <= p[0] and sum(p) == 1 and p not in h
        assert len(row) == 5 and all(type(x) == int for x in row)
        assert min(row[:3]) > 0 and row[3] >= row[4] >= 0 and sum(row) <= scale
        h[p] = tuple(F(x, scale) for x in row)
    paths = sorted(raw["leaves"])
    assert paths and all(len(w) <= 24 and set(w) <= set("0123") for w in paths)
    # A prefix-free quaternary code of measure one covers the entire root.
    assert all(not y.startswith(x) for x, y in zip(paths, paths[1:]))
    assert sum(F(1, 4**len(w)) for w in paths) == 1
    triangles = []
    for code in paths:
        tri = TRI
        for digit in code:
            tri = children(tri)[int(digit)]
        triangles.append(tri)
    assert set(h) == {p for tri in triangles for p in tri}
    return h, triangles


def integer_form(v):
    l = lcm(*(x.denominator for x in v))
    return [int(x*l) for x in v], l


def quartic(tri, rows, d, y, rates):
    """Evaluate the homogeneous residual on the degree-four integer lattice.
    Mixed differences / 4! recover all 15 Bernstein coefficients independently.
    """
    den = lcm(*(x.denominator for p in tri for x in p))
    points = [[int(den*x) for x in p] for p in tri]
    p = [tuple(dot(t, c) for c in zip(*points)) for t in LATTICE]
    out = []
    for i in I:
        z = [[r[i]+r[3], r[i]+r[4], r[i]] for r in rows]
        q = lcm(*(x.denominator for v in z for x in v))
        cols = [[int(q*x) for x in c] for c in zip(*z)]
        terms = []
        for t, (j, k, l) in zip(LATTICE, p):
            x, w, v = (dot(t, c) for c in cols)
            # The subtraction is cubic on the simplex. Homogenize with sum(t)
            # before differencing, or the fourth difference would erase it.
            terms.append((x*w*v, sum(t)*q*(j*w*v+k*x*v+l*x*w)))
        for s, _, fee in rates:
            price, sc = integer_form([(y[i]+fee+s*dot(ENERGY, v))*den for v in tri]+[d[i]])
            vals = [dot(t, price[:3])*a-price[3]*b for t, (a, b) in zip(LATTICE, terms)]
            for stencil in STENCILS:
                out.append(F(sum(vals[j]*k for j, k in stencil), factorial(4)*den*sc*q**3))
    assert len(out) == 90
    return min(out)


def strong(rows, d):
    # Convex squared norm. Verify one common tangent for all 18 cases.
    feasible = set(range(12, 26))
    roots = [down(1/x) for x in d]
    for row in rows:
        A, B = row[:3], (*row[3:], F(0))
        if min(A) < F(1, 20) or any(5*d[i] < 6*(A[i]+B[0]) for i in I):
            return False
        for perm in PERMS:
            z = [A[i]+B[perm[i]] for i in I]
            T = sum(z[i]**2/d[i] for i in I)
            if dot(roots, z) < F(121, 100)*T+F(1619, 1000)**2/F(484, 100):
                return False
            feasible = {k for k in feasible if min(A[i]-k*d[i]/100 for i in I)
                        >= F(49, 25*k)*T}
            if not feasible:
                return False
    return True


def geometry(tri, rows, d, y, basic, depth=0):
    if strong(rows, d):
        return 1, 0, depth
    if quartic(tri, rows, d, y, basic) >= 0:
        return 0, 1, depth
    assert depth < 10, "neither geometry nor a premium waiver"
    parts = [geometry(t, v, d, y, basic, depth+1) for t, v in zip(children(tri), children(rows))]
    x, z, k = zip(*parts)
    return sum(x), sum(z), max(k)


def exceptions(mode, basic, a, d, Y):
    energy, fee, rev = map(min, zip(*basic))
    assert rev >= fee and min(Y)+3*fee >= a and all(j >= w for j, w in zip(Y, d))
    for cost, levels in [(fee, (0, energy)), (2*fee, (0, energy, energy)), (fee+rev, (0, 0, 0))]:
        for pi in PERMS:
            assert sum(d[i]/(Y[i]+cost+e) for e, i in zip(levels, pi)) <= 1
    # Auxiliary unconditional table transcribed as data, all rows rechecked.
    raw = {"calendar": [41949, 22394, 13223, 16460, 5971],
           "distance": [42867, 23208, 13872, 14552, 5498]}[mode]
    assert sum(raw) <= 100000 and min(raw) > 0 and raw[3] >= raw[4]
    v = [[d[i]/(U*(raw[i]+b)) for b in [*raw[3:], 0]] for i in I]
    assert sum(d[i]/(v[i][0]+fee) for i in I) <= 1
    assert all(dot(LAM, Y)+b+s*ENERGY[j] >= dot(LAM, [v[i][j] for i in I])
               for s, _, b in basic for j in I)


def case(mode, name, data):
    a, y = F(data["alpha"]), tuple(map(F, data["root"]))
    assert a > 0 and len(y) == 3
    d = [a*l for l in LAM]
    tab, leaves = partition(data["cover"])
    basic = tariffs(mode)
    premium, = {model[name][1]-model[name][0]+95 for model in TIMES.values()}
    rates = [(s, f, b+(premium+8*t)*U) for (s, f, b), (_, t) in zip(basic, LINKS)]
    m = min(quartic(t, [tab[p] for p in t], d, y, rates) for t in leaves)
    assert m >= 0, "negative Bernstein coefficient"
    details = [geometry(t, tuple(tab[p] for p in t), d, y, basic) for t in leaves]
    strong_count, waiver, depth = zip(*details)
    # f(z)=d*z/(d+c*z). Its tangent has numerator d²*z+d*c*z0².
    c = min(f for _, f, _ in basic)-F(3, 50)
    assert c > 0
    z0 = [F(v, 100) for v in (55, 41, 31)]
    peak = max(sum((d[i]**2*(r[i]+r[3])+d[i]*c*z0[i]**2)/(d[i]+c*z0[i])**2
                   for i in I) for r in tab.values())
    assert peak <= 1
    weak = min(min(r[:3]) for r in tab.values())*min(
        d[i]/(r[i]+r[3]) for r in tab.values() for i in I)
    ceilings = {}
    for model, times in TIMES.items():
        common, pre = times[name]
        assert min(weak, F(3, 50)) >= (pre+common+95+24)*U
        Y = [y[0], y[1]-2*common*U, y[2]-2*common*U]
        exceptions(mode, basic, a, d, Y)
        ceilings[model] = dot(LAM, Y)
    return dict(alpha=a, ceilings=ceilings, min_coefficient=m, coefficients=90*len(leaves),
                strong=sum(strong_count), waived=sum(waiver), split=max(depth), second_peak=peak)


def budget():
    # Prove scalar implications by exact comparisons after the analytical reductions.
    eps, r, w, sm, loss = F(77, 1000), F(1619, 1000), F(6, 5), F(7, 25), F(3, 50)
    assert w*eps**2 >= F(7, 1000) and F(997, 1000)**2 <= 1-eps**2
    assert 3-r*r <= F(62, 100)**2
    assert F(997, 1000)*r-F(62, 100)*eps > F(39, 25)
    assert F(17, 100)*F(39, 25)**4 > 1
    tail = F(8, 125)
    assert sm**2 >= F(49, 40)*tail and F(49, 9)*(1+sm)**2 <= 8*w
    poor = (8+tail/loss)/(tail-F(1, 20))
    crossed = (20/loss+8)/tail
    used = U*(F(69000, 7)+219/loss+11*(poor+crossed))
    assert used < 1 and 107-69*F(17, 100) >= 95
    return used


def converse(mode, data):
    assert set(data) == {"ready", "later"}
    records = {k: case(mode, k, v) for k, v in data.items()}
    a, = {row["alpha"] for row in records.values()}
    lower = {m: F(9, 10)*a-max(row["ceilings"][m] for row in records.values()) for m in TIMES}
    return dict(cases=records, lower=lower, defect_used=budget())


if __name__ == "__main__":
    for mode in MODES:
        result = converse(mode, load(mode))
        for k, r in result["cases"].items():
            print(mode, k, r["coefficients"], r["strong"], r["waived"], float(r["min_coefficient"]))
        print(result["lower"])
