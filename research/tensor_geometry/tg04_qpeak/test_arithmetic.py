"""Gate-level checks against independent integer arithmetic."""

import random
import unittest

from arithmetic import (Gate, apply_gates, apply_gates_batch, compile_oracle, read_register,
                        remap_oracle, ripple_add, verification_suite,
                        with_control, write_register)


class ReversibleArithmeticTests(unittest.TestCase):
    def test_ripple_adder_complete_small_domains(self):
        for n in range(1, 5):
            a, b = tuple(range(n)), tuple(range(n, 2 * n))
            carry, overflow = 2 * n, 2 * n + 1
            gates = ripple_add(a, b, carry, overflow)
            for x in range(1 << n):
                for y in range(1 << n):
                    for old_overflow in (0, 1):
                        state = x | (y << n) | (old_overflow << overflow)
                        actual = apply_gates(state, gates)
                        self.assertEqual(read_register(actual, a), x)
                        self.assertEqual(read_register(actual, b), (x + y) % (1 << n))
                        self.assertEqual(actual >> carry & 1, 0)
                        self.assertEqual(actual >> overflow & 1,
                                         old_overflow ^ ((x + y) >> n))

    def test_controlled_add_and_clean_c3x_scratch(self):
        for n in (1, 2, 3):
            a, b = tuple(range(n)), tuple(range(n, 2 * n))
            carry, control, scratch = 2 * n, 2 * n + 1, 2 * n + 2
            gates = with_control(ripple_add(a, b, carry), control, scratch)
            for x in range(1 << n):
                for y in range(1 << n):
                    for c in (0, 1):
                        actual = apply_gates(x | (y << n) | (c << control), gates)
                        self.assertEqual(read_register(actual, a), x)
                        self.assertEqual(read_register(actual, b), (y + c * x) % (1 << n))
                        self.assertEqual(actual >> control & 1, c)
                        self.assertEqual(actual >> carry & 1, 0)
                        self.assertEqual(actual >> scratch & 1, 0)

    def test_all_small_field_arithmetic_and_eight_bit_samples(self):
        receipt = verification_suite()
        self.assertEqual(receipt["status"], "PASS")
        self.assertGreater(receipt["native_basis_checks"], 1000)
        self.assertEqual(receipt["largest_field_bits"], 8)

    def test_arbitrary_target_and_involution(self):
        oracle = compile_oracle("mul", 5)
        for a in range(5):
            for b in range(5):
                for target in range(8):
                    state = oracle.initial_state((a, b), target)
                    final = apply_gates(state, oracle.gates)
                    self.assertEqual(read_register(final, oracle.target), target ^ ((a * b) % 5))
                    self.assertEqual(apply_gates(final, oracle.gates), state)

    def test_wire_remapping_and_spectator_preservation(self):
        oracle = compile_oracle("mul", 7)
        offset = 5
        mapping = [i + offset for i in range(oracle.width)]
        inputs = [tuple(mapping[i] for i in reg) for reg in oracle.inputs]
        target = tuple(mapping[i] for i in oracle.target)
        scratch = tuple(mapping[i] for i in oracle.scratch)
        gates = remap_oracle(oracle, inputs, target, scratch)
        for a, b, t in ((0, 6, 3), (1, 5, 7), (6, 6, 5), (3, 4, 0)):
            initial = (oracle.initial_state((a, b), t) << offset) | 0b10101
            final = apply_gates(initial, gates)
            self.assertEqual(final & 31, 0b10101)
            self.assertEqual(read_register(final, target), t ^ ((a * b) % 7))
            self.assertTrue(all(not (final >> w & 1) for w in scratch))

    def test_aliased_square_and_public_constant(self):
        for p in (5, 11, 19):
            square = compile_oracle("square", p)
            for a in range(p):
                self.assertEqual(square.run((a,), 1), (1 ^ (a * a % p), True))
            for constant in (0, 1, 2, p - 1, p + 2):
                scale = compile_oracle("scale", p, constant)
                offset = compile_oracle("offset", p, constant)
                for a in range(p):
                    self.assertEqual(scale.run((a,), 2), (2 ^ (a * constant % p), True))
                    self.assertEqual(offset.run((a,), 2), (2 ^ ((a + constant) % p), True))

    def test_all_public_constants_and_tight_product_width(self):
        for p in (5, 7, 11, 19, 31):
            n = p.bit_length()
            for c in range(p):
                scale = compile_oracle("scale", p, c)
                offset = compile_oracle("offset", p, c)
                cases = [scale.initial_state((a,), a % (1 << n)) for a in range(p)]
                actual = apply_gates_batch(cases, scale.gates, scale.width)
                for a, final in enumerate(actual):
                    self.assertEqual(read_register(final, scale.target), a ^ (a * c % p))
                    self.assertEqual(read_register(final, scale.inputs[0]), a)
                    self.assertTrue(all(not (final >> w & 1) for w in scale.scratch))
                    self.assertEqual(offset.run((a,), 0), ((a + c) % p, True))
                if c in (0, 1):
                    self.assertEqual(scale.scratch_qubits, 0)
                elif c == p - 1:
                    self.assertEqual(scale.scratch_qubits, 2 * n + 6)
                else:
                    width = max(n, ((p - 1) * c).bit_length())
                    self.assertEqual(scale.scratch_qubits, 3 * width - n + 3)

    def test_bit_sliced_basis_replay_agrees_with_scalar_replay(self):
        oracle = compile_oracle("sub", 7)
        cases = [oracle.initial_state((a, b), (a + b) % 8)
                 for a in range(7) for b in range(7)]
        self.assertEqual(apply_gates_batch(cases, oracle.gates, oracle.width),
                         [apply_gates(state, oracle.gates) for state in cases])

    def test_explicit_workspace_counts(self):
        for p in (3, 5, 11, 31, 61, 127, 251):
            n = p.bit_length()
            for op in ("add", "sub", "neg"):
                self.assertEqual(compile_oracle(op, p).scratch_qubits, 2 * n + 6)
            self.assertEqual(compile_oracle("mul", p).scratch_qubits, 5 * n + 3)
            self.assertEqual(compile_oracle("square", p).scratch_qubits, 6 * n + 3)
            self.assertEqual(compile_oracle("offset", p, 1).scratch_qubits, 2 * n + 6)

    def test_invalid_gate_or_alias_is_rejected(self):
        with self.assertRaises(ValueError): Gate((0, 0), 1)
        with self.assertRaises(ValueError): Gate((0, 1, 2), 3)
        with self.assertRaises(ValueError): ripple_add((0, 1), (1, 2), 3)
        with self.assertRaises(ValueError): with_control((Gate((0, 1), 2),), 0, 3)
        oracle = compile_oracle("mul", 7)
        with self.assertRaises(ValueError):
            remap_oracle(oracle, (oracle.inputs[0], oracle.inputs[0]),
                         oracle.target, oracle.scratch)


if __name__ == "__main__":
    unittest.main()
