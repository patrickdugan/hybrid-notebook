"""Constructive Fez-layout routing and phase-aware offline OpenQASM preparation."""

import json
from collections import Counter, deque
from functools import cache
from hashlib import sha256

from economics import BASE, SNAPSHOT, bridge, charge, choose, distances, dot
from parity import EDGES, library
from sampler18 import (
    ROOT,
    TG,
    Plan,
    aggregate,
    arithmetic,
    check_adder,
    program,
    simplify,
    toffoli,
    transcript,
)


@cache
def adjacency(layout):
    edges = {tuple(e) for e in json.loads((ROOT / "fez.json").read_bytes())["edges"]}
    return tuple(
        tuple(j for j, v in enumerate(layout) if tuple(sorted((u, v))) in edges)
        for u in layout
    )


@cache
def route(layout, i, j):
    adj = adjacency(layout)
    q = deque([(i,)])
    seen = {i}
    while q:
        path = q.popleft()
        if path[-1] == j:
            return path
        for v in adj[path[-1]]:
            if v not in seen:
                q.append(path + (v,))
                seen.add(v)
    raise ValueError("disconnected")


@cache
def transport(layout, i, j):
    path = route(layout, i, j)
    cols = {k: 1 << k for k in path}
    gates = []
    for a, b in bridge(len(path) - 1):
        x, y = path[a], path[b]
        cols[y] ^= cols[x]
        gates.append(("CX", x, y))
    assert all(cols[k] == ((1 << k) ^ ((1 << i) if k == j else 0)) for k in path)
    return tuple(gates)


def routed(gates, layout):
    for g in gates:
        if g[0] != "CX":
            yield g
            continue
        yield from transport(layout, *g[1:])


@cache
def template(dist, price):
    if price is None:
        return (2, 2, 2)
    fees = []
    for d in dist:
        h = len(bridge(d))
        fees.append((1, 1, h - 1, 0, 116 * h * price[0], 116 * h))

    def key(k):
        v = tuple(dot(k, col) for col in zip(*fees))
        return dot(v, price[1:]), v, k

    return min(library(), key=key)


def compile_block(block, layout, policy, mapping=None):
    """Emit logical gates first. A dirty bridge is opaque to the frame pass."""
    if policy not in ("conventional", "gate", "optimized"):
        raise ValueError(policy)
    pending = set()
    if mapping is None:
        mapping = range(block.width)
    for g in block.gates if policy == "conventional" else simplify(block):
        op = g[0]
        ws = tuple(mapping[i] for i in g[1:])
        g = (op, *ws)
        if policy == "conventional":
            yield from (toffoli(*ws) if op == "CCX" else [g])
            continue
        for w in ws:
            if w in pending and (op != "CCX" or w != ws[-1]):
                yield "H", w
                pending.remove(w)
        if op != "CCX":
            yield g
            continue
        t = ws[-1]
        if t not in pending:
            yield "H", t
        pending.add(t)
        ds = tuple(len(route(layout, ws[i], ws[j])) - 1 for i, j in EDGES)
        key = template(ds, None if policy == "gate" else (len(layout), *BASE))
        for name, *ports in library()[key]:
            yield (name, *(ws[j] for j in ports))
    for w in sorted(pending):
        yield "H", w


def emit_sampler(policy="optimized"):
    """TGB-08 send(bit) interface. Wire IDs index the returned BFS layout."""
    layout = tuple(distances(120)[1])
    body = program(Plan(17), arithmetic()[0])
    bit = None
    while True:
        try:
            b, m = body.send(bit)
        except StopIteration as end:
            return end.value
        bit = None
        for g in routed(compile_block(b, layout, policy, m), layout):
            answer = yield g
            if g[0] == "M":
                if answer not in (0, 1):
                    raise ValueError("send a measurement bit")
                bit = answer
        yield ("Barrier",)


def wire_receipt():
    """Hash every routed operation on the successful stress path, with block reuse."""
    ref = json.loads((TG / "tg08_fourier_sampler/results/stream.json").read_bytes())
    calls = transcript(Plan(17), arithmetic()[0])
    layout = tuple(distances(120)[1])
    code = ref["opcodes"]

    @cache
    def adjacent(x, y):
        return bytes(
            z for _, a, b in transport(layout, x, y) for z in (code["CX"], a, b)
        )

    result = {}
    for label in ("original", "optimized"):
        digest = sha256()
        seen = {}
        total = Counter()
        for b, m in calls:
            if (b, m) not in seen:
                seq = (
                    b.emit(m)
                    if label == "original"
                    else compile_block(b, layout, "optimized", m)
                )
                raw = bytearray()
                tally = Counter()
                for g in seq:
                    if g[0] == "CX" and label == "optimized":
                        chunk = adjacent(*g[1:])
                        raw.extend(chunk)
                        tally["CX"] += len(chunk) // 3
                    else:
                        raw.extend((code[g[0]], g[1], g[2] if len(g) == 3 else 255))
                        tally[g[0]] += 1
                raw.extend((code["Barrier"], 255, 255))
                seen[b, m] = raw, tally
            raw, tally = seen[b, m]
            digest.update(raw)
            total.update(tally)
        result[label] = {
            "sha256": digest.hexdigest(),
            "counts": dict(total),
            "barriers": len(calls),
            "bytes": 3 * (total.total() + len(calls)),
        }
    assert result["original"]["sha256"] == ref["sha256"]
    return result


