"""Adversarial tests and the shared exact study for finish.py."""
from copy import deepcopy
from functools import lru_cache
from fractions import Fraction as Q
import unittest
import adversary
import blind
import cones
import intervals
import modulus
import records
from test_prepare import campaign
from exact import eye, mat


def feedback():
    # A Bob decision based on a result obtained after the first receipt
    # has a charged appointment even on the branch that elects to stop.
    cases = []
    for start in range(8, 13):
        for delay in range(4):
            launch = start+2+delay
            receipt = launch+3
            units = 5+2+4+3+2*(receipt-8)
            assert units >= 13+11
            cases.append([start, launch, receipt, units])
    # An unfinished operation could not have been chosen after receipt.
    pending = set(range(7, 10))
    assert 8 in pending and min(pending) < 8
    # Silent termination versus sending one more bit would undercharge.
    assert cases[0][-1]-4-3 < 13+11
    return dict(decisions=cases, pending_start=min(pending), first_receipt=8)


def hidden():
    # Unobserved I/Z with equal probabilities erases the input phase.
    # Use four Kraus matrices so the amplitudes are rational.
    plus = [["1/2", "1/2"], ["1/2", "1/2"]]
    minus = [["1/2", "-1/2"], ["-1/2", "1/2"]]
    I = [["1/2", 0], [0, "1/2"]]
    Z = [["1/2", 0], [0, "-1/2"]]
    p = dict(reference=1, start="q", input=plus,
             nodes={"q": dict(A=2, B=1, stop={}, actions={"erase": dict(kind="A",
                    charge=[[0, 0], [0, 0]], branches=[["z", [I, Z, I, Z]]])}),
                    "z": dict(A=2, B=1, stop={"plus": plus, "minus": minus}, actions={})})
    g = cones.graph
    values = [g.execute(p, [["z", s, []], ["q", "erase", [0]]])["score"] for s in ("plus", "minus")]
    assert max(values) == Q(1, 2)
    revealed = deepcopy(p)
    revealed["nodes"]["q"]["actions"]["erase"]["branches"] = [["z", [I, I]], ["z", [Z, Z]]]
    plan = [["z", "plus", []], ["z", "minus", []], ["q", "erase", [0, 1]]]
    assert g.execute(revealed, plan)["score"] == 1
    return dict(hidden=max(values), revealed=1, menu=p, illegal_plan=plan)


@lru_cache(1)
def study():
    base = campaign()
    cases = adversary.check()
    receipts = intervals.audit(base)
    table = {}
    for t, row in base.items():
        for s, z in row["repaired"].items():
            improvement = receipts[t+"_"+s]["prompt"]
            price = improvement["cost"]
            lows = {k: v["lower"] for k, v in cases["fallback"][t].items()}
            lows.update(without_crossing=z["lower"]-Q(11, 100000), full=z["lower"])
            table[t+"_"+s] = dict(price=price, floor=z["floor"], test=improvement["tested"],
                prepared=z["corrected_cost"], prepared_width=z["conditional_gap"],
                lower=lows, widths={k: price-v for k, v in lows.items()},
                gain=price-z["lower"]-row["proof"]["cases"]["ready"]["alpha"]*(z["floor"]-Q(9, 10)))
    mixed, disks, _ = cones.rotation(True)
    search = dict(mixed=modulus.solve(mixed, {"a": 0, "f": 0}, "1/8", "1/8",
                                     "1/1000", disk=disks, limit=3),
                  hidden=modulus.solve(hidden()["menu"], {"q": 1, "z": 0}, 1, 1, "1/1000"))
    return dict(retry=modulus.retry(), search=search, cases=cases, intervals=receipts, endpoints=table, feedback=feedback(),
                records=records.check(), hidden=hidden(), cones=cones.examples(),
                rates=modulus.example(), blind=blind.regression(),
                adaptive=modulus.choose(cones.rotation(True)[0], {"a": 0, "f": 0},
                                        "1/8", "1/8", "1/1000"))


class Delivery(unittest.TestCase):
    def test_comparisons(self):
        z = study()["endpoints"]
        self.assertEqual(len(z), 4)
        for row in z.values():
            w = row["widths"]
            self.assertLess(w["full"], Q(1, 1000))
            self.assertLessEqual(0, row["gain"])
            self.assertLess(row["gain"], w["full"])
            self.assertLess(Q(1, 1000), w["without_crossing"])
            self.assertLess(w["without_crossing"], w["wire"])
            self.assertLess(w["wire"], w["flight"])

    def test_routes(self):
        for case in study()["intervals"].values():
            self.assertEqual(len(case["prices"]), 2)
            self.assertEqual(len(case["schedules"]), 4)
            self.assertEqual(len(case["forced_flags"]), 17)
            prompt = case["prompt"]
            self.assertLess(prompt["cost"], min(case["prices"]))
            self.assertEqual(prompt["schedule"]["port"], ("B1", "B0"))
            self.assertEqual(prompt["schedule"]["release"], case["schedules"]["0"]["release"])
            for row in case["forced_flags"]:
                self.assertLess(row["score_floor"], Q(9, 10))

    def test_pre(self):
        rows = study()["cases"]["dispatch"]
        self.assertEqual(len(rows), 30)
        self.assertEqual({r[1] for r in rows if not r[3]}, {10, 11, 12, 13})

    def test_support(self):
        self.assertEqual(sum(study()["cases"]["support"]["one_bit_supports"].values()), 8402)

    def test_staggered(self):
        self.assertEqual(study()["cases"]["crossing"],
                         dict(together=1700, successive=2552, trace=2120, commute=105))

    def test_feedback(self):
        self.assertEqual(min(x[-1] for x in feedback()["decisions"]), 24)
        z = study()["cases"]["postselection"]
        self.assertLess(z["selected_cross"], z["invalid_minimum"])
        self.assertGreaterEqual(z["selected_cross"], z["repaired_minimum"])

    def test_reuse_busy(self):
        t = intervals.Timeline()
        t.event("first", 3, 3, ("A0",))
        with self.assertRaises(AssertionError):
            t.event("overlap", 5, 2, ("A0",))

    def test_reference_access(self):
        with self.assertRaises(AssertionError):
            intervals.Timeline().event("bad", 0, 3, ("R1",))

    def test_life(self):
        t = intervals.Timeline()
        t.life(("A1",), 0, 6, "Alice")
        with self.assertRaises(AssertionError):
            t.life(("A1",), 5, 7, "link")

    def test_accounted_code(self):
        _, a = intervals.run(False, (4, 2), 0, "000")
        _, b = intervals.run(False, (4, 2), 0, "111111")
        self.assertEqual(a, b)

    def test_projection(self):
        r = study()["records"]
        self.assertEqual(r["weighted"], Q(1, 6))
        self.assertTrue(all(z["column"]+z["remainder"] == z["selected"] and
                            z["remainder"] > 0 for z in r["rows"]))

    def test_bad_domination(self):
        with self.assertRaises(AssertionError):
            records.split(eye(9), eye(9, 0), mat([[1]]*9))

    def test_wrong_fixed_length(self):
        r = study()["cases"]["records"]
        self.assertNotEqual(r["average"], r["wrong_fixed_length"])


