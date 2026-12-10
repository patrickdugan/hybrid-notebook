"""CPU checks for the actual-outcome contract and its general bounds."""

import math
import unittest

import numpy as np

from general_channel import (
    Protocol,
    audit_protocol,
    disjoint_with_fallback,
    flat_resource_bounds,
    partition_protocol,
    projector_resolution_protocol,
    random_mixed_protocol,
    resolution_obstructions,
    soft_overlap_protocol,
    validate_protocol,
)


class GeneralChannelTests(unittest.TestCase):
    def test_hidden_fallback_uses_one_actual_outcome(self):
        protocol = disjoint_with_fallback(7,2,1)
        receipt = audit_protocol(protocol,dense=True)
        self.assertEqual(receipt["actual_outcomes"],1)
        self.assertEqual(receipt["encoding_kraus_count"],6)
        self.assertEqual(receipt["composite_kraus_count"],6)
        self.assertAlmostEqual(receipt["squared_entanglement_fidelity"],4/49,places=14)
        self.assertLess(receipt["dense_replay"]["reference_marginal_error"],1e-14)

    def test_exact_disjoint_regime_with_leftover(self):
        receipt = audit_protocol(disjoint_with_fallback(5,2,2),dense=True)
        self.assertAlmostEqual(receipt["squared_entanglement_fidelity"],8/25,places=14)
        np.testing.assert_allclose(receipt["outcome_probabilities"],[0.6,0.4],atol=1e-14)
        self.assertAlmostEqual(receipt["upper_slack"],0,places=14)

    def test_exact_capacity_resolves_identity(self):
        receipt = audit_protocol(disjoint_with_fallback(6,2,3))
        self.assertAlmostEqual(receipt["squared_entanglement_fidelity"],1/3,places=14)
        self.assertAlmostEqual(receipt["summed_kraus_trace_deficit"],0,places=14)

    def test_soft_overlap_lower_bound(self):
        receipt = audit_protocol(soft_overlap_protocol(5,2,3),dense=True)
        expected=(7+2*math.sqrt(2))/25
        self.assertAlmostEqual(receipt["squared_entanglement_fidelity"],expected,places=14)
        partition=audit_protocol(partition_protocol(5,2))["squared_entanglement_fidelity"]
        self.assertAlmostEqual(partition,9/25,places=14)
        self.assertGreater(expected,partition)
        self.assertLess(expected,2/5)

    def test_weighted_projector_resolution(self):
        projectors=[np.eye(3)-np.outer(e,e) for e in np.eye(3)]
        protocol=projector_resolution_protocol(projectors,[0.5]*3)
        receipt=audit_protocol(protocol,dense=True)
        self.assertEqual(receipt["actual_outcomes"],3)
        self.assertAlmostEqual(receipt["squared_entanglement_fidelity"],2/3,places=14)
        self.assertAlmostEqual(receipt["summed_kraus_trace_deficit"],0,places=13)

    def test_redundant_hidden_indices_preserve_equality(self):
        protocol=disjoint_with_fallback(6,2,3)
        protocol.encoders=[[e[0]/math.sqrt(2),1j*e[0]/math.sqrt(2)] for e in protocol.encoders]
        protocol.decoders=[[d[0]/math.sqrt(3),1j*d[0]/math.sqrt(3),-d[0]/math.sqrt(3)] for d in protocol.decoders]
        receipt=audit_protocol(protocol)
        self.assertEqual(receipt["actual_outcomes"],3)
        self.assertEqual(receipt["composite_kraus_count"],18)
        self.assertAlmostEqual(receipt["squared_entanglement_fidelity"],1/3,places=14)
        self.assertAlmostEqual(receipt["summed_kraus_trace_deficit"],0,places=13)

    def test_general_mixed_branches_obey_actual_outcome_bound(self):
        rng=np.random.default_rng(45296)
        for _ in range(8):
            protocol=random_mixed_protocol(5,2,3,rng,encoder_kraus=2,decoder_kraus=3)
            receipt=audit_protocol(protocol)
            self.assertEqual(receipt["actual_outcomes"],3)
            self.assertEqual(receipt["composite_kraus_count"],18)
            self.assertGreaterEqual(receipt["upper_slack"],-1e-13)
            for branch in receipt["branch_choi_controls"]:
                self.assertLessEqual(branch["encoder_largest_choi_eigenvalue"],2+1e-13)
                self.assertAlmostEqual(branch["decoder_choi_trace"],2,places=13)
                self.assertAlmostEqual(branch["choi_overlap"],branch["direct_trace_numerator"],places=13)
                self.assertLessEqual(branch["choi_overlap"],4+1e-13)

    def test_arbitrary_source_dense_reference_marginal(self):
        protocol=random_mixed_protocol(5,2,2,np.random.default_rng(129))
        receipt=audit_protocol(protocol,p=np.array([0.4,0.3,0.2,0.07,0.03]),dense=True)
        self.assertFalse(receipt["flat_source"])
        self.assertNotIn("upper_bound",receipt)
        self.assertAlmostEqual(receipt["squared_entanglement_fidelity"],receipt["dense_replay"]["fidelity"],places=14)
        self.assertLess(receipt["dense_replay"]["reference_marginal_error"],1e-13)

    def test_weighted_naimark_obstruction(self):
        bounds=flat_resource_bounds(5,2,3)
        self.assertTrue(bounds["strict_upper_bound"])
        self.assertTrue(all(bounds["active_outcome_obstructions"].values()))
        self.assertIn("Naimark complement rank 1",resolution_obstructions(5,2,3)[0])

    def test_spatial_complement_rank_obstruction(self):
        self.assertTrue(flat_resource_bounds(5,4,4)["strict_upper_bound"])
        self.assertEqual(resolution_obstructions(5,4,5),[])
        self.assertEqual(resolution_obstructions(7,3,4),[])

    def test_mixed_schur_outcome_norm_replacement(self):
        # Each active basis label is encoded into a rank-two mixed state.
        # Different labels use orthogonal pairs of quantum coordinates.
        base=soft_overlap_protocol(5,2,3)
        encoders,decoders=[],[]
        for source_encoder,source_decoder in zip(base.encoders,base.decoders):
            diagonal=np.diag(source_decoder[0]@source_encoder[0])
            selected=np.flatnonzero(diagonal)
            encoder_branch,decoder_branch=[],[]
            for hidden in range(2):
                e=np.zeros((4,5),dtype=complex)
                d=np.zeros((5,4),dtype=complex)
                for local,index in enumerate(selected):
                    phase=-1 if hidden==1 and local==1 else 1
                    e[2*local+hidden,index]=phase*diagonal[index]/math.sqrt(2)
                    d[index,2*local+hidden]=1
                encoder_branch.append(e)
                decoder_branch.append(d)
            encoders.append(encoder_branch)
            decoders.append(decoder_branch)
        mixed=Protocol(5,4,encoders,decoders,"mixed_schur_regression")
        original_validation=validate_protocol(mixed)
        replacement_encoders,replacement_decoders=[],[]
        for encoder,decoder in zip(mixed.encoders,mixed.decoders):
            operators=[d@e for d in decoder for e in encoder]
            for operator in operators:
                np.testing.assert_array_equal(operator,np.diag(np.diag(operator)))
            diagonals=np.array([np.diag(operator) for operator in operators])
            norms=np.sqrt(np.sum(np.abs(diagonals)**2,axis=0))
            selected=np.flatnonzero(norms)
            self.assertLessEqual(len(selected),mixed.quantum_dimension)
            normalized_encoded=[]
            for index in selected:
                sigma=sum(np.outer(e[:,index],e[:,index].conj()) for e in encoder)
                tau=sigma/np.trace(sigma)
                self.assertEqual(np.linalg.matrix_rank(tau,tol=1e-13),2)
                recovered=sum(d@tau@d.conj().T for d in decoder)
                expected=np.zeros((5,5));expected[index,index]=1
                np.testing.assert_allclose(recovered,expected,atol=1e-14)
                normalized_encoded.append(tau)
            self.assertAlmostEqual(float(np.trace(normalized_encoded[0]@normalized_encoded[1]).real),0,places=14)
            columns=list(selected)+[i for i in range(5) if i not in selected][:4-len(selected)]
            v=np.eye(5,dtype=complex)[:,columns]
            e=np.zeros((4,5),dtype=complex)
            for local,index in enumerate(selected):
                e[local,index]=norms[index]
            replacement_encoders.append([e])
            replacement_decoders.append([v])
        replacement=Protocol(5,4,replacement_encoders,replacement_decoders,"norm_replacement")
        replacement_validation=validate_protocol(replacement)
        for old,new in zip(original_validation["effects"],replacement_validation["effects"]):
            np.testing.assert_allclose(old,new,atol=1e-14)
        p=np.array([0.4,0.25,0.17,0.11,0.07])
        old=audit_protocol(mixed,p=p,dense=True)
        new=audit_protocol(replacement,p=p,dense=True)
        self.assertEqual(old["actual_outcomes"],new["actual_outcomes"])
        self.assertGreater(old["composite_kraus_count"],new["composite_kraus_count"])
        self.assertGreater(new["squared_entanglement_fidelity"],old["squared_entanglement_fidelity"]+0.05)
        np.testing.assert_allclose(old["outcome_probabilities"],new["outcome_probabilities"],atol=1e-14)
        # Equality of the effects also preserves outcome probabilities for
        # coherent inputs, beyond the diagonal source used in the score.
        vector=np.array([1,1j,-2,0.5j,1],dtype=complex)
        coherent=np.outer(vector,vector.conj())/np.vdot(vector,vector)
        for old_effect,new_effect in zip(original_validation["effects"],replacement_validation["effects"]):
            self.assertAlmostEqual(float(np.trace(coherent@old_effect).real),
                                   float(np.trace(coherent@new_effect).real),places=14)

    def test_fixed_mixed_source_does_not_imply_schur_output(self):
        p=np.array([0.5,0.3,0.2])
        encoder=[np.eye(3,dtype=complex)[i:i+1] for i in range(3)]
        decoder=[math.sqrt(p[i])*np.eye(3,dtype=complex)[:,i:i+1] for i in range(3)]
        protocol=Protocol(3,1,[encoder],[decoder],"discard_and_prepare_source")
        validate_protocol(protocol)
        operators=[d@e for d in decoder for e in encoder]
        source=np.diag(p)
        output=sum(k@source@k.conj().T for k in operators)
        np.testing.assert_allclose(output,source,atol=1e-14)
        self.assertEqual(sum(any(np.any(e[:,i]) for e in encoder) for i in range(3)),3)
        self.assertEqual(protocol.quantum_dimension,1)
        basis=np.diag([1,0,0])
        np.testing.assert_allclose(sum(k@basis@k.conj().T for k in operators),source,atol=1e-14)
        psi=np.zeros(9,dtype=complex);psi[[0,4,8]]=np.sqrt(p)
        joint=sum(np.outer(np.kron(np.eye(3),k)@psi,
                           (np.kron(np.eye(3),k)@psi).conj()) for k in operators)
        np.testing.assert_allclose(joint,np.kron(source,source),atol=1e-14)
        self.assertGreater(float(np.trace(joint).real-np.diag(joint)[[0,4,8]].real.sum()),0.5)
        self.assertTrue(any(np.max(np.abs(k-np.diag(np.diag(k))))>0.1 for k in operators))

    def test_invalid_resource_dimensions(self):
        for args in [(3,0,1),(3,4,1),(3,2,0),(3,2,True)]:
            with self.subTest(args=args),self.assertRaises(ValueError):
                flat_resource_bounds(*args)
        with self.assertRaises(ValueError):
            disjoint_with_fallback(5,2,3)

    def test_invalid_channel_contract(self):
        p=disjoint_with_fallback(4,2,2)
        p.decoders[0][0] *= 0.9
        with self.assertRaises(ValueError):
            validate_protocol(p)
        p=disjoint_with_fallback(4,2,2)
        p.encoders[0][0] *= 0
        with self.assertRaises(ValueError):
            validate_protocol(p)
        with self.assertRaises(ValueError):
            projector_resolution_protocol([np.eye(3)],[0.5])


if __name__ == "__main__":
    unittest.main()
