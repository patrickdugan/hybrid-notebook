"""Synthetic controls, independent of experimental outcomes."""
import cmath
import math
import unittest
import analyze as a


def fake():
    plan=a.json.loads((a.HERE/"plan.json").read_bytes())
    counts={}
    for r in plan["schedule"]:
        z=.8+0j
        if r["arm"]!="W":
            d=r["depth"]
            if r["arm"]=="L":
                z*=cmath.exp((-.004+(.16j if r["mode"]=="plain" else 0j))*d)
            else:
                z*=math.exp(-.07*d)
        mu=.09+r["sign"]*(z.real if r["axis"]=="X" else z.imag)
        zero=round((1+mu)*r["shots"]/2)
        counts[r["key"]]={"0":zero,"1":r["shots"]-zero}
    return counts


class Controls(unittest.TestCase):
    def test_distinction(self):
        result=a.analyze(fake())
        for m in result["models"]:
            if m["edge"]=="L":
                self.assertEqual(m["classification"],"rotation supported")
                self.assertAlmostEqual(m["theta"],.16,delta=.005)
                self.assertTrue(m["echo_depths"])
            else:
                self.assertEqual(m["classification"],"attenuation compatible")
        self.assertAlmostEqual(result["measurements"][0]["X_offset"],.09,delta=.005)

    def test_guards(self):
        counts=fake()
        k=next(iter(counts))
        counts[k]={"0":384,"1":1}
        with self.assertRaises(ValueError):
            a.analyze(counts)
        del counts[k]
        with self.assertRaises(ValueError):
            a.analyze(counts)

    def test_quadrants(self):
        self.assertGreater(a.bounds(1j,1,.10)[0],0)
        self.assertLess(a.bounds(-1j,1,.10)[1],0)
        self.assertLess(a.bounds(-1,1,.10)[3],0)


if __name__=="__main__":
    unittest.main()
