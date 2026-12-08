import Checker
open SignedClifford
set_option maxRecDepth 100000
set_option maxHeartbeats 0

theorem admit_cancel_h : SignedEquivalence 1 [Gate.one One.h 0, Gate.one One.h 0] [] [⟨false, [Letter.x]⟩, ⟨false, [Letter.z]⟩] 0 0 := by decide +kernel
#print axioms admit_cancel_h

theorem admit_cancel_cx : SignedEquivalence 2 [Gate.cx 0 1, Gate.cx 0 1] [] [⟨false, [Letter.x, Letter.i]⟩, ⟨false, [Letter.z, Letter.i]⟩, ⟨false, [Letter.i, Letter.x]⟩, ⟨false, [Letter.i, Letter.z]⟩] 0 0 := by decide +kernel
#print axioms admit_cancel_cx

theorem admit_cancel_s : SignedEquivalence 1 [Gate.one One.s 0, Gate.one One.sdg 0] [] [⟨false, [Letter.x]⟩, ⟨false, [Letter.z]⟩] 0 0 := by decide +kernel
#print axioms admit_cancel_s

theorem admit_sx_squared : SignedEquivalence 1 [Gate.one One.sx 0, Gate.one One.sx 0] [Gate.one One.x 0] [⟨false, [Letter.x]⟩, ⟨true, [Letter.z]⟩] 0 1 := by decide +kernel
#print axioms admit_sx_squared

theorem admit_commute_disjoint : SignedEquivalence 2 [Gate.one One.h 0, Gate.one One.z 1] [Gate.one One.z 1, Gate.one One.h 0] [⟨false, [Letter.z, Letter.i]⟩, ⟨false, [Letter.x, Letter.i]⟩, ⟨true, [Letter.i, Letter.x]⟩, ⟨false, [Letter.i, Letter.z]⟩] 0 0 := by decide +kernel
#print axioms admit_commute_disjoint

theorem admit_commute_control_z : SignedEquivalence 2 [Gate.cx 0 1, Gate.one One.z 0] [Gate.one One.z 0, Gate.cx 0 1] [⟨true, [Letter.x, Letter.x]⟩, ⟨false, [Letter.z, Letter.i]⟩, ⟨false, [Letter.i, Letter.x]⟩, ⟨false, [Letter.z, Letter.z]⟩] 0 0 := by decide +kernel
#print axioms admit_commute_control_z

theorem admit_cz_via_cx : SignedEquivalence 2 [Gate.one One.h 1, Gate.cx 0 1, Gate.one One.h 1] [Gate.cz 0 1] [⟨false, [Letter.x, Letter.z]⟩, ⟨false, [Letter.z, Letter.i]⟩, ⟨false, [Letter.z, Letter.x]⟩, ⟨false, [Letter.i, Letter.z]⟩] 0 0 := by decide +kernel
#print axioms admit_cz_via_cx

theorem admit_swap_via_cx : SignedEquivalence 2 [Gate.cx 0 1, Gate.cx 1 0, Gate.cx 0 1] [Gate.swap 0 1] [⟨false, [Letter.i, Letter.x]⟩, ⟨false, [Letter.i, Letter.z]⟩, ⟨false, [Letter.x, Letter.i]⟩, ⟨false, [Letter.z, Letter.i]⟩] 0 0 := by decide +kernel
#print axioms admit_swap_via_cx

theorem admit_global_phase_xz : SignedEquivalence 1 [Gate.one One.x 0, Gate.one One.z 0] [Gate.one One.z 0, Gate.one One.x 0] [⟨true, [Letter.x]⟩, ⟨true, [Letter.z]⟩] 0 1 := by decide +kernel
#print axioms admit_global_phase_xz

theorem admit_dropped_z : DistinguishingCert 1 [Gate.one One.z 0] [] [⟨true, [Letter.x]⟩, ⟨false, [Letter.z]⟩] [⟨false, [Letter.x]⟩, ⟨false, [Letter.z]⟩] [Letter.x] 0 (-1) (1) := by decide +kernel
#print axioms admit_dropped_z

theorem admit_dropped_h : DistinguishingCert 1 [Gate.one One.h 0] [] [⟨false, [Letter.z]⟩, ⟨false, [Letter.x]⟩] [⟨false, [Letter.x]⟩, ⟨false, [Letter.z]⟩] [Letter.x] 0 (0) (1) := by decide +kernel
#print axioms admit_dropped_h

theorem admit_wrong_s_direction : DistinguishingCert 1 [Gate.one One.s 0] [Gate.one One.sdg 0] [⟨true, [Letter.y]⟩, ⟨false, [Letter.z]⟩] [⟨false, [Letter.y]⟩, ⟨false, [Letter.z]⟩] [Letter.y] 0 (-1) (1) := by decide +kernel
#print axioms admit_wrong_s_direction

theorem admit_invalid_commute : DistinguishingCert 2 [Gate.cx 0 1, Gate.one One.x 0] [Gate.one One.x 0, Gate.cx 0 1] [⟨false, [Letter.x, Letter.x]⟩, ⟨true, [Letter.z, Letter.i]⟩, ⟨false, [Letter.i, Letter.x]⟩, ⟨false, [Letter.z, Letter.z]⟩] [⟨false, [Letter.x, Letter.x]⟩, ⟨true, [Letter.z, Letter.i]⟩, ⟨false, [Letter.i, Letter.x]⟩, ⟨true, [Letter.z, Letter.z]⟩] [Letter.z, Letter.z] 3 (1) (-1) := by decide +kernel
#print axioms admit_invalid_commute

theorem admit_synthetic_three_disjoint : SignedEquivalence 3 [Gate.one One.h 0, Gate.cx 1 2, Gate.one One.s 2] [Gate.cx 1 2, Gate.one One.h 0, Gate.one One.s 2] [⟨false, [Letter.z, Letter.i, Letter.i]⟩, ⟨false, [Letter.x, Letter.i, Letter.i]⟩, ⟨false, [Letter.i, Letter.x, Letter.x]⟩, ⟨false, [Letter.i, Letter.z, Letter.i]⟩, ⟨true, [Letter.i, Letter.z, Letter.y]⟩, ⟨false, [Letter.i, Letter.z, Letter.z]⟩] 0 0 := by decide +kernel
#print axioms admit_synthetic_three_disjoint

theorem admit_synthetic_four_cancel : SignedEquivalence 4 [Gate.one One.h 0, Gate.one One.h 0, Gate.cz 2 3] [Gate.cz 2 3] [⟨false, [Letter.x, Letter.i, Letter.i, Letter.i]⟩, ⟨false, [Letter.z, Letter.i, Letter.i, Letter.i]⟩, ⟨false, [Letter.i, Letter.x, Letter.i, Letter.i]⟩, ⟨false, [Letter.i, Letter.z, Letter.i, Letter.i]⟩, ⟨false, [Letter.i, Letter.i, Letter.x, Letter.z]⟩, ⟨false, [Letter.i, Letter.i, Letter.z, Letter.i]⟩, ⟨false, [Letter.i, Letter.i, Letter.z, Letter.x]⟩, ⟨false, [Letter.i, Letter.i, Letter.i, Letter.z]⟩] 0 0 := by decide +kernel
#print axioms admit_synthetic_four_cancel
