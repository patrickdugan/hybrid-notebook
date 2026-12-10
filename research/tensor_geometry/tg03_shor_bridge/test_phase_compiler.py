import unittest

import numpy as np

from elliptic_cpu import CURVES
from phase_compiler import anf_monomials, apply_phase_monomials, compile_public_phase, evaluate_anf, public_phase_bit, run_study


class PhaseCompilerTests(unittest.TestCase):
    def test_known_nonlinear_truth_function(self):
        truth = [1 ^ (x & 1) ^ (((x >> 1) & 1) & ((x >> 2) & 1)) for x in range(8)]
        self.assertEqual(anf_monomials(truth), [0, 1, 6])

    def test_gate_phase_on_all_basis_states(self):
        state = np.arange(1, 9, dtype=float) / np.sqrt(204)
        expected = [(-1) ** (1 ^ (x & 1) ^ (((x >> 1) & 1) & ((x >> 2) & 1))) * state[x]
                    for x in range(8)]
        np.testing.assert_array_equal(apply_phase_monomials(state, [0, 1, 6]), expected)

    def test_public_key_changes_the_compiled_oracle(self):
        curve = next(curve for curve in CURVES if curve.q == 7)
        first = compile_public_phase(curve, curve.generator)
        key = curve.multiply(2, curve.generator)
        second = compile_public_phase(curve, key)
        self.assertNotEqual(first["truth"], second["truth"])
        for assignment in range(64):
            a, b = assignment % 8, assignment // 8
            self.assertEqual(evaluate_anf(second["monomials"], assignment), public_phase_bit(curve, key, a, b))

    def test_padding_has_identity_phase(self):
        curve = next(curve for curve in CURVES if curve.q == 11)
        compiled = compile_public_phase(curve, curve.multiply(2, curve.generator))
        for b in range(16):
            for a in range(16):
                if a >= 11 or b >= 11:
                    self.assertEqual(evaluate_anf(compiled["monomials"], a + 16 * b), 0)

    def test_truth_domain_validation(self):
        for truth in ([], [0, 1, 0], [0, 2]):
            with self.assertRaises(ValueError):
                anf_monomials(truth)

    def test_complete_compiler_replay_and_scope(self):
        result = run_study()
        self.assertEqual(result["compiled_public_oracles"], 3)
        self.assertEqual(result["checks"], 64 + 256 + 1024 + 15)
        for row in result["cases"]:
            self.assertEqual(row["abstract_phase_output_ancillas"], 0)
            self.assertTrue(row["preprocessing_is_per_public_key"])
            self.assertTrue(row["setup_contains_classical_discrete_log_lookup"])
            self.assertEqual(row["distinct_subgroup_elements_enumerated_per_public_key"], row["curve"]["group_order"])
            self.assertFalse(row["polynomial_scale_construction_established"])
            self.assertFalse(row["semiclassical_recycling_composed"])
            self.assertEqual(row["classical_truth_table_entries"], 4 ** row["input_bits_per_scalar"])


if __name__ == "__main__":
    unittest.main()
