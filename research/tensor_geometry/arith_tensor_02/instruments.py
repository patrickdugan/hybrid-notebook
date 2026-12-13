"""Independent complex matrix audit, finite feedback search, and convex checks."""
import os
for key in ("OPENBLAS_NUM_THREADS", "MKL_NUM_THREADS", "OMP_NUM_THREADS",
            "BLIS_NUM_THREADS", "VECLIB_MAXIMUM_THREADS", "NUMEXPR_NUM_THREADS"):
    os.environ[key] = "1"

from fractions import Fraction as F
from functools import lru_cache
from itertools import product
from math import sqrt
import numpy as np
from scipy.optimize import minimize
from frontier import levels, certify, prefix_circuit

EPS = 2e-10


def mass(x):
    return float(np.vdot(x, x).real)


def spectrum(x):
    return np.linalg.svd(x, compute_uv=False)**2


def passive(x, e):
    return float(np.dot(spectrum(x), e))


def fourier_isometry(n, m, tag):
    """Complex rectangular matrix with orthonormal columns and column phases."""
    j = np.arange(n)[:, None]
    k = np.arange(m)[None, :]
    a = np.exp(2j*np.pi*j*k/n + 1j*(tag+1)*(j*j+3*k)/(n+1))/sqrt(n)
    assert np.max(abs(a.conj().T@a-np.eye(m))) < EPS
    return a


@lru_cache(None)
def measurement(n, tag):
    # Two noncommuting Kraus matrices with effects in a rotated basis.
    a = fourier_isometry(n, n, tag)
    u = np.linspace(0.07, 0.91, n)
    k = tuple(fourier_isometry(n, n, tag+1+i) @ np.diag(np.sqrt(w)) @ a.conj().T
              for i, w in enumerate((u, 1-u)))
    assert np.max(abs(sum(m.conj().T@m for m in k)-np.eye(n))) < EPS
    if n > 1:
        assert mass(k[0]@k[1]-k[1]@k[0]) > 1e-6
    return k


def instrument(x, side, tag, e):
    k = measurement(x.shape[side], tag)
    ys = [m@x if not side else x@m.T for m in k]
    reduced = (lambda a: a.conj().T@a) if not side else (lambda a: a@a.conj().T)
    assert np.max(abs(sum(map(reduced, ys))-reduced(x))) < EPS
    # Unnormalized spectra, so the tail comparison includes all probabilities.
    a = spectrum(x)
    b = sum(map(spectrum, ys))
    assert abs(a.sum()-b.sum()) < EPS
    assert np.min(np.cumsum(b-a)) > -EPS
    assert sum(passive(y, e) for y in ys) <= passive(x, e)+EPS
    return ys


def one_message():
    trials = histories = 0
    for d, rank in ((3, 1), (4, 2), (4, 4), (5, 3)):
        for i in range(6):
            w = np.arange(rank, 0, -1, dtype=float)
            w /= w.sum()
            x = (fourier_isometry(d, rank, i) @ np.diag(np.sqrt(w))
                 @ fourier_isometry(d, rank, 2*i+2).T)
            e = np.array([0, 0, 2, 4, 4][:d], dtype=float)
            # The right index is the message. It is generally not energy diagonal.
            mu = float(np.dot(np.sum(abs(x)**2, axis=0), e))
            assert passive(x, e) <= mu+EPS
            lam = np.arange(d, 0, -1, dtype=float)
            lam /= lam.sum()
            target = np.diag(np.sqrt(lam))
            f = cost = kept = all_mass = 0.
            for j, y in enumerate(instrument(x, i % 2, i, e)):
                for k, z in enumerate(instrument(y, 1-i % 2, i+1+j, e)):
                    histories += 1
                    p = mass(z)
                    all_mass += p
                    cost += passive(z, e)
                    if (j, k) == (0, 1):  # forced abort, already charged
                        continue
                    kept += p
                    overlap = abs(np.vdot(target, z))**2
                    assert overlap <= np.dot(np.sqrt(lam), np.sqrt(spectrum(z)))**2+EPS
                    f += overlap
            assert 0 < kept < 1 and abs(all_mass-1) < EPS and cost <= mu+EPS
            for t in (0.01, 0.1, 1, 10, 100):
                assert f/np.sum(lam/(e+t))-t <= mu+EPS
            trials += 1
    return dict(trials=trials, histories=histories, forced_aborts=trials)


