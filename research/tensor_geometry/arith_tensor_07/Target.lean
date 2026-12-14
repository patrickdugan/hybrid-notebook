import Cohort
import Mathlib.Tactic.Positivity

set_option autoImplicit false
noncomputable section
open Matrix Finset
open scoped ComplexOrder
namespace AT07

variable {n k : Type} [Fintype n] [Fintype k]

/-- Extract just one coherent column, preserving target payoff. No
    recombination of records occurs until after all controls and charges. -/
theorem targetSplit [DecidableEq k] (L : Matrix n k ℂ) (t : Matrix n Unit ℂ)
    (w : Matrix k Unit ℂ) (unit : wᴴ * w = 1)
    (aligned : w * wᴴ * (Lᴴ * t) = Lᴴ * t) :
    (L * Lᴴ - (L*w) * (L*w)ᴴ).PosSemidef ∧
    (L * Lᴴ - (L*w) * (L*w)ᴴ) * t = 0 := by
  let P := w * wᴴ
  have hh : Pᴴ = P := by simp [P]
  have idp : P * P = P := by
    unfold P
    rw [Matrix.mul_assoc, ← Matrix.mul_assoc wᴴ, unit, Matrix.one_mul]
  have h := posSemidef_conjTranspose_mul_self (1-P)
  rw [conjTranspose_sub, conjTranspose_one, hh, Matrix.sub_mul, Matrix.one_mul,
    Matrix.mul_sub, Matrix.mul_one, idp, sub_self, sub_zero] at h
  have e : L * Lᴴ - (L*w) * (L*w)ᴴ = L * (1-P) * Lᴴ := by
    simp only [P, conjTranspose_mul, Matrix.mul_sub, Matrix.sub_mul,
      Matrix.mul_one, Matrix.mul_assoc]
  rw [e]
  refine ⟨h.mul_mul_conjTranspose_same _, ?_⟩
  rw [Matrix.mul_assoc, Matrix.mul_assoc, Matrix.sub_mul, Matrix.one_mul,
    show P * (Lᴴ*t) = Lᴴ*t from aligned, sub_self, Matrix.mul_zero]

/-- A nonzero adjoint target column divided by its norm satisfies
    the two hypotheses of targetSplit. -/
theorem normalizeTarget (v : Matrix k Unit ℂ) (a : ℝ) (ha : a ≠ 0)
    (norm : vᴴ * v = ((a:ℂ)*(a:ℂ)) • (1 : Matrix Unit Unit ℂ)) :
    ∃ w : Matrix k Unit ℂ, wᴴ*w = 1 ∧ w*wᴴ*v = v := by
  have ne : (a:ℂ) ≠ 0 := by exact_mod_cast ha
  have hv : ((a:ℂ)⁻¹ * (a:ℂ)⁻¹) * ((a:ℂ)*(a:ℂ)) = 1 := by
    rw [mul_mul_mul_comm, inv_mul_cancel₀ ne, one_mul]
  refine ⟨(a:ℂ)⁻¹ • v, ?_, ?_⟩
  · rw [conjTranspose_smul, star_inv₀, Complex.star_def, Complex.conj_ofReal,
      Matrix.smul_mul, Matrix.mul_smul, norm, smul_smul, smul_smul, hv, one_smul]
  · rw [conjTranspose_smul, star_inv₀, Complex.star_def, Complex.conj_ofReal,
      Matrix.smul_mul, Matrix.mul_smul, Matrix.smul_mul, Matrix.smul_mul,
      Matrix.mul_assoc, norm, Matrix.mul_smul, Matrix.mul_one, smul_smul,
      smul_smul, hv, one_smul]

theorem whitenBudget (u m : ℝ) (pos : 0 ≤ m) (test : u^2 ≤ m*u) : u ≤ m := by
  by_contra! gt
  nlinarith only [test, mul_lt_mul_of_pos_right gt (pos.trans_lt gt)]

/-- Row and column sums of the squared unitary test bound the mixed
    weight, including product states with zeros on the diagonal. -/
theorem mixLimit (x y : n → ℝ) (v : n → n → ℝ)
    (sx : ∑ i, (x i)^2 = 1) (sy : ∑ i, (y i)^2 = 1)
    (row : ∀ i, ∑ j, (v i j)^2 = 1) (col : ∀ j, ∑ i, (v i j)^2 = 1) :
    ∑ i, ∑ j, (v i j)^2*(x i*y j) ≤ 1 := by
  have hx : ∑ i, ∑ j, (v i j)^2*(x i)^2 = 1 := by
    simp_rw [← Finset.sum_mul, row, one_mul, sx]
  have hy : ∑ i, ∑ j, (v i j)^2*(y j)^2 = 1 := by
    rw [sum_comm]
    simp_rw [← Finset.sum_mul, col, one_mul, sy]
  have h : ∑ i, ∑ j, (v i j)^2*(x i*y j) ≤
      ∑ i, ∑ j, ((v i j)^2*(x i)^2 + (v i j)^2*(y j)^2)/2 := by
    apply sum_le_sum
    intro i _
    apply sum_le_sum
    intro j _
    nlinarith only [mul_nonneg (sq_nonneg (v i j)) (sq_nonneg (x i-y j))]
  simp only [← sum_div, sum_add_distrib, hx, hy] at h
  linarith

/-- Two scalar Cauchy inequalities replace polar decomposition and
    matrix inverse powers. x is absolute amplitude, y is whitened amplitude. -/
theorem fourthPower (x y v h : k → ℝ) (m : ℝ)
    (hx : ∀ i, 0 ≤ x i) (hy : ∀ i, 0 ≤ y i) (hh : ∀ i, 0 ≤ h i)
    (eq : ∀ i, y i*h i = x i) (budget : ∑ i, (y i)^2 ≤ m)
    (test : ∑ i, (v i)^2*h i ≤ 1) :
    (∑ i, x i*v i)^4 ≤ (∑ i, (x i)^2)*m := by
  have t : (∑ i, x i*v i)^2 ≤ (∑ i, x i*y i)*(∑ i, (v i)^2*h i) := by
    apply sum_sq_le_sum_mul_sum_of_sq_le_mul
    · exact fun i _ => mul_nonneg (hx i) (hy i)
    · exact fun i _ => mul_nonneg (sq_nonneg _) (hh i)
    · intro i _
      exact le_of_eq (by rw [← eq i]; ring)
  have b := t.trans (mul_le_mul_of_nonneg_left test
    (sum_nonneg fun i _ => mul_nonneg (hx i) (hy i)))
  rw [mul_one] at b
  rw [show 4 = 2*2 from rfl, pow_mul]
  exact (pow_le_pow_left₀ (sq_nonneg _) b 2).trans
    ((sum_mul_sq_le_sq_mul_sq _ x y).trans (mul_le_mul_of_nonneg_left budget
      (sum_nonneg fun i _ => sq_nonneg _)))

theorem selectedCap (q rest m d loss : ℝ)
    (hq : 0 ≤ q) (hm : 0 ≤ m) (hd : 0 ≤ d) (hr : 0 ≤ rest)
    (extra : 6/5*rest ≤ loss)
    (test : d < 7/1000*q → (156/100:ℝ)^4*q^2 ≤ m*q) :
    q+rest ≤ 17/100*m+1000/7*(d+loss) := by
  linarith only [hr, extra, AT06.pureCap _ _ _ hm hq hd test]

end AT07

#print axioms AT07.targetSplit
#print axioms AT07.normalizeTarget
#print axioms AT07.whitenBudget
#print axioms AT07.mixLimit
#print axioms AT07.fourthPower
#print axioms AT07.selectedCap
