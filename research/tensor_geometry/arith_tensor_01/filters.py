"""Logical circuit simulator. The data word is never measured."""
from cmath import exp, pi
from collections import Counter
from fractions import Fraction as F
from math import prod

from preflight import energy, lcm_to, rank_number_cut


def fourier(v, sign):
    m = len(v)
    return [sum(a * exp(sign * 2j * pi * x * y / m)
                for x, a in enumerate(v)) / m**0.5 for y in range(m)]


def counter(n, bits, m, phase=False):
    """Column for |n>|0>. Controlled rotations/adders, in low-bit order."""
    if not 0 <= n < (1 << bits) or m < 2:
        raise ValueError("bad data word or modulus")
    v = [1] + [0] * (m - 1)
    if phase:
        v = fourier(v, 1)
    for b in range(bits):
        if n & (1 << b):
            a = (1 << b) % m
            if phase:
                v = [x * exp(2j * pi * a * r / m) for r, x in enumerate(v)]
            else:
                v = v[-a:] + v[:-a]
    return fourier(v, -1) if phase else v


def accepted_density(state, moduli, phase=False, leak=False):
    """Unnormalized success matrix. leak=True models a copied data label."""
    size = len(state)
    bits = (size - 1).bit_length()
    if size != 1 << bits:
        raise ValueError("expected a full binary word")
    v = [z * prod(counter(n, bits, m, phase)[0] for m in moduli)
         for n, z in enumerate(state)]
    return [[x * y.conjugate() if not leak or i == j else 0
             for j, y in enumerate(v)] for i, x in enumerate(v)]


def cost(bits, stages, phase, split=None):
    """One macro per nonidentity controlled operation, level read, reset or DFT.

    split local low bits | remote high bits. Route only when needed.
    Each transmission is one layer, each stage sends a continue bit if split.
    """
    if split is not None and not 0 < split < bits:
        raise ValueError("bad split")
    if not stages or min(stages) < 2:
        raise ValueError("empty or invalid stage")
    totals, paths = Counter(), []
    live = list(range(1 << bits))
    widths = []
    for m in stages:
        width = (m - 1).bit_length()
        widths.append(width)
        controls = [b for b in range(bits) if (1 << b) % m]
        route = int(split is not None and any(b >= split for b in controls))
        totals.update(controlled=len(controls), dft=2 * int(phase),
                      reset_bits=width, measurement_bits=width,
                      classical_sent=int(split is not None),
                      quantum_sent=2 * width * route,
                      depth=len(controls) + 2 * int(phase) + 2 + 2 * route)
        remaining = [n for n in live if n % m == 0]
        paths.append(dict(modulus=m, reached=len(live), abort=len(live)-len(remaining),
                          prefix=dict(totals)))
        live = remaining
    means = {k: sum((F(path["abort"], 1 << bits) * path["prefix"][k]
                     for path in paths), F(len(live), 1 << bits) * totals[k])
             for k in totals}
    return dict(ancilla_peak=max(widths), worst=dict(totals),
                mean={k: str(v) for k, v in means.items()}, paths=paths,
                survivors=live, success=str(F(len(live), 1 << bits)))


def tail_law(law, d, cap):
    """Finite probability law on total occupation. Exact rational diagnostics."""
    if d < 1 or cap < 0 or sum(law.values()) != 1 or any(
            n < 0 or p < 0 for n, p in law.items()):
        raise ValueError("invalid occupation law")
    accepted = {n: p for n, p in law.items() if n % d == 0}
    p = sum(accepted.values(), F(0))
    if not p:
        raise ValueError("undefined conditioning")
    mu = sum((n * x for n, x in law.items()), F(0))
    tail = sum((x for n, x in accepted.items() if n > cap), F(0)) / p
    threshold = (cap // d + 1) * d
    return dict(mean=str(mu), success=str(p), tail=str(tail),
                next_allowed=threshold, markov=str(min(F(1), mu/(p*(cap+1)))),
                arithmetic=str(min(F(1), mu/(p*threshold))),
                normalizable=tail < 1)


def record_minima(limit):
    """Exact search by dominance. Every record has decreasing prime exponents."""
    if not 1 <= limit <= 10**6:
        raise ValueError("use the certified range")
    primes = (2, 3, 5, 7, 11, 13, 17, 19)

    def candidates(n, i, cap):
        yield n
        if i == len(primes):
            return
        for e in range(1, cap + 1):
            n *= primes[i]
            if n > limit:
                break
            yield from candidates(n, i + 1, e)

    prev = F(2)
    rows = []
    for n in sorted(candidates(1, 0, limit.bit_length())):
        val = energy(n, primes)[1]  # all omitted valuations vanish
        if val < prev:
            rows.append([n, str(val)])
            prev = val
    return rows


def receipt():
    circuits = {}
    for name, stages, phase in (("add", [12], False), ("phase", [12], True),
                                 ("stream", [4, 3], False)):
        circuits[name] = {k: cost(5, stages, phase, split)
                          for k, split in (("local", None), ("split_2_3", 2))}
    witnesses = []
    primes = (2, 3, 5, 7, 11, 13, 17, 19)
    for k in (2, 4, 8, 16):
        d = prod(primes)**k
        witnesses.append(dict(k=k, multiple=str(d), upper=str(energy(d)[1]),
                              sample_max_upper=str(max(energy(i*d)[1] for i in range(1, 25)))))
    return dict(circuits=circuits, energy_records=record_minima(10**6),
                energy_witnesses=witnesses,
                conditional=tail_law({0: F(1, 2), 1: F(1, 4), 12: F(1, 4)}, 6, 6),
                rare=tail_law({1: F(999, 1000), 600: F(1, 1000)}, 6, 6),
                multimode=[dict(B=b, period=lcm_to(b), M=24,
                                dims=[rank_number_cut(b, 24, s) for s in (1, 2, 3, 8)])
                           for b in (1, 2, 3, 4, 5)],
                one_particle_degeneracy=[rank_number_cut(1, 1, 2**k)-1
                                          for k in (0, 4, 8, 12)])
