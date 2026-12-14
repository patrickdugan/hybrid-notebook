"""Exact scheduling and a numerical circuit replay for the two AT-04 tariffs."""
import json
import os
from fractions import Fraction as Q

for k in ("OMP_NUM_THREADS", "MKL_NUM_THREADS", "OPENBLAS_NUM_THREADS", "BLIS_NUM_THREADS"):
    os.environ[k] = "1"

import traffic as t
from traffic import cc, qt, dot, L, E


def wiring(plan):
    """Split every repeated cell in its own pair of physical words."""
    cells = {4*i+j: [] for i in range(3) for j in range(3)}
    words = [[None]*3 for _ in plan["branches"]]
    assert len(words) == 5
    for n, branch in enumerate(plan["branches"]):
        for i, j in enumerate(branch["permutation"]):
            cells[4*i+j].append((n, i, branch["fraction"][i]))
    spare = iter(sorted(set(range(16))-set(cells)))
    split = []
    for u, terms in cells.items():
        assert 1 <= len(terms) <= 2 and sum(x[2] for x in terms) == 1
        n, i, _ = terms[0]
        words[n][i] = u
        if len(terms) == 2:
            m, i, w = terms[1]
            v = next(spare)
            words[m][i] = v
            split.append((u, v, w))
    assert len(split) == 6
    decode = [None]*16
    for n, triple in enumerate(words):
        for phase, word in enumerate(triple):
            assert decode[word] is None
            decode[word] = (n, phase)
    assert decode.count(None) == 1
    return dict(splits=split, fourier=words, decode=decode, retry=False)


def schedule(mode, data, bound):
    plan = qt.primal(data["plan"])
    k = plan["skip"]
    rates = cc.rates(mode)
    skip = cc.ledger(cc.events("skip", None))
    options = []
    for link in cc.LINKS:
        previous = cc.events("continue", link, plan["seed"])
        changes = {
            "prepare_seed": ("correlated_seed", 6, 6, dict(gates=2)),
            "copy_binary_labels": None,
            "fourier_instrument": ("sparse_instrument", 63, 6, dict(gates=21)),
            "undo_permutation_and_phases": ("two_corrections", 6, 2, dict(gates=2))}
        log = [changes.get(ev[0], ev) for ev in previous if changes.get(ev[0], ev)]
        cont = cc.ledger(log)
        d, delay = link
        energy = dot(plan["seed"], E)
        assert cont == (26, 0, 481+6*delay, 96+delay, 2*d, energy, delay*energy,
                        5, 5, 0, 0, Q(3, 4), 2, 2)
        assert skip == cc.profile("skip", None, ())
        avg = tuple(k*u+(1-k)*v for u, v in zip(skip, cont, strict=True))
        options.append((dot(avg, rates), link, avg, log))
    price, link, avg, log = min(options)
    assert link == bound["route"]
    assert sum(avg[i]*rates[i] for i in [4, 5, 6, 11]) == bound["traffic_cost"]
    assert avg[12] == avg[13] == 2-k and avg[7] == avg[8] == 5-4*k
    probe = list(cc.ledger(cc.test_events(avg[3], dot(L, E))))
    probe[3] -= avg[3]
    lower = bound["traffic_lower"]
    score_gain = bound["score_ceiling"]-bound["alpha"]*plan["fidelity_floor"]+price
    assert 0 <= score_gain <= price-lower < Q(7, 1000)
    return dict(route=link, names=cc.NAMES, rates=rates, mean=avg, skip=skip, continued_events=log,
                cost=price, gap=price-lower, local_and_time_cost=price-bound["traffic_cost"],
                score_improvement=score_gain, probe_increment=probe,
                tested_cost=price+dot(probe, rates), valid_mass=1, wiring=wiring(plan))


