"""Public RCB arithmetic DAGs and projective Legendre phases.

The builder consumes public curve parameters and P,Q.  Its only point
precomputation is a list of public doubles of length O(log q).  Tables in
``run_phase_study`` are verifier data, never inputs to circuit construction.

All DAG operations are out-of-place field add/sub/mul.  The root scheduler
must charge their reversible implementations and all live source/target
registers.  This module makes no native-gate or peak-qubit claim by itself.
"""
from __future__ import annotations

from dataclasses import dataclass
from fractions import Fraction
from collections import Counter
from typing import Any

import numpy as np


@dataclass(frozen=True)
class Curve:
    p: int
    a: int
    b: int
    generator: tuple[int, int]
    q: int

    def on_curve(self, point):
        return point is None or (point[1]**2-point[0]**3-self.a*point[0]-self.b) % self.p == 0

    def add(self, left, right):
        if left is None:
            return right
        if right is None:
            return left
        x, y = left
        u, v = right
        if x == u and (y+v) % self.p == 0:
            return None
        slope = ((3*x*x+self.a)*pow(2*y, -1, self.p) if left == right
                 else (v-y)*pow(u-x, -1, self.p)) % self.p
        new_x = (slope*slope-x-u) % self.p
        return new_x, (slope*(x-new_x)-y) % self.p

    def multiply(self, scalar, point):
        if scalar < 0:
            point = None if point is None else (point[0], -point[1] % self.p)
            scalar = -scalar
        result = None
        while scalar:
            if scalar & 1:
                result = self.add(result, point)
            point = self.add(point, point)
            scalar >>= 1
        return result

    def points(self):
        return [None]+[(x, y) for x in range(self.p) for y in range(self.p)
                       if self.on_curve((x, y))]

    def subgroup(self):
        return [self.multiply(k, self.generator) for k in range(self.q)]


# Full prime-order curves.  p == 3 mod 4 gives chi(-1) == -1.
CURVES = [Curve(7, 1, 6, (1, 1), 11),
          Curve(7, 0, 3, (1, 2), 13),
          Curve(11, 2, 4, (0, 2), 17)]


# EFD add-2015-rcb, Renes--Costello--Batina Appendix A.1.
# Mutable names here are converted into a fresh SSA name at each assignment.
# Constants A,B3 mean a and 3b.  There are 40 field assignments.
RCB_PROGRAM = (
    ("t0", "mul", "X1", "X2"),
    ("t1", "mul", "Y1", "Y2"),
    ("t2", "mul", "Z1", "Z2"),
    ("t3", "add", "X1", "Y1"),
    ("t4", "add", "X2", "Y2"),
    ("t3", "mul", "t3", "t4"),
    ("t4", "add", "t0", "t1"),
    ("t3", "sub", "t3", "t4"),
    ("t4", "add", "X1", "Z1"),
    ("t5", "add", "X2", "Z2"),
    ("t4", "mul", "t4", "t5"),
    ("t5", "add", "t0", "t2"),
    ("t4", "sub", "t4", "t5"),
    ("t5", "add", "Y1", "Z1"),
    ("X3", "add", "Y2", "Z2"),
    ("t5", "mul", "t5", "X3"),
    ("X3", "add", "t1", "t2"),
    ("t5", "sub", "t5", "X3"),
    ("Z3", "mul", "A", "t4"),
    ("X3", "mul", "B3", "t2"),
    ("Z3", "add", "X3", "Z3"),
    ("X3", "sub", "t1", "Z3"),
    ("Z3", "add", "t1", "Z3"),
    ("Y3", "mul", "X3", "Z3"),
    ("t1", "add", "t0", "t0"),
    ("t1", "add", "t1", "t0"),
    ("t2", "mul", "A", "t2"),
    ("t4", "mul", "B3", "t4"),
    ("t1", "add", "t1", "t2"),
    ("t2", "sub", "t0", "t2"),
    ("t2", "mul", "A", "t2"),
    ("t4", "add", "t4", "t2"),
    ("t0", "mul", "t1", "t4"),
    ("Y3", "add", "Y3", "t0"),
    ("t0", "mul", "t5", "t4"),
    ("X3", "mul", "t3", "X3"),
    ("X3", "sub", "X3", "t0"),
    ("t0", "mul", "t3", "t1"),
    ("Z3", "mul", "t5", "Z3"),
    ("Z3", "add", "Z3", "t0"),
)


