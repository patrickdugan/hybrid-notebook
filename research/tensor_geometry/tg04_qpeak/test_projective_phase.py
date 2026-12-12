import unittest
from unittest.mock import patch

from projective_phase import (
    CURVES, Curve, DAG, RCB_PROGRAM, affine, build_oracle_dag, build_readout_dag,
    build_step_dag, evaluate_dag, evaluate_field_dag, legendre, point_phase,
    projective, projective_phase, public_doubles, rcb_add, split_projective_phase,
    fourier_width_certificate,
)


class ProjectivePhaseTests(unittest.TestCase):
    def test_rcb_all_point_pairs_including_exceptional_cases(self):
        self.assertEqual(len(RCB_PROGRAM), 40)
        for curve in CURVES:
            points = curve.subgroup()
            self.assertEqual(set(points), set(curve.points()))
            for left in points:
                for right in points:
                    got = rcb_add(curve, projective(left), projective(right))
                    self.assertEqual(affine(got, curve.p), curve.add(left, right))

    def test_rcb_independent_projective_gauges(self):
        for curve in CURVES:
            p = curve.p
            for point in curve.subgroup():
                neg = None if point is None else (point[0], -point[1] % p)
                for left_gauge in range(1, p):
                    for right_gauge in range(1, p):
                        left = projective(point, left_gauge, p)
                        right = projective(neg, right_gauge, p)
                        self.assertIsNone(affine(rcb_add(curve, left, right), p))

    def test_legendre_negation_and_exact_balance(self):
        for curve in CURVES:
            phase = [point_phase(curve, point) for point in curve.subgroup()]
            self.assertEqual(phase.count(1), (curve.q+1)//2)
            self.assertEqual(phase.count(-1), (curve.q-1)//2)
            for value in range(1, curve.p):
                self.assertEqual(legendre(-value, curve.p), -legendre(value, curve.p))

    def test_phase_is_gauge_invariant(self):
        for curve in CURVES:
            for point in curve.subgroup():
                expected = point_phase(curve, point)
                for gauge in range(1, curve.p):
                    xyz = projective(point, gauge, curve.p)
                    self.assertEqual(projective_phase(curve, xyz), expected)
                    self.assertEqual(split_projective_phase(curve, xyz), expected)

    def test_infinity_requires_split_guard(self):
        curve = CURVES[0]
        gauge = next(z for z in range(1, curve.p) if legendre(z, curve.p) == -1)
        infinity = projective(None, gauge, curve.p)
        naive_split = (-1 if legendre(infinity[1], curve.p) == -1 else 1)
        self.assertEqual(naive_split, -1)
        self.assertEqual(projective_phase(curve, infinity), 1)
        self.assertEqual(split_projective_phase(curve, infinity), 1)

    def test_invalid_all_zero_projective_point_is_rejected(self):
        with self.assertRaises(ValueError):
            affine((0, 0, 0), 7)
        with self.assertRaises(ValueError):
            projective(None, 0, 7)

    def test_public_compiler_does_not_enumerate_orbit(self):
        curve = CURVES[0]
        key = curve.multiply(3, curve.generator)
        with patch.object(Curve, "subgroup", side_effect=AssertionError("orbit enumeration")), \
             patch.object(Curve, "points", side_effect=AssertionError("curve enumeration")):
            dag = build_oracle_dag(curve, key)
        self.assertEqual(dag["public_point_precomputation_count"], 2*(curve.q-1).bit_length())
        self.assertEqual(len(dag["public_doubles"]), dag["public_point_precomputation_count"])

    def test_public_double_chains_match_independent_scalar_multiply(self):
        for curve in CURVES:
            for key in (curve.generator, curve.multiply(3, curve.generator)):
                chain = public_doubles(curve, key, 7)
                self.assertEqual(chain, [curve.multiply(1 << j, key) for j in range(7)])

    def test_step_dag_all_controls_and_gauges(self):
        for curve in CURVES:
            fixed = curve.multiply(3, curve.generator)
            dag = build_step_dag(curve, fixed)
            self.assertEqual(dag["input_widths"]["control"], 1)
            for point in curve.subgroup():
                for gauge in range(1, curve.p):
                    xyz = projective(point, gauge, curve.p)
                    for control in (0, 1):
                        inputs = dict(zip(("X", "Y", "Z"), xyz))
                        inputs["control"] = control
                        got = evaluate_field_dag(dag, inputs)["outputs"]
                        self.assertEqual(affine(got, curve.p), curve.add(point, fixed) if control else point)

    def test_readouts_all_subgroup_points_and_gauges(self):
        for curve in CURVES:
            dags = {kind: build_readout_dag(curve, kind)
                    for kind in ("affine", "compressed", "legendre_product", "legendre_split")}
            for point in curve.subgroup():
                for gauge in range(1, curve.p):
                    inputs = dict(zip(("X", "Y", "Z"), projective(point, gauge, curve.p)))
                    self.assertEqual(tuple(evaluate_field_dag(dags["affine"], inputs)["outputs"]),
                                     (0, 0) if point is None else point)
                    compressed = evaluate_field_dag(dags["compressed"], inputs)["outputs"]
                    label = (curve.p if inputs["Z"] == 0 else compressed[0], int(compressed[1] == curve.p-1))
                    self.assertEqual(label, (curve.p, 0) if point is None else
                                     (point[0], int(point_phase(curve, point) == -1)))
                    for kind in ("legendre_product", "legendre_split"):
                        self.assertEqual(evaluate_field_dag(dags[kind], inputs)["phase"], point_phase(curve, point))

    def test_compressed_labels_are_injective(self):
        for curve in CURVES:
            labels = [(curve.p, 0) if point is None else (point[0], int(point_phase(curve, point) == -1))
                      for point in curve.subgroup()]
            self.assertEqual(len(set(labels)), curve.q)
            readout = build_readout_dag(curve, "compressed")
            self.assertEqual(readout["compressed_epilogue"]["retained_output_bits"], (curve.p-1).bit_length()+1)

    def test_complete_public_oracle_small_binary_register(self):
        for curve in CURVES:
            key = curve.multiply(3, curve.generator)
            dags = {kind: build_oracle_dag(curve, key, scalar_bits=2, output=kind)
                    for kind in ("affine", "legendre_product", "legendre_split")}
            for a in range(4):
                for b in range(4):
                    point = curve.add(curve.multiply(a, curve.generator), curve.multiply(b, key))
                    for kind, dag in dags.items():
                        got = evaluate_dag(dag, a, b)
                        self.assertEqual(affine(got["point"], curve.p), point)
                        if kind == "affine":
                            self.assertEqual(tuple(got["outputs"]), (0, 0) if point is None else point)
                        else:
                            self.assertEqual(got["phase"], point_phase(curve, point))

    def test_modulus_condition_is_enforced(self):
        curve = Curve(5, 2, 1, (0, 1), 7)
        with self.assertRaises(ValueError):
            build_oracle_dag(curve, curve.generator)
        with self.assertRaises(ValueError):
            build_readout_dag(curve, "legendre_product")

    def test_ssa_dependencies_and_logarithmic_power_builder(self):
        for exponent in (0, 1, 3, 31, 255, 65535):
            dag = DAG(7)
            target = dag.exponent("base", exponent)
            self.assertLessEqual(len(dag.nodes), 2*max(1, exponent.bit_length()))
            seen = {"base"}
            for node in dag.nodes:
                self.assertNotIn(node["name"], seen)
                self.assertTrue(all(isinstance(arg, int) or arg in seen for arg in node["args"]))
                seen.add(node["name"])
            for base in range(7):
                container = {"p": 7, "nodes": dag.nodes, "outputs": [target], "phase_terms": []}
                self.assertEqual(evaluate_field_dag(container, {"base": base})["outputs"][0], pow(base, exponent, 7))

    def test_finite_fourier_width_certificate(self):
        for q in (3, 7, 11, 13, 17, 19):
            certificate = fourier_width_certificate(q)
            self.assertEqual(certificate["extra_ancillas"], 0)
            self.assertEqual(certificate["register_qubits"], (q-1).bit_length())
            self.assertLessEqual(certificate["qft_two_level_rotations"], q*(q-1)//2)
            self.assertLess(certificate["maximum_reconstruction_residual"], 2e-12)

    def test_direct_first_step_preserves_canonical_output_and_phase(self):
        for curve in CURVES:
            key = curve.multiply(3, curve.generator)
            for kind in ("affine", "compressed", "legendre_product", "legendre_split"):
                ordinary = build_oracle_dag(curve, key, scalar_bits=2, output=kind)
                direct = build_oracle_dag(curve, key, scalar_bits=2, output=kind, first_step_direct=True)
                self.assertLess(len(direct["nodes"]), len(ordinary["nodes"]))
                for a in range(4):
                    for b in range(4):
                        left, right = evaluate_dag(ordinary, a, b), evaluate_dag(direct, a, b)
                        self.assertEqual(affine(left["point"], curve.p), affine(right["point"], curve.p))
                        if kind in ("affine", "compressed"):
                            self.assertEqual(left["outputs"], right["outputs"])
                        self.assertEqual(left["phase"], right["phase"])


if __name__ == "__main__":
    unittest.main()
