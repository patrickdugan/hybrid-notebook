"""Independent dependency-graph checks for arithmetic block composition."""
from collections import Counter
import random
import unittest

from depth import block_summary, profile_calls, stream_profile_calls
from gates import Block, lower


def explicit_dag(calls, width, initial=None, t_initial=None, lowering=lower):
    """Materialize boundary/gate nodes, then evaluate weighted longest paths."""
    initial = [0] * width if initial is None else initial
    t_initial = [0] * width if t_initial is None else t_initial
    nodes = [((), a, b) for a, b in zip(initial, t_initial, strict=True)]
    heads = list(range(width))
    counts = Counter()
    for block, mapping in calls:
        for name, *local in lowering(block.gates):
            wires = [mapping[w] for w in local]
            predecessors = tuple(sorted({heads[w] for w in wires}))
            nodes.append((predecessors, 1, int(name in ("T", "Tdg"))))
            for w in wires:
                heads[w] = len(nodes) - 1
            counts[name] += 1
    distances, magic = [], []
    for predecessors, unit_weight, magic_weight in nodes:
        distances.append(max((distances[p] for p in predecessors), default=0) + unit_weight)
        magic.append(max((magic[p] for p in predecessors), default=0) + magic_weight)
    return [distances[p] for p in heads], [magic[p] for p in heads], counts


class DepthTests(unittest.TestCase):
    def test_nonuniform_arrivals_and_global_attachments(self):
        a = Block(3, (("T", 0), ("CX", 0, 1), ("H", 2), ("Tdg", 1)))
        b = Block(3, (("CCX", 0, 2, 1), ("CX", 1, 0)))
        calls = [(a, (4, 1, 3)), (b, (1, 0, 4)), (a, (2, 4, 0))]
        initial, t_initial = [9, 0, 13, 2, 4, 30], [2, 0, 7, 1, 3, 12]
        got = profile_calls(calls, 6, initial=initial, t_initial=t_initial)
        stream = stream_profile_calls(calls, 6, initial=initial, t_initial=t_initial)
        ordinary, magic, counts = explicit_dag(calls, 6, initial, t_initial)
        self.assertEqual(got, stream)
        self.assertEqual(got["wire_depths"], ordinary)
        self.assertEqual(got["wire_T_depths"], magic)
        self.assertEqual(got["gates"], counts)
        self.assertEqual(got["wire_depths"][5], 30)  # Spectator remains untouched.

    def test_barrier_has_strict_cost(self):
        a = Block(1, (("T", 0),) * 5)
        b = Block(1, (("Tdg", 0),) * 3)
        calls = [(a, (0,)), (b, (1,))]
        loose = profile_calls(calls, 2)
        strict = profile_calls(calls, 2, barriers=True)
        self.assertEqual(loose["depth"], 5)
        self.assertEqual(loose["T_depth"], 5)
        self.assertEqual(strict["depth"], 8)
        self.assertEqual(strict["T_depth"], 8)
        self.assertEqual(strict, stream_profile_calls(calls, 2, barriers=True))
        self.assertEqual(strict["gates"], loose["gates"])

    def test_shared_wire_preserves_causality(self):
        a = Block(2, (("T", 0), ("CX", 0, 1)))
        b = Block(1, (("Tdg", 0),))
        got = profile_calls([(a, (0, 1)), (b, (1,))], 2)
        self.assertEqual(got["depth"], 3)
        self.assertEqual(got["T_depth"], 2)

    def test_seeded_graphs_against_materialized_dag(self):
        rng = random.Random(901)
        for _ in range(35):
            width = rng.randrange(3, 8)
            calls = []
            for _ in range(rng.randrange(2, 8)):
                local_width = rng.randrange(3, width + 1)
                operations = []
                for _ in range(rng.randrange(1, 20)):
                    name = rng.choice(("T", "Tdg", "H", "X", "CX", "CCX"))
                    arity = {"CX": 2, "CCX": 3}.get(name, 1)
                    operations.append((name, *rng.sample(range(local_width), arity)))
                calls.append((Block(local_width, tuple(operations)),
                              tuple(rng.sample(range(width), local_width))))
            initial = [rng.randrange(20) for _ in range(width)]
            t_initial = [rng.randrange(10) for _ in range(width)]
            got = profile_calls(calls, width, initial=initial, t_initial=t_initial)
            ordinary, magic, counts = explicit_dag(calls, width, initial, t_initial)
            self.assertEqual(got["wire_depths"], ordinary)
            self.assertEqual(got["wire_T_depths"], magic)
            self.assertEqual(got["gates"], counts)

    def test_lowering_participates_in_cache_key(self):
        b = Block(1, (("T", 0),))

        def doubled(gates):
            for gate in gates:
                yield gate
                yield gate

        one = block_summary(b)
        self.assertIs(one, block_summary(b))
        self.assertIsNot(one, block_summary(b, doubled))
        self.assertEqual(profile_calls([(b, (0,))], 1)["T_depth"], 1)
        got = profile_calls([(b, (0,))], 1, lowering=doubled)
        self.assertEqual(got["T_depth"], 2)
        self.assertEqual(got, stream_profile_calls([(b, (0,))], 1, lowering=doubled))

    def test_block_barrier_matches_frozen_costs(self):
        a = Block(3, (("H", 0), ("CCX", 0, 1, 2), ("T", 1)))
        b = Block(2, (("CX", 0, 1), ("Tdg", 0), ("H", 1)))
        got = profile_calls([(a, (0, 1, 2)), (b, (2, 0)), (a, (1, 2, 0))],
                            3, barriers=True)
        expected = a.cost + b.cost + a.cost
        for key, value in expected.report().items():
            self.assertEqual(got[key], value)

    def test_empty_block_and_invalid_attachment(self):
        b = Block(2, ())
        got = profile_calls([(b, (1, 0))], 3, initial=[1, 7, 4], t_initial=[0, 2, 1])
        self.assertEqual(got["wire_depths"], [1, 7, 4])
        self.assertEqual(got["wire_T_depths"], [0, 2, 1])
        with self.assertRaises(ValueError):
            profile_calls([(b, (0, 0))], 3)
        with self.assertRaises(ValueError):
            profile_calls([(b, (0, 3))], 3)
        with self.assertRaises(ValueError):
            profile_calls([], 3, initial=[-1, 0, 0])
        # Classical controls need their own dependency graph.  Native CCX must
        # be lowered before entering the declared finite-unitary profiler.
        for gate in (("M", 0), ("Reset", 0), ("Barrier", 0),
                     ("Unknown", 0), ("CCX", 0, 1, 2)):
            unsupported = Block(3, (gate,))
            for profiler in (profile_calls, stream_profile_calls):
                with self.assertRaises(ValueError):
                    profiler([(unsupported, (0, 1, 2))], 3,
                             lowering=lambda gates: iter(gates))


if __name__ == "__main__":
    unittest.main()
