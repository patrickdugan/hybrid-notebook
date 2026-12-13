#!/usr/bin/env python3
"""Exact Pauli-support closure; independent of the generator-wise classifier."""
import functools
import itertools
import json


class Model:
    def __init__(self, m):
        self.m = m
        self.n = 2 * m
        self.N = 1 << self.n
        self.mask = self.N - 1
        R = 1 << m
        self.perms = {
            s: tuple(w % R + R * ((w // R + s * (w % R)) % R)
                     for w in range(self.N)) for s in (-1, 1)
        }

    def symp(self, p, q):
        a, b = p & self.mask, p >> self.n
        c, d = q & self.mask, q >> self.n
        return ((a & d).bit_count() + (b & c).bit_count()) & 1

    def H(self, p):
        return (p >> self.n) | ((p & self.mask) << self.n)

    @functools.lru_cache(None)
    def support(self, p, sign):
        # Exact integer coefficients in the real X^a Z^b basis, times N.
        a, b = p & self.mask, p >> self.n
        pi = self.perms[sign]
        rows = {}
        for w in range(self.N):
            q = pi[w]
            d = pi[w ^ a] ^ q
            if d not in rows:
                rows[d] = [0] * self.N
            rows[d][q] = -1 if (w & b).bit_count() & 1 else 1
        out = []
        for d, row in rows.items():
            h = 1
            while h < self.N:
                for j in range(0, self.N, 2 * h):
                    for k in range(j, j + h):
                        x, y = row[k], row[k + h]
                        row[k], row[k + h] = x + y, x - y
                h *= 2
            out.extend(d | (b << self.n) for b, v in enumerate(row) if v)
        return tuple(out)

    @staticmethod
    def add_basis(basis, p):
        while p:
            k = p.bit_length() - 1
            if k in basis:
                p ^= basis[k]
            else:
                basis[k] = p
                return True
        return False

    def closure(self, signs, seed):
        # Nodes 2*i and 2*i+1 are the input and output of adder i.
        # All gates are imposed in both directions. Seed at first output.
        B = [{} for _ in range(2 * len(signs))]
        Q = [(1, seed)]
        while Q:
            i, p = Q.pop()
            if any(self.symp(p, q) for q in B[i].values()):
                return None
            if not self.add_basis(B[i], p):
                continue
            # Products of commuting generators transport by multiplicativity.
            if i % 2 == 0:
                if i:
                    Q.append((i - 1, self.H(p)))
                Q.extend((i + 1, q) for q in self.support(p, signs[i // 2]))
            else:
                if i + 1 < len(B):
                    Q.append((i + 1, self.H(p)))
                Q.extend((i - 1, q) for q in self.support(p, -signs[i // 2]))
        return tuple(tuple(b.values()) for b in B)

    @staticmethod
    def span(B):
        S = {0}
        for b in B:
            S |= {s ^ b for s in S}
        return frozenset(S)

    def commute(self, C, D):
        return all(not self.symp(p, q)
                   for c, d in zip(C, D) for p in c for q in d)

    def maximal(self, signs):
        V = {}
        viable = 0
        for p in range(1, self.N ** 2):
            C = self.closure(signs, p)
            if C is not None:
                viable += 1
                V[self.span(C[1])] = C
        seen = {frozenset({0})}
        queue = [(frozenset({0}), tuple(() for _ in range(2 * len(signs))))]
        maxdim = 0
        while queue:
            S, C = queue.pop()
            maxdim = max(maxdim, len(S).bit_length() - 1)
            for T, D in V.items():
                if T <= S or not self.commute(C, D):
                    continue
                E = frozenset(s ^ t for s in S for t in T)
                if E in seen:
                    continue
                seen.add(E)
                queue.append((E, tuple(c + d for c, d in zip(C, D))))
        return (viable, len(seen), maxdim,
                sum(len(S) == 1 << maxdim for S in seen))


def main():
    rows = []
    for m in (1, 2, 3):
        M = Model(m)
        for L in (2, 3, 4):
            expected = ((15, 31, 2, 15) if m == 1 else
                        {2: (3, 4, 1, 3), 3: (1, 2, 1, 1),
                         4: (0, 1, 0, 1)}[L])
            for signs in itertools.product((-1, 1), repeat=L):
                got = M.maximal(signs)
                assert got == expected, (m, signs, got, expected)
            rows.append(dict(m=m, adders=L, sign_patterns=1 << L,
                             seeds_per_pattern=M.N ** 2 - 1,
                             viable_nonzero_seeds=expected[0],
                             valid_centers=expected[1],
                             max_charge_bits=expected[2],
                             maximal_rank_centers=expected[3]))
        M.support.cache_clear()
    print(json.dumps(dict(status="EXACT_SUPPORT_CLOSURE_PASS", rows=rows),
                     indent=2, sort_keys=True))


if __name__ == "__main__":
    main()
