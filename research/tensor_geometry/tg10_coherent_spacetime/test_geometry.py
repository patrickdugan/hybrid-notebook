"""Operational examples and exact envelope checks."""
from fractions import Fraction as F
from itertools import product
from math import log2, sqrt
import unittest

import numpy as np

from frontier import atomic_price, certify, discovery, envelope, flagged
from geometry import (bell_examples, block_protocol, dimension, entropy, frame, meets,
                      mixed, osr_values, subsets, threshold)


class Cuts(unittest.TestCase):
    def test_rank_smoothing_boundary(self):
        self.assertEqual(dimension([F(1, 8)]*8, F(1, 8)), 7)
        self.assertEqual(dimension([F(99, 100), F(1, 100)], F(1, 100)), 1)
        with self.assertRaises(ValueError):
            dimension([F(1, 3), F(2, 3)], 0)

    def test_marginal_gap(self):
        lam = [F(1, 2), F(1, 4), F(1, 4)]
        self.assertEqual(dimension(lam, F(1, 4)), 2)
        cert = threshold(lam, 2)
        self.assertEqual(cert["beta2"], F(1, 8))
        self.assertTrue(meets(cert, F(72855, 100000)))
        self.assertFalse(meets(cert, F(72856, 100000)))
        self.assertTrue(meets(threshold(lam, 3), 1))

    def test_uniform(self):
        for r in range(2, 12):
            for k in range(1, r):
                cert = threshold([F(1, r)]*r, k)
                self.assertTrue(meets(cert, F(k, r)))
                self.assertFalse(meets(cert, F(k, r)+F(1, 1000)))

    def test_inclusion_probabilities(self):
        pi = [F(i, 5) for i in range(6)]
        atoms = subsets(pi)
        self.assertEqual(sum(x["weight"] for x in atoms), 1)
        for i, p in enumerate(pi):
            self.assertEqual(sum(x["weight"] for x in atoms if i in x["tail_indices"]), p)
        self.assertTrue(all(len(x["tail_indices"]) == 3 for x in atoms))

    def test_reconstructed_kraus(self):
        lam = [F(i, 21) for i in range(6, 0, -1)]
        for k in range(1, 6):
            a = threshold(lam, k)
            m, beta = k-a["slots"], sqrt(a["beta2"])
            diag, overlap = np.zeros(6), 0
            for row in a["subsets"]:
                d = np.zeros(6)
                d[:m] = 1
                for i in row["tail_indices"]:
                    d[m+i] = beta/lam[m+i]
                d *= sqrt(row["weight"])
                self.assertEqual(np.count_nonzero(d), k)
                diag += d*d
                overlap += (d @ np.array(lam, float))**2
            np.testing.assert_allclose(diag, 1)
            self.assertAlmostEqual(overlap, (a["head"] + a["slots"]*beta)**2)

    def test_two_frames(self):
        for tetra, pairs in [(False, 0), (True, 6)]:
            row = frame(tetra)
            self.assertEqual(row["trace"], 1)
            self.assertEqual(row["noncommuting_pairs"], pairs)
            self.assertEqual(row["pass_probability"], F(2, 3))
            self.assertEqual(sum(row["label_law"]), 1)

    def test_terminal_blindness(self):
        states = bell_examples()
        self.assertEqual(len({tuple(a["Z_law"]) for a in states.values()}), 1)
        self.assertEqual(states["minus"]["bell"], 0)
        self.assertEqual(states["dephased"]["complementary_pass"], F(3, 4))

    def test_realignment(self):
        phi = np.eye(3).ravel()
        np.testing.assert_allclose(osr_values(np.outer(phi, phi)/3, 3, 3), [1/3]*9)
        np.testing.assert_allclose(osr_values(np.diag(phi)/3, 3, 3), [1/3]*3 + [0]*6)

    def test_finite_classical_messages(self):
        for z, k in product(range(1, 4), repeat=2):
            row = mixed(4, z, k)
            self.assertEqual(row["TV"], row["lower_TV"])
            self.assertEqual(sum(i != x for i, x in enumerate(row["guesses"])), 4*row["TV"])

    def test_block_cost(self):
        for h in range(1, 6):
            for b in range(h+1):
                row = block_protocol(h, b)
                self.assertEqual(row["pass_probability"], F(1, 2**(h-b)))
                self.assertEqual(row["encode_volume"] + row["reset_volume"]
                                 + row["decode_volume"], 3*h*int(h != b))
                self.assertEqual(row["classical_erased_bits"], h-b)

    def test_conditional_entropy(self):
        joint = [F(1, 56)]*8 + [F(6, 7)]
        def bits(law):
            x = entropy(law)
            return log2(x["argument"])/x["denominator"]
        self.assertAlmostEqual(bits(joint)-bits([F(1, 7), F(6, 7)]), 3/7)
        self.assertAlmostEqual(bits([F(1, 2), 0, 0, F(1, 2)])-1, 0)


