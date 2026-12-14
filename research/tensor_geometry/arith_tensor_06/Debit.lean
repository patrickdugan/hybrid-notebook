import Mathlib.Basic.Real.Basic
import Mathlib.Algebra.Order.BigOperators.Ring.Finset
import Mathlib.Tactic.Linarith
import Mathlib.Tactic.Ring

set_option autoImplicit false
open Finset
namespace AT06

/-- Quantify loss when the rank-three amplitude is close to singular. -/
theorem tailControl (x e s d : ℝ) (he : 6/5*e^2 ≤ d)
    (hx : 0 ≤ x) (hc : 28/100*x ≤ s+128/100*e) :
    64/1000*x^2-8*d ≤ s^2 := by
  have h := pow_le_pow_left₀ (by linarith : 0 ≤ 28/100*x) hc 2
  nlinarith only [h, he, sq_nonneg (3*s-128/100*40/3*e), sq_nonneg e]

theorem pureCap (m q d : ℝ) (hm : 0 ≤ m) (hq : 0 ≤ q) (hd : 0 ≤ d)
    (h : d < 7/1000*q → (156/100:ℝ)^4*q^2 ≤ m*q) :
    q ≤ 17/100*m+1000/7*d := by
  by_cases hq' : q = 0
  · linarith
  by_cases ht : d < 7/1000*q
  · have h1 := le_of_mul_le_mul_right
      (show (156/100:ℝ)^4*q*q ≤ m*q by nlinarith only [h ht]) (lt_of_le_of_ne hq (Ne.symm hq'))
    linarith
  · linarith

/-- Bind a decoder to guess tapes. The weights can encode either bit count. -/
theorem tapeBound {ι : Type} [Fintype ι] (q m d : ι → ℝ) (M D : ℝ)
    (cap : ∀ i, q i ≤ 17/100*m i+1000/7*d i)
    (cm : ∑ i, m i ≤ M) (cd : ∑ i, d i ≤ D) :
    ∑ i, q i ≤ 17/100*M+1000/7*D := by
  have h := sum_le_sum (s := univ) (fun i _ => cap i)
  rw [sum_add_distrib, ← mul_sum, ← mul_sum] at h
  linarith

theorem poorSeed (m d : ℝ) (hd : 0 ≤ d) (t : 5/100*m ≥ 64/1000*(m-d/(6/100))-8*d) :
    m ≤ 648*d := by
  linarith

theorem crossed (q z d : ℝ) (hd : 0 ≤ d) (hz : 6/100*z ≤ d)
    (hp : z ≥ 5/100*(64/1000*q-8*d)) : q ≤ 5334*d := by
  linarith

/-- D is in physical price. The remaining variables except cost are masses. -/
theorem privateDebit (mass D cost r b j missed poor early z : ℝ)
    (hm : 0 ≤ mass) (hd : 0 ≤ D)
    (hr : r ≤ 17/100*mass+1000/7*D)
    (hb : b ≤ 17/100*mass+1000/7*D)
    (hj : j ≤ 17/100*mass+1000/7*D)
    (hf : 6/100*missed ≤ D)
    (hp : 5/100*poor ≥ 64/1000*(poor-D/(6/100))-8*D)
    (hz : 6/100*z ≤ D)
    (he : z ≥ 5/100*(64/1000*early-8*D))
    (hc : 107*mass-32*r-24*b-13*j-219*missed-11*(poor+early) ≤ 100000*cost) :
    95*mass ≤ 100000*(cost+D) := by
  have h1 := poorSeed poor D hd hp
  have h2 := crossed early z D hd hz he
  linarith only [hm, hd, hr, hb, hj, hf, h1, h2, hc]

theorem commonSlope (a c f c' f' B B' M w : ℝ)
    (hf : a*f-c ≤ B) (hf' : a*f'-c' ≤ B')
    (h : B ≤ M) (h' : B' ≤ M) (hw : 0 ≤ w) (hw' : w ≤ 1) :
    a*(w*f+(1-w)*f')-(w*c+(1-w)*c') ≤ M := by
  linarith only [mul_le_mul_of_nonneg_left (hf.trans h) hw,
    mul_le_mul_of_nonneg_left (hf'.trans h') (sub_nonneg.mpr hw')]

end AT06

#print axioms AT06.tailControl
#print axioms AT06.pureCap
#print axioms AT06.tapeBound
#print axioms AT06.poorSeed
#print axioms AT06.crossed
#print axioms AT06.privateDebit
#print axioms AT06.commonSlope
