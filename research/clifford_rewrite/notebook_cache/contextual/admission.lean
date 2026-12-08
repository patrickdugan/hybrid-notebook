import Checker
open SignedClifford
set_option maxRecDepth 100000
set_option maxHeartbeats 0

theorem admit_cancel_h : SignedEquivalence 1 [Gate.one One.h 0, Gate.one One.h 0] [] [⟨false, [Letter.x]⟩, ⟨false, [Letter.z]⟩] 0 0 := by decide +kernel
#print axioms admit_cancel_h

theorem admit_cancel_s : SignedEquivalence 1 [Gate.one One.s 0, Gate.one One.sdg 0] [] [⟨false, [Letter.x]⟩, ⟨false, [Letter.z]⟩] 0 0 := by decide +kernel
#print axioms admit_cancel_s

theorem admit_sx_squared : SignedEquivalence 1 [Gate.one One.sx 0, Gate.one One.sx 0] [Gate.one One.x 0] [⟨false, [Letter.x]⟩, ⟨true, [Letter.z]⟩] 0 1 := by decide +kernel
#print axioms admit_sx_squared

theorem admit_commute_control_z : SignedEquivalence 2 [Gate.cx 0 1, Gate.one One.z 0] [Gate.one One.z 0, Gate.cx 0 1] [⟨true, [Letter.x, Letter.x]⟩, ⟨false, [Letter.z, Letter.i]⟩, ⟨false, [Letter.i, Letter.x]⟩, ⟨false, [Letter.z, Letter.z]⟩] 0 0 := by decide +kernel
#print axioms admit_commute_control_z

theorem admit_cz_via_cx : SignedEquivalence 2 [Gate.one One.h 1, Gate.cx 0 1, Gate.one One.h 1] [Gate.cz 0 1] [⟨false, [Letter.x, Letter.z]⟩, ⟨false, [Letter.z, Letter.i]⟩, ⟨false, [Letter.z, Letter.x]⟩, ⟨false, [Letter.i, Letter.z]⟩] 0 0 := by decide +kernel
#print axioms admit_cz_via_cx

theorem admit_global_phase_xz : SignedEquivalence 1 [Gate.one One.x 0, Gate.one One.z 0] [Gate.one One.z 0, Gate.one One.x 0] [⟨true, [Letter.x]⟩, ⟨true, [Letter.z]⟩] 0 1 := by decide +kernel
#print axioms admit_global_phase_xz

theorem admit_dropped_z : DistinguishingCert 1 [Gate.one One.z 0] [] [⟨true, [Letter.x]⟩, ⟨false, [Letter.z]⟩] [⟨false, [Letter.x]⟩, ⟨false, [Letter.z]⟩] [Letter.x] 0 (-1) (1) := by decide +kernel
#print axioms admit_dropped_z
