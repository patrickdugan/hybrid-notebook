"""Unit tests for Gate G1 independent RAM interpreter and witness verifier."""
from __future__ import annotations

import unittest

import g1_run
import ram_interpreter as ri
import ram_verifier as rv


class TestGateG1RAM(unittest.TestCase):
    def test_full_g1_suite(self) -> None:
        res = g1_run.run_g1_suite()
        self.assertEqual(res["status"], "PASS")
        self.assertEqual(res["preflight_cross_check"]["signed_sum"], -2)
        self.assertGreaterEqual(res["mutation_controls_rejected"], 22)

    def test_verifier_independent_of_interpreter_module(self) -> None:
        # Structural check: ram_verifier must not import ram_interpreter
        self.assertNotIn("ram_interpreter", rv.__dict__)

    def test_bitonic_sort_all_sizes_0_to_65(self) -> None:
        for n in range(66):
            rows = [
                {"a": (i * 17 + n * 13) % 11, "t": i, "k": "r", "before": 0, "after": 0}
                for i in range(n)
            ]
            rows.reverse()
            srows, comps, pn = rv.bitonic_sort_records(rows, 256)
            expected = sorted(rows, key=lambda x: (x["a"], x["t"]))
            self.assertEqual(srows, expected)
            lg = pn.bit_length() - 1
            self.assertEqual(comps, pn * lg * (lg + 1) // 4)

    def test_read_only_input_preserved_and_protected(self) -> None:
        prog = [ri.OP_SET, 8, 5, 0, ri.OP_HALT, 1, 0, 0]
        # Address 8 is a read-only input -> write must be rejected by both
        d = ri.direct_execute(prog, 3, ro_inputs={8: 42})
        self.assertFalse(d.legal)
        with self.assertRaises(ValueError):
            ri.produce_witness_trace(prog, 3, ro_inputs={8: 42})


if __name__ == "__main__":
    unittest.main()
