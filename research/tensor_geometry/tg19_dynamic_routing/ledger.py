"""Validate every paired run, price fixed ports, and tabulate the comparison."""

import argparse
import csv
import json
from collections import Counter, defaultdict, deque
from io import StringIO
from pathlib import Path
from statistics import median

from bench import ALL, NS, jobs, path
from rewrite import HERE, corpus, fingerprint, graph, prepare, stream

RESULTS = HERE / "results"
FIELDS = (
    "case",
    "method",
    "seed",
    "width",
    "locked",
    "cz",
    "cz_depth",
    "ns",
    "wire_ns",
    "serial_ns",
    "rz",
    "sx",
    "x",
    "measure",
    "reset",
    "barrier",
    "swaps",
    "in_swaps",
    "out_swaps",
    "fixed_cz",
    "fixed_ns",
)
METRICS = ("cz", "ns", "cz_depth", "serial_ns", "fixed_cz", "fixed_ns")


def place(layout):
    """Sort tokens to identity over a BFS tree. Return legal SWAP witnesses."""
    n = len(layout)
    adj = [[] for _ in range(n)]
    for a, b in graph(n):
        adj[a].append(b)
    tree = [[] for _ in range(n)]
    order = [0]
    seen = {0}
    for a in order:
        for b in sorted(adj[a]):
            if b not in seen:
                tree[a].append(b)
                tree[b].append(a)
                order.append(b)
                seen.add(b)
    assert len(order) == n
    pos = layout.copy()
    token = [0] * n
    for a, b in enumerate(pos):
        token[b] = a
    swaps = []
    for dest in reversed(order[1:]):
        parents = {dest: None}
        queue = deque([dest])
        while pos[dest] not in parents:
            a = queue.popleft()
            for b in tree[a]:
                if b not in parents:
                    parents[b] = a
                    queue.append(b)
        a = pos[dest]
        while a != dest:
            b = parents[a]
            u, v = token[a], token[b]
            pos[u], pos[v] = b, a
            token[a], token[b] = v, u
            swaps.append((a, b))
            a = b
    assert pos == list(range(n))
    return swaps


def fixed(row):
    if row["measure"]:
        return dict.fromkeys(("in_swaps", "out_swaps", "fixed_cz", "fixed_ns"))
    entry = len(place(row["initial"]))
    exit_count = len(place(row["final"]))
    count = entry + exit_count
    # Reverse entry sort, then append exit sort. 3 CX, each H CZ H.
    return {
        "in_swaps": entry,
        "out_swaps": exit_count,
        "fixed_cz": row["cz"] + 3 * count,
        "fixed_ns": row["ns"] + 3 * (68 + 2 * 24) * count,
    }


def validate(r):
    name = r["case"]
    n, locked, gates, _ = prepare(name, "raw")
    assert r["width"] == n + locked and r["locked"] == locked
    assert sorted(r["initial"]) == sorted(r["final"]) == list(range(n))
    assert r["measure"] == sum(g[0] == "M" for g in gates) + locked
    assert r["reset"] == sum(g[0] == "Reset" for g in gates)
    assert r["barrier"] == (8 if name.startswith("row") else int(r["measure"] > 0))
    assert len(r["read"]) == r["measure"] - locked
    assert [i for i, q in r["read"]] == list(range(len(r["read"])))
    assert all(0 <= q < n for i, q in r["read"])
    if not r["reset"]:
        assert [q for i, q in r["read"]] == [
            r["final"][g[1]] for g in gates if g[0] == "M"
        ]
    assert r["serial_ns"] == sum(r[k] * v for k, v in NS.items())
    assert r["serial_ns"] >= r["ns"] >= 68 * r["cz_depth"]
    assert r["ns"] * r["width"] == r["wire_ns"]
    assert (r["swaps"] is not None) == (r["method"] in ("route", "both"))
    return {**r, **fixed(r)}


def tabulate(rows):
    out = StringIO()
    writer = csv.DictWriter(out, fieldnames=list(rows[0]), lineterminator="\n")
    writer.writeheader()
    writer.writerows(rows)
    return out.getvalue().encode()


def summarize(rows):
    groups = defaultdict(list)
    for row in rows:
        groups[row["case"], row["method"]].append(row)
    result = []
    for (case, m), g in groups.items():
        item = {"case": case, "method": m, "seeds": len(g)}
        for metric in METRICS:
            values = [r[metric] for r in g if r[metric] is not None]
            for label, func in [("median", median), ("min", min), ("max", max)]:
                item[f"{label}_{metric}"] = func(values) if values else None
        result.append(item)
    return result


