"""Native cross-composition and hard-cap checks for the public mixed policy."""

from collections import Counter
from dataclasses import replace
import json
from pathlib import Path
import unittest

from budgeted import (BudgetAuditCircuit, BudgetExceeded, budgeted_add, cfs,
                      compile_choices, core_profiles, fixed_row, mixed_policy,
                      pipeline, prepare)
from projective_phase import CURVES, Curve, affine, projective, rcb_add as reference_add


ROOT = Path(__file__).resolve().parent
DISPLAY = CURVES[-1]
FIXTURES = (*CURVES, Curve(31, 1, 23, (1, 5), 29))


def columns(circuit, n, rows, label):
    registers = tuple(circuit.allocate(n, label) for _ in rows[0])
    for index, register in enumerate(registers):
        circuit.set_input(register, [row[index] for row in rows])
    return registers


def snapshot(circuit):
    return (circuit.live.copy(), circuit.values.copy(), circuit.gates.copy(),
            circuit.labels.copy(), circuit.peak, circuit.macro_calls.copy())


class BudgetedTests(unittest.TestCase):
    def test_all_four_cross_compositions_on_q17_points_and_gauges(self):
        curve, n = DISPLAY, DISPLAY.p.bit_length()
        points = curve.subgroup()
        self.assertEqual(set(points), set(curve.points()))
        rows = [(projective(point, gauge, curve.p), bit, point)
                for point in points for gauge in range(1, curve.p) for bit in (0, 1)]
        for public in points:
            for coordinates in (("X", "Y", "Z"), ("Y", "Z")):
                profiles = core_profiles(curve, coordinates)
                gap = profiles["eight"]["scratch_qubits"]-profiles["seven"]["scratch_qubits"]
                self.assertEqual(gap, n)
                ports = (3+len(coordinates))*n+1
                selected = 3*n if public is None else 3*n-1
                cap = ports+selected+profiles["eight"]["scratch_qubits"]
                for forward_choice in ("eight", "seven"):
                    for inverse_choice in ("eight", "seven"):
                        with self.subTest(public=public, coordinates=coordinates,
                                          forward=forward_choice, inverse=inverse_choice):
                            c = BudgetAuditCircuit(len(rows), cap=cap)
                            source = columns(c, n, [row[0] for row in rows], "source")
                            control = c.allocate(1, "scalar control")
                            c.set_input(control, [row[1] for row in rows])
                            target = tuple(c.allocate(n, "target") for _ in coordinates)
                            initial_live, initial_values = c.live.copy(), c.values.copy()
                            protected = {w: c.values[w] for reg in (*source, control) for w in reg}
                            with mixed_policy(cap):
                                # Keeping n public zero wires live forces seven while
                                # the eight-field cap remains fixed for the whole run.
                                padding = c.allocate(gap, "public headroom test") if forward_choice == "seven" else ()
                                cfs.rcb_step(c, curve, public, source, control, target,
                                             coordinates=coordinates)
                                c.free(padding)
                                self.assertEqual(c.macro_calls[-1]["choice"], forward_choice)
                                actual = list(zip(*(c.read(register) for register in target)))
                                for row, got in zip(rows, actual, strict=True):
                                    xyz, bit, point = row
                                    other = public if bit else None
                                    expected = reference_add(curve, xyz, projective(other))
                                    self.assertEqual(got, tuple(expected["XYZ".index(axis)] for axis in coordinates))
                                    self.assertEqual(affine(expected, curve.p), curve.add(point, other))
                                self.assertEqual(c.live, initial_live)
                                self.assertEqual({w: c.values[w] for w in protected}, protected)
                                padding = c.allocate(gap, "public headroom test") if inverse_choice == "seven" else ()
                                cfs.rcb_step(c, curve, public, source, control, target,
                                             inverse=True, coordinates=coordinates)
                                c.free(padding)
                            self.assertEqual([call["choice"] for call in c.macro_calls],
                                             [forward_choice, inverse_choice])
                            self.assertEqual([call["inverse"] for call in c.macro_calls], [False, True])
                            self.assertEqual(c.live, initial_live)
                            self.assertEqual(c.values, initial_values+[0]*(len(c.values)-len(initial_values)))
                            self.assertEqual(c.phase, 0)
                            self.assertEqual(c.peak, cap)
                            self.assertEqual(c.gates["CCX"],
                                             profiles[forward_choice]["gates"]["CCX"]
                                             + profiles[inverse_choice]["gates"]["CCX"])
                            for call in c.macro_calls:
                                self.assertEqual(call["actual_peak"], call["required_peak"])
                                self.assertEqual(call["required_peak"], cap)
                                self.assertEqual(call["gates"], profiles[call["choice"]]["gates"])

    def test_measured_core_scratch_and_ccx_differences(self):
        for curve in FIXTURES:
            n = curve.p.bit_length()
            for coordinates in (("X", "Y", "Z"), ("Y", "Z")):
                profiles = core_profiles(curve, coordinates)
                self.assertEqual(profiles["eight"]["scratch_qubits"], 13*n+3)
                self.assertEqual(profiles["seven"]["scratch_qubits"], 12*n+3)
                self.assertEqual(profiles["seven"]["gates"]["CCX"]-profiles["eight"]["gates"]["CCX"],
                                 576*n*n+576*n+240)

    def test_no_feasible_point_macro_fails_before_native_mutation(self):
        curve, n = DISPLAY, DISPLAY.p.bit_length()
        c = BudgetAuditCircuit(1, cap=86)
        left = columns(c, n, [projective(curve.generator, 2, curve.p)], "left")
        right = columns(c, n, [projective(curve.generator, 3, curve.p)], "right")
        target = tuple(c.allocate(n, "target") for _ in range(3))
        before = snapshot(c)
        with self.assertRaisesRegex(BudgetExceeded, "at least 87"):
            budgeted_add(c, curve, left, right, target, cap=86)
        self.assertEqual(snapshot(c), before)

    def test_allocator_enforces_readout_and_cleanup_caps_before_mutation(self):
        c = BudgetAuditCircuit(1, trace=True, cap=4)
        kept = c.allocate(3, "retained output")
        c.set_input(kept, [5])
        for context in ("readout", "cleanup step 3"):
            c.context = context
            before = snapshot(c)
            with self.assertRaises(BudgetExceeded):
                c.allocate(2, "readout or cleanup scratch")
            self.assertEqual(snapshot(c), before)
        remaining = c.allocate(1, "last permitted wire")
        self.assertEqual(c.peak, 4)
        c.free(remaining)
        for width in (-1, True, 1.5):
            with self.subTest(width=width), self.assertRaises(ValueError):
                c.allocate(width, "invalid width")
        self.assertEqual(c.read(kept), [5])

    def test_shape_errors_fail_before_dispatch(self):
        curve, n = DISPLAY, DISPLAY.p.bit_length()
        c = BudgetAuditCircuit(cap=200)
        left, right, target = [tuple(c.allocate(n, label) for _ in range(3))
                               for label in ("left", "right", "target")]
        before = snapshot(c)
        cases = [
            (left[:2], right, target, ("X", "Y", "Z")),
            (left, left, target, ("X", "Y", "Z")),
            (left, right, (left[0], *target[1:]), ("X", "Y", "Z")),
            (left, right, target, ("X", "X", "Z")),
            (left, right, target, ("X", "Y", "A")),
            (left, right, target[:2], ("X", "Y", "Z")),
            (left, ((*right[0][:-1], 999), *right[1:]), target, ("X", "Y", "Z")),
        ]
        for args in cases:
            with self.subTest(args=args), self.assertRaises(ValueError):
                budgeted_add(c, curve, *args[:3], coordinates=args[3], cap=200)
            self.assertEqual(snapshot(c), before)
        for p in (-7, 2, 3, 8):
            with self.subTest(p=p), self.assertRaises(ValueError):
                budgeted_add(c, replace(curve, p=p), left, right, target, cap=200)
            self.assertEqual(snapshot(c), before)

    def test_scope_rollback_and_cap_validation(self):
        original = (cfs.rcb_add, cfs._execute_update, pipeline.Circuit)
        with self.assertRaisesRegex(RuntimeError, "test rollback"):
            with mixed_policy(150, trace=True) as observed:
                circuit = pipeline.Circuit(1)
                self.assertIsInstance(circuit, BudgetAuditCircuit)
                self.assertEqual(circuit.cap, 150)
                self.assertTrue(circuit.trace)
                self.assertEqual(observed, [circuit])
                outer = (cfs.rcb_add, cfs._execute_update, pipeline.Circuit)
                with mixed_policy(120) as nested:
                    inner = pipeline.Circuit(1)
                    self.assertEqual(inner.cap, 120)
                    self.assertEqual(nested, [inner])
                self.assertEqual((cfs.rcb_add, cfs._execute_update, pipeline.Circuit), outer)
                raise RuntimeError("test rollback")
        self.assertEqual((cfs.rcb_add, cfs._execute_update, pipeline.Circuit), original)
        for cap in (-1, True, 1.5, "120"):
            with self.subTest(cap=cap), self.assertRaises(ValueError):
                with mixed_policy(cap):
                    pass

    def _verify_replay(self, prepared, row):
        examples = [(0, 0), (1, 0), (0, 1), (16, 1), (31, 31), (19, 23)]
        with mixed_policy(row["capacity"], trace=True) as observed:
            replay = pipeline.execute(prepared, row, examples=examples)
        self.assertEqual(len(observed), 1)
        c = observed[0]
        for plan, call in zip(row["point_call_plan"], c.macro_calls, strict=True):
            self.assertEqual({key: call[key] for key in plan}, plan)
            self.assertEqual(call["actual_peak"], plan["required_peak"])
            self.assertLessEqual(call["actual_peak"], row["capacity"])
        self.assertEqual(c.gates, Counter(row["gates"]))
        self.assertEqual(c.peak, row["peak_qubits"])
        self.assertEqual(replay["status"], "PASS")
        self.assertTrue(replay["inputs_preserved"])
        self.assertTrue(replay["clean_ancillas_verified"])
        self.assertEqual(len(c.live), 2*prepared["ns"]+row["retained_output_qubits"])
        return c

    def test_fixed_path_all_readouts_and_persistent_outputs(self):
        native = json.loads((ROOT.parent/"tg04_qpeak"/"results"/"native.json").read_bytes())
        case = next(case for case in native["cases"]
                    if case["curve"]["q"] == 17 and case["fixture_scalar_for_audit_only"] == 3)
        prepared = prepare(DISPLAY, tuple(case["public_key"]))
        expected = {"affine": (128, 1357280), "compressed": (125, 1367850),
                    "legendre_product": (120, 1401800), "legendre_split": (120, 1408846)}
        for kind, (cap, gates) in expected.items():
            with self.subTest(kind=kind):
                old = case["results"][kind]["schedule"]
                row = fixed_row(prepared, old, cap)
                self.assertEqual(row["weighted_gate_cost"], gates)
                self.assertEqual(row["peak_qubits"], cap)
                for key in ("forward", "cleanup", "apex_mask"):
                    self.assertEqual(row[key], old[key])
                circuit = self._verify_replay(prepared, row)
                if kind.startswith("legendre"):
                    self.assertEqual(row["choice_counts"], {"direct": 4, "eight": 16, "seven": 12})
                else:
                    self.assertGreater(row["retained_output_qubits"], 0)
                    self.assertTrue(any(call["stage"] == "cleanup" for call in circuit.macro_calls))

    def test_optimized_minimum_peak_path_and_native_choices(self):
        public = DISPLAY.multiply(3, DISPLAY.generator)
        prepared = prepare(DISPLAY, public)
        row = compile_choices(prepared, "legendre_product", frontier=False)["minimum_peak"]
        self.assertEqual((row["capacity"], row["peak_qubits"], row["weighted_gate_cost"]),
                         (120, 120, 1354760))
        self.assertEqual(row["choice_counts"], {"direct": 8, "eight": 20, "seven": 8})
        self._verify_replay(prepared, row)


if __name__ == "__main__":
    unittest.main()
