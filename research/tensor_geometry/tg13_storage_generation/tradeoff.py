"""Cut and spacetime prices. Exact rational certificates and small matrix checks."""
from fractions import Fraction as F

import numpy as np


def require(ok, why):
    if not ok:
        raise ValueError(why)


def bits(n):
    require(type(n) is int and n > 0, "Expected positive dimension")
    return (n-1).bit_length()


def calendar(target, fanouts):
    """capacities[i] bounds the nonzeros per realized output column at tick i.
    nodes[0] is the unpriced input, nodes[1:] are the timed layer outputs.
    """
    need = [target]
    for k in reversed(fanouts):
        require(type(k) is int and k >= 1, "Bad column cap")
        need.append((need[-1]+k-1)//k)
    nodes = need[::-1]
    widths = [bits(n) for n in nodes]
    return dict(nodes=nodes, widths=widths, volume=sum(widths[1:]))


def frontier(target, ticks, budget, rate):
    """Optimal worst-case code volume for integer binary expansion charges."""
    require(all(type(x) is int and x >= 0 for x in (ticks, budget, rate)) and ticks,
            "Use positive ticks and nonnegative integral charges")
    w = bits(target)
    if rate == 0:
        return dict(input_bits=w, volume=ticks*w, used=0)
    used = min(budget, rate*ticks, w)
    full, extra = divmod(used, rate)
    # Ages j=0,...,full-1 use j*rate from the suffix. Remaining ages
    # have the complete used budget, except age full when extra > 0.
    volume = ticks*(w-used) + full*used - rate*full*(full-1)//2 + extra
    return dict(input_bits=w-used, volume=volume, used=used)


def mean_area(lower, ticks, budget, rate):
    """Sum the separate cut bounds for *mean* (possibly fractional) charges."""
    require(ticks >= 1 and min(lower, budget, rate) >= 0, "Invalid budget")
    h, g, r = map(F, (lower, budget, rate))
    if r == 0:
        return ticks*h
    cap = min(h, g)
    count = min(ticks, -(-cap//r))
    return ticks*(h-cap)+count*cap-r*count*(count-1)/2


def continuous_area(lower, duration, budget, rate):
    """Integrate max(0,h-min(G,R*(T-t))) on a common continuous window."""
    h, time, g, r = map(F, (lower, duration, budget, rate))
    require(min(h, time, g, r) >= 0, "Negative parameter")
    if not r:
        return time*h
    a = min(h, g, r*time)
    return time*(h-a)+a*a/(2*r)


def instrument(kraus, tol=1e-12):
    """Numerical diagnostic for an explicit instrument in fixed bases.

    The support estimate uses a tolerance and is never used to prove a bound.
    The exact mathematical definition uses nonzero entries without thresholding.
    """
    ops = np.asarray(kraus, complex)
    require(ops.ndim == 3 and min(ops.shape) > 0, "Expected a stack of matrices")
    eye = np.einsum("aij,aik->jk", ops.conj(), ops)
    require(np.allclose(eye, np.eye(ops.shape[2]), atol=tol, rtol=0),
            "Instrument must include all outcomes")
    sizes = np.abs(ops)
    return (int((sizes > tol).sum(axis=1).max()),
            float((sizes.sum(axis=1)**2).sum(axis=0).max()))


def log_bracket(value, scale=10000):
    """Prove log2(value) in [a/scale,(a+1)/scale) by integer comparisons."""
    v = F(value)
    require(v >= 1 and scale > 0, "Invalid logarithm")
    a = v.numerator**scale
    b = v.denominator**scale
    lo = (a//b).bit_length()-1
    require(b << lo <= a < b << (lo+1), "Log bracket failed")
    return F(lo, scale), F(lo+1, scale)


def amplitude_bounds(delta, width=5, ratio=F(10201, 10001)):
    """Certified demands under a path cap and under a mean budget."""
    require(0 <= delta < F(13, 6137) and ratio > 1 and width >= 0, "Out of scope")
    moment = 61-578*delta
    log17, upper17 = log_bracket(17)
    log5, _ = log_bracket(5)
    require(8*(log5/4) >= upper17*17/16, "Secant slopes")
    mean = log17+log5/4*(F(12, 5)-12*delta)
    spent = 1 << width
    count = 0
    while spent < moment:
        count += 1
        spent *= ratio
    return dict(moment=moment, hard_bits_lower=log_bracket(moment)[0],
                adaptive_bits_lower=mean, example_width=width,
                rotation_amplification=ratio, required_rotation_count=count)
