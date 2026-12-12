"""Canonical modular translations. All public constants are reduced at compile time."""
from __future__ import annotations

from collections import Counter
from dataclasses import dataclass
from functools import cached_property, lru_cache

from adder_seed import compile_modular_adder
from arithmetic import Builder, Gate, _reduce, ripple_add, with_control


@dataclass(frozen=True)
class Translation:
    p: int
    coefficient: int | None
    inputs: tuple[tuple[int, ...], ...]
    target: tuple[int, ...]
    labels: tuple[str, ...]
    gates: tuple[Gate, ...]
    # Exclusive end of compute. The final compute_len gates are its inverse.
    compute_len: int
    product: tuple[int, ...]
    quotient: tuple[int, ...]
    adder_pool: tuple[int, ...]

    @property
    def scratch(self):
        return tuple(range(self.target[-1] + 1, len(self.labels)))

    @cached_property
    def counts(self):
        return Counter(g.name for g in self.gates)

    def sequence(self, subtract=False):
        return reversed(self.gates) if subtract else iter(self.gates)

    def ports(self, inputs, target):
        if (len(inputs) != len(self.inputs)
                or any(len(r) != len(self.target) for r in (*inputs, target))):
            raise ValueError("Register width or arity mismatch")
        wires = tuple(w for reg in (*inputs, target) for w in reg)
        if len(set(wires)) != len(wires) or min(wires) < 0:
            raise ValueError("Disjoint registers required, including multiplicands")
        return wires

    def layout(self, inputs, target, scratch):
        wires = (*self.ports(inputs, target), *scratch)
        if len(wires) != len(self.labels) or min(wires) < 0 or len(set(wires)) != len(wires):
            raise ValueError("Invalid scratch width or overlap")
        return wires


def compile_mac(p: int, coefficient: int | None = None) -> Translation:
    """None means two disjoint multiplicands. An integer selects public scaling."""
    if p < 3 or p % 2 == 0:
        raise ValueError("Expected odd modulus >= 3")
    return _compile(p, None if coefficient is None else coefficient % p)


@lru_cache(maxsize=128)
def _compile(p, c):
    n = p.bit_length()
    builder = Builder()
    a = builder.register("a", n)
    inputs = (a, builder.register("b", n)) if c is None else (a,)
    target = builder.register("target", n)
    product = quotient = pool = ()
    prefix = ()
    source = a
    if c not in (0, 1, p - 1):
        w = 2*n if c is None else ((p - 1)*c).bit_length()
        product = builder.register("product", w)
        quotient = builder.register("quotient", w - n + 1)
        const = builder.register("constant", w)
        carry, = builder.register("carry", 1)
        aux, = builder.register("controlled CCX scratch", 1)
        padding = const[:w - n]
        for j in range(n if c is None else c.bit_length()):
            if c is not None and not (c >> j & 1):
                continue
            shifted = (*padding[:j], *a, *padding[j:])
            add = ripple_add(shifted, product, carry)
            builder.append(with_control(add, inputs[1][j], aux) if c is None else add)
        _reduce(builder, product, const, quotient, carry, aux, p)
        prefix = tuple(builder.gates)
        source = product[:n]
        # Only these wires have been restored. Never borrow high product bits.
        pool = (*const, carry, aux)
    if c != 0:
        adder = compile_modular_adder(p)
        extra = max(0, n + 5 - len(pool))
        pool = (*pool, *builder.register("adder extension", extra))[:n + 5]
        mapping = (*source, *target, *pool)
        builder.append((g.remap(mapping) for g in adder["gates"]), inverse=c == p-1)
        builder.append(prefix, inverse=True)
    return Translation(p, c, inputs, target, tuple(builder.labels), tuple(builder.gates),
                       len(prefix), product, quotient, pool)


def apply_translation(circuit, op, inputs, target, subtract=False):
    """Attach a translation to a TGB-04 allocator. Use the same gates for replay."""
    # Validate the live ports before allocating even for an identity.
    ports = op.ports(inputs, target)
    if not set(ports) <= circuit.live:
        raise ValueError("Unallocated translation port")
    scratch = circuit.allocate(len(op.scratch), "canonical translation scratch")
    mapping = op.layout(inputs, target, scratch)
    circuit.gates.update(op.counts)
    if circuit.examples:
        values = circuit.values
        for gate in op.sequence(subtract):
            cs = gate.controls
            flip = values[mapping[cs[0]]] if cs else circuit.all_ones
            if len(cs) == 2:
                flip &= values[mapping[cs[1]]]
            values[mapping[gate.target]] ^= flip
    circuit.free(scratch)
