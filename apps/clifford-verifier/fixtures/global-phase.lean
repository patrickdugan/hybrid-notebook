import SignedBridge
open HybridClifford
set_option maxRecDepth 100000
set_option maxHeartbeats 0
namespace Certificate
def original : List Gate := [.x 0, .z 0]
def rewritten : List Gate := [.z 0, .x 0]
def imagesA : List Pauli := [⟨1, 0, 2⟩, ⟨0, 1, 2⟩]
def imagesB : List Pauli := [⟨1, 0, 2⟩, ⟨0, 1, 2⟩]
theorem original_tableau : signature 1 original = imagesA := by decide +kernel
theorem rewritten_tableau : signature 1 rewritten = imagesB := by decide +kernel
theorem original_signed_matrix : checkImages 1 original imagesA = true := by decide +kernel
theorem rewritten_signed_matrix : checkImages 1 rewritten imagesB = true := by decide +kernel
theorem signed_equal : imagesA = imagesB := by decide +kernel
theorem global_phase : globalPhaseCheck 1 original rewritten 0 1 = true := by decide +kernel
#print axioms original_tableau
#print axioms rewritten_tableau
#print axioms original_signed_matrix
#print axioms rewritten_signed_matrix
#print axioms signed_equal
#print axioms global_phase
end Certificate
