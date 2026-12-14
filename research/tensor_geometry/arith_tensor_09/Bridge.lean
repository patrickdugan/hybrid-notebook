import Choi

set_option autoImplicit false
noncomputable section
open Matrix Finset AT08
open scoped ComplexOrder Kronecker
namespace AT09

variable {A E I : Type} [Fintype A] [Fintype E] [Fintype I] [DecidableEq A] [DecidableEq E]

def onBlocks (J : Matrix (A × A) (A × A) ℂ) (X : Matrix (E × A) (E × A) ℂ) :=
  Matrix.of fun (i j : E × A) => decode J (slice X i.1 j.1) i.2 j.2

omit [DecidableEq A] in
theorem represented (J : Matrix (A × A) (A × A) ℂ) (K : I → Matrix A A ℂ)
    (rep : ∀ X, send K X = decode J X) (X : Matrix (E × A) (E × A) ℂ) :
    onBlocks J X = joint K X := by
  ext ⟨a,i⟩ ⟨b,j⟩
  change decode J (slice X a b) i j = slice (joint K X) a b i j
  rw [jointSlice,rep]

omit [Fintype E] [DecidableEq E] in
theorem splitReset (J : Matrix (A × A) (A × A) ℂ) (H : Matrix A A ℂ)
    (X : Matrix (E × A) (E × A) ℂ) :
    onBlocks J X = marginal X ⊗ₖ H + onBlocks (J - (1 : Matrix A A ℂ) ⊗ₖ H) X := by
  ext ⟨a,i⟩ ⟨b,j⟩
  simp only [onBlocks,of_apply,Matrix.add_apply,Matrix.kroneckerMap_apply]
  rw [resetPart J H]
  rfl

theorem fromMinorant (J : Matrix (A × A) (A × A) ℂ) (tp : marginal J = 1)
    (H : Matrix A A ℂ) (psd : (J - (1 : Matrix A A ℂ) ⊗ₖ H).PosSemidef)
    (q u : ℝ) (hq : 0 ≤ q) (weight : 1-trace H = (q:ℂ))
    (X Y : Matrix (E × A) (E × A) ℂ) (same : marginal X = marginal Y)
    (h : tested X Y u) : tested (onBlocks J X) (onBlocks J Y) (q*u) := by
  let R := J - (1 : Matrix A A ℂ) ⊗ₖ H
  have m : marginal R = (q:ℂ) • (1 : Matrix A A ℂ) := by
    rw [← weight]; exact residualTrace J tp H
  rw [splitReset J H X,splitReset J H Y,same]
  rcases hq.eq_or_lt with z|pos
  · subst q
    have h0 : R = 0 := residualZero _ psd (by simpa using m)
    intro T _
    change score T (_ + onBlocks R X) - score T (_ + onBlocks R Y) ≤ _
    rw [h0]
    have zero (Z : Matrix (E × A) (E × A) ℂ) : onBlocks 0 Z = 0 := by
      ext i j; simp [onBlocks,decode]
    simp [zero]
  obtain ⟨K,complete,rep⟩ := scaledKraus R psd q pos m
  have res (Z : Matrix (E × A) (E × A) ℂ) :
      onBlocks R Z = (q:ℂ) • ensemble (lifted E K) Z := by
    ext ⟨a,i⟩ ⟨b,j⟩
    change decode R (slice Z a b) i j = (q:ℂ) * slice (joint K Z) a b i j
    rw [jointSlice,← rep]
    rfl
  intro T ok
  change score T (_ + onBlocks R X) - score T (_ + onBlocks R Y) ≤ _
  rw [res,res]
  have test := residualBound _ (jointComplete K complete) X Y u h T ok
  have bound := mul_le_mul_of_nonneg_left test hq
  simpa [score,Matrix.mul_add,Matrix.mul_smul,trace_smul,mul_sub] using bound

end AT09

#print axioms AT09.represented
#print axioms AT09.splitReset
#print axioms AT09.fromMinorant
