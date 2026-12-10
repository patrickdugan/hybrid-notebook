import math
import unittest

import numpy as np

import period_cpu as p


class PeriodBridgeTests(unittest.TestCase):
    def test_public_modular_map_is_full_permutation(self):
        permutation = p.modular_permutation(21, 4, 32)
        self.assertEqual(sorted(permutation.tolist()), list(range(32)))
        self.assertEqual(permutation[21:].tolist(), list(range(21, 32)))
        inverse = p.modular_permutation(21, pow(4, -1, 21), 32)
        np.testing.assert_array_equal(inverse[permutation], np.arange(32))

    def test_verified_cf_factor_recovery(self):
        self.assertEqual(sorted(p.recover_factor(64, 256, 15, 2)), [3, 5])
        self.assertEqual(sorted(p.recover_factor(171, 1024, 21, 2)), [3, 7])
        self.assertIsNone(p.recover_factor(0, 1024, 21, 2))
        self.assertIsNone(p.recover_factor(512, 1024, 21, 2))

    def test_unhelpful_shor_base_is_retained(self):
        # Base2 has order10 modulo33, with 2^5=-1; every verified period
        # yields a trivial gcd. Recovery must keep this negative control.
        self.assertFalse(np.any(p.success_mask(4096, 33, 2)))

    def test_mid_cut_matches_independent_basis_path_sum(self):
        modulus, base, precision, prefix_size, dimension = 7, 3, 32, 4, 8
        unitary = np.eye(dimension, dtype=complex)
        unitary[np.ix_([1, 2], [1, 2])] = np.array([[1, 1j], [1j, 1]]) / math.sqrt(2)
        explicit = np.zeros((precision, dimension), dtype=complex)
        for x in range(precision):
            u, v = x % prefix_size, x // prefix_size
            before = pow(base, u, modulus)
            multiplier = pow(base, prefix_size*v, modulus)
            for work in range(dimension):
                after = work * multiplier % modulus if work < modulus else work
                explicit[x, after] += unitary[work, before] / math.sqrt(precision)
        fourier = np.exp(-2j*np.pi*np.outer(np.arange(precision), np.arange(precision))/precision)/math.sqrt(precision)
        expected = np.sum(np.abs(fourier @ explicit)**2, axis=1)
        observed = p.mid_cut_distribution(modulus, base, precision, prefix_size, [unitary])
        np.testing.assert_allclose(observed, expected, rtol=1e-11, atol=1e-13)

    def test_terminal_reset_preserves_control_distribution(self):
        values = [pow(2, x, 21) for x in range(256)]
        baseline = p.direct_oracle_distribution(values, 32)
        channel = p.reset_channel(32)
        observed = p.terminal_cut_distribution(values, 32, channel)
        np.testing.assert_allclose(observed, baseline, atol=1e-13)
        probabilities = np.bincount(values, minlength=32)/len(values)
        fidelity, residual = p.channel_checks(channel, probabilities)
        self.assertAlmostEqual(fidelity, probabilities[1]**2)
        self.assertLess(fidelity, .04)
        self.assertLess(residual, 1e-13)

    def test_prefix_codec_preserves_source_and_completes_hidden_branches(self):
        values = [pow(2, u, 21) for u in range(4)]
        channel, capacity, code_support = p.prefix_codec(32, values)
        self.assertEqual(capacity, 4)
        self.assertEqual(code_support, [1, 2, 4, 8])
        probabilities = np.bincount(values, minlength=32)/4
        fidelity, residual = p.channel_checks(channel, probabilities)
        self.assertAlmostEqual(fidelity, 1)
        self.assertLess(residual, 1e-13)
        self.assertEqual(len(channel), 29)
        # One actual message contains these29 hidden composite Kraus indices.
        baseline = p.direct_oracle_distribution([pow(2, x, 21) for x in range(256)], 32)
        observed = p.mid_cut_distribution(21, 2, 256, 4, channel)
        np.testing.assert_allclose(observed, baseline, atol=1e-13)

    def test_dyadic_and_nondyadic_mid_dephasing(self):
        dyadic = p.direct_oracle_distribution([pow(2, x, 15) for x in range(256)], 16)
        changed = p.mid_cut_distribution(15, 2, 256, 8, p.coordinate_blocks(16, 1))
        np.testing.assert_allclose(changed, dyadic, atol=1e-13)
        nondyadic = p.direct_oracle_distribution([pow(2, x, 21) for x in range(1024)], 32)
        changed = p.mid_cut_distribution(21, 2, 1024, 8, p.coordinate_blocks(32, 1))
        accepted = p.success_mask(1024, 21, 2)
        self.assertLess(float(changed @ accepted), float(nondyadic @ accepted)/2)
        self.assertGreater(float(np.abs(changed-nondyadic).sum()/2), .6)

    def test_linear_hash_character_identities_are_exact_integers(self):
        for width in (2, 3, 4):
            dimension = 1 << width
            for left in range(dimension):
                for right in range(dimension):
                    matches = 0; phase_sum = 0
                    for mask in range(dimension):
                        a = (mask & left).bit_count() % 2
                        b = (mask & right).bit_count() % 2
                        matches += a == b
                        phase_sum += (-1)**(a+b)
                    self.assertEqual(matches, dimension if left == right else dimension//2)
                    self.assertEqual(phase_sum, dimension if left == right else 0)

    def test_hash_averages_include_zero_mask_and_preserve_verified_scores(self):
        values = [pow(2, x, 21) for x in range(256)]
        accepted = p.success_mask(256, 21, 2)
        baseline = p.direct_oracle_distribution(values, 32)
        row = p.hash_oracle_audit(values, 32, accepted, baseline)
        self.assertEqual(row['masks'], 32)
        self.assertEqual(row['per_mask'][0]['phase_hash_factor_probability'], 0)
        self.assertAlmostEqual(row['bit_hash_average_factor_probability'], float(baseline@accepted)/2)
        self.assertAlmostEqual(row['phase_hash_average_factor_probability'], float(baseline@accepted))

    def test_boundary_width_is_separate_from_decode_peak(self):
        study = p.run_study()
        self.assertFalse(study['gates_or_total_workspace_savings_claimed'])
        for case in study['cases']:
            for cut in case['cuts']:
                self.assertEqual(cut['peak_qubit_reduction_certified'], 0)
                self.assertEqual(cut['decoded_residue_qubits_before_continuation'], case['modulus_bits'])
                self.assertFalse(cut['arms'][0]['order_supplied_to_encoder'])


if __name__ == '__main__':
    unittest.main()
