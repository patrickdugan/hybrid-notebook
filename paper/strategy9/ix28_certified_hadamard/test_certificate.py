import cmath
from collections import Counter
from fractions import Fraction
import math
import random
import unittest

from certify import Weyl, interval_bounds
from kernels import dense_reference, shell, shell_coefficients, walsh_tail
from rounding import I, Z, fraction, root
from transfer import interleave, pair_cover


def middle(interval):
    return (float(interval.lo)+float(interval.hi))/2


def dense(C, terms):
    vec = [0j]*C.P[-1]
    for (l, a, b), coefficient in terms.items():
        amplitude = complex(middle(coefficient.re), middle(coefficient.im))
        length = C.P[C.n-l]
        for j in range(length):
            vec[a+j*C.P[l]] += amplitude*cmath.exp(2j*math.pi*b*j/length)/math.sqrt(length)
    return vec


def dft(vec, sign):
    N = len(vec)
    return [sum(x*cmath.exp(sign*2j*math.pi*k*j/N) for j, x in enumerate(vec))/math.sqrt(N)
            for k in range(N)]


def apply_dense(C, start, layer):
    def mask(v, h, a, angle):
        a = int(a)
        return [x*cmath.exp(1j*angle) if j % C.P[h] == a else x for j, x in enumerate(v)]

    state = [x*cmath.exp(-1j*layer["hop"]*(C.n-C.valuation(j))) for j, x in enumerate(start)]
    for values in layer["freq"]:
        state = mask(state, *values)
    for values in layer["pos"]:
        state = dft(mask(dft(state, -1), *values), 1)
    return state


class DirectedCertificate(unittest.TestCase):
    def contains(self, interval, exact):
        self.assertLessEqual(Fraction(interval.lo), exact)
        self.assertGreaterEqual(Fraction(interval.hi), exact)

    def test_outward_arithmetic_and_phase(self):
        values = [Fraction(1, 3), Fraction(-9, 13), Fraction(10**200+1, 3), Fraction(1, 2**511)]
        for a in values:
            A = fraction(a)
            self.contains(A, a)
            self.contains(A.square(), a*a)
            self.contains(A.abs().sqrt().square(), abs(a))
            for b in values:
                B = fraction(b)
                self.contains(A*B, a*b)
                self.contains(A/B, a/b)
                self.contains(A-B, a-b)
        for k in (1, 3, 5, 7, 8193, -4097):
            z = root(k, 8)
            self.contains(z.re.square(), Fraction(1, 2))
            self.contains(z.im.square(), Fraction(1, 2))
            self.assertAlmostEqual(middle(z.re), math.cos(math.pi*(k % 8)/4), places=13)
            self.assertAlmostEqual(middle(z.im), math.sin(math.pi*(k % 8)/4), places=13)

    def test_geometry_exact_rational_states(self):
        rng = random.Random(280803)
        for j in range(1024):
            t = Fraction(rng.randrange(1001), 1000)
            z = min(Fraction(1), max(Fraction(), t+Fraction(rng.randrange(-35, 36), 1000)))
            scale = Fraction(rng.randrange(30, 250), 125) if j % 7 == 0 else Fraction(1)
            x, y = (1-t*t)/(1+t*t), 2*t/(1+t*t)
            a, b = scale*(1-z*z)/(1+z*z), scale*2*z/(1+z*z)
            d = fraction((x-a)**2+(y-b)**2).sqrt().hi
            result = interval_bounds(fraction(a*a), fraction(b*b), fraction(scale), d)
            for box in result.values():
                self.contains(box, x*x)

    def test_gram_projection_and_fourier_against_dense(self):
        for p, n in ((2, 4), (3, 3)):
            C = Weyl(p, n)
            terms = {
                (0, 0, 5): Z(fraction("2/5"), fraction("3/7")),
                (1, 0, 1): Z(fraction("-3/17"), fraction("2/3")),
                (2, 1, 0): Z(fraction("1/9")),
                (n, 3, 0): Z(fraction("7/8")),
            }
            full = dense(C, terms)
            self.assertAlmostEqual(middle(C.gram(terms)), sum(abs(c)**2 for c in full), places=12)
            for sign in (-1, 1):
                a, b = dft(full, sign), dense(C, C.transform(terms, sign))
                self.assertLess(max(abs(x-y) for x, y in zip(a, b, strict=True)), 1e-12)
            event = [(1, 1), (2, 0), (3, p)]
            target = sum(abs(x)**2 for j, x in enumerate(full)
                         if any(j % C.P[h] == a for h, a in event))
            self.assertAlmostEqual(middle(C.event_square(terms, event)), target, places=12)
            layers = [{"hop": 0.48, "freq": [[2, "1", 0.1]], "pos": [[3, "2", -0.33]]},
                      {"hop": 0.07, "freq": [[3, "2", -0.27]], "pos": [[2, "0", 0.31]]}]
            for layer in layers:
                d = apply_dense(C, full, layer)
                for cutoff in (1, n):
                    approx, tail = C.step(terms, layer, cutoff)
                    error = math.sqrt(sum(abs(x-y)**2 for x, y in zip(d, dense(C, approx), strict=True)))
                    self.assertLessEqual(error, float(tail)+1e-12)
            split = [((n, j, 0), Z(I.point(x.real), I.point(x.imag))) for j, x in enumerate(full)]
            estimate, initial, ledger = C.candidate_replay(terms, layers, split)
            reference = apply_dense(C, apply_dense(C, full, layers[0]), layers[1])
            distance = math.sqrt(sum(abs(x-y)**2 for x, y in zip(reference, dense(C, estimate), strict=True)))
            self.assertLessEqual(distance, float(initial)+sum(float(r["mask_error"]) for r in ledger)+1e-12)

    def test_structured_suffix_and_cover(self):
        v = [complex((i % 7)-3, (i % 5)-2) for i in range(32)]
        w = dense_reference(v, "walsh", 2)
        for keep in (0, 16, 24, 28, 30, 31):
            out = walsh_tail(v, keep, Counter())
            self.assertLess(max(abs(x-y) for x, y in zip(w[keep:], out, strict=True)), 1e-12)
        c = shell_coefficients(3, 31, Counter())
        s = dense_reference(v, "shell", 3)
        for keep in (0, 12, 24, 29, 31):
            out = shell(v, c, Counter(), keep)
            self.assertLess(max(abs(x-y) for x, y in zip(s[keep:], out, strict=True)), 1e-12)
        for packing in ("packed", "interleaved"):
            accepted = {i for i in range(64) if i % 8 == 2 or i % 16 == 15}
            result, _ = pair_cover(accepted, 3, packing)
            target = accepted if packing == "packed" else {interleave(i, 3) for i in accepted}
            self.assertEqual({i for h, a in result for i in range(a, 64, 1 << h)}, target)
            self.assertEqual(sum(64 >> h for h, _ in result), len(target))


if __name__ == "__main__":
    unittest.main()
