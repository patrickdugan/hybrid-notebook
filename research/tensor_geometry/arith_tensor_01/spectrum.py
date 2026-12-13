"""Independent counts for a positive-cost toy model. No gravity eigenvalues."""
from collections import Counter
from fractions import Fraction as F
from itertools import accumulate
from math import ceil, comb, floor, isqrt, log, log2, pi

from preflight import boson_counts, mode_counts


def rational_modes(b, jmin=0, kmin=1, polarizations=1):
    if jmin < 0 or kmin < 1 or polarizations < 1:
        raise ValueError("invalid mode boundary")
    g = Counter()
    for k in range(kmin, b + 1):
        for j in range(jmin, b + 1):
            x = F(k*k + j*(j+1), k)
            if x > b:
                break
            g[x] += polarizations * (2*j+1)
    return g


def histogram(b, rounding=ceil, **kwargs):
    g = [0] * (b + 1)
    # Include the open strip (b,b+1) when rounding down.
    for x, many in rational_modes(b + 1, **kwargs).items():
        c = rounding(x)
        if c <= b:
            g[c] += many
    return g


def rational_dp(b):
    """Sparse exact-cost convolution, no common denominator grid."""
    d = {F(0): 1}
    for c, g in sorted(rational_modes(b).items()):
        out = Counter()
        for e, count in d.items():
            for k in range((b-e)//c + 1):
                out[e+k*c] += count * comb(g+k-1, k)
        d = out
    return [sum(x for e, x in d.items() if e <= n) for n in range(b+1)]


def polynomial_dp(g):
    """Stars and bars per energy shell. Independent of the log derivative."""
    if not g or g[0] or any(n < 0 for n in g):
        raise ValueError("positive costs and finite nonnegative degeneracies required")
    out = [1] + [0]*(len(g)-1)
    for c, many in enumerate(g):
        if not many:
            continue
        prev = out.copy()
        for k in range(1, (len(g)-1)//c + 1):
            factor = comb(many+k-1, k)
            for i in range(len(g)-k*c):
                out[i+k*c] += prev[i]*factor
    return out


def cumulative_modes(n):
    # Largest j solving j(j+1) <= k(n-k), then sum odd multiplicities.
    return sum(((isqrt(1+4*k*(n-k))+1)//2)**2 for k in range(1, n+1))


def scaling(g, budgets):
    cumulative = list(accumulate(boson_counts(g)))
    rows = []
    for b in budgets:
        x = log(cumulative[b])
        rows.append(dict(budget=b, modes=sum(g[:b+1]), states=str(cumulative[b]),
                         bits=round(log2(cumulative[b]), 8),
                         log_slope=round(log2(x/log(cumulative[b//2])), 8)))
    return rows


def divergent_control(t):
    # Evaluate two finite regularizations at budgets one and zero.
    bounded = sum(polynomial_dp([0, t]))
    free = sum(1 for k in range(t+1) if 0*k <= 0)
    assert bounded == free == t+1
    return dict(cutoff=t, unit_cost_modes_E1=bounded, one_free_mode_occupation_cap_E0=free)


def receipt(limit=4096):
    if limit < 512 or limit & (limit-1):
        raise ValueError("expected a dyadic limit >=512")
    budgets = [2**i for i in range(4, limit.bit_length())]
    g = mode_counts(limit)
    rows = scaling(g, budgets)
    constant = 4 * ((pi**4/90)/27)**0.25
    for row in rows:
        b = row["budget"]
        assert row["modes"] == cumulative_modes(b)
        row.update(G_over_E3=round(row["modes"]/b**3, 9),
                   log_over_E075=round(log(int(row["states"]))/b**0.75, 9))
    controls = {str(p): scaling([0]+[c**p-(c-1)**p for c in range(1, 1025)],
                                [64, 128, 256, 512, 1024]) for p in (1, 2, 4)}
    variants = {"ceil": histogram(128), "floor": histogram(128, floor),
                "two_pol": histogram(128, polarizations=2),
                "no_first_radial": histogram(128, kmin=2),
                "j_ge_2": histogram(128, jmin=2),
                "j_ge_2_two_pol": histogram(128, jmin=2, polarizations=2)}
    counts = {}
    for name, h in variants.items():
        a = boson_counts(h)
        assert a == polynomial_dp(h)
        counts[name] = list(accumulate(a))
    rational = rational_dp(16)
    assert all(counts["ceil"][b] <= d <= counts["floor"][b]
               for b, d in enumerate(rational))
    assert polynomial_dp(g[:513]) == boson_counts(g[:513])
    return dict(scope="TOY_ONLY", main=rows, limiting_log_ratio=round(constant, 9),
                alternate_G_powers=controls, rational_cumulative_0_16=rational,
                cumulative_0_128=counts, main_DP_through=512,
                divergent_controls=[divergent_control(t) for t in (1, 10, 100, 1000)])
