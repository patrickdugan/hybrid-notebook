"""Clean public-exponent evaluation through Bennett checkpoints.

The base register remains available.  A public square/multiply chain of
length L is evaluated into an XOR endpoint with ceil(log2 L) temporary
field checkpoints.  Every field operation uses Circuit.oracle, so its
native X/CX/CCX scratch and gate counts are charged by the same allocator.

For L >= 1 the field-operation recurrence is
    T(1) = 1, T(L) = 2 T(floor(L/2)) + T(ceil(L/2)).
Thus T(L) <= 3**ceil(log2 L), and the schedule is polynomial in L.
Public Euler exponents have L=O(n) for n field bits.  Peak workspace is
O(n log n), including the O(n) native arithmetic scratch.  The endpoint
is computed, used for a phase, then cleared by the same involution.
"""
from __future__ import annotations

from collections import Counter
from functools import lru_cache


def exponent_chain(exponent):
    """Operations after an accumulator starts at base, using a public exponent."""
    if not isinstance(exponent, int) or exponent < 1:
        raise ValueError("A positive public exponent is required")
    result = []
    for bit in bin(exponent)[3:]:
        result.append("square")
        if bit == "1":
            result.append("mul")
    return tuple(result)


@lru_cache(maxsize=None)
def bridge_call_count(length):
    """Exact field calls for a balanced clean-endpoint bridge."""
    if length < 0:
        raise ValueError("Negative chain length")
    if length == 0:
        return 0
    if length == 1:
        return 1
    left = length//2
    return 2*bridge_call_count(left)+bridge_call_count(length-left)


def bridge_depth(length):
    """Maximum simultaneously allocated midpoint registers, excluding endpoint."""
    if length < 0:
        raise ValueError("Negative chain length")
    return 0 if length <= 1 else (length-1).bit_length()


def bridge_operation_counts(steps):
    """Count the actual leaf operations without constructing a gate list."""
    steps = tuple(steps)
    def visit(first, count):
        if count == 0:
            return Counter()
        if count == 1:
            return Counter({steps[first]: 1})
        half = count//2
        left = visit(first, half)
        right = visit(first+half, count-half)
        return left+left+right
    return dict(visit(0, len(steps)))


def power_bridge(circuit, p, base, source, target, steps, start=0, length=None):
    """XOR a chain segment into target; preserve source/base and clear scratch.

    A segment may start at a checkpoint value. ``steps[j]=='mul'`` always
    means multiplying the current accumulator by the permanent base.
    The endpoint may start with any binary contents because it is used
    solely as an XOR target. Source and base hold canonical field values.
    """
    steps = tuple(steps)
    length = len(steps)-start if length is None else length
    if start < 0 or length < 0 or start+length > len(steps):
        raise ValueError("Invalid exponent-chain segment")
    n = p.bit_length()
    if any(len(reg) != n for reg in (base, source, target)):
        raise ValueError("Field register width mismatch")
    if set(target)&(set(base)|set(source)):
        raise ValueError("Bridge endpoint overlaps an input")
    if length == 0:
        circuit.copy(source, target)
        return
    if length == 1:
        op = steps[start]
        if op == "square":
            circuit.oracle("square", p, [source], target)
        elif op == "mul":
            if tuple(source) == tuple(base):
                circuit.oracle("square", p, [source], target)
            else:
                circuit.oracle("mul", p, [source, base], target)
        else:
            raise ValueError("Unknown exponent-chain operation")
        return
    half = length//2
    midpoint = circuit.allocate(n, "Euler midpoint checkpoint")
    power_bridge(circuit, p, base, source, midpoint, steps, start, half)
    power_bridge(circuit, p, base, midpoint, target, steps, start+half, length-half)
    power_bridge(circuit, p, base, source, midpoint, steps, start, half)
    circuit.free(midpoint)


