import json
import math
import unittest
from fractions import Fraction as F
from itertools import product
import exchange as ex
import replay


class TestExchange(unittest.TestCase):
    def test_outward(self):
        for i,j in product(range(21),range(1,16)):
            x = F(i,j)
            l,u = ex.root(x)
            self.assertTrue(l*l<=x<=u*u)
        for k in (0,1,9,255,256,257,1500,6144,7261):
            h = ex.exp_neg_floor(k)
            self.assertGreaterEqual(h**256,F(1,1<<k))
            self.assertLess((h-F(1,1<<24))**256,F(1,1<<k))

    def test_screen(self):
        self.assertTrue(ex.uniform(64,2,1,6)['excluded'])
        self.assertFalse(ex.uniform(64,2,1,0)['excluded'])
        self.assertFalse(ex.uniform(64,2,64,6)['excluded'])
        self.assertTrue(ex.uniform(64,2,1,None)['excluded'])
        self.assertTrue(ex.price(64,70,85,[(1,1,0)],10,F(1,64))['excluded'])

    def test_bad_contracts(self):
        for args in ((4,4,4,[(1,1,0)],9,1),(4,4,3,[(1,1,0)],2,1),
                     (4,4,4,[(F(1,2),1,0)],2,1),(4,4,4,[(1,6,0)],1,1),
                     (4,4,4,[(1,1,-1)],2,1),(4,4,4,[(1,1,0)],1,0.3)):
            with self.assertRaises(ValueError):
                ex.price(*args)

    def test_exact_reference(self):
        # A second computation uses the actual log-sum relation, no rounding grid.
        equal = 0
        stronger = 0
        rows = ex.finite_sweep()
        for first,second in zip(rows[::2],rows[1::2]):
            a,b = first['witness'],second['witness']
            self.assertFalse(b and not a)
            if b:
                self.assertLessEqual(a['loss'],b['loss'])
                stronger += a['loss']<b['loss']
                equal += a['loss']==b['loss']
        self.assertGreater(stronger,0)
        for r in rows:
            if not r['witness']:
                continue
            m,L,w = r['m'],r['layers'],r['witness']
            h2,q = float(F(w['x'])/m),float(F(w['q']))
            G = 2*m*(math.sqrt(1+h2)-1)
            P = math.sqrt(1+4*L*L*h2)-1
            E = 2*m*(math.sqrt((1-q)**2+h2)-(1-q))-q*w['loss']
            D = 1+r['tree']+math.sqrt(h2)
            mass = 2**((P-G)/D)+2**((E-G)/D)
            self.assertLessEqual(mass,float(F(w['mass_hi']))+1e-10)
            self.assertLess(mass,1)

    def test_rectangles(self):
        for n in range(1,24):
            for r in range(n*n+1):
                self.assertEqual(ex.strip(n,r),max(k*(n-r*k) for k in range(n+1)))
                b = ex.contract(n,r)
                self.assertGreater((n*n-2*(b-1))**2,n*n*r)
                self.assertLessEqual(max(0,n*n-2*b)**2,n*n*r)

    def test_permutation(self):
        for d,t in product(range(1,7),repeat=2):
            self.assertEqual(replay.partial_swap(d,t)['error'],d*d*t*(t-1)//2)
        for j in range(16):
            a,b,c,d = [(j>>i)&1 for i in (3,2,1,0)]
            self.assertEqual(replay.osr_bits(1<<j),1<<(8*a+4*c+2*b+d))

    def test_all_binary(self):
        a = replay.exhaustive()
        self.assertEqual(sum(map(sum,a.values())),65536)
        self.assertEqual([sum(r) for r in a.values()],[1,225,7350,37800,20160])
        self.assertEqual(a['4'][0],1)

    def test_bundle(self):
        self.assertEqual(replay.run(),json.loads((replay.ROOT/'receipt.json').read_text()))


if __name__=='__main__':
    unittest.main()
