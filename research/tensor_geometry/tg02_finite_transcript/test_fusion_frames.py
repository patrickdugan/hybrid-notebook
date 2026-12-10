import copy
import unittest

import numpy as np
import sympy as sp

import fusion_frames as f


class FusionFrameTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.chain = f.construction_chain(4)

    def test_exact_seven_dimensional_noncommuting_certificate(self):
        frame = self.chain[4]
        audit = f.exact_audit(frame)
        self.assertEqual((audit['rank'], audit['quantum_dimension'], audit['outcomes']), (7, 3, 4))
        self.assertEqual(audit['weights'], ['7/12']*4)
        self.assertEqual(audit['noncommuting_projector_pairs'], 6)
        self.assertEqual(audit['operator_schmidt_rank'], 36)

    def test_spatial_complement_has_full_operator_rank(self):
        audit = f.exact_audit(self.chain[5])
        self.assertEqual((audit['rank'], audit['quantum_dimension']), (7, 4))
        self.assertEqual(audit['operator_schmidt_rank'], 49)
        self.assertEqual(audit['squared_fidelity'], '4/7')

    def test_reference_is_preserved_for_nonuniform_inputs(self):
        frame = self.chain[4]
        channel = f.euclidean_channel(frame)
        p = np.array([1, 2, 3, 5, 8, 13, 21], dtype=float); p /= p.sum()
        psi = np.diag(np.sqrt(p)).reshape(-1)
        output = np.zeros((49, 49))
        for operator in channel['kraus']:
            state = np.kron(np.eye(7), operator) @ psi
            output += np.outer(state, state)
        marginal = np.trace(output.reshape(7, 7, 7, 7), axis1=1, axis2=3)
        np.testing.assert_allclose(marginal, np.diag(p), atol=2e-13, rtol=0)
        self.assertGreaterEqual(np.linalg.eigvalsh(output).min(), -2e-13)

    def test_high_fidelity_lift_uses_two_qubits_and_two_classical_bits(self):
        result = f.high_fidelity_lift(self.chain[4])
        self.assertEqual((result['source_rank'], result['quantum_dimension']), (8, 4))
        self.assertEqual((result['quantum_qubits'], result['fixed_classical_bits']), (2, 2))
        self.assertLess(result['unassisted_squared_fidelity'], .99)
        self.assertGreater(result['dense_fidelity'], .99)
        self.assertAlmostEqual(result['dense_fidelity'], (0.99+0.01*np.sqrt(3/7))**2, places=13)

    def test_corrupted_weight_fails_exact_certificate(self):
        frame = copy.deepcopy(self.chain[4])
        frame['weights'][0] += sp.Rational(1, 100)
        with self.assertRaises(AssertionError):
            f.exact_audit(frame)

    def test_indefinite_metric_fails_before_numerical_replay(self):
        frame = copy.deepcopy(self.chain[0])
        frame['metric'][0, 0] = -1
        with self.assertRaises(AssertionError):
            f.exact_audit(frame)

    def test_integer_denominator_obstruction_and_gcd(self):
        self.assertEqual(f.diagonal_determinant_lower_bound(9, 4)['combined_outcome_lower_bound'], 5)
        self.assertEqual(f.diagonal_determinant_lower_bound(8, 4)['combined_outcome_lower_bound'], 2)
        self.assertEqual(f.diagonal_determinant_lower_bound(5, 2)['combined_outcome_lower_bound'], 4)
        self.assertGreater(4**2 * 4**4, 5**5)
        self.assertEqual(f.diagonal_determinant_lower_bound(2**33+1, 2**32)['determinant_outcome_lower_bound'], 23)

    def test_lift_rejects_wrong_spectral_regime(self):
        with self.assertRaises(ValueError):
            f.high_fidelity_lift(self.chain[4], sp.Rational(9, 10))
        with self.assertRaises(ValueError):
            f.high_fidelity_lift(self.chain[4], 0)


if __name__ == '__main__':
    unittest.main()
