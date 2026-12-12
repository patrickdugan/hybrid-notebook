from collections import Counter
import unittest

from circuit import Circuit
from projective_phase import (CURVES, affine, projective, point_phase,
                               projective_phase, rcb_add as reference_add)
from rcb_reversible import (inplace_add, inplace_multiply_add, inplace_scale_add,
                            macro_profile, rcb_add, rcb_step)


def register_columns(circuit, n, rows, label):
    registers = tuple(circuit.allocate(n, label) for _ in range(len(rows[0])))
    for j, register in enumerate(registers):
        circuit.set_input(register, [row[j] for row in rows])
    return registers


class ReversibleRCBTests(unittest.TestCase):
    def test_inplace_modular_add_and_inverse(self):
        for p in (7, 11):
            rows = [(a, b) for a in range(p) for b in range(p)]
            c = Circuit(len(rows))
            a, b = register_columns(c, p.bit_length(), rows, "input")
            inplace_add(c, p, a, b)
            self.assertEqual(c.read(b), [(x + y) % p for x, y in rows])
            inplace_add(c, p, a, b, subtract=True)
            self.assertEqual(c.read(a), [x for x, _ in rows])
            self.assertEqual(c.read(b), [y for _, y in rows])
            self.assertEqual(len(c.live), 2 * p.bit_length())

    def test_inplace_multiply_add_and_public_scale(self):
        p = 7
        rows = [(a, b, t) for a in range(p) for b in range(p) for t in range(p)]
        c = Circuit(len(rows))
        a, b, target = register_columns(c, p.bit_length(), rows, "input")
        inplace_multiply_add(c, p, a, b, target)
        self.assertEqual(c.read(target), [(t + x * y) % p for x, y, t in rows])
        inplace_multiply_add(c, p, a, b, target, subtract=True)
        for coefficient in (0, 1, 3, p - 1):
            inplace_scale_add(c, p, a, target, coefficient)
            self.assertEqual(c.read(target), [(t + coefficient * x) % p for x, _, t in rows])
            inplace_scale_add(c, p, a, target, coefficient, subtract=True)
        self.assertEqual(c.read(target), [t for _, _, t in rows])
        self.assertEqual(len(c.live), 3 * p.bit_length())

    def test_complete_group_addition_all_pairs_and_nontrivial_gauges(self):
        for curve in CURVES:
            points = curve.subgroup()
            rows = [(projective(a, s, curve.p), projective(b, t, curve.p), a, b)
                    for a in points for b in points for s, t in ((1, 1), (2, 3), (3, 2))]
            c = Circuit(len(rows))
            left = register_columns(c, curve.p.bit_length(), [x[0] for x in rows], "left")
            right = register_columns(c, curve.p.bit_length(), [x[1] for x in rows], "right")
            target = tuple(c.allocate(curve.p.bit_length(), "target") for _ in range(3))
            rcb_add(c, curve, left, right, target)
            outputs = list(zip(*(c.read(r) for r in target)))
            for row, actual in zip(rows, outputs):
                self.assertEqual(actual, reference_add(curve, row[0], row[1]))
                self.assertEqual(affine(actual, curve.p), curve.add(row[2], row[3]))
            forward_counts = Counter(c.gates)
            rcb_add(c, curve, left, right, target, inverse=True)
            self.assertEqual(c.gates, forward_counts + forward_counts)
            for register in target:
                self.assertTrue(all(v == 0 for v in c.read(register)))
                c.free(register)
            self.assertEqual(list(zip(*(c.read(r) for r in left))), [row[0] for row in rows])
            self.assertEqual(list(zip(*(c.read(r) for r in right))), [row[1] for row in rows])
            self.assertEqual(len(c.live), 6 * curve.p.bit_length())

    def test_controlled_public_add_and_inverse(self):
        for curve in CURVES:
            public = curve.multiply(3, curve.generator)
            rows = [(projective(point, scale, curve.p), bit, point)
                    for point in curve.subgroup() for scale in (1, 2, 3) for bit in (0, 1)]
            c = Circuit(len(rows))
            source = register_columns(c, curve.p.bit_length(), [r[0] for r in rows], "source")
            control = c.allocate(1, "control")
            c.set_input(control, [r[1] for r in rows])
            target = tuple(c.allocate(curve.p.bit_length(), "target") for _ in range(3))
            rcb_step(c, curve, public, source, control, target)
            outputs = list(zip(*(c.read(r) for r in target)))
            for row, actual in zip(rows, outputs):
                self.assertEqual(affine(actual, curve.p), curve.add(row[2], public if row[1] else None))
            forward_counts = Counter(c.gates)
            forward_peak = c.peak
            rcb_step(c, curve, public, source, control, target, inverse=True)
            self.assertEqual(c.gates, forward_counts + forward_counts)
            self.assertEqual(c.peak, forward_peak)
            for register in target:
                self.assertTrue(all(v == 0 for v in c.read(register)))
                c.free(register)
            self.assertEqual(list(zip(*(c.read(r) for r in source))), [r[0] for r in rows])
            self.assertEqual(c.read(control), [r[1] for r in rows])

    def test_profile_includes_controlled_point_and_arithmetic_scratch(self):
        for curve in CURVES:
            profile = macro_profile(curve, curve.generator)
            self.assertEqual(profile["extra_qubits"], 17 * curve.p.bit_length() + 2)
            self.assertGreater(profile["gates"]["CCX"], 0)

    def test_identity_public_point_uses_zero_z(self):
        curve = CURVES[0]
        rows = [(projective(point, 2, curve.p), bit, point)
                for point in curve.subgroup() for bit in (0, 1)]
        c = Circuit(len(rows))
        source = register_columns(c, curve.p.bit_length(), [r[0] for r in rows], "source")
        control = c.allocate(1, "control")
        c.set_input(control, [r[1] for r in rows])
        target = tuple(c.allocate(curve.p.bit_length(), "target") for _ in range(3))
        rcb_step(c, curve, None, source, control, target)
        outputs = list(zip(*(c.read(r) for r in target)))
        self.assertEqual([affine(v, curve.p) for v in outputs], [r[2] for r in rows])
        rcb_step(c, curve, None, source, control, target, inverse=True)
        for register in target:
            c.free(register)
        self.assertEqual(c.read(control), [r[1] for r in rows])

    def test_phase_tail_computes_only_yz_and_erases_it(self):
        for curve in CURVES:
            public = curve.multiply(3, curve.generator)
            rows = [(projective(point, scale, curve.p), bit, point)
                    for point in curve.subgroup() for scale in (1, 2, 3) for bit in (0, 1)]
            c = Circuit(len(rows))
            source = register_columns(c, curve.p.bit_length(), [r[0] for r in rows], "source")
            control = c.allocate(1, "control")
            c.set_input(control, [r[1] for r in rows])
            target = tuple(c.allocate(curve.p.bit_length(), "phase target") for _ in range(2))
            rcb_step(c, curve, public, source, control, target, coordinates=("Y", "Z"))
            yz_values = list(zip(*(c.read(r) for r in target)))
            for row, yz in zip(rows, yz_values):
                expected_xyz = reference_add(curve, row[0], projective(public if row[1] else None))
                self.assertEqual(yz, expected_xyz[1:])
                expected_point = curve.add(row[2], public if row[1] else None)
                self.assertEqual(projective_phase(curve, (0, *yz)), point_phase(curve, expected_point))
            forward_counts = Counter(c.gates)
            rcb_step(c, curve, public, source, control, target, inverse=True, coordinates=("Y", "Z"))
            self.assertEqual(c.gates, forward_counts + forward_counts)
            for reg in target:
                c.free(reg)
            self.assertEqual(len(c.live), 3 * curve.p.bit_length() + 1)
            self.assertEqual(c.read(control), [r[1] for r in rows])
            self.assertEqual(list(zip(*(c.read(r) for r in source))), [r[0] for r in rows])

    def test_phase_tail_width_and_gate_profile(self):
        for curve in CURVES:
            full = macro_profile(curve, curve.generator)
            tail = macro_profile(curve, curve.generator, coordinates=("Y", "Z"))
            self.assertEqual(tail["peak_qubits"], full["peak_qubits"] - curve.p.bit_length())
            self.assertEqual(tail["extra_qubits"], 17 * curve.p.bit_length() + 2)
            self.assertEqual(tail["output_qubits"], 2 * curve.p.bit_length())
            self.assertLess(tail["gates"]["CCX"], full["gates"]["CCX"])


if __name__ == "__main__":
    unittest.main()
