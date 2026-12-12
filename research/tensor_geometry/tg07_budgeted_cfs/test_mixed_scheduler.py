"""Independent whole-oracle graph checks for the mixed-macro optimizer.

The reference retains every parallel macro edge in a two-layer graph and
uses Bellman-Ford from empty-before-readout to empty-after-readout. It does
not use the production transition, minimax or shortest-path routines.
"""
from dataclasses import replace
from itertools import product
import random
import unittest

from mixed_scheduler import MacroChoice, MixedProblem, audit_schedule, optimize, solve_at_peak


def reference_edges(problem, capacity):
    size = 1 << problem.steps
    weights = problem.node_bits or (problem.point_bits,) * problem.steps
    widths = [sum(weights[j] for j in range(problem.steps) if mask & (1 << j))
              for mask in range(size)]
    edges = []
    for after in (False, True):
        offset = size if after else 0
        retained = problem.output_bits if after else 0
        for mask in range(size):
            if not after and mask & (1 << (problem.steps - 1)):
                peak = problem.fixed_bits + widths[mask] + problem.readout_extra
                if peak <= capacity:
                    edges.append((mask, size + mask, problem.readout_gates, None, peak))
            for j in range(problem.steps):
                if j and not mask & (1 << (j - 1)):
                    continue
                occupied = widths[mask | (1 << j)]
                for macro in problem.choices[j]:
                    peak = problem.fixed_bits + occupied + retained + macro.scratch
                    if peak <= capacity:
                        edges.append((offset + mask, offset + (mask ^ (1 << j)),
                                      macro.ccx, macro.name, peak))
    return edges


def reference_at_capacity(problem, capacity):
    if capacity < problem.fixed_bits:
        return None
    size = 1 << problem.steps
    edges = reference_edges(problem, capacity)
    distances = [None] * (2 * size)
    distances[0] = 0
    for _ in range(2 * size - 1):
        changed = False
        for source, target, cost, _, _ in edges:
            if distances[source] is None:
                continue
            proposed = distances[source] + cost
            if distances[target] is None or proposed < distances[target]:
                distances[target] = proposed
                changed = True
        if not changed:
            break
    return distances[size]


def check_witness(problem, row):
    """Validate the returned circuit path using only independent graph edges."""
    size = 1 << problem.steps
    edges = {(a, b, name): (cost, peak)
             for a, b, cost, name, peak in reference_edges(problem, row["capacity"])}
    vertex, gates, peak = 0, 0, problem.fixed_bits
    for stage in ("forward", "cleanup"):
        if stage == "cleanup":
            if vertex != row["apex_mask"]:
                raise AssertionError("Wrong readout vertex")
            cost, occupied = edges[(vertex, vertex + size, None)]
            vertex += size
            gates += cost
            peak = max(peak, occupied)
        path, names = row[stage], row[stage + "_choices"]
        if len(path) != len(names):
            raise AssertionError("Unpaired path choices")
        for signed, name in zip(path, names):
            bit = 1 << (abs(signed) - 1)
            if bool(vertex & bit) != (signed < 0):
                raise AssertionError("Wrong toggle sign")
            nxt = vertex ^ bit
            cost, occupied = edges[(vertex, nxt, name)]
            vertex = nxt
            gates += cost
            peak = max(peak, occupied)
    if (vertex, gates, peak) != (size, row["weighted_gate_cost"], row["peak_qubits"]):
        raise AssertionError((vertex, gates, peak, row))


def retained_example():
    return MixedProblem(4, 1, 0,
                        ((MacroChoice("direct", 0, 0),),)
                        + ((MacroChoice("wide", 1, 1), MacroChoice("narrow", 0, 4)),) * 3,
                        readout_extra=1, output_bits=1)


def q17_problem():
    choices = [(MacroChoice("direct", 0, 0),)]
    choices += [(MacroChoice("eight", 66, 44780), MacroChoice("seven", 62, 56540))] * 8
    choices += [(MacroChoice("eight", 66, 41160), MacroChoice("seven", 62, 52920))]
    return MixedProblem(10, 12, 10, tuple(choices), 39, 0, 14080, (12,) * 9 + (8,))


