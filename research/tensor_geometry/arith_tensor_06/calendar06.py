"""AT-06 rational verifier. Analytical implications and clock assumptions in DELIVERY.md."""
from fractions import Fraction as Q
from itertools import permutations
from pathlib import Path
import json
import sys

ROOT = Path(__file__).resolve().parent
PARENT = ROOT.parent / "arith_tensor_05"
sys.path.insert(0, str(PARENT))
import traffic as t
import delivery as old
from traffic import qt, cc, charges, L, E, dot

if not __debug__:
    raise SystemExit("enable assertions")

U = Q(1, 100000)
# Same two covers serve both the cached and fresh machine.
POST = 95
CASES = {"ready": (60, 75, 9), "later": (46, 80, 8)}
K, DELTA, LOSS = Q(17, 100), Q(7, 1000), Q(3, 50)
TAIL, CUT, ERR = Q(64, 1000), Q(1, 20), 8
ALIGN, SM, W = Q(1619, 1000), Q(28, 100), Q(6, 5)
TANGENT = Q(121, 100)
I = range(3)


def routes(mode, case):
    common, pre, _ = CASES[case]
    return [(s, f, b+U*(pre+POST-common+8*delay))
            for (s, f, b), (_, delay) in zip(charges(mode), cc.LINKS, strict=True)]


def clock_checks():
    # Check the infinite integer tails by bounding the consecutive increments.
    def need(r, b):
        return 94-Q(32, 2**r)-Q(24, 2**b)
    early, late, multi = [], [], []
    for r in range(1, 9):
        for b in range(1, 9):
            base = 24+2+8+12+9+4*r+3*b
            early.append(need(r, b)-base)
            late.append(67+min(7*r, 4*r+8)+3*b-need(r, b))
            if r >= 2 and b >= 2:
                multi.append(67+4*r-1+3*b-need(r, b))
    assert Q(32, 2**9) < 4 and Q(24, 2**9) < 3
    assert max(early) == 11 <= 14 and min(late+multi) >= 0
    assert 24+2+12+8+12+9 == 67
    assert 10+15+1+7+6+7 == 46 and 46+14 == 60
    assert 16+21+1+14+23 == 75
    assert 52+4+19 >= 75 and 52+8+20 >= 80 and 52+12+20 >= 80

    # Quantitative Cauchy, nuclear norm and smallest singular value.
    eps, co, si, n = Q(77, 1000), Q(997, 1000), Q(62, 100), Q(156, 100)
    assert W*eps**2 >= DELTA and co**2+eps**2 <= 1
    assert si**2+ALIGN**2 >= 3 and ALIGN*co-si*eps > n and K*n**4 > 1
    assert SM**2 >= Q(49, 40)*TAIL
    assert (1+SM)**2*Q(49, 9) <= ERR*W
    # Sum four draws on the same total available defect. Each proof may
    # refine unobserved environments differently. No sum of individual
    # pure-branch defects is assumed to work under every refinement.
    poor = (ERR+TAIL/LOSS)/(TAIL-CUT)
    cross = (1/LOSS+CUT*ERR)/(CUT*TAIL)
    escape = 88+max(8*d for _, d in cc.LINKS)+107
    used = U*(69/DELTA+escape/LOSS+11*(poor+cross))
    assert used < 1 and 107-69*K >= POST
    return dict(early_debit=max(early), late_min=min(late), overlap_min=min(multi),
                fraction_of_slack=used, post_guarantee=107-69*K,
                escape=escape, poor=poor, cross=cross, defect=DELTA, cap=K)


def geometry(a, rows, scale):
    """Sufficient tests on the entire triangle, with one tangent per test."""
    d = [a*l for l in L]
    inv = [qt.root_floor(1/x) for x in d]
    points = []
    for v in rows:
        A, B = [Q(x, scale) for x in v[:3]], [Q(x, scale) for x in (*v[3:], 0)]
        if min(A)*W < LOSS:
            return False
        for pi in qt.PERMS:
            z = [A[i]+B[pi[i]] for i in I]
            if any(d[i] < W*z[i] for i in I):
                return False
            norm = sum(z[i]**2/d[i] for i in I)
            if 4*TANGENT*(dot(z, inv)-TANGENT*norm) < ALIGN**2:
                return False
            points.append((A, norm))
    # A_i >= u*d_i + SM²*T/(4u) gives the least singular value bound.
    for j in range(12, 26):
        u = Q(j, 100)
        if all(4*u*(A[i]-u*d[i]) >= SM**2*norm for A, norm in points for i in I):
            return True
    return False


