"""Independent small checks, including numerical checks outside the rational verifier."""
from fractions import Fraction as F
from itertools import product
import json
import unittest

import numpy as np

import geometry as g
import frontier as f


def vector_grid(item):
    k, ids, amps = item[:3]
    x = np.zeros((17, 17))
    for i, (s, a) in enumerate(zip(ids, amps, strict=True)):
        for b in range((k % 17 or 17) if i == 0 else 17):
            x[(s - 3 * b) % 17, b] = a
    if np.count_nonzero(x) != k:
        raise ValueError("wrong support")
    return x / np.linalg.norm(x)


def law(v):
    return abs(np.fft.fft2(v, norm="ortho"))**2


class GeometryTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.certs = json.loads((g.HERE / "certificates.json").read_text(encoding="utf-8"))
        a, b = np.indices((17, 17))
        cls.goal = law(np.array(g.PHASE)[(a + 3*b) % 17] / 17)

    def test_terminal_distribution(self):
        i = np.arange(17)
        graph = self.goal[i, (3*i) % 17]
        self.assertAlmostEqual(sum(graph), 1)
        self.assertAlmostEqual(graph[0], 1/289)
        self.assertAlmostEqual(min(graph), 1/289)
        self.assertEqual(np.linalg.matrix_rank(self.goal), 17)
        self.assertTrue(np.allclose(np.fft.fft(graph), list(map(float, g.TARGET))))

    def test_all_integer_atoms_against_two_dimensional_fft(self):
        for c in [*self.certs["thresholds"].values(), self.certs["mean_exact"],
                  self.certs["mean_0.001"]]:
            rows = []
            for item in c["atoms"]:
                grid = vector_grid(item)
                diag = law(grid)[np.arange(17), 3*np.arange(17) % 17]
                row = g.atom(*item[:3])
                np.testing.assert_allclose(np.fft.fft(diag), list(map(float, row)), atol=1e-13)
                rows.append(row)
            if "envelope" in c:
                weights = np.array([a[3] for a in c["atoms"]], dtype=float)
                weights /= sum(weights)
                max_tv = c["envelope"][0] / self.certs["scale"]
            else:
                weights = list(map(float, g.exact_weights(rows)))
                max_tv = 0
            actual = sum(w*law(vector_grid(a)) for w, a in zip(weights, c["atoms"], strict=True))
            self.assertLessEqual(abs(actual - self.goal).sum()/2, max_tv + 1e-13)

    def test_translated_kraus_completeness(self):
        v = vector_grid(self.certs["mean_0.001"]["atoms"][0])
        total_effect = np.zeros_like(v)
        output = np.zeros_like(v)
        for a, b in product(range(17), repeat=2):
            d = np.roll(v, (a, b), axis=(0, 1))
            total_effect += abs(d)**2
            output += law(d/17)
        np.testing.assert_allclose(total_effect, 1, atol=1e-13)
        np.testing.assert_allclose(output, law(v), atol=1e-13)

    def test_small_extremes_against_all_occupancies(self):
        q = 4
        # An arbitrary positive circulant, independent of the target.
        m = np.array([[1, .2, .3, .2], [.2, 1, .2, .3],
                      [.3, .2, 1, .2], [.2, .3, .2, 1]])
        all_max = np.zeros(q*q + 1)
        extreme = np.zeros_like(all_max)
        for n in product(range(q+1), repeat=q):
            val = np.linalg.eigvalsh(m*np.sqrt(np.outer(n, n))/q)[-1]
            all_max[sum(n)] = max(all_max[sum(n)], val)
            if sum(0 < a < q for a in n) <= 1:
                extreme[sum(n)] = max(extreme[sum(n)], val)
        np.testing.assert_allclose(all_max, extreme, atol=1e-13)

    def test_corrupt_witness_rejected(self):
        cert = self.certs["thresholds"]["64"]
        with self.assertRaises(ValueError):
            g.sparse_bound(g.reflect(cert["score"]), 0, 64)
        with self.assertRaises(ValueError):
            g.primal(dict(cert, envelope=[0]*9), self.certs["scale"], exact=False)
        with self.assertRaises(ValueError):
            g.atom(32, [0, 0], [1, 2])
        with self.assertRaises(ValueError):
            g.positive([[1, 2], [2, 1]])

    def test_zero_cost_obstructions(self):
        # Dephase in the final measurement basis. Every branch can be prepared
        # at delivery from its classical label if basis preservation is dropped.
        p = self.goal
        flat = np.ones((17, 17)) / 289
        self.assertAlmostEqual(abs(flat - p).sum()/2, 16/17)
        i = np.arange(17)
        fourier = np.exp(2j*np.pi*np.outer(i, i)/17)/np.sqrt(17)
        mixture = sum(p[j, 3*j % 17]*law(np.outer(fourier[:, j], fourier[:, 3*j % 17]))
                      for j in i)
        np.testing.assert_allclose(mixture, p, atol=1e-13)
        # A dephasing channel has realigned Choi rank d but only rank-one Kraus maps.
        terms = [np.outer(x, x) for x in np.eye(8)]
        self.assertTrue(all(np.linalg.matrix_rank(x) == 1 for x in terms))
        realigned = sum(np.outer(x.ravel(), x.ravel()) for x in terms)
        self.assertEqual(np.linalg.matrix_rank(realigned), 8)

    def test_all_intervals(self):
        result, exact, near = g.certify()
        self.assertTrue(F("6.30909") < exact < F("6.30910"))
        self.assertTrue(F("6.20672") < near < F("6.20673"))
        self.assertEqual(result["min_fixed_qubits_at_0.001"], 7)
        self.assertGreater(F(result["min_tv_by_dimension"]["64"][0]), F("0.01143"))
        self.assertGreater(F(result["min_tv_by_dimension"]["67"][0]), F("0.00256"))

    def test_rounding(self):
        self.assertEqual(g.directed(F(1, 3)), "0.333333333")
        self.assertEqual(g.directed(F(1, 3), True), "0.333333334")

    def test_private_audit(self):
        # A flagged mixture of diagonal and off-diagonal Kraus operators.
        # The third map is rank one and sends a dense state, so diagonal
        # truncation alone would incorrectly treat every label as live.
        d = F(1, 10**9)
        rng = np.random.default_rng(17)
        u = np.ones(g.N) / np.sqrt(g.N)
        v = rng.standard_normal(g.N) + 1j*rng.standard_normal(g.N)
        v /= np.linalg.norm(v)
        # With probability d measure the uniform projector and replace a hit by v.
        ops = [float(1-d)**.5*np.eye(g.N), float(d)**.5*(np.eye(g.N)-np.outer(u,u)),
               float(d)**.5*np.outer(v,u)]
        zs = [op @ u for op in ops]
        delta = sum(np.linalg.norm(op - np.diag(op.diagonal()))**2 for op in ops)/g.N
        p = [np.linalg.norm(z)**2 for z in zs]
        q = [np.linalg.norm(op)**2/g.N for op in ops]
        self.assertLessEqual(sum(abs(x-y) for x,y in zip(p,q))/2,
                             np.sqrt((g.N-1)*delta)+delta/2)
        tail = np.delete(zs[2], np.argmax(abs(v)))
        self.assertLessEqual(np.linalg.norm(tail), (1+np.sqrt(g.N-1))*np.sqrt(delta))
        a, b, _ = g.mean_dual(self.certs["mean_0.001"], self.certs["scale"], False)
        audit = g.audit_rate(a, b)
        self.assertLess(F(audit["effective_tv_upper"]), g.EPS)
        self.assertGreater(F(audit["mean_qubits_lower"]), F("6.213"))


class FrontierTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.prepared, cls.saved = f.fixture()
        cls.local = f.profile(cls.prepared)
        cls.edges = f.graph(cls.local)
        cls.receipt = json.loads((g.HERE / "receipt.json").read_text(encoding="utf-8"))

    def test_native_sources(self):
        new = f.pipeline.compile_choices(self.prepared, f.KIND)["frontier"]
        self.assertEqual(new, self.saved["frontier"])
        for j in range(1, 11):
            self.assertEqual(self.local[j], self.local[-j])

    def test_one_tick_and_held_scratch(self):
        c = f.Ledger()
        a = c.allocate(1, "control")
        c.native((), a[0])
        b = c.allocate(6, "idle")
        c.z(a[0])
        c.free(b)
        c.native((), a[0])
        self.assertEqual(c.price(), f.Price(7, 0, 3, 9))

    def test_independent_single_layer_relaxation(self):
        # Repeated edge relaxation on one layer, then a visit and symmetric return.
        self.assertIsNone(f.solve(self.edges, 127, "volume"))
        for r in self.receipt["frontier"]:
            cap = r["cap"]
            best = [10**18]*f.M
            best[0] = 0
            for _ in range(f.M):
                prev = best.copy()
                for u, edges in enumerate(self.edges[:f.M]):
                    for v, _, c in edges:
                        if c.peak <= cap and v < f.M:
                            best[v] = min(best[v], best[u] + c.volume)
                if best == prev:
                    break
            price = min(2*best[u] + c.volume for u in range(f.END, f.M)
                        for v, _, c in self.edges[u] if v >= f.M and c.peak <= cap)
            self.assertEqual(price, r["min_volume"])
            self.assertLessEqual(price, r["published_volume"])
            self.assertLess(r["fixed_width_floor"], price)
            self.assertLess(r["adaptive_floor"], r["fixed_width_floor"])
            self.assertEqual(f.walk(self.edges, r["volume_route"]).volume, price)

    def test_reject_illegal_walks(self):
        with self.assertRaises(ValueError):
            f.walk(self.edges, [1, 3])
        with self.assertRaises(ValueError):
            f.walk(self.edges, [1, -1])


if __name__ == "__main__":
    unittest.main()
