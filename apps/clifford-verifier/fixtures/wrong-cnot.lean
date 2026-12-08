import SignedBridge
open HybridClifford
set_option maxRecDepth 100000
set_option maxHeartbeats 0
namespace Certificate
def original : List Gate := [.cx 0 1]
def rewritten : List Gate := [.cx 1 0]
def imagesA : List Pauli := [⟨3, 0, 0⟩, ⟨2, 0, 0⟩, ⟨0, 1, 0⟩, ⟨0, 3, 0⟩]
def imagesB : List Pauli := [⟨1, 0, 0⟩, ⟨3, 0, 0⟩, ⟨0, 3, 0⟩, ⟨0, 2, 0⟩]
theorem original_tableau : signature 2 original = imagesA := by decide +kernel
theorem rewritten_tableau : signature 2 rewritten = imagesB := by decide +kernel
theorem original_signed_matrix : checkImages 2 original imagesA = true := by decide +kernel
theorem rewritten_signed_matrix : checkImages 2 rewritten imagesB = true := by decide +kernel
def prep : List Gate := [.h 0, .x 1, .h 1]
theorem signed_different : imagesA ≠ imagesB := by decide +kernel
theorem distinguishing_input : witnessCheck 2 original rewritten prep ⟨1, 0, 0⟩ (-1) 1 = true := by decide +kernel
#print axioms original_tableau
#print axioms rewritten_tableau
#print axioms original_signed_matrix
#print axioms rewritten_signed_matrix
#print axioms signed_different
#print axioms distinguishing_input
end Certificate
