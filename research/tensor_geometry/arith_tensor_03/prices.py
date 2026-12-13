"""Certified forward prices. Only search uses floating point. All masses
are unnormalized reference probabilities. Inputs are on the support of rho.
"""
from fractions import Fraction as Q
import itertools
import math
import os
for key in ("OPENBLAS_NUM_THREADS", "MKL_NUM_THREADS", "OMP_NUM_THREADS",
            "BLIS_NUM_THREADS", "VECLIB_MAXIMUM_THREADS"):
    os.environ[key] = "1"

import frontier


def actions(r, ports):
    """One column per level, one distinct reference label per column."""
    seen = set()
    for h, e in enumerate(ports):
        assert len(e) and min(e) >= 0 and list(e) == sorted(e)
        d = min(r, len(e))
        for I in itertools.permutations(range(r), d):
            key = tuple(sorted(zip(I, e)))
            if key not in seen:
                yield (h, I)
                seen.add(key)


def sqrt_lo(q, n=18):
    assert q >= 0
    s = 10**n
    return Q(math.isqrt(q.numerator*s*s//q.denominator), s)


def overlap(lam, x):
    return sum(sqrt_lo(a*b) for a, b in zip(lam, x))**2


def point(lam, ports, branches):
    mass = [Q(0)]*len(lam)
    cost = fidelity = Q(0)
    for h, I, x in branches:
        assert 0 <= h < len(ports)
        assert len(I) == len(set(I)) == min(len(lam), len(ports[h]))
        assert len(x) == len(I) and all(t >= 0 for t in x)
        for j, i in enumerate(I):
            assert 0 <= i < len(lam)
            mass[i] += x[j]
            cost += x[j]*ports[h][j]
        fidelity += overlap([lam[i] for i in I], x)
    return mass, cost, fidelity


def verify(data):
    """No solver, tolerance or matrix library is used here."""
    lam = list(map(Q, data["lambda"]))
    ports = [list(map(Q, e)) for e in data["menus"]]
    r = len(lam)
    assert sum(lam) == 1 and min(lam) > 0 and sorted(lam, reverse=True) == lam
    p, f, t, b = map(Q, [data[k] for k in ("success", "threshold", "t", "abort")])
    assert 0 < p <= 1 and 0 <= f <= p and t > 0
    u = list(map(Q, data["u"]))
    assert len(u) == r and min(u) >= b
    tests = set()
    for h, I in actions(r, ports):
        ds = [u[i]+t*e for i, e in zip(I, ports[h])]
        assert min(ds) > 0
        assert sum(lam[i]/v for i, v in zip(I, ds)) <= 1
        tests.add((h, I))
    branches = [(h, tuple(I), list(map(Q, x))) for h, I, x in data["branches"]]
    m, c, g = point(lam, ports, branches)
    assert sum(m) == p and all(v <= a for v, a in zip(m, lam))
    assert g >= f
    low = max(Q(0), (f - sum(a*y for a, y in zip(lam, u)) + b*(1-p))/t)
    assert low <= c
    return dict(lower=low, upper=c, gap=c-low, overlap_floor=g, tests=len(tests),
                failure=[a-v for a, v in zip(lam, m)])


def hard_strategy(lam, ports):
    """Feasible upper fallback for the unheralded solver."""
    r = len(lam)
    h = max(range(len(ports)), key=lambda i: len(ports[i]))
    d = min(r, len(ports[h]))
    a = frontier.certificate(lam, d)
    out = []
    for w, I in a["branches"]:
        weights = {i: w*(lam[i] if i < a["ell"] else a["theta2"]/lam[i]) for i in I}
        J = tuple(sorted(I, key=lambda i: -weights[i]))
        out.append((h, J, [weights[i] for i in J]))
    return out


def endpoint(lam, e):
    """Minimum cost at the hard fidelity endpoint of one fixed alphabet.
    Systematic sampling in decreasing branch mass attains all prefix bounds.
    """
    lam, e = list(map(Q, lam)), list(map(Q, e))
    assert list(e) == sorted(e) and min(e) >= 0
    d = min(len(e), len(lam))
    a = frontier.certificate(lam, d)
    ell, h = a["ell"], a["theta2"]
    q = [Q(1) if i < ell else x*x/h for i, x in enumerate(lam)]
    masses = [x/y for x, y in zip(lam, q)]
    order = sorted(range(len(lam)), key=lambda i: -masses[i])
    cap = []
    for k in range(1, d+1):
        remain, upper = Q(k), Q(0)
        for i in order:
            level = min(remain, q[i])
            upper += level*masses[i]
            remain -= level
        assert remain == 0
        cap.append(upper)
    assert cap[-1] == 1
    rows = []
    for w, seq in frontier.decompose([q[i] for i in order]):
        I = tuple(order[i] for i in seq)
        assert len(I) == d and set(range(ell)) <= set(I)
        rows.append((0, I, [w*masses[i] for i in I]))
    totals, cost, _ = point(lam, [e], rows)
    assert totals == lam
    for k in range(1, d+1):
        assert sum(sum(v[:k]) for _, _, v in rows) == cap[k-1]
    lower = e[0]+sum((e[j]-e[j-1])*(1-cap[j-1]) for j in range(1, d))
    assert lower == cost
    return dict(lam=lam, levels=e, a=a["a"], b=a["b"], inclusion=q, peaks=cap,
                cost=cost, branches=rows)


def fixed(lam, e, f):
    """Single sorted zero-ground spectrum at rational threshold or 'max'.
    Symbolic endpoint fidelity is (a+sqrt(b))^2.
    """
    lam = [x for x in map(Q, lam) if x]
    e = list(map(Q, e))
    assert min(e) == e[0] == 0 and sorted(e) == e
    top = endpoint(lam, e)
    if f == "max":
        return dict(status="max", proof=top)
    f = Q(f)
    assert 0 <= f <= 1
    def compare(pt):
        a, b = pt["a"], pt["b"]
        diff = f-a*a-b
        if diff < 0:
            return -1
        return (diff**2 > 4*a*a*b) - (diff**2 < 4*a*a*b)
    if compare(top) > 0:
        return dict(status="infeasible", proof=top)
    if not compare(top):
        return dict(status="max", proof=top)
    ground = endpoint(lam, e[:e.count(0)])
    if compare(ground) <= 0:
        return dict(status="ground", proof=ground)
    cert = solve(lam, [e], f)
    return dict(status="bracket", proof=cert, checked=verify(cert))


def solve(lam, ports, f, success=1):
    """Find a rational two-sided certificate at an interior fidelity.
    'ports' is a list of sorted schedule spectra, with any fixed fees added.
    For heralding require f < success * the hard, unconditional optimum.
    Returns a checked bracket, never an unchecked optimizer estimate.
    """
    import numpy as np
    from scipy.optimize import minimize, nnls
    lam, f, p = list(map(Q, lam)), Q(f), Q(success)
    ports = [list(map(Q, e)) for e in ports]
    assert sorted(lam, reverse=True) == lam and sum(lam) == 1 and min(lam) > 0
    assert 0 < f <= p <= 1
    r = len(lam)
    labels = list(actions(r, ports))
    E = np.full((len(labels), r), np.inf)
    for j, (h, I) in enumerate(labels):
        E[j, list(I)] = ports[h][:len(I)]
    L = np.array(lam, float)
    # Optimize the convex perspective alpha^2/(Y+E) at fixed target.
    # z fields: alpha, Y, optional common lower bound B on the Y's.
    abort = p < 1
    obj = np.r_[-float(f), L, [float(p)-1] if abort else []]
    def slack(z):
        a = z[0]
        w = a/(z[1:r+1]+E)
        v = a - a*(w@L)
        return np.r_[v, z[1:1+r]-z[-1]] if abort else v

    def jac(z):
        w = z[0]/(z[1:r+1]+E)
        J = np.column_stack((1 - 2*(w@L), w*w*L))
        if abort:
            J = np.block([[J, np.zeros((len(labels), 1))],
                          [np.zeros((r, 1)), np.eye(r), -np.ones((r, 1))]])
        return J
    opt = minimize(lambda z: obj@z, np.ones(len(obj)), jac=lambda z: obj, method="SLSQP",
                   bounds=[(1.e-10, None)]*len(obj), options=dict(maxiter=1200, ftol=2.e-13),
                   constraints=dict(type="ineq", fun=slack, jac=jac))
    z = opt.x
    assert np.isfinite(z).all() and z[0] > 0
    # Recover equality profiles of active assignments. Fill remaining
    # reference mass with flagged failures, never with free input copies.
    w = (z[0]/(z[1:r+1]+E))**2*L
    valid = np.flatnonzero(slack(z)[:len(labels)] <= 3.e-6*max(1, z[0]))
    assert len(valid)
    v = w[valid]
    v /= v.sum(axis=1)[:, None]
    g = np.sqrt(v*L).sum(axis=1)**2
    A = np.column_stack((v, g, np.ones(len(v))))
    if abort:
        a = np.flatnonzero(z[1:r+1]-z[-1] < 3.e-6*max(1, z[0]))
        A = np.vstack((A, np.column_stack((np.eye(r)[a], np.zeros((len(a), 2))))))
    weights, _ = nnls(A.T, np.r_[L, float(f), float(p)], maxiter=5000)
    raw = []
    for j, ix in enumerate(valid):
        h, I = labels[ix]
        x = [Q(round(float(v[j, i]*weights[j])*10**14), 10**14) for i in I]
        if sum(x):
            raw.append((h, I, x))
    assert raw
    mass = point(lam, ports, raw)[0]
    # Exact correction of row sums and the successful trace.
    target = [min(a, x) for a, x in zip(lam, mass)]
    for i in sorted(range(r), key=lambda i: -target[i]):
        delta = min(lam[i]-target[i], max(-target[i], p-sum(target)))
        target[i] += delta
    assert sum(target) == p
    rows = [(h, I, [v*target[i]/mass[i] if mass[i] else Q(0)
                     for i, v in zip(I, x)]) for h, I, x in raw]
    for i in range(r):
        if not mass[i] and target[i]:
            I = (i,)+tuple(k for k in range(r) if k != i)[:len(ports[0])-1]
            rows.append((0, I, [target[i]]+[Q(0)]*(len(I)-1)))
    if point(lam, ports, rows)[2] < f:
        back = [(h, I, [p*a for a in x]) for h, I, x in hard_strategy(lam, ports)]
        floor = point(lam, ports, back)[2]
        old = point(lam, ports, rows)[2]
        assert floor > f, "need interior f or use analytic hard endpoint"
        ratio = min(Q(1), (f-old+Q(1, 10**13))/(floor-old))
        rows = [(h, I, [s*a for a in x]) for s, menu in ((1-ratio, rows), (ratio, back))
                for h, I, x in menu if s > 0]
    # Increase the rationalized normalized dual uniformly until all
    # assignments satisfy the inequality exactly.
    t = Q(max(1, round(10**14/z[0])), 10**14)
    u = [Q(max(1, round(10**14*y/z[0])), 10**14) for y in z[1:1+r]]
    factor = max([Q(1)]+[sum(lam[i]/(u[i]+t*e) for i, e in zip(I, ports[h]))
                          for h, I in labels])
    t *= factor
    u = [x*factor for x in u]
    data = dict(menus=ports, **{"lambda": lam}, threshold=f, success=p, t=t, u=u,
                abort=min(u), branches=rows)
    verify(data)
    return data


def examples():
    # The last menu is a shift of the two-send (0,1) x (0,3) portfolio.
    rows = [
        ([3, 1], [[0, 1]], "17/20", "1"),
        ([5, 3, 2], [[0, 1, 4]], "4/5", "1"),
        ([4, 2, 1, 1], [[0, 1, 3, 4]], "7/10", "1"),
        ([6, 4, 3, 2, 1], [[0, 0, 2, 4, 7]], "9/10", "1"),
        ([9, 5, 3, 2, 2, 1], [[0, 1, 1, 3, 3, 6]], "9/10", "1"),
        ([4, 2, 1, 1], [[0, 2]], "3/5", "1"),
        ([5, 3, 2], [[0, 1, 2]], "7/10", "4/5"),
        ([4, 3, 2, 1], [[0], ["1/5", "6/5"], ["1/2", "3/2", "7/2", "9/2"]], "4/5", "1")]
    for counts, menus, f, p in rows:
        yield [Q(a, sum(counts)) for a in counts], menus, f, p


def certificates():
    result = []
    for args in examples():
        data = solve(*args)
        check = verify(data)
        assert check["gap"] < Q(1, 10**6)
        result.append(dict(proof=data, checked=check))
    return result
