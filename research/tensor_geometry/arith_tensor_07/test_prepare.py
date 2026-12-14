"""AT-07 preparation checks. No synthesis solver or device calls."""
import copy
from fractions import Fraction as F
import sys
import unittest
from functools import lru_cache

import audit07 as a
import fixed_port as f
import orbit


@lru_cache(1)
def campaign():
    return f.audit()


class Arithmetic(unittest.TestCase):
    def test_homogenization(self):
        # z=(1,1,1), d=3 and charge=2 give residual -1 everywhere.
        # The fourth differences must include the cubic subtraction.
        unit = (F(1),)*3+(F(0),)*2
        self.assertEqual(a.quartic(a.TRI, [unit]*3, [3]*3, [2]*3, [(0, 0, 0)]*2), -1)

    def test_mixed_difference(self):
        for alpha, st in zip((x for x in a.LATTICE if sum(x) == 4), a.STENCILS):
            for beta in a.PERMS:
                power = tuple((3, 1, 0)[i] for i in beta)
                v = sum(c*a.prod(x**p for x, p in zip(a.LATTICE[j], power)) for j, c in st)
                self.assertEqual(v, 6 if power == alpha else 0)

    def test_cover_deletion(self):
        h = a.load("calendar")["ready"]["cover"]
        h["leaves"].pop()
        with self.assertRaises(AssertionError):
            a.partition(h)

    def test_cover_alias(self):
        h = a.load("distance")["later"]["cover"]
        h["leaves"].append(h["leaves"][0]+"1")
        with self.assertRaises(AssertionError):
            a.partition(h)

    def test_clock_budget(self):
        self.assertEqual(a.budget(), F(6661, 8400))

    def test_all_scores(self):
        result = campaign()
        self.assertEqual(sum(c["coefficients"] for m in result.values()
                             for c in m["proof"]["cases"].values()), 48690)
        for m in a.MODES:
            for machine in a.TIMES:
                z = result[m]["repaired"][machine]
                self.assertGreaterEqual(z["floor"], F(9, 10))
                self.assertLess(z["conditional_gap"], F(1, 1000))
                self.assertGreater(z["conditional_gap"], z["legacy_gap"])
                self.assertEqual(z["skip"]["release"], "B1 B0")
                self.assertEqual({row["release"] for row in z["response"]}, {"B1 B0"})
                self.assertEqual(z["skip"]["ledger"][3], 12+3*(machine == "fresh"))
                self.assertEqual(z["fixed_length_gap"] > F(1, 1000), m == "calendar")


class Physical(unittest.TestCase):
    def test_reject_prefix(self):
        words = f.codebook()
        f.validate_code(words)
        words[3] = words[5]+"0"
        with self.assertRaises(AssertionError):
            f.validate_code(words)

    def test_code_lengths(self):
        self.assertEqual([len(w) for w in f.codebook()], [6]*4+[4]+[3]*3+[4]*8)

    def test_charge_reset(self):
        skip = f.sweep(False, True, (3, 3), 0, 0)
        self.assertEqual(skip[:4], [2, 0, 39, 12])
        self.assertEqual(f.sweep(True, True, (3, 3), 0, 0)[:4], [3, 0, 41, 15])

    def test_corrupt_phase(self):
        z = a.load("RESULTS")["delivery"]["distance"]["cached"]["circuit"]
        z["branches"][0]["gate"]["matrix"][0][0] = -1
        with self.assertRaises(AssertionError):
            f.validate_instrument(z, False)

    def test_wrong_reset_port(self):
        z = a.load("RESULTS")["delivery"]["calendar"]["fresh"]["circuit"]
        z["circuit"]["corrected"] = "M1 M0"
        with self.assertRaises(AssertionError):
            f.validate_instrument(z, True)

    def test_omitted_failure(self):
        z = a.load("RESULTS")["delivery"]["calendar"]["cached"]["circuit"]
        z["retry"] = True
        with self.assertRaises(AssertionError):
            f.validate_instrument(z, False)


class FreeLoop(unittest.TestCase):
    def test_short_horizon(self):
        with self.assertRaises(AssertionError):
            orbit.enclosure(1)

    def test_exact_angles(self):
        self.assertEqual(len(set((F(x, d), F(y, d)) for x, y, d, _ in orbit.powers(512))), 513)
        self.assertEqual(orbit.enclosure(512)["uniform_error_at_most"], F(8344110911, 500000000000000))

    def test_parent_interface(self):
        # Only this interoperability test imports parent code. The calendar
        # audit and all arithmetic above are independent.
        sys.path.insert(0, str(a.PARENT))
        try:
            import bellman
        finally:
            sys.path.pop(0)
        problem = orbit.menu()
        turn = [["a", "test", []]]+[["a", "turn", [k]] for k in range(11)]
        self.assertEqual(bellman.execute(problem, turn)["score"], F(1, 2))
        one = [[1, 0], [0, 1]]
        cert = dict(pin=bellman.digest(problem), planes={"a": [one]},
                    mixtures={"a": [["!", [], [1]], ["test", [], [1]], ["turn", [0], [1]]]})
        self.assertEqual(bellman.upper(problem, cert)[0], 1)
        bad = copy.deepcopy(cert)
        bad["planes"]["a"][0] = problem["nodes"]["a"]["stop"]["test"]
        with self.assertRaises(AssertionError):
            bellman.upper(problem, bad)


if __name__ == "__main__":
    unittest.main()
