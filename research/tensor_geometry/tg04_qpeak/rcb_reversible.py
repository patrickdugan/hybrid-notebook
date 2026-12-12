"""Clean reversible projective addition following CFS Algorithm 1.

Primary author paper: https://opencryptology.org/2026/280.pdf, Algorithm 1.
The eight named temporary field registers are reused explicitly. Arithmetic
updates are lowered to the existing polynomial X/CX/CCX XOR kernels. Every
temporary and every lower-level arithmetic scratch wire is charged by Circuit.

``rcb_step`` computes a fresh point target on a forward call and erases it on
an inverse call. The whole macro is invertible; its target is not an XOR
oracle. Source point, scalar control and public parameters are preserved.
"""

from __future__ import annotations

from dataclasses import dataclass
from functools import lru_cache


def _disjoint(*registers):
    wires = [wire for reg in registers for wire in reg]
    if len(wires) != len(set(wires)):
        raise ValueError("In-place arithmetic requires disjoint registers")


def _swap(circuit, left, right):
    if len(left) != len(right):
        raise ValueError("Swap width mismatch")
    for a, b in zip(left, right):
        circuit.native((a,), b)
        circuit.native((b,), a)
        circuit.native((a,), b)


def inplace_add(circuit, p, source, target, subtract=False):
    """target += source mod p, with source preserved and scratch cleared."""
    _disjoint(source, target)
    n = p.bit_length()
    if len(source) != n or len(target) != n:
        raise ValueError("Field width mismatch")
    temp = circuit.allocate(n, "inplace field result")
    if subtract:
        circuit.oracle("sub", p, [target, source], temp)
    else:
        circuit.oracle("add", p, [source, target], temp)
    _swap(circuit, target, temp)
    if subtract:
        circuit.oracle("add", p, [source, target], temp)
    else:
        circuit.oracle("sub", p, [target, source], temp)
    circuit.free(temp)


def inplace_scale_add(circuit, p, source, target, coefficient, subtract=False):
    """target += coefficient*source mod p, with a public coefficient."""
    coefficient %= p
    if coefficient == 0:
        return
    if coefficient == 1:
        inplace_add(circuit, p, source, target, subtract)
        return
    if coefficient == p - 1:
        inplace_add(circuit, p, source, target, not subtract)
        return
    _disjoint(source, target)
    product = circuit.allocate(p.bit_length(), "scale-add product")
    circuit.oracle("scale", p, [source], product, coefficient)
    inplace_add(circuit, p, product, target, subtract)
    circuit.oracle("scale", p, [source], product, coefficient)
    circuit.free(product)


def inplace_multiply_add(circuit, p, left, right, target, subtract=False):
    """target += left*right mod p; aliased multiplicands use square."""
    if tuple(left) == tuple(right):
        _disjoint(left, target)
        operation, inputs = "square", [left]
    else:
        _disjoint(left, right, target)
        operation, inputs = "mul", [left, right]
    product = circuit.allocate(p.bit_length(), "multiply-add product")
    circuit.oracle(operation, p, inputs, product)
    inplace_add(circuit, p, product, target, subtract)
    circuit.oracle(operation, p, inputs, product)
    circuit.free(product)


@dataclass(frozen=True)
class Update:
    kind: str
    target: str
    args: tuple[str, ...]
    coefficient: int = 1
    sign: int = 1
    output: bool = False

    def inverse(self):
        if self.kind.startswith("xor_"):
            return self
        return Update(self.kind, self.target, self.args,
                      self.coefficient, -self.sign, self.output)


