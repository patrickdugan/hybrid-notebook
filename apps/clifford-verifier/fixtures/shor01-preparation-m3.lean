import SignedBridge
open HybridClifford
set_option maxRecDepth 100000
set_option maxHeartbeats 0
namespace Certificate
def original : List Gate := [.x 3, .h 0, .h 1, .h 2]
def rewritten : List Gate := [.h 0, .h 1, .h 2, .x 3]
def imagesA : List Pauli := [⟨0, 1, 0⟩, ⟨0, 2, 0⟩, ⟨0, 4, 0⟩, ⟨8, 0, 0⟩, ⟨1, 0, 0⟩, ⟨2, 0, 0⟩, ⟨4, 0, 0⟩, ⟨0, 8, 2⟩]
def imagesB : List Pauli := [⟨0, 1, 0⟩, ⟨0, 2, 0⟩, ⟨0, 4, 0⟩, ⟨8, 0, 0⟩, ⟨1, 0, 0⟩, ⟨2, 0, 0⟩, ⟨4, 0, 0⟩, ⟨0, 8, 2⟩]
theorem original_tableau : signature 4 original = imagesA := by decide +kernel
theorem rewritten_tableau : signature 4 rewritten = imagesB := by decide +kernel
theorem original_signed_matrix : checkImages 4 original imagesA = true := by decide +kernel
theorem rewritten_signed_matrix : checkImages 4 rewritten imagesB = true := by decide +kernel
theorem signed_equal : imagesA = imagesB := by decide +kernel
theorem global_phase : globalPhaseCheck 4 original rewritten 0 8 = true := by decide +kernel
#print axioms original_tableau
#print axioms rewritten_tableau
#print axioms original_signed_matrix
#print axioms rewritten_signed_matrix
#print axioms signed_equal
#print axioms global_phase
end Certificate