def exact_adder(gates):
    """Independent sparse replay of actual H/T/CX/X words in Z[omega]/sqrt(2)^h."""
    peak = 0
    for a in range(17):
        for t in range(17):
            state = {a + 32 * t: (1, 0, 0, 0)}
            h = 0
            for op, *ws in gates:
                mask = 1 << ws[-1]
                if op == "X":
                    state = {x ^ mask: z for x, z in state.items()}
                elif op == "CX":
                    state = {
                        x ^ (((x >> ws[0]) & 1) * mask): z for x, z in state.items()
                    }
                elif op == "H":
                    h += 1
                    out = {}
                    for x, z in state.items():
                        for y, sign in (
                            (x & ~mask, 1),
                            (x | mask, -1 if x & mask else 1),
                        ):
                            old = out.get(y, (0, 0, 0, 0))
                            v = tuple(b + sign * c for b, c in zip(old, z))
                            if any(v):
                                out[y] = v
                            else:
                                out.pop(y, None)
                    state = out
                    peak = max(peak, len(state))
                else:
                    assert op in ("T", "Tdg")
                    for x, (b, c, d, e) in state.items():
                        if x & mask:
                            state[x] = (-e, b, c, d) if op == "T" else (c, d, e, -b)
            assert h % 2 == 0
            assert state == {a + 32 * ((a + t) % 17): (1 << (h // 2), 0, 0, 0)}
    return peak


def adder_certificates():
    b = check_adder()
    layout = tuple(distances(b.width)[1])
    results = {}
    for policy in ("conventional", "gate", "optimized"):
        seq = tuple(compile_block(b, layout, policy))
        physical = tuple(routed(seq, layout))
        hist = Counter(g[0] for g in physical)
        cx = sum(g[0] == "CX" for g in seq)
        ns = 116 * hist["CX"] + 24 * (hist["H"] + hist["X"])
        v = (len(seq), cx, hist["CX"] - cx, 0, ns * b.width, ns)
        counts, h = aggregate([(b, range(b.width))], policy != "conventional")
        charged, _ = choose(
            charge(b.width, "fez", counts, h), BASE if policy == "optimized" else None
        )
        assert v == charged
        # Every bridge has independently checked linear action above. Replay
        # the full unbridged word on every promised input including its phase.
        results[policy] = {
            "vector": v,
            "physical_histogram": dict(hist),
            "layout": layout,
            "wire_hash": sha256(
                json.dumps(physical, separators=(",", ":")).encode()
            ).hexdigest(),
            "peak_support": exact_adder(seq),
            "checked": 289,
        }
    return results


def qasm(gates, n, measure=False):
    """Convert H and T to native virtual RZ / SX, retaining the scalar."""
    body = []
    scalar = 0  # pi/8 units

    def h(i):
        nonlocal scalar
        body.extend([f"rz(pi/2) q[{i}];", f"sx q[{i}];", f"rz(pi/2) q[{i}];"])
        scalar += 2

    for op, *ws in gates:
        i = ws[0]
        if op == "CX":
            j = ws[1]
            h(j)
            body.append(f"cz q[{i}], q[{j}];")
            h(j)
        elif op == "H":
            h(i)
        elif op == "X":
            body.append(f"x q[{i}];")
        else:
            s = {"T": 1, "Tdg": -1, "Z": 4, "Sdg": -2}[op]
            body.append(f"rz({s}*pi/4) q[{i}];")
            scalar += s
    lines = ["OPENQASM 3.0;", 'include "stdgates.inc";', f"qubit[{n}] q;"]
    if measure:
        lines.append(f"bit[{n}] bits;")
    lines.append(f"gphase({scalar % 16}*pi/8);")
    if measure:
        body.append("bits = measure q;")
    return "\n".join(lines + body) + "\n"


def hardware():
    """Prepare matched offline tests. There is no provider or submit operation."""
    from gates import Block

    layout = (136, 143, 144)
    props = json.loads(SNAPSHOT.read_bytes())["instruction_properties"]
    outputs = {}
    for policy in ("conventional", "optimized"):
        block = Block(3, (("CCX", 0, 1, 2),))
        gates = tuple(routed(compile_block(block, layout, policy), layout))
        assert all(
            "cz:" + ",".join(str(layout[i]) for i in g[1:]) in props
            or "cz:" + ",".join(str(layout[i]) for i in g[:0:-1]) in props
            for g in gates
            if g[0] == "CX"
        )
        outputs[policy + "_kernel.qasm"] = qasm(gates, 3)
        for x in range(8):
            prep = tuple(("X", i) for i in range(3) if x >> i & 1)
            outputs[f"{policy}_basis{x}.qasm"] = qasm(prep + gates, 3, True)
        # With control 1 fixed, target |->, X readout of control 0 must be 1.
        prep = (("X", 1), ("X", 2), ("H", 0), ("H", 2))
        read = (("H", 0), ("H", 2))
        outputs[policy + "_kickback.qasm"] = qasm(prep + gates + read, 3, True)
    return outputs


if __name__ == "__main__":
    print(adder_certificates())
    print(len(hardware()))
