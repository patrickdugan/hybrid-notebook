import itertools
import unittest
from fractions import Fraction as F

import bounds


class ExactBoundTests(unittest.TestCase):
    def test_source_and_task_frontiers_differ(self):
        self.assertEqual(bounds.flat_source_fidelity_upper(7, 3, 3), F(3, 7))
        self.assertEqual(bounds.relation_retention_optimum(7, 3, 3), 1)
        self.assertEqual(bounds.registered_ratio_optimum(7, 3, 3), F(6, 7))

    def test_character_partition_preserves_the_relation(self):
        row = bounds.character_partition_ledger(7, 3)
        self.assertEqual(row["sizes"], [3, 3, 1])
        self.assertEqual(row["outcomes"], 3)
        self.assertEqual(row["entanglement_fidelity"], F(19, 49))
        self.assertEqual(row["relation_retention"], 1)

    def test_high_source_fidelity_requires_flat_source_width(self):
        self.assertEqual(bounds.minimum_flat_preservation_qubits(2**256, F(99, 100)), 256)
        self.assertEqual(bounds.minimum_flat_preservation_qubits(2**256, F(1, 2)), 255)
        self.assertEqual(bounds.minimum_flat_preservation_qubits(7, F(3, 7)), 2)

    def test_hash_collision_and_phase_formulas(self):
        bits = [0, 0, 0, 1, 1, 1, 1]
        self.assertEqual(bounds.hashed_oracle_success(bits), F(24, 49))
        self.assertEqual(bounds.phase_hash_success(bits), F(48, 49))
        self.assertEqual(bounds.hashed_oracle_success(range(7)), F(6, 7))
        self.assertEqual(bounds.hashed_oracle_success([0] * 7), 0)

    def test_linear_mask_average_includes_zero_mask(self):
        encoding = [1, 3, 4, 6, 7]
        comp = phase = F(0)
        for mask in range(8):
            bits = [(mask & code).bit_count() % 2 for code in encoding]
            comp += bounds.hashed_oracle_success(bits) / 8
            phase += bounds.phase_hash_success(bits) / 8
        self.assertEqual(comp, F(2, 5))
        self.assertEqual(phase, F(4, 5))

    def test_prime_shift_has_only_trivial_binary_quotients(self):
        for q in (3, 5, 7):
            accepted = [bits for bits in itertools.product((0, 1), repeat=q)
                        if bounds.shift_compatible_labels(bits)]
            self.assertEqual(accepted, [(0,) * q, (1,) * q])
        self.assertTrue(bounds.shift_compatible_labels([0, 1] * 3))
        self.assertFalse(bounds.shift_compatible_labels([0, 0, 1, 1, 1]))

    def test_finite_order_window_schmidt_bound(self):
        self.assertEqual(bounds.order_finding_source_upper(32, 7, 3), F(15, 32))
        self.assertEqual(bounds.order_finding_source_upper(35, 7, 3), F(3, 7))
        self.assertEqual(bounds.order_finding_source_upper(4, 7, 3), F(3, 4))

    def test_input_contract(self):
        with self.assertRaises(ValueError):
            bounds.flat_source_fidelity_upper(7, 0, 1)
        with self.assertRaises(ValueError):
            bounds.minimum_flat_preservation_qubits(7, 0)
        with self.assertRaises(ValueError):
            bounds.phase_hash_success([0, 2])


if __name__ == "__main__":
    unittest.main()
