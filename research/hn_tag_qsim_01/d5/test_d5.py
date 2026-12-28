import unittest
from collections import Counter

from design import D4, updated, CELLS, N, REF, schedule
from analyze import drift, analyze, compare, COMBO, decision, sites, TOTAL


class TestD5(unittest.TestCase):
    def test_balance(self):
        rows = list(schedule())
        self.assertEqual(len(rows),112)
        self.assertEqual(len({r["key"] for r in rows}),112)
        for i in (0,56):
            self.assertEqual([r["key"][2:] for r in rows[i:i+28]],
                             [r["key"][2:] for r in rows[i+28:i+56]][::-1])
        for p in "AB":
            for c in CELLS:
                f = Counter(r["flip"] for r in rows if r["layout"]==p and r["cell"]==c)
                self.assertEqual(f,{0:4,1:4} if c.endswith(".sym") else {0:8})

    def test_epoch(self):
        self.assertFalse(updated(D4("preflight")["calibration_at"]))
        self.assertFalse(updated("2026-12-27T11:57:08+00:00"))
        self.assertTrue(updated("2026-12-27T11:57:09+00:00"))
        controls = D4("analysis")["controls"]
        self.assertFalse(any(r["resolved"] for r in drift(controls)))
        controls[0]["p1_given_0"][1] -= .10
        self.assertEqual([r["site"] for r in drift(controls) if r["resolved"]],[1])

    def test_control_path(self):
        x = {c:REF for c in CELLS}
        x[COMBO] += .07
        self.assertTrue(compare("B",x)[1]["d4_pattern"])
        self.assertFalse(compare("A",x)[1]["d4_pattern"])
        x["bare.sym"] = x[COMBO]
        self.assertFalse(compare("B",x)[1]["d4_pattern"])

    def test_estimator(self):
        self.assertEqual(sites({"0010":N}),[1,-1,1,1])
        data = {r["key"]:{"0000":N//2,"1111":N//2} if r["flip"] else {"0000":N}
                for r in schedule()}
        a = analyze(data)
        self.assertEqual(TOTAL,24576)
        for r in a["results"]:
            self.assertEqual(r["value"],0.5 if r["cell"].endswith(".sym") else 1)
        data.pop(next(iter(data)))
        with self.assertRaises(ValueError):
            analyze(data)

    def test_recovery(self):
        good = {c:0 for c in CELLS}
        good[COMBO] = REF
        self.assertTrue(compare("A",good)[1]["recovered"])
        for c in CELLS:
            bad = dict(good)
            bad[c] = 0 if c==COMBO else REF
            self.assertFalse(compare("A",bad)[1]["recovered"])
        self.assertEqual(decision(REF+.12),"unresolved")


if __name__=="__main__":
    unittest.main()
