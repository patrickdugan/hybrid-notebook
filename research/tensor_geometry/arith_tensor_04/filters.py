"""Convex fixed-offset search with rational feasible points and tangent duals."""
from fractions import Fraction as Q
from itertools import product
import os
for key in ("OPENBLAS_NUM_THREADS", "OMP_NUM_THREADS", "MKL_NUM_THREADS"):
    os.environ[key] = "1"
import constrained
import stopping
from qutrit import L, E, TARGET, dot

MENU = (((Q(0), Q(1)), Q(1, 2)), (tuple(map(Q, E)), Q(3, 4)))


def cols(r, alpha, a, ports):
    """Linear constraints G z <= b. Only count vectors below the automatic threshold."""
    assert r >= 2 and alpha > 0 and a > 0
    assert all(fee > 0 and list(h) == sorted(h) and h[0] >= 0 for h, fee in ports)
    def grow(i, t, spec, counts):
        if t >= r*a:
            return
        if i == len(ports):
            yield tuple(counts), tuple(alpha/(t+e) for e in spec)+(Q(0),)*(r-len(spec))
            return
        e, fee = ports[i]
        k = 0
        while t < r*a:
            yield from grow(i+1, t, spec, counts+[k])
            spec = sorted(x+y for x in spec for y in e)[:r]
            t += fee
            k += 1
    yield from grow(0, a, [Q(0)], [])


def constraints(lam, alpha, a, ports):
    n = len(lam)
    assert sum(lam) == 1 and min(lam) > 0 and sorted(lam, reverse=True) == list(lam)
    rows = list(cols(n, alpha, a, ports))
    G = [c for _, c in rows]
    b = [Q(1)]*len(rows)
    for i in range(n):
        G.append(tuple(-Q(i == j) for j in range(n)))
        b.append(-lam[i])
        if i:
            G.append(tuple(Q(j == i)-Q(j == i-1) for j in range(n)))
            b.append(Q(0))
    return G, b, len(rows)


def verify(lam, ports, proof):
    """Exact fixed-pair optimality interval. Any nonnegative dual vector works."""
    a, alpha = Q(proof["offset"]), Q(proof["alpha"])
    G, b, count = constraints(lam, alpha, a, ports)
    z = tuple(map(Q, proof["z"]))
    m = list(map(Q, proof["multipliers"]))
    assert len(m) == len(G) and min(m) >= 0 and len(z) == len(lam)
    assert all(dot(row, z) <= rhs for row, rhs in zip(G, b))
    cost = a*sum(l*l/q for l, q in zip(lam, z))
    grad = [-a*(l/q)**2 for l, q in zip(lam, z)]
    residual = [g+dot(m, c) for g, c in zip(grad, zip(*G))]
    low = cost-dot(grad, z)-dot(m, b)+sum(min(g*l, g*a/alpha) for g, l in zip(residual, lam))
    W = [l/q for l, q in zip(lam, z)]
    ok, _ = constrained.menu_check(lam, W, alpha, a, ports)
    assert ok and low <= cost
    return dict(lower=low, upper=cost, width=cost-low, W=W, count_vectors=count)


def fixed(lam, ports, alpha, a):
    """Return None only on an analytically infeasible pair."""
    import numpy as np
    from scipy.optimize import minimize, nnls
    a, alpha = Q(a), Q(alpha)
    G, b, n = constraints(lam, alpha, a, ports)
    if any(dot(row, lam) > 1 for row in G[:n]):
        return None
    A, B, p = np.array(G, float), np.array(b, float), np.array(lam, float)
    result = minimize(lambda z: float(a)*sum(p*p/z), p,
                      jac=lambda z: -float(a)*(p/z)**2,
                      bounds=[(float(x)/2, None) for x in lam],
                      constraints=dict(type="ineq", fun=lambda z: B-A@z, jac=lambda z: -A),
                      method="SLSQP", options=dict(ftol=3.e-14, maxiter=300))
    z = sorted([max(l, Q(round(float(v)*10**12), 10**12))
                for l, v in zip(lam, result.x)], reverse=True)
    # Faces already binding at lambda force their entire supported prefix.
    for row in G[:n]:
        if dot(row, lam) == 1:
            z = [l if coef else v for l, v, coef in zip(lam, z, row)]
    for j in range(1, len(z)):
        z[j] = min(z[j], z[j-1])
    scale = Q(1)
    for row in G[:n]:
        x, y = dot(row, lam), dot(row, z)
        if y > 1:
            scale = min(scale, (1-x)/(y-x))
    z = [l+(v-l)*scale for l, v in zip(lam, z)]
    point = np.array(z, float)
    active = np.flatnonzero(B-A@point < 5.e-8)
    multipliers = [Q(0)]*len(G)
    if len(active):
        w, _ = nnls(A[active].T, float(a)*(p/point)**2, maxiter=4000)
        for j, val in zip(active, w):
            multipliers[j] = Q(round(float(val)*10**12), 10**12)
    proof = dict(offset=a, alpha=alpha, z=z, multipliers=multipliers)
    return proof, verify(lam, ports, proof)


