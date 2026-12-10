import unittest
from fractions import Fraction
import numpy as np

from elliptic_cpu import (CURVES, basis_for, public_tables, oracle_distribution,
    channel_distribution, spectral_distribution, scores, partitions,
    compressed_point_label, load_fusion_frames)


class EllipticBridgeTests(unittest.TestCase):
    def test_public_point_tables_and_character_eigenvectors(self):
        for curve in CURVES:
            q=curve.q;secret=2;public=curve.multiply(secret,curve.generator)
            table,translations,orbit,char=public_tables(curve,public)
            for a in range(q):
                for b in range(q):
                    self.assertEqual(table[a,b],orbit[(a+secret*b)%q])
            # Columns of the permutation map an input point to its translate.
            matrix=np.eye(q)[np.argsort(translations[1])]
            expected=char@np.diag(np.exp(-2j*np.pi*secret*np.arange(q)/q))
            np.testing.assert_allclose(matrix@char,expected,atol=2e-13)

    def test_mid_formula_has_independent_dense_replay(self):
        curve=CURVES[2];q=curve.q;secret=3
        table,translations,orbit,char=public_tables(curve,curve.multiply(secret,curve.generator))
        ops=[np.sqrt(.4)*np.eye(q),np.sqrt(.6)*np.diag(np.exp(2j*np.pi*np.arange(q)/q))]
        dense=channel_distribution(table,translations,orbit,ops)
        formula=spectral_distribution(ops,char,secret)
        np.testing.assert_allclose(dense,formula,atol=2e-13)

    def test_terminal_discard_has_identical_control_distribution(self):
        curve=CURVES[2];q=curve.q
        table,translations,orbit,char=public_tables(curve,curve.multiply(2,curve.generator))
        reset=[np.outer(np.eye(q)[0],np.eye(q)[i]) for i in range(q)]
        distribution=channel_distribution(table,translations,orbit,reset,cut='terminal')
        np.testing.assert_allclose(distribution,oracle_distribution(table),atol=2e-13)

    def test_public_translation_zero_source_fidelity_preserves_task(self):
        curve=CURVES[2];q=curve.q;public=curve.multiply(2,curve.generator)
        table,translations,orbit,char=public_tables(curve,public)
        shift=np.eye(q)[np.argsort(translations[1])]
        self.assertEqual(np.trace(shift),0)
        observed=channel_distribution(table,translations,orbit,[shift])
        np.testing.assert_allclose(observed,oracle_distribution(table),atol=2e-13)

    def test_basis_orientation_changes_task_at_identical_fidelity(self):
        curve=CURVES[2];q=curve.q;public=curve.multiply(2,curve.generator)
        table,translations,orbit,char=public_tables(curve,public)
        point=partitions(q,3);character=[char@p@char.conj().T for p in point]
        point_recovery=scores(channel_distribution(table,translations,orbit,point),curve,public)['verified_ratio_recovery']
        character_recovery=scores(channel_distribution(table,translations,orbit,character),curve,public)['verified_ratio_recovery']
        self.assertAlmostEqual(point_recovery,float(Fraction(114,343)))
        self.assertAlmostEqual(character_recovery,float(Fraction(6,7)))
        fe=lambda ops:sum(abs(np.trace(p))**2 for p in ops)/q**2
        self.assertAlmostEqual(fe(point),fe(character))
        self.assertAlmostEqual(fe(point),float(Fraction(19,49)))

    def test_fusion_rotation_requires_task_specific_scoring(self):
        curve=CURVES[2];q=curve.q;public=curve.multiply(2,curve.generator)
        table,translations,orbit,char=public_tables(curve,public)
        k,ops=load_fusion_frames()[q]
        rotated=[char@p@char.conj().T for p in ops]
        left=scores(channel_distribution(table,translations,orbit,ops),curve,public)['verified_ratio_recovery']
        right=scores(channel_distribution(table,translations,orbit,rotated),curve,public)['verified_ratio_recovery']
        self.assertGreater(right-left,.2)
        for row in (ops,rotated):self.assertAlmostEqual(sum(abs(np.trace(p))**2 for p in row)/q**2,k/q)

    def test_public_affine_sign_balance(self):
        for curve in CURVES:
            basis,_,_,_=basis_for(curve);q=curve.q
            labels=[compressed_point_label(p)&1 for p in basis]
            self.assertEqual([labels.count(0),labels.count(1)],[(q+1)//2,(q-1)//2])
            self.assertEqual(len(set(compressed_point_label(p) for p in basis)),q)

    def test_public_hash_ensemble_preserves_phase_sampler(self):
        curve=CURVES[2];q=curve.q
        table,_,_,_=public_tables(curve,curve.multiply(3,curve.generator))
        basis,_,_,_=basis_for(curve);codes=[compressed_point_label(p) for p in basis]
        count=1<<max(codes).bit_length()
        bit=np.zeros((q,q));phase=np.zeros((q,q))
        for mask in range(count):
            labels=[(mask&code).bit_count()%2 for code in codes]
            bit+=oracle_distribution(table,labels)/count
            phase+=oracle_distribution(table,labels,phase=True)/count
        ideal=oracle_distribution(table);delta=np.zeros((q,q));delta[0,0]=1
        np.testing.assert_allclose(bit,(ideal+delta)/2,atol=2e-13)
        np.testing.assert_allclose(phase,ideal,atol=2e-13)

    def test_fixed_sign_phase_oracle(self):
        curve=CURVES[-1];q=curve.q;public=curve.multiply(7,curve.generator)
        table,_,_,_=public_tables(curve,public)
        basis,_,_,_=basis_for(curve)
        labels=[compressed_point_label(p)&1 for p in basis]
        value=scores(oracle_distribution(table,labels,phase=True),curve,public)['verified_ratio_recovery']
        self.assertAlmostEqual(value,float(Fraction(q*q-1,q*q)))


if __name__=='__main__':unittest.main()
