"""Independent native-gate audit of field DAG scheduling and readout.

Each native run executes all declared point/gauge/control cases together in
bit-sliced columns. Its result is compared with affine integer arithmetic,
and every temporary wire must be zero after the macro returns.
"""

import unittest

from circuit import (Circuit, dag_plan, field_toggle, macro_profile, point_step, readout,
                     reverse_plan, run_plan)
from projective_phase import (CURVES, affine, build_readout_dag, build_step_dag,
                              evaluate_field_dag, legendre, point_phase,
                              projective)


def point_cases(curve, with_controls=False):
    cases = []
    for point in curve.subgroup():
        for gauge in range(1, curve.p):
            if with_controls:
                cases.extend((point, projective(point, gauge, curve.p), bit)
                             for bit in (0, 1))
            else:
                cases.append((point, projective(point, gauge, curve.p)))
    return cases


def allocate_point(circuit, n, cases):
    source = tuple(circuit.allocate(n, label) for label in ("X", "Y", "Z"))
    for i, reg in enumerate(source):
        circuit.set_input(reg, [case[1][i] for case in cases])
    return source


class NativeCircuitTests(unittest.TestCase):
    def assert_temporary_cleanup(self, circuit, persistent):
        live = {w for register in persistent for w in register}
        self.assertEqual(circuit.live, live)
        self.assertTrue(all(value == 0 for w, value in enumerate(circuit.values)
                            if w not in live))

    def assert_profile(self, circuit, dag, kind, policy, output_bits):
        profile = macro_profile(dag, kind, policy)
        self.assertEqual(circuit.peak, profile["peak_qubits"])
        self.assertEqual(dict(circuit.gates), profile["gates"])
        self.assertEqual(sum(circuit.gates.values()), profile["gate_count"])
        self.assertEqual(output_bits, profile["output_qubits"])

    def test_native_point_step_all_points_gauges_and_controls(self):
        curve = CURVES[0]
        self.assertEqual((curve.p, curve.q), (7, 11))
        n = curve.p.bit_length()
        cases = point_cases(curve, with_controls=True)
        self.assertEqual(len(cases), 11 * 6 * 2)
        dag = build_step_dag(curve, curve.generator)
        for policy in ("history", "eager"):
            circuit = Circuit(len(cases))
            source = allocate_point(circuit, n, cases)
            control = circuit.allocate(1, "control")
            circuit.set_input(control, [case[2] for case in cases])
            target = tuple(circuit.allocate(n, "output") for _ in range(3))
            point_step(circuit, dag, source, control, target, policy)
            results = list(zip(*(circuit.read(reg) for reg in target)))
            for (point, xyz, bit), result in zip(cases, results):
                expected = curve.add(point, curve.generator) if bit else point
                self.assertEqual(affine(result, curve.p), expected)
                values = dict(zip(("X", "Y", "Z"), xyz))
                values["control"] = bit
                self.assertEqual(result, tuple(evaluate_field_dag(dag, values)["outputs"]))
            self.assertEqual(circuit.phase, 0)
            for coordinate, reg in enumerate(source):
                self.assertEqual(circuit.read(reg), [case[1][coordinate] for case in cases])
            self.assertEqual(circuit.read(control), [case[2] for case in cases])
            self.assert_temporary_cleanup(circuit, (*source, control, *target))
            self.assert_profile(circuit, dag, "step", policy, 3 * n)

    def test_point_step_arbitrary_xor_target_and_second_application(self):
        curve = CURVES[0]
        n = curve.p.bit_length()
        cases = point_cases(curve, with_controls=True)
        dag = build_step_dag(curve, curve.generator)
        circuit = Circuit(len(cases))
        source = allocate_point(circuit, n, cases)
        control = circuit.allocate(1, "control")
        circuit.set_input(control, [case[2] for case in cases])
        target = tuple(circuit.allocate(n, "arbitrary output") for _ in range(3))
        initial = [[(index + 3 * coordinate) % (1 << n) for index in range(len(cases))]
                   for coordinate in range(3)]
        for reg, values in zip(target, initial):
            circuit.set_input(reg, values)
        point_step(circuit, dag, source, control, target)
        actual = [circuit.read(reg) for reg in target]
        for index, (_, xyz, bit) in enumerate(cases):
            values = dict(zip(("X", "Y", "Z"), xyz))
            values["control"] = bit
            expected = evaluate_field_dag(dag, values)["outputs"]
            for coordinate in range(3):
                self.assertEqual(actual[coordinate][index], initial[coordinate][index] ^ expected[coordinate])
        point_step(circuit, dag, source, control, target)
        self.assertEqual([circuit.read(reg) for reg in target], initial)
        self.assert_temporary_cleanup(circuit, (*source, control, *target))

    def test_native_readouts_all_point_gauges_and_cleanup(self):
        curve = CURVES[0]
        cases = point_cases(curve)
        self.assertEqual(len(cases), 66)
        n = curve.p.bit_length()
        for kind in ("affine", "compressed", "legendre_product", "legendre_split"):
            dag = build_readout_dag(curve, kind)
            for policy in ("history", "eager"):
                circuit = Circuit(len(cases))
                source = allocate_point(circuit, n, cases)
                output = readout(circuit, dag, source, kind, policy)
                if kind == "affine":
                    self.assertEqual(sum(map(len, output)), 2 * n)
                    expected = [(0, 0) if point is None else point for point, _ in cases]
                    self.assertEqual(list(zip(*(circuit.read(reg) for reg in output))), expected)
                    self.assertEqual(circuit.phase, 0)
                elif kind == "compressed":
                    self.assertEqual(sum(map(len, output)), n + 1)
                    expected = [(curve.p, 0) if point is None else
                                (point[0], int(point_phase(curve, point) == -1))
                                for point, _ in cases]
                    self.assertEqual(list(zip(*(circuit.read(reg) for reg in output))), expected)
                    self.assertEqual(circuit.phase, 0)
                else:
                    self.assertEqual(output, [])
                    expected_phase_bits = sum(int(point_phase(curve, point) == -1) << i
                                              for i, (point, _) in enumerate(cases))
                    self.assertEqual(circuit.phase, expected_phase_bits)
                for coordinate, reg in enumerate(source):
                    self.assertEqual(circuit.read(reg), [case[1][coordinate] for case in cases])
                self.assert_temporary_cleanup(circuit, (*source, *output))
                self.assert_profile(circuit, dag, kind, policy, sum(map(len, output)))

    def test_split_phase_infinity_guard_for_every_nonzero_gauge(self):
        curve = CURVES[0]
        cases = [(None, projective(None, scale, curve.p)) for scale in range(1, curve.p)]
        self.assertTrue(any(legendre(xyz[1], curve.p) == -1 for _, xyz in cases))
        dag = build_readout_dag(curve, "legendre_split")
        circuit = Circuit(len(cases))
        source = allocate_point(circuit, curve.p.bit_length(), cases)
        readout(circuit, dag, source, "legendre_split")
        self.assertEqual(circuit.phase, 0)
        self.assert_temporary_cleanup(circuit, source)

    def test_forward_then_reverse_plan_restores_every_wire(self):
        curve = CURVES[0]
        cases = point_cases(curve, with_controls=True)
        dag = build_step_dag(curve, curve.multiply(3, curve.generator))
        n = curve.p.bit_length()
        for policy in ("history", "eager"):
            circuit = Circuit(len(cases))
            source = allocate_point(circuit, n, cases)
            control = circuit.allocate(1, "control")
            circuit.set_input(control, [case[2] for case in cases])
            env = dict(zip(("X", "Y", "Z"), source))
            env["control"] = control
            initial = tuple(circuit.values)
            plan = dag_plan(dag, dag["outputs"], policy)
            self.assertEqual(reverse_plan(reverse_plan(plan)), plan)
            run_plan(circuit, dag, plan, env)
            run_plan(circuit, dag, reverse_plan(plan), env)
            self.assertEqual(set(env), {"X", "Y", "Z", "control"})
            self.assertEqual(tuple(circuit.values[:len(initial)]), initial)
            self.assert_temporary_cleanup(circuit, (*source, control))

    def test_allocation_rejects_dirty_release_and_reuses_clean_wires(self):
        circuit = Circuit(2)
        first = circuit.allocate(2, "first")
        circuit.set_input(first, [1, 2])
        with self.assertRaises(AssertionError):
            circuit.free(first)
        circuit.set_input(first, [0, 0])
        circuit.free(first)
        self.assertEqual(circuit.allocate(2, "reused"), first)
        self.assertEqual(circuit.peak, 2)

    def test_phase_pattern_exact_signs_with_clean_ancillas(self):
        n = 5
        circuit = Circuit(1 << n)
        source = circuit.allocate(n, "phase source")
        circuit.set_input(source, list(range(1 << n)))
        conditions = [(source[0], 0), (source[1], 1), (source[2], 1),
                      (source[3], 0), (source[4], 1)]
        circuit.phase_pattern(conditions)
        expected = sum(int(all(((value >> wire) & 1) == bit for wire, bit in conditions)) << value
                       for value in range(1 << n))
        self.assertEqual(circuit.phase, expected)
        self.assertEqual(circuit.read(source), list(range(1 << n)))
        self.assert_temporary_cleanup(circuit, (source,))
        self.assertEqual(circuit.peak, n + len(conditions) - 2)

    def test_field_toggle_constant_boolean_and_alias_specializations(self):
        # The P=(1,1) point-step fixture simplifies several Boolean branches.
        # Exercise every specialized source shape with independent arithmetic.
        p, n = 7, 3
        cases = [(a, b, c, d) for a in range(p) for b in range(p)
                 for c in (0, 1) for d in (0, 1)]
        sources = ("A", "B", "c", "d", 0, 2, 6)
        for operation in ("add", "sub", "mul"):
            for left in sources:
                for right in sources:
                    circuit = Circuit(len(cases))
                    env = {name: circuit.allocate(width, name)
                           for name, width in (("A", n), ("B", n), ("c", 1), ("d", 1))}
                    for index, reg in enumerate(env.values()):
                        circuit.set_input(reg, [case[index] for case in cases])
                    target = circuit.allocate(n, "arbitrary field toggle target")
                    old_target = [i % (1 << n) for i in range(len(cases))]
                    circuit.set_input(target, old_target)
                    field_toggle(circuit, p, {"op": operation, "args": [left, right]}, env, target)
                    expected = []
                    for old, case in zip(old_target, cases):
                        values = dict(zip(("A", "B", "c", "d"), case))
                        a = left if isinstance(left, int) else values[left]
                        b = right if isinstance(right, int) else values[right]
                        value = a + b if operation == "add" else a - b if operation == "sub" else a * b
                        expected.append(old ^ (value % p))
                    self.assertEqual(circuit.read(target), expected, (operation, left, right))
                    for index, reg in enumerate(env.values()):
                        self.assertEqual(circuit.read(reg), [case[index] for case in cases])
                    self.assert_temporary_cleanup(circuit, (*env.values(), target))


if __name__ == "__main__":
    unittest.main()
