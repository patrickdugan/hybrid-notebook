"""Independent checks for the campaign. Run together with preflight.Tests."""
import cmath
import math
import unittest
from fractions import Fraction as F
from itertools import product

import controls
import filters
import preflight
import quotient
import spectrum
import terminal


class Filters(unittest.TestCase):
    def test_character_projectors(self):
        for n in range(90):
            for m in range(1, 15):
                z = sum(cmath.exp(2j*math.pi*n*k/m) for k in range(m))/m
                self.assertAlmostEqual(z, int(n % m == 0), places=11)
                for d in range(1, 9):
                    self.assertAlmostEqual(z*(n % d == 0), n % math.lcm(m, d) == 0)

    def test_star_bars(self):
        for s, M, b in product(range(1, 5), (0, 1, 6, 9), range(1, 6)):
            brute = sum(sum(v) <= M and all(sum(v) % i == 0 for i in range(1, b+1))
                        for v in product(range(M+1), repeat=s))
            self.assertEqual(brute, preflight.rank_number_cut(b, M, s))

    def test_all_residues(self):
        for m, phase, n in product((2, 3, 4, 5, 6, 12), (False, True), range(32)):
            a = filters.counter(n, 5, m, phase)
            for r, x in enumerate(a):
                self.assertAlmostEqual(x, int(n % m == r), places=12)

    def test_coherent_success(self):
        # Every matrix entry, including cross terms on a complex superposition.
        v = [(1j**i)*(i+1) for i in range(32)]
        v = [x / math.sqrt(sum(abs(z)**2 for z in v)) for x in v]
        for stages, phase in [([12], False), ([12], True), ([4, 3], False)]:
            a = filters.accepted_density(v, stages, phase)
            for i, j in product(range(32), repeat=2):
                z = v[i]*v[j].conjugate() if i % 12 == j % 12 == 0 else 0
                self.assertAlmostEqual(a[i][j], z, places=12)

    def test_detect_which_word(self):
        v = [0]*32
        v[0], v[12] = 2**-0.5, 1j*2**-0.5
        good = filters.accepted_density(v, [4, 3])
        bad = filters.accepted_density(v, [4, 3], leak=True)
        self.assertEqual([r[i] for i, r in enumerate(good)], [r[i] for i, r in enumerate(bad)])
        self.assertAlmostEqual(good[0][12], -0.5j)
        self.assertEqual(bad[0][12], 0)

    def test_paths(self):
        r = filters.cost(5, [4, 3], False, 2)
        self.assertEqual(r["survivors"], [0, 12, 24])
        self.assertEqual(r["mean"]["quantum_sent"], "1")
        self.assertEqual(r["worst"]["quantum_sent"], 4)
        self.assertEqual(r["mean"]["depth"], "25/4")
        self.assertEqual([p["abort"] for p in r["paths"]], [24, 5])
        self.assertEqual(filters.cost(5, [12], True, 2)["worst"]["depth"], 11)

    def test_records(self):
        r = filters.record_minima(10**6)
        self.assertEqual((len(r), r[-1]), (25, [907200, "19/128"]))
        primes = [p for p in range(2, 101) if all(p % i for i in range(2, p))]
        best, rows = F(2), []
        for n in range(1, 101):
            e = preflight.energy(n, primes)[1]
            if e < best:
                rows.append([n, str(e)])
                best = e
        self.assertEqual(filters.record_minima(100), rows)

    def test_coercivity(self):
        for c in (F(1, 3), F(2)):
            for E in range(6):
                valid = [n for n in range(50) if preflight.energy(n)[0]+c*n <= E]
                self.assertLessEqual(max(valid), E//c)
        for modes in (2, 10, 100):
            self.assertEqual(preflight.rank_number_cut(1, 1, modes), modes+1)

    def test_conditioned(self):
        with self.assertRaises(ValueError):
            filters.tail_law({1: 1}, 2, 1)
        for a, b in product(range(5), repeat=2):
            x = filters.tail_law({0: F(9-a-b, 9), 1: F(a, 9), 12: F(b, 9)}, 6, 6)
            self.assertLessEqual(F(x["tail"]), F(x["arithmetic"]))
            self.assertLessEqual(F(x["arithmetic"]), F(x["markov"]))
        self.assertFalse(filters.tail_law({1: F(99, 100), 60: F(1, 100)}, 6, 6)["normalizable"])


class Spectrum(unittest.TestCase):
    def test_independent_shells(self):
        g = spectrum.histogram(128)
        self.assertEqual(g, preflight.mode_counts(128))
        for n in range(129):
            self.assertEqual(sum(g[:n+1]), spectrum.cumulative_modes(n))
        self.assertEqual(spectrum.polynomial_dp(g), preflight.boson_counts(g))

    def test_rounding_strip(self):
        a = spectrum.rational_dp(14)
        down, up = [preflight.boson_counts(spectrum.histogram(14, r))
                    for r in (math.floor, math.ceil)]
        for n, x in enumerate(a):
            self.assertLessEqual(sum(up[:n+1]), x)
            self.assertLessEqual(x, sum(down[:n+1]))
        self.assertGreater(sum(down), a[-1])
        self.assertLess(sum(up), a[-1])
        self.assertEqual(spectrum.histogram(8, math.floor), spectrum.histogram(9, math.floor)[:9])

    def test_boundaries(self):
        self.assertEqual(spectrum.histogram(20, polarizations=2),
                         [2*x for x in preflight.mode_counts(20)])
        with self.assertRaises(ValueError):
            spectrum.rational_modes(3, kmin=0)
        with self.assertRaises(ValueError):
            spectrum.polynomial_dp([1, 1])
        self.assertEqual(spectrum.divergent_control(1000)["unit_cost_modes_E1"], 1001)
        for n in (16, 32, 63, 128, 511):
            self.assertLessEqual(abs(spectrum.cumulative_modes(n)-F(n**3-n, 6)), n*(n+1))


class Quotients(unittest.TestCase):
    def test_group_and_dots(self):
        for name, n in zip(("1", "C4", "Q8", "2T", "2I"), (1, 4, 8, 24, 120)):
            table = quotient.table(name)
            self.assertEqual(len(table), n)
            for row in table:
                self.assertEqual(sorted(row), list(range(n)))
        self.assertEqual(quotient.icosahedron(), {(3, -1): 1, (-3, 1): 1, (-1, 1): 5, (1, -1): 5})

    def test_series(self):
        from collections import Counter
        for name, group in quotient.vertices().items():
            a = quotient.average(Counter(q[0] for q in group), 1024)
            if name == "2I":
                self.assertEqual(a, preflight.char_dims(1024))
                for n, x in enumerate(a):
                    at = lambda k: a[k] if k >= 0 else 0
                    self.assertEqual(x-at(n-12)-at(n-20)+at(n-32), int(n in (0, 30)))
            if name == "C4":
                for n, x in enumerate(a):
                    self.assertEqual(x, sum((n-2*k) % 4 == 0 for k in range(n+1)))
            if name == "1":
                self.assertEqual(a, list(range(1, 1026)))

    def test_contraction(self):
        self.assertEqual(quotient.contraction_check("2I")["reduced_products"], 14400)

    def test_maxwell_frame(self):
        for t, A in product((0, 0.3, 1.7, 3), (0, 1, 2.5)):
            x, y = A*math.cos(t), A*math.sin(t)
            E, cB = (x, y), (y, -x)
            self.assertAlmostEqual(sum(u*v for u, v in zip(E, cB)), 0)
            self.assertAlmostEqual(x*cB[1]-y*cB[0], -A*A)

    def test_off_axis(self):
        z = complex(math.acosh(2), math.pi)
        self.assertAlmostEqual(cmath.cosh(z)+2, 0)
        self.assertGreater(z.real, 1)
        w = 2*z/math.log(2)
        self.assertAlmostEqual(2**(w/2)+2**(-w/2)+4, 0)


class Terminal(unittest.TestCase):
    def test_full_verifier(self):
        for weights in ([F(1, 4)]*4, [F(1, 2), F(1, 4), F(1, 8), F(1, 8)]):
            # Orthogonal W rows in R x B. Verify W^2=W and ZW=Pi on all 16 words.
            v = [math.sqrt(x) for x in weights]
            H = [[(-1)**((i & j).bit_count())/2 for j in range(4)] for i in range(4)]
            rows = [[H[a][i]*2*H[a][j]*v[j] for i, j in product(range(4), repeat=2)]
                    for a in range(4)]
            W = [[sum(r[i]*r[j] for r in rows) for j in range(16)] for i in range(16)]
            psi = [v[i]*(i == j) for i, j in product(range(4), repeat=2)]
            for i, j in product(range(16), repeat=2):
                self.assertAlmostEqual(sum(W[i][k]*W[k][j] for k in range(16)), W[i][j])
                self.assertAlmostEqual((i % 5 == 0)*W[i][j], psi[i]*psi[j])
            for dephased in (False, True):
                prob = sum(psi[i]*W[i][j]*psi[j] for i, j in product((0, 5), repeat=2)
                           if i == j or not dephased)
                result = terminal.protocol(weights, dephased)
                self.assertAlmostEqual(prob, float(F(result["all_f"])))
                self.assertEqual(result["R_recombined"], list(map(str, weights)))
                self.assertLessEqual(F(result["all_f"]), F(result["valid_weighted_cap"]))

    def test_flags(self):
        r = terminal.receipt()
        self.assertEqual(r["skew"]["conditional_f"], "3/4")
        self.assertEqual(r["skew"]["all_reject_TV"], "11/32")
        self.assertEqual(r["flat"]["all_f"], "1/4")
        self.assertEqual(r["flat_classical"]["all_f"], "1/8")
        self.assertEqual(r["flat_classical"]["mean_qubits"], "0")
        self.assertEqual(r["flat"]["mean_qubits"], "1/2")

    def test_credits(self):
        self.assertEqual(terminal.rank_budget(3, [3, 3], [2]), (54, 7))
        with self.assertRaises(ValueError):
            terminal.tradeoff([(0, F(1, 2))], F(1))
        r = terminal.receipt()
        self.assertEqual(r["tgb15_order17"]["minimum_large_port_mass"], "81/625")
        ports = r["binary_pair_port"]["ports"]
        self.assertEqual(ports["3"]["mean"], "9/5")
        self.assertEqual(ports["4"]["mean"], "14/15")

    def test_angular(self):
        # Move from the first Schmidt axis toward the target, attaining the cap.
        for theta, u in product((0.1, 0.4, 1.0), (0, 0.1, 0.5, 1)):
            phi = theta*u
            p = 0.007
            L = math.cos(theta)**2
            cap = controls.angle_cap(L, p, p*math.sin(phi)**2)
            self.assertAlmostEqual(cap, math.cos(theta-phi)**2)
            self.assertLessEqual(cap, L+math.sin(phi)+1e-12)

    def test_adaptive_hybrid(self):
        h = controls.hybrid()
        p = sum(F(r["p"]) for r in h["branches"])
        self.assertEqual(p, 1)
        self.assertEqual(F(h["first_tail"]), F(25, 169))
        self.assertLess(F(h["comparison_error2"]), F(h["first_tail"])+F(h["second_tail"]))
        self.assertNotEqual(h["branches"][0]["comparison_mass"], h["branches"][0]["p"])

    def test_counterexamples(self):
        r = controls.receipt()
        self.assertEqual(r["histories"]["per_ket"], [1]*8)
        self.assertEqual(r["histories"]["classical_joint_rank"], 8)
        self.assertEqual(r["parity_accept_operator_schmidt"], 2)
        self.assertTrue(all(F(x["mean"]) < F(1, 100) for x in r["mean_control"]))
