"""Accounting controls that expose incompatible compositions and units."""
from fractions import Fraction
import unittest

from resource_model import (GOOGLE, LUO, TOY_DEPTH_RATIO, active_costs,
                            amortized_per_success, covered_factor,
                            historical_audit, point_addition_width_luo,
                            throughput_lower_bound, window_cost)


class ResourceAccountingTests(unittest.TestCase):
    def test_primary_source_arithmetic(self):
        self.assertEqual(window_cost(GOOGLE), 1_396_608)
        self.assertEqual(window_cost(LUO), 70_617_680)
        self.assertEqual(28 * window_cost(LUO), 1_977_295_040)
        self.assertEqual(point_addition_width_luo(256), 835)

    def test_online_vs_first_target(self):
        row = active_costs(GOOGLE)
        self.assertAlmostEqual(row["online_quantum_wall_seconds"], 20.94912)
        for fleet, multiplier in (("quantum_network", 13), ("classical_network", 37)):
            r = row["fleets"][fleet]
            self.assertAlmostEqual(r["online_active_qpu_seconds"], multiplier * 20.94912)
            self.assertGreater(r["counted_first_target_arithmetic_device_seconds"], r["online_active_qpu_seconds"])
            self.assertGreater(r["amortized_arithmetic_device_seconds_per_attempt"]["10"], r["amortized_arithmetic_device_seconds_per_attempt"]["1000"])
        self.assertAlmostEqual(row["fleets"]["quantum_network"]["counted_first_target_arithmetic_device_seconds"], 826.4736)

    def test_amdahl_endpoints_and_lookup_floor(self):
        self.assertEqual(covered_factor(TOY_DEPTH_RATIO, 0), 1)
        self.assertEqual(covered_factor(TOY_DEPTH_RATIO, 1), TOY_DEPTH_RATIO)
        self.assertEqual(window_cost(GOOGLE, arithmetic_ratio=0), 3*65536)
        full = active_costs(GOOGLE, arithmetic_ratio=TOY_DEPTH_RATIO, lookup_ratio=TOY_DEPTH_RATIO)
        pa = active_costs(GOOGLE, arithmetic_ratio=TOY_DEPTH_RATIO)
        self.assertGreater(pa["online_quantum_wall_seconds"], full["online_quantum_wall_seconds"])
        self.assertAlmostEqual(pa["online_quantum_wall_seconds"], 8.070951561733443)

    def test_luo_width_does_not_silently_carry_into_google(self):
        self.assertIsNone(active_costs(LUO)["combined_protocol_logical_qubits"])
        with self.assertRaises(ValueError): active_costs(LUO, window_bits=8)

    def test_dependency_and_factory_bottlenecks(self):
        args = dict(toffolis=1_000_000, nonclifford_dependency_layers=100_000,
                    reaction_seconds=0.00001, factory_toffolis_per_second=100_000)
        self.assertEqual(throughput_lower_bound(**args), 10)
        args["factory_toffolis_per_second"] = 2_000_000
        self.assertEqual(throughput_lower_bound(**args), 1)
        args["additional_serial_seconds"] = 0.25
        self.assertEqual(throughput_lower_bound(**args), 1.25)

    def test_retries_and_amortization(self):
        self.assertEqual(amortized_per_success(100, 1000, 10, .5), 400)
        with self.assertRaises(ValueError): amortized_per_success(100, 1000, 10, 0)
        with self.assertRaises(ValueError): covered_factor(.2, 1.01)

    def test_historical_measurement_scope(self):
        d = historical_audit()
        self.assertEqual([r["phase_saving_after_same_compiler_optimization"] for r in d["qpeak_rows"]], [7,7,5,6])
        self.assertEqual([r["old_compressed_peak"] for r in d["qpeak_rows"]], [219,207,314,389])
        self.assertEqual(d["qpeak_rows"][2]["initial_compressed_toffolis"], 990_330)
        self.assertFalse(d["transferable_toffoli_speedup_measured"])
        self.assertAlmostEqual(d["phase_linear_fit"]["unvalidated_prediction_at_256"], 8121.454545454545)


if __name__ == "__main__":
    unittest.main()
