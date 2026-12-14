import Network
import Mathlib.Analysis.Matrix.Order

set_option autoImplicit false
noncomputable section
open Matrix Finset
open scoped ComplexOrder
namespace AT06
variable {n m o r : Type}

theorem duplicate (A B : Matrix n n ℂ) (f : m → n)
    (h : (A-B).PosSemidef) : (A.submatrix f f - B.submatrix f f).PosSemidef := by
  exact h.submatrix f

theorem schurSlack (Y M G : Matrix n n ℂ)
    (h : (Y-M).PosSemidef) (hg : G.PosSemidef) :
    ((Y ⊙ G)-(M ⊙ G)).PosSemidef := by
  have e : (Y-M) ⊙ G = (Y ⊙ G)-(M ⊙ G) := by
    ext i j
    simp only [hadamard_apply, Matrix.sub_apply, sub_mul]
  rw [← e]
  exact h.hadamard hg

variable [Fintype o] [DecidableEq n]

theorem commonDiagonal (Y : Matrix n n ℂ) (G : o → Matrix n n ℂ)
    (h : ∑ i, G i = 1) :
    ∑ i, Y ⊙ G i = diagonal (fun i => Y i i) := by
  ext j k
  simp only [Matrix.sum_apply, hadamard_apply, ← Finset.mul_sum]
  rw [← Matrix.sum_apply, h, Matrix.one_apply, diagonal_apply]
  by_cases e : j = k <;> simp [e]

/-- The input Gram matrices can be noncommuting and singular. -/
theorem uniformGram (Y : Matrix n n ℂ) (G M : o → Matrix n n ℂ)
    (h : ∑ i, G i = 1) (hg : ∀ i, (G i).PosSemidef)
    (hm : ∀ i, (Y-M i).PosSemidef) :
    (diagonal (fun j => Y j j) - ∑ i, M i ⊙ G i).PosSemidef := by
  rw [← commonDiagonal Y G h, ← sum_sub_distrib]
  exact Matrix.posSemidef_sum _ (fun i _ => schurSlack Y _ _ (hm i) (hg i))

variable [Fintype n] [Fintype r]

/-- Connect AT-05's convergent finite threshold sum to the Schur matrix. -/
theorem minLayer (v : n → ℝ) (t c : r → ℝ) (G : Matrix n n ℂ)
    (hp : ∀ i, AT05.price t c (v i) = ↑(v i)) :
    ∑ i, (c i : ℂ) • (AT05.mask v (t i) * G * AT05.mask v (t i)) =
      (Matrix.of fun j k => (↑(min (v j) (v k)) : ℂ)) ⊙ G := by
  ext j k
  rw [AT05.layers, hadamard_apply, Matrix.of_apply]
  rcases le_total (v j) (v k) with h | h
  · rw [min_eq_left h, hp]
  · rw [min_eq_right h, hp]

omit [DecidableEq n] [Fintype n] in
theorem drawSchur (w : o → ℝ) (M : o → Matrix n n ℂ) (G : Matrix n n ℂ) :
    mix M w ⊙ G = ∑ i, (w i : ℂ) • (M i ⊙ G) := by
  ext j k
  simp only [mix, hadamard_apply, Matrix.sum_apply, Matrix.smul_apply,
    Finset.sum_mul, smul_eq_mul, mul_assoc]

end AT06

#print axioms AT06.duplicate
#print axioms AT06.schurSlack
#print axioms AT06.commonDiagonal
#print axioms AT06.uniformGram
#print axioms AT06.minLayer
#print axioms AT06.drawSchur