class MixedSchedulerTests(unittest.TestCase):
    def test_independent_layered_graph_at_every_integer_capacity(self):
        rng = random.Random(42007)
        comparisons = 0
        for length in range(1, 7):
            for output in (0, 2):
                choices = tuple((MacroChoice("a", rng.randrange(5), rng.randrange(6)),
                                 MacroChoice("b", rng.randrange(5), rng.randrange(6)),
                                 MacroChoice("c", rng.randrange(5), rng.randrange(6)))
                                for _ in range(length))
                weights = tuple(rng.randrange(1, 4) for _ in range(length))
                problem = MixedProblem(length, 2, rng.randrange(4), choices,
                                       output + rng.randrange(6), output,
                                       rng.randrange(5), weights)
                maximum = (problem.fixed_bits + sum(weights)
                           + max(max(c.scratch for group in choices for c in group) + output,
                                 problem.readout_extra))
                expected_frontier = []
                last_cost = None
                for capacity in range(maximum + 1):
                    expected = reference_at_capacity(problem, capacity)
                    row = solve_at_peak(problem, capacity)
                    actual = None if row is None else row["weighted_gate_cost"]
                    self.assertEqual(actual, expected, (problem, capacity))
                    if row is not None:
                        check_witness(problem, row)
                    if expected is not None and (last_cost is None or expected < last_cost):
                        expected_frontier.append((capacity, expected))
                        last_cost = expected
                    comparisons += 1
                result = optimize(problem)
                self.assertEqual([(r["peak_qubits"], r["weighted_gate_cost"])
                                  for r in result["frontier"]], expected_frontier)
                self.assertEqual(result["configuration_states"], 1 << length)
                self.assertEqual(result["minimum_peak"], result["frontier"][0])
        self.assertGreater(comparisons, 150)

    def test_retained_output_changes_the_macro_on_the_same_point_edge(self):
        problem = retained_example()
        row = solve_at_peak(problem, 4)
        self.assertEqual(row["weighted_gate_cost"], 9)
        self.assertEqual(reference_at_capacity(problem, 4), 9)
        self.assertEqual(row["choice_counts"], {"direct": 4, "narrow": 1, "wide": 5})
        self.assertEqual(row["forward_choices"][row["forward"].index(4)], "wide")
        self.assertEqual(row["cleanup_choices"][row["cleanup"].index(-4)], "narrow")
        check_witness(problem, row)
        omitted_output = replace(problem, output_bits=0)
        self.assertEqual(reference_at_capacity(omitted_output, 4), 6)
        bad_cleanup = ["wide" if name == "narrow" else name for name in row["cleanup_choices"]]
        with self.assertRaisesRegex(AssertionError, "exceeds capacity"):
            audit_schedule(problem, row["forward"], row["cleanup"], row["apex_mask"], 4,
                           forward_choices=row["forward_choices"], cleanup_choices=bad_cleanup)

    def test_per_call_choice_beats_every_single_choice_per_step(self):
        problem = retained_example()
        static_costs = []
        for indices in product(range(2), repeat=3):
            groups = (problem.choices[0],) + tuple((problem.choices[j + 1][which],)
                                                 for j, which in enumerate(indices))
            cost = reference_at_capacity(replace(problem, choices=groups), 4)
            if cost is not None:
                static_costs.append(cost)
        mixed = solve_at_peak(problem, 4)["weighted_gate_cost"]
        self.assertLess(mixed, min(static_costs))
        self.assertIsNone(reference_at_capacity(
            replace(problem, choices=(problem.choices[0],) + tuple((g[0],) for g in problem.choices[1:])), 4))

    def test_readout_can_set_the_peak_and_require_a_clean_endpoint(self):
        problem = MixedProblem(3, 2, 3,
                               ((MacroChoice("compact", 0, 3), MacroChoice("fast", 5, 1)),) * 3,
                               readout_extra=50, output_bits=2, readout_gates=7,
                               node_bits=(2, 1, 3))
        row = optimize(problem, frontier=False)["minimum_peak"]
        self.assertEqual(row["peak_qubits"], 56)
        self.assertEqual(row["apex_mask"], 4)
        self.assertEqual(row["weighted_gate_cost"], reference_at_capacity(problem, 56))
        self.assertIsNone(reference_at_capacity(problem, 55))
        check_witness(problem, row)

    def test_zero_cost_cycles_have_finite_deterministic_witnesses(self):
        choices = ((MacroChoice("beta", 0, 0), MacroChoice("wide", 1, 0),
                    MacroChoice("alpha", 0, 0)),) * 4
        problem = MixedProblem(4, 1, 0, choices, 0, 0)
        row = solve_at_peak(problem, 4)
        self.assertEqual(row, solve_at_peak(problem, 4))
        self.assertEqual(row, solve_at_peak(replace(problem, choices=tuple(g[::-1] for g in choices)), 4))
        self.assertEqual(row["weighted_gate_cost"], 0)
        self.assertEqual(row["forward_toggles"] + row["cleanup_toggles"], 8)
        self.assertEqual(row["choice_counts"], {"alpha": 8})
        check_witness(problem, row)

    def test_q17_budget_recomputes_free_first_checkpoint_to_save_paid_calls(self):
        problem = q17_problem()
        row = solve_at_peak(problem, 120)
        self.assertEqual((row["peak_qubits"], row["weighted_gate_cost"]), (120, 1354760))
        self.assertEqual(row["choice_counts"], {"direct": 8, "eight": 20, "seven": 8})
        self.assertEqual((row["forward_toggles"], row["cleanup_toggles"]), (18, 18))
        self.assertIsNone(solve_at_peak(problem, 119))
        self.assertEqual(solve_at_peak(problem, 124)["weighted_gate_cost"], 1260680)
        check_witness(problem, row)
        forward = [1, 2, 3, 4, -3, -2, -1, 5, 6, 7, -6, -5, 8, 9, -8, 10]
        fixed = audit_schedule(problem, forward, [-j for j in reversed(forward)], 840, 120)
        self.assertEqual(fixed["weighted_gate_cost"], 1401800)
        self.assertEqual(fixed["choice_counts"], {"direct": 4, "eight": 16, "seven": 12})
        self.assertLess(row["weighted_gate_cost"], fixed["weighted_gate_cost"])

    def test_explicit_choice_audit_and_declared_capacity(self):
        problem = MixedProblem(1, 2, 3,
                               ((MacroChoice("small", 0, 9), MacroChoice("fast", 3, 1)),), 0, 0)
        row = solve_at_peak(problem, 100)
        self.assertEqual((row["capacity"], row["peak_qubits"]), (100, 8))
        explicit = audit_schedule(problem, [1], [-1], 1, 100, 5,
                                  forward_choices=["small"], cleanup_choices=["small"])
        self.assertEqual(explicit["weighted_gate_cost"], 18)
        with self.assertRaisesRegex(AssertionError, "Unknown macro"):
            audit_schedule(problem, [1], [-1], 1, 100, forward_choices=["missing"])
        with self.assertRaisesRegex(AssertionError, "Choice list"):
            audit_schedule(problem, [1], [-1], 1, 100, forward_choices=[])
        with self.assertRaisesRegex(AssertionError, "Peak claim"):
            audit_schedule(problem, [1], [-1], 1, 100, 7)

    def test_invalid_problems_and_paths_are_rejected(self):
        for scratch, ccx in ((-1, 0), (0, -1), (0, 1.5)):
            with self.assertRaises(ValueError):
                MacroChoice("bad", scratch, ccx)
        with self.assertRaises(ValueError):
            MixedProblem(1, 1, 0, ((),), 0, 0)
        with self.assertRaises(ValueError):
            MixedProblem(1, 1, 0, ((MacroChoice("same", 0, 0), MacroChoice("same", 1, 1)),), 0, 0)
        with self.assertRaises(ValueError):
            MixedProblem(1, 1, 0, ((MacroChoice("a", 0, 0),),), 0, 1)
        problem = retained_example()
        for forward in ([0], [5], [2], [1, 2, -1, -2]):
            with self.assertRaises(AssertionError):
                audit_schedule(problem, forward, [], 0, 10)
        with self.assertRaises(AssertionError):
            audit_schedule(problem, [1, 2, 3, 4], [], 15, 10)


if __name__ == "__main__":
    unittest.main()
