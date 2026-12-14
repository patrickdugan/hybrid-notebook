"""Mixed slot orders and exact Schur multipliers on unrestricted local protocols."""
from itertools import permutations, product
from exact import Q, rat, mat, eye, scale, add, sub, adj, shape, psd, total
from bellman import digest, encode


def val(row, j):
    return row[min(j, len(row)-1)]


def table(raw, d):
    t = [tuple(map(rat, r)) for r in raw]
    assert len(t) == len(d) and t[0]
    assert all(len(r) == len(t[0]) and tuple(sorted(r)) == r and min(r) > 0 for r in t)
    assert max(sum(d[i]/val(t[i], j) for j, i in enumerate(pi))
               for pi in permutations(range(len(d)))) <= 1
    return t


def edge(old, targets, port, rule):
    """Terminal columns repeat forever. Reverse uses a repeated last-index anchor."""
    direction, fees, price, _ = port
    e, b = list(map(rat, fees)), rat(price)
    assert direction in ("F", "R") and e and min(e) >= 0 and b >= 0
    assert set(rule) == ({"draws", "width", "Y"} if direction == "R" else {"draws", "width"})
    n = rule["width"]
    assert type(n) == int and n >= len(old[0])
    if direction == "R":
        assert len(rule["Y"]) == len(old)
    pairs = set(product(range(n), range(len(e))))
    lotteries = []
    for weight, dest, order in rule["draws"]:
        assert type(dest) == int and 0 <= dest < len(targets)
        w = targets[dest]
        assert n*len(e) >= len(w[0])
        assert len(order) == len(pairs) and all(type(i) == int for p in order for i in p)
        assert set(map(tuple, order)) == pairs and rat(weight) > 0
        index = {tuple(p): k for k, p in enumerate(order)}
        lotteries.append((rat(weight), w, index))
    assert sum(p for p, _, _ in lotteries) == 1
    strict = False
    for i, v in enumerate(old):
        tail = sum(p*w[i][-1] for p, w, _ in lotteries)
        assert tail <= v[-1]+b+min(e)
        if direction == "R":
            Y = mat(rule["Y"][i])
            assert shape(Y) == (n, n) and Y == adj(Y)
            assert all(Y[j][j][0] <= val(v, j)+b for j in range(n))
        for l, energy in enumerate(e):
            vectors = []
            for p, w, index in lotteries:
                row = [val(w[i], index[j, l]) for j in range(n)]
                if direction == "R":
                    assert row[-1] == w[i][-1]
                vectors.append((p, row))
            for j in range(n):
                cap = val(v, j)+b+energy
                assert sum(p*x[j] for p, x in vectors) <= cap
                strict |= any(x[j] > cap for _, x in vectors)
            if direction == "R":
                M = total(scale(p, mat([[min(a, c)-energy for a in x] for c in x]))
                          for p, x in vectors)
                assert psd(sub(Y, M))
    return strict


def check(contract, proof):
    assert set(contract) == {"source", "slope", "root", "nodes"}
    assert set(proof) == {"pin", "nodes"} and proof["pin"] == digest(contract)
    lam = list(map(rat, contract["source"]))
    a = rat(contract["slope"])
    assert min(lam) > 0 and sum(lam) == 1 and a > 0
    d = [a*x for x in lam]
    graph, root = contract["nodes"], contract["root"]
    assert set(graph) == set(proof["nodes"]) and root in graph
    prices = {}
    for s, row in proof["nodes"].items():
        assert set(row) == {"tables", "rules"} and row["tables"]
        prices[s] = [table(t, d) for t in row["tables"]]
        assert len(row["rules"]) == len(prices[s])
    tests = []
    for s, choices in prices.items():
        for old, rules in zip(choices, proof["nodes"][s]["rules"], strict=True):
            assert set(rules) == set(graph[s])
            for name, port in graph[s].items():
                tests.append(edge(old, prices[port[3]], port, rules[name]))
    return dict(ceiling=min(sum(row[0]*x for row, x in zip(t, lam))
                             for t in prices[root]), transfers=len(tests),
                beyond_individual_caps=sum(tests))


def instance(x):
    # Score a*f - energy - fees. Uniform target, qubit R, mixed arity F and R.
    e = Q(4, 3)
    w = x/(2*x-1)
    y = (x+w-e)/2
    h = (w-y)/(w-x)
    assert 0 < h <= 1 and Q(2, 3) <= y < 1
    C = dict(source=["1/2", "1/2"], slope=1, root="in", nodes={
        "in": {"binary": ["R", [0, e], 0, "pair"]},
        "pair": {"forward": ["F", [0, 2], "1/3", "in"],
                 "ternary": ["R", [0, 2, 3], 0, "pair"]}})
    def order(d):
        return [[j, k] for j in range(2) for k in range(d)]
    draws = [[h, 0, order(2)]]
    if h < 1:
        draws.append([1-h, 0, [[0, 1], [0, 0], [1, 0], [1, 1]]])
    reverse = dict(width=2, draws=draws, Y=[[[y, y], [y, w]]]*2)
    forward = dict(width=2, draws=[[1, 0, order(2)]])
    ternary = dict(width=2, draws=[[1, 0, order(3)]], Y=[[[x, x], [x, w]]]*2)
    cert = dict(pin=digest(C), nodes={
        "in": dict(tables=[[[y, w]]*2], rules=[dict(binary=reverse)]),
        "pair": dict(tables=[[[x, w]]*2], rules=[dict(forward=forward, ternary=ternary)])})
    return C, cert


def campaign():
    rows = []
    for x in (Q(2, 3), Q(2, 3)-Q(1, 10**7)):
        C, cert = instance(x)
        audit = check(C, cert)
        # Single-R Bell transfer. The seed is (3|00>+|11>)/sqrt(10).
        fidelity = Q((3+1)**2, 2*10)
        score = fidelity-Q(4, 3)*Q(1, 10)
        width = audit["ceiling"]-score
        assert 0 <= width < Q(1, 10**6)
        if x < Q(2, 3):
            w = cert["nodes"]["pair"]["tables"][0][0][1]
            # Both old ground pairs require the sole cheap output under fixed caps.
            assert audit["ceiling"]+Q(4, 3) < w
            assert audit["beyond_individual_caps"] == 1
        else:
            assert width == 0
        rows.append(dict(problem=C, certificate=cert, audit=audit,
                         score=score, fidelity=fidelity, gap=width))
    return rows


if __name__ == "__main__":
    print(encode(campaign()).decode())