def regions(data, rates, case):
    common, pre, _ = CASES[case]
    h = data["cover"]
    a, y = Q(data["alpha"]), list(map(Q, data["root"]))
    table = {tuple(map(Q, p)): v for p, v in h["vertices"]}
    hist = dict(geometry=0, waived=0, extra_coefficients=0, max_split=0)
    margins = []
    def visit(tri, rows, scale, depth):
        hist["max_split"] = max(hist["max_split"], depth)
        if geometry(a, rows, scale):
            hist["geometry"] += 1
            return
        # Pay the entire premium from the original product-cut margin.
        free = [(s, f, b-U*(pre+POST-common+8*delay))
                for (s, f, b), (_, delay) in zip(rates, cc.LINKS, strict=True)]
        values = t.quartics(tri, rows, scale, a, y, free)
        if min(values) >= 0:
            margins.extend(values)
            hist["waived"] += 1
            hist["extra_coefficients"] += len(values)
            return
        assert depth < 10, (tri, min(values))
        def mid(x, y):
            return [u+v for u, v in zip(x, y, strict=True)]
        x, y0, z = rows
        u, v, w = mid(x, y0), mid(y0, z), mid(z, x)
        child = [(mid(x, x), u, w), (u, mid(y0, y0), v), (w, v, mid(z, z)), (u, v, w)]
        for part, sub in zip(qt.split(tri), child, strict=True):
            visit(part, sub, scale*2, depth+1)
    for code in h["leaves"]:
        tri = qt.TRI
        for digit in code:
            tri = qt.split(tri)[int(digit)]
        visit(tri, [table[p] for p in tri], h["scale"], 0)
    assert hist["geometry"] and hist["extra_coefficients"] == 90*hist["waived"]
    return dict(**hist, waiver_min=min(margins, default=None))


def check_case(mode, data, case, fresh):
    rates, original = routes(mode, case), charges(mode)
    common, pre, extra = CASES[case]
    if fresh:
        common += extra
        pre += extra
    core = t.verify(mode, data, tariffs=rates)
    a, y = core["alpha"], list(map(Q, data["root"]))
    cheap = [y[0], y[1]-2*common*U, y[2]-2*common*U]
    assert dot(L, cheap) == dot(L, y)-common*U
    assert all(x >= a*l for x, l in zip(cheap, L))
    e, f, b = map(min, zip(*original))
    assert min(cheap)+3*f >= a and f <= b
    for fee, levels in ((f, [0, e]), (2*f, [0, e, e]), (f+b, [0]*3)):
        for pi in permutations(I, len(levels)):
            assert sum(a*L[i]/(cheap[i]+fee+v) for i, v in zip(pi, levels)) <= 1
    slope, offset = t.continuation(a, f-LOSS)
    h = data["cover"]
    scale = h["scale"]
    second = max(offset+dot(slope, [Q(x+v[3], scale) for x in v[:3]])
                 for _, v in h["vertices"])
    assert second <= 1
    weak = min(Q(min(v[:3]), scale) for _, v in h["vertices"])*min(
        a*l*scale/(x+v[3]) for _, v in h["vertices"] for x, l in zip(v[:3], L))
    assert min(weak, LOSS) >= U*(pre+POST+common+max(8*d for _, d in cc.LINKS))
    return dict(lower=core["traffic_lower"]+common*U, alpha=a,
                ceiling=dot(L, cheap), fallback=cheap, common=common*U,
                cover=core["reverse"], routes=rates, clock=clock_checks(),
                second_with_reserve=second, uniform_rank_loss=weak,
                unconditional=old.unconditioned(mode, a, cheap),
                regions=regions(data, rates, case))


def verify(mode, data, fresh=False):
    assert set(data) == set(CASES)
    rows = {k: check_case(mode, data[k], k, fresh) for k in CASES}
    assert len({r["alpha"] for r in rows.values()}) == 1
    worst = max(rows, key=lambda k: rows[k]["ceiling"])
    return dict(cases=rows, worst=worst, **{k: rows[worst][k] for k in ("alpha", "ceiling", "lower")})


def read(mode):
    return json.loads((ROOT/(mode+".json")).read_bytes())


if __name__ == "__main__":
    for mode in t.MODES:
        v = verify(mode, read(mode))
        print(mode, float(v["lower"]), v["worst"])
