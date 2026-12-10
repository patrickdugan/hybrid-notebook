"""Independent controls for finite affine-plane instruments."""
from itertools import combinations
import math
import unittest

import numpy as np

from affine_instrument import affine_lines, gf_mul, incidence_matrix


class AffineInstrumentTests(unittest.TestCase):
    def test_binary_extension_field_products(self):
        self.assertEqual(gf_mul(2, 2, 4), 3)
        self.assertEqual(gf_mul(2, 3, 4), 1)
        self.assertEqual(gf_mul(3, 3, 4), 2)
        self.assertEqual(gf_mul(2, 4, 8), 3)
        self.assertEqual(gf_mul(2, 8, 16), 3)
        with self.assertRaises(ValueError):
            gf_mul(4, 1, 4)

    def test_order_two_plane_is_all_pairs(self):
        lines = {frozenset(line) for line in affine_lines(2)}
        self.assertEqual(lines, {frozenset(pair) for pair in combinations(range(4), 2)})

    def test_order_four_matches_explicit_all_subsets_channel(self):
        q, rank = 4, 16
        affine = incidence_matrix(affine_lines(q), rank)
        subsets = incidence_matrix(list(combinations(range(rank), q)), rank)
        affine_coherence = (affine.T @ affine) / (q + 1)
        subset_coherence = (subsets.T @ subsets) / math.comb(rank - 1, q - 1)
        np.testing.assert_array_equal(affine_coherence, subset_coherence)
        rng = np.random.default_rng(183)
        matrix = rng.normal(size=(rank, rank)) + 1j * rng.normal(size=(rank, rank))
        np.testing.assert_array_equal(affine_coherence * matrix, subset_coherence * matrix)

    def test_removing_one_line_exposes_every_pair_on_it(self):
        q, rank = 8, 64
        lines = affine_lines(q)
        matrix = incidence_matrix(lines[1:], rank)
        counts = matrix.T @ matrix
        uncovered = {(i, j) for i in range(rank) for j in range(i + 1, rank) if counts[i, j] == 0}
        self.assertEqual(uncovered, set(combinations(lines[0], 2)))
        self.assertEqual(len(uncovered), q * (q - 1) // 2)

    def test_arbitrary_local_instrument_respects_osr_outcome_bound(self):
        # A random isometry encodes R into Z*Q. Each recorded outcome is decoded
        # by its own isometry from Q into the original output space.
        rank, k, outcomes = 4, 2, 2
        rng = np.random.default_rng(9842)
        a = rng.normal(size=(rank, rank)) + 1j * rng.normal(size=(rank, rank))
        encoder, _ = np.linalg.qr(a)
        rho = np.zeros((rank * rank, rank * rank), dtype=complex)
        completeness = np.zeros((rank, rank), dtype=complex)
        for z in range(outcomes):
            encoding = encoder[z * k:(z + 1) * k]
            b = rng.normal(size=(rank, k)) + 1j * rng.normal(size=(rank, k))
            decoder, _ = np.linalg.qr(b)
            kraus = decoder @ encoding
            completeness += kraus.conj().T @ kraus
            state = kraus.T.reshape(-1) / math.sqrt(rank)
            rho += np.outer(state, state.conj())
        np.testing.assert_allclose(completeness, np.eye(rank), atol=1e-14)
        realigned = rho.reshape(rank, rank, rank, rank).transpose(0, 2, 1, 3).reshape(rank ** 2, rank ** 2)
        osr = np.linalg.matrix_rank(realigned, tol=1e-12)
        self.assertEqual(osr, outcomes * k * k)
        self.assertLessEqual(float(np.trace(rho).real), 1 + 1e-12)


if __name__ == '__main__':
    unittest.main()
