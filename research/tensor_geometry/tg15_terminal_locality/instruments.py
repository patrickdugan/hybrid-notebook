"""Finite local verifier circuits. All phase evaluation uses public points."""
from functools import lru_cache
from hashlib import sha256
import json
from pathlib import Path
import sys

from bounds import check, filter_plan

HERE = Path(__file__).resolve().parent
TG08 = HERE.parent / "tg08_fourier_sampler"
sys.path.insert(0, str(TG08))
from gates import Block, EMPTY, native
from arithmetic import ripple_add
from adder_seed import compile_modular_adder
from projective_phase import point_phase
from sampler import Plan
from resources import certificate, longest_axes, sampling
from study import TOYS

JOINT = "88ce572010de79becf1c207c7e85eb9c60a063b28611be4212407ec92651224f"
RESOURCES = "f3c6e5a9f0e871d133fcde51a6b921021738f83ee3fbb07cf02f914e520855b0"


def frozen(name, digest):
    raw = (TG08 / "results" / name).read_bytes()
    check(sha256(raw).hexdigest() == digest, "changed TGB-08 receipt")
    return json.loads(raw)


def toggles(m, constant, offset=0, control=None):
    for i in range(m):
        if (constant >> i) & 1:
            yield ("X", i+offset) if control is None else ("CX", control, i+offset)


def mirror(q):
    """Bob's fixed product setting. The last wire is the X probe."""
    m = q.bit_length()
    probe, carry = 2*m+1, 2*m
    source = tuple(range(m, 2*m))
    reg = tuple(range(m))
    load = tuple(toggles(m, q, m, probe))
    add = native(ripple_add(source, reg, carry))
    return Block(2*m+2, (("H", probe), *(("CX", probe, i) for i in reg),
                         *load, *add, *load, ("H", probe), ("M", probe),
                         *(("M", i) for i in reg)))


def table_sign(curve, public, a, b):
    point = curve.add(curve.multiply(a, curve.generator), curve.multiply(b, public))
    return point_phase(curve, point)


def mirror_verdict(curve, public, a, b, parity):
    opposite = curve.q-1-b
    return (-1)**parity == table_sign(curve, public, a, b)*table_sign(curve, public, a, opposite)


def row_sign(curve, public, a):
    """Bounded-toy compiler. A clean AND cascade marks each negative basis word."""
    q = curve.q
    m = q.bit_length()
    gates = []
    chain = [("CCX", 0, 1, m)]
    chain.extend(("CCX", m+j-2, j, m+j-1) for j in range(2, m))
    for b in range(q):
        if table_sign(curve, public, a, b) == -1:
            mask = tuple(toggles(m, ~b))
            gates.extend((*mask, *chain, ("Z", 2*m-2), *reversed(chain), *mask))
    return Block(2*m-1, tuple(gates))


@lru_cache(None)
def zero_probe(q, power):
    """Hadamard test of an exact -2**power shift on Bob. No decoding angles."""
    m = q.bit_length()
    control = m
    source = tuple(range(m+1, 2*m+1))
    width = 3*m+6
    scratch = tuple(range(2*m+1, width))
    mapping = (*source, *range(m), *scratch)
    c = -pow(2, power, q) % q
    load = tuple(toggles(m, c, m+1, control))
    adder = compile_modular_adder(q)
    add = native(g.remap(mapping) for g in adder["gates"])
    return Block(width, (("H", control), *load, *add, *load, ("H", control),
                         ("M", control), ("Reset", control)))


def range_check(q):
    """Non-demolition valid-word test from the original comparison circuit."""
    p = Plan(q)
    m = p.m
    block = p.attempt(0)
    check(all(t[0] == "H" for t in block.gates[:m]), "preparation changed")
    return Block(2*m+2, tuple((name, *(w-m if w >= 2*m else w for w in wires))
                             for name, *wires in block.gates[m:]))


