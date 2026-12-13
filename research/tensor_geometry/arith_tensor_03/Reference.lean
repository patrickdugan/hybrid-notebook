import Mathlib.Basic.Real.Basic
import Mathlib.Algebra.Order.BigOperators.Ring.Finset
import Mathlib.Algebra.BigOperators.Intervals
import Mathlib.Tactic.FieldSimp
import Mathlib.Tactic.Linarith
import Mathlib.Tactic.Ring
import Mathlib.Tactic.Positivity

/- Fixed-reference finite scalar certificates. All matrix hypotheses are external. -/
namespace Reference
open Finset

theorem peel (k h new x : ℝ) (hk : 1 < k) (hx : h < x^2)
    (hnew : (k-1)*new = k*h-x^2) : new < h := by
  apply lt_of_mul_lt_mul_left _ (sub_nonneg.mpr hk.le)
  linarith

theorem lastStop (tail x other : ℝ) (h : tail = x^2 + other)
    (ho : 0 ≤ other) : x^2 ≤ tail := by linarith

theorem tieValue (a k t : ℝ) :
    (a + k*t)^2 = (a+t+(k-1)*t)^2 := by ring

theorem thresholdDual (a k t C : ℝ) (_ht : 0 < t) (hc : 0 < C)
    (hv : C = a+k*t) :
    a/C+k*(t/C) = 1 ∧ C*a + (C/t)*(k*t^2) = C^2 := by
  constructor
  · field_simp
    linarith
  · field_simp
    rw [hv]
    ring

