"""Explicit clean reversible arithmetic for TGB-04.

Only X, CX and CCX gates are emitted. Field oracles XOR a reduced result into
an arbitrary target while preserving their inputs and restoring every scratch
wire to zero. The substrate is intentionally conservative: a full schoolbook
product and quotient flags remain live until Bennett cleanup.

The ripple adder uses the Cuccaro majority/unmajority construction; see
https://arxiv.org/abs/quant-ph/0410184 . Gate counts refer to the circuit here,
without architecture-dependent routing or fault-tolerant decomposition.
"""

from __future__ import annotations

from collections import Counter
from dataclasses import dataclass
from functools import lru_cache
import random
from typing import Iterable, Sequence


@dataclass(frozen=True)
class Gate:
    controls: tuple[int, ...]
    target: int

    def __post_init__(self) -> None:
        if len(self.controls) > 2:
            raise ValueError("The native substrate accepts at most two controls")
        if len(set((*self.controls, self.target))) != len(self.controls) + 1:
            raise ValueError("A gate repeats a wire")

    @property
    def name(self) -> str:
        return ("X", "CX", "CCX")[len(self.controls)]

    def remap(self, mapping: Sequence[int]) -> "Gate":
        return Gate(tuple(mapping[i] for i in self.controls), mapping[self.target])


class Builder:
    def __init__(self) -> None:
        self.labels: list[str] = []
        self.gates: list[Gate] = []

    def register(self, name: str, size: int) -> tuple[int, ...]:
        start = len(self.labels)
        self.labels.extend(f"{name}[{i}]" for i in range(size))
        return tuple(range(start, start + size))

    def x(self, target: int) -> None:
        self.gates.append(Gate((), target))

    def cx(self, control: int, target: int) -> None:
        self.gates.append(Gate((control,), target))

    def ccx(self, a: int, b: int, target: int) -> None:
        self.gates.append(Gate((a, b), target))

    def append(self, gates: Iterable[Gate], inverse: bool = False) -> None:
        seq = list(gates)
        self.gates.extend(reversed(seq) if inverse else seq)


def ripple_add(a: Sequence[int], b: Sequence[int], carry: int,
               carry_out: int | None = None) -> tuple[Gate, ...]:
    """b += a modulo 2**len(a), optional XOR carry out, carry starts zero.

    a and the carry wire are restored. carry_out is allowed an arbitrary
    starting bit; it receives XOR with the arithmetic overflow.
    """
    if len(a) != len(b) or not a:
        raise ValueError("Adder register widths must agree and be positive")
    wires = [*a, *b, carry] + ([] if carry_out is None else [carry_out])
    if len(wires) != len(set(wires)):
        raise ValueError("Adder registers must be disjoint")
    gates: list[Gate] = []
    for i in range(len(a)):
        c = carry if i == 0 else a[i - 1]
        gates.extend((Gate((a[i],), b[i]), Gate((a[i],), c),
                      Gate((b[i], c), a[i])))
    if carry_out is not None:
        gates.append(Gate((a[-1],), carry_out))
    for i in reversed(range(len(a))):
        c = carry if i == 0 else a[i - 1]
        gates.extend((Gate((b[i], c), a[i]), Gate((a[i],), c),
                      Gate((c,), b[i])))
    return tuple(gates)


def with_control(gates: Sequence[Gate], control: int,
                 clean_scratch: int) -> tuple[Gate, ...]:
    """Add one control to a native circuit, decomposing C3X with one clean bit."""
    out: list[Gate] = []
    for gate in gates:
        if control in (*gate.controls, gate.target):
            raise ValueError("External control overlaps the controlled circuit")
        if clean_scratch in (*gate.controls, gate.target, control):
            raise ValueError("Control scratch overlaps gate wires")
        controls = (control, *gate.controls)
        if len(controls) <= 2:
            out.append(Gate(controls, gate.target))
        else:
            x, y, z = controls
            out.extend((Gate((x, y), clean_scratch),
                        Gate((clean_scratch, z), gate.target),
                        Gate((x, y), clean_scratch)))
    return tuple(out)


def _constant(builder: Builder, register: Sequence[int], value: int) -> None:
    for i, wire in enumerate(register):
        if value >> i & 1:
            builder.x(wire)


def _copy(builder: Builder, source: Sequence[int], target: Sequence[int]) -> None:
    if len(source) != len(target):
        raise ValueError("Copy widths differ")
    for x, y in zip(source, target):
        builder.cx(x, y)


