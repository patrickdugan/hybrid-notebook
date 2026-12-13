"""CPU acceptance checks for the actual circuits, witnesses and stored ledgers."""

import functools
import operator
import unittest
from fractions import Fraction

import campaign
import economics as eco
import emit18
import pareto
import parity
import sampler18

# isort: split
from audit import encode, gaussian
from clifford import ROT, E, run

if not __debug__:
    raise RuntimeError("Assertions are required")


class Frontier(unittest.TestCase):
    def test_lower_closure(self):
        pareto.verify_labels()
        self.assertEqual(len(pareto.labels()), 92160)
        self.assertEqual(sum(map(len, pareto.labels().values())), 126587)

    def test_frame_oracle_and_word_replay(self):
        exact, _ = campaign.run()
        for name, case in exact["cases"].items():
            self.assertGreaterEqual(case["label_pairs_before_link"], 1179648)
            a, b = pareto.CASES[name]
            wanted = encode(gaussian(a + b))
            for mode in ("fusion", "shared", "conventional"):
                for row in case[mode]:
                    seq = (
                        row.get("body")
                        if mode == "fusion"
                        else functools.reduce(operator.iadd, row["modules"], [])
                    )
                    word = (
                        row["pre"]
                        + tuple(g for layer in seq for g in layer)
                        + row["post"]
                    )
                    self.assertEqual(encode(gaussian(word)), wanted)
                    self.assertEqual(
                        row["cost"][:2],
                        (len(word), sum(g.startswith("CX") for g in word)),
                    )
                    price = list(map(Fraction, row["cone"]["positive"]))
                    self.assertGreater(min(price), 0)
                    for r in case[mode]:
                        self.assertLessEqual(
                            pareto.dot(row["cost"], price), pareto.dot(r["cost"], price)
                        )
        self.assertEqual(
            [v["cost"] for v in exact["cases"]["tradeoff"]["shared"]],
            [
                (7, 4, 37, 23, 4),
                (7, 4, 39, 24, 3),
                (9, 2, 27, 18, 4),
                (9, 2, 29, 19, 3),
            ],
        )

    def test_observable_scalar(self):
        phase = E.translate(ROT[1])
        self.assertEqual(run(("S0", "H0") * 3), phase)
        self.assertNotIn((0, 0, 0), pareto.labels()[phase])
        self.assertIn((0, 0, 0), pareto.labels()[E])

    def test_unsupported(self):
        points = [(1, 4, 0, 0, 0), (4, 1, 0, 0, 0), (3, 3, 0, 0, 0)]
        self.assertIn("dominated_by", pareto.region(points[-1], points))

    def test_theta_and_integer(self):
        graphs = campaign.run()[0]["graphs"]
        self.assertEqual(graphs["raw_K9_K5"], "72/5")
        self.assertEqual(graphs["rounded_deletion"][9], 16)
        self.assertEqual(
            [
                (r["half"], r["shared_left"], r["exact"])
                for r in graphs["arms"].values()
            ],
            [("2", "4", 4), ("3", "4", 4), ("13/2", "8", 9)],
        )

    def test_heldout(self):
        rows = campaign.run()[0]["heldout"]
        self.assertEqual(len({r["seed"] for r in rows}), 12)
        for row in rows:
            m = row["methods"]
            for method in ("tree", "milp"):
                self.assertEqual(m[method]["price"], m["dp"]["price"])
            self.assertGreaterEqual(m["dp"]["price"], row["fusion"])
        self.assertEqual(sum(r["methods"]["beam4"]["excess"] == 0 for r in rows), 4)


