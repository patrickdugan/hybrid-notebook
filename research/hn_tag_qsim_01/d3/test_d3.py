"""Deterministic positive and negative controls for the frozen analysis."""
import unittest
from analyze import analyze, decision, sites
from design import N, REF, schedule


class TestD3(unittest.TestCase):
    def test_order(self):
        self.assertEqual(sites({"0010":N}),[1,-1,1,1])
        rows = list(schedule())
        self.assertEqual(len(rows),96)
        for i in (0,48):
            self.assertEqual([r["key"][2:] for r in rows[i:i+24]],
                             [r["key"][2:] for r in rows[i+24:i+48]][::-1])

    def test_rules(self):
        self.assertEqual(decision(REF+0.12),"unresolved")
        def fixture(bare, plus, minus):
            c = {}
            for r in schedule():
                x = {"bare":bare,"plus":plus,"minus":minus}.get(r["arm"],0)
                k = round(N*(1+x)/2)
                c[r["key"]] = {"0000":k,"1111":N-k}
            return analyze(c)["contrasts"][0]["recovered"]
        self.assertTrue(fixture(0,0,REF))
        self.assertFalse(fixture(0,REF,REF))
        self.assertFalse(fixture(REF,0,REF))
        self.assertFalse(fixture(0,0,0.55))
        with self.assertRaises(ValueError):
            analyze({})


if __name__=="__main__":
    unittest.main()
