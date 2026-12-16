import Checker
open SignedClifford
set_option maxRecDepth 100000
set_option maxHeartbeats 0

theorem fixture_cancel_h : SignedEquivalence 1 [Gate.one One.h 0, Gate.one One.h 0] [] [⟨false, [Letter.x]⟩, ⟨false, [Letter.z]⟩] 0 0 := by decide +kernel
#print axioms fixture_cancel_h

theorem fixture_cancel_cx : SignedEquivalence 2 [Gate.cx 0 1, Gate.cx 0 1] [] [⟨false, [Letter.x, Letter.i]⟩, ⟨false, [Letter.z, Letter.i]⟩, ⟨false, [Letter.i, Letter.x]⟩, ⟨false, [Letter.i, Letter.z]⟩] 0 0 := by decide +kernel
#print axioms fixture_cancel_cx

theorem fixture_cancel_s : SignedEquivalence 1 [Gate.one One.s 0, Gate.one One.sdg 0] [] [⟨false, [Letter.x]⟩, ⟨false, [Letter.z]⟩] 0 0 := by decide +kernel
#print axioms fixture_cancel_s

theorem fixture_sx_squared : SignedEquivalence 1 [Gate.one One.sx 0, Gate.one One.sx 0] [Gate.one One.x 0] [⟨false, [Letter.x]⟩, ⟨true, [Letter.z]⟩] 0 1 := by decide +kernel
#print axioms fixture_sx_squared

theorem fixture_commute_disjoint : SignedEquivalence 2 [Gate.one One.h 0, Gate.one One.z 1] [Gate.one One.z 1, Gate.one One.h 0] [⟨false, [Letter.z, Letter.i]⟩, ⟨false, [Letter.x, Letter.i]⟩, ⟨true, [Letter.i, Letter.x]⟩, ⟨false, [Letter.i, Letter.z]⟩] 0 0 := by decide +kernel
#print axioms fixture_commute_disjoint

theorem fixture_commute_control_z : SignedEquivalence 2 [Gate.cx 0 1, Gate.one One.z 0] [Gate.one One.z 0, Gate.cx 0 1] [⟨true, [Letter.x, Letter.x]⟩, ⟨false, [Letter.z, Letter.i]⟩, ⟨false, [Letter.i, Letter.x]⟩, ⟨false, [Letter.z, Letter.z]⟩] 0 0 := by decide +kernel
#print axioms fixture_commute_control_z

theorem fixture_cz_via_cx : SignedEquivalence 2 [Gate.one One.h 1, Gate.cx 0 1, Gate.one One.h 1] [Gate.cz 0 1] [⟨false, [Letter.x, Letter.z]⟩, ⟨false, [Letter.z, Letter.i]⟩, ⟨false, [Letter.z, Letter.x]⟩, ⟨false, [Letter.i, Letter.z]⟩] 0 0 := by decide +kernel
#print axioms fixture_cz_via_cx

theorem fixture_swap_via_cx : SignedEquivalence 2 [Gate.cx 0 1, Gate.cx 1 0, Gate.cx 0 1] [Gate.swap 0 1] [⟨false, [Letter.i, Letter.x]⟩, ⟨false, [Letter.i, Letter.z]⟩, ⟨false, [Letter.x, Letter.i]⟩, ⟨false, [Letter.z, Letter.i]⟩] 0 0 := by decide +kernel
#print axioms fixture_swap_via_cx

theorem fixture_global_phase_xz : SignedEquivalence 1 [Gate.one One.x 0, Gate.one One.z 0] [Gate.one One.z 0, Gate.one One.x 0] [⟨true, [Letter.x]⟩, ⟨true, [Letter.z]⟩] 0 1 := by decide +kernel
#print axioms fixture_global_phase_xz

theorem fixture_dropped_z : DistinguishingCert 1 [Gate.one One.z 0] [] [⟨true, [Letter.x]⟩, ⟨false, [Letter.z]⟩] [⟨false, [Letter.x]⟩, ⟨false, [Letter.z]⟩] [Letter.x] 0 (-1) (1) := by decide +kernel
#print axioms fixture_dropped_z

theorem fixture_dropped_h : DistinguishingCert 1 [Gate.one One.h 0] [] [⟨false, [Letter.z]⟩, ⟨false, [Letter.x]⟩] [⟨false, [Letter.x]⟩, ⟨false, [Letter.z]⟩] [Letter.x] 0 (0) (1) := by decide +kernel
#print axioms fixture_dropped_h

