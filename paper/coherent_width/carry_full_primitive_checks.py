#!/usr/bin/env python3
"""Exact certificate for infinitely many primitive FULL carry-kernel relations.

Standard library only. No depth-dependent rank sweeps. All subspace operations
use fractions; the largest row reduction has eight columns.
"""
from fractions import Fraction as F
from math import prod
import json

PARENT = "2a01849460ee67230ced63a7361d566328495f43"
V = ((1, 0), (0, 1), (1, 1), (1, -1))
ELL = (V[1], V[0], V[3], V[2])
I = tuple(tuple(int(i == j) for j in range(4)) for i in range(4))
W = tuple(tuple((-1)**((i & j).bit_count() % 2) for j in range(4)) for i in range(4))


def mm(A, B):
    return tuple(tuple(sum(x*y for x, y in zip(row, col)) for col in zip(*B)) for row in A)


def tr(A):
    return tuple(zip(*A))


def local(c, d):
    A = [[0]*4 for _ in range(4)]
    for i in range(4):
        x, y = i & 1, i >> 1
        s = x+y+c
        if s//2 == d:
            A[x+2*(s % 2)][i] = 1
    return mm(A, W)


B = tuple(tuple(local(c, d) for d in range(2)) for c in range(2))


def rref(rows, n):
    rows = [list(map(F, r)) for r in rows if any(r)]
    k, pivots = 0, []
    for j in range(n):
        p = next((i for i in range(k, len(rows)) if rows[i][j]), None)
        if p is None:
            continue
        rows[k], rows[p] = rows[p], rows[k]
        a = rows[k][j]
        rows[k] = [x/a for x in rows[k]]
        for i, row in enumerate(rows):
            if i != k and row[j]:
                a = row[j]
                rows[i] = [x-a*y for x, y in zip(row, rows[k])]
        pivots.append(j)
        k += 1
    return tuple(map(tuple, rows[:k])), pivots


def canonical(rows, n=4):
    return rref(rows, n)[0]


def null(rows, n):
    R, pivots = rref(rows, n)
    ans = []
    for j in range(n):
        if j in pivots:
            continue
        v = [F(0)]*n
        v[j] = F(1)
        for r, k in zip(R, pivots):
            v[k] = -r[j]
        ans.append(tuple(v))
    return tuple(ans)


def add(*matrices):
    return tuple(tuple(sum(xs) for xs in zip(*rows)) for rows in zip(*matrices))


def scale(a, M):
    return tuple(tuple(a*x for x in row) for row in M)


def product_step(S, a):
    # S contains ket directions, written as rows for the subspace basis.
    M = [add(scale(V[a][0], B[c][0]), scale(V[a][1], B[c][1])) for c in range(2)]
    return canonical(row for U in M for row in mm(S, tr(U)))


def lift_step(S, a, forward):
    """All t with ell_a tensor t in the image of the one-step lift."""
    # Form the row span of (B[c,0]s,B[c,1]s), or (sB[c,0],sB[c,1]).
    R = []
    for c in range(2):
        for s in S:
            M0, M1 = (tr(B[c][0]), tr(B[c][1])) if forward else B[c]
            R.append(mm((s,), M0)[0]+mm((s,), M1)[0])
    # Membership in this row span is equivalent to annihilating its nullspace.
    # Substitute the eight-coordinate candidate (ell[0] t, ell[1] t).
    Z = [(ELL[a][0]*r[0]+ELL[a][1]*r[4], ELL[a][0]*r[1]+ELL[a][1]*r[5],
          ELL[a][0]*r[2]+ELL[a][1]*r[6], ELL[a][0]*r[3]+ELL[a][1]*r[7]) for r in null(R, 8)]
    return canonical(null(Z, 4))


def walk(step, S, word):
    out = []
    for a in word:
        S = step(S, int(a))
        out.append(S)
    return S, out


def show(S):
    return [[str(x) for x in r] for r in S]


def paired(mask, word):
    assert len(mask) == len(word)
    return prod(sum(x*y for x, y in zip(ELL[int(a)], V[int(b)])) for a,b in zip(mask,word))


def run():
    # A constant-size pumping certificate for all j>=0.
    f = lambda s,a: lift_step(s,a,True)
    r = lambda s,a: lift_step(s,a,False)
    plane = ((1,0,0,-1),(0,1,0,1))
    ket = ((1,1,0,0),)
    bra = ((0,1,0,1),)
    phys = ((0,1,0,0),(0,0,0,1))
    specs = (
        ("forward_start", f, I, "1100", plane),
        ("forward_loop", f, plane, "1100", plane),
        ("forward_end", f, plane, "0", ket),
        ("backward_start", r, I, "0011", plane),
        ("backward_loop", r, plane, "0011", plane),
        ("backward_end", r, plane, "00111", bra),
        ("null_start", product_step, I, "02021", phys),
        ("null_loop", product_step, phys, "33120331", phys),
        ("null_end", product_step, phys, "33121", ()),
    )
    paths = {}
    for name,step,S,w,target in specs:
        end, trace = walk(step,S,w)
        assert end == target, (name, end, target)
        paths[name] = dict(word=w, dimensions=[len(S)]+list(map(len,trace)), end=show(end))
    factors = (paired("11100","02021"),paired("11001100","33120331"),paired("11000","33121"))
    assert factors == (1,-1,1)
    # Focused finite checks for four degrees. Not needed for the induction.
    examples=[]
    for j in range(4):
        m="11100"+"11001100"*j+"11000"
        w="02021"+"33120331"*j+"33121"
        assert len(m)==len(w)==10+8*j
        a,_=walk(f,I,m[1:]); b,_=walk(r,I,m[:-1][::-1]); c,_=walk(product_step,I,w)
        assert a==ket and b==bra and c==() and paired(m,w)==(-1)**j
        examples.append(dict(j=j,degree=len(m),mask=m,null_word=w,pairing=paired(m,w)))
    return dict(status="PASS_EXACT_FULL_KERNEL_NONFINITE_GENERATION",parent=PARENT,
                theorem=dict(degree_offset=10,degree_step=8,primitive_dimension_lower=1,
                             pairing_prefix=factors[0],pairing_loop=factors[1],pairing_suffix=factors[2]),
                paths=paths,examples=examples,qpu_seconds=0,native_compilations=0)


if __name__ == "__main__":
    print(json.dumps(run(),sort_keys=True,indent=2))
