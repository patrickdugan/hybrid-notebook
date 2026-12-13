"""Unit tests for Gate G7 matched-interface verifiable RAM compilation experiment."""
from __future__ import annotations

import unittest

import g7_verifiable_ram as g7


class TestGateG7VerifiableRAM(unittest.TestCase):
    def test_benes_routing_exact_all_small_perms(self) -> None:
        import itertools
        for perm in itertools.permutations(range(4)):
            layers = g7.benes_route(list(perm))
            items = [{"id": i} for i in range(4)]
            out = g7.benes_apply(items, layers)
            for i, dest in enumerate(perm):
                self.assertEqual(out[dest]["id"], i)

    def test_benes_multiplicity_counterexample(self) -> None:
        ce = g7.verify_benes_multiplicity_counterexample()
        self.assertTrue(ce["breaks_unique_witness_multiplicity"])
        self.assertEqual(ce["distinct_settings_realizing_identity"], 4)

    def test_matched_interface_small_n_honest_and_tamper(self) -> None:
        _, ro_end, rows, init_mem = g7.generate_matched_ram_trace(64)
        ok_bit, comps, _, _ = g7.prove_and_verify_bitonic(init_mem, rows, ro_end)
        ok_ben, _, _, _ = g7.prove_and_verify_benes(init_mem, rows, ro_end)
        ok_gp, _, _ = g7.prove_and_verify_grand_product(init_mem, rows, ro_end)
        ok_mk, _, _, _, _ = g7.prove_and_verify_merkle(init_mem, rows, ro_end)
        self.assertTrue(ok_bit and ok_ben and ok_gp and ok_mk)
        self.assertEqual(comps, 672)


if __name__ == "__main__":
    unittest.main()
