"""Independent controls for the randomized physical measurement contract."""
import math
from fractions import Fraction
import unittest

import numpy as np
from scipy.stats import multinomial

from measurement_probe import (ARM_IDS, FIXTURE_IDS, PROFILE_IDS, cell_stream_ids,
                               design, exact_count_estimates, exact_fixture,
                               fixture, pair_distribution, radius, sample_arm_counts)


class PairMeasurementTests(unittest.TestCase):
    def test_exact_law_rejection_sampler_regression(self):
        # These values previously changed by one ulp across BLAS kernels and
        # changed the rejection sampler's subsequent random-number consumption.
        exact = exact_fixture(4, "flat", "dephase25")
        self.assertEqual(exact["pair"], (Fraction(7, 16), Fraction(1, 16), Fraction(1, 2)))
        self.assertEqual(exact["truth"], Fraction(13, 16))
        self.assertEqual(exact_fixture(4, "flat", "ideal")["truth"], 1)
        self.assertEqual(exact_fixture(4, "flat", "reversed")["truth"], 1)
        self.assertEqual(exact_fixture(4, "flat", "full_leakage")["pair"], (0, 0, 1))

    def test_exact_roster_matches_arbitrary_density_control(self):
        for rank in (4, 8, 16):
            for profile in PROFILE_IDS:
                for name in FIXTURE_IDS:
                    with self.subTest(rank=rank, profile=profile, fixture=name):
                        exact = exact_fixture(rank, profile, name)
                        p, rho = fixture(rank, profile, name)
                        for key in ("target", "population", "pair"):
                            self.assertEqual(sum(exact[key]), 1)
                            self.assertGreaterEqual(min(exact[key]), 0)
                        np.testing.assert_allclose(list(map(float, exact["population"][:-1])),
                                                   np.diag(rho), atol=1e-14, rtol=0)
                        np.testing.assert_allclose(list(map(float, exact["pair"])),
                                                   pair_distribution(design(p), rho), atol=1e-14, rtol=0)
                        self.assertAlmostEqual(float(exact["truth"]),
                                               float(np.sqrt(p) @ rho @ np.sqrt(p)), places=13)

    def test_cell_and_arm_order_independence(self):
        cells = [(4, "flat", "dephase25", 512), (8, "ramp", "missing_anchor", 128),
                 (16, "concentrated", "split_flip", 512)]
        expected = {(cell, arm): sample_arm_counts(20261210, *cell, arm, reps=11)
                    for cell in cells for arm in ARM_IDS}
        # Vary both traversal order and unrelated stream consumption.
        for cell in reversed(cells):
            sample_arm_counts(20261210, *cell, "projector", reps=137)
            for arm in reversed(ARM_IDS):
                np.testing.assert_array_equal(sample_arm_counts(20261210, *cell, arm, reps=11),
                                              expected[(cell, arm)])
        self.assertEqual(cell_stream_ids(20261210, 4, "flat", "dephase25", 512, "pair"),
                         [20261210, 4, 0, 1, 512, 1])

    def test_integer_sufficient_count_score(self):
        exact = exact_fixture(4, "ramp", "dephase25")
        population = np.array([[3, 4, 1, 2, 0], [0, 0, 0, 0, 10]])
        pairs = np.array([[4, 5, 11], [0, 0, 20]])
        scores = exact_count_estimates(exact, population, pairs, 10, 20)
        np.testing.assert_array_equal(scores, [float(Fraction(17, 120)), 0.0])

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