def projective(point, scale=1, p=None):
    if point is None:
        xyz = (0, 1, 0)
    else:
        xyz = (*point, 1)
    if p is None:
        return xyz
    if scale % p == 0:
        raise ValueError("Projective gauge must be nonzero")
    return tuple(scale*v % p for v in xyz)


def affine(xyz, p):
    x, y, z = xyz
    if (x % p, y % p, z % p) == (0, 0, 0):
        raise ValueError("All-zero projective coordinates are invalid")
    if z % p == 0:
        if x % p != 0 or y % p == 0:
            raise ValueError("Invalid projective infinity representation")
        return None
    zi = pow(z, -1, p)
    return x*zi % p, y*zi % p


def rcb_add(curve, left, right):
    """Complete on the declared full prime-order curves, with all gauges."""
    values = dict(zip(("X1", "Y1", "Z1", "X2", "Y2", "Z2"), left+right))
    values.update(A=curve.a % curve.p, B3=3*curve.b % curve.p)
    for target, op, left_name, right_name in RCB_PROGRAM:
        x, y = values[left_name], values[right_name]
        value = x+y if op == "add" else x-y if op == "sub" else x*y
        values[target] = value % curve.p
    return tuple(values[v] for v in ("X3", "Y3", "Z3"))


def legendre(value, p):
    """Return -1,0,+1 using public-modulus Euler criterion."""
    value = pow(value % p, (p-1)//2, p)
    return -1 if value == p-1 else value


def point_phase(curve, point):
    """Public affine predicate with infinity phase +1."""
    return 1 if point is None else legendre(point[1], curve.p)


def projective_phase(curve, xyz):
    """phi(Y,Z)=+1 when YZ=0, otherwise chi(YZ)."""
    value = legendre(xyz[1]*xyz[2], curve.p)
    return 1 if value == 0 else value


def split_projective_phase(curve, xyz):
    """Reuse one exponentiation workspace; guard the Y factor at infinity."""
    _, y, z = xyz
    first = 1 if z % curve.p == 0 else (-1 if legendre(y, curve.p) == -1 else 1)
    second = -1 if legendre(z, curve.p) == -1 else 1
    return first*second


class DAG:
    """Small public arithmetic SSA, with only add/sub/mul nodes."""
    def __init__(self, p):
        self.p = p
        self.nodes: list[dict[str, Any]] = []
        self.stage = "point"
        self.folded_operations = 0

    def op(self, operation, left, right):
        if operation not in ("add", "sub", "mul"):
            raise ValueError("Unsupported field operation")
        p = self.p
        if isinstance(left, int):
            left %= p
        if isinstance(right, int):
            right %= p
        if isinstance(left, int) and isinstance(right, int):
            self.folded_operations += 1
            return (left+right if operation == "add" else left-right if operation == "sub" else left*right) % p
        if operation == "mul":
            if left == 0 or right == 0:
                self.folded_operations += 1
                return 0
            if left == 1:
                self.folded_operations += 1
                return right
            if right == 1:
                self.folded_operations += 1
                return left
        if operation == "add":
            if left == 0:
                self.folded_operations += 1
                return right
            if right == 0:
                self.folded_operations += 1
                return left
        if operation == "sub":
            if right == 0:
                self.folded_operations += 1
                return left
            if left == right:
                self.folded_operations += 1
                return 0
        name = f"v{len(self.nodes):05d}"
        self.nodes.append({"name": name, "op": operation, "args": [left, right], "stage": self.stage})
        return name

    def exponent(self, base, exponent):
        if exponent < 0:
            raise ValueError("Use a public nonnegative exponent")
        if exponent == 0:
            return 1
        result = base
        for bit in bin(exponent)[3:]:
            result = self.op("mul", result, result)
            if bit == "1":
                result = self.op("mul", result, base)
        return result

    def add_points(self, curve, left, right):
        values = dict(zip(("X1", "Y1", "Z1", "X2", "Y2", "Z2"), left+right))
        values.update(A=curve.a % curve.p, B3=3*curve.b % curve.p)
        for target, op, x, y in RCB_PROGRAM:
            values[target] = self.op(op, values[x], values[y])
        return tuple(values[v] for v in ("X3", "Y3", "Z3"))


def public_doubles(curve, point, count):
    result = []
    for _ in range(count):
        result.append(point)
        point = curve.add(point, point)
    return result


def _append_readout(dag, point, curve, output):
    dag.stage = "readout"
    x, y, z = point
    phase_terms = []
    if output == "affine":
        zi = dag.exponent(z, curve.p-2)
        outputs = [dag.op("mul", x, zi), dag.op("mul", y, zi)]
    elif output == "compressed":
        zi = dag.exponent(z, curve.p-2)
        affine_x = dag.op("mul", x, zi)
        yz = dag.op("mul", y, z)
        euler = dag.exponent(yz, (curve.p-1)//2)
        # Root epilogue replaces affine_x=0 by p when Z=0 and extracts
        # one bit [euler == p-1].  This gives an injective n+1-bit label.
        outputs = [affine_x, euler]
    elif output == "legendre_product":
        yz = dag.op("mul", y, z)
        euler = dag.exponent(yz, (curve.p-1)//2)
        outputs = [euler]
        phase_terms = [{"value": euler, "equals": curve.p-1, "guard_nonzero": None}]
    elif output == "legendre_split":
        ey = dag.exponent(y, (curve.p-1)//2)
        ez = dag.exponent(z, (curve.p-1)//2)
        outputs = [ey, ez, z]
        phase_terms = [{"value": ey, "equals": curve.p-1, "guard_nonzero": z},
                       {"value": ez, "equals": curve.p-1, "guard_nonzero": None}]
    else:
        raise ValueError("Unknown output contract")
    return outputs, phase_terms


def build_step_dag(curve, constant_point):
    """Clean-XOR macro target for one input-controlled public point addition.

    Input field registers X,Y,Z remain available through uncomputation.
    ``control`` is one quantum bit.  The output is three new field values.
    An external reversible scheduler must compute/copy/uncompute this DAG.
    """
    if not curve.on_curve(constant_point):
        raise ValueError("Public addend is off the curve")
    dag = DAG(curve.p)
    dag.stage = "point_step"
    if constant_point is None:
        selected = (0, 1, 0)
    else:
        selected = (dag.op("mul", "control", constant_point[0]),
                    dag.op("add", 1, dag.op("mul", "control", constant_point[1]-1)),
                    "control")
    outputs = dag.add_points(curve, ("X", "Y", "Z"), selected)
    return {"p": curve.p, "q": curve.q, "a": curve.a, "b": curve.b,
            "nodes": dag.nodes, "inputs": ["X", "Y", "Z", "control"],
            "input_widths": {"X": (curve.p-1).bit_length(), "Y": (curve.p-1).bit_length(),
                             "Z": (curve.p-1).bit_length(), "control": 1},
            "outputs": list(outputs), "point_outputs": list(outputs),
            "phase_terms": [], "output_kind": "projective_step",
            "constant_point": None if constant_point is None else list(constant_point),
            "constant_folded_operations": dag.folded_operations}


def build_readout_dag(curve, output="legendre_product"):
    """Readout DAG consuming an already-computed projective point."""
    if curve.p % 4 != 3 and (output.startswith("legendre") or output == "compressed"):
        raise ValueError("Balanced Legendre-phase theorem requires p == 3 mod 4")
    dag = DAG(curve.p)
    outputs, phase_terms = _append_readout(dag, ("X", "Y", "Z"), curve, output)
    return {"p": curve.p, "q": curve.q, "a": curve.a, "b": curve.b,
            "nodes": dag.nodes, "inputs": ["X", "Y", "Z"],
            "input_widths": {name: (curve.p-1).bit_length() for name in ("X", "Y", "Z")},
            "point_outputs": ["X", "Y", "Z"], "outputs": outputs,
            "phase_terms": phase_terms, "output_kind": output,
            "constant_folded_operations": dag.folded_operations,
            "output_contract": "affine pair uses (0,0) for O; compressed uses x=p for O and bit [Euler(YZ)=p-1]; phase uses phi(O)=+1",
            "compressed_epilogue": {"infinity_guard": "Z", "infinity_x": curve.p,
                                    "sign_equals": curve.p-1,
                                    "retained_output_bits": (curve.p-1).bit_length()+1} if output == "compressed" else None}


def evaluate_field_dag(dag, inputs):
    """Evaluate a step/readout DAG with explicit input values."""
    values = dict(inputs)
    def value(arg):
        return arg if isinstance(arg, int) else values[arg]
    for node in dag["nodes"]:
        x, y = map(value, node["args"])
        op = node["op"]
        if op not in ("add", "sub", "mul"):
            raise ValueError("Unsupported field operation")
        values[node["name"]] = (x+y if op == "add" else x-y if op == "sub" else x*y) % dag["p"]
    phase = 1
    for term in dag["phase_terms"]:
        if value(term["value"]) == term["equals"] and (term["guard_nonzero"] is None or value(term["guard_nonzero"]) != 0):
            phase *= -1
    return {"outputs": [value(arg) for arg in dag["outputs"]], "phase": phase, "values": values}


def build_oracle_dag(curve, public_key, scalar_bits=None, output="legendre_product", first_step_direct=False):
    """Build from public P,Q, using O(n_s) public point precomputation.

    Input bits a0,...,b0,... are little endian. They are Boolean inputs, not
    n-bit quantum field registers; a circuit implementation can address them
    as controls while the field expression interprets their values in F_p.

    Output choices:
      affine: canonical x,y, with (0,0) as the infinity sentinel;
      compressed: canonical x and Euler(YZ), then n+1-bit point epilogue;
      legendre_product: Euler(YZ), phase iff output == p-1;
      legendre_split: Euler(Y), Euler(Z), with finite-point guard on Y.
    """
    if curve.p % 4 != 3:
        raise ValueError("Balanced Legendre-phase theorem requires p == 3 mod 4")
    if not curve.on_curve(public_key):
        raise ValueError("Public key is off the curve")
    n_s = (curve.q-1).bit_length() if scalar_bits is None else scalar_bits
    if n_s <= 0:
        raise ValueError("At least one scalar bit is required")
    dag = DAG(curve.p)
    inputs = [f"{label}{j}" for label in ("a", "b") for j in range(n_s)]
    point = (0, 1, 0)
    public_points = []
    stages = []
    for label, base in (("a", curve.generator), ("b", public_key)):
        for j, fixed in enumerate(public_doubles(curve, base, n_s)):
            if fixed is None:
                raise ValueError("Odd prime subgroup requires nonzero public base")
            dag.stage = f"{label}{j}"
            start = len(dag.nodes)
            bit = f"{label}{j}"
            # c=0 selects O=(0,1,0); c=1 selects the public affine point.
            selected = (dag.op("mul", bit, fixed[0]),
                        dag.op("add", 1, dag.op("mul", bit, fixed[1]-1)), bit)
            point = selected if first_step_direct and not public_points else dag.add_points(curve, point, selected)
            stages.append({"name": dag.stage, "start": start, "stop": len(dag.nodes),
                           "point_outputs": list(point)})
            public_points.append({"bit": bit, "point": list(fixed)})
    outputs, phase_terms = _append_readout(dag, point, curve, output)
    return {"p": curve.p, "q": curve.q, "a": curve.a, "b": curve.b,
            "generator": list(curve.generator), "public_key": list(public_key),
            "scalar_bits": n_s, "input_qubits": 2*n_s, "inputs": inputs,
            "input_widths": {name: 1 for name in inputs},
            "nodes": dag.nodes, "stages": stages, "point_outputs": list(point),
            "outputs": outputs, "output_kind": output, "phase_terms": phase_terms,
            "public_doubles": public_points, "public_point_precomputation_count": 2*n_s,
            "constant_folded_operations": dag.folded_operations,
            "first_step_direct": bool(first_step_direct),
            "preprocessing_scope": "O(log q) public doubles; no orbit or truth table",
            "output_contract": "affine pair uses (0,0) for O; compressed uses x=p for O and bit [Euler(YZ)=p-1]; phase uses phi(O)=+1",
            "compressed_epilogue": {"infinity_guard": point[2], "infinity_x": curve.p,
                                    "sign_equals": curve.p-1,
                                    "retained_output_bits": (curve.p-1).bit_length()+1} if output == "compressed" else None}


def evaluate_dag(dag, a, b, include_values=False):
    values = {f"{label}{j}": (scalar >> j) & 1
              for label, scalar in (("a", a), ("b", b))
              for j in range(dag["scalar_bits"])}
    def value(arg):
        return arg if isinstance(arg, int) else values[arg]
    p = dag["p"]
    for node in dag["nodes"]:
        x, y = map(value, node["args"])
        op = node["op"]
        values[node["name"]] = (x+y if op == "add" else x-y if op == "sub" else x*y) % p
    outputs = [value(arg) for arg in dag["outputs"]]
    phase = 1
    for term in dag["phase_terms"]:
        if value(term["value"]) == term["equals"] and (term["guard_nonzero"] is None or value(term["guard_nonzero"]) != 0):
            phase *= -1
    result = {"point": tuple(value(arg) for arg in dag["point_outputs"]),
              "outputs": outputs, "phase": phase}
    if include_values:
        result["values"] = values
    return result


def fourier_width_certificate(q):
    """Finite synthesis certificate on ceil(log2 q) qubits, zero ancillas.

    The unitary is F_q direct-sum identity on binary padding.  Complex QR
    gives explicit two-level operations; Gray-code conjugation turns each
    into a multiply-controlled one-qubit operation on the same wires.
    Barenco et al. quant-ph/9503016 show ancilla-free single-qubit/CX
    decompositions of those operations. Native rotation synthesis is not
    emitted here. Classical dense synthesis is exponential in log(q).
    """
    if q < 2:
        raise ValueError("q must be at least two")
    ns = (q-1).bit_length()
    dim = 1 << ns
    target = np.eye(dim, dtype=complex)
    indices = np.arange(q)
    target[:q, :q] = np.exp(-2j*np.pi*np.outer(indices, indices)/q)/np.sqrt(q)
    reduced = target.copy()
    rotations = []
    for col in range(q-1):
        for row in range(q-1, col, -1):
            i, j = row-1, row
            a, b = reduced[i, col], reduced[j, col]
            norm = np.hypot(abs(a), abs(b))
            if norm < 1e-15:
                continue
            rotation = np.array([[a.conjugate(), b.conjugate()], [-b, a]], complex)/norm
            reduced[[i, j]] = rotation @ reduced[[i, j]]
            rotations.append((i, j, rotation))
    diagonal = np.diag(np.diag(reduced))
    reconstructed = diagonal.copy()
    for i, j, rotation in reversed(rotations):
        reconstructed[[i, j]] = rotation.conj().T @ reconstructed[[i, j]]
    # An explicit sequence of q-1 real two-level rotations prepares |+_q>.
    prepared = np.zeros(dim, complex)
    prepared[0] = 1
    for j in range(1, q):
        denominator = q-j+1
        c = np.sqrt((denominator-1)/denominator)
        s = 1/np.sqrt(denominator)
        prepared[[0, j]] = np.array([[c, -s], [s, c]]) @ prepared[[0, j]]
    uniform = np.zeros(dim, complex)
    uniform[:q] = 1/np.sqrt(q)
    # A path of hamming distance h requires h-1 swaps, one controlled U,
    # then h-1 swaps back, for 2h-1 pattern-controlled operations.
    qft_pattern_operations = sum(2*(i^j).bit_count()-1 for i, j, _ in rotations)
    prep_pattern_operations = sum(2*j.bit_count()-1 for j in range(1, q))
    residual = max(float(np.max(np.abs(reconstructed-target))),
                   float(np.max(np.abs(reduced-diagonal))),
                   float(np.max(np.abs(prepared-uniform))))
    if residual > 2e-12:
        raise AssertionError("Finite Fourier synthesis residual exceeds tolerance")
    return {"q": q, "register_qubits": ns, "binary_dimension": dim,
            "extra_ancillas": 0,
            "qft_two_level_rotations": len(rotations),
            "qft_diagonal_basis_phases_at_most": q,
            "preparation_two_level_rotations": q-1,
            "qft_pattern_controlled_one_qubit_operations": qft_pattern_operations,
            "preparation_pattern_controlled_one_qubit_operations": prep_pattern_operations,
            "maximum_controls": ns-1,
            "maximum_reconstruction_residual": residual,
            "native_rotation_synthesis_emitted": False,
            "width_model": "Single-qubit U(2) and CX, all-to-all; no extra wires",
            "classical_synthesis_scope": "Dense q-point Fourier matrix and QR; exponential in scalar bit length",
            "source": "https://arxiv.org/abs/quant-ph/9503016"}


def run_phase_study():
    """Exact small-field verification plus ideal q-dimensional Fourier replay."""
    checks = Counter()
    rows = []
    max_residual = 0.0
    def check(condition, group):
        if not condition:
            raise AssertionError(group)
        checks[group] += 1
    for curve in CURVES:
        p, q = curve.p, curve.q
        orbit = curve.subgroup()
        check(len(set(orbit)) == q and curve.multiply(q, curve.generator) is None, "subgroup")
        check(set(curve.points()) == set(orbit), "full_prime_order_curve")
        phases = [point_phase(curve, point) for point in orbit]
        check(phases.count(1) == (q+1)//2 and phases.count(-1) == (q-1)//2, "balance")
        for point in orbit:
            for gauge in range(1, p):
                xyz = projective(point, gauge, p)
                check(affine(xyz, p) == point, "affine_gauge")
                check(projective_phase(curve, xyz) == point_phase(curve, point), "phase_gauge")
                check(split_projective_phase(curve, xyz) == point_phase(curve, point), "split_guard")
        for left in orbit:
            for right in orbit:
                expected = curve.add(left, right)
                for left_gauge in range(1, p):
                    for right_gauge in range(1, p):
                        actual = rcb_add(curve, projective(left, left_gauge, p), projective(right, right_gauge, p))
                        check(affine(actual, p) == expected, "rcb_all_pairs_all_gauges")
        example_counts = None
        raw_control = None
        for secret in range(1, q):
            public_key = curve.multiply(secret, curve.generator)
            dags = {kind: build_oracle_dag(curve, public_key, output=kind)
                    for kind in ("affine", "compressed", "legendre_product", "legendre_split")}
            table = np.empty((q, q), complex)
            limit = 1 << dags["affine"]["scalar_bits"]
            # Exercise padding as ordinary integers, with group arithmetic
            # automatically reducing scalar multiples modulo q.
            for a in range(limit):
                for b in range(limit):
                    expected = curve.add(curve.multiply(a, curve.generator), curve.multiply(b, public_key))
                    observations = {kind: evaluate_dag(dag, a, b) for kind, dag in dags.items()}
                    for observation in observations.values():
                        check(affine(observation["point"], p) == expected, "public_scalar_dag")
                    canonical = (0, 0) if expected is None else expected
                    check(tuple(observations["affine"]["outputs"]) == canonical, "canonical_output")
                    compressed = observations["compressed"]
                    label = (p if compressed["point"][2] == 0 else compressed["outputs"][0],
                             int(compressed["outputs"][1] == p-1))
                    expected_label = (p, 0) if expected is None else (expected[0], int(point_phase(curve, expected) == -1))
                    check(label == expected_label, "compressed_canonical_output")
                    expected_phase = point_phase(curve, expected)
                    check(observations["legendre_product"]["phase"] == expected_phase, "product_phase")
                    check(observations["legendre_split"]["phase"] == expected_phase, "split_phase")
                    if a < q and b < q:
                        table[a, b] = observations["legendre_product"]["phase"] / q
            distribution = np.abs(np.fft.fft2(table, norm="ortho"))**2
            recovery = sum(distribution[s, (s*secret) % q] for s in range(1, q))
            off_relation = sum(distribution[s, t] for s in range(q) for t in range(q) if t != s*secret % q)
            target = Fraction(q*q-1, q*q)
            residual = max(abs(float(recovery)-float(target)), abs(float(off_relation)), abs(float(distribution.sum())-1))
            max_residual = max(max_residual, residual)
            check(residual < 1e-12, "ideal_fourier_recovery")
            if secret == 3:
                raw = [[evaluate_dag(dags["legendre_product"], a, b)["point"]
                        for b in range(q)] for a in range(q)]
                labels = {point: i for i, point in enumerate(sorted({point for row in raw for point in row}))}
                raw_state = np.zeros((q, q, len(labels)), complex)
                for a in range(q):
                    for b in range(q):
                        raw_state[a, b, labels[raw[a][b]]] = 1/q
                raw_distribution = np.sum(np.abs(np.fft.fft2(raw_state, axes=(0, 1), norm="ortho"))**2, axis=2)
                raw_recovery = float(sum(raw_distribution[s, (s*secret) % q] for s in range(1, q)))
                check(raw_recovery < (q-1)/q - 0.1, "raw_projective_negative_control")
                raw_control = {"fixture_secret": secret, "distinct_raw_projective_labels": len(labels),
                               "raw_projective_recovery": raw_recovery,
                               "canonical_point_recovery": (q-1)/q,
                               "reason": "Projective gauge carries scalar-path information; raw triples are not a canonical hidden-subgroup output"}
            if secret == 1:
                example_counts = {kind: {"field_nodes": len(dag["nodes"]),
                                         "field_op_counts": dict(Counter(node["op"] for node in dag["nodes"])),
                                         "public_doubles": dag["public_point_precomputation_count"]}
                                  for kind, dag in dags.items()}
        rows.append({"p": p, "q": q, "curve_a": curve.a, "curve_b": curve.b,
                     "private_key_fixtures": q-1, "input_qubits": 2*(q-1).bit_length(),
                     "phase_recovery_exact": [q*q-1, q*q], "example_public_key_is_generator": example_counts,
                     "raw_projective_control": raw_control,
                     "finite_fourier_width_certificate": fourier_width_certificate(q)})
    return {"study": "TGB-04 complete projective Legendre phase", "curves": rows,
            "checks": dict(checks), "total_checks": sum(checks.values()),
            "maximum_fourier_residual": max_residual,
            "scalar_preprocessing": "Two public doubling chains, each ceil(log2(q)) entries",
            "native_gate_claim": "Delegated to arithmetic substrate and full schedule receipt",
            "qpu_seconds": 0}


if __name__ == "__main__":
    import json
    print(json.dumps(run_phase_study(), indent=2, sort_keys=True))
