"""Exact Bellman checker for finite control graphs, including unbounded occupied dimensions."""
from fractions import Fraction as Q
from itertools import permutations, product
from pathlib import Path

ROOT = Path(__file__).resolve().parent


def rational(x):
    if type(x) not in (int, str, Q):
        raise ValueError("exact rational required")
    return Q(x)


def rows(t):
    return tuple(tuple(map(rational, row)) for row in t)


def terminal(table, d, n):
    r = len(d)
    assert len(table) == r and len(table[0]) > 0
    width = len(table[0])
    assert all(len(row) == width and min(row) > 0 and tuple(sorted(row)) == row for row in table)
    assert n is None or (type(n) is int and n >= width)
    m = r if n is None else min(n, r)
    if width == 1:
        peak = sum(sorted((d[i]/table[i][0] for i in range(r)), reverse=True)[:m])
    else:
        peak = max(sum(d[i]/table[i][min(j, width-1)] for j, i in enumerate(labels))
                   for labels in permutations(range(r), m))
    assert peak <= 1
    return peak


def check_edge(v, w, port, assignment, old_dim):
    """All directions. Certify a single common ordering by column caps."""
    direction, e, b = port
    assert direction in ("F", "R")
    width = len(v[0])
    n = width if old_dim is None else old_dim
    pairs = list(product(range(n), range(len(e))))
    order = list(map(tuple, assignment))
    assert sorted(order) == pairs and all(type(x) is int for pair in order for x in pair)
    for old, new in zip(v, w, strict=True):
        for k, (j, l) in enumerate(order):
            assert new[min(k, len(new)-1)] <= old[min(j, width-1)]+b+e[l]
        if old_dim is None:
            # Any extra copies of the old tail can be placed after the listed pairs.
            assert new[-1] <= old[-1]+b+min(e)


def binary_tests(y, g, w, p, fee, energy, product_cut):
    """Ground Gram expectation p. Linear interpolation in BOTH table and p."""
    for old, (u, v) in zip(y, w, strict=True):
        if product_cut:
            yield old+fee+(1-p)*energy-p*u-(1-p)*v
        else:
            base = old+fee
            yield base+energy*(1-p)-p*u-(1-p)*v
            yield base+g-v
            a = base+g*(1-p)-u
            b = base+g*p+energy-v
            yield a
            yield b
            yield a*b-g*g*p*(1-p)


def coefficients(y, g, left, right, b, e, restricted):
    p, v = left
    q, w = right
    mid = tuple(tuple((u+t)/2 for u, t in zip(x, z)) for x, z in zip(v, w))
    def test(x, price):
        return binary_tests(y, g, price, x, b, e, restricted)
    for a, h, c in zip(test(p, v), test((p+q)/2, mid), test(q, w), strict=True):
        # Bernstein coordinates for each quadratic on the closed segment.
        yield from (a, 2*h-(a+c)/2, c)


def parse_port(port):
    direction, e, b = port
    values = tuple(map(rational, e))
    assert direction in ("F", "R") and values and min(values) >= 0 and rational(b) >= 0
    return direction, values, rational(b)


def check(contract, proof):
    """The physical graph and the proof are separate inputs. All nodes permit ending."""
    if not __debug__:
        raise SystemExit("enable assertions")
    l = tuple(map(rational, contract["source"]))
    a = rational(contract["slope"])
    assert min(l) > 0 and sum(l) == 1 and a > 0
    d = tuple(a*x for x in l)
    menu = {k: parse_port(v) for k, v in contract["ports"].items()}
    states, root = contract["edges"], contract["root"]
    assert set(proof) == set(states)
    todo, reach = [root], set()
    while todo:
        s = todo.pop()
        if s in reach:
            continue
        reach.add(s)
        todo.extend(states[s].values())
    assert set(states) == reach
    assert root in proof and "table" in proof[root]
    assert set(menu) == {key for arcs in states.values() for key in arcs}
    peaks, witness, tested = [], {}, []
    for s, node in proof.items():
        assert set(node["rules"]) == set(states[s])
        n = node["dimension"]
        assert n is None or (type(n) is int and n >= 1)
        if "table" in node:
            assert "cover" not in node
            witness[s] = [(Q(0), rows(node["table"]))]
        else:
            knots = [(rational(p), rows(v)) for p, v in node["cover"]]
            assert n is None and knots[0][0] == 0 and knots[-1][0] == 1
            assert all(x[0] < z[0] for x, z in zip(knots, knots[1:]))
            assert all(len(v[0]) == 2 for _, v in knots)
            witness[s] = knots
        for _, table in witness[s]:
            peaks.append(terminal(table, d, n))
    restricted = set(map(tuple, contract.get("product_only", [])))
    assert all(src in states and label in states[src] for src, label in restricted)
    for s, arcs in states.items():
        n = proof[s]["dimension"]
        for key, dest in arcs.items():
            rule = proof[s]["rules"][key]
            direction, e, fee = menu[key]
            m = proof[dest]["dimension"]
            assert m is None or (n is not None and m >= n*len(e))
            choices, out = witness[s], witness[dest]
            if rule["type"] == "binary":
                assert direction == "R" and len(e) == 2 and e[0] == 0
                assert len(choices) == 1 and len(out) >= 2
                v = choices[0][1]
                assert all(len(row) == 2 for row in v)
                y = [row[0] for row in v]
                g = min(row[1]-row[0] for row in v)
                for left, right in zip(out, out[1:]):
                    h = list(coefficients(y, g, left, right, fee, e[1], (s, key) in restricted))
                    assert min(h) >= 0
                    tested.extend(h)
            elif rule["type"] == "loop":
                assert s == dest and n is None and "order" not in rule
                # Transport the ground prefix, then fill the constant tail.
                assert e[0] == 0
                for _, v in choices:
                    for row in v:
                        assert all(row[-1]-row[0] <= energy+fee for energy in e[1:])
            else:
                assert rule["type"] == "order" and len(out) == 1
                for _, v in choices:
                    check_edge(v, out[0][1], menu[key], rule["order"], n)
    base = witness[root][0][1]
    return dict(nodes=len(states), arcs=sum(map(len, states.values())), terminal_peak=max(peaks),
                terminal_checks=len(peaks), bound=sum(x*row[0] for x, row in zip(l, base)),
                coefficients=len(tested), minimum=min(tested, default=None))