def _reduce(builder: Builder, product: Sequence[int], constant: Sequence[int],
            quotient: Sequence[int], carry: int, control_scratch: int,
            modulus: int) -> None:
    """Restoring division: product -> product mod modulus, retain quotient.

    constant, carry and control_scratch are clean at return. quotient starts
    zero and records the subtraction decisions. Running the emitted circuit
    backwards restores product and clears the quotient.
    """
    width = len(product)
    top = width - modulus.bit_length()
    if len(constant) != width or len(quotient) != top + 1:
        raise ValueError("Incorrect reducer workspace")
    modulus_mask = (1 << width) - 1
    for k in reversed(range(top + 1)):
        value = modulus << k
        minus_value = (-value) & modulus_mask
        _constant(builder, constant, minus_value)
        # The overflow of product + (2**width-value) is product >= value.
        builder.append(ripple_add(constant, product, carry, quotient[k]))
        builder.append(ripple_add(constant, product, carry), inverse=True)
        # Conditional subtraction retains its decision for later cleanup.
        builder.append(with_control(ripple_add(constant, product, carry),
                                    quotient[k], control_scratch))
        _constant(builder, constant, minus_value)


@dataclass(frozen=True)
class ArithmeticOracle:
    operation: str
    modulus: int
    n: int
    constant: int | None
    inputs: tuple[tuple[int, ...], ...]
    target: tuple[int, ...]
    scratch: tuple[int, ...]
    labels: tuple[str, ...]
    gates: tuple[Gate, ...]

    @property
    def width(self) -> int:
        return len(self.labels)

    @property
    def scratch_qubits(self) -> int:
        return len(self.scratch)

    def resources(self) -> dict:
        counts = Counter(g.name for g in self.gates)
        # An explicit greedy ASAP depth on this gate sequence. This is a gate
        # dependency depth without routing or ancilla measurement.
        last = [0] * self.width
        for g in self.gates:
            support = (*g.controls, g.target)
            step = 1 + max(last[w] for w in support)
            for w in support:
                last[w] = step
        return {
            "operation": self.operation, "modulus": self.modulus,
            "field_bits": self.n, "constant": self.constant,
            "input_registers": len(self.inputs),
            "input_qubits": sum(map(len, self.inputs)),
            "target_qubits": self.n, "scratch_qubits": self.scratch_qubits,
            "total_qubits": self.width,
            "gates": {name: counts[name] for name in ("X", "CX", "CCX")},
            "gate_count": len(self.gates), "asap_depth": max(last, default=0),
            "gate_set": ["X", "CX", "CCX"],
            "cleanup": "every scratch bit returns to zero",
            "logical_routing": "all-to-all gate support; no routing charged",
        }

    def expected(self, values: Sequence[int]) -> int:
        p = self.modulus
        if self.operation == "add": return (values[0] + values[1]) % p
        if self.operation == "sub": return (values[0] - values[1]) % p
        if self.operation == "mul": return values[0] * values[1] % p
        if self.operation == "square": return values[0] ** 2 % p
        if self.operation == "scale": return values[0] * int(self.constant) % p
        if self.operation == "offset": return (values[0] + int(self.constant)) % p
        if self.operation == "neg": return -values[0] % p
        if self.operation == "copy": return values[0]
        raise ValueError(self.operation)

    def initial_state(self, values: Sequence[int], target: int = 0) -> int:
        if len(values) != len(self.inputs):
            raise ValueError("Wrong number of inputs")
        state = 0
        for register, value in zip(self.inputs, values):
            if not 0 <= value < self.modulus:
                raise ValueError("Inputs must be canonical field residues")
            state = write_register(state, register, value)
        return write_register(state, self.target, target)

    def run(self, values: Sequence[int], target: int = 0) -> tuple[int, bool]:
        initial = self.initial_state(values, target)
        final = apply_gates(initial, self.gates)
        unchanged = all(read_register(final, r) == v
                        for r, v in zip(self.inputs, values))
        clean = unchanged and all(not (final >> w & 1) for w in self.scratch)
        return read_register(final, self.target), clean


def read_register(state: int, register: Sequence[int]) -> int:
    return sum(((state >> w) & 1) << i for i, w in enumerate(register))


def write_register(state: int, register: Sequence[int], value: int) -> int:
    if value < 0 or value >= 1 << len(register):
        raise ValueError("Register value outside its binary range")
    for i, w in enumerate(register):
        state = (state & ~(1 << w)) | (((value >> i) & 1) << w)
    return state


