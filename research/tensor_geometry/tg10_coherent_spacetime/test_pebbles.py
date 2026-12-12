"""Independent exact optimization and adversarial certificate checks."""
from fractions import Fraction as F
import unittest

from pebbles import FORK, PATH, Vertex, check, construct, lower, path_family, solve, trace
from study import baseline, comparison


def independent(graph, cap, b):
    """Bellman-Ford to any visited sink. Time reversal gives the cleanup price."""
    n = len(graph)
    inf = float("inf")
    costs = [0] + [inf]*((1 << n)-1)
    wires = [sum(node.width for i, node in enumerate(graph) if s & (1 << i))
             for s in range(1 << n)]
    for _ in range(len(costs)-1):
        prev = costs.copy()
        for s, val in enumerate(prev):
            if val == inf:
                continue
            for i, node in enumerate(graph):
                t = s ^ (1 << i)
                q = max(wires[s], wires[t]) + node.scratch + b
                if q <= cap and all(s & (1 << j) for j in node.parents):
                    costs[t] = min(costs[t], val + q*node.ticks)
        if costs == prev:
            break
    cost = min((2*costs[s] + wires[s]+b for s in range(1 << (n-1), 1 << n)
                if wires[s]+b <= cap), default=inf)
    return None if cost == inf else cost


class Schedules(unittest.TestCase):
    def test_all_small_caps(self):
        for g in (PATH, FORK):
            for cap in range(7, 17):
                for b in range(4):
                    row = solve(g, cap, b)
                    check(g, row)
                    self.assertEqual(row.get("volume"), independent(g, cap, b))
                    if "walk" in row:
                        self.assertGreaterEqual(row["volume"], lower(g, b)["volume"])
                        self.assertGreaterEqual(row["peak"], lower(g, b)["peak"])

    def test_one_toggle(self):
        g = (Vertex((), 3, 5, 2),)
        self.assertNotIn("walk", solve(g, 6, 2))
        self.assertEqual(solve(g, 7, 2)["volume"], 75)

    def test_missing_transition(self):
        row = solve(FORK, 7, 0)
        row["labels"][1] = None
        with self.assertRaises(ValueError):
            check(FORK, row)

    def test_false_cost(self):
        row = solve(PATH, 12, 2)
        row["volume"] -= 1
        with self.assertRaises(ValueError):
            check(PATH, row)

    def test_peak(self):
        for graph, peak in ((PATH, 9), (FORK, 8)):
            self.assertIsNone(independent(graph, peak-1, 0))
            self.assertIsNotNone(independent(graph, peak, 0))

    def test_recursive(self):
        for n in range(8):
            g = path_family(2**n)
            row = trace(g, construct(g, True))
            self.assertEqual(row["actions"], 2*3**n + 1)
            self.assertLessEqual(row["peak"], 4*(n+1)+1)
        with self.assertRaises(ValueError):
            construct(FORK, True)

    def test_illegal_schedules(self):
        for walk in ([1], [1, 3, 7, 3], [2], [3], [64]):
            with self.assertRaises(ValueError):
                trace(PATH, walk)

    def test_compression_switch(self):
        study = comparison(PATH)
        self.assertEqual([x["volume"] for x in study["interior_certificates"]],
                         [291, 330, 386, 520])
        row = study["frontier"][1]
        self.assertEqual(row["interior"]["volume"], F(973, 2))
        self.assertEqual(row["interior"]["weights"], [0, 0, F(1, 4), F(3, 4)])
        self.assertEqual(row["charged_menu"]["volume"], F(3420, 7))
        self.assertEqual(row["charged_menu"]["weights"], [F(1, 7), 0, 0, F(6, 7)])
        self.assertEqual(row["charged_record"]["entropy_given_route"], F(3, 7))
        self.assertEqual(row["charged_record"]["expected_record_bit_ticks"], F(496, 7))

    def test_fork_ledger(self):
        study = comparison(FORK)
        self.assertEqual(study["frontier"][1]["interior"]["volume"], 318)
        for row in study["interior_certificates"]:
            self.assertEqual(sum(row["ledger"].values()), row["volume"])

    def test_baseline_bridge(self):
        case = baseline()["order17_schedules"]
        self.assertLess(case[-1]["T_depth"], case[0]["T_depth"])
        self.assertGreater(case[-1]["reserved_wire_ticks"], case[0]["reserved_wire_ticks"])


if __name__ == "__main__":
    unittest.main()
