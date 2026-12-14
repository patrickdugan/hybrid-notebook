"""A small synthesis engine and reproducible instances for the separate verifier."""
from pathlib import Path
from itertools import product
from bellman import parse, digest, encode, demands, upper, bracket, back
from exact import Q, eye, mat, scale, margin, mul, ev, times, number, tr

ROOT = Path(__file__).resolve().parent


def prune(items):
    kept = []
    for M, program in items:
        if not any(margin(X, M) for X, _ in kept):
            kept = [(X, p) for X, p in kept if not margin(M, X)]
            kept.append((M, program))
    return kept


def horizon(problem, steps, optimistic):
    graph, rho = parse(problem)
    assert type(steps) == int and steps >= 0
    rows = {s: [(eye(n, int(optimistic)), (s, "!", ()))] for s, (n, _, _) in graph.items()}
    for _ in range(steps):
        H = {s: [M for M, _ in choices] for s, choices in rows.items()}
        new = {}
        for s, node in graph.items():
            tests = []
            for name, ids, M in demands(node, H):
                children = () if not ids else tuple(rows[t][i][1]
                    for (t, _), i in zip(node[2][name][1], ids, strict=True))
                tests.append((M, (s, name, children)))
            new[s] = prune(tests)
        rows = new
    return rows


def synthesize(problem, steps):
    graph, rho = parse(problem)
    high = horizon(problem, steps, True)
    H = {s: [M for M, _ in choices] for s, choices in high.items()}
    mixtures = {}
    for s, node in graph.items():
        tests = []
        for name, ids, goal in demands(node, H):
            i = next(i for i, X in enumerate(H[s]) if margin(X, goal))
            tests.append([name, list(ids), [int(i == k) for k in range(len(H[s]))]])
        mixtures[s] = tests
    cert = dict(pin=digest(problem), planes=H, mixtures=mixtures)
    low = horizon(problem, steps, False)
    program = []
    index = {}
    def visit(tree):
        if tree not in index:
            s, name, children = tree
            ids = [visit(c) for c in children]
            index[tree] = len(program)
            program.append([s, name, ids])
        return index[tree]
    M, tree = max(low[problem["start"]], key=lambda item: ev(item[0], rho))
    visit(tree)
    assert bracket(problem, cert, program)["lower"] == ev(M, rho)
    return dict(certificate=cert, program=program)


def phase(z, a=1):
    return mat([[a, 0], [0, times(number(z), number(a))]])


def repeated():
    P = mat([[Q(int(i in (0, 3) and j in (0, 3)), 2) for j in range(4)] for i in range(4)])
    toll = eye(2, Q(1, 25))
    def link(kind, to):
        return dict(kind=kind, dim=2, to=to, charge=toll)
    def site(owner, stop=None, **choices):
        return dict(A=2 if owner == "A" else 1, B=2 if owner == "B" else 1,
                    actions=choices, stop=stop or {})
    def local(kind, branches):
        return dict(kind=kind, charge=toll, branches=branches)
    p = (Q(3, 5), Q(4, 5))
    m = (p[0], -p[1])
    # One hidden pair of Kraus operators, with no choice between them.
    outcome = local("B", [["return", [phase(p, Q(1, 2)), phase(p, (0, Q(1, 2)))]],
                          ["return", [phase(m, (Q(1, 2), Q(1, 2)))]]])
    nodes = {"in": site("A", transmit=link("F", "draw")),
             "draw": site("B", observe=outcome),
             "return": site("B", reverse=link("R", "correct")),
             "correct": site("A", plus=local("A", [["carry", [phase(p)]]]),
                             minus=local("A", [["carry", [phase(m)]]])),
             "carry": site("A", forward=link("F", "out")),
             "out": site("B", {"release": P}, recycle=link("R", "in"))}
    return {"reference": 2, "input": P, "nodes": nodes, "start": "in"}


def no_record(problem):
    """Best common sign for the two paths in the first pass."""
    g, rho = parse(problem)
    value = []
    for name in ["minus", "plus"]:
        V = g["out"][1]["release"]
        for s, choice in [("carry", "forward"), ("correct", name), ("return", "reverse"),
                          ("draw", "observe"), ("in", "transmit")]:
            action = g[s][2][choice]
            V = back(action, [V]*len(action[1]))
        value.append(ev(V, rho))
    return max(value)


def loop():
    # With zero paid progress the optimistic fixed point can stay at identity.
    return {"reference": 1, "input": eye(1), "start": "q",
            "nodes": {"q": {"A": 1, "B": 1, "stop": {}, "actions": {
                "wait": {"kind": "A", "charge": eye(1, 0), "branches": [["q", [eye(1)]]]}}}}}


def mixture():
    # Exact convex domination although neither individual plane dominates the midpoint.
    X, Y = mat([[1, 0], [0, 0]]), mat([[0, 0], [0, 1]])
    m = eye(2, Q(1, 2))
    g = {"reference": 1, "input": m, "start": "a",
         "nodes": {"a": {"A": 2, "B": 1, "stop": {"x": X, "y": Y, "coin": m},
                          "actions": {}}}}
    cert = dict(pin=digest(g), planes={"a": [X, Y]},
                mixtures={"a": [["!", [], [1, 0]], ["coin", [], [Q(1, 2)]*2],
                                ["x", [], [1, 0]], ["y", [], [0, 1]]]})
    assert not margin(X, m) and not margin(Y, m)
    return bracket(g, cert, [["a", "x", []]])


def campaign(write=False):
    g = repeated()
    proof = synthesize(g, 7)
    for name, row in (("MENU", g), ("WITNESS", proof)):
        path = ROOT/(name+".json")
        if write:
            path.write_bytes(encode(row))
        assert encode(row) == path.read_bytes()
    result = bracket(g, proof["certificate"], proof["program"])
    H = proof["certificate"]["planes"]["correct"]
    assert any(mul(A, B) != mul(B, A) for A, B in product(H, repeat=2))
    assert result["upper"] == result["lower"] == Q(4, 5)
    assert no_record(g) < result["lower"]
    empty = loop()
    identity = synthesize(empty, 7)
    zero = dict(pin=digest(empty), planes={"q": [eye(1, 0)]},
                mixtures={"q": [["!", [], [1]], ["wait", [0], [1]]]})
    assert upper(empty, identity["certificate"])[0] == 1 and upper(empty, zero)[0] == 0
    return dict(repeated=result, common_sign=no_record(g), mixed_cover=mixture(),
                loop=dict(optimistic=1, optimal=0, certificate=zero, problem=empty))


if __name__ == "__main__":
    import sys
    print(encode(campaign(sys.argv[1:] == ["--write"])).decode())
