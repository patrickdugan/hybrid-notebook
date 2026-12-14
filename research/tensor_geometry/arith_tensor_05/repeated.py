"""Exact zero-fee extension and numerical diagnostics of the reverse update."""
from fractions import Fraction as Q
from itertools import combinations_with_replacement, permutations
import json
from traffic import qt, PARENT, L


def extension(gap=Q(71, 10)):
    """After the first AT-04 send unlock binary links in either direction."""
    assert gap >= 1
    data = json.loads((PARENT/"COVER.json").read_bytes())
    parent = qt.verify(data)
    a, y = parent["alpha"], list(map(Q, data["root"]))
    # F now needs a third terminal column, even before another paid send.
    F = max(sum(a*L[i]/(y[i]+qt.F_FEE+u) for i, u in zip(pi, (0, 1, gap)))
            for pi in permutations(range(3)))
    assert F <= 1
    # FF is extended by copying its third price. FR and later are linear.
    proof = data["reverse"]
    D = proof["scale"]
    table = {tuple(map(Q, p)): v for p, v in proof["vertices"]}
    requirements = []
    for code in proof["leaves"]:
        tri = qt.TRI
        for digit in code:
            tri = qt.split(tri)[int(digit)]
        for x, z in combinations_with_replacement([table[p] for p in tri], 2):
            for i in range(3):
                # Mixed degree-two Bernstein coefficient of the oscillation test.
                num = a*L[i]*D*(x[3]+z[3])
                den = x[i]*(z[i]+z[3])+z[i]*(x[i]+x[3])
                assert den > 0 and num <= gap*den
                requirements.append(num/den)
    return dict(extra_gap=gap, extra_fee=0, forward_peak=F, maximum_required=max(requirements),
                quadratic_checks=len(requirements), lower=parent["lower"], upper=parent["upper"],
                price_gap=parent["price_gap"])


def gram_cap(prices, positions, gram):
    """One row of the reverse test. positions[level,j] orders K_level b_j."""
    import numpy as np
    prices = np.asarray(prices, float)
    positions = np.asarray(positions)
    assert positions.ndim == 2 and positions.dtype.kind in "iu"
    d, n = positions.shape
    assert len(gram) == d and all(g.shape == (n, n) for g in gram)
    assert sorted(positions.ravel()) == list(range(n*d))
    assert prices.shape == (n*d,) and np.all(prices >= 0) and np.all(np.diff(prices) >= 0)
    return sum(np.minimum.outer(prices[p], prices[p])*g for p, g in zip(positions, gram))


def matrix_checks():
    """Evaluate the full Gram test, including noncommuting message effects."""
    import numpy as np
    rng = np.random.default_rng(5051)
    def adj(A):
        return A.conj().T
    def isometry(m, n):
        return np.linalg.qr(rng.normal(size=(m, n))+1j*rng.normal(size=(m, n)))[0]
    def psd(M):
        np.testing.assert_allclose(M, adj(M), rtol=0, atol=1.e-10)
        assert np.linalg.eigvalsh(M)[0] > -1.e-10
    total = nc = tail = 0
    for n in range(2, 7):
        for _ in range(12):
            d = 3
            m = n*d
            K = isometry(d*m, n).reshape(d, m, n)
            gram = [adj(k)@k for k in K]
            np.testing.assert_allclose(sum(gram), np.eye(n), rtol=0, atol=1.e-10)
            nc += int(np.linalg.norm(gram[0]@gram[1]-gram[1]@gram[0]) > 1.e-8)
            # Interleave the three increasing chains, preserving within-chain order.
            order = sorted(((j, l) for j in range(n) for l in range(d)),
                           key=lambda item: item[0]+item[1]*1.35)
            positions = np.empty((d, n), dtype=int)
            for slot, (j, l) in enumerate(order):
                positions[l, j] = slot
            V = np.linalg.qr(np.column_stack([K[l][:, j] for j, l in order]))[0]
            for _ in range(3):
                w = np.sort(rng.uniform(.1, 2, m))
                out = (V*w)@adj(V)
                exact = sum(adj(k)@out@k for k in K)
                cap = gram_cap(w, positions, gram)
                psd(cap-exact)
                total += 1
            # Special case with only one protected ground level. High-energy
            # columns need no place near the beginning of the new ordered basis.
            W = np.linalg.qr(K[0], mode="complete")[0]
            for j in range(1, n+1):
                old = np.diag([0]*j+[1]*(n-j))
                new = W[:, j:]@adj(W[:, j:])
                charged = sum(adj(k)@new@k for k in K)
                psd(old+gram[1]+gram[2]-charged)
                tail += 1
    return dict(reverse_rows=total, noncommuting=nc, tail_projections=tail)


if __name__ == "__main__":
    if not __debug__:
        raise SystemExit("enable assertions")
    print(extension())
