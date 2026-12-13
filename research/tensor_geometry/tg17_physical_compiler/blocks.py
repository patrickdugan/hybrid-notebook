"""Exact classical-routing subproblem. gauge.py is the unchanged TGB-16 payload."""

from fractions import Fraction
from itertools import combinations, product

from gauge import GROUP, H, I, L, cost, inv, mul


def blocks(n, edges):
    """Tarjan edge blocks, children first. A bridge makes a one-edge block."""
    adjacent = [[] for _ in range(n)]
    seen = set()
    for i, (a, b, u, w) in enumerate(edges):
        key = min(a, b), max(a, b)
        if (
            key in seen
            or not 0 <= key[0] < key[1] < n
            or u not in L
            or type(w) is not int
            or w <= 0
        ):
            raise ValueError("expected a simple positive weighted Clifford graph")
        seen.add(key)
        adjacent[a].append((b, i))
        adjacent[b].append((a, i))
    time, low, stack, result = {}, {}, [], []

    def visit(a, incoming):
        time[a] = low[a] = len(time)
        for b, i in adjacent[a]:
            if i == incoming:
                continue
            if b not in time:
                stack.append(i)
                visit(b, i)
                low[a] = min(low[a], low[b])
                if low[b] >= time[a]:
                    block = [stack.pop()]
                    while block[-1] != i:
                        block.append(stack.pop())
                    result.append((a, tuple(sorted(block))))
            elif time[b] < time[a]:
                stack.append(i)
                low[a] = min(low[a], time[b])

    if n < 1:
        raise ValueError("missing root")
    visit(0, None)
    if len(time) != n:
        raise ValueError("expected a connected graph")
    return result


def solve(n, edges, domain=GROUP, pins=None, fees=None):
    """Block-cut messages with min-degree elimination inside each block.

    Vertex 0 survives last. Its table also certifies all fixed-root optima.
    """
    pins, fees = pins or {}, fees or {}
    if (
        not domain
        or any(x not in L for x in domain)
        or any(v not in range(n) or x not in domain for v, x in pins.items())
        or any(
            v not in range(n) or type(f) is not int or f < 0 for v, f in fees.items()
        )
    ):
        raise ValueError("invalid domain, pin or fee")
    parts = blocks(n, edges)
    ds = [(pins[v],) if v in pins else domain for v in range(n)]
    unary = [{x: fees.get(v, 0) * L[x] for x in ds[v]} for v in range(n)]
    back, width, entries = [], 0, 0
    for root, ids in parts:
        vs = {v for i in ids for v in edges[i][:2]} - {root}
        factors = [((v,), {(x,): unary[v][x] for x in ds[v]}) for v in sorted(vs)]
        for i in ids:
            a, b, u, w = edges[i]
            factors.append(
                (
                    (a, b),
                    {
                        (x, y): w * L[mul(mul(y, u), inv(x))]
                        for x, y in product(ds[a], ds[b])
                    },
                )
            )
        while vs:

            def neighbors(v, tables=factors):
                return {i for scope, _ in tables if v in scope for i in scope} - {v}

            v = min(vs, key=lambda j: (len(neighbors(j)), j))
            sep = tuple(sorted(neighbors(v)))
            width = max(width, len(sep))
            scope = (v,) + sep
            use = [(tuple(scope.index(i) for i in t), f) for t, f in factors if v in t]
            factors = [(t, f) for t, f in factors if v not in t]
            table, arg = {}, {}
            for row in product(*(ds[i] for i in sep)):
                for x in ds[v]:
                    values = (x,) + row
                    c = sum(f[tuple(values[i] for i in idx)] for idx, f in use)
                    entries += 1
                    if row not in table or c < table[row]:
                        table[row], arg[row] = c, x
            factors.append((sep, table))
            back.append((v, sep, arg))
            vs.remove(v)
        for scope, f in factors:
            assert scope == (root,)
            for g in ds[root]:
                unary[root][g] += f[g,]
    curve = unary[0]
    frames = {0: min(curve, key=curve.get)}
    for v, sep, arg in reversed(back):
        frames[v] = arg[tuple(frames[i] for i in sep)]
    opt = curve[frames[0]]
    assert cost(edges, frames, fees) == opt
    return opt, frames, curve, {"blocks": len(parts), "width": width, "rows": entries}


def pack(n, edges, pieces, domain=GROUP):
    """A piece is (root, edge IDs, rational multiplicity), with unit internal costs.

    Enforce edge capacity globally. For each root minimize its *sum* of messages.
    Distinct root variables and interior copies of vertices may disagree.
    """
    blocks(n, edges)
    used = [Fraction(0)] * len(edges)
    curves, memo = {}, {}
    scalar = Fraction(0)
    for r, ids, q in pieces:
        if (
            not isinstance(q, (int, Fraction))
            or q <= 0
            or not ids
            or len(set(ids)) != len(ids)
            or any(i not in range(len(edges)) for i in ids)
        ):
            raise ValueError("invalid piece")
        vertices = {v for i in ids for v in edges[i][:2]}
        if r not in vertices:
            raise ValueError("root outside piece")
        labels = {v: j for j, v in enumerate([r] + sorted(vertices - {r}))}
        subgraph = []
        for i in ids:
            a, b, u, w = edges[i]
            used[i] += q
            if used[i] > w:
                raise ValueError("overdrawn edge")
            subgraph.append((labels[a], labels[b], u, 1))
        key = tuple(subgraph)
        if key not in memo:
            memo[key] = solve(len(vertices), subgraph, domain)[2]
        costs = memo[key]
        scalar += q * min(costs.values())
        joint = curves.setdefault(r, {g: Fraction(0) for g in domain})
        for g in domain:
            joint[g] += q * costs[g]
    return scalar, sum((min(row.values()) for row in curves.values()), Fraction(0))


def clique_packing(n, k):
    """Uniform fractional K_k cover of the all-H K_n."""
    from math import comb

    pairs = list(combinations(range(n), 2))
    edges = [(a, b, H, 1) for a, b in pairs]
    q = Fraction(1, comb(n - 2, k - 2))
    pieces = [
        (vs[0], [pairs.index(e) for e in combinations(vs, 2)], q)
        for vs in combinations(range(n), k)
    ]
    return pack(n, edges, pieces, (I, H))[1]
