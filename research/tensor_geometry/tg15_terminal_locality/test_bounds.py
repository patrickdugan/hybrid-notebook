"""Adversarial controls, rational duals, network routings and time accounting."""
from fractions import Fraction as F
from itertools import combinations, product
import json
from pathlib import Path
import unittest

import numpy as np

from bounds import TV, gap_bracket, polynomial, price, risk_certificate, special17, spectrum
from networks import GRAPHS, endpoint, finite_schedule, fluid, graph_certificate, trace

RECORD = json.loads(Path(__file__).with_name("receipt.json").read_bytes())


class WitnessTests(unittest.TestCase):
    def test_root_certificates(self):
        for case in RECORD["toys"]:
            q, g = case["q"], case["signs"]
            h = q//2
            roots = case["spectrum"]["roots"]
            self.assertEqual(len(roots), h)
            prev = -2
            for row in roots:
                x, y = map(F, row["x"])
                self.assertTrue(prev <= x < y <= 2)
                prev = y
                self.assertLess(polynomial(x, h, [1]*(h+1))*polynomial(y, h, [1]*(h+1)), 0)
            self.assertEqual(spectrum(g)["top"][-2], 1-F(1, q*q))
            with self.assertRaises(ValueError):
                spectrum(g[:-1]+[g[1]])
        lo, hi = gap_bracket()
        self.assertTrue(2*(1-hi)**2 < 1 < 2*(1-lo)**2)

    def test_all_duals_against_all_secants(self):
        for case in RECORD["toys"]:
            for spec in case["witnesses"]["settings"].values():
                for row in [spec, spec.get("calibrated_price", spec)]:
                    target = F(row["fidelity"])
                    c, slope = map(F, row["dual"])
                    levels = list(map(F, row["levels"]))
                    self.assertGreaterEqual(slope, 0)
                    self.assertTrue(all(c+slope*m <= k for k, m in enumerate(levels)))
                    best = min(i+(j-i)*(target-levels[i])/(levels[j]-levels[i])
                               for i, j in combinations(range(len(levels)), 2)
                               if levels[i] <= target <= levels[j] and levels[i] < levels[j])
                    self.assertEqual(best, F(row["mean"]))
                    self.assertEqual(best, c+slope*target)
        self.assertEqual(price([F(1)], 0)["mean"], 0)
        self.assertEqual(price([F(1, 2), F(1)], 1)["hard_bits"], 1)
        self.assertEqual(price([F(1, 2), F(1)], F(1, 2))["mean"], 0)
        with self.assertRaises(ValueError):
            price([F(1)], F(2))

    def test_order17_and_calibration_margin(self):
        w = RECORD["toys"][2]["witnesses"]
        self.assertEqual(F(w["dephased_mirror_failure"]), F(2240, 4913))
        cases = w["settings"]
        self.assertEqual(cases["mirror_finite"]["hard_bits"], 4)
        self.assertEqual(cases["row_finite"]["dimension"], 17)
        self.assertEqual(F(cases["row_finite"]["mean"]), F(2581, 625))
        self.assertEqual(F(cases["row_finite"]["excluded_width_reject"]), F(5, 4352))
        self.assertGreater(F(cases["row_finite"]["tv_budget_vs_compiled_target_strict"]), TV)
        self.assertGreater(F(cases["row_finite"]["calibrated_price"]["mean"]), 4)
        self.assertEqual(F(RECORD["projector_control17"]["mean"]), F(4711, 1000))

    def test_all_pass_statistic(self):
        for trial in RECORD["toys"]:
            for row in trial["witnesses"]["settings"].values():
                p = F(row["excluded_width_reject"])
                n = row["all_pass_trials_95"]
                self.assertTrue(0 < TV < p < 1)
                risk_certificate(p, n)
                with self.assertRaises(ValueError):
                    risk_certificate(p, n-1)
                self.assertLess((1-float(p))**n, 0.05)

    def test_tight_binary_witness(self):
        case = RECORD["toys"][2]
        g = np.array(case["signs"])
        x = (np.arange(17)[:, None]+3*np.arange(17)) % 17
        state = g[x]/17
        truncated = state-1/289
        truncated /= np.linalg.norm(truncated)
        self.assertEqual(np.linalg.matrix_rank(truncated, tol=1e-12), 16)
        self.assertAlmostEqual(np.vdot(state, truncated)**2, 288/289)
        p = special17()["rank16"]
        f = np.fft.fft2(truncated)/17
        self.assertAlmostEqual(sum(abs(f[i, i*3 % 17])**2 for i in range(17)), 1)
        row_pass = sum((g[x[i]] @ truncated[i])**2/17 for i in range(17))
        self.assertAlmostEqual((1-row_pass)*float(p)/2, float(TV))
        self.assertEqual(5-p, F(2211, 500))

    def test_reference_and_free_resource_controls(self):
        bell = np.array([1, 0, 0, 1])/np.sqrt(2)
        good = np.outer(bell, bell)
        incoherent = np.diag([0.5, 0, 0, 0.5])
        X = np.array([[0, 1], [1, 0]])
        Z = np.diag([1, -1])
        for state in [good, incoherent]:
            R = np.trace(state.reshape(2, 2, 2, 2), axis1=1, axis2=3)
            np.testing.assert_allclose(R, np.eye(2)/2, atol=1e-13)
        h = F(RECORD["bell_reference"]["quantum_mean"])
        self.assertEqual(h, 1-4*TV)
        mixed = float(h)*good + float(1-h)*incoherent
        self.assertAlmostEqual(sum(np.trace((np.eye(4)-np.kron(a, a)) @ mixed)/4
                                   for a in [Z, X]), float(TV))
        # Product |+0> needs no input credit, a preshared Bell pair does.
        ket = np.array([1, 0, 1, 0])/np.sqrt(2)
        cx = np.eye(4)[[0, 1, 3, 2]]
        np.testing.assert_allclose(cx @ ket, bell)
        self.assertEqual(np.linalg.matrix_rank(ket.reshape(2, 2)), 1)
        self.assertEqual(np.linalg.matrix_rank(bell.reshape(2, 2)), 2)
        rearranged = cx.reshape(2, 2, 2, 2).transpose(0, 2, 1, 3).reshape(4, 4)
        self.assertEqual(np.linalg.matrix_rank(rearranged), 2)
        gate = trace(12, 3, [], [10])
        self.assertEqual((gate["flight"], gate["total"], gate["rank_bits"]), (0, 4, 1))


