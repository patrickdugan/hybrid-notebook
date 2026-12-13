"""Exact finite Fourier witnesses on 17 cosets. No circuit synthesis."""
from fractions import Fraction as F

Q = 17
# Unnormalized integer autocorrelation on the quotient, lags 0..8.
CORR = (17, 5, 1, -3, -3, -3, 1, -3, -3)
WEIGHTS = (5, 5, 3, -5, -5, -5, 5, -5, -3)  # divide by five
PENALTY = 60
INTERCEPT = F(157, 50)
SLOPE = F(19, 10)

# An exact solution to the small convex feasibility problem. Each signed
# pattern specifies four quotient coordinates. Numerators sum to 884.
MIX = (
    (76, (0, 1, 3, 4), (1, 1, -1, -1)),
    (129, (0, 1, 4, 5), (1, 1, -1, -1)),
    (112, (0, 1, 5, 13), (1, 1, -1, -1)),
    (13, (0, 1, 6, 7), (1, 1, 1, 1)),
    (84, (0, 1, 7, 8), (1, 1, -1, -1)),
    (66, (0, 1, 7, 11), (1, -1, -1, 1)),
    (195, (0, 1, 8, 9), (1, 1, -1, -1)),
    (142, (0, 2, 5, 7), (1, 1, -1, -1)),
    (67, (0, 3, 6, 9), (1, -1, 1, -1)),
)


def check(value, reason):
    if not value:
        raise ValueError(reason)


def reflect(row):
    return tuple(row) + tuple(row[:0:-1])


def correlation(x):
    return tuple(sum(u*x[(i+d) % len(x)] for i, u in enumerate(x))
                 for d in range(len(x)))


def mixture(rows=MIX):
    total = [0]*Q
    for w, ids, signs in rows:
        check(w > 0 and len(set(ids)) == len(ids) == 4, "Invalid support or weight")
        x = [0]*Q
        for i, s in zip(ids, signs, strict=True):
            check(0 <= i < Q and abs(s) == 1, "Invalid signed atom")
            x[i] = s
        total = [a+w*b for a, b in zip(total, correlation(x))]
    check(sum(w for w, _, _ in rows) == 884, "Bad normalization")
    check(tuple(F(a, 884*4) for a in total) == tuple(F(v, Q) for v in reflect(CORR)),
          "Wrong mixture spectrum")
    return total


def cap(k, t):
    """Maximum of sum n/(n+t(q-n)) with at most k occupied positions."""
    check(0 <= k <= Q**2 and t >= 1, "Invalid support or tilt")
    full, rest = divmod(k, Q)
    return full + F(rest, rest+t*(Q-rest))


def fixed_threshold(k=67, t=32):
    target = F(sum(map(abs, reflect(CORR))), Q)
    m = cap(k, t)
    check(m*(t-1) >= Q, "Wrong sign on leakage coefficient")
    return (target-m)/(Q+m*(t-1))


def pivots(weights=WEIGHTS):
    """Positive pivots prove 25 I - circulant(weights) positive definite."""
    w = reflect(weights)
    a = [[F(25*(i == j)-w[(i-j) % Q]) for j in range(Q)] for i in range(Q)]
    result = []
    for i in range(Q):
        pivot = a[i][i]
        check(pivot > 0, "Spectral upper bound failed")
        result.append(pivot)
        for j in range(i+1, Q):
            for k in range(i+1, Q):
                a[j][k] -= a[j][i]*a[i][k]/pivot
    return result


def branch_caps():
    """Maximum certified score per effective binary width b."""
    bounds = []
    for b in range(10):
        k = min(Q**2, 1 << b)
        leak = max(F(0), 1-F(k, Q))
        choices = [5-(5+PENALTY)*leak]
        for t in (20, 32):
            m = cap(k, t)
            coeff = m*(t-1)-PENALTY
            if coeff <= 0:
                choices.append(m+coeff*leak)
        limit = min(choices)
        check(limit <= INTERCEPT+SLOPE*(b-6), "Bad affine majorant")
        bounds.append(limit)
    return bounds


def results(delta):
    """delta bounds TV on the ideal Fourier basis law before decoding."""
    check(0 <= delta < fixed_threshold(), "Outside the certified radius")
    target = F(sum(w*c for w, c in zip(reflect(WEIGHTS), reflect(CORR))), 5*Q)
    check(target == F(17, 5), "Bad adaptive score")
    return dict(predecoder_TV_bound=delta, fixed_bits=7, required_support=68,
                adaptive_mean_bits_lower=6+(target-(PENALTY+5)*delta-INTERCEPT)/SLOPE)