theorem fixture_wrong_s_direction : DistinguishingCert 1 [Gate.one One.s 0] [Gate.one One.sdg 0] [⟨true, [Letter.y]⟩, ⟨false, [Letter.z]⟩] [⟨false, [Letter.y]⟩, ⟨false, [Letter.z]⟩] [Letter.y] 0 (-1) (1) := by decide +kernel
#print axioms fixture_wrong_s_direction

theorem fixture_invalid_commute : DistinguishingCert 2 [Gate.cx 0 1, Gate.one One.x 0] [Gate.one One.x 0, Gate.cx 0 1] [⟨false, [Letter.x, Letter.x]⟩, ⟨true, [Letter.z, Letter.i]⟩, ⟨false, [Letter.i, Letter.x]⟩, ⟨false, [Letter.z, Letter.z]⟩] [⟨false, [Letter.x, Letter.x]⟩, ⟨true, [Letter.z, Letter.i]⟩, ⟨false, [Letter.i, Letter.x]⟩, ⟨true, [Letter.z, Letter.z]⟩] [Letter.z, Letter.z] 3 (1) (-1) := by decide +kernel
#print axioms fixture_invalid_commute

theorem fixture_shor01_generic_sx_commute : SignedEquivalence 2 [Gate.one One.sx 0, Gate.one One.sx 1] [Gate.one One.sx 1, Gate.one One.sx 0] [⟨false, [Letter.x, Letter.i]⟩, ⟨false, [Letter.y, Letter.i]⟩, ⟨false, [Letter.i, Letter.x]⟩, ⟨false, [Letter.i, Letter.y]⟩] 0 0 := by decide +kernel
#print axioms fixture_shor01_generic_sx_commute

theorem fixture_shor01_structured_sx_commute : SignedEquivalence 2 [Gate.one One.sx 0, Gate.one One.sx 1] [Gate.one One.sx 1, Gate.one One.sx 0] [⟨false, [Letter.x, Letter.i]⟩, ⟨false, [Letter.y, Letter.i]⟩, ⟨false, [Letter.i, Letter.x]⟩, ⟨false, [Letter.i, Letter.y]⟩] 0 0 := by decide +kernel
#print axioms fixture_shor01_structured_sx_commute

theorem fixture_shor01_structured_sx_cz_commute : SignedEquivalence 3 [Gate.one One.sx 0, Gate.cz 2 1] [Gate.cz 2 1, Gate.one One.sx 0] [⟨false, [Letter.x, Letter.i, Letter.i]⟩, ⟨false, [Letter.y, Letter.i, Letter.i]⟩, ⟨false, [Letter.i, Letter.x, Letter.z]⟩, ⟨false, [Letter.i, Letter.z, Letter.i]⟩, ⟨false, [Letter.i, Letter.z, Letter.x]⟩, ⟨false, [Letter.i, Letter.i, Letter.z]⟩] 0 0 := by decide +kernel
#print axioms fixture_shor01_structured_sx_cz_commute

theorem fixture_tg04_coherent_sx_commute : SignedEquivalence 2 [Gate.one One.sx 0, Gate.one One.sx 1] [Gate.one One.sx 1, Gate.one One.sx 0] [⟨false, [Letter.x, Letter.i]⟩, ⟨false, [Letter.y, Letter.i]⟩, ⟨false, [Letter.i, Letter.x]⟩, ⟨false, [Letter.i, Letter.y]⟩] 0 0 := by decide +kernel
#print axioms fixture_tg04_coherent_sx_commute

theorem fixture_tg04_block2_sx_commute : SignedEquivalence 2 [Gate.one One.sx 0, Gate.one One.sx 1] [Gate.one One.sx 1, Gate.one One.sx 0] [⟨false, [Letter.x, Letter.i]⟩, ⟨false, [Letter.y, Letter.i]⟩, ⟨false, [Letter.i, Letter.x]⟩, ⟨false, [Letter.i, Letter.y]⟩] 0 0 := by decide +kernel
#print axioms fixture_tg04_block2_sx_commute

theorem fixture_tg04_recycle1_cz_sx_commute : SignedEquivalence 3 [Gate.cz 1 0, Gate.one One.sx 2] [Gate.one One.sx 2, Gate.cz 1 0] [⟨false, [Letter.x, Letter.z, Letter.i]⟩, ⟨false, [Letter.z, Letter.i, Letter.i]⟩, ⟨false, [Letter.z, Letter.x, Letter.i]⟩, ⟨false, [Letter.i, Letter.z, Letter.i]⟩, ⟨false, [Letter.i, Letter.i, Letter.x]⟩, ⟨false, [Letter.i, Letter.i, Letter.y]⟩] 0 0 := by decide +kernel
#print axioms fixture_tg04_recycle1_cz_sx_commute
