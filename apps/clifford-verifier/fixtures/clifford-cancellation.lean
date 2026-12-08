import SignedBridge
open HybridClifford
set_option maxRecDepth 100000
set_option maxHeartbeats 0
namespace Certificate
def original : List Gate := [.h 0, .h 0, .cx 0 1, .cx 0 1, .s 1, .sdg 1]
def rewritten : List Gate := []
def imagesA : List Pauli := [⟨1, 0, 0⟩, ⟨2, 0, 0⟩, ⟨0, 1, 0⟩, ⟨0, 2, 0⟩]
def imagesB : List Pauli := [⟨1, 0, 0⟩, ⟨2, 0, 0⟩, ⟨0, 1, 0⟩, ⟨0, 2, 0⟩]
theorem original_tableau : signature 2 original = imagesA := by decide +kernel
theorem rewritten_tableau : signature 2 rewritten = imagesB := by decide +kernel
theorem original_signed_matrix : checkImages 2 original imagesA = true := by decide +kernel
theorem rewritten_signed_matrix : checkImages 2 rewritten imagesB = true := by decide +kernel
theorem signed_equal : imagesA = imagesB := by decide +kernel
theorem global_phase : globalPhaseCheck 2 original rewritten 0 0 = true := by decide +kernel
#print axioms original_tableau
#print axioms rewritten_tableau
#print axioms original_signed_matrix
#print axioms rewritten_signed_matrix
#print axioms signed_equal
#print axioms global_phase
end Certificate
