import SignedBridge
open HybridClifford
set_option maxRecDepth 100000
set_option maxHeartbeats 0
namespace Certificate
def original : List Gate := [.s 0]
def rewritten : List Gate := []
def imagesA : List Pauli := [⟨1, 1, 3⟩, ⟨0, 1, 0⟩]
def imagesB : List Pauli := [⟨1, 0, 0⟩, ⟨0, 1, 0⟩]
theorem original_tableau : signature 1 original = imagesA := by decide +kernel
theorem rewritten_tableau : signature 1 rewritten = imagesB := by decide +kernel
theorem original_signed_matrix : checkImages 1 original imagesA = true := by decide +kernel
theorem rewritten_signed_matrix : checkImages 1 rewritten imagesB = true := by decide +kernel
def prep : List Gate := [.h 0, .s 0]
theorem signed_different : imagesA ≠ imagesB := by decide +kernel
theorem distinguishing_input : witnessCheck 1 original rewritten prep ⟨1, 0, 0⟩ (-1) 0 = true := by decide +kernel
#print axioms original_tableau
#print axioms rewritten_tableau
#print axioms original_signed_matrix
#print axioms rewritten_signed_matrix
#print axioms signed_different
#print axioms distinguishing_input
end Certificate