def replay_prefix(cert, directions):
    """Propagate both physical prefix registers in the indicated directions."""
    circuit = prefix_circuit(cert, directions)
    x = np.ones((1, 1))
    prefixes = [()]
    paid = 0.
    for j, sender in enumerate(directions):
        n = len(prefixes)
        e = cert["ports"][j]
        m = len(e)
        v = np.zeros((n*m*m, n))
        for i, past in enumerate(prefixes):
            for g in circuit["gates"]:
                if g["prefix"] == past:
                    for b, z in enumerate(g["squared_amplitudes"]):
                        v[(i*m+b)*m+b, i] = sqrt(z)
                    break
            else:
                v[i*m*m, i] = 1  # arbitrary unused prefix completion
        assert np.max(abs(v.T@v-np.eye(n))) < EPS
        y = (v@(x if sender == "A" else x.T)).reshape(n*m, m, n)
        paid += sum(e[b]*mass(y[:, b, :]) for b in range(m))
        x = y.transpose(0, 2, 1).reshape(n*m, n*m)
        if sender == "B":
            x = x.T
        prefixes = [p+(b,) for p in prefixes for b in range(m)]
    order = [prefixes.index(word) for word in cert["words"]]
    amp = x[order, order]
    assert abs(mass(amp)-1) < EPS
    assert abs(paid-float(cert["primal"])) < EPS
    assert abs(sum(sqrt(l)*a for l, a in zip(cert["weights"], amp))**2
               - float(cert["fidelity"])) < EPS


def encoder(x, choice):
    # Align the local input to its actual Schmidt basis after each record.
    # Append a coherent pair with probabilities depending on the prefix.
    u, _, _ = np.linalg.svd(x)
    n = len(x)
    a = np.zeros((4*n, n))
    for i in range(n):
        q = (.17+.10*i/n) if not choice else (.30+.12*i/n)
        a[4*i, i], a[4*i+3, i] = sqrt(1-q), sqrt(q)
    v = a@u.conj().T
    assert np.max(abs(v.conj().T@v-np.eye(n))) < EPS
    return v


def move(x, side, choice, before, after):
    """Orient the pure matrix at the sender, split M, transfer it to the other index."""
    if side:
        x = x.T
    n = len(x)
    tensor = (encoder(x, choice)@x).reshape(2*n, 2, n)
    y = tensor.reshape(2*n, 2*n)
    paid = mass(tensor[:, 1, :])
    assert abs(mass(x)-mass(y)) < EPS
    assert passive(y, after) <= passive(x, before)+paid+EPS
    # Explicit diagonal in M energy x old receiver Schmidt basis.
    _, _, vh = np.linalg.svd(x)
    diag = np.sum(abs(tensor@vh.conj().T)**2, axis=0)
    assert np.max(abs(diag.sum(axis=0)-spectrum(x))) < EPS
    assert np.min(np.cumsum(spectrum(y)-np.sort(diag.ravel())[::-1])) > -EPS
    return (y.T if side else y), paid


