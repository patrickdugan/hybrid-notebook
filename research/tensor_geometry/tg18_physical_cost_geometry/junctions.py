"""Two-junction messages. The cases have three length-two arms."""

from fractions import Fraction
from itertools import combinations, product
from math import ceil

import pareto  # noqa: F401 - installs the pinned graph implementation

# isort: split
from blocks import clique_packing
from gauge import GROUP, H, I, L, S, inv, mul

K = mul(inv(S), mul(H, S))


def evaluate(arms, left=GROUP, right=GROUP):
    # Each arm u,v has edge labels I and u, private domain D and fee f.
    def cost(x, y, z, arm):
        u, a, b, _D, f = arm
        return a * L[mul(z, inv(x))] + b * L[mul(mul(y, u), inv(z))] + f * L[z]

    table = {}
    for x, y in product(left, right):
        table[x, y] = [min((cost(x, y, z, p), z) for z in p[3]) for p in arms]
    pairs = list(combinations(range(3), 2))

    def total(row):
        return sum(c for c, _ in row)

    best = min(table, key=lambda k: total(table[k]))
    opt = total(table[best])
    independent = [min(r[i][0] + r[j][0] for r in table.values()) for i, j in pairs]
    half = Fraction(sum(independent), 2)
    conditioned = min(
        Fraction(
            sum(
                min(table[x, y][i][0] + table[x, y][j][0] for y in right)
                for i, j in pairs
            ),
            2,
        )
        for x in left
    )
    assert half <= conditioned <= opt
    # Independent full enumeration of the private frames on bounded domains.
    if max(len(p[3]) for p in arms) <= 4:
        brute = min(
            sum(cost(x, y, z, p) for z, p in zip(zs, arms))
            for x, y in table
            for zs in product(*(p[3] for p in arms))
        )
        assert brute == opt
    else:
        for (x, y), row in table.items():
            for p, (c, _) in zip(arms, row):
                assert c == min(p[1:3]) * L[mul(mul(y, p[0]), inv(x))]
    return {
        "pairs": independent,
        "half": str(half),
        "rounded": ceil(half),
        "shared_left": str(conditioned),
        "exact": opt,
        "ends": best,
        "private": [z for _, z in table[best]],
        "arms": arms,
    }


def study():
    rows = {}
    for name, us in [("theta", (I, H, K)), ("odd", (H, S, K))]:
        rows[name] = evaluate([(u, 1, 1, GROUP, 0) for u in us])
    rows["ports"] = evaluate(
        [(I, 1, 3, (H, S), 1), (H, 2, 1, (I, K), 0), (K, 2, 3, (I, H, S), 1)],
        (I, H, S),
        (I, S, K),
    )
    # Uniform k-clique packing plus an integer recurrence from deleting one vertex.
    # Every edge survives in n-2 of the n induced (n-1)-vertex subgraphs.
    f = 1
    sequence = {3: f}
    for n in range(4, 16):
        f = ceil(Fraction(n * f, n - 2))
        assert f == (n - 1) ** 2 // 4
        sequence[n] = f
    return {
        "arms": rows,
        "rounded_deletion": sequence,
        "raw_K9_K5": str(clique_packing(9, 5)),
    }


if __name__ == "__main__":
    for n, r in study()["arms"].items():
        print(n, {k: v for k, v in r.items() if k != "arms"})