class Application(unittest.TestCase):
    def test_terminal_abort(self):
        code = emit18.emit_sampler()
        answer = None
        measures = 0
        while True:
            try:
                op = code.send(answer)
            except StopIteration as done:
                self.assertIsNone(done.value)
                break
            answer = 0 if op[0] == "M" else None
            measures += int(answer == 0)
        self.assertEqual(measures, sampler18.Plan(17).tries)

    def test_transcript_duration(self):
        data = campaign.run()[1]
        r = data["wire_replay"]["optimized"]["counts"]
        duration = (
            116 * r["CX"] + 24 * (r["H"] + r["X"]) + 2660 * r["M"] + 1660 * r["Reset"]
        )
        self.assertEqual(
            duration,
            data["architectures"]["transcript"]["fez"]["optimized"]["vector"][-1],
        )

    def test_parity_library(self):
        parity.verify()
        self.assertEqual(len(parity.library()), 16)
        self.assertEqual(min(map(sum, parity.library())), 6)
        self.assertEqual(min(a + 4 * b + c for a, b, c in parity.library()), 8)
        word = list(parity.emit(parity.graph()[parity.GOAL][2, 2, 2]))
        word[0] = ("Tdg", 0)
        with self.assertRaises(AssertionError):
            parity.check_ccz(word)

    def test_bridges_and_remote(self):
        for d in range(1, 120):
            self.assertEqual(eco.check_bridge(d), max(1, 4 * d - 4))
        eco.check_remote()

    def test_adder_certificate(self):
        data = campaign.run()[1]
        for policy, record in data["adder_replay"].items():
            self.assertEqual(record["checked"], 289)
            self.assertEqual(
                record["vector"],
                data["architectures"]["adder"]["fez"][policy]["vector"],
            )
        self.assertEqual(
            data["adder_replay"]["optimized"]["physical_histogram"]["CX"], 8822
        )
        # Independent exact minimization of each price row from the saved group tables.
        row = data["architectures"]["adder"]["fez"]
        for p, opt in zip(data["prices"], row["grid"], strict=True):
            reconstructed = eco.dot(row["fixed_vector"], p)
            for m in row["menu"]:
                reconstructed += m["multiplicity"] * min(
                    eco.dot(x, p) for x in m["options"].values()
                )
            self.assertEqual(reconstructed, opt)

    def test_negative_controls(self):
        data = campaign.run()[1]
        row = data["architectures"]["adder"]["fez"]
        self.assertEqual(
            sum(
                s == eco.dot(p, row["gate"]["vector"])
                for s, p in zip(row["grid"], data["prices"], strict=True)
            ),
            6,
        )
        self.assertTrue(
            any(
                eco.dot(p, row["optimized"]["vector"])
                > eco.dot(p, row["gate"]["vector"])
                for p in data["prices"]
            )
        )
        self.assertLess(
            data["architectures"]["fusion"]["fez"]["optimized"]["base_score"],
            data["architectures"]["phase"]["fez"]["optimized"]["base_score"],
        )

    def test_phase_and_boundary(self):
        data = campaign.run()[1]
        cert = data["semantic"]
        self.assertEqual(
            (cert["padded"], cert["releases"], cert["probe_cases"]), (1024, 33132, 1700)
        )
        self.assertLessEqual(Fraction(cert["tv"]["joint_TV_upper"]), Fraction(1, 1000))
        self.assertEqual((cert["mirror_hard"], cert["mirror_mean"]), (5, "30989/7500"))
        self.assertEqual(cert["program_blocks"], 3883)
        self.assertEqual(
            data["architectures"]["transcript"]["fez"]["conventional"]["vector"][:2],
            (22227725, 9296430),
        )
        self.assertEqual(
            data["architectures"]["phase"]["split"]["optimized"]["vector"][3], 701556
        )
        self.assertEqual(len(sampler18.mirrors()), 17)
        self.assertEqual(
            len([k for k in data["architectures"] if k.startswith("row")]), 17
        )

    def test_hardware_files(self):
        import numpy as np
        from qiskit.circuit.library import CCXGate
        from qiskit.qasm3 import loads
        from qiskit.quantum_info import Operator, Statevector

        files = emit18.hardware()
        self.assertEqual(len(files), 20)
        for name, source in files.items():
            circuit = loads(source)
            self.assertTrue(
                set(circuit.count_ops()) <= {"x", "rz", "sx", "cz", "measure"}
            )
            if "kernel" in name:
                self.assertEqual(
                    circuit.count_ops()["cz"],
                    12 if name.startswith("conventional") else 8,
                )
                np.testing.assert_allclose(
                    Operator(circuit).data, Operator(CCXGate()).data, rtol=0, atol=1e-12
                )
            else:
                self.assertEqual(circuit.count_ops()["measure"], 3)
                if "kickback" in name:
                    expected = 7
                else:
                    x = int(name[-6])
                    expected = x ^ (4 if x & 3 == 3 else 0)
                state = Statevector.from_instruction(
                    circuit.remove_final_measurements(inplace=False)
                )
                self.assertAlmostEqual(abs(state.data[expected]) ** 2, 1)

    def test_reproduction(self):
        campaign.compare()