def _euler_phase(circuit, p, base, guard_nonzero=None):
    """Apply the negative-Legendre phase with optional finite-point guard."""
    steps = exponent_chain((p-1)//2)
    n = p.bit_length()
    if steps:
        endpoint = circuit.allocate(n, "Euler endpoint")
        power_bridge(circuit, p, base, base, endpoint, steps)
    else:
        endpoint = base
    # For canonical x in F_p, Euler(x) belongs to {0,1,p-1}. Since p>3,
    # its top bit is exactly [Euler(x)==p-1].
    sign = endpoint[-1]
    circuit.z(sign)
    if guard_nonzero is not None:
        # Cancel the Y sign on the infinity branch Z==0. This handles
        # arbitrary nonzero projective scales of (0,1,0).
        circuit.phase_pattern([(sign, 1)]+[(wire, 0) for wire in guard_nonzero])
    if steps:
        power_bridge(circuit, p, base, base, endpoint, steps)
        circuit.free(endpoint)


def checkpoint_phase(circuit, curve, point, kind):
    """Apply a complete product/split phase readout and return no output wires.

    ``point`` is the retained projective triple; its source wires survive
    unchanged. The caller includes them and the scalar registers in peak
    accounting. This routine allocates and clears every additional wire.
    """
    p = curve.p
    if p <= 3 or p % 4 != 3:
        raise ValueError("This balanced Legendre phase requires p>3 and p==3 mod4")
    n = p.bit_length()
    if len(point) != 3 or len(point[0]) not in (0,n) or any(len(reg) != n for reg in point[1:]):
        raise ValueError("Expected n-bit Y,Z and an optional n-bit X register")
    if kind not in ("legendre_product", "legendre_split"):
        raise ValueError("Checkpoint readout supports product or split phase")
    previous_context = circuit.context
    circuit.context = "checkpoint "+kind
    _, y, z = point
    if kind == "legendre_product":
        product = circuit.allocate(n, "projective YZ product")
        circuit.oracle("mul", p, [y, z], product)
        _euler_phase(circuit, p, product)
        circuit.oracle("mul", p, [y, z], product)
        circuit.free(product)
    else:
        _euler_phase(circuit, p, y, guard_nonzero=z)
        _euler_phase(circuit, p, z)
    circuit.context = previous_context
    return []


def checkpoint_readout_statistics(p, kind):
    """Polynomial schedule costs and a conservative, scratch-inclusive bound.

    The bound counts existing X,Y,Z registers. It uses the substrate's
    verified square scratch 6n+3, which dominates multiply scratch 5n+3.
    Exact peaks and gate totals come from the emitted circuit profile.
    """
    if p <= 3 or p % 4 != 3:
        raise ValueError("This phase requires p>3 and p==3 mod4")
    if kind not in ("legendre_product", "legendre_split"):
        raise ValueError("Unknown phase kind")
    n = p.bit_length()
    steps = exponent_chain((p-1)//2)
    depth = bridge_depth(len(steps))
    counts = bridge_operation_counts(steps)
    multiplier = 2 if kind == "legendre_product" else 4
    field_counts = {op: multiplier*count for op, count in counts.items()}
    if kind == "legendre_product":
        field_counts["mul"] = field_counts.get("mul", 0)+2
    endpoint_fields = 1 if steps else 0
    product_fields = int(kind == "legendre_product")
    extra_bound = (product_fields+endpoint_fields+depth)*n+6*n+3
    if kind == "legendre_split":
        # The guarded phase can need n-1 clean multicontrol wires.
        extra_bound = max(extra_bound, endpoint_fields*n+max(0, n-1))
    return {"p": p, "field_bits": n, "kind": kind,
            "public_exponent": (p-1)//2, "chain_length": len(steps),
            "chain": list(steps), "midpoint_checkpoint_registers": depth,
            "bridge_field_calls": bridge_call_count(len(steps)),
            "complete_readout_field_calls": sum(field_counts.values()),
            "complete_readout_field_call_counts": field_counts,
            "peak_qubits_upper_bound_including_point": 3*n+extra_bound,
            "workspace_class": "O(n log n) with polynomial public recomputation schedule",
            "schedule_generation": "O(L^log2(3)) emitted field calls for L=O(n)",
            "arithmetic_scratch_bound": "6n+3 from the native square macro"}


def profile_checkpoint_phase(curve, kind):
    """Compile through the real allocator, including all macro scratch."""
    from circuit import Circuit
    circuit = Circuit()
    n = curve.p.bit_length()
    point = tuple(circuit.allocate(n, name) for name in ("X", "Y", "Z"))
    checkpoint_phase(circuit, curve, point, kind)
    if len(circuit.live) != 3*n:
        raise AssertionError("Checkpoint phase left live scratch")
    statistics = checkpoint_readout_statistics(curve.p, kind)
    if circuit.peak > statistics["peak_qubits_upper_bound_including_point"]:
        raise AssertionError("Native peak exceeded the proved bound")
    return {"peak_qubits": circuit.peak, "extra_qubits": circuit.peak-3*n,
            "output_qubits": 0, "gates": dict(circuit.gates),
            "gate_count": sum(circuit.gates.values()), "policy": "checkpoint",
            "peak_event": circuit.peak_events[-1], "schedule": statistics}


def run_checkpoint_readout_study():
    """Gate-level bit-sliced verification on all gauges of four tiny curves."""
    from circuit import Circuit
    from projective_phase import CURVES, Curve, point_phase, projective
    curves = [*CURVES, Curve(31, 1, 23, (1, 5), 29)]
    rows = []
    verified = 0
    for curve in curves:
        p = curve.p
        cases = [(point, projective(point, gauge, p))
                 for point in curve.subgroup() for gauge in range(1, p)]
        for kind in ("legendre_product", "legendre_split"):
            circuit = Circuit(len(cases))
            n = p.bit_length()
            registers = tuple(circuit.allocate(n, name) for name in ("X", "Y", "Z"))
            for coordinate, wires in enumerate(registers):
                circuit.set_input(wires, [xyz[coordinate] for _, xyz in cases])
            input_live = set(circuit.live)
            checkpoint_phase(circuit, curve, registers, kind)
            if set(circuit.live) != input_live:
                raise AssertionError("Scratch remained allocated")
            for coordinate, wires in enumerate(registers):
                if circuit.read(wires) != [xyz[coordinate] for _, xyz in cases]:
                    raise AssertionError("A projective input changed")
            actual = [-1 if (circuit.phase >> i)&1 else 1 for i in range(len(cases))]
            expected = [point_phase(curve, point) for point, _ in cases]
            if actual != expected:
                raise AssertionError("Checkpoint native phase differs from affine predicate")
            if any(value for wire, value in enumerate(circuit.values) if wire not in input_live):
                raise AssertionError("A released scratch wire is nonzero")
            verified += len(cases)
            profile = profile_checkpoint_phase(curve, kind)
            if profile["peak_qubits"] != circuit.peak or profile["gates"] != dict(circuit.gates):
                raise AssertionError("Resource profile differs from native replay")
            rows.append({"p": p, "q": curve.q, "kind": kind,
                         "basis_cases": len(cases), **profile})
    return {"status": "PASS", "native_phase_basis_cases": verified,
            "rows": rows, "qpu_seconds": 0,
            "scope": "Every gauge of every subgroup point; product and guarded split; inputs and all scratch restored"}


if __name__ == "__main__":
    import json
    print(json.dumps(run_checkpoint_readout_study(), indent=2, sort_keys=True))
