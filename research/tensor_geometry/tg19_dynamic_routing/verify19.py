"""Independent truth tables, phase checks and native small-circuit audits."""

import argparse
import json
from functools import lru_cache
from hashlib import sha256
from random import Random

from bench import ALL, circuit, compile_one, score
from rewrite import corpus, prepare, prior


def evaluate(gates, reg, mask):
    """Bit-sliced permutation and exponent of i, including both RCCX signs."""
    reg = list(reg)
    lo = hi = 0
    for op, *w in gates:
        t = w[-1]
        if op == "X":
            reg[t] ^= mask
        elif op == "CX":
            reg[t] ^= reg[w[0]]
        elif op == "Z":
            hi ^= reg[t]
        elif op in ("CCX", "RCCX"):
            a, b = reg[w[0]], reg[w[1]]
            if op == "RCCX":
                # 011 -> i |111>, 111 -> -i |011>, 101 -> -|101>.
                hi ^= (a & reg[t]) ^ (lo & a & b)
                lo ^= a & b
            reg[t] ^= a & b
        else:
            raise ValueError(op)
    return reg, lo, hi


def stripes(i, size):
    run = 1 << i
    if run < 8:
        return (
            int.from_bytes(
                bytes([{1: 170, 2: 204, 4: 240}[run]]) * (size // 8), "little"
            )
            if size >= 8
            else (0b1010 if i == 0 else 0b1100) & ((1 << size) - 1)
        )
    return int.from_bytes(
        (bytes(run // 8) + b"\xff" * (run // 8)) * (size // (run * 2)), "little"
    )


def sections(gates):
    buffer = []
    for g in gates:
        if g[0] in {"X", "CX", "Z", "CCX", "RCCX"}:
            buffer.append(g)
        else:
            yield tuple(buffer), g
            buffer = []
    yield tuple(buffer), None


@lru_cache(maxsize=512)
def check_section(n, raw, new):
    active = sorted({q for seq in [raw, new] for g in seq for q in g[1:]})
    exhaustive = len(active) <= 21
    size = 2 ** len(active) if exhaustive else 4096
    rng = Random(1999)
    mask = (1 << size) - 1
    reg = [0] * n
    for i, q in enumerate(active):
        reg[q] = stripes(i, size) if exhaustive else rng.getrandbits(size)
    assert evaluate(raw, reg, mask) == evaluate(new, reg, mask)
    return len(active), size, exhaustive


def check_sections(name, method):
    n, _, original, _ = prepare(name, "raw")
    _, _, rewrite, _ = prepare(name, method)
    checks = []
    for (a, stop), (b, other) in zip(
        sections(original), sections(rewrite), strict=True
    ):
        assert stop == other, (name, method, stop, other)
        if a != b:
            checks.append(check_section(n, a, b))
    return checks


def check_context():
    # Independently replay the original tape up to each region, including
    # the actual nonzero values entering the central phase computation.
    tape = prior.arithmetic()[0]
    reg = [stripes(i, 1024) for i in range(10)] + [0] * 110
    mask = (1 << 1024) - 1
    phase = 0
    released = 0
    checks = {}
    for i, (block, m) in enumerate(tape.calls):
        if i in (4, 1292):
            name, stop = ("point", 92) if i == 4 else ("readout", 1301)
            start = list(reg)
        for op, *w in block.gates:
            t = m[w[-1]]
            if op == "X":
                reg[t] ^= mask
            elif op == "CX":
                reg[t] ^= reg[m[w[0]]]
            elif op == "CCX":
                reg[t] ^= reg[m[w[0]]] & reg[m[w[1]]]
            elif op == "Z":
                phase ^= reg[t]
            else:
                raise ValueError(op)
        for q in tape.releases.get(i + 1, ()):
            assert reg[q] == 0
            released += 1
        if i + 1 in (92, 1301):
            assert i + 1 == stop
            for method in ("clean", "joint", "local"):
                _, _, gates, _ = prepare(name, method)
                data, lo, hi = evaluate(gates, start, mask)
                assert data == reg and lo == 0 and hi == phase
                checks[name + "-" + method] = 1024
    signs = bytes(phase >> i & 1 for i in range(1024))
    assert (signs, released) == prior.replay(tape, False)
    return {
        "phase_sha256": sha256(signs).hexdigest(),
        "original_releases": released,
        "region_inputs": checks,
    }


def logical():
    results = {}
    for name in ALL:
        methods = ["clean", "joint"]
        if len(corpus()[0][name][1]) > 1:
            methods.append("local")
        for method in methods:
            results[name + "-" + method] = check_sections(name, method)
    return {"sections": results, "context": check_context()}


def native(name, method, seed=1901):
    import numpy as np
    from qiskit.quantum_info import Statevector

    n, locked, original, _ = prepare(name, "raw")
    assert n <= 13
    raw = circuit(n, [g for g in original if g[0] != "M"])
    qc, start, end, _swaps = compile_one(name, method, seed)
    metrics = score(qc, locked)
    assert [q for i, q in metrics["read"]] == [
        end[g[1]] for g in original if g[0] == "M"
    ]
    qc.remove_final_measurements(inplace=True)
    rng = np.random.default_rng(1987)
    values = rng.normal(size=2**n) + 1j * rng.normal(size=2**n)
    values /= np.linalg.norm(values)

    def perm(layout):
        ids = np.arange(2**n)
        return sum(((ids >> q) & 1) << w for q, w in enumerate(layout))

    placed = np.empty_like(values)
    placed[perm(start)] = values
    want = Statevector(values).evolve(raw).data
    have = Statevector(placed).evolve(qc).data[perm(end)]
    error = float(np.linalg.norm(want - have))
    assert error < 1e-9, (name, method, error)
    return error


def audits():
    methods = ("raw", "clean", "joint", "expanded", "route", "both", "lowered")
    errors = [
        native(name, m)
        for name in ["range", *(f"mirror{i}" for i in range(17))]
        for m in methods
    ]
    return {"tests": len(errors), "max_l2": max(errors)}


def check_routes():
    """Parse the pre-native routed streams without consulting the heuristic."""
    from ledger import RESULTS
    from rewrite import graph, lower
    from router import route

    checked = swaps = 0
    for line in (RESULTS / "layouts.jsonl").read_bytes().splitlines():
        row = json.loads(line)
        if row["method"] not in {"route", "both"}:
            continue
        method = "raw" if row["method"] == "route" else "joint"
        n, _, gates, _ = prepare(row["case"], method)
        original = list(lower(gates))
        routed, start, end, count = route(n, original, row["seed"])
        assert (start, end, count) == (row["initial"], row["final"], row["swaps"])
        edges = set(graph(n))
        tokens = [start.index(i) for i in range(n)]
        emitted = iter(routed)
        actual = 0
        for op, *ws in original:
            inst = next(emitted)
            if op == "CX":
                while inst[0] == "CX" and [tokens[q] for q in inst[1:]] != ws:
                    _, p, q = inst
                    assert (p, q) in edges and (q, p) in edges
                    reverse = next(emitted)
                    again = next(emitted)
                    assert reverse == ("CX", q, p) and again == inst
                    tokens[p], tokens[q] = tokens[q], tokens[p]
                    actual += 1
                    inst = next(emitted)
                assert inst[1:] in edges
            assert inst[0] == op and [tokens[q] for q in inst[1:]] == ws
        assert next(emitted, None) is None and actual == count
        assert all(tokens[q] == i for i, q in enumerate(end))
        checked += 1
        swaps += count
    return {"routes": checked, "swaps": swaps}


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--native", action="store_true")
    parser.add_argument("--routes", action="store_true")
    args = parser.parse_args()
    result = check_routes() if args.routes else audits() if args.native else logical()
    print(json.dumps(result, sort_keys=True))