def apply_gates(state: int, gates: Iterable[Gate]) -> int:
    for gate in gates:
        if all(state >> c & 1 for c in gate.controls):
            state ^= 1 << gate.target
    return state


def apply_gates_batch(states: Sequence[int], gates: Iterable[Gate],
                      width: int | None = None) -> list[int]:
    """Exact bit-sliced basis replay with one Python integer per wire column."""
    if not states:
        return []
    seq = tuple(gates)
    inferred = max((max((*g.controls, g.target)) + 1 for g in seq), default=0)
    width = max(inferred, max(s.bit_length() for s in states)) if width is None else width
    if width < inferred or any(s < 0 or s >> width for s in states):
        raise ValueError("Batch state lies outside declared width")
    planes = [sum(((state >> w) & 1) << i for i, state in enumerate(states))
              for w in range(width)]
    all_cases = (1 << len(states)) - 1
    for gate in seq:
        toggles = all_cases
        for c in gate.controls:
            toggles &= planes[c]
        planes[gate.target] ^= toggles
    return [sum(((plane >> i) & 1) << w for w, plane in enumerate(planes))
            for i in range(len(states))]


@lru_cache(maxsize=None)
def compile_oracle(operation: str, modulus: int,
                   constant: int | None = None) -> ArithmeticOracle:
    """Compile a field XOR oracle with polynomial public preprocessing.

    add/sub/mul accept two disjoint field registers. square handles an aliased
    pair by coherently copying its source to an internal clean register; that
    copy is included in its scratch count. scale, offset, neg and copy are unary.

    For all supported operations the target starts arbitrarily and receives
    XOR of the reduced result. The canonical input domain is 0 <= value < p.
    The gate list is a permutation on every binary assignment, including the
    declared scratch-zero domain and its complement.
    """
    if modulus < 3 or modulus % 2 == 0:
        raise ValueError("Use an odd modulus at least three")
    if operation not in {"add", "sub", "mul", "square", "scale", "offset", "neg", "copy"}:
        raise ValueError(operation)
    if operation in {"scale", "offset"} and constant is None:
        raise ValueError(f"{operation} requires a public constant")
    n = modulus.bit_length()
    if operation in {"scale", "offset"}: constant = int(constant) % modulus
    kernel = operation
    if operation == "scale":
        if constant == 0: kernel = "zero"
        elif constant == 1: kernel = "copy"
        elif constant == modulus - 1: kernel = "neg"
    if operation == "offset" and constant == 0:
        kernel = "copy"
    builder = Builder()
    a = builder.register("a", n)
    b = builder.register("b", n) if operation in {"add", "sub", "mul"} else None
    inputs = (a, b) if b is not None else (a,)
    target = builder.register("target", n)
    scratch_start = len(builder.labels)
    if kernel in {"copy", "zero"}:
        if kernel == "copy": _copy(builder, a, target)
        return ArithmeticOracle(operation, modulus, n, constant, inputs, target,
                                (), tuple(builder.labels), tuple(builder.gates))
    product_width = 2 * n if kernel in {"mul", "square"} else n + 1
    if kernel == "scale":
        product_width = max(n, ((modulus - 1) * int(constant)).bit_length())
    product = builder.register("product", product_width)
    constreg = builder.register("constant", product_width)
    quotient = builder.register("quotient", product_width - n + 1)
    carry = builder.register("carry", 1)[0]
    control_scratch = builder.register("control_scratch", 1)[0]
    aliased_copy = builder.register("square_copy", n) if operation == "square" else None
    if aliased_copy is not None:
        _copy(builder, a, aliased_copy)
        b = aliased_copy
    start_compute = 0
    if kernel in {"mul", "square", "scale"}:
        # The constant register is clean throughout multiplication. Its first
        # padding bits provide distinct zeros around shifted source a.
        padding = constreg[:product_width - n]
        shifts = range(int(constant).bit_length()) if kernel == "scale" else range(n)
        for shift in shifts:
            if kernel == "scale" and not (int(constant) >> shift & 1):
                continue
            padded_a = (*padding[:shift], *a, *padding[shift:])
            add = ripple_add(padded_a, product, carry)
            if kernel == "scale":
                builder.append(add)
            else:
                assert b is not None
                builder.append(with_control(add, b[shift], control_scratch))
    elif kernel == "add":
        assert b is not None
        _copy(builder, b, product[:n])
        builder.append(ripple_add((*a, constreg[0]), product, carry))
    elif kernel == "sub":
        assert b is not None
        _copy(builder, a, product[:n])
        _constant(builder, constreg, modulus)
        builder.append(ripple_add(constreg, product, carry))
        _constant(builder, constreg, modulus)
        builder.append(ripple_add((*b, constreg[0]), product, carry), inverse=True)
    elif kernel == "neg":
        _constant(builder, product, modulus)
        builder.append(ripple_add((*a, constreg[0]), product, carry), inverse=True)
    elif kernel == "offset":
        _copy(builder, a, product[:n])
        _constant(builder, constreg, int(constant))
        builder.append(ripple_add(constreg, product, carry))
        _constant(builder, constreg, int(constant))
    _reduce(builder, product, constreg, quotient, carry, control_scratch, modulus)
    computation = tuple(builder.gates[start_compute:])
    _copy(builder, product[:n], target)
    builder.append(computation, inverse=True)
    return ArithmeticOracle(operation, modulus, n, constant, inputs, target,
                            tuple(range(scratch_start, len(builder.labels))),
                            tuple(builder.labels), tuple(builder.gates))


