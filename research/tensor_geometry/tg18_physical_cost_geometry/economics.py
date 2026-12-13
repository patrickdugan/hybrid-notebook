"""Explicit routed costs. Serial, fixed layout, all data/scratch wires reserved."""

import json
from collections import Counter, deque
from fractions import Fraction
from functools import cache
from itertools import product

from parity import EDGES, library
from sampler18 import ROOT, aggregate, fixtures

SNAPSHOT = (
    ROOT.parents[2]
    / "paper/strategy9/ix41q_fez_observable/results/frozen/calibration.json"
)
BASE = (1000, 4000, 6000, 100000, 1, 10)  # gate, CX, bridge CX, Bell, wire ns, ns
NAMES = ("logical", "cx", "bridge", "bell", "wire_ns", "ns")


def calibration():
    c = json.loads(SNAPSHOT.read_bytes())
    props = c["instruction_properties"]
    for g, ns in [("rz", 0), ("sx", 24), ("x", 24), ("cz", 68), ("measure", 1660)]:
        durations = {
            Fraction(str(v["duration_seconds"])) * 10**9
            for k, v in props.items()
            if k.split(":")[0] == g
        }
        assert durations == {ns}
    return {k: v for k, v in c.items() if k != "instruction_properties"}


def bfs(adj, start, allowed):
    dist = {start: 0}
    q = deque([start])
    while q:
        i = q.popleft()
        for j in sorted(adj[i]):
            if j in allowed and j not in dist:
                dist[j] = dist[i] + 1
                q.append(j)
    return dist


@cache
def distances(n):
    data = json.loads((ROOT / "fez.json").read_bytes())
    adj = [set() for _ in range(data["vertices"])]
    for a, b in data["edges"]:
        adj[a].add(b)
        adj[b].add(a)
    layout = list(bfs(adj, 143, set(range(len(adj)))))[:n]
    assert len(layout) == n
    return tuple(
        tuple(row[j] for j in layout)
        for i in layout
        for row in [bfs(adj, i, set(layout))]
    ), layout


def bridge(d):
    """Dirty intermediate wires. The two sweeps implement a remote CX exactly."""
    assert d >= 1
    if d == 1:
        return [(0, 1)]
    return [
        (i, i + 1)
        for part in (range(d), range(d - 2, -1, -1), range(1, d), range(d - 2, 0, -1))
        for i in part
    ]


def check_bridge(d):
    columns = [1 << j for j in range(d + 1)]
    for a, b in bridge(d):
        columns[b] ^= columns[a]
    assert columns == [1 << j for j in range(d)] + [(1 << d) | 1]
    return len(bridge(d))


def check_remote():
    """Bell pair |a,b>, CX(control,a), Mz(a), X correction on b, CX(b,target),
    H(b), Mz(b), Z correction on control. Each transcript gives CX/2 exactly.
    """
    for x, y, u, v in product((0, 1), repeat=4):
        # x and y are inputs. The first measurement u singles out one Bell term.
        terms = []
        for a in (0, 1):
            if a ^ x == u:
                b = a ^ u
                terms.append((x, y ^ b, (-1) ** (b * v + x * v)))
        assert terms == [(x, x ^ y, 1)]


def dot(a, b):
    return sum(x * y for x, y in zip(a, b, strict=True))


def add(a, b):
    return tuple(x + y for x, y in zip(a, b, strict=True))


def times(k, a):
    return tuple(k * x for x in a)


