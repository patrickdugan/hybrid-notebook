"""Fast independent controls and rejection tests, with no hardware access."""
import json
import unittest
from math import log, sqrt
import numpy as np
from qiskit.quantum_info import Statevector
from compression import round_state
from geometry import orders, predict_bag, scalar, line_cost
from models import Case, GRAPH, exact, normalized, aligned_error, norm2
from mps import UNIT, certify, distance_up, simulate, unpack
from pilot import CASES, ROOT, SHOTS, analyze, score
from spectra import SCALE, cut_rank, gram, propose, verify, scan, rank_bracket
from synthesis import prepare


class Controls(unittest.TestCase):
    def test_gate_oracle_and_routing(self):
        for c in [Case(k, 6) for k in GRAPH]+[Case(k, 6, 3) for k in ("weak", "strong")]:
            z = normalized(exact(c))
            for route in [True, False]:
                state = Statevector.from_instruction(c.circuit(route)).data
                self.assertLess(aligned_error(z, state), 1e-12)
            for order in orders(c):
                val, size = scalar(c, order)
                self.assertAlmostEqual(abs(val-z.sum()/8), 0)
                self.assertEqual(size, 1 << predict_bag(c, order))

    def test_synthesis(self):
        for family in ("path", "star", "clique"):
            for n in (4, 8, 10):
                c = Case(family, n)
                v = Statevector.from_instruction(prepare(c)).data
                self.assertLess(aligned_error(normalized(exact(c)), v), 1e-12)
                self.assertTrue(all(cut_rank(c, i) == 1 for i in range(1, n)))
        self.assertEqual(line_cost(Case("clique", 12))[0], 1386)
        self.assertEqual(line_cost(Case("crossed", 12))[0], 186)

    def test_graph_spectrum(self):
        for family in GRAPH:
            c = Case(family, 8)
            v = normalized(exact(c))
            for i in range(1, 8):
                p = np.linalg.svd(v.reshape(-1, 1 << i), compute_uv=False)**2
                r = 1 << cut_rank(c, i)
                np.testing.assert_allclose(p[:r], 1/r, atol=1e-12)
                self.assertLess(p[r:].sum(), 1e-12)
        self.assertEqual(cut_rank(Case("paired", 12), 6), 0)
        self.assertEqual(cut_rank(Case("crossed", 12), 6), 6)

    def test_integer_distances(self):
        z = np.zeros(2, dtype=object)
        a, b = np.array([1, 0], dtype=object), np.array([0, 1], dtype=object)
        self.assertEqual(distance_up((a, z), (z, 3*a)), 0)
        self.assertEqual(distance_up((a, z), (b, z)), UNIT)
        self.assertEqual(distance_up((a, z), (a+b, z)), 707106781187)
        with self.assertRaises(ValueError):
            distance_up((a, z), (z, z))

    def test_approximation(self):
        c = Case("weak", 6, 4)
        z = exact(c)
        cuts = scan(c, z, {})
        self.assertEqual(max(r["necessary"] for r in cuts), 3)
        self.assertEqual(max(r["tt_sufficient"] for r in cuts), 4)
        for cap in (1, 2, 4, 8):
            cores, peak, tail = simulate(c, cap)
            self.assertLessEqual(peak, cap)
            result = certify(c, z, cores, cap)
            self.assertLessEqual(result["D_up_1e12"]/UNIT, sum(tail)+1e-10)
            if cap == 8:
                self.assertLess(result["D_up_1e12"], 100)
        with self.assertRaises(ValueError):
            unpack(cores, 1)
        self.assertGreater(certify(c, z, round_state(c, z, 3), 3)["D_up_1e12"], UNIT//20)

    def test_witness_rejection(self):
        z = exact(Case("strong", 6, 2))
        g, norm = gram(z, 3), norm2(z)
        p, v = propose(g, norm)
        radius = verify(g, norm, p, v)
        self.assertLess(radius, 100)
        self.assertEqual(rank_bracket(p, radius, 400), (4, 4))
        v[:, :, 0] = 0
        with self.assertRaises(ValueError):
            verify(g, norm, p, v)
        self.assertEqual(rank_bracket([SCALE//2]*2, 0, 2), (1, 1))

    def test_counts(self):
        c = CASES[0]
        self.assertEqual(score(c, {"1010": SHOTS}, "Z"), {"Z": 0, "ZZ": -1})
        self.assertEqual(score(c, {"1111": SHOTS}, "X"), {"X": -1})
        for bad in ({"0": SHOTS}, {"1101": SHOTS-1}, {"x011": SHOTS},
                    {"0010": -1, "1011": SHOTS+1}, {"1000": float(SHOTS)}):
            with self.assertRaises(ValueError):
                score(c, bad, "Z")
        plan = json.loads((ROOT/"plan.json").read_text())
        self.assertEqual(plan["hardware_jobs"], 0)
        self.assertEqual(plan["shots"], 8*SHOTS)
        self.assertAlmostEqual(plan["sampling_radius"], sqrt(2*log(480)/SHOTS))
        self.assertEqual(len(plan["pubs"]), 8)
        data = json.loads((ROOT/"ideal_counts.json").read_text())
        data["strong-4-1-Z"] = {"0000": SHOTS}
        self.assertEqual(analyze(data)[0]["status"], "outside")
        del data["strong-4-1-Z"]
        with self.assertRaises(ValueError):
            analyze(data)


if __name__ == "__main__":
    unittest.main()
