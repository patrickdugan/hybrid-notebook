"""Independent checks of spectral, matrix, count, and physical price claims."""
import itertools
import json
import math
from fractions import Fraction as F
from pathlib import Path
import unittest

import calendar_cost
import energy
import frontier as ft
import instruments as ins
import limits
import numpy as np


class PassiveTests(unittest.TestCase):
    def test_diagonal_and_gap(self):
        # Exhaust every pair of sorted row sums and every 2 x 3 integer
        # probability table in a small grid. The receiver has row index i.
        tested = 0
        for table in itertools.product(range(4), repeat=6):
            a, b = sum(table[:3]), sum(table[3:])
            if a < b:
                continue
            sorted_q = sorted(table, reverse=True)
            e = [0, 2, 2, 3, 5, 5]
            self.assertEqual(ft.passive(e, sorted_q), sum(x*y for x, y in zip(e, sorted_q)))
            payment = 2*sum(table[j] for j in (1, 2, 4, 5))
            self.assertLessEqual(ft.passive(e, sorted_q), 3*b+payment)
            tested += 1
        self.assertGreater(tested, 2048)

    def test_offdiagonal(self):
        # Bell basis on receiver and message makes the diagonal maximally mixed.
        u = np.array([[1, 0, 0, 1], [0, 1, 1, 0], [1, 0, 0, -1], [0, 1, -1, 0]])/math.sqrt(2)
        vals = np.array([.65, .25, .1, 0])
        rho = u.T@np.diag(vals)@u
        self.assertGreater(np.max(abs(rho-np.diag(np.diag(rho)))), 0.2)
        self.assertTrue(np.all(np.cumsum(vals)+1e-12 >= np.cumsum(np.diag(rho))))
        self.assertLess(np.dot(vals, [0, 1, 3, 4]), 3*.5+.5)

    def test_rank_deficient_kraus(self):
        p = np.diag(np.sqrt([.9, .1]))
        ok = np.diag([1/3, 1])@p
        bad = np.diag([math.sqrt(8)/3, 0])@p
        self.assertTrue(np.allclose(ok.T@ok+bad.T@bad, p.T@p))
        self.assertGreater(ins.spectrum(ok)[1]/ins.mass(ok), ins.spectrum(p)[1])
        self.assertAlmostEqual(ins.spectrum(ok)[1]+ins.spectrum(bad)[1], .1)
        self.assertEqual(np.linalg.matrix_rank(bad), 1)

    def test_nonlocal_credit(self):
        # Unequal outcome ranks. K0=I/sqrt(2), K1,K2 are scaled parity
        # projectors. A second example starts with nonzero old potential.
        signs = np.array([1, -1, 1, -1])
        even = np.outer(signs, signs) == 1
        for n in (1, 2):
            x = np.ones((4, 4))/4 if n == 1 else np.diag([.8, .6, 0, 0])
            children = [x/math.sqrt(2), x*even/math.sqrt(2), x*(~even)/math.sqrt(2)]
            self.assertAlmostEqual(sum(map(ins.mass, children)), 1)
            tails = [ins.spectrum(y) for y in children]
            for k in range(5):
                self.assertLessEqual(sum(sum(y[k*s:]) for y, s in zip(tails, (1, 2, 2))),
                                     sum(ins.spectrum(x)[k:])+1e-12)
            if n == 1:
                self.assertGreater(tails[1][1], 0.1)

    def test_matrices(self):
        self.assertEqual(ins.one_message()["histories"], 96)
        self.assertEqual(ins.constrained()["ground_max"], "5/8")

    def test_counterexample_to_pathwise_cost(self):
        a = np.diag(np.sqrt([.9, .1]))
        s = np.diag([1/3, 1])@a
        self.assertAlmostEqual(ins.mass(s), .2)
        self.assertAlmostEqual(ins.passive(s, [0, 1])/ins.mass(s), .5)
        self.assertAlmostEqual(ins.passive(a, [0, 1]), .1)


