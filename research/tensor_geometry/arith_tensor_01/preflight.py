"""ARITH-TENSOR-01: deterministic, standard-library preflight; no device jobs."""
import argparse
import json
import math
import unittest
from fractions import Fraction


def lcm_to(b):
    return math.lcm(*range(1, b + 1))


def rank_number_cut(b, m, modes=1):
    """Total occupation <= m, divisible by lcm(1..b), in finite modes."""
    d = lcm_to(b)
    return sum(math.comb(n + modes - 1, modes - 1) for n in range(0, m + 1, d))


def hilbert(n):
    return sum(1 for shift in (0, 30) for a in range(max(0, (n-shift)//12+1))
               if (n-shift-12*a) % 20 == 0)


def mul_phi(a, b):
    # (u+v*phi)(x+y*phi), phi^2=phi+1.
    u, v = a
    x, y = b
    return u*x+v*y, u*y+v*x+v*y


def char_dims(limit):
    # 2*Re(q) distribution of the 120 vertices of the 600-cell.
    classes = [(1, (2, 0)), (1, (-2, 0)), (30, (0, 0)),
               (20, (1, 0)), (20, (-1, 0)), (12, (0, 1)),
               (12, (0, -1)), (12, (-1, 1)), (12, (1, -1))]
    sums = [[0, 0] for _ in range(limit+1)]
    for mult, x in classes:
        prev, cur = (0, 0), (1, 0)
        for n in range(limit+1):
            sums[n][0] += mult*cur[0]
            sums[n][1] += mult*cur[1]
            a, b = mul_phi(x, cur)
            prev, cur = cur, (a-prev[0], b-prev[1])
    assert all(v == 0 and u % 120 == 0 and u >= 0 for u, v in sums)
    return [u//120 for u, _ in sums]


def energy(n, primes=(2, 3, 5, 7, 11, 13, 17, 19)):
    """Exact first-J prime contributions for weights 2^(-j-k), j,k>=1.

    For n>0 the omitted tail is in [0, 2^-J]; E(0)=0 exactly.
    """
    if n == 0:
        return Fraction(0), Fraction(0)
    total = Fraction(0)
    for j, p in enumerate(primes, 1):
        v, x = 0, n
        while x % p == 0:
            v += 1
            x //= p
        total += Fraction(1, 2**(j+v))
    return total, total + Fraction(1, 2**len(primes))


def mode_counts(b):
    """Toy null-cone cost ceil(k+j(j+1)/k); j>=0,k>=1, 2j+1 modes.

    Positive integer radial index only; one polarization. Not a paper replica.
    """
    g = [0]*(b+1)
    for k in range(1, b+1):
        for j in range(math.isqrt(k*(b-k))+1):
            cost = k + (j*(j+1)+k-1)//k
            if cost <= b:
                g[cost] += 2*j+1
    return g


def boson_counts(g):
    """Coefficients of product_c (1-x^c)^(-g[c]) via log derivative."""
    b = len(g)-1
    f = [0]*(b+1)
    for c in range(1, b+1):
        for m in range(c, b+1, c):
            f[m] += c*g[c]
    a = [1]
    for n in range(1, b+1):
        q, r = divmod(sum(f[k]*a[n-k] for k in range(1, n+1)), n)
        assert r == 0
        a.append(q)
    return a


class Tests(unittest.TestCase):
    def test_paper_survivors(self):
        self.assertEqual([rank_number_cut(b, 10**6) for b in (2,5,9,13,16,17)],
                         [500001,16667,397,3,2,1])

    def test_lcm_direct(self):
        for b in range(1, 12):
            self.assertEqual(rank_number_cut(b, 100),
                             sum(all(n % k == 0 for k in range(1,b+1)) for n in range(101)))

    def test_multimode(self):
        for b in (2,3,5):
            brute = sum((x+y+z) % lcm_to(b) == 0 for x in range(11)
                        for y in range(11-x) for z in range(11-x-y))
            self.assertEqual(rank_number_cut(b, 10, 3), brute)

    def test_hilbert(self):
        self.assertEqual(char_dims(512), [hilbert(n) for n in range(513)])

    def test_energy_collision(self):
        self.assertEqual(energy(4), energy(6))
        self.assertEqual(energy(4)[1], Fraction(5,8))
        self.assertEqual(energy(0), (0,0))

    def test_energy_witness(self):
        d = math.prod(p**4 for p in (2,3,5,7,11,13,17,19))
        self.assertTrue(all(energy(k*d)[1] < Fraction(1,10) for k in range(1,21)))

    def test_costs(self):
        b = 30
        direct = [0]*(b+1)
        for k in range(1,b+1):
            for j in range(b+1):
                cost = math.ceil(Fraction(k*k+j*(j+1), k))
                if cost <= b:
                    direct[cost] += 2*j+1
        self.assertEqual(mode_counts(b), direct)

    def test_bosons(self):
        g = [0,2,1,0,1,0,0,0,0]
        brute = [0]*len(g)
        for x in range(9):
            for y in range(9):
                for z in range(5):
                    for w in range(3):
                        n = x+y+2*z+4*w
                        if n < len(g):
                            brute[n] += 1
        self.assertEqual(boson_counts(g), brute)


def report():
    dims = char_dims(512)
    rows = []
    for b in (16,32,64,128,256,512):
        g = mode_counts(b)
        d = sum(boson_counts(g))
        rows.append(dict(budget=b, modes=sum(g), states=str(d), log2_states=round(math.log2(d),9)))
    return dict(study="ARITH-TENSOR-01", arithmetic_cut=[dict(b=b,lcm=lcm_to(b),
                rank=rank_number_cut(b,10**6)) for b in (2,5,9,13,16,17)],
                invariant_checks=513, invariant_examples={str(n):dims[n] for n in (0,12,20,24,30,60,120,512)},
                toy_costs=rows, qpu_seconds=0, external_dependencies=[])


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--test", action="store_true")
    args = parser.parse_args()
    if args.test:
        unittest.main(argv=["preflight.py"])
    else:
        print(json.dumps(report(), indent=2, sort_keys=True))
