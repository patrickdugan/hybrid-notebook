"""Two-route converse. Exact verifier using AT-04's pure rational primitives."""
from fractions import Fraction as Q
from itertools import permutations
import json
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parent
PARENT = ROOT.parent / "arith_tensor_04"
sys.path.insert(0, str(PARENT))
import qutrit as qt
import compile_at04 as cc

MODES = ("calendar", "distance")
L, E, dot = qt.L, qt.E, qt.dot


def charges(mode):
    assert mode in MODES
    r = cc.rates(mode)
    assert len(r) == 14 and min(r) >= 0
    # Effective energy multiplier and flat charge, in original price units.
    return [(r[5]+delay*r[6], qt.F_FEE*r[11]+d*r[4], qt.R_FEE*r[11]+2*d*r[4])
            for d, delay in cc.LINKS]


def quartics(tri, rows, scale, a, y, routes):
    # Divide each R inequality by its own positive energy coefficient.
    values = []
    for s, _, fee in routes:
        adjusted = [(yi+fee)/s-qt.R_FEE for yi in y]
        values.extend(qt.residuals(tri, rows, scale, a/s, adjusted))
    return values


def continuation(a, delta):
    mid = [Q(55, 100), Q(41, 100), Q(31, 100)]
    u = [a*l/(a*l+delta*z) for l, z in zip(L, mid)]
    slope = [x*x for x in u]
    return slope, dot(u, mid)-dot(slope, mid)


def reverse(data, a, y, routes):
    D = data["scale"]
    assert type(D) is int and D > 0
    tangent, intercept = continuation(a, min(min(f, r) for _, f, r in routes))
    table = {}
    checks = []
    for p0, v in data["vertices"]:
        p = tuple(map(Q, p0))
        assert len(p) == 3 and p not in table and p[0] >= p[1] >= p[2] >= 0 and sum(p) == 1
        assert len(v) == 5 and all(type(x) is int for x in v)
        assert min(v[:3]) > 0 and v[3] >= v[4] >= 0 and sum(v) <= D
        checks.append(intercept+dot(tangent, [Q(x+v[3], D) for x in v[:3]]))
        table[p] = v
    assert max(checks) <= 1
    leaves = set(data["leaves"])
    assert leaves and len(leaves) == len(data["leaves"])
    used, done, margins = set(), set(), []
    def visit(code, tri):
        if code in leaves:
            rows = [table[v] for v in tri]
            margins.extend(quartics(tri, rows, D, a, y, routes))
            used.update(tri)
            done.add(code)
            return
        assert len(code) < 24 and any(s.startswith(code) for s in leaves)
        for i, child in enumerate(qt.split(tri)):
            visit(code+str(i), child)
    visit("", qt.TRI)
    assert done == leaves and used == set(table)
    assert len(margins) == 90*len(leaves) and min(margins) >= 0
    return dict(vertices=len(used), triangles=len(done), coefficients=len(margins),
                minimum=min(margins), second_send_peak=max(checks))


def verify(mode, data, *, tariffs=None):
    if not __debug__:
        raise SystemExit("enable assertions")
    routes = charges(mode) if tariffs is None else tariffs
    a, y = Q(data["alpha"]), list(map(Q, data["root"]))
    assert len(y) == 3 and a > 0 and all(yi >= a*l for yi, l in zip(y, L))
    e, f, r = map(min, zip(*routes))
    assert f <= r and min(y)+3*f >= a
    forward = {}
    for name, fee, levels in (("F", f, [0, e]), ("FF", 2*f, [0, e, e]), ("FR", f+r, [0]*3)):
        peak = max(sum(a*L[i]/(y[i]+fee+u) for i, u in zip(pi, levels))
                   for pi in permutations(range(3), len(levels)))
        assert peak <= 1
        forward[name] = peak
    audit = reverse(data["cover"], a, y, routes)
    plan = qt.primal(data["plan"])
    energy = dot(plan["seed"], E)
    cost, route = min(((1-plan["skip"])*(s*energy+fee), path)
                      for path, (s, _, fee) in zip(cc.LINKS, routes))
    root = dot(L, y)
    lower = a*qt.TARGET-root
    assert 0 <= cost-lower < Q(1, 10**6)
    assert a*plan["fidelity_floor"]-cost <= root
    return dict(traffic_lower=lower, traffic_cost=cost, traffic_gap=cost-lower, route=route,
                alpha=a, score_ceiling=root, forward=forward, reverse=audit,
                floor=plan["fidelity_floor"], rates=routes)


if __name__ == "__main__":
    for mode in MODES:
        data = json.loads((ROOT/(mode+".json")).read_bytes())
        v = verify(mode, data)
        print(mode, "traffic", float(v["traffic_lower"]), float(v["traffic_cost"]),
              "width", float(v["traffic_gap"]), "triangles", v["reverse"]["triangles"])
