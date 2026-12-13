"""Numerical checks independent of the exact rational witness verifier."""
from fractions import Fraction as Q
from itertools import combinations
from directions import adj, close
import frontier
import numpy as np
from scipy.optimize import minimize


def random_matrix(rng, m, n):
    return rng.normal(size=(m, n))+1j*rng.normal(size=(m, n))


def isometry(rng, m, n):
    return np.linalg.qr(random_matrix(rng, m, n))[0]


def hard_dual(lam, d):
    # Independent formulation. Every size-d subset inequality is imposed.
    r = len(lam)
    A = np.asarray([[int(i in S) for i in range(r)]
                    for S in combinations(range(r), d)], float)
    w = np.asarray(lam, float)**2
    sol = minimize(lambda z: np.sum(w/z), np.full(r, .9/d), jac=lambda z: -w/z**2,
                   method="SLSQP", bounds=[(1.e-10, 1)]*r,
                   constraints=dict(type="ineq", fun=lambda z: 1-A@z, jac=lambda z: -A),
                   options=dict(ftol=1.e-12, maxiter=800))
    assert sol.success and min(sol.x) > 0 and max(A@sol.x) <= 1+1.e-9
    return float(sol.fun)


def hard():
    rng = np.random.default_rng(3059)
    cases = [[3, 1], [4, 2, 1, 1], [5, 4, 1], [3, 3, 3, 2, 1],
             [9, 5, 4, 4, 3, 2], [1, 1, 1, 1], [5, 4, 3]]
    results = []
    differing = 0
    for case in cases:
        lam = [Q(i, sum(case)) for i in case]
        r, n = len(lam), len(lam)+1  # deliberately include a null input direction
        L = np.array(lam, float)
        D = np.diag(np.sqrt(L))
        R, A, B = [isometry(rng, n, n) for _ in range(3)]
        source = R[:, :r]@D@A[:, :r].T
        target = R[:, :r]@D@B[:, :r].T
        for d in range(1, r+1):
            c = frontier.certificate(lam, d)
            F = frontier.verify(lam, d, c)
            close(F, min(F, float(sum(lam[:d]))))
            est = hard_dual(lam, d)
            assert abs(F-est) < 2.e-8
            th = np.sqrt(float(c["theta2"]))
            C = np.sqrt(F)
            Y = L*C/np.maximum(L, th)
            W = R[:, :r]@np.diag(Y)@adj(R[:, :r])
            close(sum(sorted(L/Y, reverse=True)[:d]), 1)
            close(L@Y, F)
            total = np.zeros((n, n), complex)
            m = np.zeros_like(total)
            actual, kept = [], np.zeros_like(total)
            for k, (w, labels) in enumerate(c["branches"]):
                S = list(labels)
                u = np.sqrt(float(w))*np.array([1. if i < c["ell"] else th/L[i] for i in S])
                U = isometry(rng, d, d)
                K = U@np.diag(u)@adj(A[:, S])
                decode = B[:, S]@adj(U)
                X = source@K.T@decode.T
                total += adj(K)@K
                m += X@adj(X)
                p = float(np.vdot(X, X).real)
                close(p, sum(L[S]*u**2))
                if abs(p-float(w)) > 1.e-9:
                    differing += 1
                close(abs(np.vdot(target, X))**2, float(w)*F)
                close(np.trace(W@X@adj(X)), float(w)*F)
                assert np.linalg.matrix_rank(X, tol=1.e-10) <= d
                actual.append(p)
                if k:
                    kept += X@adj(X)
            # Complete on the null direction and add an exactly zero Kraus map.
            for K in (adj(A[:, -1:]), np.zeros((1, n), complex)):
                total += adj(K)@K
                close(source@K.T, 0)
            close(total, np.eye(n))
            close(m, source@adj(source))
            close(sum(actual), 1)
            close(np.trace(kept), sum(actual[1:]))
            close(np.trace(W@kept), (1-float(c["branches"][0][0]))*F)
            assert min(np.linalg.eigvalsh(m-kept)) > -1.e-10
            # Random complex low-rank ket in the input support.
            for _ in range(4):
                Z = R[:, :r]@random_matrix(rng, r, d)@random_matrix(rng, d, n)
                assert abs(np.vdot(target, Z))**2 <= np.trace(W@Z@adj(Z)).real+1.e-8
            rows = []
            for w, S in c["branches"]:
                p = sum(w*(lam[i] if i < c["ell"] else c["theta2"]/lam[i]) for i in S)
                rows.append(dict(w=w, labels=S, actual=p))
            assert sum(x["actual"] for x in rows) == 1
            results.append(dict(counts=case, d=d, ell=c["ell"], theta2=c["theta2"],
                                a=c["a"], b=c["b"], rows=rows, free=sum(lam[:d]),
                                kept_mass=sum(t["actual"] for t in rows[1:]),
                                kept_coefficient=1-rows[0]["w"]))
    assert differing
    return dict(tables=results, unequal_branch_weights=differing, dual_checks=len(results))