class Composition(unittest.TestCase):
    def test_partial_povm_frontier(self):
        x = np.array([[0, 1], [1, 0]])
        z = np.diag([1, -1])
        effect = np.eye(4)/2 + (np.kron(x, x) + np.kron(z, z))/4
        columns = [np.eye(2)/sqrt(2), np.diag([1, 0]), np.diag([0, 1])]
        value = atomic_price(np.eye(2)/2, [effect, np.eye(4)-effect], columns,
                             {0: 0, 1: 1}, [1, 0], 1/8)
        self.assertAlmostEqual(value, .5)

    def test_purifying_marginal(self):
        # A fixed external marginal forbids choosing only the cheaper-looking atom.
        a = np.array([[1, 0], [0, 0]])
        b = np.array([[0, 0], [1j, 0]])
        effect = np.diag([1, 1, 0, 0])
        params = (np.diag([.7, .3]), [effect, np.eye(4)-effect], [a, b], {0: 0})
        self.assertIsNone(atomic_price(*params, [1, 0], .29))
        self.assertEqual(atomic_price(*params, [1, 0], .30), 0)

    def test_imaginary_marginal(self):
        a = np.array([[1, 0], [1j, 0]])/sqrt(2)
        self.assertIsNone(atomic_price(np.eye(2)/2, [np.eye(4)], [a], {0: 0}, [1], 0))
        self.assertEqual(atomic_price(np.eye(2)/2, [np.eye(4)], [a, a.conj()],
                                      {0: 0}, [1], 0), 0)

    def test_full_chord(self):
        for h in range(1, 6):
            pts = [(F(2**b, 2**h), b) for b in range(h+1)]
            row = envelope(pts, F(1, 8))
            self.assertEqual(row["volume"], h*(1-F(2**h, 8*(2**h-1))))

    def test_impossible_cap(self):
        self.assertIsNone(envelope([(F(1, 8), 0), (F(1, 2), 2)], F(1, 8)))

    def test_flagged_joint_budget(self):
        for i in range(17):
            eps = F(i, 32)
            self.assertEqual(flagged(eps)["volume"], max(2-6*eps, 1-2*eps))
        self.assertEqual(flagged()["separate_bound"], 1)
        self.assertEqual(flagged()["volume"], F(5, 4))

    def test_reusing_same_error(self):
        # One route coin selects an exact or dephased Bell pair for both windows.
        self.assertAlmostEqual(discovery([0, 4], [[.5, .5], [1, 0]], [1, 0], .125), 3)
        self.assertGreater(4*(1-2*.125/2), 3)

    def test_false_dual(self):
        points = [(F(1, 2), 0), (F(1), 1)]
        row = envelope(points, F(1, 4))
        row.update(slope=0, offset=F(1, 2))
        with self.assertRaises(ValueError):
            certify(points, F(3, 4), row)


if __name__ == "__main__":
    unittest.main()