def simulate(plan, wire):
    """Replay the physical words, including the unused output and all corrections."""
    import numpy as np
    def check(x, y):
        np.testing.assert_allclose(x, y, rtol=0, atol=3.e-12)
    def apply(M, a, b, U):
        check(U.conj().T@U, np.eye(2))
        M[[a, b]] = U@M[[a, b]]
    def rotate(q):
        c, s = np.sqrt([float(1-q), float(q)])
        return np.array([[c, -s], [s, c]], complex)
    weights = plan["seed"]
    pair = np.eye(16, dtype=complex)[:, 0]
    apply(pair, 0, 5, rotate(1-weights[0]))
    apply(pair, 5, 10, rotate(weights[2]/(1-weights[0])))
    pair = pair.reshape(4, 4)
    check(pair, np.diag(np.sqrt(np.array([*weights, 0], float))))
    U = np.eye(16, dtype=complex)
    for i, j, w in wire["splits"]:
        apply(U, i, j, rotate(w))

    omega = np.exp(2j*np.pi/3)
    F = omega**np.outer(range(3), range(3))/np.sqrt(3)
    T, elim = F.copy(), []
    for i, j in ((0, 1), (0, 2), (1, 2)):
        x, y = T[i, i], T[j, i]
        g = np.array([[x.conjugate(), y.conjugate()], [-y, x]])/np.hypot(abs(x), abs(y))
        apply(T, i, j, g)
        elim.append((i, j, g.conj().T))
    check(T, np.diag([1, 1, T[2, 2]]))
    for triple in wire["fourier"]:
        for i, j, g in reversed(elim):
            if i == 1:
                g = g@np.diag([1, T[2, 2]])
            apply(U, triple[i], triple[j], g)
    check(U.conj().T@U, np.eye(16))

    def correct(pi, phase):
        target = np.diag(omega**(-phase*np.arange(3)))@np.eye(3)[list(pi)]
        # Choose two pairs covering the alphabet. A slot can be diagonal.
        from itertools import product
        swaps = ((0, 1), (1, 2), (0, 2))
        for p, q, x, y in product(swaps, swaps, range(2), range(2)):
            if p == q:
                continue
            A, B = np.eye(2)[::1-2*x], np.eye(2)[::1-2*y]
            C = np.eye(3)
            apply(C, *p, A)
            apply(C, *q, B)
            if np.array_equal(C, np.eye(3)[list(pi)]):
                phases = omega**(-phase*np.arange(3))
                A = np.diag([phases[j] if j not in q else 1 for j in p])@A
                B = np.diag(phases[list(q)])@B
                actual = np.eye(3, dtype=complex)
                apply(actual, *p, A)
                apply(actual, *q, B)
                check(actual, target)
                return actual
        raise AssertionError("no two-slot correction")

    c = rotate(plan["skip"]/L[0])
    pre = np.diag([c[0, 0], 1, 1])
    maps = [np.diag([c[1, 0], 0, 0])]
    D = np.diag(np.sqrt(np.array(L, float)))
    for word, action in enumerate(wire["decode"]):
        K = pair@U[word].reshape(4, 4).T
        check(K[3], 0)
        K = K[:3, :3]@pre
        if action is None:
            check(K, 0)
            continue
        n, phase = action
        branch = plan["branches"][n]
        M = correct(branch["permutation"], phase)@K
        expected = [np.sqrt(float(x/(3*l))) for x, l in zip(branch["allocated"], L)]
        check(M, np.diag(expected))
        maps.append(M)
    check(sum(M.conj().T@M for M in maps), np.eye(3))
    states = [D@M.T for M in maps]
    check(sum(x@x.conj().T for x in states), D@D)
    check(sum(abs(np.vdot(D, x))**2 for x in states), float(plan["fidelity_floor"]))
    # Deliberate rejection of one nonzero output leaves its mass in the total.
    failed = states[1]@states[1].conj().T
    good = sum(x@x.conj().T for j, x in enumerate(states) if j != 1)
    check(good+failed, D@D)
    assert np.trace(failed).real > 0
    return len(maps)


def results(matrices=False):
    out = {}
    for mode in t.MODES:
        data = json.loads((t.ROOT/(mode+".json")).read_bytes())
        bounds = t.verify(mode, data)
        delivery = schedule(mode, data, bounds)
        if matrices:
            assert simulate(qt.primal(data["plan"]), delivery["wiring"]) == 16
        out[mode] = dict(bounds=bounds, delivery=delivery)
    return out


if __name__ == "__main__":
    import sys
    print(json.dumps(results("--matrices" in sys.argv), indent=2, sort_keys=True, default=str))
