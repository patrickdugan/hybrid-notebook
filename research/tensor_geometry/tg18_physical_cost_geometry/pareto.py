"""Phase-exact multiobjective layer synthesis and physical interface pricing."""

import sys
from collections import deque
from fractions import Fraction
from functools import cache
from itertools import product
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "tg17_physical_compiler"))
from clifford import DURATION, LAYERS, adjoint, group, mm, run
from compiler import conventional, inverse
from fixtures import CASES, instance

# distance, transit ticks. The detour buys time at extra distance.
LINKS = ((3, 3), (4, 2))
NAMES = ("gates", "CX", "live", "latency", "distance")
STEP = tuple((len(l), int(d == 3), d) for l, d in zip(LAYERS, DURATION))


def dot(a, b):
    return sum(x * y for x, y in zip(a, b, strict=True))


def le(a, b):
    return all(x <= y for x, y in zip(a, b, strict=True))


def insert(front, key, witness):
    if any(le(t, key) for t in front):
        return False
    for t in list(front):
        if le(key, t):
            del front[t]
    front[key] = witness
    return True


@cache
def labels():
    """Label correction on the full generated group. Strictly positive gate costs."""
    _, values, columns = group()
    rows = [{} for _ in values]
    rows[0][0, 0, 0] = b""
    queue = deque([(0, (0, 0, 0))])
    while queue:
        i, key = queue.popleft()
        if key not in rows[i]:
            continue
        word = rows[i][key]
        w, e, t = key
        for j, (a, b, c) in enumerate(STEP):
            k = columns[j][i]
            new = w + a, e + b, t + c
            dest = rows[k]
            if any(x <= new[0] and y <= new[1] and z <= new[2] for x, y, z in dest):
                continue
            for p in list(dest):
                if le(new, p):
                    del dest[p]
            dest[new] = word + bytes((j,))
            queue.append((k, new))
    return dict(zip(values, rows, strict=True))


def verify_labels():
    """Induction along every layer word gives completeness from lower closure."""
    table = labels()
    _, values, edges = group()
    for i, u in enumerate(values):
        row = table[u]
        assert row
        for (w, e, t), word in row.items():
            assert run(g for j in word for g in LAYERS[j]) == u
            assert tuple(map(sum, zip(*(STEP[j] for j in word)))) == (
                (w, e, t) if word else ()
            )
            assert not any(k != (w, e, t) and le(k, (w, e, t)) for k in row)
            for j, (a, b, c) in enumerate(STEP):
                dest = table[values[edges[j][i]]]
                assert any(x <= w + a and y <= e + b and z <= t + c for x, y, z in dest)


def options(matrices, ports, entering, links):
    costs = labels()
    for i, (u, (_, p)) in enumerate(zip(matrices, ports, strict=True)):
        for (w, e, t), word in costs[u].items():
            if entering:
                yield (
                    (w + len(p), e, 2 * t + len(p), t + int(bool(p)), 0),
                    (i, word, None),
                )
            else:
                for distance, delay in links:
                    # One layer per endpoint, delay >= 1. Layout, init, M and reset.
                    elapsed = t + delay + sum(g.endswith("1") for g in p)
                    yield (
                        (w + len(p), e, 2 * elapsed + 4, elapsed + 6, distance),
                        (i, word, delay),
                    )


def sum5(x, y):
    return tuple(a + b for a, b in zip(x, y, strict=True))


def words(buf):
    return [LAYERS[j] for j in buf]


def solve(net, links=LINKS):
    out = {}
    for j, (left, right) in enumerate(net.rows):
        a, b = {}, {}
        for key, val in options(left, net.inputs, True, links):
            insert(a, key, val)
        for key, val in options(right, net.outputs, False, links):
            insert(b, key, val)
        for (x, u), (y, v) in product(a.items(), b.items()):
            insert(out, sum5(x, y), (j, u, v))
    rows = []
    a, b = net.physical
    for key, (j, (i, l, _), (k, r, delay)) in sorted(out.items()):
        pre = net.inputs[i][1]
        post = inverse(net.outputs[k][1])
        slots = [words(l), words(r)]
        emitted = pre + tuple(g for seq in slots for layer in seq for g in layer) + post
        assert run(emitted) == mm(b, a)
        rows.append(
            {
                "cost": key,
                "frames": [i, j, k],
                "pre": pre,
                "modules": slots,
                "post": post,
                "flight": delay,
            }
        )
    return rows


