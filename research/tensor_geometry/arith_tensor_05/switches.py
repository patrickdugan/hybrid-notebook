"""Exact link-unlock tests, and the binary mixed-direction protocols."""
from fractions import Fraction as Q
from itertools import combinations_with_replacement
import json
from traffic import L, E, dot, qt, PARENT
import graph


def improved_cover():
    data = json.loads((PARENT/"COVER.json").read_bytes())
    a, y = Q(data["alpha"]), list(map(Q, data["root"]))
    d = [a*l for l in L]
    tab = data["reverse"]
    D = tab["scale"]
    changed = []
    table = {}
    for p, v in tab["vertices"]:
        if d[2]*D*v[3] > 5*v[2]*(v[2]+v[3]):
            changed.append(p)
            assert Q(p[2]) == 0 and D % 100 == 0
            v[2] += D//50
            v[3] -= D//100
            v[4] -= D//100
        table[tuple(map(Q, p))] = v
    assert len(changed) == 4
    cert = qt.verify(data)
    needs = []
    for code in tab["leaves"]:
        tri = qt.TRI
        for ch in code:
            tri = qt.split(tri)[int(ch)]
        for v, w in combinations_with_replacement([table[p] for p in tri], 2):
            for i in range(3):
                needs.append(d[i]*D*(v[3]+w[3])/(v[i]*(w[i]+w[3])+w[i]*(v[i]+v[3])))
    # Solve every F-prefix terminal inequality for the cheapest allowed constant tail.
    forward = []
    h = qt.F_FEE
    for i, j, k in qt.PERMS:
        left = 1-d[i]/(y[i]+h)-d[j]/(y[j]+h+1)
        assert left > 0
        forward.append(d[k]/left-y[k]-h)
    threshold = max(max(forward), max(needs), Q(1))
    assert max(needs) < 5 < threshold < Q(26, 5)
    return dict(modified=changed, reverse_limit=max(needs), forward_limit=max(forward),
                sufficient_gap=threshold, quadratics=len(needs), quartics=cert["reverse"],
                lower=cert["lower"], upper=cert["upper"])


def early_offer():
    """Use the high-gap F port even on a history with no original send."""
    data = json.loads((PARENT/"COVER.json").read_bytes())
    baseline = qt.verify(data)
    old = baseline["circuit"]
    early = (Q(131, 1000), Q(8, 10000), Q(0))
    rem = [x-y for x, y in zip(L, early)]
    p = old["seed"]
    cost = Q(71, 10)*early[1]+sum(rem)*(qt.R_FEE+dot(p, E))
    def overlap(x):
        return sum(qt.root_floor(l*u) for l, u in zip(L, x))**2
    f = overlap(early)
    mass = list(early)
    for b in old["branches"]:
        x = [z*p[j]*w for z, j, w in zip(rem, b["permutation"], b["fraction"])]
        f += overlap(x)
        mass = [u+v for u, v in zip(mass, x)]
    assert tuple(mass) == L and f >= qt.TARGET and cost < baseline["lower"]
    return dict(early=early, continued=rem, entry_early=Q(71, 10)*early[1], fidelity_floor=f,
                price=cost, improvement=baseline["lower"]-cost, reference=mass)


def binary():
    data = json.loads((graph.ROOT/"BINARY.json").read_bytes())
    cert = graph.check(graph.binary_contract(), data["full"])
    restricted = graph.check(graph.binary_contract(True), data["product"])
    plan = graph.binary_plan()
    diff = cert["bound"]-plan["score"]
    assert 0 <= diff < Q(184, 10**13)
    assert restricted["bound"] < plan["score"] < cert["bound"] < plan["blind_ceiling"]
    return dict(full=cert, product_only=restricted, plan=plan, width=diff,
                improvement=plan["score"]-restricted["bound"])


