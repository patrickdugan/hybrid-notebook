"""Acceptance tests, including witnesses that must fail."""
from fractions import Fraction as Q
import json
import unittest

import calendar06 as c
import compile_at06 as compiler
import examples
import bellman as b
import exact as x
import uniform as u


class MatrixTests(unittest.TestCase):
    def test_singular_schur(self):
        A = x.mat([[1, (0, 1)], [(0, -1), 1]])
        self.assertTrue(x.psd(A))
        self.assertFalse(x.psd(x.sub(A, x.eye(2, Q(1, 10**30)))))
        self.assertFalse(x.psd(x.mat([[0, 1], [1, 1]])))
        self.assertFalse(x.psd(x.mat([[1, (0, 1)], [(0, 1), 1]])))

    def test_no_float(self):
        for y in [1.0, True, 1j]:
            with self.assertRaises(AssertionError):
                x.number(y)

    def test_mixture(self):
        self.assertEqual(examples.mixture()["upper"], Q(1, 2))

    def test_nondiagonal(self):
        A = x.mat([[1, (0, 1)], [(0, -1), Q(1, 2)]])
        self.assertTrue(all(A[i][i][0] > 0 for i in range(2)))
        self.assertFalse(x.psd(A))

    def test_disposal(self):
        # Erasing one half of a Bell state gives the maximally mixed marginal.
        rho = examples.repeated()["input"]
        self.assertEqual(x.reference(rho, 2), x.eye(2, Q(1, 2)))
        K = [x.kron(x.eye(2), x.mat([r])) for r in [[1, 0], [0, 1]]]
        selected = [x.mul(M, x.mul(rho, x.adj(M))) for M in K]
        self.assertEqual(x.total(selected), x.reference(rho, 2))
        self.assertNotEqual(x.scale(2, selected[0]), x.reference(rho, 2))

    def test_private_projection(self):
        # A single correlated outcome cannot be replaced by its product marginal.
        P = examples.repeated()["input"]
        selected = x.scale(Q(1, 4), P)
        self.assertTrue(x.margin(x.eye(4, Q(1, 4)), selected))
        self.assertGreater(x.ev(P, selected), x.ev(P, x.eye(4, Q(1, 16))))


class GraphTests(unittest.TestCase):
    def setUp(self):
        self.g = json.loads((c.ROOT/"MENU.json").read_bytes())
        self.p = json.loads((c.ROOT/"WITNESS.json").read_bytes())
        self.cert, self.plan = self.p["certificate"], self.p["program"]

    def test_sandwich(self):
        z = b.bracket(self.g, self.cert, self.plan)
        self.assertEqual(z["lower"], Q(4, 5))
        self.assertEqual(z["gap"], 0)
        self.assertEqual(examples.no_record(self.g), Q(12, 25))
        self.assertEqual(sum(z["tests"].values()), 38)

    def test_forged_input(self):
        self.g["nodes"]["out"]["actions"].clear()
        with self.assertRaises(AssertionError):
            b.upper(self.g, self.cert)

    def test_omitted_exit(self):
        self.cert["mixtures"]["draw"].pop()
        with self.assertRaises(ValueError):
            b.upper(self.g, self.cert)

    def test_invalid_continuation(self):
        self.cert["mixtures"]["draw"][1][1].pop()
        with self.assertRaises(AssertionError):
            b.upper(self.g, self.cert)

    def test_bad_mixture(self):
        self.cert["mixtures"]["out"][0][2][0] = -1
        with self.assertRaises(AssertionError):
            b.upper(self.g, self.cert)

    def test_wrong_operator(self):
        self.cert["planes"]["out"] = [x.eye(4, 0) for _ in self.cert["planes"]["out"]]
        with self.assertRaises(AssertionError):
            b.upper(self.g, self.cert)

    def test_reference_is_not_a_workspace(self):
        self.g["nodes"]["correct"]["actions"]["plus"]["branches"][0][1][0] = x.eye(4)
        with self.assertRaises(AssertionError):
            b.parse(self.g)

    def test_missing_kraus(self):
        self.g["nodes"]["draw"]["actions"]["observe"]["branches"][0][1].pop()
        with self.assertRaises(AssertionError):
            b.parse(self.g)

    def test_bad_custody(self):
        self.g["nodes"]["return"]["actions"]["reverse"]["kind"] = "F"
        with self.assertRaises(AssertionError):
            b.parse(self.g)

    def test_bad_cycle(self):
        self.plan[-1][-1][0] = len(self.plan)-1
        with self.assertRaises(AssertionError):
            b.execute(self.g, self.plan)

    def test_failure(self):
        p = [["return", "!", []], ["draw", "observe", [0, 0]], ["in", "transmit", [1]]]
        result = b.execute(self.g, p)
        self.assertEqual(result["reward"], 0)
        self.assertEqual(result["fee"], Q(2, 25))
        self.assertEqual(result["failed"], x.eye(2, Q(1, 2)))

    def test_coarsening(self):
        g = self.g
        parts = g["nodes"]["draw"]["actions"]["observe"]["branches"]
        parts[0][1].extend(parts.pop()[1])
        b.parse(g)
        with self.assertRaises(ValueError):
            b.execute(g, self.plan)
        # One post-instrument observation with three hidden Kraus rows.
        sol = examples.synthesize(g, 6)
        self.assertEqual(b.execute(g, sol["program"])["score"], Q(12, 25))

    def test_progress(self):
        g = self.g
        graph, rho = b.parse(g)
        for n, _, actions in graph.values():
            for C, _ in actions.values():
                self.assertTrue(x.margin(C, x.eye(n, Q(1, 25))))
        for k in range(7):
            data = examples.synthesize(g, k)
            z = b.bracket(g, data["certificate"], data["program"])
            self.assertLessEqual(z["gap"], Q(24, 25)**k)

    def test_free_wait(self):
        g = examples.loop()
        p = examples.synthesize(g, 12)
        self.assertEqual(b.bracket(g, p["certificate"], p["program"])["gap"], 1)


