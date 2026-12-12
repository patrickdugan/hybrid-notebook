import math
from fractions import Fraction
from functools import lru_cache
from itertools import product
import unittest
from unittest.mock import patch

import numpy as np

from gates import EMPTY, Block, toffoli, lower
from phase import compile_phase, budgeted
from resources import certificate, report
from sampler import Plan, program, emit
from study import TOYS, LARGER
from validation import (sparse, verify_attempt, instrument, confusion, joint,
                        probe_probabilities)


def exact_small_effects(plan, side):
    """Direct density-operator majority maps using the finite gates, without a DFT."""
    q = plan.q
    d = q*q
    effects = np.zeros((q, q, q), complex)

    @lru_cache(None)
    def vote_map(j, k, r):
        operators = instrument(plan, side, j, k, finite=True)
        s0, s1 = [np.kron(a.conj(), a) for a in operators]
        # Sum over raw histories by Hamming weight, with no independence assumption.
        maps = [np.eye(d)]
        zero = np.zeros((d, d))
        for _ in range(r):
            maps = [s0 @ a + s1 @ b for a, b in zip(maps+[zero], [zero]+maps)]
        return sum(maps[:r//2+1]), sum(maps[r//2+1:])

    for decisions in product((0, 1), repeat=len(plan.reps)):
        routine = plan.measure(side)
        action = next(routine)
        transform = np.eye(d)
        for bit, j, r in zip(decisions, plan.powers, plan.reps, strict=True):
            k = next(k for k in range(5) if plan.probe(side, j, k) is action)
            transform = vote_map(j, k, r)[bit] @ transform
            # Every string of a given majority has the same classical successor.
            for _ in range(r):
                reset = routine.send(bit)
                if reset.gates != (("Reset", 2*plan.m),):
                    raise AssertionError("Probe was not reset")
                action = next(routine)
        if action.gates != plan.reset(plan.port(side)).gates:
            raise AssertionError("Expected final scalar reset")
        try:
            next(routine)
        except StopIteration as done:
            label = done.value
        effects[label] += (np.eye(q).ravel() @ transform).reshape(q, q)
    return effects


class FourierTests(unittest.TestCase):
    def test_toffoli_exact_amplitudes(self):
        for x in range(8):
            out = sparse(toffoli(0, 1, 2), {x: 1})
            y = x ^ (4 if x & 3 == 3 else 0)
            self.assertEqual(set(out), {y})
            self.assertAlmostEqual(out[y], 1, places=13)

    def test_noncanonical_or_dirty_ports(self):
        with self.assertRaises(ValueError):
            Block(2, (("CX", 0, 0),))
        with self.assertRaises(ValueError):
            Plan(4)
        with self.assertRaises(ValueError):
            Plan(17, Fraction(1))
        with self.assertRaises(ValueError):
            compile_phase(TOYS[0], None)

    def test_preparation_no_padding(self):
        for q in (3, 5, 11, 13, 17, 29):
            for side in (0, 1):
                verify_attempt(Plan(q), side, finite=True)

    def test_all_small_probe_axes_finite(self):
        for q in (3, 5):
            plan = Plan(q)
            for side, j, k in product((0, 1), range(plan.m), range(5)):
                probe_probabilities(plan, side, j, k, finite=True)
        probe_probabilities(Plan(17), 1, 4, 3, finite=True)

    def test_adaptive_joint_without_spectral_assumption(self):
        plan = Plan(3, Fraction(1, 4))
        left, right = (exact_small_effects(plan, i) for i in (0, 1))
        for effects in (left, right):
            np.testing.assert_allclose(effects.sum(axis=0), np.eye(3), atol=1e-10)
        channels = tuple(confusion(plan, i) for i in (0, 1))
        rng = np.random.default_rng(822)
        random = rng.normal(size=(3, 3))+1j*rng.normal(size=(3, 3))
        for state in (np.eye(3)/np.sqrt(3), random/np.linalg.norm(random)):
            psi = state.ravel()
            direct = np.array([[np.vdot(psi, np.kron(a, b) @ psi).real
                                for b in right] for a in left])
            np.testing.assert_allclose(direct, joint(plan, state, channels), atol=1e-10, rtol=0)

    def test_marginals_alone_do_not_certify_joint(self):
        plan = Plan(5)
        channels = tuple(confusion(plan, i) for i in (0, 1))
        observed = joint(plan, np.eye(5)/np.sqrt(5), channels)
        ideal = np.array([[int((a+b) % 5 == 0)/5 for a in range(5)] for b in range(5)])
        self.assertLess(abs(observed-ideal).sum()/2, 0.001)
        independent = np.outer(observed.sum(axis=1), observed.sum(axis=0))
        self.assertGreater(abs(observed-independent).sum()/2, 0.79)

    def test_precision_and_width(self):
        for q in (3, 11, 13, 17, 29, 271, 65407):
            for epsilon in (Fraction(1, 3), Fraction(1, 1000), Fraction(1, 1 << 90)):
                plan = Plan(q, epsilon)
                self.assertEqual(plan.sampling_width, 4*q.bit_length()+6)
                self.assertLessEqual(plan.miss**plan.tries, epsilon/4)
                self.assertGreater(plan.miss**(plan.tries-1), epsilon/4)
                for i, r in enumerate(plan.reps):
                    v = Fraction(3, 4) if i < 3 else Fraction(1, 2)
                    self.assertTrue(r % 2)
                    self.assertLessEqual(v**r, (epsilon/(4*(plan.m+1)))**2)
                self.assertLessEqual(Fraction(certificate(plan)["joint_TV_upper"]), epsilon)

    def test_general_path_without_search_or_enumeration(self):
        curve, point = LARGER[0]
        with patch.object(type(curve), "points", side_effect=AssertionError), \
             patch.object(type(curve), "subgroup", side_effect=AssertionError), \
             patch.object(budgeted, "optimize", side_effect=AssertionError):
            tape = compile_phase(curve, point)
        self.assertEqual(tape.live, set(range(18)))
        with self.assertRaises(ValueError):
            compile_phase(curve, point, "minimum")

    def test_public_witnesses(self):
        for curve, point in LARGER:
            p, q = curve.p, curve.q
            for v in (p, q):
                self.assertTrue(all(v % i for i in range(2, math.isqrt(v)+1)))
            self.assertEqual(p % 4, 3)
            self.assertNotEqual((4*curve.a**3+27*curve.b**2) % p, 0)
            self.assertGreater(2*q, p+1+math.isqrt(4*p))
            for pt in (curve.generator, point):
                self.assertTrue(curve.on_curve(pt))
                self.assertIsNone(curve.multiply(q, pt))


class WholeProgramTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.plan = Plan(17)
        cls.tape = compile_phase(TOYS[2], (8, 9), "minimum")

    def test_last_attempt_maximal_path(self):
        plan = self.plan
        routine = program(plan, self.tape)
        answers = iter(([0]*(plan.tries-1)+[1])*2 + [1]*(2*sum(plan.reps)))
        total, bit = EMPTY, None
        with self.assertRaises(StopIteration) as finished:
            while True:
                block, wires = routine.send(bit)
                self.assertLess(max(wires), 120)
                total += block.cost
                bit = next(answers) if block.gates and block.gates[-1][0] == "M" else None
        self.assertFalse(list(answers))
        self.assertIsNotNone(finished.exception.value)
        self.assertEqual(total.report(), report(plan, self.tape)["whole"])

    def test_abort_and_reuse(self):
        for success_first in (False, True):
            run = emit(self.plan, self.tape)
            attempts = resets = 0
            bit = None
            with self.assertRaises(StopIteration) as finished:
                while True:
                    gate = run.send(bit)
                    self.assertNotIn("CCX", gate)
                    bit = None
                    if gate[0] == "M":
                        bit = int(success_first and not attempts)
                        attempts += 1
                    resets += gate[0] == "Reset"
            self.assertIsNone(finished.exception.value)
            self.assertEqual(attempts, self.plan.tries+success_first)
            self.assertEqual(resets, attempts*(1+self.plan.m))

    def test_peak_comparison(self):
        a = report(self.plan, self.tape)
        b = report(self.plan, compile_phase(TOYS[2], (8, 9), "eight"))
        self.assertEqual(a["width"], dict(preparation=17, arithmetic=120, sampling=26, whole=120))
        self.assertEqual(b["width"]["whole"], 124)
        self.assertEqual(a["arithmetic_native"]["CCX"], 1354760)
        self.assertEqual(b["arithmetic_native"]["CCX"], 1260680)
        self.assertEqual(a["whole"]["T_count"]-b["whole"]["T_count"], 7*94080)
        self.assertEqual(a["sampling"], b["sampling"])


if __name__ == "__main__":
    unittest.main()
