"""Seven live field temporaries for the frozen CFS projective point formula.

The native arithmetic policy is TGB-05. This module changes the lifetime and
recomputation schedule of point temporaries while preserving the exact RCB
coordinates. The point API computes into a fresh target; inverse=True erases
that target with the preserved source points. No output register is borrowed.
"""

from __future__ import annotations

from collections import Counter
from contextlib import contextmanager
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path
import sys
from unittest.mock import patch


ROOT = Path(__file__).resolve().parent
for path in (ROOT.parent / "tg04_qpeak", ROOT.parent / "tg05_clean_mac"):
    if str(path) not in sys.path:
        sys.path.insert(0, str(path))

from candidate import AuditCircuit, cfs, fused_policy, pipeline
from arithmetic import compile_oracle
from clean_mac import compile_mac


@dataclass(frozen=True)
class Action:
    kind: str
    name: str | None = None
    update: cfs.Update | None = None

    def inverse(self) -> "Action":
        if self.kind == "allocate":
            return Action("free", self.name)
        if self.kind == "free":
            return Action("allocate", self.name)
        if self.kind == "update" and self.update is not None:
            return Action("update", update=self.update.inverse())
        raise ValueError("Malformed lifetime action")

    @property
    def output(self) -> bool:
        return self.kind == "update" and bool(self.update and self.update.output)


def _temporary(name: str) -> bool:
    return name in {f"t{i}" for i in range(8)}


def audit_actions(actions) -> dict:
    """Check lifetime dependencies independently of field values."""
    live = set()
    peak = 0
    counts = Counter()
    for action in actions:
        counts[action.kind] += 1
        if action.kind == "allocate":
            if not _temporary(action.name) or action.name in live:
                raise AssertionError((action, "invalid temporary allocation"))
            live.add(action.name)
            peak = max(peak, len(live))
        elif action.kind == "free":
            if action.name not in live:
                raise AssertionError((action, "free of absent temporary"))
            live.remove(action.name)
        elif action.kind == "update":
            update = action.update
            if update is None:
                raise AssertionError("Missing arithmetic update")
            required = {name for name in (*update.args, update.target) if _temporary(name)}
            if not required <= live:
                raise AssertionError((action, "temporary read outside lifetime", required-live))
        else:
            raise AssertionError((action, "unknown action"))
    if live:
        raise AssertionError((live, "point cleanup left temporaries"))
    return {"peak_temporary_fields": peak, "actions": dict(counts),
            "temporary_fields_at_exit": 0, "output_registers_borrowed": False}


@lru_cache(maxsize=None)
def seven_schedule(a: int, b: int, p: int) -> tuple[Action, ...]:
    """Augment the original forward schedule, then reverse non-output actions.

    Let A=t0=X1*X2, C=t1=Z1*Z2 and E=t3=X1*Z2+Z1*X2.
    A is erased after E is formed and recomputed after early t5/old t7 clear.
    Once new t7=3b*E is formed, E is erased using the restored A and C.
    This frees its slot before late t5=3A is allocated.
    """
    original = cfs.addition_schedule(a, b, p)
    stop = max(i for i, update in enumerate(original) if update.output) + 1
    original_forward = original[:stop]
    forward = []
    live = set()
    insertions = Counter()
    old_t7_writes = 0

    def allocate(name):
        if name in live:
            raise AssertionError((name, "already live"))
        forward.append(Action("allocate", name))
        live.add(name)

    def free(name):
        if name not in live:
            raise AssertionError((name, "already absent"))
        forward.append(Action("free", name))
        live.remove(name)

    def emit(update):
        if _temporary(update.target) and update.target not in live:
            if not update.kind.startswith("xor_"):
                raise AssertionError((update, "first write must compute into zero"))
            allocate(update.target)
        if any(_temporary(arg) and arg not in live for arg in update.args):
            raise AssertionError((update, "unavailable source"))
        forward.append(Action("update", update=update))

    for update in original_forward:
        emit(update)
        # The second subtraction completes E=(X1+Z1)(X2+Z2)-A-C.
        if (update.kind == "add" and update.target == "t3"
                and update.args == ("t1",) and update.sign == -1):
            emit(cfs.Update("xor_mul", "t0", ("X1", "X2")))
            free("t0")
            insertions["early_A_retirement"] += 1
        # The original identity clears early t5 before the old t7 is erased.
        if (update.kind == "scale_add" and update.target == "t5"
                and update.args == ("t7",) and update.coefficient == 2
                and update.sign == -1):
            free("t5")
            insertions["early_t5_release"] += 1
        if (update.kind == "xor_mul" and update.target == "t7"
                and update.args == ("Y1", "Y2")):
            old_t7_writes += 1
            if old_t7_writes == 2:
                free("t7")
                emit(cfs.Update("xor_mul", "t0", ("X1", "X2")))
                insertions["late_A_recompute"] += 1
        if (update.kind == "xor_scale" and update.target == "t7"
                and update.args == ("t3",)):
            # E -> E+A+C -> (X1+Z1)(X2+Z2) -> 0.
            emit(cfs.Update("add", "t3", ("t0",)))
            emit(cfs.Update("add", "t3", ("t1",)))
            emit(cfs.Update("add", "X1", ("Z1",)))
            emit(cfs.Update("add", "X2", ("Z2",)))
            emit(cfs.Update("xor_mul", "t3", ("X1", "X2")))
            emit(cfs.Update("add", "X2", ("Z2",), sign=-1))
            emit(cfs.Update("add", "X1", ("Z1",), sign=-1))
            free("t3")
            insertions["late_E_retirement"] += 1
    expected = {"early_A_retirement", "early_t5_release", "late_A_recompute", "late_E_retirement"}
    if set(insertions) != expected or any(v != 1 for v in insertions.values()):
        raise AssertionError((insertions, "frozen CFS insertion anchors changed"))
    cleanup = [action.inverse() for action in reversed(forward) if not action.output]
    schedule = tuple(forward + cleanup)
    if audit_actions(schedule)["peak_temporary_fields"] != 7:
        raise AssertionError("Seven-field lifetime certificate changed")
    return schedule


