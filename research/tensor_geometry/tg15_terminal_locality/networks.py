"""Executable cut duals, integer routings and finite-latency ledgers."""
from fractions import Fraction as F
from itertools import product
from bounds import check, TV, special17


# Edges are (left, right, Euclidean length). Vertex 0 of the star is a relay.
GRAPHS = {
    "line": (4, [0, 1, 2, 3], [(0, 1, 2), (1, 2, 3), (2, 3, 4)]),
    "triangle": (3, [0, 1, 2], [(0, 1, 1), (1, 2, 1), (2, 0, 1)]),
    "square": (4, [0, 1, 2, 3], [(0, 1, 1), (1, 2, 1), (2, 3, 1), (3, 0, 1)]),
    "star": (5, [1, 2, 3, 4], [(0, i, 1) for i in range(1, 5)]),
}


def terminal_cuts(n, terminals, edges):
    for mask in range(1, 1 << (n-1)):  # vertex n-1 on the other shore
        side = [i for i in range(n) if mask >> i & 1]
        if 0 < len(set(side).intersection(terminals)) < len(terminals):
            yield side, [i for i, (u, v, _) in enumerate(edges) if (u in side) != (v in side)]


def graph_certificate(name, error):
    """Fractional expected capacities and the cost of a connected branch."""
    check(0 <= error < F(1, 4), "positive GHZ demand required")
    n, terminals, edges = GRAPHS[name]
    lengths = [e[2] for e in edges]
    h = 1-4*error
    loop = name in ("triangle", "square")
    x = [h/2 if loop else h for _ in edges]
    cuts = []
    for side, crossing in terminal_cuts(n, terminals, edges):
        check(sum(x[j] for j in crossing) >= h, "cut violation")
        if loop:
            dual = F(1, 2) if min(len(side), n-len(side)) == 1 else F(0)
        else:
            dual = F(lengths[crossing[0]]) if len(crossing) == 1 else F(0)
        cuts.append(dict(side=side, crossing=crossing, dual=dual))
    for j, w in enumerate(lengths):
        check(sum(row["dual"] for row in cuts if j in row["crossing"]) <= w, "dual overload")
    lp = sum(v*w for v, w in zip(x, lengths))
    check(lp == h*sum(row["dual"] for row in cuts), "LP gap")
    # For 0 < h <= 1 any integer feasible vector can be clipped to 1.
    admissible = []
    for use in product((0, 1), repeat=len(edges)):
        if all(any(use[j] for j in row["crossing"]) for row in cuts):
            admissible.append((sum(a*b for a, b in zip(use, lengths)), use))
    tree_cost, tree = min(admissible)
    reached, route = {0}, []
    while not set(terminals).issubset(reached):
        for j, (u, v, _) in enumerate(edges):
            if tree[j] and (u in reached) != (v in reached):
                route.append((u, v) if u in reached else (v, u))
                reached.update((u, v))
                break
        else:
            raise ValueError("unroutable tree")
    check(len(route) == sum(tree), "excess edges")
    # Half hull perimeter squared, for the embeddings in THEOREM.md.
    width2 = dict(line=81, triangle=F(9, 4), square=4, star=8)[name]
    check(h*h*width2 <= lp*lp and lp <= h*tree_cost, "impossible geometry")
    return dict(error=error, demand=h, terminals=terminals, edges=edges, cuts=cuts,
                fractional=x, relaxation=lp, integer=tree_cost, route=route,
                connected_masks=len(admissible), expected_optimum=h*tree_cost,
                hyperplane_bound_squared=h*h*width2)


def endpoint(T, h, slots):
    """Integral of the positive part of h minus remaining unit slots."""
    ticks = sorted(set([0, T, *slots]))
    check(ticks[0] == 0 and ticks[-1] == T and 0 <= h <= len(slots), "calendar infeasible")
    return sum((v-u)*max(F(0), h-sum(t > u for t in slots)) for u, v in zip(ticks, ticks[1:]))


def trace(T, latency, departures, gate_times=()):
    """Instant local encoding at departure, gate-created pairs live until T."""
    arrivals = [x+latency for x in departures]
    times = sorted(set([0, T, *departures, *arrivals, *gate_times]))
    check(latency >= 0 and times[0] == 0 and times[-1] == T, "late event")
    rows = []
    a = b = flight = 0
    for u, v in zip(times, times[1:]):
        sent = sum(t <= u for t in departures)
        delivered = sum(t <= u for t in arrivals)
        pairs = sum(t <= u for t in gate_times)
        rows.append([u, v, sent+pairs, delivered+pairs, sent-delivered])
        a += (v-u)*(sent+pairs)
        b += (v-u)*(delivered+pairs)
        flight += (v-u)*(sent-delivered)
    check(flight == len(departures)*latency, "lost flying wire")
    return dict(departures=departures, arrivals=arrivals, gates=gate_times, intervals=rows,
                A=a, B=b, flight=flight, total=a+b+flight,
                rank_bits=len(departures)+len(gate_times))


def finite_schedule():
    T, latency = 12, 3
    slots = [1, 3, 5, 7, 9]
    mix = special17()
    h = mix["mean"]
    short, full = trace(T, latency, slots[1:]), trace(T, latency, slots)
    a = endpoint(T, h, slots)
    b = endpoint(T, h, [s+latency for s in slots])
    transit = latency*h
    lower = dict(A=a, B=b, flight=transit, total=a+b+transit)
    for key, cost in lower.items():
        check(mix["rank16"]*short[key]+mix["rank17"]*full[key] == cost, "missed endpoint")
    cheapest = {}
    for mask in product((0, 1), repeat=len(slots)):
        tr = trace(T, latency, [s for s, use in zip(slots, mask) if use])
        k = sum(mask)
        cheapest[k] = min(cheapest.get(k, tr["total"]), tr["total"])
        for key, dates in [("A", slots), ("B", [s+latency for s in slots])]:
            check(tr[key] >= endpoint(T, k, dates), "calendar bound failed")
    check(all(c == 2*endpoint(T, k, slots) for k, c in cheapest.items()), "latest schedule")
    # A remote controlled-X can produce a Bell pair at t=10 with no wire in flight.
    gate = trace(T, latency, [], [10])
    check(gate["total"] == 4 and gate["flight"] == 0 and gate["rank_bits"] == 1, "gate ledger")
    return dict(T=T, latency=latency, slots=slots, short=short, full=full, rank16=mix["rank16"],
                expected=lower, earliest_presence_bits=1, integer_envelope=cheapest,
                gate_control=gate)


def fluid(h, N, rate, latency):
    """Exact grid, using a separate integral message demand for each instance."""
    k = N*h
    check(k.denominator == 1 and N > 0 and rate > 0 and latency >= 0, "fluid inputs")
    k = int(k)
    volume = 2*k*latency + F(k*(k-1), N*rate)
    limit = 2*h*latency + h*h/rate
    check(limit-volume/N == h/(N*rate), "mesh error")
    return dict(N=N, k=k, rate=rate, latency=latency, per_copy=volume/N, limit=limit)


def network_receipt():
    return dict(graphs={name: [graph_certificate(name, e) for e in (F(0), TV)]
                        for name in GRAPHS},
                calendar=finite_schedule(),
                grid=[fluid(special17()["mean"], n, 2, 3) for n in [500, 1000, 10000]])
