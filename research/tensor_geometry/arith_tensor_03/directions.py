"""Exact counterexamples and complex replay of teleportation and feedback."""
from fractions import Fraction as Q
from prices import sqrt_lo
import numpy as np


def direction_choice():
    # Compare the best input-independent lottery of one directed port to
    # a premeasurement selecting direction. Score = coherence/sqrt(ab) - cost.
    b, g = Q(1, 10), Q(91, 18)
    z, c = Q(9, 109), Q(1, 5)
    v = Q(1, 2)
    ab = b*(1-b)
    assert v*(g+v)*4*ab == 1 and v*(Q(3, 2)+v) == 1
    assert z == v/(g+2*v) and c == v/(Q(3, 2)+2*v)
    # Conditional small masses. A diagonal pre-instrument has these
    # branch marginals divided by the input probabilities as Kraus squares.
    w = 2*b-z
    assert 0 < z < b < w < Q(1, 2)
    cost = (g*z+Q(3, 2)*c)/2
    gain = (sqrt_lo(z*(1-z)/ab)+Q(4, 5)*sqrt_lo(w*(1-w)/ab))/2
    assert gain-cost > v
    return dict(b=b, gaps=[g, Q(3, 2)], posterior_minor=[z, w],
                prob=[Q(1, 2)]*2, reverse_excited=c, independent_score=v,
                cost=cost, conditional_score_floor=gain-cost,
                fidelity_floor=1-2*ab+2*ab*gain)


def feedback():
    # q(Alice requests a forward slot) <= 1/2. Also check a portfolio
    # with no usage constraint but an explicit fee on each forward use.
    a, b = Q(17, 20), Q(3, 20)
    c, gr, gf, fee = Q(1, 20), Q(4, 5), Q(1, 50), Q(11, 50)
    table = [[l*(1-c), l*c] for l in (a, b)]
    residual = [Q(2, 5), Q(1, 10)]
    x, y = [t[0]-r for t, r in zip(table, residual)], [t[1] for t in table]
    assert x == [Q(163, 400), Q(17, 400)] and y == [Q(17, 400), Q(3, 400)]
    pairs = [[x[0], y[1]], [y[0], x[1]]]
    q = sum(residual)
    assert q == Q(1, 2)
    assert [sum(col) for col in zip(*pairs, residual)] == [a, b]
    gain = sum(sqrt_lo(u*v) for u, v in pairs+[residual])
    P = a*a+b*b
    f = P+2*sqrt_lo(a*b)*gain
    mu = gr*c+gf*residual[1]
    assert mu == Q(21, 500)
    # Universal affine majorants on each prechosen mode. The second
    # dominates sqrt(w*(1-w)) by a globally nonnegative quadratic.
    slope, ir, jf = Q(4, 5), Q(1, 50), Q(241, 1000)
    # (ir + slope*w)*(ir + slope*w + gr) - w*(1-w)
    A, B, C = 1+slope**2, (2*ir+gr)*slope-1, ir*(ir+gr)
    assert A > 0 and B*B == 4*A*C and -B/(2*A) == Q(1, 10)
    B, C = 2*jf*slope-1, jf**2
    assert B*B < 4*A*C
    pre = slope*b+ir+(jf-ir)*q
    tariff_pre = slope*b+max(ir, jf-fee)
    def ceiling(score, budget):
        return P+2*(sqrt_lo(a*b)+Q(1, 10**18))*(score+budget)
    target = Q(957, 1000)
    assert f > target > ceiling(pre, mu) and target > ceiling(tariff_pre, mu+q*fee)
    return dict(input=[a, b], seed=c, reverse_gap=gr, forward_gap=gf,
                source=table, signed_pairs=pairs, forward=residual,
                probability_per_sign=[sum(m)/2 for m in pairs], request_rate=q,
                gain_floor=gain, purity=P, fidelity_floor=f, target=target, cost=mu,
                pre_score_ceiling=pre, pre_fidelity_ceiling=ceiling(pre, mu),
                fee=fee, with_fee_cost=mu+q*fee, with_fee_score_ceiling=tariff_pre,
                with_fee_pre_fidelity_ceiling=ceiling(tariff_pre, mu+q*fee))


def adj(x):
    return x.T.conj()


