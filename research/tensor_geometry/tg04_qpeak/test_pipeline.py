import unittest

from projective_phase import CURVES,Curve
from pipeline import prepare,compile_choices,execute,fourier_from_replay,retain_all,KINDS,problem_for,compiled_resources
from scheduler import PathProblem,polynomial_schedule


class PipelineTests(unittest.TestCase):
    def test_complete_native_oracles(self):
        curve=CURVES[0];public=curve.multiply(3,curve.generator)
        prepared=prepare(curve,public)
        for kind in KINDS:
            row=compile_choices(prepared,kind,frontier=False)["minimum_peak"]
            replay=execute(prepared,row)
            metric=fourier_from_replay(replay,curve,public,kind)
            self.assertLess(metric["maximum_residual"],2e-12)
            self.assertTrue(replay["clean_ancillas_verified"])

    def test_first_point_no_permanent_identity(self):
        curve=CURVES[1];prepared=prepare(curve,curve.generator)
        self.assertEqual(prepared["profiles"][0]["extra_qubits"],0)
        self.assertEqual(prepared["profiles"][0]["gates"].get("CCX",0),0)

    def test_matched_output_saving(self):
        curve=CURVES[0];public=curve.multiply(3,curve.generator)
        prepared=prepare(curve,public)
        point=compile_choices(prepared,"compressed",frontier=False)["minimum_peak"]
        phase=compile_choices(prepared,"legendre_product",frontier=False)["minimum_peak"]
        self.assertEqual(point["peak_qubits"]-phase["peak_qubits"],curve.p.bit_length()+1)
        old=retain_all(prepare(curve,public,"history"),"compressed")
        self.assertGreater(old["peak_qubits"],point["peak_qubits"])

    def test_five_bit_field_fixture(self):
        curve=Curve(31,1,23,(1,5),29)
        self.assertEqual(len(curve.points()),29)
        self.assertEqual(len(set(curve.subgroup())),29)
        prepared=prepare(curve,curve.multiply(3,curve.generator))
        row=compile_choices(prepared,"legendre_product",frontier=False)["minimum_peak"]
        replay=execute(prepared,row,[(0,0),(1,1),(28,28),(31,31),(0,17),(19,0)])
        self.assertEqual(replay["actual_peak_qubits"],row["peak_qubits"])

    def test_polynomial_fallback(self):
        for length in (1,2,3,8,10,32,64,128,512):
            p=PathProblem(length,3,2,tuple(5 for _ in range(length)),tuple(1 for _ in range(length)),7,0)
            result=polynomial_schedule(p)
            self.assertLessEqual(result["forward_toggles"],3**((length-1).bit_length()))
            self.assertLessEqual(result["peak_qubits"],2+3*(1+(length-1).bit_length())+7)

    def test_partial_tail_with_checkpoint_readout(self):
        curve=CURVES[0];public=curve.multiply(3,curve.generator)
        prepared=prepare(curve,public,"cfs")
        problem,dag,profile=problem_for(prepared,"legendre_product","checkpoint")
        row=compiled_resources(prepared,"legendre_product",polynomial_schedule(problem),dag,profile,"checkpoint")
        replay=execute(prepared,row)
        self.assertEqual(row["final_point_coordinates"],["Y","Z"])
        self.assertLess(fourier_from_replay(replay,curve,public,row["kind"])["maximum_residual"],2e-12)


if __name__=="__main__":unittest.main()
