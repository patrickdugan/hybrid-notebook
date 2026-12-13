"""Phase-safe, reversible gate rewrites on concrete TGB-18 call streams."""

import json
import sys
from collections import Counter
from functools import cache
from hashlib import sha256
from pathlib import Path
from unittest.mock import patch

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "tg18_physical_cost_geometry"))
import sampler18 as prior
from economics import calibration, distances
from gates import toffoli


# Actual calls of the first complete point step and the central phase readout.
@cache
def corpus():
    calibration()
    source, checks = prior.fixtures()
    events = []
    step = prior.candidate.cfs.rcb_step

    def logged(tape, *args, **kwargs):
        if not isinstance(tape, prior.Tape):
            return step(tape, *args, **kwargs)
        start = len(tape.calls)
        result = step(tape, *args, **kwargs)
        events.append((start, len(tape.calls)))
        return result

    with patch.object(prior.candidate.cfs, "rcb_step", logged):
        tape = prior.compile_phase(prior.CURVE, prior.PUBLIC, "minimum")
    left, right = events[13][1], events[14][0]
    assert (left, right) == (1292, 1301)
    calls = prior.arithmetic()[0].calls
    assert [i for i, (b, m) in enumerate(calls) if b.histogram["Z"]] == [1296]
    assert [(b.gates, m) for b, m in tape.calls[left:right]] == [
        (b.gates, m) for b, m in calls[left:right]
    ]
    source["readout"] = (120, calls[left:right])
    del source["phase"], source["transcript"]
    return source, checks


@cache
def graph(n):
    layout = distances(n)[1]
    edges = json.loads((prior.ROOT / "fez.json").read_bytes())["edges"]
    return [
        (layout.index(a), layout.index(b))
        for i, j in edges
        if i in layout and j in layout
        for a, b in ((i, j), (j, i))
    ]


def stream(name, clean=False):
    n, calls = corpus()[0][name]
    locked = 5 if name.startswith("mirror") else 0
    chunks = []
    other = []
    for block, m in calls:
        batch = []
        for op, *w in prior.simplify(block) if clean else block.gates:
            gate = (op, *(m[q] for q in w))
            if max(gate[1:]) >= n - locked:
                other.append(gate)
            else:
                batch.append(gate)
        chunks.append(batch)
    assert other == [("M", w) for w in range(n - locked, n)]
    return n - locked, locked, chunks


def cancel(n, tagged):
    # Only cross gates on disjoint supports.
    stacks = [[] for _ in range(n)]
    out = []
    for k, g in tagged:
        op, *ws = g
        if op in ("H", "M", "Reset"):
            stacks = [[] for _ in range(n)]
            out.append((k, g))
            continue
        stack = stacks[ws[0]]
        if (
            op in {"X", "Z", "CX", "CCX"}
            and stack
            and out[stack[-1]][1] == g
            and all(stacks[q][-1] == stack[-1] for q in ws)
        ):
            out[stack[-1]] = None
            for q in ws:
                stacks[q].pop()
        else:
            for q in ws:
                stacks[q].append(len(out))
            out.append((k, g))
    return [item for item in out if item is not None]


def pair(n, tagged):
    """Intern Boolean expressions. Equality implies equality for every input.

    An expression is an XOR of atom IDs. AND children are ordered IDs for
    whole expressions. Inputs and new atoms share a counter. Pruning only
    forgets equalities. Never assume a clean input or erase an unmatched phase.
    """
    out = []
    counts = Counter()

    def fresh():
        nonlocal atom
        atom += 1
        return frozenset([atom])

    def restart():
        nonlocal atom, regs, ands, ids, pending
        atom = 0
        regs = [fresh() for _ in range(n)]
        ands, ids, pending = {}, {}, {}

    def ident(s):
        return ids.setdefault(s, len(ids))

    atom = 0
    regs, ands, ids, pending = None, None, None, None
    restart()
    for k, g in tagged:
        op, *ws = g
        t = ws[-1]
        if op in ("H", "M", "Reset"):
            restart()
        elif op in ("X", "CX", "CCX"):
            if op == "X":
                mask = frozenset([0])
            elif op == "CX":
                mask = regs[ws[0]]
            else:
                a, b = ws[:2]
                ac, bc = ident(regs[a]), ident(regs[b])
                key = min(ac, bc), max(ac, bc)
                if key not in ands:
                    ands[key] = fresh()
                mask = ands[key]
            before = regs[t]
            after = before ^ mask
            if op == "CCX":
                rev = (key, ident(after), ident(before))
                match = pending.get(rev)
                if match:
                    i, j, first = match.pop()
                    out[i] = ("RCCX", *out[i][1:])
                    g = ("RCCX", a, b, t) if first == ac else ("RCCX", b, a, t)
                    counts["pairs"] += 1
                    counts["cross_pairs"] += int(j != k)
                else:
                    pending.setdefault((key, ident(before), ident(after)), []).append(
                        (len(out), k, ac)
                    )
            regs[t] = after if len(after) <= 1024 else fresh()
        elif op not in ("Z", "S", "Sdg", "T", "Tdg"):
            raise ValueError(op)
        out.append(g)
    return out, counts


@cache
def prepare(name, method):
    n, locked, chunks = stream(name, method == "clean")
    tagged = [(k, g) for k, batch in enumerate(chunks) for g in batch]
    counts = Counter()
    if method in ("raw", "clean"):
        gates = [g for k, g in tagged]
    elif method == "local":
        gates = []
        for k, batch in enumerate(chunks):
            part, stats = pair(n, cancel(n, [(k, g) for g in batch]))
            gates.extend(part)
            counts.update(stats)
    elif method == "joint":
        gates, counts = pair(n, cancel(n, tagged))
    else:
        raise ValueError(method)
    return n, locked, gates, counts


def fingerprint(gates):
    return sha256(json.dumps(gates, separators=(",", ":")).encode()).hexdigest()


def lower(gates):
    for g in gates:
        if g[0] == "CCX":
            yield from toffoli(*g[1:])
        elif g[0] == "RCCX":
            _, a, b, t = g
            yield from (
                ("H", t),
                ("T", t),
                ("CX", b, t),
                ("Tdg", t),
                ("CX", a, t),
                ("T", t),
                ("CX", b, t),
                ("Tdg", t),
                ("H", t),
            )
        else:
            yield g