def close(x, y):
    np.testing.assert_allclose(x, y, rtol=0, atol=3.e-11)


def check_channel(lam, ops, valid):
    """ops are branch maps from the supplied input to the final Bob."""
    a = np.asarray(lam, dtype=float)
    D = np.diag(np.sqrt(a))
    close(sum(adj(k)@k for k in ops), np.eye(len(a)))
    x = [D@k.T for k in ops]
    close(sum(u@adj(u) for u in x), D@D)
    mass = [float(np.vdot(u, u).real) for u in x]
    f = sum(abs(np.vdot(D, u))**2 for u, ok in zip(x, valid) if ok)
    return mass, float(f)


def teleport(c):
    """Contract a resource diag(sqrt(1-c),sqrt(c)) with four Bell bras."""
    C = np.diag(np.sqrt([1-float(c), float(c)]))
    U = np.eye(2, dtype=complex)
    X, Z = U[::-1], np.diag([1., -1.])
    maps = []
    for P in (U, Z, X, 1j*X@Z):
        # Bell coefficient matrix P/sqrt(2), followed by Bob's correction.
        maps.append(P@C@adj(P)/np.sqrt(2))
    return maps


def replay_feedback():
    d = feedback()
    a, b = map(float, d['input'])
    c = float(d['seed'])
    m = np.array(d['source'], float)
    B = np.diag(np.sqrt([1-c, c]))
    kraus, ops = [], []
    # Alice measures A and her received seed half. k=((i+parity) mod 2)
    # determines Bob's remaining label. A complex phase tests conjugation.
    for parity, pair in enumerate(d['signed_pairs']):
        for phase in (1j, -1j):
            row = np.zeros((2, 2), complex)
            fix = np.zeros_like(row)
            for i, val in enumerate(pair):
                j = i ^ parity
                row[i, j] = phase**i*np.sqrt(float(val)/(2*m[i, j]))
                fix[i, j] = (phase.conjugate())**i
            kraus.append(row.reshape(1, 4))
            ops.append(fix@B@row.T)
    send = np.zeros((2, 4), complex)
    for i, val in enumerate(d["forward"]):
        send[i, 2*i] = np.sqrt(float(val)/m[i, 0])
    kraus.append(send)
    # Bob's old register is |0> on this outcome.
    ops.append(send[:, ::2]*B[0, 0])
    close(sum(adj(k)@k for k in kraus), np.eye(4))
    masses, f = check_channel([a, b], ops, [True]*5)
    close(masses, np.repeat(list(map(float, d['probability_per_sign'])), 2).tolist()+[.5])
    close(f, float(d["fidelity_floor"]))
    close(float(d["cost"]), .8*c+.02*b*abs(ops[-1][1, 1])**2)
    _, flagged = check_channel([a, b], ops, [True]*4+[False])
    assert flagged < f and sum(masses[:4]) < .501
    return dict(branches=5, fidelity=round(f, 10), without_forward_credit=round(flagged, 10))


def replay_teleport():
    checks = 0
    for b in (.5, .35, .25, .15, .01):
        for c in (0., .01, .05, .1, .25, .5):
            ops = teleport(c)
            masses, f = check_channel([1-b, b], ops, [True]*4)
            target = 1-2*b*(1-b)+4*b*(1-b)*np.sqrt(c*(1-c))
            close(f, target)
            if c == .5:
                for k in ops:
                    close(k, np.eye(2)/2)
                close(masses, [.25]*4)
            checks += 1
    d = direction_choice()
    z, w = map(float, d["posterior_minor"])
    D = np.diag(np.sqrt([.9, .1]))
    filters = [np.diag(np.sqrt([1-t, t]))@np.linalg.inv(D)/np.sqrt(2) for t in (z, w)]
    maps = [filters[0]]+[m@filters[1] for m in teleport(.2)]
    masses, f = check_channel([.9, .1], maps, [True]*5)
    close(masses[0], .5)
    close(float(d["fidelity_floor"]), f)
    return dict(teleport_points=checks, prefilter_branches=len(maps))


def receipt():
    return dict(prechoice=direction_choice(), feedback=feedback(),
                feedback_circuit=replay_feedback(), teleportation=replay_teleport())