def remap_oracle(oracle: ArithmeticOracle, inputs: Sequence[Sequence[int]],
                 target: Sequence[int], scratch: Sequence[int]) -> tuple[Gate, ...]:
    """Attach a compiled macro to externally allocated, disjoint wires."""
    if len(inputs) != len(oracle.inputs) or len(target) != oracle.n:
        raise ValueError("Oracle attachment has incompatible register widths")
    if len(scratch) < oracle.scratch_qubits:
        raise ValueError("Insufficient clean arithmetic scratch")
    mapping = [-1] * oracle.width
    for old, new in zip(oracle.inputs, inputs):
        if len(old) != len(new): raise ValueError("Input width mismatch")
        for x, y in zip(old, new): mapping[x] = y
    for old, new in ((oracle.target, target), (oracle.scratch, scratch)):
        for x, y in zip(old, new): mapping[x] = y
    if len(set(mapping)) != len(mapping) or min(mapping) < 0:
        raise ValueError("Oracle attachment repeats or omits a wire; use square for alias")
    return tuple(g.remap(mapping) for g in oracle.gates)


def resource_suite(moduli: Sequence[int] = (5, 7, 11, 19, 31, 61, 127, 251)) -> list[dict]:
    return [compile_oracle(op, p, 3 if op in {"scale", "offset"} else None).resources()
            for p in moduli for op in ("add", "sub", "mul", "square", "scale", "offset", "neg")]


def verification_suite() -> dict:
    """Independent integer-oracle checks of emitted gates and clean workspace."""
    rng = random.Random(20261211)
    checks = 0
    native_gates_replayed = 0
    exhaustive_moduli = (3, 5, 7, 11)
    sampled_moduli = (19, 31, 61, 127, 251)
    for p in (*exhaustive_moduli, *sampled_moduli):
        for op in ("add", "sub", "mul", "square", "scale", "offset", "neg", "copy"):
            oracle = compile_oracle(op, p, 3 if op in {"scale", "offset"} else None)
            if p in exhaustive_moduli:
                cases = ([(a, b) for a in range(p) for b in range(p)]
                         if len(oracle.inputs) == 2 else [(a,) for a in range(p)])
            else:
                arity = len(oracle.inputs)
                cases = [tuple(rng.randrange(p) for _ in range(arity)) for _ in range(32)]
                cases += [tuple([v] * arity) for v in (0, 1, p - 1)]
            for values in cases:
                target = rng.randrange(1 << oracle.n)
                got, clean = oracle.run(values, target)
                if not clean or got != target ^ oracle.expected(values):
                    raise AssertionError((op, p, values, target, got, clean))
                checks += 1
                native_gates_replayed += len(oracle.gates)
    return {
        "status": "PASS", "native_basis_checks": checks,
        "native_gates_replayed": native_gates_replayed,
        "exhaustive_canonical_moduli": list(exhaustive_moduli),
        "sampled_canonical_moduli": list(sampled_moduli),
        "largest_field_bits": 8, "gate_set": ["X", "CX", "CCX"],
        "arbitrary_xor_targets_checked": True,
        "input_preservation_checked": True, "all_scratch_cleanup_checked": True,
        "preprocessing": "polynomial schoolbook arithmetic, no curve or discrete-log table",
    }


if __name__ == "__main__":
    import json
    print(json.dumps({"verification": verification_suite(), "resources": resource_suite()},
                     indent=2, sort_keys=True))
