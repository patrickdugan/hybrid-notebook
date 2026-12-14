"""Negative controls and physical accounting for AT-05."""
from fractions import Fraction as Q
import json
import unittest
import calendar05 as cal
import repeated
import traffic as t


def data(mode="calendar"):
    return json.loads((t.ROOT/(mode+".json")).read_bytes())


class Tests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.out = cal.results()

    def test_routes(self):
        self.assertEqual(t.charges("calendar"), [
            (Q("1.03"), Q(".50021"), Q(".75042")), (Q("1.02"), Q(".50028"), Q(".75056"))])
        self.assertEqual(t.charges("distance"), [
            (Q("1.03"), Q(".59"), Q(".93")), (Q("1.02"), Q(".62"), Q(".99"))])
        self.assertEqual(self.out["calendar"]["delivery"]["route"], (4, 2))
        self.assertEqual(self.out["distance"]["delivery"]["route"], (3, 3))

    def test_bounds(self):
        for entry in self.out.values():
            b, d = entry["bounds"], entry["delivery"]
            self.assertGreater(b["floor"], Q(9, 10))
            self.assertLess(b["traffic_gap"], Q(23, 10**9))
            self.assertLess(d["gap"], Q(68, 10000))
            self.assertEqual(d["gap"], b["traffic_gap"]+d["local_and_time_cost"])
            self.assertGreater(d["score_improvement"], 0)
            self.assertLess(d["score_improvement"], d["gap"])

    def test_reference_and_flags(self):
        for mode in t.MODES:
            plan = t.qt.primal(data(mode)["plan"])
            self.assertEqual(tuple(plan["reference"]), t.L)
            wire = self.out[mode]["delivery"]["wiring"]
            self.assertEqual(wire["decode"].count(None), 1)
            self.assertEqual(len(set(x for row in wire["fourier"] for x in row)), 15)
            self.assertFalse(wire["retry"])
            self.assertEqual(len(wire["splits"])+3*len(wire["fourier"]), 21)

    def test_timing(self):
        for mode, entry in self.out.items():
            d = entry["delivery"]
            p = t.qt.primal(data(mode)["plan"])
            k = p["skip"]
            slots = [live for _, duration, live, _ in d["continued_events"] for _ in range(duration)]
            self.assertEqual(d["mean"][2], k*23+(1-k)*sum(slots))
            self.assertEqual(d["mean"][3], k*15+(1-k)*len(slots))
            self.assertEqual(d["mean"][0], k+26*(1-k))
            self.assertEqual(d["mean"][1], 0)
            self.assertEqual(d["mean"][4], (1-k)*2*d["route"][0])
            self.assertEqual(d["mean"][5], p["excited"])
            self.assertEqual(d["mean"][6], p["excited"]*d["route"][1])
            self.assertEqual(d["mean"][11], p["fee"])
            self.assertEqual(d["probe_increment"][3], 36)
            self.assertEqual(d["probe_increment"][2], 116+2*d["mean"][3])
            self.assertEqual(d["probe_increment"][5], Q(7, 20))

    def test_parent_improvement(self):
        old = json.loads((t.PARENT/"TGB.json").read_bytes())["delivery"]
        for mode, entry in self.out.items():
            base = old[mode]["result"]
            self.assertGreater(entry["bounds"]["traffic_lower"], Q(base["lower"]))
            self.assertLess(entry["delivery"]["cost"], Q(base["cost"]))
            self.assertEqual(tuple(map(Q, base["rates"])), t.cc.rates(mode))

    def test_reject_holes(self):
        d = data()
        d["cover"]["leaves"].pop()
        with self.assertRaises(AssertionError):
            t.verify("calendar", d)

    def test_reject_unordered_prices(self):
        d = data()
        d["cover"]["vertices"][0][1][3] = -1
        with self.assertRaises(AssertionError):
            t.verify("calendar", d)

    def test_reject_wrong_tariff(self):
        with self.assertRaises(AssertionError):
            t.verify("calendar", data("distance"))

    def test_reject_bad_skip(self):
        d = data()
        d["plan"]["skip"] = "1/2"
        with self.assertRaises(AssertionError):
            t.qt.primal(d["plan"])

    def test_repetition(self):
        ex = repeated.extension()
        self.assertEqual(ex["quadratic_checks"], 3744)
        self.assertLess(ex["maximum_required"], Q(71, 10))
        self.assertGreater(ex["maximum_required"], 7)
        with self.assertRaises(AssertionError):
            repeated.extension(Q(7))


if __name__ == "__main__":
    unittest.main()
