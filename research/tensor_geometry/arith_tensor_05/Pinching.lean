import Operators
import Terminal

set_option autoImplicit false
noncomputable section
open Matrix Finset
open scoped ComplexOrder
namespace AT05

variable {n : Type} [Fintype n] [DecidableEq n]

def clean (s : Finset n) (A : Matrix n n ℂ) : Matrix n n ℂ :=
  Matrix.of fun i j => if i ≠ j ∧ (i ∈ s ∨ j ∈ s) then 0 else A i j

def flipSign (k : n) : Matrix n n ℂ :=
  diagonal fun j => if j = k then -1 else 1

/-- One further sign average, stated without division. -/
theorem signStep (A : Matrix n n ℂ) (s : Finset n) (k : n) :
    clean s A + flipSign k * clean s A * flipSign k =
      clean (insert k s) A + clean (insert k s) A := by
  ext i j
  unfold flipSign
  rw [Matrix.add_apply, Matrix.add_apply, mul_diagonal, diagonal_mul]
  by_cases h : i = j
  · subst j
    by_cases hh : i = k <;> simp [clean, hh]
  by_cases hi : i = k
  · subst i; simp [clean, h, Ne.symm h]; split <;> simp
  by_cases hj : j = k
  · subst j; simp [clean, h]
  simp [clean,h,hi,hj]

theorem diagonalEnd (A : Matrix n n ℂ) :
    clean univ A = diagonal (fun i => A i i) := by
  ext i j
  by_cases h : i = j <;> simp [clean,h]

/-- Finish inverse pinching directly on the diagonal by a supporting square.
    The inverse entries and diagonals may be part of arbitrary complex matrices. -/
theorem inversePinch (A X : Matrix n n ℂ) (d : n → ℝ)
    (ha : A.PosSemidef) (hx : Xᴴ = X) (hl : X*A = 1) (hr : A*X = 1)
    (hd : ∀ i, (d i : ℂ)*A i i = 1) (i : n) : d i ≤ (X i i).re := by
  let Y := diagonal (fun i => (d i : ℂ))
  have hy : Yᴴ = Y := by
    ext j k
    by_cases h : j = k
    · simp [Y,h]
    · simp [Y,h,Ne.symm h]
  have h : 0 ≤ (X-Y-Y+Y*A*Y) i i :=
    (inverseTangent A X Y ha hx hy hl hr).diag_nonneg
  simp only [Y, Matrix.add_apply, Matrix.sub_apply, mul_diagonal, diagonal_mul,
    diagonal_apply_eq, hd, one_mul] at h
  have H := (Complex.nonneg_iff.mp h).1
  simp only [Complex.add_re, Complex.sub_re, Complex.ofReal_re] at H
  linarith

/-- From diagonalization data to every spectral prefix. U is the squared
    modulus matrix of an eigenbasis of the weighted inverse. -/
theorem spectralPrefix (A X : Matrix n n ℂ) (d lam : n → ℝ)
    (ha : A.PosSemidef) (hx : Xᴴ = X) (hl : X*A = 1) (hr : A*X = 1)
    (hd : ∀ i, (d i : ℂ)*A i i = 1) (hn : ∀ i, 0 ≤ lam i)
    (U : Matrix n n ℝ) (hu : U ∈ doublyStochastic ℝ n)
    (p : n → ℝ) (diagX : ∀ i, lam i * (X i i).re = ∑ j, U i j * p j)
    (s t : Finset n) (size : s.card = t.card) (a : ℝ)
    (upper : ∀ i ∈ t, a ≤ p i) (lower : ∀ i ∉ t, p i ≤ a) :
    ∑ i ∈ s, lam i*d i ≤ ∑ j ∈ t, p j := by
  let w := fun j => ∑ i ∈ s, U i j
  have hw : ∀ j, 0 ≤ w j ∧ w j ≤ 1 := by
    intro j
    constructor
    · exact sum_nonneg fun i _ => nonneg_of_mem_doublyStochastic hu
    · rw [← sum_col_of_mem_doublyStochastic hu j]
      exact sum_le_sum_of_subset_of_nonneg (subset_univ s)
        (fun i _ _ => nonneg_of_mem_doublyStochastic hu)
  have he : ∑ j, w j = t.card := by
    unfold w
    rw [Finset.sum_comm]
    simp [sum_row_of_mem_doublyStochastic hu, size]
  refine le_trans ?_ (kyFan t p w a upper lower hw he)
  unfold w
  simp_rw [Finset.mul_sum]
  rw [Finset.sum_comm (s := univ)]
  apply sum_le_sum
  intro i _
  refine le_trans (mul_le_mul_of_nonneg_left (inversePinch A X d ha hx hl hr hd i) (hn i)) ?_
  rw [diagX]
  exact le_of_eq (sum_congr rfl fun j _ => mul_comm _ _)

end AT05
#print axioms AT05.signStep
#print axioms AT05.diagonalEnd
#print axioms AT05.inversePinch
#print axioms AT05.spectralPrefix
