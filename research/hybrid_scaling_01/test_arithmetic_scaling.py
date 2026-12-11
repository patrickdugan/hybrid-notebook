"""Independent emitted-gate and recurrence checks for HYBRID-SCALING-01."""
import random
import unittest

from arithmetic_scaling import (CURVES, Curve,
                                bridge_call_count, bennett_path, compile_oracle,
                                ccx_dependency_depth,
                                field_profile, native_replay, phase_resource_row,
                                point_profile, readout_profile)
from arithmetic import Gate


class ArithmeticScalingTests(unittest.TestCase):
    def test_formula_matches_emitted_operations_and_constant_specializations(self):
        for p in (3,5,7,11,15,19,31,61,127,251):
            jobs=[(op,None) for op in ("add","sub","mul","square","neg","copy")]
            jobs += [(op,c) for op in ("scale","offset") for c in (0,1,2,3,p-1,p+3)]
            for op,c in jobs:
                with self.subTest(p=p,operation=op,constant=c):
                    got=compile_oracle(op,p,c).resources()
                    prediction=field_profile(op,p,c)
                    for key in ("gates","scratch_qubits","total_qubits","gate_count"):
                        self.assertEqual(got[key],prediction[key])
            compile_oracle.cache_clear()

    def test_clean_native_action_and_arbitrary_xor_targets(self):
        rng=random.Random(120611)
        for p in (3,7,11,31):
            for op in ("add","sub","mul","square"):
                self.assertGreater(native_replay(compile_oracle(op,p),rng,exhaustive=p<=11),0)
        compile_oracle.cache_clear()

    def test_exact_multiplier_polynomial_heldout_widths(self):
        # Values follow directly from the loop counts, including inverse
        # cleanup. These widths exceed the original 3--5-bit curve fit.
        for n in (2,6,10,16,24):
            p=(1 << n)-1
            for op in ("mul","square"):
                got=compile_oracle(op,p).resources()
                self.assertEqual(got["gates"]["CCX"],96*n*n+56*n)
                self.assertEqual(got["scratch_qubits"],(5 if op=="mul" else 6)*n+3)
                compile_oracle.cache_clear()

    def test_ccx_dependency_depth_propagates_clifford_dependencies(self):
        # Disjoint Toffolis share a layer. A CX moves a predecessor dependency
        # onto the control of a later Toffoli despite having zero CCX weight.
        independent=(Gate((0,1),2),Gate((3,4),5))
        self.assertEqual(ccx_dependency_depth(independent,6),1)
        bridged=(Gate((0,1),2),Gate((2,),3),Gate((3,4),5),Gate((6,7),8))
        self.assertEqual(ccx_dependency_depth(bridged,9),2)
        self.assertEqual(ccx_dependency_depth((Gate((),0),Gate((0,),1)),2),0)
        self.assertEqual(ccx_dependency_depth((),0),0)
        for p in (3,7,31):
            for operation in ("add","sub","mul","square"):
                oracle=compile_oracle(operation,p)
                depth=ccx_dependency_depth(oracle.gates,oracle.width)
                self.assertGreater(depth,0)
                self.assertLessEqual(depth,sum(len(g.controls)==2 for g in oracle.gates))
                self.assertLessEqual(depth,oracle.resources()["asap_depth"])
        compile_oracle.cache_clear()

    def test_source_macro_composition_matches_native_allocations_and_gates(self):
        for curve in [*CURVES,Curve(31,1,23,(1,5),29)]:
            public=curve.multiply(3,curve.generator)
            for coordinates in (("X","Y","Z"),("Y","Z")):
                self.assertEqual(point_profile(curve,public,coordinates),
                                 point_profile(curve,public,coordinates,native=True))
            self.assertEqual(readout_profile(curve),readout_profile(curve,native=True))
        compile_oracle.cache_clear()

    def test_bennett_recurrence_and_legal_leaf_multiplicities(self):
        for length in range(1,130):
            path=bennett_path(length)
            self.assertEqual(len(path),bridge_call_count(length))
            live=set()
            for signed in path:
                node=abs(signed)
                self.assertTrue(node==1 or node-1 in live)
                if signed>0:
                    self.assertNotIn(node,live)
                    live.add(node)
                else:
                    self.assertIn(node,live)
                    live.remove(node)
            self.assertEqual(live,{length})
        for power in range(10):
            self.assertEqual(bridge_call_count(1<<power),3**power)

    def test_existing_polynomial_fallback_peaks(self):
        for curve,expected in zip([*CURVES,Curve(31,1,23,(1,5),29)],(94,94,136,167)):
            row=phase_resource_row(curve)
            self.assertEqual(row["peak_qubits"],expected)
            self.assertLessEqual(row["peak_qubits"],row["whole_arithmetic_peak_upper_bound"])
            self.assertTrue(row["cleanup_included"])

    def test_invalid_field_parameters(self):
        for p in (0,1,2,4):
            with self.assertRaises(ValueError):
                field_profile("mul",p)
        with self.assertRaises(ValueError):
            field_profile("scale",7)
        with self.assertRaises(ValueError):
            field_profile("unknown",7)


if __name__ == "__main__":
    unittest.main()
