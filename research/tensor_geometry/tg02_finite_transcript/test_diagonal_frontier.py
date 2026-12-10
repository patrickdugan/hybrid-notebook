"""Exact controls for finite classical outcome budgets."""
from fractions import Fraction as F
from pathlib import Path
import sys
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parent))
import diagonal_frontier as df


class DiagonalFrontierTests(unittest.TestCase):
    def test_surd_comparison_handles_exact_ties(self):
        self.assertEqual(df.compare_surd((F(3, 10), F(9, 100)), (F(1, 5), F(4, 25))), 0)
        self.assertEqual(df.compare_surd((1, 2), (2, 1)), -1)
        self.assertEqual(df.compare_surd((2, 1), (1, 2)), 1)
        lo, hi = df.sqrt_interval(F(2))
        self.assertLess(lo * lo, 2)
        self.assertGreater(hi * hi, 2)

    def test_two_outcome_known_nonuniform_optimum(self):
        result = df.two_outcome_optimum([F(1, 2), F(1, 4), F(1, 4)], 2)
        self.assertEqual(df.compare_surd(result["value"], (F(3, 8), F(1, 8))), 0)
        self.assertTrue(df.verify_squared_instrument(result["squared_rows"], 3, 2))

    def test_two_outcome_exhaustive_nonuniform_supports(self):
        p = df.from_weights([5, 4, 3, 2, 1])
        result = df.exhaustive_two_outcomes(p, 3)
        self.assertGreater(result["covering_families"], 1)
        self.assertFalse(df.two_outcome_optimum(p, 2)["feasible"])

    def test_odd_pair_boundary_exact_value(self):
        result = df.odd_pair_minimum_feasible(df.from_weights([1] * 5))
        self.assertEqual(df.compare_surd(result["value"], (F(7, 25), F(8, 625))), 0)
        self.assertLess(df.compare_surd(result["value"], (F(2, 5), 0)), 0)
        census = df.exhaustive_odd_pair_boundary(df.from_weights([1] * 5))
        self.assertEqual(census["covering_shapes"], {"singleton_and_matching": 15, "path_and_matching": 30})

    def test_uniform_five_labels_need_four_outcomes(self):
        result = df.source_minimum_outcomes(df.from_weights([1] * 5), 2)
        self.assertEqual(result["minimum_outcomes"], 4)
        self.assertEqual(result["search"]["candidates_examined"], 46)
        self.assertTrue(all(level["exhausted"] for level in result["search"]["levels"]))

    def test_mandatory_threshold_label(self):
        result = df.source_minimum_outcomes(df.from_weights([3, 2, 2, 1]), 2)
        self.assertEqual(result["tail_inclusion"][0], [1, 1])
        self.assertEqual(result["minimum_outcomes"], 3)
        for term in result["search"]["witness"]:
            self.assertIn(0, term["subset"])

    def test_exact_systematic_inclusions(self):
        target = (F(1), F(2, 5), F(3, 10), F(3, 10))
        distribution = df.systematic_distribution(target, 2)
        self.assertTrue(df.verify_vertex_distribution(target, 2, distribution))
        with self.assertRaises(ValueError):
            df.verify_vertex_distribution(target, 2, [((0, 1), F(1))])

    def test_numerical_proposal_has_exact_bracket(self):
        result = df.fixed_support_certificate(df.from_weights([1] * 5), [(0, 1), (1, 2), (3, 4)])
        lo, hi = F(*result["certified_lower"]), F(*result["certified_upper"])
        exact = (F(7, 25), F(8, 625))
        self.assertLessEqual(df.compare_surd((lo, 0), exact), 0)
        self.assertGreaterEqual(df.compare_surd((hi, 0), exact), 0)
        self.assertLess(hi - lo, F(1, 100000))

    def test_rank7_global_orbit_coverage_and_strict_gap(self):
        result = df.rank7_capacity3_four_outcomes()
        self.assertEqual(result["anchored_families"], 5984)
        self.assertEqual(result["covering_families"], 2608)
        self.assertEqual(result["orbit_count"], 46)
        lower, upper = F(*result["certified_lower"]), F(*result["certified_upper"])
        self.assertLess(upper - lower, F(1, 1000000))
        self.assertLess(upper, F(3, 7))
        self.assertGreater(F(3, 7) - upper, F(17, 10000))

    def test_denominator_obstruction_and_rank9_witness(self):
        supports = [(0, 1, 2, 3), (4, 5, 6, 7), (4, 5, 6, 8), (0, 1, 7, 8), (2, 3, 7, 8)]
        coefficients = [F(3, 4), F(1, 2), F(1, 2), F(1, 4), F(1, 4)]
        rows = [[coefficient if i in support else F(0) for i in range(9)]
                for support, coefficient in zip(supports, coefficients)]
        self.assertTrue(df.verify_squared_instrument(rows, 9, 4))
        self.assertGreater(4 ** 2 * 4 ** 4, 5 ** 5)

    def test_high_fidelity_global_gap_includes_headless_branches(self):
        result = df.rank8_high_fidelity_four_outcomes()
        self.assertEqual(result["anchored_families"], 52394)
        self.assertEqual(result["covering_families"], 30626)
        self.assertEqual(result["anchored_orbit_count"], 269)
        lower, upper = F(*result["certified_lower"]), F(*result["certified_upper"])
        self.assertGreater(lower, F(99, 100))
        self.assertLess(upper - lower, F(1, 10000000))
        self.assertGreater(F(*result["gap_below_unlimited_optimum"]), F(26, 1000000))
        self.assertLess(upper, F(99309, 100000))
        self.assertEqual(result["minimum_diagonal_outcomes_at_target"], 5)
        self.assertGreater(F(*result["five_outcome_threshold_witness"]["fidelity_lower"]), F(99309, 100000))

    def test_invalid_probability_contract(self):
        with self.assertRaises(ValueError):
            df.probabilities([F(1, 2), F(1, 3)])
        with self.assertRaises(ValueError):
            df.certificate_from_weights([F(1, 2), F(1, 2)], [(0,)], [1])


if __name__ == "__main__":
    unittest.main()
