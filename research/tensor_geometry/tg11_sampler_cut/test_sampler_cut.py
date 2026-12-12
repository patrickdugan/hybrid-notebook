"""Independent checks of the witness, timing, resource ledger and bypass."""
from fractions import Fraction as F
from itertools import product
import json
import unittest

import numpy as np

from sampler_cut import (TG09, Plan, audit, dimension_floor, fixed_bits,
                         numerical_check, prep_incidence, targets)


class SamplerCut(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.plan = Plan(17)
        cls.receipt = audit()

    def test_both_comparisons(self):
        ideal, compiled = (targets(self.plan)[x] for x in ("ideal", "compiled"))
        self.assertEqual(ideal["strict_radius"], F(1, 578))
        self.assertGreater(compiled["strict_radius"], F(1554, 10**6))
        for row in (ideal, compiled):
            self.assertEqual(row["minimum_slots"], 17)
            self.assertEqual(row["widths_by_labels"]["1"], 5)

    def test_strict_threshold(self):
        floor = F(1, 289)
        self.assertEqual(dimension_floor(17, floor, 0, floor/2), 16)
        self.assertEqual(dimension_floor(17, floor, 0, floor), 1)
        self.assertEqual(dimension_floor(17, floor, 0, F(1, 579)), 17)

    def test_slot_tradeoff(self):
        for z in range(1, 19):
            bits = fixed_bits(17, z)
            codes = [divmod(i, 1 << bits) for i in range(17)]
            self.assertEqual(len(set(codes)), 17)
            self.assertLess(max(j for j, _ in codes), z)
            if bits:
                self.assertLess(z*(1 << (bits-1)), 17)
        self.assertEqual(fixed_bits(17, 17), 0)

    def test_noncommuting_signal_states(self):
        # Three equally spaced real qubit lines and their scaled POVM saturate
        # sum of correct conditional probabilities <= 2, despite unequal priors.
        angles = np.arange(3)*np.pi/3
        states = np.stack([np.cos(angles), np.sin(angles)], axis=1)
        law = (2/3)*abs(states @ states.T)**2
        np.testing.assert_allclose(law.sum(axis=1), 1)
        np.testing.assert_allclose(law.trace(), 2)
        joint = law*np.array([.1, .35, .55])[:, None]
        self.assertAlmostEqual(sum(joint.diagonal()/joint.sum(axis=1)), 2)

    def test_actual_terminal_law_and_dephasing(self):
        frozen = json.loads((TG09 / "results/audit.json").read_bytes())["profiles"][2]
        self.assertLess(numerical_check(self.plan, frozen), .001)

    def test_probe_timing(self):
        row = self.receipt["first_readout"]
        self.assertEqual(row["paths"], 64)
        self.assertEqual(sum(row["tick_histogram"].values()), 64)
        self.assertEqual((row["min_ticks"], row["max_ticks"]), (388794, 388927))
        self.assertEqual(row["min_wire_gates"], 850742)
        # Independent lower relaxation. The first two axes are fixed and
        # choosing later axes freely can only reduce the optimum.
        p = self.plan
        relaxed = 1
        for level, (power, reps) in enumerate(zip(p.powers, p.reps)):
            axes = [2*level] if level < 2 else range(5)
            relaxed += reps*(1+min(p.probe(0, power, k).cost.depth for k in axes))
        self.assertEqual(relaxed, row["min_ticks"])

    def test_retries_by_complete_controller_enumeration(self):
        p = self.plan
        paths = [([0]*p.tries, p.miss**p.tries)]
        paths += [([0]*j+[1], p.miss**j*(1-p.miss)) for j in range(p.tries)]
        total = abort = expected = F(0)
        for (a, pa), (b, pb) in product(paths, repeat=2):
            # For an early abort, summing over the unneeded b keeps total weight one.
            flags = iter(a+b)
            gen = p.prepare()
            value = None
            cost = 0
            while True:
                try:
                    block = gen.send(value)
                except StopIteration as done:
                    abort += pa*pb*(not done.value)
                    break
                cost += block.cost.counts.total()+block.cost.counts["CX"]
                value = next(flags) if block.cost.counts["M"] else None
            total += pa*pb
            expected += pa*pb*cost
        self.assertEqual(total, 1)
        self.assertEqual(abort, p.abort)
        self.assertEqual(expected, prep_incidence(p)["mean"])

    def test_separate_charges(self):
        v = self.receipt["volumes"]
        self.assertEqual(v["wait_success"], 1943970)
        self.assertEqual(v["wait_mean_bound"], (1-self.plan.abort)*1943970)
        self.assertEqual(v["schedules"]["tgb08"]["min_success_volume_bound"], 33458815)
        self.assertEqual(v["schedules"]["parity3"]["min_success_volume_bound"], 36168335)
        self.assertEqual(v["schedules"]["parity3"]["arithmetic_incidence"]
                         - v["schedules"]["tgb08"]["arithmetic_incidence"], 2*1354760)

    def test_missing_joint_information(self):
        # Matching marginals alone admits a one-slot strategy.
        priors = np.array([.1, .2, .7])
        independent = np.outer(priors, priors)
        np.testing.assert_allclose(independent.sum(axis=0), priors)
        np.testing.assert_allclose(independent.sum(axis=1), priors)
        self.assertAlmostEqual(sum(independent.diagonal()/priors), 1)


if __name__ == "__main__":
    unittest.main()
