"""Choose a clean point macro from public liveness under a hard qubit cap.

The point emitters and native arithmetic are frozen TGB-05/TGB-06 code.
Every choice uses measured resource profiles. Basis values never enter the
selection rule. Compute and erase may use different macros on the promised
canonical point domain because both produce the same exact RCB coordinates.
"""

from __future__ import annotations

from collections import Counter
from contextlib import contextmanager
from functools import lru_cache
from pathlib import Path
from types import SimpleNamespace
import sys
from unittest.mock import patch


ROOT = Path(__file__).resolve().parent
for directory in ("tg04_qpeak", "tg05_clean_mac", "tg06_seven_field"):
    path = str(ROOT.parent / directory)
    if path not in sys.path:
        sys.path.insert(0, path)

from candidate import AuditCircuit, cfs, fused_policy, pipeline
from circuit import Circuit
from seven_field import seven_add
from mixed_scheduler import MacroChoice, MixedProblem, audit_schedule, optimize


EIGHT_ADD = cfs.rcb_add
EMITTERS = {"eight": EIGHT_ADD, "seven": seven_add}


class BudgetExceeded(RuntimeError):
    """A public allocation or point call cannot fit its declared cap."""


def _validate_cap(cap):
    if isinstance(cap, bool) or not isinstance(cap, int) or cap < 0:
        raise ValueError("A qubit cap must be a nonnegative integer")


class BudgetAuditCircuit(AuditCircuit):
    """Enforce the cap before each allocation, including readout and cleanup."""

    def __init__(self, examples=0, trace=False, *, cap):
        _validate_cap(cap)
        self.cap = cap
        self.macro_calls = []
        super().__init__(examples, trace)

    def allocate(self, n, label):
        if isinstance(n, bool) or not isinstance(n, int) or n < 0:
            raise ValueError("An allocation needs a nonnegative integer width")
        required = len(self.live) + n
        if required > self.cap:
            raise BudgetExceeded(f"{label} requires {required} live qubits; cap is {self.cap}")
        return super().allocate(n, label)


@lru_cache(maxsize=None)
def _core_profile(p, a, b, coordinates, choice):
    """Profile after both point inputs and the target have been allocated."""
    n = p.bit_length()
    circuit = Circuit()
    left = tuple(circuit.allocate(n, "left") for _ in range(3))
    right = tuple(circuit.allocate(n, "right") for _ in range(3))
    target = tuple(circuit.allocate(n, "target") for _ in coordinates)
    before = circuit.live.copy()
    curve = SimpleNamespace(p=p, a=a, b=b)
    with fused_policy():
        EMITTERS[choice](circuit, curve, left, right, target, coordinates=coordinates)
    if circuit.live != before:
        raise AssertionError("Point profile left scratch allocated")
    return {"scratch_qubits": circuit.peak-len(before), "gates": dict(circuit.gates)}


def core_profiles(curve, coordinates=("X", "Y", "Z")):
    """Native core resources; the selected public point is already live."""
    coordinates = tuple(coordinates)
    return {choice: _core_profile(curve.p, curve.a, curve.b, coordinates, choice)
            for choice in EMITTERS}


def _context_fields(context, inverse):
    words = context.split()
    if (len(words) == 3 and words[0] in ("compute", "cleanup")
            and words[1] == "step" and words[2].isdigit()):
        step = int(words[2])
        return {"stage": words[0], "step": step, "signed": -step if inverse else step}
    return {"stage": None, "step": None, "signed": None}