def schedule_summary(curve) -> dict:
    actions = seven_schedule(curve.a, curve.b, curve.p)
    summary = audit_actions(actions)
    counts = Counter(action.update.kind for action in actions if action.kind == "update")
    summary["field_update_counts"] = dict(counts)
    extra = counts.copy()
    extra.subtract(u.kind for u in cfs.addition_schedule(curve.a, curve.b, curve.p))
    summary["extra_updates_against_original"] = {kind: count for kind, count in extra.items() if count}
    n = curve.p.bit_length()
    temporary_fields = scratch_peak = point_peak = 0
    for action in actions:
        if action.kind == "allocate":
            temporary_fields += 1
        elif action.kind == "free":
            temporary_fields -= 1
        else:
            update = action.update
            if update.kind.startswith("xor_"):
                coefficient = update.coefficient if update.kind == "xor_scale" else None
                scratch = len(compile_oracle(update.kind[4:], curve.p, coefficient).scratch)
            else:
                coefficient = {"add": 1, "mul_add": None, "scale_add": update.coefficient}[update.kind]
                scratch = len(compile_mac(curve.p, coefficient).scratch)
            scratch_peak = max(scratch_peak, scratch)
            point_peak = max(point_peak, temporary_fields*n + scratch)
    summary["arithmetic_scratch_peak"] = scratch_peak
    summary["nonidentity_step_extra_bound"] = (3*n-1) + summary["peak_temporary_fields"]*n + scratch_peak
    summary["nonidentity_step_extra_from_action_lifetimes"] = (3*n-1) + point_peak
    summary["nonidentity_step_extra_formula"] = "(3n-1)+7n+(5n+3)=15n+2"
    return summary


def seven_add(circuit, curve, left, right, target, inverse=False,
              coordinates=("X", "Y", "Z")):
    """Preserve two point inputs and compute/erase the selected fresh outputs."""
    coordinates = tuple(coordinates)
    if (not coordinates or len(set(coordinates)) != len(coordinates)
            or any(c not in {"X", "Y", "Z"} for c in coordinates)):
        raise ValueError("Select distinct projective output coordinates")
    n = curve.p.bit_length()
    if n < 3 or curve.p % 2 == 0:
        raise ValueError("Seven-field fused policy requires an odd modulus of at least three bits")
    registers = (*left, *right, *target)
    if (len(left) != 3 or len(right) != 3 or len(target) != len(coordinates)
            or any(len(reg) != n for reg in registers)):
        raise ValueError("Complete point inputs and one target per requested coordinate required")
    cfs._disjoint(*registers)
    if not {wire for reg in registers for wire in reg} <= circuit.live:
        raise ValueError("Unallocated point port")
    names = ("X1", "Y1", "Z1", "X2", "Y2", "Z2", *(c+"3" for c in coordinates))
    env = dict(zip(names, registers))
    requested = {c+"3" for c in coordinates}
    actions = tuple(action for action in seven_schedule(curve.a, curve.b, curve.p)
                    if not action.output or action.update.target in requested)
    if inverse:
        actions = tuple(action.inverse() for action in reversed(actions))
    certificate = audit_actions(actions)
    live_temporaries = set()
    peak = 0
    for action in actions:
        if action.kind == "allocate":
            if action.name in env:
                raise AssertionError("Allocation overwrote a live value")
            env[action.name] = circuit.allocate(n, "CFS temporary "+action.name)
            live_temporaries.add(action.name)
            peak = max(peak, len(live_temporaries))
        elif action.kind == "free":
            circuit.free(env.pop(action.name))
            live_temporaries.remove(action.name)
        else:
            cfs._execute_update(circuit, curve.p, action.update, env)
    if set(env) != set(names) or live_temporaries:
        raise AssertionError("Seven-field point step left temporaries")
    if peak != certificate["peak_temporary_fields"] or peak > 7:
        raise AssertionError("Runtime temporary allocation disagrees with certificate")
    circuit.seven_field_peak = max(getattr(circuit, "seven_field_peak", 0), peak)
    circuit.seven_field_calls = getattr(circuit, "seven_field_calls", 0)+1


@contextmanager
def seven_policy(trace=False):
    """Use the TGB-05 native arithmetic and replace only point lifetimes.

    Like fused_policy, this binding is single-threaded and restores every
    patched function on exit. Independent experiments should use processes.
    The yielded list contains the observed native replay circuits.
    """
    with fused_policy(trace=trace) as observed:
        with patch.object(cfs, "rcb_add", seven_add):
            yield observed
