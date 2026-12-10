"""Independent matrix, adversarial, and exhaustive small controls."""

from pathlib import Path
import sys
import unittest

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
import tensor_boundary as tb


class TensorBoundaryTests(unittest.TestCase):
    def test_local_grouping_counts_coherence_entries(self):
        p = np.array([0.6, 0.3, 0.1])
        for c, expected in ((np.ones((3, 3)), 9), (np.eye(3), 3)):
            rho = tb.dense_state(p, c)
            self.assertEqual(np.linalg.matrix_rank(tb.realign(rho, 3, 3)), expected)
            np.testing.assert_allclose(np.linalg.svd(tb.realign(rho, 3, 3), compute_uv=False),
                                       tb.operator_schmidt_values(p, c), atol=1e-12)

    def test_correlation_rank_differs_from_operator_rank(self):
        c = np.ones((5, 5))
        self.assertEqual(np.linalg.matrix_rank(c), 1)
        self.assertEqual(tb.stipulated_operator_rank(c), 25)

    def test_subthreshold_coefficients_keep_exact_algebraic_support(self):
        c = (1 - 1e-12) * np.eye(4) + 1e-12 * np.ones((4, 4))
        self.assertEqual(tb.stipulated_operator_rank(c), 16)
        self.assertEqual(np.count_nonzero(tb.operator_schmidt_values([0.25] * 4, c) > 1e-10), 4)

    def test_schmidt_truncation_threshold(self):
        p = [0.7, 0.2, 0.1]
        self.assertAlmostEqual(tb.optimal_pure_fidelity(p, 2), 0.9)
        self.assertEqual(tb.smooth_pure_rank(p, 0.11), 2)
        self.assertEqual(tb.smooth_pure_rank(p, 0.09), 3)

    def test_block_capacity_greedy_exhaustive(self):
        p = np.array([0.3, 0.02, 0.18, 0.11, 0.25, 0.14])
        for cap in range(1, 7):
            all_scores = [tb.partition_statistics(p, blocks) for blocks in tb.set_partitions(6)
                          if max(map(len, blocks)) <= cap]
            best = max(s["fidelity"] for s in all_scores)
            greedy = tb.partition_statistics(p, tb.optimal_hard_partition(p, cap))
            self.assertAlmostEqual(best, greedy["fidelity"], places=13)

    def test_flat_nondivisible_partition_remainder(self):
        result = tb.partition_statistics([1 / 5] * 5, [[0, 1, 2], [3, 4]])
        self.assertEqual(result["operator_schmidt_rank"], 13)
        self.assertAlmostEqual(result["fidelity"], 13 / 25)
        self.assertLess(result["fidelity"], 3 / 5)

    def test_phase_fidelity_vanishes_at_full_price(self):
        phase = np.array([1, 1, -1, -1])
        c = np.outer(phase, phase)
        self.assertEqual(tb.stipulated_operator_rank(c), 16)
        self.assertEqual(tb.support_fidelity([0.25] * 4, c), 0)

    def test_optimal_tensor_truncation_can_be_nonphysical(self):
        m = np.array([[1, 1, 0], [1, 1, 1], [0, 1, 1]]) / 3
        self.assertLess(np.linalg.eigvalsh(m)[0], -0.13)
        self.assertAlmostEqual(np.sum((np.ones((3, 3)) / 3 - m) ** 2),
                               tb.optimal_operator_hs_error_squared([1 / 3] * 3, np.ones((3, 3)), 7))

    def test_model_validation_rejects_invalid_states(self):
        with self.assertRaises(ValueError):
            tb.correlated_matrix([0.5, 0.5], [[1, 2], [2, 1]])
        with self.assertRaises(ValueError):
            tb.probabilities([1, 0])
        with self.assertRaises(ValueError):
            tb.partition_correlation(3, [[0, 1], [1, 2]])


if __name__ == "__main__":
    unittest.main()
