"""Run with python -m unittest -v. Includes phase-sensitive negative controls."""

import csv
import json
import unittest
from random import Random

import numpy as np
from qiskit import QuantumCircuit
from qiskit.circuit.library import CCXGate, RCCXGate
from qiskit.quantum_info import Operator

from bench import ALL, SEEDS, circuit, jobs, measure, score
from ledger import RESULTS, generate, place
from rewrite import cancel, corpus, graph, lower, pair, prepare
from verify19 import evaluate, logical, native, stripes


class RoutingTests(unittest.TestCase):
    def test_phase_convention(self):
        for op, cls in [("RCCX", RCCXGate), ("CCX", CCXGate)]:
            gate = (op, 0, 1, 2)
            a = Operator(circuit(3, list(lower([gate])))).data
            expected = cls().to_matrix()
            np.testing.assert_allclose(a, expected, atol=1e-13, rtol=0)
            for j in range(8):
                out, l, h = evaluate([gate], [(j >> i) & 1 for i in range(3)], 1)
                k = sum(v << i for i, v in enumerate(out))
                self.assertEqual(expected[k, j], 1j ** (2 * h + l))
        self.assertFalse(Operator(CCXGate()).equiv(Operator(RCCXGate())))

    def test_cross_call(self):
        g = ("CCX", 0, 1, 2)
        stream = [g, ("CX", 2, 3), ("Z", 2), ("CCX", 1, 0, 2)]
        result, counts = pair(4, list(enumerate(stream)))
        self.assertEqual(counts["cross_pairs"], 1)
        self.assertEqual(result[-1], ("RCCX", 0, 1, 2))
        np.testing.assert_allclose(
            Operator(circuit(4, stream)).data,
            Operator(circuit(4, result)).data,
            atol=1e-13,
        )

    def test_reject_unpaired_or_modified(self):
        g = ("CCX", 0, 1, 2)
        for middle in [
            ("X", 0),
            ("CX", 2, 1),
            ("X", 2),
            ("H", 3),
            ("Reset", 3),
            ("M", 3),
        ]:
            a = [g, middle, g]
            self.assertEqual(pair(4, list(enumerate(a)))[0], a)
        self.assertEqual(pair(3, [(0, g)])[0], [g])

    def test_fences(self):
        g = ("X", 0)
        for op in ("H", "M", "Reset"):
            tagged = list(enumerate([g, (op, 1), g]))
            self.assertEqual(cancel(2, tagged), tagged)
        self.assertEqual(cancel(2, list(enumerate([g, ("X", 1), g]))), [(1, ("X", 1))])

    def test_random_monomial(self):
        rng = Random(1977)
        for _ in range(64):
            gates = []
            for i in range(60):
                op, k = rng.choice([("X", 1), ("Z", 1), ("CX", 2), ("CCX", 3)])
                gates.append((op, *rng.sample(range(6), k)))
            gates.extend([("Z", 0), *reversed(gates)])
            new, _ = pair(6, cancel(6, list(enumerate(gates))))
            args = [stripes(i, 64) for i in range(6)]
            self.assertEqual(
                evaluate(gates, args, (1 << 64) - 1), evaluate(new, args, (1 << 64) - 1)
            )

    def test_wire_schedule(self):
        qc = QuantumCircuit(6)
        a, b = graph(6)[0]
        c, d = next((c, d) for c, d in graph(6) if not {a, b} & {c, d})
        qc.cz(a, b)
        qc.cz(c, d)
        qc.x(a)
        qc.barrier()
        qc.cz(c, d)
        r = score(qc)
        self.assertEqual((r["ns"], r["cz_depth"], r["serial_ns"]), (160, 2, 228))
        bad = QuantumCircuit(6)
        bad.cz(*next((0, q) for q in range(1, 6) if (0, q) not in graph(6)))
        with self.assertRaises(AssertionError):
            score(bad)

    def test_interface(self):
        for n in [3, 12, 20, 100, 120]:
            perm = list(range(n))
            Random(17).shuffle(perm)
            seq = place(perm)
            edges = set(graph(n))
            pos = list(range(n))
            for a, b in reversed(seq):
                self.assertIn((a, b), edges)
                pos = [b if x == a else a if x == b else x for x in pos]
            self.assertEqual(pos, perm)

    def test_inputs(self):
        self.assertEqual(set(ALL), set(corpus()[0]))
        self.assertEqual(len(list(jobs())), 1463)
        self.assertEqual(len(corpus()[0]["point"][1]), 88)
        for case in ["point", "readout"]:
            self.assertGreater(prepare(case, "joint")[3]["cross_pairs"], 0)
        for i in range(17):
            case = f"row{i}"
            self.assertEqual(prepare(case, "local")[2], prepare(case, "joint")[2])

    def test_sampler(self):
        self.assertEqual(logical(), logical_reference())

    def test_native_permutations(self):
        for method in ("raw", "joint", "both", "route"):
            self.assertLess(native("mirror16", method), 1e-9)

    def test_ledger(self):
        generate()

    def test_frozen_findings(self):
        with (RESULTS / "summary.csv").open() as source:
            summary = {(r["case"], r["method"]): r for r in csv.DictReader(source)}
        for case in ALL:
            joint = summary[case, "joint"]
            for baseline in ("raw", "clean", "expanded"):
                other = summary[case, baseline]
                for metric in ("cz", "ns"):
                    self.assertLess(
                        int(joint["max_" + metric]), int(other["min_" + metric])
                    )
        with (RESULTS / "pairs.csv").open() as source:
            pairs = {
                (r["group"], r["method"], r["baseline"]): r
                for r in csv.DictReader(source)
            }
        for a, b, wins in [
            ("joint", "raw", 196),
            ("both", "raw", 186),
            ("route", "expanded", 0),
            ("both", "lowered", 10),
            ("joint", "local", 6),
        ]:
            self.assertEqual(int(pairs["all", a, b]["both_wins"]), wins)

    def test_smoke(self):
        for method in ["raw", "clean", "joint", "both", "route", "expanded", "lowered"]:
            r = measure("adder", method, SEEDS[0])
            self.assertGreater(r["cz"], 0)
            self.assertLess(r["ns"], r["serial_ns"])


def logical_reference():
    # JSON uses arrays in place of tuples.
    data = json.loads((RESULTS / "logical.json").read_bytes())
    data["sections"] = {k: list(map(tuple, vs)) for k, vs in data["sections"].items()}
    return data
