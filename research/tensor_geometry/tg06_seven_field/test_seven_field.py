"""Exact CPU gate tests for the seven-field point schedule.

Run: python -m unittest discover -s research/tensor_geometry/tg06_seven_field -p 'test_*.py' -v
The full checkpoint/Fourier census is reproduced separately by study.py.
"""

from collections import Counter
from dataclasses import replace
import unittest

from seven_field import (Action, AuditCircuit, audit_actions, cfs, fused_policy,
                         pipeline, schedule_summary, seven_add, seven_policy,
                         seven_schedule)
from arithmetic import compile_oracle
from clean_mac import compile_mac
from projective_phase import (CURVES, Curve, affine, point_phase, projective,
                              projective_phase, rcb_add as reference_add)


DISPLAY = CURVES[-1]
FIXTURES = (*CURVES, Curve(31, 1, 23, (1, 5), 29))


class LifetimeCircuit(AuditCircuit):
    """Record actual zero-checked temporary allocation and release events."""

    def __init__(self, examples=0, trace=False):
        super().__init__(examples, trace)
        self.temporary_events = []
        self.temporary_live = {}
        self.temporary_peak = 0

    def allocate(self, n, label):
        wires = super().allocate(n, label)
        if label.startswith("CFS temporary "):
            name = label.rsplit(" ", 1)[-1]
            if name in self.temporary_live.values():
                raise AssertionError("Allocated a live temporary name")
            self.temporary_live[wires] = name
            self.temporary_events.append(("allocate", name))
            self.temporary_peak = max(self.temporary_peak, len(self.temporary_live))
            if self.temporary_peak > 7:
                raise AssertionError("Eighth live field temporary")
        return wires

    def free(self, wires):
        super().free(wires)  # Includes native zero checks on every basis column.
        name = self.temporary_live.pop(tuple(wires), None)
        if name is not None:
            self.temporary_events.append(("free", name))


def register_columns(circuit, n, rows, label):
    registers = tuple(circuit.allocate(n, label) for _ in rows[0])
    for index, register in enumerate(registers):
        circuit.set_input(register, [row[index] for row in rows])
    return registers


def temporary_events(actions):
    return [(action.kind, action.name) for action in actions if action.kind != "update"]