def basis_replay(block, inputs, gates=None):
    """Bit-parallel exact replay of reversible pieces, including the phase."""
    mask = (1 << len(inputs))-1
    v = [sum(((x >> j) & 1) << k for k, x in enumerate(inputs))
         for j in range(block.width)]
    phase = 0
    for name, *ws in (block.gates if gates is None else gates):
        if name == "Z":
            phase ^= v[ws[0]]
        else:
            check(name in ("CCX", "CX", "X"), "nonclassical gate in a basis section")
            take = mask
            for w in ws[:-1]:
                take &= v[w]
            v[ws[-1]] ^= take
    words = [sum(((w >> j) & 1) << i for i, w in enumerate(v)) for j in range(len(inputs))]
    return words, [1-2*((phase >> j) & 1) for j in range(len(inputs))]


def verify_controls(q, r):
    m = q.bit_length()
    block = range_check(q)
    values = list(range(1 << m))
    words, _ = basis_replay(block, values, block.gates[:-1])
    check(words == [x | (int(x < q) << (block.width-1)) for x in values], "validity")
    for j in range(-1, r):
        block = mirror(q) if j < 0 else zero_probe(q, j)
        probe = block.gates[0][1]
        end = block.gates.index(("H", probe), 1)
        values = [x | (c << probe) for c in range(2) for x in range(q)]
        words, signs = basis_replay(block, values, block.gates[1:end])
        moved = [q-1-x if j < 0 else (x-(1 << j)) % q for x in range(q)]
        check(words == list(range(q)) + [x | (1 << probe) for x in moved]
              and min(signs) == 1, "dirty work bit or incorrect controlled permutation")


def exact_pair_identity(q, d, g):
    """Integer compression on the Fourier graph, using unnormalized coset kets.

    In the original basis the graph projector is C C^t / q.  For signs on
    reflection edges, C^t S C must be gg^t. For the row check with row
    columns W, C^t W = g 1^t. Verify both small products without floating point.
    """
    refl = [[0]*q for _ in range(q)]
    rows = [[0]*q for _ in range(q)]
    for a in range(q):
        for b in range(q):
            x = (a+d*b) % q
            y = (a+d*(q-1-b)) % q
            refl[x][y] += g[x]*g[y]
            rows[x][a] += g[x]
    check(refl == [[u*v for v in g] for u in g], "wrong mirror compression")
    check(rows == [[u]*q for u in g], "wrong conditional compression")