@lru_cache(maxsize=None)
def addition_schedule(a, b, p):
    """Algorithm 1 plus its prescribed cleanup, with fresh writes specialized.

    The coefficient values are public. Modular reductions of temporary input
    sums preserve the polynomial addition formulas over the field.
    """
    a %= p
    b3 = 3 * b % p
    forward = []

    def emit(kind, target, *args, coefficient=1, sign=1, output=False):
        forward.append(Update(kind, target, args, coefficient, sign, output))

    def sum_product(target, first, first_addend, second, second_addend):
        emit("add", first, first_addend)
        emit("add", second, second_addend)
        emit("xor_mul", target, first, second)
        emit("add", second, second_addend, sign=-1)
        emit("add", first, first_addend, sign=-1)

    emit("xor_mul", "t0", "X1", "X2")
    emit("xor_mul", "t7", "Y1", "Y2")
    emit("xor_mul", "t1", "Z1", "Z2")
    sum_product("t2", "X1", "Y1", "X2", "Y2")
    emit("add", "t2", "t0", sign=-1)
    emit("add", "t2", "t7", sign=-1)
    sum_product("t3", "X1", "Z1", "X2", "Z2")
    emit("add", "t3", "t0", sign=-1)
    emit("add", "t3", "t1", sign=-1)
    sum_product("t4", "Y1", "Z1", "Y2", "Z2")
    emit("add", "t4", "t7", sign=-1)
    emit("add", "t4", "t1", sign=-1)
    emit("xor_scale", "t6", "t3", coefficient=a)
    emit("scale_add", "t6", "t1", coefficient=b3)
    emit("xor_sub", "t5", "t7", "t6")
    emit("add", "t6", "t7")
    emit("xor_mul", "Y3", "t5", "t6", output=True)
    emit("xor_mul", "X3", "t5", "t2", output=True)
    emit("add", "t5", "t6")
    emit("scale_add", "t5", "t7", coefficient=2, sign=-1)
    emit("xor_mul", "t7", "Y1", "Y2")  # t7 returns to zero here.
    emit("xor_scale", "t7", "t3", coefficient=b3)
    emit("xor_scale", "t5", "t0", coefficient=3)  # t5 was cleared above.
    emit("scale_add", "t5", "t1", coefficient=a)
    emit("scale_add", "t0", "t1", coefficient=a, sign=-1)
    emit("scale_add", "t7", "t0", coefficient=a)
    emit("mul_add", "Y3", "t5", "t7", output=True)
    emit("mul_add", "X3", "t4", "t7", sign=-1, output=True)
    emit("xor_mul", "Z3", "t4", "t6", output=True)
    emit("mul_add", "Z3", "t2", "t5", output=True)
    cleanup = [u.inverse() for u in reversed(forward) if not u.output]
    return tuple(forward + cleanup)


def _execute_update(circuit, p, update, env):
    target = env[update.target]
    args = [env[name] for name in update.args]
    if update.kind == "xor_mul":
        if tuple(args[0]) == tuple(args[1]):
            circuit.oracle("square", p, [args[0]], target)
        else:
            circuit.oracle("mul", p, args, target)
    elif update.kind == "xor_scale":
        circuit.oracle("scale", p, args, target, update.coefficient)
    elif update.kind == "xor_sub":
        circuit.oracle("sub", p, args, target)
    elif update.kind == "add":
        inplace_add(circuit, p, args[0], target, update.sign < 0)
    elif update.kind == "scale_add":
        inplace_scale_add(circuit, p, args[0], target,
                          update.coefficient, update.sign < 0)
    elif update.kind == "mul_add":
        inplace_multiply_add(circuit, p, args[0], args[1], target, update.sign < 0)
    else:
        raise ValueError(update.kind)