class GeometryTests(unittest.TestCase):
    def test_cut_optima(self):
        for name, lp, integer in [("line", 9, 9), ("triangle", F(3, 2), 2),
                                  ("square", 2, 3), ("star", 4, 4)]:
            for e in [F(0), TV]:
                c = graph_certificate(name, e)
                self.assertEqual(c["relaxation"], lp*(1-4*e))
                self.assertEqual(c["integer"], integer)
                self.assertEqual(c["expected_optimum"], integer*(1-4*e))
                self.assertEqual(len(c["cuts"]), 14 if name == "star" else 2**(GRAPHS[name][0]-1)-1)
                if name != "star":
                    self.assertEqual(c["hyperplane_bound_squared"], c["relaxation"]**2)
                else:
                    self.assertLess(c["hyperplane_bound_squared"], c["relaxation"]**2)

    def test_physical_routes(self):
        for name in GRAPHS:
            c = graph_certificate(name, 0)
            active = {0}
            cost = 0
            for a, b in c["route"]:
                self.assertIn(a, active)
                self.assertNotIn(b, active)
                cost += next(w for u, v, w in c["edges"] if {u, v} == {a, b})
                active.add(b)
            self.assertEqual(c["integer"], cost)
            self.assertTrue(active.issuperset(c["terminals"]))
            # X-measure relay and correct the terminal phase on outcome 1.
            k = len(c["terminals"])
            goal = np.zeros(2**k)
            goal[0] = goal[-1] = 2**-0.5
            for bit in range(2 if name == "star" else 1):
                projected = goal.copy()
                projected[-1] *= (-1)**bit
                Z = np.diag([1, (-1)**bit])
                np.testing.assert_allclose(np.kron(Z, np.eye(2**(k-1))) @ projected, goal)

    def test_ghz_and_disconnected_cut(self):
        for n in [3, 4]:
            z = np.zeros(1 << n)
            z[0] = z[-1] = 1
            psi = z/np.sqrt(2)
            P = np.diag(z)
            Q = (np.eye(1 << n)+np.eye(1 << n)[::-1])/2
            np.testing.assert_allclose(P @ Q, np.outer(psi, psi), atol=1e-14)
            self.assertAlmostEqual(np.trace(P/2 @ Q), 0.5)
            for k in range(1, n):
                s = np.linalg.svd(psi.reshape(1 << k, -1), compute_uv=False)
                self.assertAlmostEqual(s[0]**2, 0.5)

    def test_calendar_by_unit_ticks(self):
        c = finite_schedule()
        for mask in product((0, 1), repeat=5):
            sends = [t for t, take in zip(c["slots"], mask) if take]
            tr = trace(12, 3, sends)
            self.assertEqual(tr["total"], 2*sum(12-t for t in sends))
            self.assertEqual(tr["flight"], 3*sum(mask))
        h = F(2211, 500)
        for key, times in [("A", c["slots"]), ("B", c["full"]["arrivals"])]:
            area = sum(max(0, h-sum(t > u for t in times)) for u in range(12))
            self.assertEqual(area, c["expected"][key])
        self.assertEqual(c["expected"]["total"], F(14321, 250))
        self.assertEqual(F(RECORD["calendar_bounds17"]["row_finite"]["total"]), F(31782, 625))
        with self.assertRaises(ValueError):
            trace(12, 3, [10])
        with self.assertRaises(ValueError):
            endpoint(12, 6, c["slots"])

    def test_mesh_and_time_compression(self):
        h = F(2211, 500)
        for n in [500, 1000, 10000]:
            row = fluid(h, n, 2, 3)
            self.assertEqual(row["per_copy"], 2*sum(3+F(i, 2*n) for i in range(row["k"]))/n)
        # Free latency and an instantaneous burst erase the volume bound.
        self.assertEqual(trace(2, 0, [2]*5)["total"], 0)


if __name__ == "__main__":
    unittest.main()
