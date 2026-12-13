"""Held-out paths of two-wire modules. Exact label oracle, four search methods."""

from functools import cache
from itertools import product
from random import Random

from pareto import dot, labels

# isort: split
from clifford import LAYERS, E, adjoint, mm, run
from compiler import PORTS

# Gate premium, additional CX premium and the price of two live wires plus time.
PRICE = (1, 4, 3)
DOMAIN = tuple(g for g, w in PORTS)


@cache
def oracle(u):
    return min((dot(k, PRICE), word) for k, word in labels()[u].items())


def circuit(seed, n):
    rng = Random(seed)
    pool = ("H0", "H1", "D0", "D1", "S0", "S1")

    def side():
        return tuple(rng.choices(pool, k=rng.randint(1, 4)))

    return tuple(side() + (rng.choice(("CX01", "CX10")),) + side() for _ in range(n))


def factors(modules, width):
    domains = [(E,)] + [DOMAIN[:width]] * (len(modules) - 1) + [(E,)]
    tables = []
    for i, word in enumerate(modules):
        u = run(word)
        tables.append(
            [
                [oracle(mm(y, mm(u, adjoint(x))))[0] for y in domains[i + 1]]
                for x in domains[i]
            ]
        )
    return tables


def dp(tables, beam=None):
    states = {0: (0, (0,))}
    for mat in tables:
        frontier = [
            min((s + mat[i][j], path + (j,)) for i, (s, path) in states.items())
            for j in range(len(mat[0]))
        ]
        states = {path[-1]: (s, path) for s, path in sorted(frontier)[:beam]}
    return states[0]


def tree(tables):
    """Balanced separator tree. Keep both boundary indices at each join."""
    if len(tables) == 1:
        return [
            [(v, (i, j)) for j, v in enumerate(row)] for i, row in enumerate(tables[0])
        ]
    mid = len(tables) // 2
    a, b = tree(tables[:mid]), tree(tables[mid:])
    return [
        [
            min((v + b[k][j][0], p + b[k][j][1][1:]) for k, (v, p) in enumerate(row))
            for j in range(len(b[0]))
        ]
        for row in a
    ]


def milp(tables):
    import numpy as np
    from scipy.optimize import Bounds, LinearConstraint, milp
    from scipy.sparse import coo_matrix

    nodes = [0]
    for m in tables:
        nodes.append(nodes[-1] + len(m))
    arcs = [
        (t, i, j, c)
        for t, m in enumerate(tables)
        for i, row in enumerate(m)
        for j, c in enumerate(row)
    ]
    r, c, v = [], [], []
    for a, (t, i, j, _) in enumerate(arcs):
        r.extend((nodes[t] + i, nodes[t + 1] + j))
        c.extend((a, a))
        v.extend((1, -1))
    A = coo_matrix((v, (r, c)), shape=(nodes[-1] + 1, len(arcs))).tocsc()
    b = np.zeros(A.shape[0])
    b[0], b[-1] = 1, -1
    res = milp(
        [a[-1] for a in arcs],
        integrality=1,
        bounds=Bounds(0, 1),
        constraints=LinearConstraint(A, b, b),
        options={"mip_rel_gap": 0},
    )
    assert res.success and res.mip_gap == 0
    vec = np.rint(res.x).astype(int)
    assert np.max(abs(res.x - vec)) < 1e-7 and np.array_equal(A @ vec, b)
    picked = [a for x, a in zip(vec, arcs) if x]
    assert len(picked) == len(tables)
    return sum(a[-1] for a in picked), (0,) + tuple(a[2] for a in picked)


def evaluate(seed, n, width):
    modules = circuit(seed, n)
    tables = factors(modules, width)
    exact = dp(tables)
    methods = {
        "dp": exact,
        "tree": tree(tables)[0][0],
        "milp": milp(tables),
        "beam1": dp(tables, 1),
        "beam4": dp(tables, 4),
        "fixed": (sum(m[0][0] for m in tables), (0,) * (n + 1)),
    }
    reference = run(g for seq in modules for g in seq)
    # Fusion removes intermediate module contracts, and is reported separately.
    fused, word = oracle(reference)
    assert run(g for j in word for g in LAYERS[j]) == reference
    assert fused <= exact[0]
    if n <= 5:
        brute = min(
            sum(m[i][j] for m, i, j in zip(tables, path, path[1:]))
            for interior in product(range(width), repeat=n - 1)
            for path in [(0,) + interior + (0,)]
        )
        assert brute == exact[0]
    out = {}
    for name, (s, path) in methods.items():
        assert path[0] == path[-1] == 0 and len(path) == n + 1
        assert s == sum(m[i][j] for m, i, j in zip(tables, path, path[1:]))
        assert s >= exact[0] and (name not in ("tree", "milp") or s == exact[0])
        v = E
        for gates, i, j in zip(modules, path, path[1:]):
            u = mm(DOMAIN[j], mm(run(gates), adjoint(DOMAIN[i])))
            _, word = oracle(u)
            v = run((g for k in word for g in LAYERS[k]), v)
        assert v == reference
        out[name] = {"price": s, "excess": s - exact[0], "path": path}
    return {
        "seed": seed,
        "n": n,
        "width": width,
        "methods": out,
        "fusion": fused,
        "table_entries": sum(len(m) * len(m[0]) for m in tables),
    }


def study():
    # Fixed policy widths. Seeds 1800..1802 reserved for development.
    return [
        evaluate(18100 + 10 * j + i, n, w)
        for j, (n, w) in enumerate([(5, 8), (16, 8), (32, 16), (64, 16)])
        for i in range(3)
    ]


if __name__ == "__main__":
    for r in study():
        print(
            r["n"],
            r["methods"]["dp"]["price"],
            r["methods"]["beam1"]["excess"],
            r["methods"]["beam4"]["excess"],
        )