def budgeted_add(circuit, curve, left, right, target, inverse=False,
                 coordinates=("X", "Y", "Z"), *, cap):
    """Dispatch before changing any point wire, using public allocation state."""
    _validate_cap(cap)
    coordinates = tuple(coordinates)
    if (not coordinates or len(set(coordinates)) != len(coordinates)
            or any(axis not in {"X", "Y", "Z"} for axis in coordinates)):
        raise ValueError("Select distinct projective output coordinates")
    n = curve.p.bit_length()
    if curve.p < 5 or curve.p % 2 == 0 or n < 3:
        raise ValueError("Mixed point macros require an odd modulus of at least three bits")
    registers = (*left, *right, *target)
    if (len(left) != 3 or len(right) != 3 or len(target) != len(coordinates)
            or any(len(register) != n for register in registers)):
        raise ValueError("Complete point inputs and one target per requested coordinate required")
    cfs._disjoint(*registers)
    if not {wire for register in registers for wire in register} <= circuit.live:
        raise ValueError("Unallocated point port")
    cap = min(cap, getattr(circuit, "cap", cap))
    profiles = core_profiles(curve, coordinates)
    before_live = circuit.live.copy()
    base = len(before_live)
    feasible = [name for name, profile in profiles.items()
                if base+profile["scratch_qubits"] <= cap]
    if not feasible:
        smallest = min(profile["scratch_qubits"] for profile in profiles.values())
        raise BudgetExceeded(f"Point call requires at least {base+smallest} live qubits; cap is {cap}")
    choice = min(feasible, key=lambda name: (profiles[name]["gates"].get("CCX", 0),
                                            profiles[name]["scratch_qubits"], name))
    profile = profiles[choice]
    required = base+profile["scratch_qubits"]
    peak = base
    previous_allocate = circuit.allocate

    def allocate(n, label):
        nonlocal peak
        if len(circuit.live)+n > cap:
            raise BudgetExceeded(f"Point allocation {label} exceeds cap {cap}")
        result = previous_allocate(n, label)
        peak = max(peak, len(circuit.live))
        return result

    before_gates = circuit.gates.copy()
    with patch.object(circuit, "allocate", allocate):
        EMITTERS[choice](circuit, curve, left, right, target,
                         inverse=inverse, coordinates=coordinates)
    actual_gates = circuit.gates-before_gates
    if (peak != required or actual_gates != Counter(profile["gates"])
            or circuit.live != before_live):
        raise AssertionError((choice, "Native point call disagrees with its resource profile"))
    if not hasattr(circuit, "macro_calls"):
        circuit.macro_calls = []
    circuit.macro_calls.append({
        "choice": choice, "inverse": bool(inverse), "coordinates": list(coordinates),
        "context": circuit.context, **_context_fields(circuit.context, inverse),
        "live_qubits": base, "cap": cap, "scratch_qubits": profile["scratch_qubits"],
        "required_peak": required, "actual_peak": peak, "gates": dict(actual_gates),
    })


@contextmanager
def mixed_policy(cap, trace=False):
    """Bind public budget dispatch and a cap-enforcing observer in one scope."""
    _validate_cap(cap)
    observed = []

    def allocator(examples=0):
        circuit = BudgetAuditCircuit(examples, trace and examples > 0, cap=cap)
        if examples:
            observed.append(circuit)
        return circuit

    def dispatch(circuit, curve, left, right, target, inverse=False,
                 coordinates=("X", "Y", "Z")):
        return budgeted_add(circuit, curve, left, right, target, inverse,
                            coordinates, cap=cap)

    with fused_policy():
        with patch.object(cfs, "rcb_add", dispatch), patch.object(pipeline, "Circuit", allocator):
            yield observed


def prepare(curve, public):
    """Compile both public point profiles using polynomial public setup."""
    with fused_policy():
        with patch.object(cfs, "rcb_add", EIGHT_ADD):
            prepared = pipeline.prepare(curve, public, "cfs")
        full = [{"direct": prepared["profiles"][0]}]
        for index, point in enumerate(prepared["constants"][1:], start=1):
            with patch.object(cfs, "rcb_add", seven_add):
                seven = cfs.macro_profile(curve, point)
            full.append({"eight": prepared["profiles"][index], "seven": seven})
        partial = full.copy()
        partial[-1] = {}
        for name, emitter in EMITTERS.items():
            with patch.object(cfs, "rcb_add", emitter):
                partial[-1][name] = cfs.macro_profile(curve, prepared["constants"][-1],
                                                     coordinates=("Y", "Z"))
    prepared["mode_profiles"] = {"XYZ": full, "YZ": partial}
    return prepared


def profiles_for(prepared, kind):
    if kind not in pipeline.KINDS:
        raise ValueError("Unknown readout kind")
    return prepared["mode_profiles"]["YZ" if kind.startswith("legendre") else "XYZ"]


def problem_for(prepared, kind, readout_policy):
    profiles = profiles_for(prepared, kind)
    dag = pipeline.build_readout_dag(prepared["curve"], kind)
    readout_profile = pipeline.macro_profile(dag, kind, readout_policy)
    n, steps = prepared["n"], 2*prepared["ns"]
    weights = [3*n]*steps
    if kind.startswith("legendre"):
        weights[-1] = 2*n
    choices = tuple(tuple(MacroChoice(name, profile["extra_qubits"],
                                     profile["gates"].get("CCX", 0))
                          for name, profile in step.items()) for step in profiles)
    problem = MixedProblem(steps=steps, point_bits=3*n, fixed_bits=steps,
                           choices=choices, readout_extra=readout_profile["extra_qubits"],
                           output_bits=readout_profile["output_qubits"],
                           readout_gates=readout_profile["gates"].get("CCX", 0),
                           node_bits=tuple(weights))
    return problem, dag, readout_profile