def grid():
    trials = []
    # Fixed rational grid. The best witness is a global protocol bound.
    # Its optimality over the continuum of outer parameters is not assumed.
    for num in range(26, 53):
        alpha = Q(num, 20)
        for j in range(13):
            a = alpha/2+Q(j, 40)
            ans = fixed(L, MENU, alpha, a)
            if ans:
                proof, cert = ans
                trials.append((alpha*TARGET-cert["upper"], proof, cert))
    lo, p, v = max(trials, key=lambda t: t[0])
    widths = [t[2]["width"] for t in trials]
    # A direction-blind witness also applies when the ternary port is forward.
    # Direct identity there costs 11/10, mixed with the free purity policy.
    false_forward = (TARGET-dot(L, L))/(1-dot(L, L))*Q(11, 10)
    assert lo <= false_forward
    return dict(feasible=len(trials), total=27*13, price_lower=lo,
                proof=p, checked=v, largest_fixed_width=max(widths),
                direction_blind_ceiling=false_forward)


def flat(gaps, rank, a):
    """Two nominal directions, one unit fee per crossing and no free bypass.
    a is chosen so the best scalar schedule fits in two slots.
    """
    ports = [(tuple(map(Q, v)), Q(1)) for v in gaps]
    lam = [Q(1, rank)]*rank
    # Compute the largest alpha admitted at offset a by all relevant schedules.
    options = []
    for counts, row in cols(rank, Q(1), Q(a), ports):
        options.append((1/dot(row, lam), counts))
    alpha, counts = min(options, key=lambda item: (item[0], item[1] != (1, 1)))
    assert counts == (1, 1)
    witness, checks = stopping.menu_witness(lam, [Q(1)]*rank, alpha, Q(a), [(list(e), f) for e, f in ports])
    assert witness == a
    cells = sorted((x+y, i, j) for i, x in enumerate(gaps[0]) for j, y in enumerate(gaps[1]))[:rank]
    assert len(cells) == rank
    w = [Q(1)/(a+2+e)**2 for e, _, _ in cells]
    p = [x/sum(w) for x in w]
    f = (sum(Q(1)/(a+2+e) for e, _, _ in cells))**2/(rank*sum(w))
    mu = sum(x*e for x, (e, _, _) in zip(p, cells))
    assert alpha*f-2-mu == witness
    return dict(rank=rank, ports=gaps, offset=a, alpha=alpha,
                energy=mu, use_fees=2, score=witness, fidelity=f,
                cells=cells, masses=p, schedules=checks, score_gap=0)


def controls():
    lam = (Q(3, 4), Q(1, 4))
    lo, S, w = stopping.weighted_dual(lam, (1, Q(1, 2)), [0, 1], Q(17, 20), Q(3, 10))
    assert lo == Q(193, 6000) and S == Q(75, 26) and w == Q(7, 8)
    x = Q(2, 125)
    assert 4*dot(lam, [1, 0])*lam[1]*x*(1-x) >= (Q(17, 20)-dot(lam, [1-x, x]))**2
    assert lo > 2*x
    base = stopping.menu_witness(L, [2*l for l in L], Q(1), Q(1, 2), [(list(e), f) for e, f in MENU])
    assert base == (Q(19, 50), 3)
    # The AT-03 ordered qubit example has a reverse gap 4/5 and a
    # forward gap 1/50 plus a use fee. Erase directions and use only
    # the now-forward former reverse port at c=1/8.
    b = Q(3, 20)
    ab = b*(1-b)
    assert 4*ab*Q(1, 8)*Q(7, 8) >= (Q(958, 1000)-(1-2*ab))**2
    return dict(strict=lo, free_upper=x, exact_unlimited=base[0], checks=base[1],
                at03_blind_upper=Q(1, 10))
