import Mathlib.Basic.Real.Basic
import Mathlib.Algebra.Order.BigOperators.Ring.Finset
import Mathlib.Tactic.Linarith
import Mathlib.Tactic.Ring

set_option autoImplicit false
open Finset
namespace AT06

variable {s o : Type} [Fintype o]

theorem weightedStep (p x y : o → ℝ) (c t d L : ℝ)
    (hp : ∀ i, 0 ≤ p i) (hs : ∑ i, p i = 1)
    (h : ∀ i, x i ≤ (1-t)*y i+t)
    (hl : (∑ i, p i*y i)-c ≤ L) (hn : 0 ≤ L)
    (ht : 0 ≤ t) (ht' : t ≤ 1) (hd : 0 ≤ d) (hc : d ≤ c) :
    (∑ i, p i*x i)-c ≤ (1-t*(1-d))*L+t*(1-d) := by
  have h1 := sum_le_sum (s := univ) (fun i _ => mul_le_mul_of_nonneg_left (h i) (hp i))
  simp_rw [mul_add, mul_left_comm (p _) (1-t)] at h1
  rw [sum_add_distrib, ← mul_sum, ← sum_mul, hs] at h1
  linarith only [h1, mul_le_mul_of_nonneg_left hl (sub_nonneg.mpr ht'),
    mul_le_mul_of_nonneg_left hc ht, mul_nonneg (mul_nonneg ht hd) hn]

/-- The upper backup either takes a terminal score or uses one legal stochastic
    action for which the lower backup can use that same action. -/
theorem geometric (L H : ℕ → s → ℝ) (d : ℝ) (hd : 0 ≤ d) (hd' : d ≤ 1)
    (hn : ∀ n i, 0 ≤ L n i) (hb : ∀ n i, L n i ≤ 1)
    (h0 : ∀ i, H 0 i ≤ 1)
    (step : ∀ n i, H (n+1) i ≤ L (n+1) i ∨
      ∃ (p : o → ℝ) (c : ℝ) (child : o → s), (∀ j, 0 ≤ p j) ∧
        ∑ j, p j = 1 ∧ d ≤ c ∧
        H (n+1) i ≤ (∑ j, p j*H n (child j))-c ∧
        (∑ j, p j*L n (child j))-c ≤ L (n+1) i)
    (n : ℕ) (i : s) :
    H n i ≤ (1-(1-d)^n)*L n i + (1-d)^n := by
  induction n generalizing i with
  | zero => simpa using h0 i
  | succ n ih =>
    have h := sub_nonneg.mpr hd'
    rw [pow_succ]
    rcases step n i with stop | ⟨p,c,child,hp,hs,hc,up,lo⟩
    · linarith only [stop, mul_le_mul_of_nonneg_left (hb (n+1) i)
        (mul_nonneg (pow_nonneg h n) h)]
    · exact up.trans (weightedStep p (fun j => H n (child j)) (fun j => L n (child j))
        c ((1-d)^n) d _ hp hs (fun j => ih _) lo (hn _ _) (pow_nonneg h _)
        (pow_le_one₀ h (by linarith)) hd hc)

/-- Raising all planes toward unit reward pays a certified uniform residual. -/
theorem absorb (d c t r x y : ℝ) (hc : d ≤ c) (ht : 0 ≤ t) (ht' : t ≤ 1)
    (hr : (1-t)*r ≤ t*d) (h : x-c ≤ y+r) :
    (1-t)*x+t-c ≤ (1-t)*y+t := by
  linarith only [hr, mul_le_mul_of_nonneg_left hc ht,
    mul_le_mul_of_nonneg_left h (sub_nonneg.mpr ht')]

theorem idleGap (a : ℝ) (ha : 0 ≤ a) : max 0 (a-0) = a := by
  simp [max_eq_right ha]

end AT06

#print axioms AT06.weightedStep
#print axioms AT06.geometric
#print axioms AT06.absorb
#print axioms AT06.idleGap
