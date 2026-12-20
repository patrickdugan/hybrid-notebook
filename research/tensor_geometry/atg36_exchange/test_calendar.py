import unittest
from fractions import Fraction as F
from calendar_cut import run, frontier, peak, brute, check
from channels import min_mean


class Tests(unittest.TestCase):
    def test_endpoint(self):
        for m in range(1,10):
            for j in range(10):
                self.assertEqual(peak(m,0,2*m,F(j,10)),min_mean(m,F(j,10)))
        self.assertIsNone(peak(2,1,1,F(1,2)))
        self.assertEqual(peak(2,1,1,F(3,4)),1)
        self.assertEqual(peak(2,4,0,0),0)

    def test_hull(self):
        for k in (0,1,2,4):
            for p in (F(0),F(1,2),F(1)):
                slots = ((p,2),(1-p,1),(p,0))
                self.assertEqual(check(k,slots),brute(k,slots)[0])

    def test_receipt(self):
        import json
        from pathlib import Path
        res = run()
        self.assertTrue(any(r['public']!=r['precommit'] for r in res['tiny']))
        self.assertEqual(json.loads(json.dumps(res,default=str)),
                         json.loads(Path(__file__).with_name('calendar.json').read_text()))