class SevenFieldTests(unittest.TestCase):
    def assert_clean_ports(self, circuit, initial_live, preserved):
        self.assertEqual(circuit.live, initial_live)
        self.assertFalse(circuit.temporary_live)
        self.assertEqual(circuit.temporary_peak, 7)
        self.assertEqual(circuit.seven_field_peak, 7)
        self.assertEqual({w: circuit.values[w] for w in preserved}, preserved)
        self.assertFalse(any(v for w, v in enumerate(circuit.values) if w not in circuit.live))
        self.assertEqual(circuit.phase, 0)

    def check_controlled(self, curve, public, coordinates):
        n = curve.p.bit_length()
        rows = [(projective(point, gauge, curve.p), bit, point)
                for point in curve.subgroup() for gauge in range(1, curve.p) for bit in (0, 1)]
        c = LifetimeCircuit(len(rows), trace=True)
        source = register_columns(c, n, [row[0] for row in rows], "source point")
        control = c.allocate(1, "scalar control")
        c.set_input(control, [row[1] for row in rows])
        target = tuple(c.allocate(n, "target point") for _ in coordinates)
        initial_live = c.live.copy()
        initial_values = c.values.copy()
        preserved = {w: c.values[w] for reg in (*source, control) for w in reg}
        with seven_policy():
            profile = cfs.macro_profile(curve, public, coordinates=coordinates)
            cfs.rcb_step(c, curve, public, source, control, target, coordinates=coordinates)
            actual = list(zip(*(c.read(reg) for reg in target)))
            for row, got in zip(rows, actual, strict=True):
                xyz, bit, point = row
                other = public if bit else None
                expected = reference_add(curve, xyz, projective(other))
                self.assertEqual(got, tuple(expected["XYZ".index(axis)] for axis in coordinates))
                self.assertEqual(affine(expected, curve.p), curve.add(point, other))
                if coordinates == ("Y", "Z"):
                    self.assertEqual(projective_phase(curve, (0, *got)),
                                     point_phase(curve, curve.add(point, other)))
            self.assert_clean_ports(c, initial_live, preserved)
            self.assertEqual(c.gates, Counter(profile["gates"]))
            self.assertEqual(c.peak, profile["peak_qubits"])
            extra = 15*n + (3 if public is None else 2)
            self.assertEqual(c.peak, len(initial_live)+extra)
            forward_counts = c.gates.copy()
            actions = seven_schedule(curve.a, curve.b, curve.p)
            self.assertEqual(c.temporary_events, temporary_events(actions))
            c.temporary_events.clear()
            cfs.rcb_step(c, curve, public, source, control, target,
                         inverse=True, coordinates=coordinates)
            reverse_actions = tuple(action.inverse() for action in reversed(actions))
            self.assertEqual(c.temporary_events, temporary_events(reverse_actions))
            self.assertEqual(c.gates, forward_counts + forward_counts)
            self.assertEqual(c.peak, profile["peak_qubits"])
            self.assert_clean_ports(c, initial_live, preserved)
            self.assertEqual(c.seven_field_calls, 2)
            self.assertEqual(c.values, initial_values + [0]*extra)
            for reg in target:
                c.free(reg)
        return profile

    def test_controlled_all_q17_points_gauges_public_points_and_both_outputs(self):
        self.assertEqual(set(DISPLAY.subgroup()), set(DISPLAY.points()))
        self.assertEqual(len(set(DISPLAY.subgroup())), 17)
        # 17 source points * 10 gauges * 2 controls * 17 public points,
        # checked for both XYZ and YZ, with a complete native inverse each time.
        for public in DISPLAY.subgroup():
            for coordinates in (("X", "Y", "Z"), ("Y", "Z")):
                with self.subTest(public=public, coordinates=coordinates):
                    profile = self.check_controlled(DISPLAY, public, coordinates)
                    self.assertEqual(profile["gates"]["CCX"],
                                     56540 if len(coordinates) == 3 else 52920)

    def test_complete_two_input_addition_and_exact_nontrivial_gauges(self):
        for curve in CURVES:
            rows = [(projective(left, s, curve.p), projective(right, t, curve.p), left, right)
                    for left in curve.subgroup() for right in curve.subgroup()
                    for s, t in ((1, 1), (2, 3), (3, 2))]
            n = curve.p.bit_length()
            c = LifetimeCircuit(len(rows))
            left = register_columns(c, n, [r[0] for r in rows], "left point")
            right = register_columns(c, n, [r[1] for r in rows], "right point")
            target = tuple(c.allocate(n, "target point") for _ in range(3))
            initial_live = c.live.copy()
            preserved = {w: c.values[w] for reg in (*left, *right) for w in reg}
            with seven_policy():
                seven_add(c, curve, left, right, target)
                actual = list(zip(*(c.read(reg) for reg in target)))
                for row, got in zip(rows, actual, strict=True):
                    self.assertEqual(got, reference_add(curve, row[0], row[1]))
                    self.assertEqual(affine(got, curve.p), curve.add(row[2], row[3]))
                self.assert_clean_ports(c, initial_live, preserved)
                self.assertEqual(c.peak, 21*n+3)
                counts = c.gates.copy()
                seven_add(c, curve, left, right, target, inverse=True)
                self.assertEqual(c.gates, counts+counts)
                self.assert_clean_ports(c, initial_live, preserved)
                for reg in target:
                    c.free(reg)

    def test_five_bit_field_and_coordinate_order(self):
        self.check_controlled(FIXTURES[-1], FIXTURES[-1].generator, ("Z", "Y"))

    def test_schedule_lifetime_certificate_and_derived_update_delta(self):
        for curve in FIXTURES:
            actions = seven_schedule(curve.a, curve.b, curve.p)
            self.assertTrue(all(action.inverse().inverse() == action for action in actions))
            reverse = tuple(action.inverse() for action in reversed(actions))
            forward_audit = audit_actions(actions)
            self.assertEqual(forward_audit, audit_actions(reverse))
            self.assertEqual(forward_audit["peak_temporary_fields"], 7)
            self.assertEqual(forward_audit["temporary_fields_at_exit"], 0)
            self.assertFalse(forward_audit["output_registers_borrowed"])
            self.assertEqual(forward_audit["actions"], {"allocate": 15, "update": 96, "free": 15})
            stop = max(i for i, action in enumerate(actions) if action.output)+1
            self.assertEqual(actions[stop:],
                             tuple(a.inverse() for a in reversed(actions[:stop]) if not a.output))
            summary = schedule_summary(curve)
            self.assertEqual(summary["extra_updates_against_original"], {"xor_mul": 6, "add": 12})
            n = curve.p.bit_length()
            self.assertEqual(summary["arithmetic_scratch_peak"], 5*n+3)
            self.assertEqual(summary["nonidentity_step_extra_bound"], 15*n+2)
            self.assertEqual(summary["nonidentity_step_extra_from_action_lifetimes"], 15*n+2)

    def test_exact_profiles_and_cost_of_recomputation(self):
        for curve in FIXTURES:
            n = curve.p.bit_length()
            mul_ccx = Counter(g.name for g in compile_oracle("mul", curve.p).gates)["CCX"]
            add_ccx = compile_mac(curve.p, 1).counts["CCX"]
            expected_extra = 6*mul_ccx+12*add_ccx
            self.assertEqual(expected_extra, 576*n*n+576*n+240)
            for coordinates in (("X", "Y", "Z"), ("Y", "Z")):
                with fused_policy():
                    old = cfs.macro_profile(curve, curve.generator, coordinates)
                with seven_policy():
                    new = cfs.macro_profile(curve, curve.generator, coordinates)
                self.assertEqual(old["extra_qubits"]-new["extra_qubits"], n)
                self.assertEqual(new["extra_qubits"], 15*n+2)
                self.assertEqual(new["gates"]["CCX"]-old["gates"]["CCX"], expected_extra)
                self.assertEqual(new["output_qubits"], len(coordinates)*n)

    def test_malformed_actions_are_rejected(self):
        invalid = [
            [Action("allocate", "t0"), Action("allocate", "t0")],
            [Action("free", "t0")],
            [Action("allocate", "X3")],
            [Action("allocate", "t0")],
            [Action("unknown", "t0")],
            [Action("update")],
            [Action("update", update=cfs.Update("add", "t0", ("X1",)))],
        ]
        for actions in invalid:
            with self.subTest(actions=actions), self.assertRaises(AssertionError):
                audit_actions(actions)
        with self.assertRaises(ValueError):
            Action("unknown").inverse()

    def test_shape_failures_leave_the_circuit_untouched(self):
        curve = DISPLAY
        n = curve.p.bit_length()
        c = LifetimeCircuit()
        left, right, target = [tuple(c.allocate(n, label) for _ in range(3))
                               for label in ("left", "right", "target")]
        missing = ((*right[0][:-1], len(c.values)+20), *right[1:])
        cases = [
            (left[:2], right, target, ("X", "Y", "Z")),
            ((left[0][:-1], *left[1:]), right, target, ("X", "Y", "Z")),
            (left, left, target, ("X", "Y", "Z")),
            (left, right, (left[0], *target[1:]), ("X", "Y", "Z")),
            (left, missing, target, ("X", "Y", "Z")),
            (left, right, target[:2], ("X", "Y", "Z")),
            (left, right, target, ("X", "X", "Z")),
            (left, right, target, ("X", "Y", "W")),
            (left, right, (), ()),
        ]
        before = (c.live.copy(), c.values.copy(), c.gates.copy(), c.peak)
        for bad_left, bad_right, bad_target, coords in cases:
            for inverse in (False, True):
                with self.subTest(coords=coords, inverse=inverse), self.assertRaises(ValueError):
                    seven_add(c, curve, bad_left, bad_right, bad_target,
                              inverse=inverse, coordinates=coords)
                self.assertEqual((c.live, c.values, c.gates, c.peak), before)
        for p in (2, 3, 8):
            with self.subTest(p=p), self.assertRaises(ValueError):
                seven_add(c, replace(curve, p=p), left, right, target)
            self.assertEqual((c.live, c.values, c.gates, c.peak), before)

    def test_scoped_binding_restores_all_functions_after_exception(self):
        original = (cfs.rcb_add, cfs._execute_update, pipeline.Circuit)
        with self.assertRaisesRegex(RuntimeError, "test rollback"):
            with seven_policy(trace=True) as observed:
                self.assertIs(cfs.rcb_add, seven_add)
                self.assertIsNot(cfs._execute_update, original[1])
                instance = pipeline.Circuit(1)
                self.assertIsInstance(instance, AuditCircuit)
                self.assertEqual(observed, [instance])
                self.assertTrue(instance.trace)
                outer = (cfs.rcb_add, cfs._execute_update, pipeline.Circuit)
                with seven_policy():
                    self.assertIs(cfs.rcb_add, seven_add)
                self.assertEqual((cfs.rcb_add, cfs._execute_update, pipeline.Circuit), outer)
                raise RuntimeError("test rollback")
        self.assertEqual((cfs.rcb_add, cfs._execute_update, pipeline.Circuit), original)


if __name__ == "__main__":
    unittest.main()
