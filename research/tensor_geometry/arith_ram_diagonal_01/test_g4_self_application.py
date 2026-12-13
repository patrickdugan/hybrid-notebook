"""Unit tests for Gate G4 self-application, two-copy messages, and selector identity."""
from __future__ import annotations

import unittest

import g4_self_application as g4


class TestGateG4SelfApplication(unittest.TestCase):
    def test_full_g4_suite(self) -> None:
        res = g4.run_g4_suite()
        self.assertEqual(res["status"], "PASS")
        self.assertTrue(res["honest_self_application_eval"]["Z_minus_F_true_equals_I"])
        self.assertFalse(res["negative_controls"]["deduplicating_repeated_pins_breaks_identity"]["Z_minus_F_true_equals_I"])
        self.assertFalse(res["negative_controls"]["substituted_code_rejected"]["accepted"])
        self.assertFalse(res["negative_controls"]["malformed_program_padding_rejected"]["accepted"])
        self.assertEqual(res["executable_ram_self_initializer"]["honest_verifier_sign"], 1)


if __name__ == "__main__":
    unittest.main()
