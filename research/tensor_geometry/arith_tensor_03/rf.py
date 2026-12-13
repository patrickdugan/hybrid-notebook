"""Reverse followed by optional forward. Rational uniform witness on
all prehistories, and a matching joint measurement to certified tolerance.
"""
from fractions import Fraction as Q
from math import comb
from prices import sqrt_lo
from directions import close, adj, check_channel
import numpy as np

b = Q(3, 20)
a = 1-b
g = Q(1, 50)
fee = Q(11, 50)
r = Q(4, 5)
x = Q("0.06017055069377339")
s = Q("0.3478837704134306")
slope = Q("0.7216483178570419")
upper = Q("0.148992011996145")


def witness(w):
    A = x+s*(w-b)
    B = 1/(4*(A+fee))-fee-g
    gamma = 1/(4*A*B)
    return A, B, gamma


def residual(w):
    A, B, gamma = witness(w)
    h = upper+slope*(w-b)
    V = (1-w)*A+w*B
    # B=N/L. Clear positive denominators for both endpoint inequalities.
    L = 4*(A+fee)
    N = 1-(fee+g)*L
    assert A > 0 and B >= A and gamma >= 1 and N == L*B
    assert (A+fee)*(B+fee+g) == Q(1, 4)
    return [(h-V)*L, (2*h+r-(1+gamma)*V)*4*A*N*L]


def bernstein(f, lo, hi, n):
    """Recover the n+1 coefficients by exact interpolation at z=i/(1+i).
    Substitute z=u/(1+u) and clear (1+u)^n. All inputs are polynomials
    of degree <= n before substitution, justified independently on paper.
    """
    # Use u=0,...,n and solve a small Vandermonde system by elimination.
    rows = []
    for i in range(n+1):
        z = Q(i, 1+i)
        value = f(lo+(hi-lo)*z)*(1+i)**n
        rows.append([Q(comb(n, j)*i**j) for j in range(n+1)]+[value])
    for i in range(n+1):
        rows[i] = [q/rows[i][i] for q in rows[i]]
        for k in range(n+1):
            if k != i:
                rows[k] = [u-rows[k][i]*v for u, v in zip(rows[k], rows[i])]
    out = [row[-1] for row in rows]
    for z in (Q(1), Q(3, 5), Q(7, 11)):
        assert f(lo+(hi-lo)*z) == sum(q*comb(n, j)*z**j*(1-z)**(n-j)
                                       for j, q in enumerate(out))
    return out


def dual():
    # A increases and B decreases. A and B are positive. Bounding their
    # product by the separate maxima verifies gamma >= 1 on the whole domain.
    A0, B0, _ = witness(Q(0))
    A1, B1, _ = witness(Q(1, 2))
    assert 0 < A0 < A1 < B1 < B0 and 4*A1*B0 <= 1 and slope > 0
    parts = []
    for i, degree in enumerate([3, 5]):
        for l, u in [(Q(0), b), (b, Q(1, 2))]:
            coef = bernstein(lambda w: residual(w)[i], l, u, degree)
            assert min(coef) > 0
            parts.append(dict(endpoint=i, interval=[l, u], bernstein=coef))
    return parts


def primal():
    A, B, _ = witness(b)
    k = 4*(A+fee)**2
    c = (k*a-b)/(k*a-b+k*b/(4*A*A)-a/(4*B*B))
    z = [[a*(1-c), a*c], [b*(1-c), b*c]]
    x0 = b*c/(4*A*A)
    x1 = a*c/(4*B*B)
    pairs = [[x0, b*c], [a*c, x1], [z[0][0]-x0, z[1][0]-x1]]
    assert 0 < c < Q(1, 2) and all(min(m) > 0 for m in pairs)
    assert pairs[-1][1] == k*pairs[-1][0]
    assert x0+pairs[2][0] == z[0][0] and x1+pairs[2][1] == z[1][0]
    assert [sum(t) for t in zip(*pairs)] == [a, b]
    gain = sum(sqrt_lo(u*v, 21) for u, v in pairs)
    mu = r*c+fee*sum(pairs[2])+g*pairs[2][1]
    cert_f = a*a+b*b+2*sqrt_lo(a*b, 21)*gain
    # Choose a rational all-run threshold and invert the uniform support.
    lower = (cert_f-a*a-b*b)/(2*(sqrt_lo(a*b, 21)+Q(1, 10**21)))-upper
    assert 0 < mu-lower < Q(2, 10**15)
    return dict(seed=c, masses=pairs, gain_floor=gain, score_floor=gain-mu,
                cost=mu, threshold=cert_f, price_floor=lower, price_gap=mu-lower)


def matrix_check(d):
    m = np.array(d["masses"], float)
    c = float(d["seed"])
    table = np.outer([float(a), float(b)], [1-c, c])
    # Every split of the purified RB state is implemented by Alice.
    # Lift the two cross-label rows by opposite phases, then append the
    # transmitted qubit on the no-phase branch.
    tau = np.diag(table.ravel())
    split = np.zeros_like(tau, complex)
    output = []
    for j in (0, 1):
        for phase in (1., -1.):
            v = np.diag(np.sqrt(m[j]/2)*[1, phase])[:, [j, 1-j]]
            split += np.outer(v.ravel(), v.ravel().conj())
            output.append(v[:, [j, 1-j]]@np.diag([1., phase]))
    X = np.zeros((2, 2, 2))
    X[0, 0, 0], X[1, 0, 1] = np.sqrt(m[2])
    split += X.reshape(4, 2)@X.reshape(4, 2).T
    close(split, tau)
    output.append(X[:, 0, :])
    init = np.diag([float(a), float(b)])
    ops = [v.T@np.diag(1/np.sqrt(init.diagonal())) for v in output]
    _, f = check_channel(init.diagonal(), ops, [True]*5)
    close(f, float(d["threshold"]))


def receipt():
    d = primal()
    matrix_check(d)
    return dict(primal=d, gap_reverse=r, gap_forward=g, fee=fee,
                base=x, drift=s, slope=slope, score_upper=upper, dual=dual())