def binary_contract(restricted=False):
    return dict(source=["4/5", "1/5"], slope=1, root="before",
                ports=dict(F=["F", [0, 2], 0], R=["R", [0, 2], 0], cheap=["R", [0, "1/2"], 0]),
                edges=dict(before=dict(F="before", R="before", cheap="after"),
                           after=dict(F="after", R="after")),
                product_only=[["before", "cheap"]] if restricted else [])


def binary_proof(y, knots):
    loops = dict(F=dict(type="loop"), R=dict(type="loop"))
    return dict(before=dict(dimension=None, table=[[x, x+2] for x in y],
                            rules=dict(**loops, cheap=dict(type="binary"))),
                after=dict(dimension=None, cover=knots, rules=loops))


def binary_plan():
    """Tangents of the two conditional angles and the common Bob rotation."""
    x, y, t = map(Q, ("0.418389615092", "0.613675613695", "0.454818842989"))
    a, b = Q(4, 5), Q(1, 5)
    ef = 2*sum(l*(z-t)**2/((1+z*z)*(1+t*t)) for l, z in [(a, x), (b, y)])
    er = sum(l*z*z/(1+z*z) for l, z in [(a, x), (b, y)])/2
    from traffic import qt
    root_floor = qt.root_floor
    f = a*a+b*b+2*a*b*root_floor((x+y)**2/((1+x*x)*(1+y*y)))
    assert ef > 0 and er > 0 and t > x and y > t
    return dict(tangents=[x, y, t], forward=ef, reverse=er,
                fidelity_floor=f, score=f-ef-er, blind_ceiling=blind_comparison()["bound"])


def blind_comparison():
    # Price the cheap link as usable in BOTH directions at most once.
    contract = binary_contract()
    contract["ports"]["either"] = ["F", [0, "1/2"], 0]
    contract["edges"]["before"]["either"] = "after"
    loops = {k: dict(type="loop") for k in ("F", "R")}
    order = dict(type="order", order=[[0, 0], [0, 1], [1, 0], [1, 1]])
    proof = dict(before=dict(dimension=None, table=[[1, 3], [Q(1, 2), Q(5, 2)]],
                             rules=dict(**loops, cheap=order, either=order)),
                 after=dict(dimension=None, table=[[1, Q(3, 2)], [Q(1, 2), 1]], rules=loops))
    cert = check(contract, proof)
    assert cert["bound"] == 1-Q(1, 5)*Q(1, 2)
    return cert


def alternating():
    """A strict dimension ladder with three alternations, then unlimited reuse."""
    contract = dict(source=["1/16"]*16, slope=1, root=0,
                    ports={z: [z, [0, 0], "1/32"] for z in "FR"}, edges={})
    proof = {}
    for i in range(5):
        key = "FR"[i % 2]
        n = 2**i
        val = Q(7, 8)+Q(i, 32)
        if i < 4:
            contract["edges"][i] = {key: i+1}
            rules = {key: dict(type="order", order=list(product(range(n), range(2))))}
        else:
            contract["edges"][i] = dict(F=i, R=i)
            rules = {k: dict(type="loop") for k in "FR"}
        proof[i] = dict(table=[[val]]*16, dimension=n if i < 4 else None, rules=rules)
    cert = check(contract, proof)
    assert cert["bound"] == 1-Q(4, 32) > Q(8, 16)
    return cert
