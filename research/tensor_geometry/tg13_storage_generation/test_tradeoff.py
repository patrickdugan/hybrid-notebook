"""CPU verification of sharp support prices and continuous generation bounds."""
from fractions import Fraction as F
from itertools import product
from math import log2
import unittest

import numpy as np

from tradeoff import (amplitude_bounds, bits, calendar, continuous_area, frontier,
                      instrument, log_bracket, mean_area)
from study_joint import audit, lower_pivots, prior, witness


class Support(unittest.TestCase):
    def test_late_charges(self):
        for d in range(1, 6):
            for rate in range(4):
                for budget in range(10):
                    left = budget
                    factors = []
                    for _ in range(d):
                        flags = min(left, rate)
                        factors.append(1 << flags)
                        left -= flags
                    exact = calendar(68, factors[::-1])
                    row = frontier(68, d, budget, rate)
                    self.assertEqual(row["volume"], exact["volume"])
                    self.assertEqual(row["input_bits"], exact["widths"][0])

    def test_exhaustive_timing(self):
        for n in (1, 3, 17, 68):
            for budget in range(9):
                paths = (calendar(n, [1 << x for x in word])["volume"]
                         for word in product(range(3), repeat=4) if sum(word) <= budget)
                self.assertEqual(min(paths), frontier(n, 4, budget, 2)["volume"])

    def test_round_up_after_multiplying(self):
        # A ceil-log charge per layer would throw away the distinction from 4.
        x = calendar(68, [3, 3])
        self.assertEqual(x["nodes"], [8, 23, 68])
        self.assertEqual(x["widths"], [3, 5, 7])
        self.assertEqual(calendar(68, [4, 4])["nodes"][0], 5)

    def test_tree_mass_certificate(self):
        # Each group is one possible column split. Squared norms are exact.
        for caps in ([1, 3, 2, 1, 5], [2]*7, [100], [1]*3):
            source = [F(i, 68*69//2) for i in range(1, 69)]
            counts = [len(source)]
            for cap in caps[::-1]:
                blocks = [source[i:i+cap] for i in range(0, len(source), cap)]
                parents = list(map(sum, blocks))
                for block, mass in zip(blocks, parents):
                    self.assertEqual(sum(v/mass for v in block), 1)
                    self.assertLessEqual(len(block), cap)
                source = parents
                counts.append(len(source))
            self.assertEqual(sum(source), 1)
            self.assertEqual(counts[::-1], calendar(68, caps)["nodes"])

    def test_frozen_input(self):
        data = audit()
        self.assertEqual(data["verified_forward_optima"], 31)
        rows = data["binary_budget_sweep"]
        self.assertEqual(rows[0]["rate_one"]["volume"], 92751260)
        self.assertEqual(rows[7]["rate_one"]["volume"], 28)
        self.assertEqual(rows[7]["rate_two"]["volume"], 16)

    def test_bad_input(self):
        with self.assertRaises(ValueError):
            calendar(68, [1, 0])
        with self.assertRaises(ValueError):
            frontier(68, 1, -1, 4)
        with self.assertRaises(ValueError):
            bits(0)


class Amplitudes(unittest.TestCase):
    def test_basic_charges(self):
        h = np.array([[1, 1], [1, -1]])/np.sqrt(2)
        self.assertEqual(instrument([np.diag([1, 1j])]), (1, 1))
        self.assertEqual(instrument([h])[0], 2)
        self.assertAlmostEqual(instrument([h])[1], 2)
        self.assertAlmostEqual(instrument([np.kron(h, h)])[1], 4)
        self.assertEqual(instrument([h @ h])[0], 1)
        self.assertAlmostEqual(instrument([h @ h])[1], 1)

    def test_incomplete_instrument(self):
        with self.assertRaises(ValueError):
            instrument([np.diag([0, 1])])

    def test_adaptive_generation_is_not_a_branch_cap(self):
        # A heralded coherent preparation occurs only on a rare branch.
        h = np.array([[1, 1], [1, -1]])/np.sqrt(2)
        ops = [np.eye(2)*np.sqrt(.99), h*.1]
        support, amp = instrument(ops)
        self.assertEqual(support, 2)
        self.assertAlmostEqual(amp, 1.01)
        self.assertLess(amp, 2)
        self.assertLess(.01, log2(amp))

    def test_spectator_and_instrument(self):
        rng = np.random.default_rng(49)
        for _ in range(25):
            iso, _ = np.linalg.qr(rng.normal(size=(8, 4))+1j*rng.normal(size=(8, 4)))
            ops = iso.reshape(2, 4, 4)
            joint = [np.kron(k, np.eye(3)) for k in ops]
            _, amp = instrument(ops)
            self.assertAlmostEqual(amp, instrument(joint)[1])
            x = rng.normal(size=12)+1j*rng.normal(size=12)
            self.assertLessEqual(sum(np.linalg.norm(k @ x, 1)**2 for k in joint),
                                 amp*np.linalg.norm(x, 1)**2 + 1e-10)

    def test_rotation_threshold(self):
        data = prior()
        u = np.array([[100, -1], [1, 100]])/np.sqrt(10001)
        for name, expected in [("ideal_target", 32), ("compiled_target", 33)]:
            row = amplitude_bounds(F(data[name]["predecoder_TV_bound"]))
            a, m = row["rotation_amplification"], row["moment"]
            self.assertAlmostEqual(instrument([u])[1], float(a))
            self.assertEqual(row["required_rotation_count"], expected)
            self.assertLess(32*a**(expected-1), m)
            self.assertGreaterEqual(32*a**expected, m)
            self.assertGreater(row["adaptive_bits_lower"], F(547, 100))

    def test_expected_secants(self):
        self.assertTrue(all(v > 0 for v in lower_pivots()))
        line = np.fft.fft(witness.reflect(witness.WEIGHTS)).real/5
        self.assertGreaterEqual(line.min(), -7)
        self.assertLessEqual(line.max(), 5)
        for z in np.linspace(1/17, 17, 401):
            score_cap = min(z, 5)-7*max(0, 1-z)
            self.assertGreaterEqual(log2(z)+1e-12, log2(5)/4*(score_cap-1))
        self.assertEqual(log_bracket(4)[0], 2)

    def test_integrals(self):
        for h, d, g, r in product([F(5, 2), 7], [1, 5, 20], [0, 2, 8], [0, F(3, 2)]):
            levels = [max(0, h-min(g, j*r)) for j in range(d)]
            self.assertEqual(mean_area(h, d, g, r), sum(levels))
            self.assertLessEqual(continuous_area(h, d, g, r), sum(levels))
        self.assertEqual(continuous_area(7, 10, 7, 1), F(49, 2))
        self.assertEqual(continuous_area(7, 2, 1, 2), F(49, 4))


if __name__ == "__main__":
    unittest.main()
