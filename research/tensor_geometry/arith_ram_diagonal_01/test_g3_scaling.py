"""Unit tests for Gate G3 scaling sweep and bitonic comparator accounting."""
from __future__ import annotations

import unittest

import g3_scaling as g3


class TestGateG3Scaling(unittest.TestCase):
    def test_comparator_formula_all_pow2(self) -> None:
        for k in range(4, 17):
            n = 1 << k
            stages, comps = g3.count_bitonic_schedule_exact(n)
            self.assertEqual(stages, k * (k + 1) // 2)
            self.assertEqual(comps, n * k * (k + 1) // 4)
            self.assertEqual(comps, g3.bitonic_comparator_formula(n))

    def test_literal_trivalent_calibration_exact(self) -> None:
        checks = g3.cross_check_literal_bitonic_builds()
        self.assertEqual(len(checks), 4)
        for c in checks:
            self.assertTrue(c["exact_gate_match"])
            self.assertEqual(c["literal_trivalent_gates"], c["predicted_trivalent_gates"])

    def test_deterministic_sweep_and_overflow_detection(self) -> None:
        res = g3.run_g3_deterministic_sweep()
        self.assertEqual(res["grid_points"], 52)
        # For W=8, n=512..65536 (8 points) must flag timestamps_fit_in_word == False!
        self.assertEqual(len(res["timestamp_word_overflow_cases"]), 8)
        for pt in res["non_pow2_padding_controls"]:
            # n_raw = 2^k + 1 forces comparator jump > 2.0x vs 2^k
            if pt["n_raw"] in (17, 65, 257, 4097, 32769):
                self.assertGreater(pt["comparator_jump_vs_prev_pow2"], 2.0)


if __name__ == "__main__":
    unittest.main()