class FrontierTests(unittest.TestCase):
    def test_endpoints_and_skips(self):
        w = [F(4, 10), F(3, 10), F(2, 10), F(1, 10)]
        for t, f, c in [(0, F(7, 10), 0), (None, F(9, 10), F(4, 9))]:
            r = ft.certify([[0, 0, 2]], w, t)
            self.assertEqual((r["fidelity"], r["primal"]), (f, c))
        self.assertEqual(ft.certify([], w, None)["fidelity"], w[0])
        self.assertEqual(ft.certify([[0, 0, 0, 0]], w, None)["primal"], 0)
        with self.assertRaises(ValueError):
            energy.price([0, 0, 2], [.4, .3, .2], 1.0)

    def test_sorted_heterogeneous(self):
        rows = ft.levels([[2, 0], [0, 1, 1]])
        self.assertEqual([x for x, _ in rows], [0, 1, 1, 2, 3, 3])
        self.assertEqual(len(ft.levels([[0, 1, 2, 2]]*2, 2)), 8)
        self.assertEqual(ft.certify([[0, 1, 2, 2]]*2, [F(1, 10)]*10, None, 2)["fidelity"],
                         F(4, 5))
        with self.assertRaises(ValueError):
            ft.levels([[1, 2]])

    def test_exact_fixed(self):
        data = ft.receipt()["fixed"]
        self.assertEqual(data["binary2"]["cert"]["primal"], F(13, 29))
        self.assertEqual(data["binary3"]["cert"]["primal"], F(142, 139))
        for case in data.values():
            c = case["cert"]
            self.assertEqual(c["primal"], c["lower"])
            self.assertAlmostEqual(float(c["fidelity"]), sum(
                math.sqrt(x*y) for x, y in zip(c["masses"], c["weights"]))**2)
            self.assertEqual(sum(case["circuit"]["message_means"]), c["lower"])

    def test_primal_convex_and_isometries(self):
        for case in ft.receipt()["fixed"].values():
            c = case["cert"]
            if c["t"]:
                ins.convex_check(c)
            for route in itertools.product("AB", repeat=len(c["ports"])):
                ins.replay_prefix(c, route)

    def test_dual_bound_any_amplitude(self):
        e = [F(0), F(2), F(2), F(5)]
        # Rational unit vectors via stereographic projection.
        for u, v, w in itertools.product((F(1, 9), F(1, 5), F(1, 3)), repeat=3):
            r = u*u+v*v+w*w
            x = sorted([(1-r)/(1+r), 2*u/(1+r), 2*v/(1+r), 2*w/(1+r)], reverse=True)
            f = (sum(x)/2)**2
            self.assertEqual(sum(z*z for z in x), 1)
            for t in (F(1, 10), F(1), F(100)):
                self.assertLessEqual(energy.dual(e, [F(1, 4)]*4, f, t),
                                     sum(a*b*b for a, b in zip(e, x)))

    def test_expected_dual(self):
        z = ft.expected_certificate()
        self.assertLess(z["gap"], F(1, 10**20))
        self.assertGreaterEqual(z["gap"], 0)
        for k in range(9):
            t = z["intercept"]+z["count_price"]*k
            prices = [p for p, _ in ft.levels([[0, 1]]*k)[:4]]
            self.assertLessEqual(sum(z["slope"]/(4*(t+p)) for p in prices), 1)
        for i, plan in enumerate(z["fair_mixture"]):
            ins.replay_prefix(plan, "ABA"[:i+2])

    def test_expected_separation(self):
        z = ft.hard_vs_expected()
        self.assertEqual(z["mean_strategy"], F(229, 128))
        self.assertGreater(z["hard_lower"], z["mean_strategy"])
        shells = energy.boson_shells(10)
        for k, key in ((2, "hard_shells"), (4, "four_shells")):
            total = shells
            for _ in range(k-1):
                total = energy.convolution(total, shells)
            entries = [i for i, count in enumerate(total[:7]) for _ in range(count)][:256]
            self.assertEqual([entries.count(i) for i in range(entries[-1]+1)], z[key])

    def test_policy_search(self):
        for k in (2, 3):
            x = ins.search(k)
            self.assertLess(x["score"], 1)
            self.assertEqual(x["plans"], 4**(2**k-1))
            self.assertEqual(len(x["policy_preorder"]), 2**k-1)


class Controls(unittest.TestCase):
    def test_heat(self):
        c = limits.heat()
        self.assertGreater(c["log_Z_strict_lower"], c["proposed_upper_strictly_below"])
        self.assertGreater(-math.log1p(-math.exp(-3)), math.pi**4/(90*27))
        for n in (1, 2, 3, 4, 9):
            for x in (F(0), F(1, 2), F(1), F(5)):
                self.assertGreaterEqual(x**(n+1)-(n+1)*x+n, 0)

    def test_limits(self):
        x = limits.receipt()
        self.assertLess(x["controls"]["arithmetic"]["max_cost"], F(1, 100))
        self.assertEqual(x["controls"]["instant"]["integrated"], 0)
        for rows in x["hard_brackets"].values():
            self.assertGreater(rows[-1]["lower"]/rows[-1]["perfect"], F(749, 1000))

    def test_schedules(self):
        x = calendar_cost.receipt()
        self.assertEqual(x["alphabets"][-1], [0, 1, 2, 2, 3, 3, 3, 3])
        self.assertEqual(sum(r["samples"] for r in x["rows"]), 2384)
        for row in x["rows"]:
            s = row["schedule"]
            self.assertEqual(s["transit"]+s["resident"], row["ledger"][2])
            self.assertEqual(calendar_cost.dot(row["prices"], row["ledger"]), row["score"])
        self.assertEqual(x["rows"][4]["score"], 180)
        self.assertEqual(x["rows"][6]["ledger"][5], F(5, 2))

    def test_compiler_receipt(self):
        z = json.loads(Path(__file__).with_name("COMPILER.json").read_bytes())
        self.assertEqual(sum(r["cartesian_pairs"] for r in z["exact"].values()), 4514276)
        for r in z["exact"].values():
            winners = r["winners"]
            self.assertEqual([r["rows"][w["index"]]["flight"] for w in winners], [3, 3, 2])
            for w in winners:
                for row in r["rows"]:
                    score2 = calendar_cost.dot(w["prices"], [2*x for x in row["cost"]]+[1, row["flight"]])
                    self.assertGreaterEqual(score2, w["twice_score"])
