"""Exact disk Bellman certificates for finite AT-06 menus. Run with -B -S."""
from pathlib import Path
import sys
import json
from math import isqrt
from fractions import Fraction as Q
import orbit

sys.path.insert(0, str(Path(__file__).resolve().parent.parent/"arith_tensor_06"))
try:
    import bellman as graph
    from exact import rat, ev, scale, add, sub, margin, total, mul, adj
finally:
    sys.path.pop(0)


def pull(ks, H):
    return total(mul(adj(k), mul(H, k)) for k in ks)


def disk_upper(problem, certificate):
    """Each node represents H+uX+vY on the Euclidean unit disk.

    The parent disk receives an offset plus scaled rotations of the visible
    child disks. Equality of harmonic coefficients is mandatory. The constant
    residual may be any positive semidefinite matrix, including zero.
    """
    nodes, rho = graph.parse(problem)
    assert set(certificate) == {"pin", "disks", "transfers"}
    assert certificate["pin"] == graph.digest(problem)
    assert set(nodes) == set(certificate["disks"]) == set(certificate["transfers"])
    disks = {}
    for key, raw in certificate["disks"].items():
        assert len(raw) == 3
        disks[key] = [graph.operator(x, nodes[key][0]) for x in raw]
    tests = 0
    for s, (_, stops, actions) in nodes.items():
        H, X, Y = disks[s]
        checks = certificate["transfers"][s]
        assert set(checks) == set(stops) | set(actions)
        for name, row in checks.items():
            tests += 1
            offset, changes = row
            a, b, cap = map(rat, offset)
            assert cap >= 0 and a*a+b*b <= cap*cap
            center = add(H, add(scale(a, X), scale(b, Y)))
            if name in stops:
                assert changes == [] and margin(center, stops[name])
            else:
                cost, branches = actions[name]
                terms = []
                for (dest, ks), change in zip(branches, changes, strict=True):
                    c, d, radius = map(rat, change)
                    assert radius >= 0 and c*c+d*d <= radius*radius
                    cap += radius
                    A, U, V = disks[dest]
                    assert pull(ks, U) == add(scale(c, X), scale(d, Y))
                    assert pull(ks, V) == sub(scale(c, Y), scale(d, X))
                    terms.append(pull(ks, A))
                assert margin(add(center, cost), total(terms))
            assert cap <= 1
    H, X, Y = disks[problem["start"]]
    rad = ev(X, rho)**2+ev(Y, rho)**2
    k = 10**18
    m = isqrt(rad.numerator*k*k//rad.denominator)
    m += int(Q(m, k)**2 < rad)
    assert Q(m, k)**2 >= rad
    return ev(H, rho)+Q(m, k), tests


def bracket(problem, certificate, policy):
    hi, n = disk_upper(problem, certificate)
    run = graph.execute(problem, policy)
    assert hi >= run["score"]
    return dict(upper=hi, lower=run["score"], gap=hi-run["score"], tests=n,
                fee=run["fee"], reward=run["reward"])


def rotation(mixed=False):
    problem = orbit.menu()
    node = problem["nodes"]["a"]
    zero = [0, 0, 0]
    same = [1, 0, 1]
    turns = ["3/5", "4/5", 1]
    X = [[0, "1/2"], ["1/2", 0]]
    Y = [[0, [0, "1/2"]], [[0, "-1/2"], 0]]
    disks = {"a": [[["1/2", 0], [0, "1/2"]], X, Y]}
    check = {"a": {"!": [zero, []], "test": [same, []], "turn": [zero, [turns]]}}
    policy = [["a", "test", []]]
    if mixed:
        # At a the qubit is Bob's. At f it is Alice's.
        problem["input"] = [["1/2", ["3/10", "2/5"]], [["3/10", "-2/5"], "1/2"]]
        node["A"], node["B"] = 1, 2
        node["actions"]["turn"]["kind"] = "B"
        zero2 = [[0, 0], [0, 0]]
        fee = [["1/8", 0], [0, "1/8"]]
        node["actions"]["back"] = dict(kind="R", charge=fee, to="f", dim=2)
        # Two visible outcomes. Each hides two different Kraus rows.
        dephase = [[["1/2", 0], [0, "1/2"]], [["1/2", 0], [0, "-1/2"]]]
        node["actions"]["erase"] = dict(kind="B", charge=zero2, branches=[["a", dephase]]*2)
        # An inverse turn is an independent legal action.
        node["actions"]["undo"] = dict(kind="B", charge=zero2, branches=[
            ["a", [[[1, 0], [0, ["3/5", "-4/5"]]]]]])
        problem["nodes"]["f"] = dict(A=2, B=1, stop={},
            actions={"send": dict(kind="F", charge=fee, to="a", dim=2)})
        problem["start"] = "f"
        disks["f"] = [[["3/8", 0], [0, "3/8"]], X, Y]
        check["a"].update(back=[zero, [same]], erase=[zero, [zero, zero]],
                          undo=[zero, [["3/5", "-4/5", 1]]])
        check["f"] = {"!": [zero, []], "send": [zero, [same]]}
        policy += [["a", "turn", [0]], ["f", "send", [1]]]
    return problem, dict(pin=graph.digest(problem), disks=disks, transfers=check), policy


def examples():
    out = {}
    for mixed, name in enumerate(["rotation", "mixed"]):
        p, c, plan = rotation(mixed)
        result = bracket(p, c, plan)
        assert result["gap"] == 0 and result["lower"] == (Q(7, 8) if mixed else Q(1, 2))
        out[name] = dict(problem=p, certificate=c, policy=plan, result=result)
    return out


if __name__ == "__main__":
    if len(sys.argv) == 1:
        print(json.dumps(examples(), default=str, sort_keys=True))
    else:
        assert len(sys.argv) == 4
        print(bracket(*(json.loads(Path(p).read_bytes()) for p in sys.argv[1:])))