def _call_plan(prepared, kind, row, problem):
    plan, mask = [], 0
    n = prepared["n"]
    for stage, path, choices in (("compute", row["forward"], row["forward_choices"]),
                                  ("cleanup", row["cleanup"], row["cleanup_choices"])):
        for signed, choice in zip(path, choices, strict=True):
            j = abs(signed)-1
            if j:
                coordinates = ("Y", "Z") if (kind.startswith("legendre")
                                                and j == problem.steps-1) else ("X", "Y", "Z")
                selected = 3*n if prepared["constants"][j] is None else 3*n-1
                base = (problem.fixed_bits+problem.width(mask | (1 << j))+selected
                        + (problem.output_bits if stage == "cleanup" else 0))
                profile = core_profiles(prepared["curve"], coordinates)[choice]
                plan.append({"choice": choice, "inverse": signed < 0,
                             "coordinates": list(coordinates), "context": f"{stage} step {j+1}",
                             "stage": stage, "step": j+1, "signed": signed,
                             "live_qubits": base, "cap": row["capacity"],
                             "scratch_qubits": profile["scratch_qubits"],
                             "required_peak": base+profile["scratch_qubits"],
                             "gates": profile["gates"]})
            mask ^= 1 << j
    if mask:
        raise AssertionError("Compiled point plan left checkpoints")
    return plan


def compiled_resources(prepared, kind, row, problem, readout_profile, readout_policy):
    profiles = profiles_for(prepared, kind)
    gates = Counter(readout_profile["gates"])
    for path, names in ((row["forward"], row["forward_choices"]),
                        (row["cleanup"], row["cleanup_choices"])):
        for signed, name in zip(path, names, strict=True):
            gates.update(profiles[abs(signed)-1][name]["gates"])
    if gates["CCX"] != row["weighted_gate_cost"]:
        raise AssertionError("Mixed scheduler and native Toffoli ledger disagree")
    return {"kind": kind, "point_policy": "cfs", "macro_policy": "public live-wire budget",
            "readout_policy": readout_policy, **row,
            "gates": dict(gates), "native_gate_count": sum(gates.values()),
            "retained_output_qubits": readout_profile["output_qubits"],
            "readout_extra_qubits": readout_profile["extra_qubits"],
            "step_extra_qubits": [{name: p["extra_qubits"] for name, p in step.items()}
                                  for step in profiles],
            "step_toffolis": [{name: p["gates"].get("CCX", 0) for name, p in step.items()}
                              for step in profiles],
            "final_point_coordinates": ["Y", "Z"] if kind.startswith("legendre") else ["X", "Y", "Z"],
            "public_precomputation_points": len(prepared["constants"]),
            "point_call_plan": _call_plan(prepared, kind, row, problem)}


def fixed_row(prepared, oldrow, cap):
    """Price a fixed checkpoint path with the cheapest feasible point macro."""
    _validate_cap(cap)
    kind, policy = oldrow["kind"], oldrow["readout_policy"]
    problem, _, readout_profile = problem_for(prepared, kind, policy)
    row = {key: oldrow[key] for key in ("forward", "cleanup", "apex_mask")}
    row.update(audit_schedule(problem, row["forward"], row["cleanup"], row["apex_mask"], cap))
    row["apex_checkpoint_count"] = row["apex_mask"].bit_count()
    row["optimality_scope"] = "Cheapest feasible macro at each toggle of this fixed public path"
    return compiled_resources(prepared, kind, row, problem, readout_profile, policy)


def compile_choices(prepared, kind, frontier=True):
    """Combine exact mixed-macro path frontiers across readout schedules."""
    policies = ("history", "eager", "checkpoint") if kind.startswith("legendre") else ("history", "eager")
    choices = []
    for policy in policies:
        problem, _, readout_profile = problem_for(prepared, kind, policy)
        solution = optimize(problem, frontier=frontier)
        for row in solution["frontier"]:
            choices.append(compiled_resources(prepared, kind, row, problem, readout_profile, policy))
    keep = []
    for row in sorted(choices, key=lambda r: (r["peak_qubits"], r["weighted_gate_cost"],
                                             r["native_gate_count"])):
        if not keep or row["weighted_gate_cost"] < keep[-1]["weighted_gate_cost"]:
            keep.append(row)
    return {"minimum_peak": keep[0], "frontier": keep,
            "configuration_states": 1 << (2*prepared["ns"]),
            "readout_policies_compared": list(policies)}
