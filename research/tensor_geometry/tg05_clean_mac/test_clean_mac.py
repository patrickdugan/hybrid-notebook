"""Focused contract and integration tests. study.py runs the full census."""
import unittest

from clean_mac import compile_mac, apply_translation
from check_mac import check
from candidate import AuditCircuit, check_canonical, cfs, fused_policy, pipeline
from arithmetic import apply_gates, compile_oracle
from circuit import Circuit
from study import DISPLAY, fixed_row, NATIVE
from itertools import product
import json


class MacTests(unittest.TestCase):
    def test_exhaustive_11(self):
        row = check(compile_mac(11), list(product(range(11), repeat=3)))
        self.assertEqual((row["cases"], row["scratch"], row["gates"]["CCX"]), (1331, 23, 1860))

    def test_public_constants(self):
        for c in range(-11, 12):
            op = compile_mac(11, c)
            self.assertEqual(op, compile_mac(11, c % 11))
            check(op, list(product(range(11), repeat=2)))
        self.assertFalse(compile_mac(11, 0).gates)
        self.assertEqual(compile_mac(11, -1).gates, compile_mac(11, 1).gates[::-1])

    def test_smallest_width(self):
        self.assertEqual(len(compile_mac(3).scratch), 14)
        check(compile_mac(3), list(product(range(3), repeat=3)))
        for p in (5, 7):
            self.assertEqual(len(compile_mac(p).scratch), 18)
            check(compile_mac(p), list(product(range(p), repeat=3)))

    def test_bad_modulus(self):
        for p in (-1, 0, 1, 2, 4):
            with self.assertRaises(ValueError):
                compile_mac(p)

    def test_general_width_and_pool(self):
        for p in (5, 7, 11, 19, 31, 61, 127, 251):
            n = p.bit_length()
            for coef in (None, 2, 3, p-2):
                op = compile_mac(p, coef)
                self.assertLessEqual(len(op.scratch), 5*n+3)
                self.assertEqual(len(set(op.adder_pool)), n+5)
                self.assertTrue(set(op.adder_pool).isdisjoint((*op.product, *op.quotient)))
                self.assertTrue(set(op.adder_pool) <= set(op.scratch))

    def test_noncanonical_round_trip_only(self):
        for op in (compile_mac(5), compile_mac(5, 2)):
            for state in (17, (1 << len(op.labels)) - 1, 0x544):
                self.assertEqual(apply_gates(apply_gates(state, op.gates), op.sequence(True)), state)

    def test_remap_rejects_aliases_including_identity(self):
        c = Circuit(1)
        a, b, t = [c.allocate(4, "port") for _ in range(3)]
        for args, out in (((a, a), t), ((a, b), a), ((a, b), (*b[:1], *t[1:])),
                          ((a, b), t[:3]), ((a, b), (0, 1, 2, 100)), ((a,), t)):
            with self.assertRaises(ValueError):
                apply_translation(c, compile_mac(11), args, out)
        with self.assertRaises(ValueError):
            apply_translation(c, compile_mac(11, 0), [a], a)
        with self.assertRaises(ValueError):
            compile_mac(11).layout((a, b), t, tuple(range(11, 34)))
        self.assertEqual(c.live, set(range(12)))
        self.assertFalse(c.gates)

    def test_noncontiguous_equal_operands_and_spectators(self):
        c = Circuit(2)
        reg = c.allocate(13, "ports")
        a, b, t = (reg[i:12:3] for i in range(3))
        for r in (a, b):
            c.set_input(r, [10, 7])
        c.set_input(t, [9, 8])
        c.set_input(reg[-1:], [1, 1])
        start = c.values[:]
        apply_translation(c, compile_mac(11), [a, b], t)
        self.assertEqual(c.read(t), [10, 2])
        self.assertEqual(c.read(reg[-1:]), [1, 1])
        apply_translation(c, compile_mac(11), [a, b], t, True)
        self.assertEqual(c.values, start + [0]*23)

    def test_binary_xor_target_stays_unrestricted(self):
        c = AuditCircuit(1)
        a, b, t = [c.allocate(4, "port") for _ in range(3)]
        for reg, v in zip((a, b, t), (4, 5, 15)):
            c.set_input(reg, [v])
        c.oracle("mul", 11, [a, b], t)
        self.assertEqual(c.read(t), [15 ^ 9])
        self.assertEqual(compile_oracle("mul", 11).scratch_qubits, 23)

    def test_canonical_guard(self):
        c = AuditCircuit(3)
        r = c.allocate(4, "port")
        for i in range(16):
            c.set_input(r, [10, i, 0])
            if i >= 11:
                with self.assertRaises(AssertionError):
                    check_canonical(c, r, 11)
            else:
                check_canonical(c, r, 11)


class PolicyTests(unittest.TestCase):
    def test_baseline_restored_even_on_exception(self):
        original = cfs._execute_update
        with self.assertRaises(RuntimeError):
            with fused_policy():
                self.assertIsNot(cfs._execute_update, original)
                raise RuntimeError("test rollback")
        self.assertIs(cfs._execute_update, original)
        self.assertIs(pipeline.Circuit, Circuit)
        self.assertEqual(cfs.macro_profile(DISPLAY, DISPLAY.generator)["extra_qubits"], 70)

    def test_fixed_display_and_trace(self):
        case = next(x for x in json.loads(NATIVE.read_bytes())["examples"] if x["curve"]["q"] == 17)
        original = case["optimized_readouts"]["legendre_product"]["schedule"]
        with fused_policy(trace=True) as observed:
            prepared = pipeline.prepare(DISPLAY, tuple(case["public_key"]), "cfs")
            row = fixed_row(prepared, original)
            replay = pipeline.execute(prepared, row)
            self.assertEqual((replay["actual_peak_qubits"], replay["gates"]["CCX"]), (124, 1260680))
            self.assertEqual(replay["binary_scalar_pairs"], 1024)
            self.assertEqual(observed[0].live, set(range(10)))
            self.assertEqual(len(observed[0].peak_layouts), 240)
            for layout in observed[0].peak_layouts:
                self.assertEqual(sorted(w for _, reg in layout["registers"] for w in reg), list(range(124)))


if __name__ == "__main__":
    unittest.main()
