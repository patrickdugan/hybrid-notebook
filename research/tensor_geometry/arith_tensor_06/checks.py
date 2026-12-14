"""Numerical falsification attempts and independent TGB replay. No numerical bound trusted."""
from pathlib import Path
import tempfile
from compile_at06 import t, cc, candidate, ledger, read
from calendar06 import ALIGN, SM, Q


def tgb():
    import tgb_replay
    counts = []
    with tempfile.TemporaryDirectory() as tmp:
        tgb_replay.unpack(Path(tmp))
        import channel
        pareto, words = channel.load_tgb(Path(tmp))
        assert tgb_replay.canonical(channel.compose(pareto, words)) == (Path(tmp)/"CHANNEL.json").read_bytes()
        assert cc.LINKS == pareto.LINKS
        for mode in t.MODES:
            for fresh in [False, True]:
                program, winner, _ = candidate(mode, fresh, matrices=True)
                labels = {}
                for route in cc.LINKS:
                    obj = ledger(mode, program, route, fresh)
                    v = tuple(obj["resources"])
                    assert pareto.dot(cc.rates(mode), v) == obj["cost"]
                    pareto.insert(labels, v, route)
                assert min(pareto.dot(cc.rates(mode), v) for v in labels) == winner["cost"]
                assert not any(pareto.le(u, v) for u in labels for v in labels if u != v)
                counts.append(len(labels))
    return counts


def diagnostics():
    import numpy as np
    rng = np.random.default_rng(601)
    def rnd(n, m):
        return rng.normal(size=(n, m))+1j*rng.normal(size=(n, m))
    def state():
        x = rnd(3, 3)
        return x/np.linalg.norm(x)
    def sq(x):
        return np.vdot(x, x).real
    def move(B):
        return np.linalg.qr(B)[0]
    trials, pairings, tables = 0, 0, 0
    for _ in range(128):
        A, B, C = state(), state(), state()
        # Product domination, complex and generally noncommuting.
        X = A@C@B.T
        assert np.linalg.svd(X, compute_uv=False).sum()**4 <= sq(X)+1.e-12
        # A private instrument can reselect the Kraus decomposition. Preserve
        # all outer products, and make one of two invertible rows singular.
        lam = np.linalg.eigvals(np.linalg.solve(X, C))[0]
        U = np.array([[-lam, 1], [1, lam.conjugate()]])/np.hypot(abs(lam), 1)
        Z = np.stack([X.ravel(), C.ravel()])
        Y = U@Z
        assert abs(np.linalg.det(Y[0].reshape(3, 3))) < 1.e-11
        assert np.allclose(Z.conj().T@Z, Y.conj().T@Y, rtol=0, atol=1.e-12)
        # Two disjoint changed blocks and every crossing of the first.
        c, d = move(rnd(2, 2)), move(rnd(2, 2))
        coeff = rnd(3, 4)
        tau = np.linalg.eigvalsh(B.conj().T@B)[0]
        for h in range(2):
            for l in range(2):
                X = (coeff[:, :3]*np.kron(c[h], d[l])[:3])@B.T
                small = np.linalg.svd(X, compute_uv=False)[-1]**2
                for k in range(2):
                    cols = 1+k
                    Y = (coeff[:, 2*k:2*k+cols]*d[l, :cols])@B[:, 2*(1-k):2*(1-k)+cols].T
                    assert sq(Y)+1.e-11 >= tau*small
                    pairings += 1
        # Charge for a terminal near equality in an arbitrary complex basis.
        for mode in t.MODES:
            for entry in read(mode).values():
                a, cover = float(Q(entry["alpha"])), entry["cover"]
                point, v = min(cover["vertices"], key=lambda p: abs(float(Q(p[0][0]))-.52)
                               +abs(float(Q(p[0][-1]))-.18))
                z = (np.array(v[:3])[:, None]+np.array(v[3:]+[0]))/cover["scale"]
                V = move(rnd(3, 3))
                D = np.sqrt(a*np.array(t.L, float))[:, None]
                M = V*z/D
                assert np.vdot(V, M).real >= float(ALIGN)*np.linalg.norm(M)
                assert np.linalg.svd(M, compute_uv=False)[-1] >= float(SM)*np.linalg.norm(M)
                X = M+1.e-2*rnd(3, 3)
                defect = np.sum(abs(X)**2*D**2/z)-abs(np.vdot(V*D, X))**2
                assert defect >= -1.e-12
                sv = np.linalg.svd(X, compute_uv=False)
                assert sv[-1]**2 >= .064*sq(X)-8*defect
                assert defect >= .007*sq(X) or sv.sum() > 1.56*np.linalg.norm(X)
                tables += 1
        trials += 1
    return dict(products=trials, rotations=trials, crossings=pairings, near_equality=tables)


if __name__ == "__main__":
    if not __debug__:
        raise SystemExit("enable assertions")
    print("PASS complex", diagnostics())
    print("PASS TGB frontiers", tgb())