def leakage():
    rng = np.random.default_rng(992)
    worst = 0.
    flags = tight = 0
    for k in range(24):
        r = 4
        L = np.array([.5, .25, .125, .125])
        D = np.diag(np.sqrt(L))
        U = isometry(rng, r, r)
        # Routes F and F,R,F move the entire same data register. Project
        # locally on the sending shore only along the comparison trajectory.
        stages = [2] if k < 12 else [1, 1, 2]
        live = [(U, U, True)]
        q = mu = 0.
        for j, cap in enumerate(stages):
            V = isometry(rng, r, r)
            P = V[:, :cap]@adj(V[:, :cap])
            H = V@np.diag([0]*cap+[1]*(r-cap))@adj(V)
            J = isometry(rng, 2*r, r).reshape(2, r, r)
            assert np.linalg.norm(J[0]@J[1]-J[1]@J[0]) > 1.e-4
            rows = []
            for M, N, ok in live:
                x = M@D
                q += np.linalg.norm(x-P@x)**2
                mu += np.trace(adj(x)@H@x).real
                for i, K in enumerate(J):
                    rows.append((K@M, K@P@N, ok and (j > 0 or i == 0)))
            live = rows
        close(q, mu)
        close(sum(adj(m)@m for m, _, _ in live), np.eye(r))
        comp = sum((D@n.T)@adj(D@n.T) for _, n, _ in live)
        assert min(np.linalg.eigvalsh(D@D-comp)) >= -1.e-12
        assert np.trace(comp).real < 1
        assert all(np.linalg.matrix_rank(n, 1.e-10) <= 2 for _, n, _ in live)
        err = sum(np.linalg.norm((m-n)@D)**2 for m, n, _ in live)
        assert err <= q+1.e-10
        F, G = [sum(abs(np.trace(pair[t]@D@D))**2 for pair in live if pair[2])
                for t in (0, 1)]
        cap = (.5+np.sqrt(3/32))**2
        assert G <= cap+1.e-10 and np.sqrt(F) <= np.sqrt(G)+np.sqrt(q)+1.e-10
        worst = max(worst, err/q)
        flags += sum(not ok for _, _, ok in live)
    # Nonvacuous bound near the identity. A small actual tail is dropped.
    for t in (.001, .005, .02):
        d = np.diag(np.sqrt([1-t, t]))
        P = np.diag([1., 0.])
        comp = d@P@d
        q = np.linalg.norm(d-d@P)**2
        close(q, t)
        assert min(np.linalg.eigvalsh(d@d-comp)) >= 0
        f0 = np.trace((d@d)**2)
        assert 0 < (1-np.sqrt(f0))**2 <= q
        tight += 1
    return dict(single=12, triple=12, rejected=flags, max_residual_ratio=round(worst, 8),
                positive_converses=tight)


def forward(certificates):
    rng = np.random.default_rng(401)
    noncommuting = 0
    opponents = 0
    for cert in certificates:
        p = cert["proof"]
        lam = np.array(p["lambda"], float)
        r = len(lam)
        D = np.diag(np.sqrt(lam))
        u, t = np.array(p["u"], float), float(p["t"])
        menus = [np.asarray(e, float) for e in p["menus"]]
        # Reconstruct all diagonal Kraus operators from their certified masses.
        total = np.zeros((r, r))
        f = cost = 0.
        for h, I, x in p["branches"]:
            K = np.diag(np.sqrt(np.array(x, float)/lam[list(I)]))@np.eye(r)[list(I)]
            X = D@K.T
            total += K.T@K
            f += abs(np.vdot(D, X@np.eye(r)[list(I)]))**2
            cost += np.diag(X.T@X)@menus[h][:len(I)]
        failure = np.array(cert["checked"]["failure"], float)
        close(total+np.diag(failure/lam), np.eye(r))
        close(cost, float(cert["checked"]["upper"]))
        close(f, float(cert["checked"]["overlap_floor"]))
        for e in menus:
            d = min(len(e), r)
            for _ in range(24):
                Z = random_matrix(rng, r, d)
                Z /= np.linalg.norm(Z)
                s = Z@adj(Z)
                v = np.linalg.svd(D@Z, compute_uv=False).sum()**2
                cost = e[:d]@(np.linalg.svd(Z, compute_uv=False)**2)
                assert v <= u@s.diagonal().real+t*cost+1.e-10
                opponents += 1
            if d < r:
                continue
            # Unitary perturbations of the two effects ensure noncommuting
            # reference marginals, including genuinely imaginary entries.
            U = isometry(rng, r, r)
            E = U@np.diag(np.linspace(.05, .95, r))@adj(U)
            ss = [D@E@D, D@(np.eye(r)-E)@D]
            assert np.linalg.norm(ss[0]@ss[1]-ss[1]@ss[0]) > 1.e-8
            Ksum = np.zeros((r, r), complex)
            for s in ss:
                vals, V = np.linalg.eigh(s)
                Z = V[:, ::-1]@np.diag(np.sqrt(vals[::-1]))
                left, singular, right = np.linalg.svd(D@Z)
                decode_T = adj(right)@adj(left)
                X = Z@decode_T
                K = np.linalg.solve(D, Z).T
                close(D@K.T@decode_T, X)
                close(np.vdot(D, X), singular.sum())
                close(X@adj(X), s)
                close(adj(Z)@Z, np.diag(vals[::-1]))
                Ksum += adj(K)@K
                assert singular.sum()**2 <= u@s.diagonal().real+t*(e[:r]@vals[::-1])+1.e-10
            close(Ksum, np.eye(r))
            noncommuting += 1
    assert noncommuting and opponents
    return dict(ensembles=noncommuting, arbitrary_complex=opponents)
