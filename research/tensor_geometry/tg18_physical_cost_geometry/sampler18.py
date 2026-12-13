"""Compile the pinned sampler in place, using its real reversible block calls."""

import json
import subprocess
import sys
from collections import Counter
from fractions import Fraction
from functools import cache
from hashlib import sha256
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

ROOT = Path(__file__).resolve().parent
TG = ROOT.parent
sys.path.insert(0, str(TG / "tg08_fourier_sampler"))
from gates import Block, native, toffoli

# isort: split
from adder_seed import compile_modular_adder
from phase import Tape, candidate, compile_phase
from projective_phase import Curve, point_phase
from resources import certificate
from sampler import Plan, program
from validation import probe_probabilities, verify_attempt

from parity import check_ccz

sys.path.insert(0, str(TG / "tg15_terminal_locality"))
from instruments import basis_replay, filter_plan, range_check, row_sign, zero_probe

CURVE = Curve(11, 2, 4, (0, 2), 17)
PUBLIC = (8, 9)


@cache
def simplify(block):
    """Remove consecutive inverse pairs through disjoint gates only."""
    history = [[] for _ in range(block.width)]
    kept = []
    for g in block.gates:
        name, *ws = g
        prev = history[ws[0]]
        if (
            name in ("X", "CX", "CCX", "Z", "H")
            and prev
            and kept[prev[-1]] == g
            and all(history[w] and history[w][-1] == prev[-1] for w in ws)
        ):
            kept[prev[-1]] = None
            for w in ws:
                history[w].pop()
        else:
            for w in ws:
                history[w].append(len(kept))
            kept.append(g)
    return tuple(g for g in kept if g)


@cache
def summary(block, reduce):
    seq = simplify(block) if reduce else block.gates
    last = {}
    shares = 0
    for g in seq:
        # Only the target changes basis at both ends of a Toffoli.
        if reduce and g[0] == "CCX" and last.get(g[-1]) == g[-1]:
            shares += 1
        for w in g[1:]:
            last[w] = g[-1] if g[0] == "CCX" else None
    return Counter(seq), shares


def aggregate(calls, reduce):
    counts = Counter()
    saved = 0
    for (block, mapping), times in Counter((b, tuple(m)) for b, m in calls).items():
        local, shares = summary(block, reduce)
        saved += times * shares
        for (op, *ws), n in local.items():
            counts[(op, *(mapping[w] for w in ws))] += n * times
    return counts, saved


def simulate(seq, word):
    for op, *ws in seq:
        assert op in ("X", "CX", "CCX")
        if all(word >> i & 1 for i in ws[:-1]):
            word ^= 1 << ws[-1]
    return word


def check_adder():
    op = compile_modular_adder(17)
    b = Block(len(op["labels"]), native(op["gates"]))
    for a in range(17):
        for t in range(17):
            x = a + (t << 5)
            expect = a + (((a + t) % 17) << 5)
            assert simulate(b.gates, x) == simulate(simplify(b), x) == expect
    return b


@cache
def arithmetic():
    events = []
    actual = candidate.cfs.rcb_step

    def record(tape, *args, **kwargs):
        if not isinstance(tape, Tape):
            return actual(tape, *args, **kwargs)
        start = len(tape.calls)
        result = actual(tape, *args, **kwargs)
        events.append((start, len(tape.calls)))
        return result

    with patch.object(candidate.cfs, "rcb_step", record):
        tape = compile_phase(CURVE, PUBLIC, "minimum")
    assert tape.peak == 120 and len(events) == len(tape.macro_calls) == 28
    a, b = events[0]
    first = tape.calls[a:b]
    # The first complete step includes selecting and unselecting the public point.
    inner = Counter(tape.macro_calls[0]["gates"])
    assert sum((block.histogram for block, _ in first), Counter()) == inner + Counter(
        X=2, CX=8
    )
    return tape, first


