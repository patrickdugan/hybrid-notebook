#!/usr/bin/env python3
"""Targeted fixed-H rank certificates at L=9,10 and a forbidden-word bound.
Requires NumPy; all rank decisions are over F_1009. BLAS is used solely
for exact, range-checked integer products in IEEE binary64.
"""
import hashlib
import json
from fractions import Fraction
import numpy as np

P = 1009
NEW = ("0202133121", "1212133121", "0203302121", "0203302020")
OLD = tuple("2".join(w) for w in ("001000", "111000", "111011"))
VECTORS = ((1, 0), (0, 1), (1, 1), (1, -1))
H = np.array([[(-1)**((i & j).bit_count() % 2) for j in range(4)]
              for i in range(4)], dtype=np.int64)
A = np.zeros((2, 2, 4, 4), dtype=np.int64)
for c in range(2):
    for i in range(4):
        x, y = i & 1, i >> 1
        s = x + y + c
        A[c, s >> 1, x + 2*(s & 1), i] = 1


def rref(rows):
    rows = [[Fraction(int(x)) for x in r] for r in rows]
    k = 0
    for j in range(4):
        i = next((i for i in range(k, len(rows)) if rows[i][j]), None)
        if i is None:
            continue
        rows[k], rows[i] = rows[i], rows[k]
        p = rows[k][j]
        rows[k] = [x/p for x in rows[k]]
        for i in range(len(rows)):
            if i != k:
                p = rows[i][j]
                rows[i] = [a-p*b for a, b in zip(rows[i], rows[k])]
        k += 1
    assert all(x.denominator == 1 for r in rows[:k] for x in r)
    return np.array([[int(x) for x in r] for r in rows[:k]], dtype=np.int64).reshape(-1, 4)


def witnesses():
    out = []
    for w in NEW:
        Bs = [sum(v*A[c, d] for d, v in enumerate(VECTORS[int(ch)]))
              for ch in w for c in range(2)]
        S = np.eye(4, dtype=np.int64)
        trace = []
        for j in range(len(w)):
            C = H @ S.T if j else S.T
            S = rref(np.concatenate([(Bs[2*j+c] @ C).T for c in range(2)]))
            trace.append(S.tolist())
        assert len(S) == 0
        # Independent exact multiplication of every incoming history.
        for c in range(1 << len(w)):
            B = np.eye(4, dtype=np.int64)
            for j in range(len(w)):
                B = Bs[2*j+((c >> j) & 1)] @ (H @ B if j else B)
            assert not np.any(B)
        out.append(dict(word=w, bases=trace, ranks=[len(b) for b in trace], incoming_words=1 << len(w)))
    assert len({leading(w) for w in NEW}) == 4
    return out


def leading(w):
    return "".join("0" if ch in "23" else ch for ch in w)


