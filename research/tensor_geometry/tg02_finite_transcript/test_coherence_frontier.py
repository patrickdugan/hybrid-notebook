"""Independent controls for exact diagonal coherence-support frontiers."""
from fractions import Fraction
from itertools import combinations
import math
import unittest
from unittest.mock import patch

import numpy as np

from coherence_frontier import (
    _farkas_certificate, _k3_witnesses, _positive_floor, enumerate_exclusion,
    exact_cover, feasible_k2_counts, k2_cover, verify_farkas,
)


class CoherenceFrontierTests(unittest.TestCase):
    def test_rank_four_missing_edge_forces_another_edge_to_zero(self):
        blocks = [pair for pair in combinations(range(4), 2) if pair != (0, 1)]
        # This y makes only edge(2,3) strictly positive in A^T y. With sum(y)=0,
        # every nonnegative incidence solution must set that edge's weight to0.
        y = [-1, -1, 1, 1]
        self.assertTrue(verify_farkas(4, 2, blocks, _positive_floor(4, 2, 5), y))
        self.assertEqual(feasible_k2_counts(4), [2, 4, 6])
        with self.assertRaises(ValueError):
            k2_cover(4, 5)

    def test_dense_even_graph_cover_retains_positive_exact_weights(self):
        witness = k2_cover(8, 27)
        weights = [Fraction(*pair) for pair in witness['weights']]
        supports = witness['supports']
        self.assertEqual(len(supports), 27)
        self.assertTrue(all(weight > 0 for weight in weights))
        for point in range(8):
            self.assertEqual(sum(weight for support, weight in zip(supports, weights) if point in support), 1)
        self.assertEqual(witness['operator_schmidt_rank'], 62)

    def test_optimal_rank_seven_state_has_operator_schmidt_rank_37(self):
        witness = next(w for w in _k3_witnesses() if w['rank'] == 7 and w['distinct_outcomes'] == 5)
        rank = 7
        rho = np.zeros((rank * rank, rank * rank))
        for support, weight_pair in zip(witness['supports'], witness['weights']):
            v = np.zeros(rank * rank)
            v[np.array(support) * (rank + 1)] = math.sqrt(float(Fraction(*weight_pair)) / rank)
            rho += np.outer(v, v)
        target = np.zeros(rank * rank)
        target[::rank + 1] = 1 / math.sqrt(rank)
        self.assertAlmostEqual(float(np.trace(rho)), 1)
        self.assertAlmostEqual(float(target @ rho @ target), 3 / 7)
        realigned = rho.reshape(rank, rank, rank, rank).transpose(0, 2, 1, 3).reshape(rank**2, rank**2)
        self.assertEqual(np.linalg.matrix_rank(realigned, tol=1e-12), 37)

    def test_fano_minus_one_line_has_an_exact_separating_witness(self):
        fano = sorted({tuple(sorted((a - 1, b - 1, (a ^ b) - 1)))
                       for a in range(1, 8) for b in range(a + 1, 8)})
        blocks = fano[:-1]
        cert = _farkas_certificate(7, 3, blocks)
        y = [Fraction(*pair) for pair in cert['y']]
        floor = Fraction(*cert['floor'])
        self.assertTrue(verify_farkas(7, 3, blocks, floor, y))
        self.assertFalse(verify_farkas(7, 3, blocks, floor, [-value for value in y]))
        self.assertFalse(verify_farkas(7, 3, blocks, floor, [0] * 7))

    def test_exhaustive_rank_six_plateau_replays_without_an_lp_solver(self):
        with patch('coherence_frontier.linprog', side_effect=AssertionError('unexpected LP during proof replay')):
            exclusion = enumerate_exclusion(6, 3, 5, 12)
        self.assertEqual(exclusion['counts']['anchored_families'], math.comb(19, 4))
        self.assertEqual(exclusion['counts']['above_ceiling'], 135)
        self.assertEqual(exclusion['counts']['rational_farkas_orbits'], 6)
        for cert in exclusion['certificates']:
            self.assertTrue(verify_farkas(6, 3, cert['supports'], Fraction(*cert['floor']),
                                          [Fraction(*value) for value in cert['y']]))

    def test_invalid_or_unbalanced_covers_are_rejected(self):
        with self.assertRaises(ValueError):
            exact_cover(4, 2, [(0, 1), (2, 3)], [1, Fraction(1, 2)])
        with self.assertRaises(ValueError):
            exact_cover(4, 2, [(0, 1), (2, 3)], [1, 0])
        with self.assertRaises(ValueError):
            exact_cover(4, 2, [(0, 1), (0, 1), (2, 3)], [Fraction(1, 2), Fraction(1, 2), 1])


if __name__ == '__main__':
    unittest.main()
