"""Regression, tampering and independent polynomial checks."""
from fractions import Fraction as Q
from itertools import product
from math import factorial
import json
from pathlib import Path
import unittest

import bounds
import compile_at04 as cc
import filters
import instruments
import qutrit as qt

ROOT = Path(__file__).resolve().parent


def data():
    return json.loads((ROOT/"COVER.json").read_bytes())


def independent_quartics(example):
    """Check all 15 unisolvent nodes per triangle against direct evaluation.
    This uses the multinomial formula, without the integer implementation's
    grouping by index tuples for the evaluation of the quartic.
    """
    info = example["reverse"]
    table = {tuple(map(Q, p)): v for p, v in info["vertices"]}
    D, a = info["scale"], Q(example["alpha"])
    y = list(map(Q, example["root"]))
    powers = [c for c in product(range(5), repeat=3) if sum(c) == 4]
    def row(c):
        mult = 24
        for k in c:
            mult //= factorial(k)
        return lambda t: mult*t[0]**c[0]*t[1]**c[1]*t[2]**c[2]
    nodes = [tuple(Q(x, 4) for x in c) for c in powers]
    basis = [[row(c)(t) for c in qt.GROUPS] for t in nodes]
    count = 0
    for code in info["leaves"]:
        tri = qt.TRI
        for j in code:
            tri = qt.split(tri)[int(j)]
        vs = [table[p] for p in tri]
        values = qt.residuals(tri, vs, D, a, y)
        assert len(values) == 45 and min(values) > 0
        for t, b in zip(nodes, basis):
            p = [qt.dot(t, col) for col in zip(*tri)]
            v = [qt.dot(t, col)/D for col in zip(*vs)]
            for i in range(3):
                z = [v[i]+w for w in (*v[3:], 0)]
                expected = (y[i]+qt.R_FEE+qt.dot(p, qt.E) -
                            a*qt.L[i]*sum(u/h for u, h in zip(p, z)))
                assert expected*z[0]*z[1]*z[2] == qt.dot(b, values[15*i:15*i+15])
                count += 1
    return count


class Tests(unittest.TestCase):
    def test_quartics(self):
        self.assertEqual(independent_quartics(data()), 9360)

    def test_bad_coverage(self):
        sample = data()
        sample["reverse"]["leaves"].pop()
        with self.assertRaises(AssertionError):
            qt.verify(sample)
        sample = data()
        sample["reverse"]["leaves"].append("")
        with self.assertRaises(AssertionError):
            qt.verify(sample)

    def test_bad_prices(self):
        sample = data()
        sample["reverse"]["vertices"][0][1][3] = -1
        with self.assertRaises(AssertionError):
            qt.verify(sample)
        sample = data()
        sample["root"][1] = "0"
        with self.assertRaises(AssertionError):
            qt.verify(sample)

    def test_bad_circuit(self):
        sample = data()["plan"]
        sample["skip"] = "0.11737"
        with self.assertRaises(AssertionError):
            qt.primal(sample)
        plan = qt.primal(data()["plan"])
        plan["branches"][1]["permutation"] = (0, 0, 2)
        with self.assertRaises(AssertionError):
            instruments.flagged_policy(plan)

    def test_root_approximation(self):
        for k in range(76):
            val = Q(k**3, 137)
            r = qt.root_floor(val)
            self.assertTrue(r*r <= val < (r+Q(1, 10**24))**2)

    def test_strict_and_endpoint(self):
        for invalid in ([], [0], [Q(1, 5), -1]):
            with self.assertRaises(AssertionError):
                bounds.constrained_cap(1, invalid, 0, Q(1, 2), Q(1, 100), 2)
        for a in [0, 1, 2]:
            self.assertEqual(bounds.cap(a, 2, Q(1, 1000)), 0)
        self.assertEqual(bounds.constrained_cap(1, [1], 1, 1, 1, 15)["cutoff"], 15)
        self.assertGreater(bounds.zero_ceiling()["feasible_infimum"], 0)

    def test_count(self):
        for n in range(1, 61):
            cost, d, k = Q(n+2, 5), Q(n, 7), n % 6
            eps = bounds.sharp(cost, d, k)
            self.assertEqual(bounds.cap(cost, d, eps), k)

    def test_degenerate_spectra(self):
        m = [((Q(0), Q(0), Q(0), Q(1)), Q(1))]
        p, v = filters.fixed(qt.L, m, Q(1), Q(1, 2))
        self.assertLess(v["width"], Q(1, 10**5))
        p["multipliers"][0] = -1
        with self.assertRaises(AssertionError):
            filters.verify(qt.L, m, p)
        with self.assertRaises(AssertionError):
            filters.fixed(qt.L, [((0, 1), 0)], 1, 1)
        self.assertIsNone(filters.fixed(qt.L, m, 2, Q(1, 2)))

    def test_exact_target(self):
        x = cc.compile_policy()
        self.assertEqual(x["cost_improvement"], Q("0.000000000003073089688427"))
        self.assertEqual(x["score_ceiling"], Q("0.850465757817245"))
        self.assertGreater(x["fidelity_floor"], Q(9, 10))
        self.assertEqual(x["mean"][12], 2-x["program"]["skip"])
        self.assertEqual(x["separate_probe_increment"][3], 36)
        self.assertEqual(sum(row["valid"] for row in x["decode_adaptive"]), 15)
        self.assertFalse(any(row["retry"] for row in x["decode_adaptive"]))
        self.assertEqual(x["schedule"][0]["separate_probe_increment"][5], 0)
        self.assertEqual(len(instruments.decompose_program(x["program"])["measurement"]), 99)

    def test_thresholds(self):
        for f in (0, Q(19, 50), Q(1, 2), Q(19, 20), 1):
            x = cc.compile_policy(f)
            self.assertTrue(x["cost"] >= x["lower"] and x["fidelity_floor"] >= f)
            self.assertEqual(x["invalid_mass"], 0)
            if f == 1:
                self.assertEqual(x["cost"], Q(5, 4))
                self.assertEqual(len(instruments.decompose_program(x["bell_program"])["corrections"]), 9)
            if f <= Q(19, 50):
                self.assertEqual(x["cost"], 0)
        for f in (-1, 2):
            with self.assertRaises(AssertionError):
                cc.compile_policy(f)

    def test_round_price(self):
        base = cc.compile_policy()
        for e in (Q(1, 10), Q(1, 10**7)):
            a = cc.compile_policy(extra=e)
            self.assertEqual(a["score_improvement"], base["score_improvement"]+e*base["mean"][12])
            self.assertEqual(a["cost_improvement"], base["cost_improvement"]+e*base["mean"][12])
        with self.assertRaises(AssertionError):
            cc.compile_policy(extra=-1)

    def test_traffic_floor(self):
        for mode in ["benchmark", "distance", "calendar"]:
            p = cc.rates(mode)
            for (d, delay), (rails, fee), e in product(cc.LINKS, [(1, qt.F_FEE), (2, qt.R_FEE)], qt.E):
                direct = p[4]*rails*d+(p[5]+p[6]*delay)*e+p[11]*fee
                self.assertGreaterEqual(direct, cc.charge_scale(p)*(fee+e))

    def test_two_ceilings(self):
        self.assertEqual(instruments.menu_circuit(bounds.menu()), 16)


if __name__ == "__main__":
    unittest.main()
