"""Exact graph verifier. The caller supplies the trusted problem separately."""
from itertools import product
from hashlib import sha256
import json
from exact import (Q, rat, mat, shape, eye, adj, add, sub, scale, mul, total,
                   kron, tr, ev, psd, margin, reference)


def encode(x):
    return (json.dumps(x, allow_nan=False, default=str, sort_keys=True,
                       separators=(",", ":"))+"\n").encode()


def digest(problem):
    return sha256(encode(problem)).hexdigest()


def positive(x):
    assert type(x) == int and x > 0
    return x


def operator(raw, n):
    A = mat(raw)
    assert shape(A) == (n, n) and A == adj(A)
    return A


def parse(problem):
    """Finite visible outcomes, arbitrary hidden Kraus multiplicities, zero-score abort."""
    assert set(problem) == {"reference", "start", "input", "nodes"}
    d = positive(problem["reference"])
    nodes = problem["nodes"]
    assert type(nodes) == dict and problem["start"] in nodes
    sizes = {}
    for s, row in nodes.items():
        assert type(s) == str and s and set(row) == {"A", "B", "actions", "stop"}
        sizes[s] = positive(row["A"]), positive(row["B"])
    out = {}
    for s, row in nodes.items():
        a, b = sizes[s]
        n = a*b*d
        assert type(row["actions"]) == dict and type(row["stop"]) == dict
        stops = {"!": eye(n, 0)}
        for name, raw in row["stop"].items():
            assert type(name) == str and name and name not in stops
            A = operator(raw, n)
            assert psd(A) and margin(eye(n), A)
            stops[name] = A
        actions = {}
        for name, spec in row["actions"].items():
            assert type(name) == str and name and name not in stops
            kind = spec["kind"]
            assert kind in ("A", "B", "F", "R", "joint")
            # 'joint' explicitly describes a global task. It still cannot act on R.
            C = operator(spec["charge"], a*b)
            assert psd(C)
            branches = []
            if kind in ("F", "R"):
                assert set(spec) == {"kind", "charge", "to", "dim"}
                tgt, m = spec["to"], positive(spec["dim"])
                aa, bb = sizes[tgt]
                assert m > 1
                assert (a == aa*m and bb == m*b if kind == "F" else
                        b == m*bb and aa == a*m)
                # Adjacent factors change custody. Data stay in the same order.
                branches.append((tgt, (eye(n),)))
            else:
                assert set(spec) == {"kind", "charge", "branches"}
                assert spec["branches"]
                for dest, hidden in spec["branches"]:
                    aa, bb = sizes[dest]
                    assert hidden
                    ks = []
                    for raw in hidden:
                        K = mat(raw)
                        if kind == "A":
                            assert b == bb
                            K = kron(K, eye(b))
                        if kind == "B":
                            assert a == aa
                            K = kron(eye(a), K)
                        assert shape(K) == (aa*bb, a*b)
                        ks.append(kron(eye(d), K))
                    branches.append((dest, tuple(ks)))
            assert total(mul(adj(K), K) for _, ks in branches for K in ks) == eye(n)
            actions[name] = (kron(eye(d), C), tuple(branches))
        out[s] = (n, stops, actions)
    rho = operator(problem["input"], out[problem["start"]][0])
    assert psd(rho) and tr(rho) == 1
    return out, rho


def back(action, children):
    fee, branches = action
    # A hidden record does not get its own choice of continuation.
    return sub(total(mul(adj(K), mul(H, K))
                     for (_, ks), H in zip(branches, children, strict=True)
                     for K in ks), fee)


def demands(node, planes):
    """Order the complete obligations independently of the proposed certificate."""
    _, stops, actions = node
    for name in sorted(stops):
        yield name, (), stops[name]
    for name in sorted(actions):
        act = actions[name]
        sizes = [range(len(planes[t])) for t, _ in act[1]]
        for chosen in product(*sizes):
            yield name, chosen, back(act, [planes[t][i] for (t, _), i in zip(act[1], chosen)])


def combine(rows, weights):
    assert len(weights) == len(rows)
    w = list(map(rat, weights))
    assert min(w) >= 0 and sum(w) == 1
    return total(scale(c, H) for c, H in zip(w, rows) if c)


def upper(problem, cert):
    graph, rho = parse(problem)
    assert set(cert) == {"pin", "planes", "mixtures"}
    assert cert["pin"] == digest(problem)
    assert set(cert["planes"]) == set(cert["mixtures"]) == set(graph)
    H = {s: [operator(z, graph[s][0]) for z in raw] for s, raw in cert["planes"].items()}
    assert all(H.values())
    tested = {}
    for s in graph:
        n = 0
        for row, item in zip(demands(graph[s], H), cert["mixtures"][s], strict=True):
            name, indexes, goal = row
            key, ids, weights = item
            assert key == name and all(type(i) == int for i in ids) and tuple(ids) == indexes
            assert margin(combine(H[s], weights), goal), (s, name, indexes)
            n += 1
        tested[s] = n
    return max(ev(A, rho) for A in H[problem["start"]]), tested


def execute(problem, program):
    """Forward simulation of an acyclic policy DAG. Every exit retains its reference."""
    graph, rho = parse(problem)
    d = problem["reference"]
    assert program
    for i, (s, name, ids) in enumerate(program):
        _, stops, actions = graph[s]
        if name in stops:
            assert ids == []
        else:
            assert name in actions
            for k, (t, _) in zip(ids, actions[name][1], strict=True):
                assert type(k) == int and 0 <= k < i and program[k][0] == t
    assert program[-1][0] == problem["start"]
    reaches = {len(program)-1: rho}
    accepted, failed = eye(d, 0), eye(d, 0)
    fee, reward = Q(0), Q(0)
    for i in range(len(program)-1, -1, -1):
        s, name, ids = program[i]
        state = reaches.pop(i)  # also rejects unused records
        assert psd(state)
        _, stops, actions = graph[s]
        if name in stops:
            ref = reference(state, d)
            if name == "!":
                failed = add(failed, ref)
            else:
                accepted = add(accepted, ref)
            reward += ev(stops[name], state)
            continue
        C, branches = actions[name]
        fee += ev(C, state)
        for (_, ks), k in zip(branches, ids, strict=True):
            y = total(mul(K, mul(state, adj(K))) for K in ks)
            reaches[k] = add(y, reaches[k]) if k in reaches else y
    assert not reaches and add(accepted, failed) == reference(rho, d)
    return dict(score=reward-fee, reward=reward, fee=fee, accepted=accepted, failed=failed)


def bracket(problem, cert, program):
    u, tested = upper(problem, cert)
    run = execute(problem, program)
    assert u >= run["score"]
    return dict(upper=u, lower=run["score"], gap=u-run["score"], tests=tested, run=run)


if __name__ == "__main__":
    import sys
    from pathlib import Path
    model, proposal = [json.loads(Path(p).read_bytes()) for p in sys.argv[1:]]
    print(encode(bracket(model, proposal["certificate"], proposal["program"])).decode())
