"""Independent small matrix and gate checks. These do not set any exact price."""
from fractions import Fraction as F
import json
from pathlib import Path
import unittest

import numpy as np

from bounds import filter_plan
from instruments import TOYS, Plan, mirror, zero_probe, row_sign, table_sign, range_check
from gates import lower
from validation import sparse, confusion, probe_probabilities

DATA = json.loads(Path(__file__).with_name("receipt.json").read_bytes())["toys"]


def columns(q, d, g):
    """Normalized columns for the Fourier graph and signed uniform rows."""
    a, b = np.indices((q, q)).reshape(2, -1)
    x = (a+d*b) % q
    C = np.eye(q)[x]/np.sqrt(q)
    W = np.eye(q)[a]*g[x, None]/np.sqrt(q)
    psi = g[x]/q
    return C, W, psi, a, b, x


class InstrumentTests(unittest.TestCase):
    def test_all_public_points_and_negative_control(self):
        for curve, trial in zip(TOYS, DATA, strict=True):
            q = curve.q
            j = np.arange(q)
            V = np.exp(2j*np.pi*np.outer(j, j)/q)/np.sqrt(q)
            g = np.array(trial["signs"])
            spec = trial["spectrum"]
            lam = abs(np.fft.fft(g)/q)**2
            self.assertAlmostEqual(lam @ lam, float(F(spec["purity"])), places=12)
            upper = np.array([float(F(u)) for u in spec["top"]])
            cs = np.cumsum(np.sort(lam)[::-1])
            self.assertGreaterEqual(min(upper-cs), -2e-14)
            self.assertLess(max(upper-cs), 4e-11)
            noise = confusion(Plan(q), 0)
            for d, public in enumerate(curve.subgroup()[1:], 1):
                C, W, psi, a, b, x = columns(q, d, g)
                self.assertTrue(all(table_sign(curve, public, int(u), int(v)) == g[k]
                                    for u, v, k in zip(a, b, x)))
                # A product Fourier mixture reproduces both old distributions.
                pairs = V[a] * V[b][:, d*j % q]
                self.assertLess(np.max(abs(abs(pairs)**2 @ lam - 1/q**2)), 1e-13)
                target = abs(V.conj().T @ psi.reshape(q, q) @ V.conj())**2
                fake = np.zeros_like(target)
                fake[j, d*j % q] = lam
                np.testing.assert_allclose(target, fake, atol=2e-14)
                np.testing.assert_allclose(noise @ fake @ noise.T, noise @ target @ noise.T,
                                           atol=2e-14)
                signs = g[x]*g[(a+d*(q-1-b)) % q]
                refl = a*q+q-1-b
                def M(Z):
                    return (Z+signs[:, None]*Z[refl])/2
                self.assertAlmostEqual(np.linalg.norm(M(psi[:, None])[:, 0]-psi), 0)
                self.assertAlmostEqual(np.linalg.norm(W @ (W.T @ psi)-psi), 0)
                row_pass = (np.linalg.norm(W.T @ pairs, axis=0)**2) @ lam
                self.assertAlmostEqual(row_pass, lam @ lam)
                m_pass = np.sum(abs(M(pairs))**2, axis=0) @ lam
                self.assertAlmostEqual(1-m_pass, (1-lam@lam)/2)
                np.testing.assert_allclose(np.linalg.eigvalsh(C.T @ M(C)), [0.5]*(q-1)+[1],
                                           atol=1e-13)
                np.testing.assert_allclose(C @ (C.T @ W), np.outer(psi, psi @ W), atol=1e-13)

    def test_probe_shifts_after_lowering(self):
        for curve in TOYS:
            q = curve.q
            for j in range(-1, filter_plan(q)[0]):
                block = mirror(q) if j < 0 else zero_probe(q, j)
                probe = block.gates[0][1]
                for x in range(q):
                    y = q-1-x if j < 0 else (x-(1 << j)) % q
                    actual = sparse(lower(block.gates), {x: 1})
                    expect = {x: 1} if x == y else {
                        x: 0.5, y: 0.5, x | (1 << probe): 0.5, y | (1 << probe): -0.5}
                    self.assertEqual(actual.keys(), expect.keys())
                    self.assertLess(max(abs(a-expect[k]) for k, a in actual.items()), 2e-11)

    def test_sign_and_guard_after_lowering(self):
        for curve in TOYS:
            q = curve.q
            guard = range_check(q)
            values = {x: 1 for x in range(1 << q.bit_length())}
            ans = sparse(lower(guard.gates), values)
            target = {x | ((x < q) << (guard.width-1)): 1 for x in values}
            self.assertEqual(ans.keys(), target.keys())
            self.assertLess(max(abs(t-1) for t in ans.values()), 1e-11)
            public = curve.subgroup()[-1]
            for a in (0, q-1):
                op = row_sign(curve, public, a)
                ans = sparse(lower(op.gates), values)
                self.assertEqual(ans.keys(), values.keys())
                for x in values:
                    expected = table_sign(curve, public, a, x) if x < q else 1
                    self.assertAlmostEqual(abs(ans[x]-expected), 0, places=11)

    def test_filter_spectrum(self):
        for curve in TOYS:
            q = curve.q
            r, leakage = filter_plan(q)
            shift = np.roll(np.eye(q), -1, axis=0)
            accept = np.eye(q)
            for j in range(r):
                accept = accept @ ((np.eye(q)+np.linalg.matrix_power(shift, 2**j))/2)
            eigen = np.linalg.eigvalsh(accept.T @ accept)
            self.assertAlmostEqual(eigen[-1], 1)
            self.assertLessEqual(eigen[-2], float(leakage)+1e-14)
            self.assertLessEqual(leakage, F(1, 100))

    def test_finite_fourier(self):
        for curve, data in zip(TOYS, DATA, strict=True):
            p = Plan(curve.q)
            xi = float(F(data["witnesses"]["per_label_error"]))
            for side in [0, 1]:
                mat = confusion(p, side)
                self.assertLess(1-np.diag(mat).min(), xi)
                probe_probabilities(p, side, p.m-1, 3, finite=True)

    def test_tag_leakage_allows_products(self):
        # On the two new tags separately, even product kets pass perfectly.
        q = 17
        g = np.asarray(DATA[2]["signs"])
        C, W, psi, a, b, x = columns(q, 3, g)
        for k in range(q):
            self.assertEqual(np.linalg.matrix_rank(W[:, k].reshape(q, q)), 1)
            np.testing.assert_allclose(W.T @ W[:, k], np.eye(q)[k], atol=1e-14)
            self.assertAlmostEqual(np.linalg.norm(C.T @ W[:, k])**2, 1/q)
            signs = g[x]*g[(a+3*(q-1-b)) % q]
            np.testing.assert_allclose(signs*W[a*q+q-1-b, k], W[:, k])
        # Dephasing Alice preserves the full new readout statistics.
        np.testing.assert_allclose(W.sum(axis=1)/np.sqrt(q), psi, atol=1e-14)


if __name__ == "__main__":
    unittest.main()
