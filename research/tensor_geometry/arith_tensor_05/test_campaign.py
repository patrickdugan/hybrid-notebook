"""Independent timing identities, regression checks and adversarial certificates."""
from fractions import Fraction as Q
import json
import unittest

import delivery as d
import graph
import switches
import traffic
import xor_policy as x


def load(name):
    return json.loads((d.ROOT/(name+".json")).read_bytes())


def proof():
    return load("BINARY")["full"]


class Campaign(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.out = {m: d.compile_mode(m) for m in traffic.MODES}

    def test_full_prices(self):
        for m, row in self.out.items():
            self.assertEqual(row["names"], d.cc.NAMES)
            self.assertEqual(row["rates"], d.cc.rates(m))
            self.assertEqual(row["candidates"], 16)
            self.assertGreater(row["serial_cost"], row["cost"])
            self.assertLess(row["serial_cost"]-row["cost"], Q(1, 1000))
            self.assertEqual(tuple(row["ledger"]["route"]), (4, 2) if m == "calendar" else (3, 3))
            b = row["bounds"]
            for name in ("adaptive", "release", "readout"):
                self.assertLess(row["guarded"]["cost_ceiling"]-b[name]["lower"], Q(1, 1000))
            for name in ("wire", "flight", "declared"):
                self.assertGreater(b[name]["cost_improvement"], Q(1, 1000))
            self.assertLess(b["wire"]["cost_improvement"], Q(26, 10000))
            for v in b.values():
                self.assertEqual(v["lower"], d.qt.TARGET*v["slope"]-v["ceiling"])
                self.assertEqual(v["cost_improvement"], row["cost"]-v["lower"])
                self.assertTrue(0 < v["score_improvement"] < v["cost_improvement"])
                self.assertGreater(v["rank_defect"], v["refund"])

    def test_event_costs(self):
        for m, row in self.out.items():
            for candidate in load("POLICIES")[m]:
                program = x.exact(candidate["plan"])
                k, e = program["skip"], d.dot(program["seed"], d.E)
                for opt in x.schedules(m, program):
                    D, t = opt["route"]
                    serial = opt["serial"]
                    s = (1, 0, 23, 15) if serial else (3, 0, 43, 12)
                    v = s + (0, 0, 0, 1, 1, 0, 0, 0, 1, 1)
                    w = (11, 2, (223 if serial else 159)+6*t, (51 if serial else 34)+t,
                         2*D, e, t*e, 5, 5, 0, 0, Q(3, 4), 2, 2)
                    self.assertEqual(d.cc.ledger(opt["skip_events"]), v)
                    self.assertEqual(d.cc.ledger(opt["send_events"]), w)
                    self.assertEqual(opt["resources"], [k*a+(1-k)*b for a,b in zip(v,w)])
                    self.assertEqual(opt["cost"], d.dot(row["rates"], opt["resources"]))
                    test = (8, 4, 116+2*opt["resources"][3], 36, 6, Q(7, 20),
                            Q(21, 20), 1, 4, 0, 0, Q(3, 4), 1, 1)
                    self.assertEqual(tuple(opt["probe_increment"]), test)
                    self.assertEqual(opt["tested"], opt["cost"]+d.dot(test, row["rates"]))

    def test_mask_completeness(self):
        for i in x.I:
            for j in x.I:
                self.assertEqual(sum(x.sign(i,h)*x.sign(j,h) for h in x.MASKS), 4*int(i == j))
            for u in x.MASKS:
                self.assertEqual(x.label(x.label(i,u),u), i)
        for u in self.out.values():
            p = u["program"]
            self.assertFalse(p["retry"])
            self.assertEqual(p["invalid_mass"], 0)
            self.assertEqual(len(p["branches"]), 16)
            self.assertGreater(p["fidelity_floor"], d.qt.TARGET)
            self.assertEqual(tuple(p["reference"]), d.L)
            for i in x.I:
                s = p["skip"]*int(i == 0)
                self.assertEqual(s+sum(b["masses"][i] for b in p["branches"]), d.L[i])
            self.assertGreater(u["guarded"]["floor"], d.qt.TARGET+Q(1, 2*10**6))

    def test_bad_half(self):
        plan = load("POLICIES")["distance"][0]["plan"]
        plan["diagonal"][0] = "3/2"
        with self.assertRaises(AssertionError):
            x.exact(plan)

    def test_price_tampering(self):
        a = load("calendar_adaptive")
        with self.assertRaises(AssertionError):
            d.audit("calendar", "wire", a)
        a["root"][2] = "0"
        with self.assertRaises(AssertionError):
            d.audit("calendar", "adaptive", a)

    def test_unannounced(self):
        for m, row in self.out.items():
            b = row["bounds"]["adaptive"]
            self.assertEqual(b["common"], Q(45, 100000))
            self.assertEqual(d.dot(d.L,b["fallback"]), b["ceiling"])
            with self.assertRaises(AssertionError):
                d.unconditioned(m, b["slope"], [0, 0, 0])

    def test_optional_decoder(self):
        for m, row in self.out.items():
            b = row["bounds"]["release"]
            self.assertLessEqual(b["unchanged_limit"], Q(3,5))
            self.assertEqual(b["common"], 58*d.UNIT)
            self.assertEqual(b["refund"], 263*d.UNIT)
            self.assertGreater(b["high_seed_margin"], 0)
            self.assertEqual(b["high_seed_checks"], 2970 if m == "calendar" else 1530)
            self.assertEqual(b["first_R"], d.routes(m, "release"))
            for q in (Q(0), Q(3,5), Q(7,10), Q(1)):
                h = b["slope"]*max(d.L)*max(0,Q(5,3)*q-1)
                self.assertGreaterEqual(h+(1-q)*13*d.UNIT, Q(26,5)*d.UNIT)

    def test_direction_advantage(self):
        b = switches.binary()
        self.assertLess(b["width"], Q(184, 10**13))
        self.assertGreater(b["improvement"], Q(69, 10000))
        self.assertEqual(graph.blind_comparison()["bound"], Q(9, 10))
        self.assertEqual(graph.alternating()["bound"], Q(7, 8))
        self.assertEqual(graph.alternating()["arcs"], 6)

    def test_loop_and_missing_exit(self):
        p = proof()
        c = graph.binary_contract()
        del p["after"]["rules"]["R"]
        with self.assertRaises(AssertionError):
            graph.check(c,p)
        c["ports"]["F"][1][-1] = "199/100"
        with self.assertRaises(AssertionError):
            graph.check(c,proof())

    def test_wrong_restriction(self):
        with self.assertRaises(AssertionError):
            graph.check(graph.binary_contract(), load("BINARY")["product"])

    def test_gram_off_diagonal(self):
        # A diagonal-only test misses this coherent rank-one effect.
        p = Q(1,2)
        args = ([Q(1)], Q(2), [[Q(1,2), Q(2)]], p, Q(0), Q(1,2))
        self.assertGreaterEqual(min(graph.binary_tests(*args, True)), 0)
        self.assertLess(min(graph.binary_tests(*args, False)), 0)

    def test_domains(self):
        for v in (0.1, True):
            with self.assertRaises(ValueError):
                graph.rational(v)
        p = proof()
        p["after"]["cover"].pop(0)
        with self.assertRaises(AssertionError):
            graph.check(graph.binary_contract(), p)

    def test_ordering(self):
        port = ("R", (Q(0),Q(2)), Q(0))
        order = [(0,0), (1,0), (0,1), (1,1)]
        v = graph.rows([[1,2]])
        graph.check_edge(v, graph.rows([[1,2,3,4]]), port, order, 2)
        with self.assertRaises(AssertionError):
            graph.check_edge(v, graph.rows([[1,2,3,4]]), port, order, None)
        with self.assertRaises(AssertionError):
            graph.check_edge(v, v, port, order[:-1]+[(1,0)], 2)

    def test_caps_can_beat_minimum_matrix(self):
        order = [(0,0), (0,1), (1,0), (1,1)]
        graph.check_edge(graph.rows([[2,3]]), graph.rows([[1,2,3,3]]),
                         ("R",(0,0),0), order, 2)
        pairs = [(1,3),(2,3)]
        def residual(i,j):
            return (2+i)*int(i == j)-sum(Q((-1)**(l*(i+j)),2)*min(t[i],t[j])
                                         for l,t in enumerate(pairs))
        self.assertEqual(residual(0,0)*residual(1,1)-residual(1,0)**2, -Q(1,4))

    def test_early_offer(self):
        a, b = switches.early_offer(), switches.improved_cover()
        self.assertGreater(a["improvement"], Q(98, 10000))
        self.assertGreaterEqual(a["fidelity_floor"], Q(9, 10))
        self.assertLess(b["sufficient_gap"], Q(26, 5))
        self.assertEqual(b["lower"], Q("0.949181111052721"))
        self.assertLess(b["upper"]-b["lower"], Q(31, 10**13))

    def test_finite_fees(self):
        a = switches.caps()
        self.assertEqual(a["cap"]["cutoff"], 44)
        self.assertEqual(a["zero_ceiling"]["full_dual"], 0)
        self.assertGreater(a["zero_ceiling"]["feasible_infimum"], 0)
        self.assertTrue(all(x["best_under_n"] < 1 for x in a["perfect"]))


if __name__ == "__main__":
    unittest.main()
