"""Small Gaussian-rational matrices. Zero pivots are checked rather than regularized."""
from fractions import Fraction as Q
from functools import lru_cache

if not __debug__:
    raise SystemExit("enable assertions")


def rat(x):
    assert type(x) in (int, str, Q)
    return Q(x)


def number(x):
    if type(x) in (tuple, list):
        assert len(x) == 2
        return (rat(x[0]), rat(x[1]))
    return (rat(x), Q(0))


Z = number(0)
ONE = number(1)


def plus(z, w):
    return z[0]+w[0], z[1]+w[1]


def conj(z):
    return z[0], -z[1]


def times(z, w):
    return z[0]*w[0]-z[1]*w[1], z[1]*w[0]+z[0]*w[1]


def smul(k, z):
    return k*z[0], k*z[1]


def mat(rows):
    assert rows and rows[0] and all(len(r) == len(rows[0]) for r in rows)
    return tuple(tuple(number(x) for x in row) for row in rows)


def shape(A):
    return len(A), len(A[0])


def eye(n, a=1):
    assert type(n) == int and n > 0
    return mat([[a if i == j else 0 for j in range(n)] for i in range(n)])


def adj(A):
    return tuple(tuple(map(conj, row)) for row in zip(*A, strict=True))


def scale(c, A):
    return tuple(tuple(smul(rat(c), z) for z in row) for row in A)


def add(A, B):
    assert shape(A) == shape(B)
    return tuple(tuple(map(plus, a, b)) for a, b in zip(A, B))


def sub(A, B):
    return add(A, scale(-1, B))


def total(matrices):
    it = iter(matrices)
    out = next(it)
    for M in it:
        out = add(out, M)
    return out


def inner(row, col):
    out = Z
    for x, y in zip(row, col, strict=True):
        if x != Z and y != Z:
            out = plus(out, times(x, y))
    return out


def mul(A, B):
    assert len(A[0]) == len(B)
    cols = list(zip(*B, strict=True))
    return tuple(tuple(inner(row, col) for col in cols) for row in A)


def kron(A, B):
    return tuple(tuple(times(x, y) for x in a for y in b) for a in A for b in B)


def tr(A):
    assert len(A) == len(A[0])
    assert sum(r[i][1] for i, r in enumerate(A)) == 0
    return sum(r[i][0] for i, r in enumerate(A))


def ev(A, rho):
    return tr(mul(A, rho))


@lru_cache(512)
def psd(A):
    if A != adj(A):
        return False
    B = [list(r) for r in A]
    n = len(B)
    for i in range(n):
        p = B[i][i][0]
        if p < 0 or (p == 0 and any(v != Z for v in B[i][i+1:])):
            return False
        if p == 0:
            continue
        for j in range(i+1, n):
            for k in range(i+1, n):
                u = times(B[j][i], B[i][k])
                B[j][k] = plus(B[j][k], smul(-1/p, u))
    return True


def margin(A, B):
    return psd(sub(A, B))


def reference(rho, d):
    """Trace the trailing local factors. Index order R,A,B."""
    n = len(rho)//d
    assert len(rho) == d*n
    out = []
    for i in range(d):
        row = []
        for j in range(d):
            z = Z
            for k in range(n):
                z = plus(z, rho[i*n+k][j*n+k])
            row.append(z)
        out.append(row)
    return tuple(tuple(row) for row in out)
