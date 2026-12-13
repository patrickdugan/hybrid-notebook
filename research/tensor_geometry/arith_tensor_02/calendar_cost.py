"""Fixed-clock Bell transport over a single packet link. Exact rational prices."""
from fractions import Fraction as F
from functools import lru_cache
from itertools import product
from frontier import toy_prefix

# Distance per rail, packet delay. From TGB-18 pareto.LINKS.
LINKS = ((3, 3), (4, 2))
NAMES = ("gates", "CX", "live", "latency", "distance", "entry", "flight_energy_time")


def dot(x, y):
    return sum(a*b for a, b in zip(x, y, strict=True))


@lru_cache(None)
def price(w):
    levels = toy_prefix(2**w)
    return F(sum(levels), 2**w)


def optimize(bits, prices):
    """DP over consumed bits. The two endpoint wires of each pair stay live."""
    if bits < 1 or min(prices) < 0 or prices[2]+prices[3] <= 0:
        raise ValueError("positive time charge required")
    base = dot(prices, (2*bits, bits, 12*bits, 10, 0, 0, 0))
    memo = [(base, ())]
    for b in range(1, bits+1):
        options = []
        for w in range(1, min(3, b)+1):
            for d, h in LINKS:
                previous, seq = memo[b-w]
                added = (0, 0, 2*bits*h, h, w*d, price(w), price(w)*h)
                options.append((previous+dot(prices, added), seq+((w, d, h),)))
        memo.append(min(options))
    return memo[-1]


def event_ledger(bits, seq, idle):
    if sum(w for w, _, _ in seq) != bits:
        raise ValueError("wrong number of transmitted rails")
    # Barrier after all parallel H and CX layers, joint read after last arrival.
    t = 7
    pos = 0
    flight = []
    for (w, d, h), pause in zip(seq, idle, strict=True):
        assert 1 <= w <= 3 and (d, h) in LINKS and pause >= 0
        t += pause
        flight.append((pos, w, t, t+h, d))
        t += h
        pos += w
    # Independent clock sweep with exact state-averaged energy for each word.
    live = travel = work_time = distance = 0
    for tick in range(3, t+2):
        active = [p for p in flight if p[2] <= tick < p[3]]
        assert len(active) <= 1
        live += 2*bits
        if active:
            _, w, _, _, _ = active[0]
            travel += w
            work_time += price(w)
    entry = sum(price(w) for _, w, _, _, _ in flight)
    distance = sum(w*d for _, w, _, _, d in flight)
    return (2*bits, bits, live, t+3, distance, entry, work_time), dict(
        packets=flight, transit=travel, resident=live-travel, peak=2*bits,
        measure=[t, t+2], reset=[t+2, t+3])


def enumerate_schedules(bits, prices):
    """All binary partitions by cut masks, links, and zero/one wait before each launch."""
    best, checked = None, 0
    for mask in range(1 << (bits-1)):
        ends = [0]+[j for j in range(1, bits) if mask & (1 << (j-1))]+[bits]
        widths = [j-i for i, j in zip(ends, ends[1:])]
        if max(widths) > 3:
            continue
        for routes in product(LINKS, repeat=len(widths)):
            seq = tuple((w, *pair) for w, pair in zip(widths, routes))
            for waits in product((0, 1), repeat=len(seq)):
                ledger, _ = event_ledger(bits, seq, waits)
                row = (dot(ledger, prices), seq, waits)
                if best is None or row < best:
                    best = row
                checked += 1
    assert best[:2] == optimize(bits, prices) and not any(best[-1])
    score, seq, idle = best
    costs, schedule = event_ledger(bits, seq, idle)
    return dict(bits=bits, prices=prices, samples=checked, score=score,
                ledger=costs, schedule=schedule)


def receipt():
    rows = [enumerate_schedules(b, (1, 1, 1, 1, 5, q, z))
            for b in (3, 4) for q, z in ((0, 0), (120, 0), (0, 6), (120, 6))]
    return dict(order=NAMES, alphabets=[toy_prefix(2**w) for w in (1, 2, 3)],
                rows=rows)
