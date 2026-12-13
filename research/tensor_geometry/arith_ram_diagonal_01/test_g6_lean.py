"""Unit tests for Gate G6 Lean 4.35.0 formal companion and axiom audit."""
from __future__ import annotations

import unittest

import g6_lean_audit as g6


class TestGateG6Lean(unittest.TestCase):
    def test_static_audit(self) -> None:
        res = g6.run_g6_audit(run_lean=False)
        self.assertEqual(res["status"], "PASS")
        self.assertEqual(res["theorems_verified"], 26)
        self.assertTrue(set(res["distinct_axioms_used"]) <= {"propext", "Quot.sound"})

    def test_live_lean_kernel_check(self) -> None:
        if g6.find_lean_executable() is None:
            self.skipTest("Lean 4.35.0 binary not installed on this host")
        res = g6.run_g6_audit(run_lean=True)
        self.assertTrue(res["compiler"]["kernel_verified"])
        self.assertEqual(res["theorems_verified"], 26)


if __name__ == "__main__":
    unittest.main()