class UniformTests(unittest.TestCase):
    def setUp(self):
        self.g, self.p = u.instance(Q(2, 3)-Q(1, 10**7))
        self.r = self.p["nodes"]["in"]["rules"][0]["binary"]

    def test_lottery(self):
        r = u.campaign()
        self.assertEqual(r[0]["gap"], 0)
        self.assertEqual(r[1]["audit"]["beyond_individual_caps"], 1)

    def test_bad_gram(self):
        self.r["Y"][0] = [[1, 0], [0, 0]]
        with self.assertRaises(AssertionError):
            u.check(self.g, self.p)

    def test_cross_terms(self):
        Y = self.r["Y"][0]
        self.r["Y"][0] = [[Y[0][0], 0], [0, Y[1][1]]]
        with self.assertRaises(AssertionError):
            u.check(self.g, self.p)

    def test_fixed_order(self):
        self.r["draws"] = [[1, 0, self.r["draws"][0][2]]]
        with self.assertRaises(AssertionError):
            u.check(self.g, self.p)

    def test_missing_slot(self):
        self.r["draws"][0][2].pop()
        with self.assertRaises(AssertionError):
            u.check(self.g, self.p)

    def test_omitted_rule(self):
        del self.p["nodes"]["pair"]["rules"][0]["forward"]
        with self.assertRaises(AssertionError):
            u.check(self.g, self.p)


class CalendarTests(unittest.TestCase):
    def test_both_contracts(self):
        for mode, requested in zip(c.t.MODES, [Q(1246743700251631533, 1250000000000000000000),
                                               Q(49467823299433237, 50000000000000000000)]):
            for fresh in (False, True):
                z = compiler.compile_mode(mode, fresh)
                self.assertEqual(z["gap"], requested)
                self.assertEqual(z["circuit"]["invalid_mass"], 0)
                self.assertEqual(tuple(z["circuit"]["reference"]), c.L)
                self.assertEqual(z["ledger"]["send"][1], 2)
                self.assertEqual(len(z["ledger"]["resources"]), 14)
                self.assertEqual(z["ledger"]["resources"][9:11], [0, 0])
                self.assertGreaterEqual(z["circuit"]["fidelity_floor"], Q(9, 10))

    def test_missing_case(self):
        z = c.read("distance")
        del z["later"]
        with self.assertRaises(AssertionError):
            c.verify("distance", z)

    def test_bad_cover(self):
        z = c.read("calendar")
        z["ready"]["cover"]["leaves"].pop()
        with self.assertRaises(AssertionError):
            c.verify("calendar", z)

    def test_cache_accounting(self):
        for m in c.t.MODES:
            x0 = compiler.candidate(m, True)[1]
            x1 = compiler.candidate(m, False)[1]
            for k in ("skip", "send"):
                self.assertEqual([x0[k][i]-x1[k][i] for i in range(4)], [1, 0, 2, 3])
            self.assertEqual(x0["cost"]-x1["cost"], 9*c.U)

    def test_integer_envelope(self):
        z = c.clock_checks()
        self.assertLess(z["fraction_of_slack"], 1)
        self.assertEqual(z["post_guarantee"], Q(9527, 100))
        self.assertEqual(z["escape"], 219)


if __name__ == "__main__":
    unittest.main()