def cartesian(net):
    """Independent accounting. No message pruning, all triples and layer labels."""
    import numpy as np

    table = labels()
    points = set()
    count = 0
    for left, right in net.rows:
        a, b = [], []
        for u, (_, p) in zip(left, net.inputs, strict=True):
            a.extend((w, e, t, len(p)) for w, e, t in table[u])
        for v, (_, q) in zip(right, net.outputs, strict=True):
            b.extend(
                (w, e, t, len(q), int(any(g[-1] == "1" for g in q)))
                for w, e, t in table[v]
            )
        for (w, e, t, p), (x, y, z, q, q1) in product(a, b):
            count += 1
            # Both input completions are backscheduled from the barrier.
            start = 3 + int(p > 0)
            for distance, delay in LINKS:
                end = start + t + z + delay + q1 + 2
                points.add(
                    (w + x + p + q, e + y, 2 * end - 2 * start + p, end + 1, distance)
                )
    raw = np.array(sorted(points))
    return count, [tuple(map(int, k)) for k in raw if (raw <= k).all(axis=1).sum() == 1]


def rational(x):
    return tuple(Fraction(float(v)).limit_denominator(10**6) for v in x)


def region(x, points):
    """Find a positive supporting price or a strict convex domination certificate."""
    import numpy as np
    from scipy.optimize import linprog

    others = [k for k in points if k != x]
    normals = [tuple(b - a for a, b in zip(x, k)) for k in others]
    res = linprog(
        [1] * 5,
        A_ub=-np.array(normals) if normals else None,
        b_ub=[0] * len(normals) if normals else None,
        bounds=(1, None),
    )
    if res.success:
        p = rational(res.x)
        assert min(p) > 0 and all(dot(n, p) >= 0 for n in normals)
        return {"normals": normals, "positive": list(map(str, p))}
    # A strict convex domination in at least one coordinate excludes every p>0.
    res = linprog(
        list(map(sum, others)),
        A_ub=np.array(others).T,
        b_ub=x,
        A_eq=[[1] * len(others)],
        b_eq=[1],
    )
    assert res.success
    a = rational(res.x)
    y = tuple(dot(a, col) for col in zip(*others))
    assert min(a) >= 0 and sum(a) == 1 and le(y, x) and y != x
    return {
        "normals": normals,
        "dominated_by": [[k, str(f)] for k, f in zip(others, a) if f],
    }


@cache
def experiment(name):
    net = instance(name)
    result = {}
    for label, n in [("shared", net), ("conventional", conventional(net))]:
        front = solve(n)
        pts = [r["cost"] for r in front]
        for row in front:
            row["cone"] = region(row["cost"], pts)
        result[label] = front
    # Drop the internal contract and allow all two-wire words on the product.
    a, b = net.physical
    fused = mm(b, a)
    single = {}
    for i, (f, p) in enumerate(net.inputs):
        us = [mm(g, mm(fused, adjoint(f))) for g, _ in net.outputs]
        for key, (k, word, d) in options(us, net.outputs, False, LINKS):
            key = sum5(key, (len(p), 0, len(p), int(bool(p)), 0))
            insert(single, key, (i, k, word, d))
    result["fusion"] = []
    for key, (i, k, word, d) in sorted(single.items()):
        pre = net.inputs[i][1]
        post = inverse(net.outputs[k][1])
        assert run(pre + tuple(g for j in word for g in LAYERS[j]) + post) == run(
            sum(CASES[name], ())
        )
        result["fusion"].append(
            {
                "cost": key,
                "pre": pre,
                "body": words(word),
                "post": post,
                "flight": d,
                "cone": region(key, single),
            }
        )
    result["gate_min"] = min(
        (r["cost"] for r in result["shared"]), key=lambda k: (k[0], k[2] + k[3], k)
    )
    return result


if __name__ == "__main__":
    print(len(labels()), sum(map(len, labels().values())))
    for name in CASES:
        data = experiment(name)
        for kind in ["shared", "conventional", "fusion"]:
            print(
                name, kind, [(x["cost"], x["cone"].get("positive")) for x in data[kind]]
            )
        print("brute", cartesian(instance(name)))
    verify_labels()