def rcb_add(circuit, curve, left, right, target, inverse=False,
            coordinates=("X", "Y", "Z")):
    """Preserve two projective inputs; compute or erase a fresh point output.

    Completeness requires the curve conditions of the RCB formula. TGB-04
    uses the declared full odd prime-order curves. The lower-level native
    circuit remains a permutation on all binary states.
    """
    coordinates = tuple(coordinates)
    if not coordinates or len(set(coordinates)) != len(coordinates) or any(c not in {"X", "Y", "Z"} for c in coordinates):
        raise ValueError("Select distinct projective output coordinates")
    n = curve.p.bit_length()
    registers = (*left, *right, *target)
    if len(left) != 3 or len(right) != 3 or len(target) != len(coordinates) or any(len(reg) != n for reg in registers):
        raise ValueError("Complete point inputs and one target per requested coordinate required")
    _disjoint(*registers)
    names = ("X1", "Y1", "Z1", "X2", "Y2", "Z2", *(c + "3" for c in coordinates))
    env = dict(zip(names, registers))
    temporaries = []
    for i in range(8):
        register = circuit.allocate(n, f"CFS temporary t{i}")
        env[f"t{i}"] = register
        temporaries.append(register)
    requested = {c + "3" for c in coordinates}
    schedule = tuple(u for u in addition_schedule(curve.a, curve.b, curve.p)
                     if not u.output or u.target in requested)
    if inverse:
        schedule = tuple(u.inverse() for u in reversed(schedule))
    for update in schedule:
        _execute_update(circuit, curve.p, update, env)
    for register in reversed(temporaries):
        circuit.free(register)


def _select_public_point(circuit, control, target, public_point):
    zero = (0, 1, 0)
    one = zero if public_point is None else (*public_point, 1)
    for reg, z, o in zip(target, zero, one):
        circuit.load_constant(reg, z)
        for bit, wire in enumerate(reg):
            if (z ^ o) >> bit & 1:
                circuit.native((control[0],), wire)


def _select_public_xy(circuit, control, target, public_point):
    for reg, z, o in zip(target, (0, 1), public_point):
        circuit.load_constant(reg, z)
        for bit, wire in enumerate(reg):
            if (z ^ o) >> bit & 1:
                circuit.native((control[0],), wire)


def rcb_step(circuit, curve, constant_point, source, control, target, inverse=False,
             coordinates=("X", "Y", "Z")):
    """Add the public point when control=1, through complete projective add.

    For a nonidentity public point, selected Z is the scalar control with
    n-1 clean high bits. Its low wire is borrowed from the preserved input.
    The selected point then requires 3n-1 additional qubits. Calling with
    inverse=True erases the prior output using the still-present source and
    scalar control. The formula can rescale even the control-zero point.
    """
    if len(control) != 1:
        raise ValueError("One scalar bit controls this step")
    _disjoint(*source, control, *target)
    n = curve.p.bit_length()
    if constant_point is None:
        selected = tuple(circuit.allocate(n, "CFS controlled public point") for _ in range(3))
        _select_public_point(circuit, control, selected, constant_point)
        rcb_add(circuit, curve, source, selected, target, inverse=inverse,
                coordinates=coordinates)
        _select_public_point(circuit, control, selected, constant_point)
        for register in selected:
            circuit.free(register)
    else:
        xy = tuple(circuit.allocate(n, "CFS controlled public point XY") for _ in range(2))
        padding = circuit.allocate(n - 1, "CFS selected Z high bits")
        selected = (*xy, (control[0], *padding))
        _select_public_xy(circuit, control, xy, constant_point)
        # Z2 is read-only at the field-update level. Each native field macro
        # restores its source wires before returning, including this control.
        rcb_add(circuit, curve, source, selected, target, inverse=inverse,
                coordinates=coordinates)
        _select_public_xy(circuit, control, xy, constant_point)
        circuit.free(padding)
        for register in xy:
            circuit.free(register)


def macro_profile(curve, constant_point, coordinates=("X", "Y", "Z")):
    from circuit import Circuit
    c = Circuit()
    n = curve.p.bit_length()
    source = tuple(c.allocate(n, "source point") for _ in range(3))
    control = c.allocate(1, "scalar control")
    target = tuple(c.allocate(n, "target point") for _ in coordinates)
    rcb_step(c, curve, constant_point, source, control, target, coordinates=coordinates)
    return {"peak_qubits": c.peak, "extra_qubits": c.peak - ((3 + len(coordinates)) * n + 1),
            "output_qubits": len(coordinates) * n, "gates": dict(c.gates),
            "gate_count": sum(c.gates.values()), "policy": "cfs",
            "output_coordinates": list(coordinates),
            "peak_event": c.peak_events[-1],
            "arithmetic_contract": "clean native compute with explicit inverse, polynomial public setup"}