def search(k):
    """Optimize alpha*f - mu over a finite tree by backward induction.

    Each reached record can choose sender and isometry separately. The binary
    noncommuting instrument acts on the receiver except on the last send.
    Terminal local Schmidt alignment is allowed. General upper bound is t.
    """
    ports = [[0, 1]]*k
    lam = [F(1, 2**k)]*(2**k)
    cert = certify(ports, lam, F(1))
    es = [np.array([float(z) for z, _ in levels(ports[:j])]) for j in range(k+1)]
    alpha = float(1/sum(l/(c+1) for l, (c, _) in zip(lam, levels(ports))))
    nodes = [0]*(k+1)

    def solve(x, j):
        nodes[j] += 1
        if j == k:
            f = np.sqrt(spectrum(x)).sum()**2/2**k
            return alpha*f, f, 0., ""
        options = []
        for side, choice in product((0, 1), repeat=2):
            y, pay = move(x, side, choice, es[j], es[j+1])
            ys = [y] if j+1 == k else instrument(y, 1-side, j+choice, es[j+1])
            values = [solve(z, j+1) for z in ys]
            f = sum(u[1] for u in values)
            c = pay + sum(u[2] for u in values)
            tree = str(2*side+choice)+"".join(u[3] for u in values)
            options.append((alpha*f-c, f, c, tree))
        best = max(options, key=lambda u: (round(u[0], 11), u[3]))
        assert best[0] <= mass(x)+passive(x, es[j])+EPS
        return best

    score, f, c, tree = solve(np.ones((1, 1)), 0)
    assert abs(alpha*float(cert["fidelity"])-float(cert["primal"])-1) < EPS
    for route in product("AB", repeat=k):
        replay_prefix(cert, route)
    return dict(sends=k, nodes=nodes, plans=4**(2**k-1), policy_preorder=tree,
                score=round(float(score), 8), fidelity=round(float(f), 8),
                cost=round(float(c), 8), alpha=round(alpha, 8),
                bound_and_attained=1, directions_replayed=2**k)


def convex_check(cert):
    """Independent primal QCQP over nonnegative Schmidt amplitudes."""
    cells = levels(cert["ports"], cert["cap"])[:len(cert["weights"])]
    e = np.array([float(c) for c, _ in cells])
    a = np.sqrt([float(z) for z in cert["weights"][:len(e)]])
    f = float(cert["fidelity"])
    target = sqrt(f)
    result = minimize(lambda x: np.dot(e*x, x), a/np.linalg.norm(a),
                      jac=lambda x: 2*e*x, method="SLSQP", bounds=[(0, 1)]*len(e),
                      constraints=[dict(type="ineq", fun=lambda x: 1-x@x,
                                        jac=lambda x: -2*x),
                                   dict(type="ineq", fun=lambda x: a@x-target,
                                        jac=lambda x: a)],
                      options=dict(ftol=1e-10, maxiter=500))
    assert result.success, result.message
    assert mass(result.x) <= 1+1e-9 and a@result.x >= target-1e-9
    assert abs(result.fun-float(cert["lower"])) < 1e-8
    return round(float(result.fun), 8)


def constrained():
    # R never moves. The successful branch sends the input. The failure
    # path measures and discards the message, retaining an explicit flag.
    lam = np.array([.75, .25])
    x = np.diag(np.sqrt(lam))
    p = .375
    ok = sqrt(p)*x
    failed = [sqrt(1-p)*x[:, [i]] for i in range(2)]
    assert np.allclose(ok@ok.T+sum(y@y.T for y in failed), np.diag(lam))
    assert abs(abs(np.vdot(x, ok))**2-p) < EPS
    classical = sum(abs(np.vdot(x, np.outer(x[:, i], np.eye(2)[i])))**2
                    for i in range(2))
    assert abs(classical-.625) < EPS
    return dict(reference=["3/4", "1/4"], valid="3/8", conditional=1,
                all_f="3/8", mean_cost="3/32", ground_max="5/8", free_ground="3/4")


def receipt(fixed):
    checks = {}
    for name, row in fixed.items():
        c = row["cert"]
        directions = [next(g["sender"] for g in row["circuit"]["gates"]
                           if len(g["prefix"]) == j) for j in range(len(c["ports"]))]
        replay_prefix(c, directions)
        if c["t"] is not None:
            checks[name] = convex_check(c)
    return dict(matrix=one_message(), constrained=constrained(),
                feedback=[search(2), search(3)], primal_QCQP=checks)
