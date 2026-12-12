"""Scoped, single-threaded arithmetic policy for the frozen TGB-04 CPU harness."""
from collections import Counter
from contextlib import contextmanager
from unittest.mock import patch

from clean_mac import apply_translation, compile_mac
from arithmetic import compile_oracle
from circuit import Circuit
import pipeline
import rcb_reversible as cfs


def check_canonical(circuit, reg, p):
    """Bit-sliced unsigned comparison against p on every simulation column."""
    equal = circuit.all_ones
    for j in reversed(range(len(reg))):
        column = circuit.values[reg[j]]
        if p >> j & 1:
            equal &= column
        else:
            if equal & column:
                raise AssertionError((circuit.context, reg, "operand exceeds modulus"))
            equal &= ~column
    if equal:
        raise AssertionError((circuit.context, reg, "operand equals modulus"))


class AuditCircuit(Circuit):
    """Instrument allocations without changing the allocator or the native state."""
    def __init__(self, examples=0, trace=False):
        super().__init__(examples)
        self.trace = trace
        self.active = {}
        self.peak_layouts = []
        self.calls = Counter()
        self.current = None
        self.arithmetic = None

    def allocate(self, n, label):
        wires = super().allocate(n, label)
        if self.trace and wires:
            if self.arithmetic is not None and label in (
                    "field arithmetic scratch", "canonical translation scratch"):
                op = self.arithmetic
                groups = {}
                for local, wire in zip(op.scratch, wires, strict=True):
                    name = op.labels[local].split("[")[0]
                    groups.setdefault(name, []).append(wire)
            else:
                groups = {label: list(wires)}
            self.active[wires] = groups
            if len(self.live) == self.peak:
                if self.peak_layouts and self.peak_layouts[-1]["peak"] < self.peak:
                    self.peak_layouts.clear()
                registers = [g for group in self.active.values() for g in group.items()]
                flat = [w for _, reg in registers for w in reg]
                if len(flat) != self.peak or set(flat) != self.live:
                    raise AssertionError("Incomplete live register trace")
                self.peak_layouts.append({"peak": self.peak, "context": self.context,
                                          "update": self.current, "registers": registers})
        return wires

    def free(self, wires):
        super().free(wires)
        if self.trace and wires:
            del self.active[tuple(wires)]

    def oracle(self, operation, p, inputs, target, constant=None):
        for reg in inputs:
            check_canonical(self, reg, p)
        self.arithmetic = compile_oracle(operation, p, constant)
        super().oracle(operation, p, inputs, target, constant)
        self.arithmetic = None


def fused_update(circuit, p, update, env):
    """Keep the original CFS schedule. Route XOR and translation ports separately."""
    args = tuple(env[name] for name in update.args)
    target = env[update.target]
    kind = update.kind
    xor = kind in ("xor_mul", "xor_scale", "xor_sub")
    if xor:
        constant = update.coefficient if kind == "xor_scale" else None
        op = compile_oracle(kind[4:], p, constant)
    else:
        coefficient = {"mul_add": None, "add": 1, "scale_add": update.coefficient}[kind]
        op = compile_mac(p, coefficient)
    if len(op.scratch) > 5*p.bit_length() + 3:
        raise AssertionError((update, "CFS scratch cap exceeded"))
    audit = isinstance(circuit, AuditCircuit)
    if audit:
        circuit.current = str(update)
        circuit.calls[(kind, len(op.scratch))] += 1
        preserved = tuple(circuit.values[w] for reg in args for w in reg)
        if xor:
            old = tuple(circuit.values[w] for w in target)
        else:
            for reg in (*args, target):
                check_canonical(circuit, reg, p)
            circuit.arithmetic = op
    if xor:
        circuit.oracle(op.operation, p, args, target, op.constant)
    else:
        apply_translation(circuit, op, args, target, update.sign < 0)
    if audit:
        if preserved != tuple(circuit.values[w] for reg in args for w in reg):
            raise AssertionError((update, "source changed"))
        if xor and any(old) and any(circuit.values[w] for w in target):
            raise AssertionError((update, "expected fresh XOR write or matched erase"))
        check_canonical(circuit, target, p)
        circuit.current = circuit.arithmetic = None


@contextmanager
def fused_policy(trace=False):
    """Bind only the update dispatcher and the replay observer, restoring both on exit.

    TGB-04 imports rcb_step locally, so the dispatcher must be bound for both
    profiling and execution. Use one process per independent experiment.
    """
    observed = []

    def allocator(examples=0):
        instance = AuditCircuit(examples, trace and examples > 0)
        if examples:
            observed.append(instance)
        return instance

    with patch.object(cfs, "_execute_update", fused_update), patch.object(pipeline, "Circuit", allocator):
        yield observed
