"""Operational and adversarial controls for the assisted-memory construction."""

import math
import unittest

import numpy as np

from memory_channel import (
    _random_rank_limited_channel,
    encode_decode_replay,
    optimal_assisted_channel,
    optimal_assisted_fidelity,
    systematic_subset_distribution,
    uniform_subset_channel,
)


class MemoryChannelTests(unittest.TestCase):
    def test_nonuniform_closed_example(self):
        p = np.array([0.5, 0.25, 0.25])
        result = optimal_assisted_channel(p, 2)
        expected = (0.5+math.sqrt(0.125))**2
        self.assertAlmostEqual(result["fidelity"], expected, places=14)
        self.assertEqual(result["head_count"], 1)
        self.assertEqual(len(result["kraus_diagonals"]), 2)
        replay = encode_decode_replay(p, 2, result["kraus_diagonals"])
        self.assertAlmostEqual(replay["fidelity"], expected, places=14)
        self.assertLess(replay["reference_marginal_error"], 1e-14)

    def test_flat_nondivisible_capacity_and_full_operator_rank(self):
        diagonals, correlation = uniform_subset_channel(5, 2)
        p = np.ones(5)/5
        self.assertAlmostEqual(float(p@correlation@p), 0.4, places=14)
        self.assertGreater(float(p@correlation@p), (4+4+1)/25)
        self.assertEqual(np.count_nonzero(correlation), 25)
        self.assertTrue(np.all(np.count_nonzero(diagonals, axis=1) == 2))
        replay = encode_decode_replay(p, 2, diagonals)
        self.assertAlmostEqual(replay["fidelity"], 0.4, places=14)

    def test_unassisted_explicit_encoder_decoder(self):
        p = np.array([0.5, 0.25, 0.25])
        decoder = np.array([[1, 0], [0, 1], [0, 0]])
        encoders = [np.array([[1, 0, 0], [0, 1, 0]]),
                    np.array([[0, 0, 1], [0, 0, 0]])]
        operators = [decoder@a for a in encoders]
        np.testing.assert_allclose(sum(a.T@a for a in operators), np.eye(3))
        value = sum(abs(np.trace(np.diag(p)@a))**2 for a in operators)
        self.assertAlmostEqual(value, 0.5625, places=14)
        self.assertLess(value, optimal_assisted_fidelity(p, 2)["fidelity"])

    def test_pure_truncation_changes_reference_marginal(self):
        p = np.array([0.5, 0.25, 0.25])
        retained = p[:2].sum()
        truncated_marginal = np.r_[p[:2]/retained, 0]
        self.assertAlmostEqual(retained, 0.75, places=14)
        self.assertGreater(np.max(np.abs(truncated_marginal-p)), 0.2)
        channel = optimal_assisted_channel(p, 2)
        replay = encode_decode_replay(p, 2, channel["kraus_diagonals"])
        self.assertLess(replay["reference_marginal_error"], 1e-14)

    def test_hypersimplex_marginals(self):
        probabilities = np.array([0.9, 0.6, 0.3, 0.2])
        distribution = systematic_subset_distribution(probabilities, 2)
        recovered = np.zeros(4)
        for subset, weight in distribution:
            self.assertEqual(len(subset), 2)
            recovered[list(subset)] += weight
        np.testing.assert_allclose(recovered, probabilities, atol=1e-15)
        self.assertLessEqual(len(distribution), 4)

    def test_cumulative_cancellation_regression(self):
        p = 0.7**np.arange(32)
        p /= p.sum()
        result = optimal_assisted_channel(p, 2)
        error = np.max(np.abs(np.sum(result["kraus_diagonals"]**2, axis=0)-1))
        self.assertLess(error, 2e-13)

    def test_permutation_invariance(self):
        p = np.array([0.51, 0.23, 0.11, 0.08, 0.07])
        permutation = np.array([3, 1, 4, 0, 2])
        for k in range(1, len(p)+1):
            before = optimal_assisted_fidelity(p, k)
            after = optimal_assisted_fidelity(p[permutation], k)
            self.assertAlmostEqual(before["fidelity"], after["fidelity"], places=14)
            np.testing.assert_allclose(before["dual_y"][permutation], after["dual_y"], atol=1e-14)

    def test_kraus_bound_on_general_complex_channels(self):
        rng = np.random.default_rng(43101)
        p = np.array([0.43, 0.27, 0.19, 0.08, 0.03])
        result = optimal_assisted_fidelity(p, 2)
        for _ in range(8):
            operators = _random_rank_limited_channel(5, 2, rng)
            np.testing.assert_allclose(sum(a.conj().T@a for a in operators), np.eye(5), atol=2e-14)
            for a in operators:
                self.assertLessEqual(np.linalg.matrix_rank(a, tol=1e-12), 2)
                left = abs(np.trace(np.diag(p)@a))**2
                right = float(np.trace(np.diag(result["dual_y"])@a.conj().T@a).real)
                self.assertLessEqual(left, right+1e-14)

    def test_identity_is_outside_a_smaller_memory_contract(self):
        p = np.array([0.4, 0.35, 0.25])
        result = optimal_assisted_fidelity(p, 2)
        self.assertGreater(abs(np.trace(np.diag(p)))**2, result["dual_y"].sum()+0.05)

    def test_boundary_dimensions(self):
        p = np.array([0.7, 0.2, 0.08, 0.02])
        one = optimal_assisted_fidelity(p, 1)
        all_labels = optimal_assisted_channel(p, 4)
        self.assertAlmostEqual(one["fidelity"], float(p@p), places=14)
        self.assertEqual(all_labels["fidelity"], 1.0)
        np.testing.assert_array_equal(all_labels["kraus_diagonals"], np.ones((1,4)))

    def test_constructor_weights_and_source_probabilities(self):
        p = np.array([0.57, 0.20, 0.12, 0.07, 0.04])
        result = optimal_assisted_channel(p, 2)
        self.assertAlmostEqual(result["constructor_weights"].sum(), 1.0, places=14)
        self.assertAlmostEqual(result["branch_probabilities"].sum(), 1.0, places=14)
        self.assertGreater(np.max(np.abs(result["constructor_weights"]-result["branch_probabilities"])), 0.01)

    def test_linear_branch_count(self):
        p = np.r_[0.7, np.full(127, 0.3/127)]
        result = optimal_assisted_channel(p, 5)
        self.assertLessEqual(len(result["kraus_diagonals"]), 128)
        self.assertLess(np.max(np.abs(np.sum(result["kraus_diagonals"]**2, axis=0)-1)), 2e-13)

    def test_invalid_contracts(self):
        for p, k in [([1,0],1), ([0.6,0.6],1), ([0.5,0.5],0),
                     ([0.5,0.5],3), ([0.5,0.5],True),
                     ([float("nan"),0.5],1), ([1.1,-0.1],1)]:
            with self.subTest(p=p, k=k), self.assertRaises(ValueError):
                optimal_assisted_fidelity(p, k)


if __name__ == "__main__":
    unittest.main()