def tensor(L):
    assert 4**L < 2**53 and L <= 10
    V = np.eye(4, dtype=np.int64)[None, None, :, :]
    for j in range(L):
        if j:
            V = H @ V
        V = np.concatenate([np.concatenate([A[c, d] @ V for d in range(2)], axis=1)
                            for c in range(2)], axis=0)
    # Check the temporal bit ordering against independent direct products.
    D = 1 << L
    cases = 0
    for c in (0, 1, D//2, D-1, D//3):
        for d in (0, 1, D//2, D-1, D//3):
            B = np.eye(4, dtype=np.int64)
            for j in range(L):
                B = A[(c >> j)&1, (d >> j)&1] @ (H @ B if j else B)
            assert np.array_equal(B, V[c, d])
            cases += 1
    return V.transpose(2, 3, 0, 1).reshape(16, D, D), cases


def rank_mod(a):
    a = np.array(a, dtype=np.int64) % P
    n, m = a.shape
    k = 0
    pivots = []
    for j in range(m):
        z = np.flatnonzero(a[k:, j])
        if len(z) == 0:
            continue
        i = k+int(z[0])
        a[[k, i]] = a[[i, k]]
        v = int(a[k, j])
        pivots.append((j, i, v))
        a[k, j:] = (a[k, j:]*pow(v, -1, P)) % P
        a[k+1:, j:] = (a[k+1:, j:]-a[k+1:, j, None]*a[k, j:]) % P
        k += 1
        if k == n:
            break
    return dict(rank=k, pivots_sha256=hashlib.sha256(json.dumps(pivots, separators=(",", ":")).encode()).hexdigest())


def matrix_digest(a):
    return hashlib.sha256(np.array(a, dtype="<i8", order="C").tobytes()).hexdigest()


def rank_certificates():
    assert all(P % d for d in range(2, 32))
    rows = []
    for L in (9, 10):
        D = 1 << L
        T0, checks = tensor(L)
        M = int(np.max(np.abs(T0)))
        # Bound every absolute product sum in the two BLAS products and
        # all sixteen additions, for inputs reduced to [0,P-1].
        bound = 16*D*D*M*M*(P-1)
        assert bound < 2**53
        T = T0.astype(np.float64)
        data = dict(L=L, D=D, local_max_abs=M, exact_accumulator_bound=bound,
                    local_index_checks=checks, tensor_sha256=matrix_digest(T0))
        for name, h in (("prefix", 5), ("suffix", 3)):
            X = np.zeros((D, D), dtype=np.int64) if name == "prefix" else np.ones((D, D), dtype=np.int64)
            X[0, 0] = 1
            for _ in range(h):
                Y = np.zeros((D, D), dtype=np.float64)
                Xf = X.astype(np.float64)
                for M0 in T:
                    Y += M0.T @ Xf @ M0 if name == "prefix" else M0 @ Xf @ M0.T
                assert np.max(np.abs(Y)) <= bound
                I = Y.astype(np.int64)
                assert np.array_equal(Y, I)
                X = I % P
                assert np.array_equal(X, X.T)
            certificate = rank_mod(X)
            assert certificate["rank"] == (1020 if L == 10 and name == "prefix" else D)
            data[name] = dict(sites=h, matrix_sha256=matrix_digest(X), **certificate)
        rows.append(data)
    return rows


def automaton():
    patterns = sorted(set(map(leading, NEW+OLD)))
    assert len(patterns) == 7
    states = sorted({w[:j] for w in patterns for j in range(len(w))}, key=lambda s: (len(s), s))
    T = []
    for s in states:
        nxt = []
        for bit in "01":
            w = s+bit
            if any(w.endswith(p) for p in patterns):
                continue
            nxt.append(states.index(max((t for t in states if w.endswith(t)), key=len)))
        T.append(nxt)
    assert len(states) == 34
    def act(w):
        return [sum(w[j] for j in row) for row in T]
    weights = [1]*len(states)
    counts = {"0": 1}
    for k in range(1, 33):
        weights = act(weights)
        if k in (9, 10, 11, 12, 20, 22, 32):
            counts[str(k)] = weights[0]
    assert counts["9"] == 512 and counts["10"] == 1020 and counts["11"] == 2030
    margin = min(199067*w-100000*v for w, v in zip(weights, act(weights)))
    assert margin > 0 and max(weights) < 3*min(weights)
    return dict(patterns=patterns, states=states, transitions=T, weights=weights,
                weights_length=32, min_margin=margin, growth_numerator=199067,
                growth_denominator=100000, allowed_upper_by_depth=counts)


def run():
    return dict(status="PASS_EXACT_MINIMAL_COMMON_KERNEL_CERTIFICATES",
                parent="58efa5c26d4c15a664c42ccbdef6e65161897a25", prime=P,
                witnesses=witnesses(), rank_certificates=rank_certificates(),
                automaton=automaton(), qpu_seconds=0, native_compilations=0)


if __name__ == "__main__":
    print(json.dumps(run(), indent=2, sort_keys=True))
