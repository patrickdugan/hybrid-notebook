"""Independent finite-state oracle checks for the production scheduler.

The reference uses a single layered graph: a readout edge changes the
persistent allocation, and the return path can differ from the prefix.
Bellman-Ford explores that whole graph. It does not call the scheduler's
transition, minimax, or shortest-path helpers.
"""

import random
import unittest

from scheduler import PathProblem, audit_schedule, optimize, solve_at_peak
from path_pebble_audit import optimal_oracle_path


def reference_at_capacity(problem, capacity):
    size = 1 << problem.steps
    weights = problem.node_bits or (problem.point_bits,) * problem.steps
    occupied_width = [sum(w for j, w in enumerate(weights) if mask & (1 << j))
                      for mask in range(size)]
    edges = []
    for after in (0, 1):
        for mask in range(size):
            source = after * size + mask
            if not after and mask & (1 << (problem.steps - 1)):
                readout = problem.fixed_bits + occupied_width[mask] + problem.readout_extra
                if readout <= capacity:
                    edges.append((source, source + size, problem.readout_gates))
            for node in range(problem.steps):
                if node and not mask & (1 << (node - 1)):
                    continue
                occupied = mask | (1 << node)
                live = (problem.fixed_bits + occupied_width[occupied]
                        + problem.scratch[node] + after * problem.output_bits)
                if live <= capacity:
                    edges.append((source, after * size + (mask ^ (1 << node)), problem.gate_cost[node]))
    distances = [10**100] * (2 * size)
    distances[0] = 0
    for _ in range(2 * size - 1):
        changed = False
        for source, target, cost in edges:
            candidate = distances[source] + cost
            if candidate < distances[target]:
                distances[target] = candidate
                changed = True
        if not changed:
            break
    return None if distances[size] == 10**100 else distances[size]


class SchedulerTests(unittest.TestCase):
    def test_asymmetric_cleanup_saves_gates_at_fixed_peak(self):
        problem = PathProblem(7, 1, 0, (0,) * 7, (1,) * 7, 1, 1)
        row = optimize(problem, frontier=False)["minimum_peak"]
        self.assertEqual(row["peak_qubits"], 4)
        self.assertEqual(row["weighted_gate_cost"], 24)
        self.assertEqual(reference_at_capacity(problem, 4), 24)
        self.assertNotEqual(row["cleanup"], [-m for m in reversed(row["forward"])])

    def test_readout_cost_can_favor_clean_apex(self):
        problem = PathProblem(3, 1, 0, (0,) * 3, (1,) * 3, 10, 0)
        row = optimize(problem, frontier=False)["minimum_peak"]
        self.assertEqual(row["peak_qubits"], 11)
        self.assertEqual(row["apex_checkpoint_count"], 1)
        self.assertEqual(row["weighted_gate_cost"], 10)

    def test_full_oracle_bellman_ford_matches_all_capacities(self):
        rng = random.Random(42004)
        cases = []
        for length in range(1, 7):
            for output in (0, 2):
                cases.append(PathProblem(
                    length, 2, 3,
                    tuple(rng.randrange(5) for _ in range(length)),
                    tuple(rng.randrange(1, 8) for _ in range(length)),
                    output + rng.randrange(5), output, 3,
                ))
        comparisons = 0
        for problem in cases:
            upper = problem.fixed_bits + problem.steps * problem.point_bits + max(
                max(problem.scratch) + problem.output_bits, problem.readout_extra)
            reference = {}
            for capacity in range(problem.fixed_bits, upper + 1):
                expected = reference_at_capacity(problem, capacity)
                row = solve_at_peak(problem, capacity)
                actual = None if row is None else row["weighted_gate_cost"]
                self.assertEqual(actual, expected, (problem, capacity))
                reference[capacity] = expected
                comparisons += 1
            optimum = optimize(problem)
            first = next(c for c, v in reference.items() if v is not None)
            self.assertEqual(optimum["minimum_peak"]["peak_qubits"], first)
            expected_frontier = []
            best_cost = 10**100
            for capacity, cost in reference.items():
                if cost is not None and cost < best_cost:
                    expected_frontier.append((capacity, cost))
                    best_cost = cost
            actual_frontier = [(r["peak_qubits"], r["weighted_gate_cost"])
                               for r in optimum["frontier"]]
            self.assertEqual(actual_frontier, expected_frontier)
        self.assertGreater(comparisons, 100)

    def test_schedule_audit_rejects_erasing_without_parent(self):
        problem = PathProblem(3, 1, 0, (0,) * 3, (1,) * 3, 0, 0)
        with self.assertRaisesRegex(AssertionError, "Illegal forward"):
            audit_schedule(problem, [1, 2, -1, -2], [], 0)

    def test_task_coordinate_pruning_has_positive_and_negative_controls(self):
        for length, n, expected_full, expected_pruned, readout_extra in (
                (8, 3, 97, 94, 24), (10, 4, 128, 128, 40)):
            for tail_width, expected in ((3 * n, expected_full), (2 * n, expected_pruned)):
                weights = (3 * n,) * (length - 1) + (tail_width,)
                scratch = (0,) + (17 * n + 2,) * (length - 1)
                gate_cost = (0,) + tuple(100 + j * 11 for j in range(1, length))
                problem = PathProblem(length, 3 * n, length, scratch, gate_cost,
                                      readout_extra, 0, 1000, node_bits=weights)
                result = optimize(problem, frontier=False)["minimum_peak"]
                self.assertEqual(result["peak_qubits"], expected)
                independent = optimal_oracle_path(length, list(weights), list(scratch),
                                                  base_qubits=length,
                                                  readout_extra=readout_extra,
                                                  gate_costs=list(gate_cost), readout_gates=1000)
                self.assertEqual(result["peak_qubits"], independent["peak_qubits"])
                self.assertEqual(result["weighted_gate_cost"], independent["gate_sum"])
                self.assertIsNone(reference_at_capacity(problem, expected - 1))
                self.assertEqual(reference_at_capacity(problem, expected), result["weighted_gate_cost"])


if __name__ == "__main__":
    unittest.main()