theorem inclusionSum {ι : Type} (s : Finset ι) (p : ι → ℝ) (h k : ℝ)
    (hh : 0 < h) (hs : ∑ i ∈ s, p i ^ 2 = k*h) :
    ∑ i ∈ s, p i ^ 2 / h = k := by
  simp only [div_eq_mul_inv, ← sum_mul, hs, mul_assoc, mul_inv_cancel₀ hh.ne', mul_one]

theorem krausMass {ι : Type} (s : Finset ι) (w : ι → ℝ) (x h : ℝ)
    (hx : 0 < x) (hh : 0 < h) (hinc : ∑ i ∈ s, w i = x^2/h) :
    ∑ i ∈ s, w i * (h/x^2) = 1 := by
  rw [← sum_mul, hinc]
  field_simp

theorem branchSum {ι : Type} (s : Finset ι) (w : ι → ℝ) (C : ℝ)
    (hw : ∑ i ∈ s, w i = 1) :
    ∑ i ∈ s, w i * C^2 = C^2 := by rw [← sum_mul, hw, one_mul]

/-- Weighted dual for any assignment or complex matrix after absolute values. -/
theorem weightedOverlap {ι : Type} (s : Finset ι) (p x d : ι → ℝ)
    (hd : ∀ i ∈ s, 0 < d i) (hw : ∑ i ∈ s, p i ^ 2 / d i ≤ 1) :
    (∑ i ∈ s, p i * x i)^2 ≤ ∑ i ∈ s, d i * x i ^ 2 := by
  let z := ∑ i ∈ s, p i * x i
  have h : (∑ i ∈ s, (2*z*(p i*x i) - z^2*(p i^2/d i))) ≤
      ∑ i ∈ s, d i*x i^2 := by
    refine sum_le_sum ?_
    intro i hi
    have hpos := hd i hi
    have hn := div_nonneg (sq_nonneg (d i*x i-z*p i)) hpos.le
    have heq : (d i*x i-z*p i)^2 / d i =
        d i*x i^2 - (2*z*(p i*x i) - z^2*(p i^2/d i)) := by
      field_simp
      ring
    linarith
  rw [sum_sub_distrib, ← mul_sum, ← mul_sum] at h
  change 2*z*z - z^2*(∑ i ∈ s, p i^2/d i) ≤ _ at h
  change z^2 ≤ _
  linarith [mul_le_mul_of_nonneg_left hw (sq_nonneg z)]

theorem assignmentAverage {ι : Type} (s : Finset ι) (w z : ι → ℝ)
    (hw : ∀ i ∈ s, 0 ≤ w i) (hs : ∑ i ∈ s, w i = 1)
    (hz : ∀ i ∈ s, z i ≤ 1) : ∑ i ∈ s, w i * z i ≤ 1 := by
  refine le_trans (b := ∑ i ∈ s, w i) ?_ hs.le
  exact sum_le_sum fun i hi => mul_le_of_le_one_right (hw i hi) (hz i hi)

/-- Joint success weight is explicit. Costs and marginals are unnormalized. -/
theorem commonWitness {ι : Type} (s : Finset ι) (v c price failure : ι → ℝ)
    (f t B P y : ℝ) (ht : 0 < t)
    (h : ∀ i ∈ s, v i ≤ price i + t*c i - B*failure i)
    (hv : f ≤ ∑ i ∈ s, v i) (hy : ∑ i ∈ s, price i = y)
    (hp : ∑ i ∈ s, failure i = 1-P) :
    (f-y+B*(1-P))/t ≤ ∑ i ∈ s, c i := by
  have ha := sum_le_sum h
  rw [sum_sub_distrib, sum_add_distrib, ← mul_sum, ← mul_sum, hp, hy] at ha
  apply (div_le_iff₀ ht).mpr
  linarith

theorem passiveSwap (a b e g : ℝ) (h : b ≤ a) (k : e ≤ g) :
    e*a + g*b ≤ g*a + e*b := by
  linarith [mul_nonneg (sub_nonneg.mpr h) (sub_nonneg.mpr k)]

/-- Include the next cell while charging the previous prefix at its last price. -/
theorem passivePrefix (e p q : ℕ → ℝ) (n : ℕ)
    (he : ∀ i < n, e i ≤ e (i+1))
    (hp : ∀ k ≤ n, 0 ≤ ∑ i ∈ range k, (p i - q i)) :
    (∑ i ∈ range n, e i * (p i-q i)) ≤
    e n * (∑ i ∈ range n, (p i-q i)) := by
  induction n with
  | zero => simp
  | succ m ih =>
    have h := ih (fun i hi => he i (Nat.lt_succ_of_lt hi))
      (fun k hk => hp k (Nat.le_succ_of_le hk))
    refine le_trans ?_ (mul_le_mul_of_nonneg_right (he m (Nat.lt_succ_self m)) (hp (m+1) le_rfl))
    rw [sum_range_succ, sum_range_succ, mul_add]
    exact add_le_add h le_rfl

theorem detMix (x y t : ℝ) (ht : 0 ≤ t) (hu : t ≤ 1) :
    t*(x*(1-x)) + (1-t)*(y*(1-y)) ≤
      (t*x+(1-t)*y)*(1-(t*x+(1-t)*y)) := by
  linarith [mul_nonneg (mul_nonneg ht (sub_nonneg.mpr hu)) (sq_nonneg (x-y))]

/-- Supporting line for any reverse seed and posterior. -/
theorem reverseLine (w c z : ℝ) (hw : 0 ≤ w) (hc : 0 ≤ c)
    (hu : c ≤ 1) (hz : z^2 ≤ 4*w*(1-w)*c*(1-c)) :
    z - (4/5)*c ≤ (4/5)*w + 1/50 := by
  let h := (4/5)*w + 1/50
  have h0 : 0 ≤ h := by unfold h; positivity
  have g : w*(1-w) ≤ h*(h+4/5) := by
    unfold h
    linarith [sq_nonneg (10*w-1)]
  have h1 := mul_le_mul_of_nonneg_right g (mul_nonneg hc (sub_nonneg.mpr hu))
  have h2 : z^2 ≤ (h+(4/5)*c)^2 := by
    linarith [sq_nonneg (h-(2*h+4/5)*c)]
  have h3 : z ≤ h+(4/5)*c := by
    by_contra! hn
    nlinarith
  change z - (4/5)*c ≤ h
  linarith

theorem forwardLine (w z : ℝ) (hw : 0 ≤ w) (hz : z^2 ≤ w*(1-w)) :
    z ≤ (4/5)*w + 241/1000 := by
  by_contra! h
  have h1 : ((4/5)*w + 241/1000)^2 < z^2 := by nlinarith
  linarith [sq_nonneg (1025*w-192)]

theorem prechoice (w q score : ℝ) (hw : w = 3/20) (hq : q ≤ 1/2)
    (hs : score ≤ (4/5)*w + (1-q)*(1/50) + q*(241/1000)) :
    score ≤ 501/2000 := by linarith

theorem feedbackGap (gain : ℝ) (h : 297/1000 ≤ gain) :
    501/2000 < gain-21/500 ∧ 141/1000 < gain-19/125 := by
  constructor <;> linarith
theorem concavePair (u v x y p q : ℝ)
    (h1 : p^2 = u*x) (h2 : q^2 = v*y) (hu : 0 ≤ u) (hy : 0 ≤ y)
    (hv : 0 ≤ v) (hx : 0 ≤ x) :
    (p+q)^2 ≤ (u+v)*(x+y) := by
  have hcross : 2*p*q ≤ u*y + v*x := by
    have hsq : (2*p*q)^2 ≤ (u*y+v*x)^2 := by
      have he : (2*p*q)^2 = 4*(p^2)*(q^2) := by ring
      rw [he, h1, h2]
      linarith [sq_nonneg (u*y-v*x)]
    by_contra! h
    have hh := add_nonneg (mul_nonneg hu hy) (mul_nonneg hv hx)
    nlinarith
  linarith

theorem flatFilter (a b c z f : ℝ) (h : z^2 = c*(1-c))
    (hf : f = a^2+b^2+4*a*b*z) :
    (f-(a^2+b^2))^2 = 16*(a*b)^2*c*(1-c) := by
  have he : (f-(a^2+b^2))^2 = 16*(a*b)^2*z^2 := by rw [hf]; ring
  rw [he, h]
  ring

theorem portfolioFee (q score : ℝ) (hu : q ≤ 1)
    (h : score ≤ (4/5)*(3/20) + (1-q)*(1/50) + q*(241/1000-11/50)) :
    score ≤ 141/1000 := by linarith

theorem weightedTail (g x y z : ℝ) (hg : 0 ≤ g) (hx : 0 ≤ x) (hy : 0 ≤ y)
    (hz : z^2 ≤ 4*g*x*y) : z ≤ x+g*y := by
  have h0 : 0 ≤ x + g*y := by positivity
  have h1 : z^2 ≤ (x+g*y)^2 := by linarith [sq_nonneg (x-g*y)]
  by_contra! h
  nlinarith

theorem tailScale (A B fee : ℝ) (ha : 0 < A) (hb : 0 < B) (hf : 0 ≤ fee) :
    (1/(4*(A+fee)*(B+fee)))*(A+fee) ≤ (1/(4*A*B))*A + fee := by
  have h1 : (1/(4*(A+fee)*(B+fee)))*(A+fee) = 1/(4*(B+fee)) := by
    field_simp
  have h2 : (1/(4*A*B))*A = 1/(4*B) := by field_simp
  rw [h1, h2]
  apply le_trans _ (le_add_of_nonneg_right hf)
  apply one_div_le_one_div_of_le (by positivity)
  linarith

theorem seedLine (v c g r h : ℝ) (hc : 0 ≤ c) (hu : c ≤ 1/2)
    (h0 : v ≤ h) (h1 : (1+g)*v ≤ 2*h+r) :
    (1+(g-1)*c)*v-r*c ≤ h := by
  linarith [mul_le_mul_of_nonneg_left h1 hc,
    mul_le_mul_of_nonneg_left h0 (show 0 ≤ 1-2*c by linarith)]

theorem allocationCap {ι : Type} (s : Finset ι) (x y p : ι → ℝ) (c : ℝ)
    (h : ∀ i ∈ s, (p i-c)*(x i-y i) ≤ 0)
    (hm : ∑ i ∈ s, x i = ∑ i ∈ s, y i) :
    ∑ i ∈ s, p i * x i ≤ ∑ i ∈ s, p i * y i := by
  have hh : (∑ i ∈ s, (p i-c)*(x i-y i)) ≤ 0 := sum_nonpos h
  simp only [sub_mul, mul_sub, sum_sub_distrib, ← mul_sum, hm] at hh
  linarith

end Reference

#print axioms Reference.peel
#print axioms Reference.lastStop
#print axioms Reference.tieValue
#print axioms Reference.thresholdDual
#print axioms Reference.inclusionSum
#print axioms Reference.krausMass
#print axioms Reference.branchSum
#print axioms Reference.weightedOverlap
#print axioms Reference.assignmentAverage
#print axioms Reference.commonWitness
#print axioms Reference.passiveSwap
#print axioms Reference.passivePrefix
#print axioms Reference.detMix
#print axioms Reference.reverseLine
#print axioms Reference.forwardLine
#print axioms Reference.prechoice
#print axioms Reference.feedbackGap
#print axioms Reference.concavePair
#print axioms Reference.flatFilter
#print axioms Reference.portfolioFee
#print axioms Reference.weightedTail
#print axioms Reference.tailScale
#print axioms Reference.seedLine
#print axioms Reference.allocationCap