class Graphs(unittest.TestCase):
    def test_examples(self):
        for item in study()["cones"].values():
            self.assertEqual(item["result"]["gap"], 0)

    def test_pin(self):
        p, c, _ = cones.rotation()
        p["input"] = [[0, 0], [0, 1]]
        with self.assertRaises(AssertionError):
            cones.disk_upper(p, c)

    def test_missing_exit(self):
        p, c, _ = cones.rotation(True)
        del c["transfers"]["a"]["back"]
        with self.assertRaises(AssertionError):
            cones.disk_upper(p, c)

    def test_nonzero_free_residual(self):
        p, c, _ = cones.rotation()
        c["transfers"]["a"]["turn"][1][0][0] = "599999999999999999/1000000000000000000"
        with self.assertRaises(AssertionError):
            cones.disk_upper(p, c)

    def test_cap(self):
        p, c, _ = cones.rotation()
        c["transfers"]["a"]["turn"][0] = [0, 0, "1/1000"]
        with self.assertRaises(AssertionError):
            cones.disk_upper(p, c)

    def test_hidden(self):
        z = hidden()
        with self.assertRaises(ValueError):
            cones.graph.execute(z["menu"], z["illegal_plan"])
        self.assertEqual(z["revealed"]-z["hidden"], Q(1, 2))

    def test_many_paid(self):
        p, c, _ = cones.rotation(True)
        plan = [["a", "test", []], ["a", "turn", [0]]]
        for i in range(5):
            plan.append(["f", "send", [len(plan)-1]])
            if i != 4:
                plan.append(["a", "back", [len(plan)-1]])
        self.assertEqual(cones.bracket(p, c, plan)["fee"], Q(9, 8))

    def test_tiny_toll(self):
        p, _, _ = cones.rotation(True)
        p["nodes"]["f"]["actions"]["send"]["charge"][0][0] = 0
        with self.assertRaises(AssertionError):
            modulus.modulus(p, {"a": 0, "f": 0}, "1/8", "1/8", 72, 2690)

    def test_no_generator(self):
        p, _, _ = cones.rotation(True)
        del p["nodes"]["a"]["actions"]["turn"]
        with self.assertRaises(AssertionError):
            modulus.classify(p, {"a": 0, "f": 0}, Q(1, 8), Q(1, 8))

    def test_irreversible_descent(self):
        p = hidden()["menu"]
        self.assertEqual(modulus.classify(p, {"q": 1, "z": 0}, 1, 1), [])
        with self.assertRaises(AssertionError):
            modulus.classify(p, {"q": 0, "z": 0}, 1, 1)

    def test_modulus(self):
        z = study()["rates"]
        self.assertLess(z["error"], Q(1, 10000))
        self.assertEqual(z["horizon"], 3192976273)
        self.assertLess(study()["adaptive"]["error"], Q(1, 1000))
        proofs = study()["search"]
        self.assertEqual(proofs["mixed"]["depth"], 2)
        self.assertEqual(proofs["mixed"]["lower"], Q(7, 8))
        self.assertEqual(proofs["hidden"]["upper"], Q(1, 2))
        self.assertTrue(all(r["met"] and r["gap"] == 0 for r in proofs.values()))
        menu = hidden()["menu"]
        cut = modulus.solve(menu, {"q": 1, "z": 0}, 1, 1, "1/1000", limit=0)
        self.assertFalse(cut["met"])
        self.assertEqual(cut["gap"], 1)
        repeated = study()["retry"]["proof"]
        self.assertEqual(repeated["depth"], 116)
        self.assertLess(repeated["gap"], Q(1, 1000))

    def test_automata(self):
        z = study()["blind"]
        self.assertEqual(z["words"], 31)
        with self.assertRaises(AssertionError):
            modulus.classify(z["menu"], {"q": 0}, 1, 1)

    def test_rational(self):
        for n in range(14):
            self.assertEqual(sum(v*v for v in blind.amplitudes(Q(n, 13))), Q(n, 13))


if __name__ == "__main__":
    unittest.main()
