"""Deterministic checks of physical bit indices, pooling, labels and error signs."""
import json
import unittest
import analyze as a


class Diagnostics(unittest.TestCase):
    def setUp(self):
        p = json.loads((a.HERE/"plan.json").read_bytes())
        self.c = {s["key"]:{"0"*len(s["sites"]):1024} for s in p["schedule"]}

    def test_equal(self):
        r = a.analyze(self.c)
        self.assertEqual(len(r["contrasts"]),62)
        self.assertTrue(all(x["direction"]=="unresolved" for x in r["contrasts"]))

    def test_paired(self):
        self.c["0-copyL-0-1"] = {"01":1024}
        r = a.analyze(self.c)
        x = next(x for x in r["contrasts"] if x["q"]==1 and x["input"]==0 and x["left"]=="copyL")
        self.assertEqual(x["delta"],.5)
        self.assertEqual(x["direction"],"higher")
        self.assertTrue(x["paired"])

    def test_width(self):
        self.c["1-wide-1-1"] = {"000010000000":1024}
        r = a.analyze(self.c)
        x = {x["q"]:x for x in r["summary"] if x["input"]==1 and x["condition"]=="wide"}
        self.assertEqual(x[1]["error"],1)
        self.assertEqual(x[7]["error"],.5)

    def test_incomplete(self):
        self.c["0-solo-0-1"] = {"0":1023}
        with self.assertRaises(ValueError):
            a.analyze(self.c)
        del self.c["0-solo-0-1"]
        with self.assertRaises(ValueError):
            a.analyze(self.c)


if __name__ == "__main__":
    unittest.main()
