"""Collect the public TGB-07 product-phase gate list without enumerating inputs."""
from collections import Counter
from functools import lru_cache
from unittest.mock import patch

from gates import Block, budgeted, native
import candidate
from arithmetic import compile_oracle
from clean_mac import compile_mac
from scheduler import bennett_path

KIND = "legendre_product"


@lru_cache(maxsize=256)
def field_block(operation, p, coefficient, inverse):
    if operation == "translate":
        op = compile_mac(p, coefficient)
        return Block(len(op.labels), native(op.sequence(inverse)))
    op = compile_oracle(operation, p, coefficient)
    return Block(op.width, native(op.gates))


@lru_cache(maxsize=None)
def primitive(name, width):
    return Block(width, ((name, *range(width)),))


class Tape(budgeted.BudgetAuditCircuit):
    """Public resource compiler. The separate verifier executes the collected tape."""
    def __init__(self, q, cap):
        super().__init__(cap=cap)
        self.q = q
        self.calls = []
        self.releases = {}

    def free(self, wires):
        self.releases.setdefault(len(self.calls), []).extend(wires)
        super().free(wires)

    def attach(self, block, mapping):
        if (len(mapping) != block.width or len(set(mapping)) != block.width
                or not set(mapping) <= self.live):
            raise ValueError("Invalid attachment")
        self.calls.append((block, mapping))
        self.gates.update(block.histogram)

    def native(self, controls, target):
        wires = (*controls, target)
        self.attach(primitive(("X", "CX", "CCX")[len(controls)], len(wires)), wires)

    def z(self, wire):
        self.attach(primitive("Z", 1), (wire,))

    def oracle(self, operation, p, inputs, target, constant=None):
        op = compile_oracle(operation, p, constant)
        scratch = self.allocate(op.scratch_qubits, "field arithmetic scratch")
        ports = tuple(w for reg in (*inputs, target, scratch) for w in reg)
        self.attach(field_block(operation, p, constant, False), ports)
        self.free(scratch)


def update(tape, p, u, env):
    inputs = tuple(env[name] for name in u.args)
    target = env[u.target]
    if u.kind.startswith("xor_"):
        tape.oracle(u.kind[4:], p, inputs, target, u.coefficient if u.kind == "xor_scale" else None)
    else:
        c = {"add": 1, "scale_add": u.coefficient, "mul_add": None}[u.kind]
        op = compile_mac(p, c)
        scratch = tape.allocate(len(op.scratch), "canonical translation scratch")
        tape.attach(field_block("translate", p, c, u.sign < 0),
                    op.layout(inputs, target, scratch))
        tape.free(scratch)


def path(prepared, mode):
    """Use bounded optimization only when explicitly selecting a small fixture."""
    m, n = prepared["ns"], prepared["n"]
    if mode == "bennett":
        forward = bennett_path(2*m)
        skeleton = dict(forward=forward, cleanup=[-i for i in reversed(forward)],
                        apex_mask=1 << (2*m-1), kind=KIND, readout_policy="checkpoint")
        problem, _, _ = budgeted.problem_for(prepared, KIND, "checkpoint")
        # Endpoint-only readout. Count all occupied checkpoints at each toggle.
        mask = 0
        cap = problem.readout_peak(skeleton["apex_mask"])
        for step in forward:
            bit = 1 << (abs(step)-1)
            cap = max(cap, 2*m + problem.width(mask | bit) + (16*n+2 if abs(step)>1 else 0))
            mask ^= bit
        return budgeted.fixed_row(prepared, skeleton, cap)
    if m > 5:
        raise ValueError("Exact search restricted to m <= 5")
    if mode == "minimum":
        return budgeted.compile_choices(prepared, KIND, frontier=False)["minimum_peak"]
    if mode == "eight":
        # Match the TGB-05 path and price its choices using the original fast policy.
        with candidate.fused_policy():
            witness = budgeted.pipeline.compile_choices(prepared, KIND, frontier=False)["minimum_peak"]
        row = budgeted.fixed_row(prepared, witness, witness["peak_qubits"])
        if row["choice_counts"].get("seven", 0):
            raise AssertionError("Expected all eight-field calls")
        return row
    raise ValueError(mode)


def compile_phase(curve, public, mode="bennett"):
    """Promise: nonsingular prime-field curve of full odd prime order, P,Q nonzero."""
    if (curve.p <= 3 or curve.p % 4 != 3 or curve.q < 3 or curve.q % 2 == 0
            or public is None or curve.generator is None
            or not curve.on_curve(public) or not curve.on_curve(curve.generator)):
        raise ValueError("Unsupported curve or point")
    prepared = budgeted.prepare(curve, public)
    row = path(prepared, mode)
    m, n = prepared["ns"], prepared["n"]
    tape = Tape(curve.q, row["capacity"])
    control = tape.allocate(2*m, "scalars")
    points = {}

    def toggle(step, stage):
        j = abs(step)
        tape.context = f"{stage} step {j}"
        partial = j == 2*m
        if step > 0:
            if j in points:
                raise AssertionError("Overwrite")
            points[j] = tuple(() if partial and i == 0 else tape.allocate(n, "checkpoint")
                              for i in range(3))
        bit = (control[j-1],)
        public_point = prepared["constants"][j-1]
        if j == 1:
            budgeted.pipeline.initial_point(tape, bit, points[j], public_point)
        else:
            candidate.cfs.rcb_step(tape, curve, public_point, points[j-1], bit,
                                   points[j][1:] if partial else points[j], inverse=step < 0,
                                   coordinates=("Y", "Z") if partial else ("X", "Y", "Z"))
        if step < 0:
            for register in points.pop(j):
                tape.free(register)

    with budgeted.mixed_policy(row["capacity"]), patch.object(candidate.cfs, "_execute_update", update):
        for step in row["forward"]:
            toggle(step, "compute")
        tape.context = "readout"
        dag = budgeted.pipeline.build_readout_dag(curve, KIND)
        budgeted.pipeline.readout(tape, dag, points[2*m], KIND, row["readout_policy"])
        for step in row["cleanup"]:
            toggle(step, "cleanup")
    if (points or tape.live != set(control) or tape.peak != row["peak_qubits"]
            or tape.gates != Counter(row["gates"])
            or [call["choice"] for call in tape.macro_calls] !=
               [call["choice"] for call in row["point_call_plan"]]):
        raise AssertionError("Emission disagrees with budgeted plan")
    return tape
