#!/usr/bin/env python3
"""Exact finite-field rank controls for a generic dyadic observable interface.
No timing inference; all masks and coefficient directions are synthetic.
"""
import json
import random

P = 65537
DIRECTIONS = ((1, 0), (0, 1), (1, 1), (1, -1))


def row(mask, n):
    result = [0] * (len(DIRECTIONS) * n)
    for x, y in mask:
        for d, (a, b) in enumerate(DIRECTIONS):
            result[d*n + (a*x+b*y) % n] += 1
    return [v % P for v in result]


def basis_and_verify(rows, rng):
    # Normalized echelon rows; each new row reduces against earlier pivots.
    basis = {}
    for source in rows:
        v = source[:]
        for j in sorted(basis):
            a = v[j]
            if a:
                v = [(x-a*y) % P for x,y in zip(v, basis[j])]
        j = next((j for j,x in enumerate(v) if x), None)
        if j is not None:
            inverse = pow(v[j], -1, P)
            basis[j] = [(x*inverse) % P for x in v]
    pivots = sorted(basis)
    b = [basis[j] for j in pivots]
    # Independently check the basis factorization on every row, then check
    # exact evaluations on eight independent arbitrary coefficient vectors.
    coeffs = [[rng.randrange(P) for _ in rows[0]] for _ in range(8)]
    def dot(a, c):
        return sum(x*y for x,y in zip(a,c)) % P
    encoded = [[dot(v,c) for v in b] for c in coeffs]
    checks = 0
    for source in rows:
        residual = source[:]
        weights = []
        for j,v in zip(pivots,b):
            a = residual[j]
            weights.append(a)
            if a:
                residual = [(x-a*y) % P for x,y in zip(residual,v)]
        assert not any(residual)
        checks += 1
        for c,e in zip(coeffs,encoded):
            assert dot(source,c) == dot(weights,e)
            checks += 1
    return len(b), checks


def run():
    rng = random.Random(20261207)
    results = []
    for n in (4,8,16,32):
        grid = [(x,y) for x in range(n) for y in range(n)]
        q = len(grid)
        families = {
            'all_singletons': [[xy] for xy in grid],
            'same_singleton': [[grid[0]]] * q,
            'horizontal_lines': [[(x,y) for x in range(n)] for y in range(n)] * n,
            'checkerboard_phases': [[(x,y) for x,y in grid if (x+y)%2 == phase] for phase in (0,1)] * (q//2),
            'translated_2x2': [[((x+i)%n,(y+j)%n) for i in range(2) for j in range(2)] for x,y in grid],
            'random_quarter': [[xy for xy in grid if rng.randrange(4)==0] for _ in grid],
        }
        full_rank = len({((t*a)%n,(t*b)%n) for a,b in DIRECTIONS for t in range(n)})
        assert (P-1)%n == 0
        for name,masks in families.items():
            rows = [row(m,n) for m in masks]
            rank, checks = basis_and_verify(rows,rng)
            assert rank <= full_rank
            if name == 'all_singletons': assert rank == full_rank
            if name == 'same_singleton': assert rank == 1
            if name == 'horizontal_lines': assert rank == n
            if name == 'checkerboard_phases': assert rank == 2
            results.append(dict(n=n,family=name,queries=q,columns=len(DIRECTIONS)*n,rank=rank,full_rank=full_rank,checks=checks))
    return dict(field=P,directions=DIRECTIONS,results=results,total_checks=sum(r['checks'] for r in results))


if __name__ == '__main__':
    print(json.dumps(run(),indent=2))
