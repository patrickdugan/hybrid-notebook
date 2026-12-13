"""Unit tests for Gate G2 exact trivalent signed tensor compiler."""
from __future__ import annotations

import unittest

import g2_run
import ram_interpreter as ri
import trivalent_compiler as tc


class TestGateG2Compiler(unittest.TestCase):
    def test_primitive_bruteforce(self) -> None:
        checks = g2_run.verify_primitive_bruteforce()
        self.assertEqual(len(checks), 4)
        for c in checks:
            self.assertTrue(c.get("bruteforce_exact_match", c.get("exact_match")))

    def test_strict_trivalent_invariants_and_cancellation(self) -> None:
        prog = [ri.OP_GUESS, 12, 1, 0, ri.OP_SIGN, 12, 0, 0]
        net, stats = tc.compile_tiny_ram_verifier(prog, cap=2, word_bits=4)
        self.assertLessEqual(stats["max_arity"], 3)
        self.assertEqual(stats["bitonic_comparators"], 80)  # 16*4*5/4
        self.assertEqual(net.contract_exact({}), 0)  # +1 + (-1) = 0

    def test_unconstrained_aux_doubles_and_pin_restores(self) -> None:
        prog = [ri.OP_GUESS, 12, 2, 0, ri.OP_SIGN, 12, 0, 0]  # g=0->+1, g=1,2,3->-1 => -2
        n_ok, _ = tc.compile_tiny_ram_verifier(prog, cap=2, word_bits=4)
        n_dup, _ = tc.compile_tiny_ram_verifier(
            prog, cap=2, word_bits=4, inject_unconstrained_aux_bit=True, pin_aux_bit=False
        )
        n_fix, _ = tc.compile_tiny_ram_verifier(
            prog, cap=2, word_bits=4, inject_unconstrained_aux_bit=True, pin_aux_bit=True
        )
        self.assertEqual(n_ok.contract_exact({}), -2)
        self.assertEqual(n_dup.contract_exact({}), -4)
        self.assertEqual(n_fix.contract_exact({}), -2)

    def test_asymmetric_aux_destroys_cancellation(self) -> None:
        prog = [ri.OP_GUESS, 12, 1, 0, ri.OP_SIGN, 12, 0, 0]  # +1 + (-1) = 0
        n_ok, _ = tc.compile_tiny_ram_verifier(prog, cap=2, word_bits=4)
        n_asym, _ = tc.compile_tiny_ram_verifier(
            prog, cap=2, word_bits=4, inject_asymmetric_aux_bit=True
        )
        self.assertEqual(n_ok.contract_exact({}), 0)
        self.assertEqual(n_asym.contract_exact({}), 1)  # 2*(+1) + (-1) = +1


if __name__ == "__main__":
    unittest.main()