def simulate():
    import numpy as np
    def close(x, y):
        np.testing.assert_allclose(x, y, rtol=0, atol=2.e-12)
    # Conditional coherent tags, rotation, retained label and Bell measurement.
    case = binary()["plan"]
    x, y, t = np.arctan(np.array(case["tangents"], float))
    tag = np.stack([np.cos([x-t, y-t]), np.sin([x-t, y-t])])
    B = np.array([[np.cos(t), -np.sin(t)], [np.sin(t), np.cos(t)]])
    seed = B@tag
    lam = np.array([.8, .2])
    close(2*lam@(tag[1]**2), float(case["forward"]))
    close(lam@(seed[1]**2)/2, float(case["reverse"]))
    ops = []
    for flip in range(2):
        for phase in range(2):
            bra = np.zeros((2, 2))
            for i in range(2):
                bra[i, i ^ flip] = (-1)**(phase*i)/np.sqrt(2.)
            ops.append(np.sqrt(2.)*bra@(seed*bra.T))
    close(sum(K.T@K for K in ops), np.eye(2))
    close(sum(abs(np.trace(np.diag(lam)@K))**2 for K in ops), float(case["fidelity_floor"]))
    early = early_offer()
    old = qt.primal(json.loads((PARENT/"COVER.json").read_bytes())["plan"])
    skip = np.diag(np.sqrt([float(z/l) for z, l in zip(early["early"], L)]))
    pre = np.diag(np.sqrt([float(z/l) for z, l in zip(early["continued"], L)]))
    ops = [skip]
    for b in old["branches"]:
        for j in range(3):
            bra = np.zeros((3, 3), complex)
            fix = np.zeros_like(bra)
            for i, k in enumerate(b["permutation"]):
                phase = np.exp(2j*np.pi*j*i/3)
                bra[i, k] = phase*np.sqrt(float(b["fraction"][i])/3)
                fix[i, k] = phase.conjugate()
            ops.append(fix@np.diag(np.sqrt(np.array(old["seed"], float)))@bra.T@pre)
    close(sum(K.conj().T@K for K in ops), np.eye(3))
    close(sum(abs(np.trace(np.diag(np.array(L, float))@K))**2 for K in ops),
          float(early["fidelity_floor"]))
    return len(ops)

def caps():
    """Benchmark only. Bound send count with simultaneous forward and reverse ceilings."""
    import bounds
    old = qt.verify(json.loads((PARENT/"COVER.json").read_bytes()))
    # Half the benchmark plan, half the exact unit-fidelity qutrit transfer.
    cost = (old["upper"]+Q(5, 4))/2
    # Floor of 0.95 makes the conservative fidelity slack exactly 1/20.
    slack = [Q(1, 20), Q(1), old["circuit"]["skip"]/2]
    assert old["circuit"]["fidelity_floor"] >= qt.TARGET and min(slack) > 0
    eps = Q(1, 1000)
    cap = bounds.constrained_cap(cost, slack, old["lower"], Q(1, 2), eps, 1)
    assert cap["residual"] <= eps
    assert bounds.sharp(cap["maxima"][0], Q(1, 2), cap["cutoff"]-1) > eps
    return dict(strict_cost=cost, slack=slack, lower=old["lower"], cap=cap, ceilings=[1, 1],
                perfect=bounds.endpoint(), zero_ceiling=bounds.zero_ceiling())


def gram_checks():
    """Complex matrix diagnostics independent of the two-dimensional reduction."""
    import numpy as np
    data = json.loads((graph.ROOT/"BINARY.json").read_bytes())["full"]
    knots = [(float(Q(p)), np.array(graph.rows(t), float)) for p, t in data["after"]["cover"]]
    y = np.array(graph.rows(data["before"]["table"]), float)[:, 0]
    rng = np.random.default_rng(5004)
    count = complex_count = 0
    for n in (2, 3, 5, 8, 16, 31):
        for trial in range(16):
            U, _ = np.linalg.qr(rng.normal(size=(n, n))+1j*rng.normal(size=(n, n)))
            vals = rng.random(n)
            if trial < 2:
                vals[:] = trial
                U = np.eye(n)
            elif trial < 6:
                vals = (vals > .5).astype(float)
            G = (U*vals)@U.conj().T
            p = float(G[0, 0].real)
            assert -1.e-14 <= p <= 1+1.e-14
            p = max(0., min(1., p))
            if np.linalg.norm(G[1:, 0].imag) > 1.e-8:
                complex_count += 1
            (l, left), (r, right) = next((a,b) for a,b in zip(knots, knots[1:]) if a[0] <= p <= b[0])
            table = left+(right-left)*(p-l)/(r-l)
            I = np.eye(n)
            for a, (u, v) in zip(y, table):
                charge = a*I+2*np.diag([0]+[1]*(n-1))+.5*(I-G)
                pull = v*I
                if p > 1.e-12:
                    pull = pull-(v-u)*np.outer(G[:, 0], G[0, :])/p
                assert np.linalg.eigvalsh(charge-pull).min() >= -2.e-12
                count += 1
    assert count == 192 and complex_count > 64
    return count, complex_count
