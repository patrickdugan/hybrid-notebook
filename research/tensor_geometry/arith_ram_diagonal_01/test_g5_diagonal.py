"""Unit tests for Gate G5 exact rational two-error ledger and conditional diagonal."""
from __future__ import annotations

import unittest

import g5_diagonal_ledger as g5


class TestGateG5DiagonalLedger(unittest.TestCase):
    def test_full_g5_suite(self) -> None:
        res = g5.run_g5_suite()
        self.assertEqual(res["status"], "PASS")

        # Verify rank-1 exponential-denominator sharpness counterexample
        sharp = res["robust_cut_rank_and_denom_sharpness"]["exponential_denominator_counterexample_A_ij_L_pow_i_minus_j"]
        self.assertEqual(len(sharp), 3)
        for c in sharp:
            self.assertEqual(c["exact_rational_rank_A"], 1)
            self.assertEqual(c["clearing_exponent_B"], c["expected_B_formula"])
            self.assertTrue(c["denom_price_exceeds_m"])

        # Verify truncation order and both truncation negative controls
        tr = res["truncation_order_lem_digits"]
        self.assertTrue(tr["manuscript_low_then_high"]["low_error_abs_le_2_neg_z"])
        self.assertTrue(tr["manuscript_low_then_high"]["high_error_meets_z"])
        self.assertTrue(tr["negative_control_naive_ungrouped_order"]["destroys_absolute_bound"])
        self.assertTrue(tr["negative_control_insufficient_c_H"]["high_error_fails_integrality"])

        # Verify all 6 premise-breaking negative controls neutralize the contradiction
        ctrls = res["conditional_diagonal_and_controls"]["premise_breaking_negative_controls"]
        self.assertEqual(len(ctrls), 6)
        for name, c in ctrls.items():
            self.assertFalse(c["contradiction_triggered"], f"Control {name} should break contradiction")


if __name__ == "__main__":
    unittest.main()