def replay(tape, reduce):
    """All 1024 padded inputs in bit slices, checking every scratch release."""
    data = [sum(((x >> j) & 1) << x for x in range(1024)) for j in range(10)]
    regs = data + [0] * 110
    phase = 0
    released = 0
    for k, (block, m) in enumerate(tape.calls, 1):
        for op, *ws in simplify(block) if reduce else block.gates:
            t = m[ws[-1]]
            if op == "X":
                regs[t] ^= (1 << 1024) - 1
            elif op == "CX":
                regs[t] ^= regs[m[ws[0]]]
            elif op == "CCX":
                regs[t] ^= regs[m[ws[0]]] & regs[m[ws[1]]]
            elif op == "Z":
                phase ^= regs[t]
            else:
                raise ValueError(op)
        for w in tape.releases.get(k, ()):
            assert regs[w] == 0
            released += 1
    assert regs == data + [0] * 110
    signs = bytes((phase >> i) & 1 for i in range(1024))
    for i, bit in enumerate(signs):
        p = CURVE.add(
            CURVE.multiply(i % 32, CURVE.generator), CURVE.multiply(i // 32, PUBLIC)
        )
        assert 1 - 2 * bit == point_phase(CURVE, p)
    return signs, released


def fused(signs):
    """Unrestricted small-fixture fusion via the full public Boolean phase table."""
    anf = list(signs)
    for j in range(10):
        for x in range(1024):
            if x >> j & 1:
                anf[x] ^= anf[x ^ (1 << j)]
    assert not anf[0]
    gates = []
    for x, c in enumerate(anf):
        if not c:
            continue
        ids = [i for i in range(10) if x >> i & 1]
        chain = []
        t = ids[0]
        for j, w in enumerate(ids[1:]):
            chain.append(("CCX", t, w, 10 + j))
            t = 10 + j
        gates.extend(chain)
        gates.append(("Z", t))
        gates.extend(reversed(chain))
    b = Block(1 + max(g[-1] for g in gates), tuple(gates))

    fused_tape = SimpleNamespace(
        calls=[(b, tuple(range(b.width)))], releases={1: range(10, b.width)}
    )

    for reduced in (False, True):
        assert replay(fused_tape, reduced)[0] == signs
    return b


def transcript(plan, tape):
    body = program(plan, tape)
    bits = iter(([0] * (plan.tries - 1) + [1]) * 2 + [1] * (2 * sum(plan.reps)))
    answer = None
    calls = []
    while True:
        try:
            b, m = body.send(answer)
        except StopIteration as done:
            assert done.value == (11, 11) and not list(bits)
            break
        calls.append((b, tuple(m)))
        answer = next(bits) if b.histogram["M"] else None
    ref = json.loads((TG / "tg08_fourier_sampler/results/stream.json").read_bytes())
    assert len(calls) == ref["barriers"]
    assert sum((b.cost.counts for b, _ in calls), Counter()) == Counter(
        ref["histogram"]
    )
    return calls


def check_probes(plan):
    """The H-conditional permutation-phase-H skeleton gives both Kraus rows."""
    checked = 0
    for side in (0, 1):
        verify_attempt(plan, side, finite=True)
        for j in range(5):
            for k in range(5):
                b = plan.probe(side, j, k)
                s = simplify(b)
                tail = (None, "Tdg", "Sdg", "T", None)[k]
                suffix = (() if tail is None else ((tail, 10),)) + (
                    ("H", 10),
                    ("M", 10),
                )
                assert s[0] == ("H", 10) and s[-len(suffix) :] == suffix
                for x in range(17):
                    for bit in (0, 1):
                        spectator = 13 << (5 * (1 - side))
                        word = spectator | (bit << 10) | (x << (5 * side))
                        y = (x - bit * (1 << j)) % 17
                        assert simulate(s[1 : -len(suffix)], word) == spectator | (
                            bit << 10
                        ) | (y << (5 * side))
                        checked += 1
                # Independent numerical instrument diagnostic on the original.
                probe_probabilities(plan, side, j, k)
    return checked


@cache
def mirrors():
    """Execute the pinned JS without modifying its source. Export its gate lists."""
    root = TG / "tg16_randomized_reflections"
    js = (root / "preflight.js").read_text(encoding="utf8")
    raw = subprocess.check_output(["node", "preflight.js"], cwd=root)
    assert raw.replace(b"\r\n", b"\n") == (root / "receipt.json").read_bytes().replace(
        b"\r\n", b"\n"
    )
    # Run in Node's CommonJS file environment with the script's main guard off.
    query = (
        "\nconsole.log(JSON.stringify(Array.from({length:17},(_,c)=>compile(17,c))));"
    )
    data = json.loads(subprocess.check_output(["node", "-e", js + query]))
    hist = next(r for r in json.loads(raw)["orders"] if r["q"] == 17)
    optimal = next(r for r in hist["profiles"] if r["name"] == "gap_optimal_hybrid")
    assert optimal["hard_bits"] == 5 and optimal["mean"] == "30989/7500"
    result = []
    for c, d in enumerate(data):
        p = d["p"]
        b = Block(d["width"], tuple(map(tuple, d["gates"])))
        for bit in (0, 1):
            for x in range(17 if bit else 32):
                w = x | (bit << p)
                expected = ((c - x) % 17 if bit else x) | (bit << p)
                assert simulate(b.gates, w) == simulate(simplify(b), w) == expected
        # Both probe Hadamards, local readout, locked other port readout.
        m = d["width"]
        op = Block(
            m + 5,
            (
                ("H", p),
                *b.gates,
                ("H", p),
                ("M", p),
                *(("M", w) for w in (*range(5), *range(m, m + 5))),
            ),
        )
        assert op.cost.counts.total() == hist["mirror_operations_by_c"][c]
        result.append(op)
    return result


def conditional():
    """Keep Bob's five-bit classical label, then run the Alice-side sign filter."""
    q = 17
    r, leak = filter_plan(q)
    assert (r, leak) == (4, Fraction(1, 256))
    valid = range_check(q)
    assert valid.cost.counts.total() == 346
    for x in range(32):
        assert simulate(simplify(valid)[:-1], x) == x | (int(x < q) << 11)
    filters = [zero_probe(q, j) for j in range(r)]
    for j, block in enumerate(filters):
        seq = simplify(block)
        assert seq[0] == ("H", 5) and seq[-3:] == (("H", 5), ("M", 5), ("Reset", 5))
        for i in range(q):
            for bit in (0, 1):
                assert simulate(seq[1:-3], i | (bit << 5)) == ((i - bit * 2**j) % q) | (
                    bit << 5
                )
    # Swapping the public generator and public point gives bQ+aG.
    swapped = Curve(11, 2, 4, PUBLIC, 17)
    rows = []
    for b in range(q):
        sign = row_sign(swapped, CURVE.generator, b)
        words, phases = basis_replay(sign, list(range(32)), simplify(sign))
        assert words == list(range(32))
        expected = [
            point_phase(
                CURVE,
                CURVE.add(
                    CURVE.multiply(a, CURVE.generator), CURVE.multiply(b, PUBLIC)
                ),
            )
            for a in range(q)
        ]
        assert phases == expected + [1] * 15
        rows.append([sign, *filters])
    worst = max(sum(x.cost.counts.total() for x in blocks) for blocks in rows) + 5
    assert worst == 8773 and worst <= 8777
    return valid, rows


def fixtures():
    frozen = toffoli(0, 1, 2)
    # The trailing control-only gates commute with the final target Hadamard.
    assert frozen[0] == frozen[10] == ("H", 2) and all(
        2 not in g[1:] for g in frozen[11:]
    )
    check_ccz(frozen[1:10] + frozen[11:])
    tape, point = arithmetic()
    signs, releases = replay(tape, False)
    assert (signs, releases) == replay(tape, True)
    ref = json.loads((TG / "tg07_budgeted_cfs/results/optimized.json").read_bytes())
    row = next(x for x in ref["cases"] if x["q"] == 17 and x["public"] == list(PUBLIC))
    digest = sha256(signs).hexdigest()
    assert digest == row["results"]["legendre_product"]["phase_sha256"]
    plan = Plan(17)

    def alone(block):
        return block.width, [(block, tuple(range(block.width)))]

    cases = {
        "adder": alone(check_adder()),
        "probe": alone(plan.probe(0, 3, 1)),
        "point": (100, point),
        "phase": (120, tape.calls),
        "transcript": (120, transcript(plan, tape)),
        "fusion": alone(fused(signs)),
    }
    for c, b in enumerate(mirrors()):
        cases["mirror" + str(c)] = alone(b)
    valid, rows = conditional()
    cases["range"] = alone(valid)
    for b, blocks in enumerate(rows):
        cases["row" + str(b)] = (
            max(x.width for x in blocks),
            [(x, tuple(range(x.width))) for x in blocks],
        )
    for name, (n, calls) in cases.items():
        assert all(max(m) < n for _, m in calls), name
    return cases, {
        "padded": 1024,
        "phase_hash": digest,
        "releases": releases,
        "probe_cases": check_probes(plan),
        "tv": certificate(plan),
        "mirror_hard": 5,
        "mirror_mean": "30989/7500",
        "point_calls": len(point),
        "decoded": [11, 11],
        "program_blocks": len(cases["transcript"][1]),
    }


if __name__ == "__main__":
    cases, checks = fixtures()
    print(checks)
    for name, (width, calls) in list(cases.items())[:8]:
        c, h = aggregate(calls, True)
        print(name, width, len(c), sum(c.values()), h)
