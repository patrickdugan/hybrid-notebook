"""CPU checks of the quotient proof, mixture, decoder and physical cuts."""
from fractions import Fraction as F
from itertools import product
import json
import unittest

import numpy as np

from audit_cut import HERE, Plan, EXAMPLES
from gates import toffoli
from lowering import toffoli3
from validation import confusion, ideal, sparse
from witness import (CORR, MIX, Q, WEIGHTS, branch_caps, cap, correlation,
                     fixed_threshold, mixture, pivots, reflect, results)


def splits(gates, index=0, closed=frozenset(), before=(), after=()):
    """All downward-closed gate sets with fixed per-wire order."""
    if index == len(gates):
        yield before, after
        return
    gate = gates[index]
    used = set(gate[1:])
    if closed.isdisjoint(used):
        yield from splits(gates, index+1, closed, before+(gate,), after)
    yield from splits(gates, index+1, closed | used, before, after+(gate,))


def verify_residual(gates):
    """Check every fresh basis assignment and every prefix on three wires."""
    count = 0
    for left, right in splits(gates):
        touched = {i for g in left for i in g[1:]}
        remaining = {i for g in right for i in g[1:]}
        bridge = touched & remaining
        fresh = remaining - touched
        def words(ids):
            return [sum((1 << i)*v for i, v in zip(sorted(ids), bits))
                    for bits in product((0, 1), repeat=len(ids))]
        for fixed in words(fresh):
            image = set()
            for x in words(bridge):
                image.update(sparse(right, {fixed | x: 1}))
            if len(image) != 2**len(bridge):
                raise AssertionError((bridge, fixed, left, right, image))
        count += 1
    return count


class Geometry(unittest.TestCase):
    def test_integer_profile(self):
        record = json.loads((HERE / "receipt.json").read_bytes())
        self.assertEqual(record["quotient_autocorrelation"], list(reflect(CORR)))
        self.assertEqual(sum(abs(v) for v in reflect(CORR)), 61)
        self.assertEqual(record["mixture_correlation_scaled_3536"], mixture())

    def test_extreme_fill(self):
        # Independent dynamic program over all 17 coset occupancies.
        for t in (1, 20, 32):
            g = [F(n, n+t*(Q-n)) for n in range(Q+1)]
            best = [F(0)]
            for j in range(Q):
                best = [max(best[k-n]+g[n] for n in range(max(0, k-j*Q), min(Q, k)+1))
                        for k in range((j+1)*Q+1)]
            self.assertEqual(best, [cap(k, t) for k in range(Q*Q+1)])

    def test_tilted_inequality(self):
        rng = np.random.default_rng(813)
        for k in (1, 16, 17, 43, 64, 67, 68, 100, 289):
            x = np.zeros(Q*Q, complex)
            x[rng.choice(x.size, k, replace=False)] = rng.normal(size=k)+1j*rng.normal(size=k)
            x /= np.linalg.norm(x)
            y = x.reshape(Q, Q).sum(axis=1)/np.sqrt(Q)
            p = abs(np.fft.fft(y, norm="ortho"))**2
            self.assertLessEqual(np.abs(np.fft.fft(p)).sum(),
                                 float(cap(k, 32))*(1+31*(1-p.sum()))+1e-9)

    def test_exact_strict_radius(self):
        self.assertEqual(cap(67, 32), F(10, 3))
        self.assertEqual(fixed_threshold(), F(13, 6137))
        with self.assertRaises(ValueError):
            results(fixed_threshold())
        self.assertEqual(results(F(1, 600))["required_support"], 68)

    def test_mixture_rejected_when_altered(self):
        bad = list(MIX)
        bad[0] = (76, (0, 1, 3, 4), (1, 1, -1, 1))
        with self.assertRaises(ValueError):
            mixture(bad)

    def test_mixture_and_actual_decoder(self):
        # Compare intensities, including both compiled local channels.
        target = ideal(*EXAMPLES[2][:2])
        marginal = np.zeros(Q)
        for weight, ids, signs in MIX:
            x = np.zeros(Q)
            x[list(ids)] = signs
            marginal += weight/884 * abs(np.fft.fft(x/2, norm="ortho"))**2
        simulated = np.zeros_like(target)
        simulated[np.arange(Q), target.argmax(axis=1)] = marginal
        np.testing.assert_allclose(simulated, target, atol=1e-13, rtol=0)
        a, b = (confusion(Plan(Q), side) for side in (0, 1))
        np.testing.assert_allclose(a @ simulated @ b.T, a @ target @ b.T,
                                   atol=1e-13, rtol=0)

    def test_score_certificate(self):
        self.assertTrue(all(p > 0 for p in pivots()))
        self.assertEqual(len(branch_caps()), 10)
        self.assertTrue(np.all(np.fft.fft(reflect(WEIGHTS)).real < 25))
        with self.assertRaises(ValueError):
            pivots((26,)+(0,)*8)

    def test_mean_and_volume(self):
        data = json.loads((HERE / "receipt.json").read_bytes())
        for target in ("ideal_target", "compiled_target"):
            row = data[target]
            self.assertGreater(F(row["adaptive_mean_bits_lower"]), F(609, 100))
            self.assertLess(F(row["predecoder_TV_bound"]), fixed_threshold())
        for row in data["schedules"]:
            self.assertEqual(row["arithmetic_fixed"], 7*row["arithmetic_ticks"])
            self.assertEqual(row["arithmetic_full_channel"], 9*row["arithmetic_ticks"])
            self.assertEqual(row["fixed_template_success_total"], row["arithmetic_fixed"]+3646480)

    def test_every_split(self):
        for macro in (toffoli, toffoli3):
            gates = macro(0, 1, 2)
            self.assertGreater(verify_residual(gates), len(gates)+1)

    def test_counterexample_to_free_basis_change(self):
        # A free coherent ancilla doubles the reachable computational support.
        self.assertEqual(len(sparse([("H", 0)], {0: 1})), 2)
        self.assertEqual(correlation([1, -1, 1]), (3, -1, -1))


if __name__ == "__main__":
    unittest.main()
