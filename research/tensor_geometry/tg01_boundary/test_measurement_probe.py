"""Independent controls for the randomized physical measurement contract."""
import math
import unittest

import numpy as np
from scipy.stats import multinomial

from measurement_probe import design, fixture, pair_distribution, radius


class PairMeasurementTests(unittest.TestCase):
    def test_flat_outcome_law(self):
        for rank in (2, 4, 16, 64):
            p = np.ones(rank) / rank
            d = design(p)
            np.testing.assert_allclose(pair_distribution(d, np.ones((rank, rank)) / rank),
                                       [2 / rank, 0, 1 - 2 / rank], atol=1e-13)
            np.testing.assert_allclose(pair_distribution(d, np.eye(rank) / rank),
                                       [1 / rank, 1 / rank, 1 - 2 / rank], atol=1e-13)
            self.assertAlmostEqual(d["variance_bound"], (rank - 1) ** 2 / (2 * rank))

    def test_full_leakage(self):
        p, rho = fixture(8, "ramp", "full_leakage")
        np.testing.assert_array_equal(pair_distribution(design(p), rho), [0, 0, 1])

    def test_complex_pair_measurement_by_projectors(self):
        p = np.array([0.5, 0.3, 0.2])
        d = design(p)
        state = np.array([1, 1j, -1], dtype=complex) / math.sqrt(3)
        rho = 0.8 * np.outer(state, state.conj())
        probabilities = np.zeros(3)
        for q, i, j in zip(d["q"], d["i"], d["j"]):
            e_i, e_j = np.eye(3)[i], np.eye(3)[j]
            plus, minus = (e_i + e_j) / math.sqrt(2), (e_i - e_j) / math.sqrt(2)
            a = float((plus @ rho @ plus).real)
            b = float((minus @ rho @ minus).real)
            probabilities += q * np.array([a, b, 1 - a - b])
        np.testing.assert_allclose(probabilities, pair_distribution(d, rho), atol=1e-13)

    def test_bernstein_band_exact_small_sample_tail(self):
        # Exhaustive multinomial tail under several legal laws; no Monte Carlo.
        d = design(np.array([0.7, 0.2, 0.1]))
        n, delta = 60, 0.025
        _, h = radius(d, 20, n)
        for pp, pm in ((0.6, 0.1), (0.05, 0.1), (0.3, 0.3)):
            # Only use laws satisfying the derivation's second-moment cap.
            if pp + pm > max(d["incident"]):
                continue
            tail = 0.0
            mu = d["z"] * (pp - pm)
            for plus in range(n + 1):
                for minus in range(n - plus + 1):
                    if abs(d["z"] * (plus - minus) / n - mu) > h:
                        tail += multinomial.pmf([plus, minus, n - plus - minus], n, [pp, pm, 1 - pp - pm])
            self.assertLessEqual(tail, delta + 1e-12)

    def test_invalid_inputs(self):
        for p in ([0.5, 0], [0.3, 0.3], [float("nan"), 0.4]):
            with self.assertRaises(ValueError):
                design(p)
        with self.assertRaises(ValueError):
            pair_distribution(design([0.5, 0.5]), np.array([[0.5, 1], [1, 0.5]]))


if __name__ == "__main__":
    unittest.main()