def profile(q):
    p = Plan(q)
    r, _ = filter_plan(q)
    verify_controls(q, r)
    old, new = sampling(p).report(), certificate(p)
    frozen_row, = (t for t in frozen("resources.json", RESOURCES)["profiles"]
                   if t["q"] == q and t["path"] == "minimum")
    check(old == frozen_row["sampling"] and new == frozen_row["bound"], "TGB-08 profile")
    # Enumerate logical majority histories. Ports have identical readout logic.
    from itertools import product
    control_paths = []
    for outcomes in product((0, 1), repeat=p.m+1):
        gen = p.measure(0)
        op = next(gen)
        total = EMPTY
        for bit, power, reps in zip(outcomes, p.powers, p.reps, strict=True):
            check(op in [p.probe(0, power, k) for k in range(5)], "bad axis")
            current = op
            for _ in range(reps):
                check(current == op, "probe changed within majority")
                reset = gen.send(bit)
                total += current.cost + reset.cost
                op = gen.send(None)
        total += op.cost
        check(next(gen, None) is None, "readout did not finish")
        control_paths.append(total)
    for attr in ("depth", "t_depth"):
        key = attr if attr == "depth" else "T_depth"
        check(max(getattr(t, attr) for t in control_paths)*2 == old[key], "profile depth")
    check(max(t.counts.total() for t in control_paths)*2 == old["operations"], "profile length")
    m = p.m
    alice = Block(m, tuple(("M", j) for j in range(m)))
    bob = mirror(q)
    zero = [zero_probe(q, j) for j in range(r)]
    filters = sum((block.cost for block in zero), EMPTY)
    return {
        "F": dict(serial_two_ports=old, peak=p.sampling_width, probes_per_port=sum(p.reps),
                  measurement_report_bits=2*m, error_per_port=new["per_label_upper"],
                  axes_example=longest_axes(p), paths_per_port=len(control_paths)),
        "C": dict(operations=2*m, depth=1, peak=2*m, measurement_report_bits=2*m),
        "mirror": dict(native_bob=dict(bob.histogram), peak=m+bob.width,
                       depth=bob.cost.depth, combined_operations=m+bob.cost.counts.total(),
                       T_count=bob.cost.report()["T_count"], measurement_report_bits=2*m+1,
                       verifier_feedforward_bits=0),
        "row": dict(probes=r, filter=filters.report(), feedforward_bits=m,
                    filter_native_ccx=sum(x.histogram["CCX"] for x in zero),
                    peak=max(2*m, zero[0].width), alice_ops=alice.cost.counts.total(),
                    wait_qubits_per_latency_tick=m, measurement_report_bits=1),
        "row_reversible_example": dict(public=frozen_row["public"],
                    macro_operations=frozen_row["arithmetic"]["operations"],
                    peak=max(frozen_row["width"]["arithmetic"], zero[0].width),
                    combined_operations_upper=(3*m+frozen_row["arithmetic"]["operations"]
                                               + filters.counts.total())),
        "optional_check_per_port": dict(peak=2*m+2, **range_check(q).cost.report())
    }


def fixture(curve):
    q = curve.q
    m = q.bit_length()
    group = curve.subgroup()
    check(len(set(group)) == len(curve.points()) == q and curve.multiply(q, curve.generator) is None,
          "unexpected order")
    g = [point_phase(curve, t) for t in group]
    saved, = (r for r in frozen("joint.json", JOINT)["fixtures"] if r["q"] == q)
    public_keys = [tuple(t["public"]) for t in saved["cases"]]
    check(sorted(public_keys) == sorted(group[1:]), "fixture coverage")
    costs = profile(q)
    rows, x_counts, depths, count = [], [], [], 0
    for rec in saved["cases"]:
        point = tuple(rec["public"])
        # d is used only by the independent identity check, never by the meters.
        d = group.index(point)
        exact_pair_identity(q, d, g)
        labels = [table_sign(curve, point, a, b) < 0
                  for b in range(1 << m) for a in range(1 << m)]
        check(sha256(bytes(labels)).hexdigest() == rec["phase_sha256"], "padded oracle phase")
        for a in range(q):
            block = row_sign(curve, point, a)
            inputs = list(range(1 << m))
            actual, signs = basis_replay(block, inputs)
            ideal = [g[(a+d*b) % q] if b < q else 1 for b in inputs]
            check(actual == inputs and signs == ideal, "row sign or cleanup")
            check(block.histogram["CCX"] == (m-1)*(q-1), "marking cost")
            for b in range(q):
                parity = int(signs[b] != signs[q-1-b])
                check(mirror_verdict(curve, point, a, b, parity) and
                      not mirror_verdict(curve, point, a, b, 1-parity), "mirror postprocessing")
            x_counts.append(block.histogram["X"])
            depths.append(block.cost.depth)
            count += 1
        rows.append(dict(public=point, digest=rec["phase_sha256"]))
    mark_ccx = (m-1)*(q-1)
    row = costs["row"]
    row.update(sign_X_range=[min(x_counts), max(x_counts)], sign_ccx=mark_ccx,
               worst_depth_excluding_latency=1+max(depths)+row["filter"]["depth"],
               worst_combined_operations=m+max(x_counts)+15*mark_ccx+(q-1)//2+
               row["filter"]["operations"],
               T_count=7*mark_ccx+row["filter"]["T_count"])
    return g, dict(phase_checks=rows, sign_rows=count, costs=costs)
