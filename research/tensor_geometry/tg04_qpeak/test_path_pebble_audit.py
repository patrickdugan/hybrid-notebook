import unittest

from path_pebble_audit import audit, exact_path, optimal_oracle_path, replay


class PathPebbleControlTests(unittest.TestCase):
    def test_exact_reachability_matches_path_memory_walls(self):
        result = audit(13)
        self.assertEqual(result["checked_lengths"], 13)
        self.assertEqual(result["phase_roundtrips_verified"], 13)

    def test_apex_and_clean_endpoint_are_different_contracts(self):
        result = exact_path(3)
        self.assertEqual(result["apex"]["peak_qubits"], 2)
        self.assertEqual(result["clean_endpoint"]["peak_qubits"], 3)
        self.assertNotEqual(result["apex"]["state"], 1 << 2)

    def test_field_registers_and_arithmetic_scratch_are_charged(self):
        result = exact_path(7, [9] * 7, [5] * 7, base_qubits=8)
        self.assertEqual(result["apex"]["peak_qubits"], 8 + 3 * 9 + 5)
        self.assertEqual(result["clean_endpoint"]["peak_qubits"], 8 + 4 * 9 + 5)

    def test_cleanup_requires_predecessor(self):
        with self.assertRaisesRegex(ValueError, "predecessor absent"):
            replay(3, [1, 2, 1, 2])

    def test_nonuniform_schedule_witness_is_reversible(self):
        result = exact_path(6, [2, 7, 3, 5, 2, 11], [1, 3, 0, 2, 1, 4], 13)
        moves = result["apex"]["moves"]
        check = replay(6, moves + list(reversed(moves)), result["weights"], result["scratch"], 13)
        self.assertEqual(check["final_state"], 0)
        self.assertEqual(check["peak_qubits"], result["apex"]["peak_qubits"])

    def test_retained_output_changes_cleanup_budget(self):
        result = optimal_oracle_path(7, output_qubits=1, readout_extra=1)
        self.assertEqual(result["peak_qubits"], 4)
        self.assertLessEqual(result["gate_sum"], result["best_symmetric_gate_sum"])
        self.assertEqual(result["return_peak"], 4)

    def test_phase_shortest_paths_have_symmetric_optimum(self):
        result = optimal_oracle_path(8, [3] * 8, [1, 2, 3, 1, 4, 2, 1, 3],
                                     base_qubits=11, readout_extra=4,
                                     gate_costs=[19, 22, 15, 35, 18, 25, 14, 29])
        self.assertEqual(result["gate_sum"], result["best_symmetric_gate_sum"])


if __name__ == "__main__":
    unittest.main()