def charge(n, arch, counts, shared, other=0):
    """Compress instances of the same three pair costs. Coordinates are integer."""
    # Link service excludes two local CX, two measurement/reset pairs, corrections
    # and two classical messages, all included separately below.
    wait = {"fez": 0, "split": 10_000, "slow": 103_000_000}[arch]
    width = n + (2 if wait else 0)
    dist, _ = distances(n - other)

    def charge_edge(i, j):
        if not wait:
            return check_bridge(dist[i][j]) - 1, 0
        return 0, int((i < n // 2) != (j < n // 2))

    def edge(a, b):
        # Extra bridge CXs, and remote calls that use a Bell pair.
        remote = 2 * 116 + 2 * 24 + 4 * 1660 + 2 * 1000 + wait
        dt = (1 + a) * 116 + b * (remote - 116)
        return 1, 1, a, b, width * dt, dt

    def unary(count, ns):
        return count, 0, 0, 0, width * ns, ns

    histogram = Counter()
    fixed = (0,) * 6
    triangles = Counter()
    for (op, *w), k in counts.items():
        histogram[op] += k
        if op == "CCX":
            triangles[tuple(charge_edge(w[a], w[b]) for a, b in EDGES)] += k
        elif op == "CX":
            fixed = add(fixed, times(k, edge(*charge_edge(*w))))
        else:
            d = {
                "T": 0,
                "Tdg": 0,
                "Z": 0,
                "Sdg": 0,
                "H": 24,
                "X": 24,
                "M": 2660,
                "Reset": 1660,
            }[op]
            fixed = add(fixed, unary(k * int(op not in ("M", "Reset")), d * k))
    # Two H per CCX and seven T or adjoint T. Shared H pairs disappear.
    h = 2 * (histogram["CCX"] - shared)
    fixed = add(fixed, unary(h + 7 * histogram["CCX"], 24 * h))
    groups = []
    for tri, k in sorted(triangles.items()):
        cols = [edge(a, b) for a, b in tri]
        prices = {key: tuple(dot(key, col) for col in zip(*cols)) for key in library()}
        # Reduce identical and dominated vectors before the price sweep.
        choices = {p: key for key, p in reversed(list(prices.items()))}
        efficient = {
            key: p
            for p, key in choices.items()
            if not any(z != p and all(i <= j for i, j in zip(z, p)) for z in choices)
        }
        efficient[(2, 2, 2)] = prices[(2, 2, 2)]
        groups.append((k, efficient))
    return (
        fixed,
        groups,
        {
            "reserved": width,
            "measure": histogram["M"],
            "reset": histogram["Reset"],
            "ccx": histogram["CCX"],
            "shared_pairs": shared,
        },
    )


def choose(parts, p=None):
    total, groups, _ = parts
    counts = Counter()
    for k, options in groups:
        key = (
            (2, 2, 2)
            if p is None
            else min(options, key=lambda j: (dot(options[j], p), options[j], j))
        )
        total = add(total, times(k, options[key]))
        counts["".join(map(str, key))] += k
    return total, dict(sorted(counts.items()))


def ledger(vec, meta):
    w, e, r, b, _v, _t = vec
    return dict(
        vector=vec,
        base_score=dot(vec, BASE),
        local_cx=e + r + b,
        link_local_cx=2 * b,
        link_measures=2 * b,
        link_resets=2 * b,
        link_classical_bits=2 * b,
        logical_1q=w - e,
        **meta,
    )


def menu(parts):
    # Each option is a linear function of six price coordinates.
    return [
        {
            "multiplicity": k,
            "options": {"".join(map(str, key)): v for key, v in opts.items()},
        }
        for k, opts in parts[1]
    ]


def study():
    calibration()
    check_remote()
    cases, checks = fixtures()
    prices = list(
        product(
            [1000],
            [1000, 4000, 12000],
            [0, 6000, 20000],
            [0, 100000],
            [0, 1, 10],
            [0, 10, 50],
        )
    )
    result = {}
    for name, (n, calls) in cases.items():
        raw = aggregate(calls, False)
        reduced = aggregate(calls, True)
        result[name] = {}
        for arch in ("fez", "split", "slow"):
            # Each local verifier is installed on one shore. No trans-cut
            # gate may be used to reduce the inherited preparation bound.
            if name.startswith(("mirror", "row", "range")) and arch != "fez":
                continue
            # The second locked register is outside the routing graph. It
            # waits through each serial range test and both mirror readouts.
            other = 5 if name.startswith(("range", "mirror")) else 0
            width = n + 5 if name == "range" else n
            baseline = charge(width, arch, *raw, other)
            kept = charge(width, arch, *reduced, other)
            fixed, _ = choose(baseline)
            small, _ = choose(kept)
            geom, plans = choose(kept, BASE)
            assert dot(geom, BASE) <= dot(small, BASE) <= dot(fixed, BASE)
            rec = {
                "conventional": ledger(fixed, baseline[2]),
                "gate": ledger(small, kept[2]),
                "optimized": ledger(geom, kept[2]),
                "templates": plans,
            }
            if name in ("phase", "point", "adder", "transcript", "fusion", "probe"):
                # Per-price optimizations. The fixed score is reconstructed from
                # the reported vectors, with the same definitions in every row.
                rec["grid"] = []
                rec["fixed_vector"] = kept[0]
                if name == "adder":
                    rec["menu"] = menu(kept)
                for p in prices:
                    x, _ = choose(kept, p)
                    s = dot(x, p)
                    assert s <= dot(small, p) <= dot(fixed, p)
                    rec["grid"].append(s)
            result[name][arch] = rec
    # Locked verifier, expected mirror score, worst public row, both range checks.
    # Row tag: five measured bits and one classical wait, holding Alice's five.
    hybrid = {}
    weight = Fraction(128, 383)
    for strategy in ("conventional", "gate", "optimized"):

        def score(k, policy=strategy):
            return result[k]["fez"][policy]["base_score"]

        mean = Fraction(sum(score("mirror" + str(c)) for c in range(17)), 17)
        row = max(score("row" + str(b)) for b in range(17))
        tag = 5 * 2660 + 1000
        # Bob's five data qubits plus five waiting Alice qubits during readout.
        overhead = BASE[4] * (10 * 5 * 2660 + 5 * 1000) + BASE[5] * tag
        bound = 2 * score("range") + (1 - weight) * mean + weight * (row + overhead)
        hybrid[strategy] = {
            "mirror_mean": str(mean),
            "row_max": row,
            "tag": overhead,
            "two_checks": 2 * score("range"),
            "score": str(bound),
        }
    return {
        "semantic": checks,
        "columns": NAMES,
        "prices": prices,
        "base": BASE,
        "architectures": result,
        "hybrid": hybrid,
        "calibration": calibration(),
        "layouts": {n: distances(n)[1] for n, _ in cases.values()},
    }


if __name__ == "__main__":
    data = study()
    print(data["hybrid"])
    for name, rows in list(data["architectures"].items())[:6]:
        for arch, row in rows.items():
            print(
                name,
                arch,
                [row[k]["vector"] for k in ("conventional", "gate", "optimized")],
                len(row["menu"]),
            )