def compare(rows):
    data = {(r["case"], r["method"], r["seed"]): r for r in rows}
    out = []
    for m, b in [
        ("joint", "raw"),
        ("both", "raw"),
        ("joint", "clean"),
        ("both", "clean"),
        ("joint", "local"),
        ("route", "expanded"),
        ("both", "lowered"),
        ("both", "joint"),
        ("route", "raw"),
        ("joint", "expanded"),
        ("both", "expanded"),
    ]:
        for label in (
            "all",
            "point",
            "readout",
            "adder",
            "probe",
            "range",
            "fusion",
            "mirror",
            "row",
        ):
            pairs = [
                (r, data[name, b, s])
                for (name, a, s), r in data.items()
                if a == m
                and (name, b, s) in data
                and (label == "all" or name.startswith(label))
            ]
            if not pairs:
                continue
            deltas = [(x["cz"] - y["cz"], x["ns"] - y["ns"]) for x, y in pairs]
            item = {
                "group": label,
                "method": m,
                "baseline": b,
                "pairs": len(pairs),
                "both_wins": sum(c < 0 and t < 0 for c, t in deltas),
                "both_losses": sum(c > 0 and t > 0 for c, t in deltas),
            }
            for i, k in enumerate(("cz", "ns")):
                item[k + "_wins"] = sum(d[i] < 0 for d in deltas)
                item[k + "_ties"] = sum(d[i] == 0 for d in deltas)
                item[k + "_median_reduction_pct"] = round(
                    median(100 * (1 - x[k] / y[k]) for x, y in pairs), 4
                )
            out.append(item)
    return out


def sources():
    summary = []
    for name in ALL:
        n, locked, chunks = stream(name)
        row = {
            "case": name,
            "width": n + locked,
            "locked": locked,
            "modules": len(chunks),
            "source_sha256": fingerprint(chunks),
        }
        for m in ("raw", "clean", "local", "joint"):
            _, _, gates, stats = prepare(name, m)
            counts = Counter(g[0] for g in gates)
            row.update(
                {
                    m + "_gates": len(gates),
                    m + "_ccx": counts["CCX"],
                    m + "_rccx": counts["RCCX"],
                    m + "_cx_before_routing": counts["CX"]
                    + 6 * counts["CCX"]
                    + 3 * counts["RCCX"],
                }
            )
            if m == "joint":
                row["cross_pairs"] = stats["cross_pairs"]
                row["joint_sha256"] = fingerprint(gates)
        summary.append(row)
    return summary


def generate(folder=None):
    assert set(ALL) == set(corpus()[0])
    records = []
    expected = list(jobs())
    if folder is None:
        records = [
            json.loads(line)
            for line in (RESULTS / "layouts.jsonl").read_bytes().splitlines()
        ]
    else:
        records = [json.loads(path(folder, j).read_bytes()) for j in expected]
    assert [(r["case"], r["method"], r["seed"]) for r in records] == expected
    rows = [validate(r) for r in records]
    tables = {
        "layouts.jsonl": "".join(
            json.dumps(r, sort_keys=True, separators=(",", ":")) + "\n" for r in records
        ).encode(),
        "runs.csv": tabulate([{k: r[k] for k in FIELDS} for r in rows]),
        "summary.csv": tabulate(summarize(rows)),
        "pairs.csv": tabulate(compare(rows)),
        "inputs.csv": tabulate(sources()),
    }
    if folder is not None:
        RESULTS.mkdir(exist_ok=True)
    for name, raw in tables.items():
        target = RESULTS / name
        if folder is not None:
            target.write_bytes(raw)
        assert raw == target.read_bytes(), name
    print("PASS", len(records), "compilations,", len(ALL), "cases")


def replay(folder):
    """Compare any selection of fresh runs without touching the frozen tables."""
    saved = [
        json.loads(line)
        for line in (RESULTS / "layouts.jsonl").read_bytes().splitlines()
    ]
    measured = []
    different = []
    for row in saved:
        job = (row["case"], row["method"], row["seed"])
        p = path(folder, job)
        if not p.is_file():
            continue
        new = json.loads(p.read_bytes())
        assert job == (new["case"], new["method"], new["seed"])
        measured.append(validate(new))
        if (row["cz"], row["ns"]) != (new["cz"], new["ns"]):
            different.append(job)
    if not measured:
        raise ValueError("no matching checkpoints")
    print(len(measured), "fresh runs,", len(different), "CZ or duration changes")
    for item in compare(measured):
        if item["group"] == "all":
            print(
                item["method"],
                "vs",
                item["baseline"],
                item["both_wins"],
                "/",
                item["pairs"],
                "strict wins",
            )
    if different:
        print("First deviations", different[:10])


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--build", type=Path)
    mode.add_argument("--compare", type=Path)
    args = parser.parse_args()
    if args.compare is not None:
        replay(args.compare)
    else:
        generate(args.build)
