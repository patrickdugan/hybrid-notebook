import unittest
from collections import Counter

from circuit import Circuit
from projective_phase import Curve
from readout_checkpoint import (
    bridge_call_count, bridge_depth, bridge_operation_counts, checkpoint_phase,
    checkpoint_readout_statistics, exponent_chain, power_bridge,
    profile_checkpoint_phase, run_checkpoint_readout_study,
)


class CheckpointReadoutTests(unittest.TestCase):
    def test_chain_matches_public_modular_power(self):
        for exponent in range(1, 100):
            steps = exponent_chain(exponent)
            self.assertLessEqual(len(steps), 2*exponent.bit_length()-2)
            for p in (7, 11, 31):
                for base in range(p):
                    value = base
                    for op in steps:
                        value = (value*value if op == "square" else value*base) % p
                    self.assertEqual(value, pow(base, exponent, p))

    def test_bridge_native_arbitrary_target_and_cleanup(self):
        p, n = 7, 3
        cases = [(base, target) for base in range(p) for target in range(1 << n)]
        for exponent in (1, 2, 3, 5, 15):
            circuit = Circuit(len(cases))
            base = circuit.allocate(n, "base")
            endpoint = circuit.allocate(n, "target")
            circuit.set_input(base, [a for a, _ in cases])
            circuit.set_input(endpoint, [t for _, t in cases])
            initial_live = set(circuit.live)
            steps = exponent_chain(exponent)
            power_bridge(circuit, p, base, base, endpoint, steps)
            self.assertEqual(circuit.read(endpoint), [t ^ pow(a, exponent, p) for a, t in cases])
            self.assertEqual(circuit.read(base), [a for a, _ in cases])
            self.assertEqual(circuit.live, initial_live)
            power_bridge(circuit, p, base, base, endpoint, steps)
            self.assertEqual(circuit.read(endpoint), [t for _, t in cases])
            self.assertEqual(circuit.live, initial_live)
            self.assertTrue(all(value == 0 for w, value in enumerate(circuit.values) if w not in initial_live))

    def test_bridge_segment_with_independent_source(self):
        p, n = 7, 3
        cases = [(a, s) for a in range(p) for s in range(p)]
        circuit = Circuit(len(cases))
        base = circuit.allocate(n, "base")
        source = circuit.allocate(n, "source")
        target = circuit.allocate(n, "target")
        circuit.set_input(base, [a for a, _ in cases])
        circuit.set_input(source, [s for _, s in cases])
        steps = ("square", "mul", "square", "mul", "square")
        power_bridge(circuit, p, base, source, target, steps, start=1, length=3)
        expected = [(((s*a) % p)**2*a) % p for a, s in cases]
        self.assertEqual(circuit.read(target), expected)
        self.assertEqual(circuit.read(base), [a for a, _ in cases])
        self.assertEqual(circuit.read(source), [s for _, s in cases])

    def test_all_native_phase_gauges_and_resource_replay(self):
        receipt = run_checkpoint_readout_study()
        self.assertEqual(receipt["status"], "PASS")
        self.assertEqual(receipt["native_phase_basis_cases"], 2368)
        self.assertEqual(len(receipt["rows"]), 8)
        for row in receipt["rows"]:
            self.assertEqual(row["output_qubits"], 0)
            self.assertLessEqual(row["peak_qubits"], row["schedule"]["peak_qubits_upper_bound_including_point"])
            self.assertGreater(row["gates"]["CCX"], 0)

    def test_polynomial_recurrence_and_logarithmic_checkpoint_bound(self):
        for length in range(1, 513):
            calls = bridge_call_count(length)
            depth = bridge_depth(length)
            self.assertLessEqual(calls, 3**depth)
            self.assertEqual(depth, (length-1).bit_length())
            counts = bridge_operation_counts(("square",)*length)
            self.assertEqual(counts, {"square": calls})
        for bits in (8, 16, 32, 64, 128, 256):
            # Schedule shape only; primality does not enter this public
            # chain-length and live-register upper-bound calculation.
            p = (1 << bits)-1
            for kind in ("legendre_product", "legendre_split"):
                row = checkpoint_readout_statistics(p, kind)
                self.assertLessEqual(row["chain_length"], 2*bits-2)
                self.assertLessEqual(row["midpoint_checkpoint_registers"], (2*bits-2).bit_length())
                self.assertEqual(sum(row["complete_readout_field_call_counts"].values()), row["complete_readout_field_calls"])

    def test_profile_counts_exact_field_calls(self):
        from circuit import oracle_counts
        for p in (7, 11, 31):
            for kind in ("legendre_product", "legendre_split"):
                curve = Curve(p, 0, 1, (0, 1), 3)  # profile needs only p
                profile = profile_checkpoint_phase(curve, kind)
                expected = Counter()
                for op, multiplicity in profile["schedule"]["complete_readout_field_call_counts"].items():
                    counts = oracle_counts(op, p)
                    expected.update({name: multiplicity*count for name, count in counts.items()})
                actual = profile["gates"]
                if kind == "legendre_product":
                    self.assertEqual({name: actual.get(name, 0) for name in ("X", "CX", "CCX")},
                                     {name: expected.get(name, 0) for name in ("X", "CX", "CCX")})
                    self.assertEqual(actual["Z"], 1)
                else:
                    # Guard correction has negative Z controls and a
                    # decomposed n+1-wire phase pattern.
                    n = p.bit_length()
                    self.assertEqual(actual["X"], expected["X"]+2*n)
                    self.assertEqual(actual["CCX"], expected["CCX"]+2*(n-1))
                    self.assertEqual(actual["CX"], expected["CX"])
                    self.assertEqual(actual["Z"], 2)
                    self.assertEqual(actual["CZ"], 1)

    def test_invalid_readout_contract_is_rejected(self):
        circuit = Circuit()
        point = tuple(circuit.allocate(3, label) for label in ("X", "Y", "Z"))
        with self.assertRaises(ValueError):
            checkpoint_phase(circuit, Curve(5, 0, 1, (0, 1), 3), point, "legendre_product")
        with self.assertRaises(ValueError):
            checkpoint_phase(circuit, Curve(7, 0, 1, (0, 1), 3), point, "affine")
        with self.assertRaises(ValueError):
            exponent_chain(0)
        with self.assertRaises(ValueError):
            power_bridge(circuit, 7, point[0], point[0], point[0], ("square",))


if __name__ == "__main__":
    unittest.main()
