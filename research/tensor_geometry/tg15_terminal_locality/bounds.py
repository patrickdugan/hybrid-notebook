"""Integer and rational certificates for the terminal tests. Standard library."""
from fractions import Fraction as F
from itertools import combinations
from math import isqrt

TV = F(1, 1000)


def check(ok, message):
    if not ok:
        raise ValueError(message)


def autocorrelation(g):
    q = len(g)
    return tuple(sum(a * g[(j + d) % q] for j, a in enumerate(g)) for d in range(q))


def polynomial(x, h, coeff):
    """Evaluate sum c_j 2cos(j theta) on x=2cos(theta), with constant c_0."""
    a, b = 2, x
    total = coeff[0]
    for j in range(1, h+1):
        total += coeff[j] * b
        a, b = b, x*b-a
    return total


def spectrum(g, steps=54):
    """Isolate every conjugate pair. A derivative bound encloses its mass."""
    q = len(g)
    check(q % 2 and g[0] == 1 and all(g[j] == -g[-j] in (-1, 1) for j in range(1, q)),
          "phase does not have odd nonidentity part")
    h = q // 2
    c = autocorrelation(g)
    one = [1]*(h+1)

    def poly(x):
        return polynomial(x, h, one)

    grid = [F(i, 128) for i in range(-256, 257)]
    values = [poly(x) for x in grid]
    check(all(values), "root on grid")
    intervals = []
    lipschitz = F(sum(abs(c[j])*j*j for j in range(1, h+1)), q*q)
    origin = F(1, q*q)
    for j in range(len(grid)-1):
        if values[j]*values[j+1] > 0:
            continue
        lo, hi = grid[j:j+2]
        for _ in range(steps):
            mid = (lo+hi)/2
            z = poly(mid)
            check(z, "unexpected rational root")
            if z*values[j] > 0:
                lo = mid
            else:
                hi = mid
        mid = (lo+hi)/2
        center = polynomial(mid, h, c)/(q*q)
        radius = lipschitz*(hi-lo)/2
        # Outward decimal enclosure, to keep the stored rational proof small.
        unit = 10**12
        low = max(origin, F(((center-radius)*unit)//1, unit))
        high = min(F(1), F(-((-(center+radius)*unit)//1), unit))
        check(low <= high and poly(lo)*poly(hi) < 0, "failed enclosure")
        intervals.append(dict(x=[lo, hi], mass=[low, high]))
    check(len(intervals) == h, "incomplete root isolation")
    upper = [origin] + [r["mass"][1] for r in intervals for _ in range(2)]
    lower = [origin] + [r["mass"][0] for r in intervals for _ in range(2)]
    check(sum(lower) <= 1 <= sum(upper), "mass does not bracket one")
    purity = F(sum(t*t for t in c), q**3)
    check(sum(t*t for t in lower) <= purity <= sum(t*t for t in upper), "purity check")
    mass = [min(sum(sorted(upper, reverse=True)[:k]), 1-sum(sorted(lower)[:q-k]))
            for k in range(1, q+1)]
    check(mass[-1] == 1 and mass[-2] == 1-origin, "last Schmidt weight")
    return dict(correlation=c, origin=origin, roots=intervals, purity=purity, top=mass)


def price(top, target):
    """Primal vertices and a supporting line for the relaxed cut LP."""
    check(0 <= target <= 1 and top[-1] == 1, "target or spectrum")
    q = len(top)
    hard_dimension = next(k for k, t in enumerate(top, 1) if t >= target)
    levels = [top[min(q, 1 << b)-1] for b in range((q-1).bit_length()+1)]
    candidates = [(F(0), 0, 0, F(0), F(0))] if target <= levels[0] else []
    for i, j in combinations(range(len(levels)), 2):
        if not levels[i] <= target <= levels[j] or levels[i] == levels[j]:
            continue
        slope = F(j-i)/(levels[j]-levels[i])
        if any(i+slope*(v-levels[i]) > k for k, v in enumerate(levels)):
            continue
        p = (target-levels[i])/(levels[j]-levels[i])
        candidates.append((i+(j-i)*p, i, j, p, slope))
    check(candidates, "no supporting line")
    h, i, j, p, slope = min(candidates)
    intercept = i-slope*levels[i]
    check(slope >= 0 and all(intercept+slope*v <= b for b, v in enumerate(levels)),
          "bad LP dual")
    check(h == intercept+slope*target and (1-p)*levels[i]+p*levels[j] >= target,
          "bad LP primal")
    return dict(fidelity=target, dimension=hard_dimension, hard_bits=(hard_dimension-1).bit_length(),
                mean=h, levels=levels, primal=[i, j, p], dual=[intercept, slope])


def gap_bracket(digits=12):
    scale = 10**digits
    u = isqrt(scale*scale//2)
    check(2*u*u < scale*scale < 2*(u+1)**2, "sqrt certificate")
    return [1-F(u+1, scale), 1-F(u, scale)]


def filter_plan(q):
    """Choose the first binary prefix with at most 1/100 wrong acceptance."""
    for r in range(1, q.bit_length()+5):
        n = 1 << r
        tail = min(n % q, (-n) % q)
        leakage = F(tail, n)**2
        if leakage <= F(1, 100):
            return r, leakage
    raise ValueError("filter length")


def risk_certificate(gap, n):
    """Upper bound on the chance of n passes under a conditional null."""
    check(0 < gap < 1 and n > 0, "sampling inputs")
    # (1-gap)^n <= exp(-n gap) <= exp(-3) < 1/20 by a rational Taylor sum.
    term = total = F(1)
    for j in range(1, 12):
        term *= F(3, j)
        total += term
    check(total > 20 and n*gap >= 3, "empty sampling guarantee")


def witness_cases(spec, read_error, tv=TV):
    """Uniform setting tag, ideal reference law, rejection lower bounds."""
    q = len(spec["top"])
    r, leak = filter_plan(q)
    check(0 <= read_error < F(1, 2) and 0 <= tv <= 1, "invalid error")
    gap = gap_bracket()[0]
    out = {}
    for name, gamma in [
        ("mirror_ideal", gap/3),
        ("mirror_finite", (1-2*read_error)*gap/3),
        ("row_ideal", F(1, 3)),
        ("row_finite", min(1-2*read_error, 1-leak)/3),
        ("row_binary_pair", F(1, 2)),
    ]:
        row = price(spec["top"], max(F(0), 1-tv/gamma))
        first_forbidden = (1 << (row["hard_bits"]-1)) if row["hard_bits"] else 0
        reject = gamma*(1-spec["top"][first_forbidden-1]) if first_forbidden else F(1)
        n = -((-F(3)/reject)//1)
        if first_forbidden:
            risk_certificate(reject, n)
        row.update(gap=gamma, separable_reject=gamma*(1-spec["top"][0]),
                   excluded_width_reject=reject, all_pass_trials_95=n if first_forbidden else None)
        out[name] = row
    return dict(settings=out, filter_probes=r, leakage=leak,
                dephased_mirror_failure=(1-spec["purity"])/2,
                dephased_row_failure=1-spec["purity"],
                dephased_finite_row_failure_lower=(1-leak)*(1-spec["purity"]),
                per_label_error=read_error, honest_joint_tv_upper=2*read_error/3)


def special17():
    """Tight two-setting ideal binary experiment, NOT the richer raw output law."""
    p = 2*TV*289
    check(0 <= p <= 1 and p/F(2*289) == TV, "bad rank 16 mixture")
    for b in range(6):
        check(max(0, 17-(1 << b)) >= 5-b, "dual rank inequality")
    return dict(rank16=p, rank17=1-p, mean=5-p, tv=TV)
