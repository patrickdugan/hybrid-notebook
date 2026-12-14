import Mathlib.Basic.Real.Basic
import Mathlib.Algebra.Order.BigOperators.Ring.Finset
import Mathlib.Tactic.Linarith

set_option autoImplicit false
open Finset
namespace AT05

/-- q is the mass of the subset released unchanged. d is the target
    coefficient, v the cheapest price in each row. -/
theorem unchanged {ι : Type} [Fintype ι] (x s v d : ι → ℝ)
    (M q f : ℝ) (selected : ∑ i, x i = q) (total : ∑ i, s i = 1)
    (hn : ∀ i, 0 ≤ x i) (hs : ∀ i, x i ≤ s i) (hd : ∀ i, d i ≤ M)
    (sep : ∀ i, d i + 2/3*M ≤ v i)
    (product : f ≤ ∑ i, d i*s i) :
    M*(5/3*q-1) ≤ (∑ i, v i*x i) - f := by
  have h : ∑ i, ((2/3*M)*x i-M*(s i-x i)) ≤ ∑ i, (v i*x i-d i*s i) := by
    apply sum_le_sum
    intro i _
    linarith only [mul_le_mul_of_nonneg_right (sep i) (hn i),
      mul_le_mul_of_nonneg_right (hd i) (sub_nonneg.mpr (hs i))]
  simp only [sum_sub_distrib, ← Finset.mul_sum, total, selected] at h
  linarith

/-- Either the physical gate or the surplus in the terminal inequality
    finances at least two fifths of a correction charge on average. -/
theorem optionalCorrection (D q M c : ℝ) (loss : M*(5/3*q-1) ≤ D)
    (nonneg : 0 ≤ D) (hc : 0 ≤ c) (big : c ≤ M) :
    2/5*c ≤ D + c*(1-q) := by
  by_cases h : q ≤ 3/5
  · linarith only [nonneg, mul_le_mul_of_nonneg_left h hc]
  · have h' : 0 ≤ 5/3*q-1 := by linarith
    linarith only [loss, mul_le_mul_of_nonneg_right big h',
      mul_nonneg hc h']

/-- On the other early-exit class, a one-layer mass bound suffices. -/
theorem shortStage (p q : ℝ) (sector : q ≤ p) :
    97 ≤ 73*q + 125*(1-q) + max 0 (52*p-28) := by
  linarith [le_max_right (0 : ℝ) (52*p-28)]

end AT05
#print axioms AT05.unchanged
#print axioms AT05.optionalCorrection
#print axioms AT05.shortStage
