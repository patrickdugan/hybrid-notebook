import Mathlib.Basic.Real.Basic
import Mathlib.Algebra.Order.BigOperators.Ring.Finset
import Mathlib.Algebra.BigOperators.Intervals
import Mathlib.Algebra.BigOperators.Group.Finset.Sigma
import Mathlib.Tactic.FieldSimp
import Mathlib.Tactic.Linarith
import Mathlib.Tactic.Ring
import Mathlib.Tactic.Positivity

/- Finite scalar part of the adaptive spectral frontier.
   Inputs to the inequalities are real numbers. No operator axioms. -/
namespace Spectral

open Finset

/-- Weighted Cauchy by a nonnegative quadratic for every multiplier. -/
theorem squareBound {ι : Type} (s : Finset ι) (d a x : ι → ℝ)
    (hd : ∀ i ∈ s, 0 < d i) (y : ℝ) :
    2*y*(∑ i ∈ s, a i*x i) - y^2*(∑ i ∈ s, a i^2/d i) ≤
      ∑ i ∈ s, d i*x i^2 := by
  rw [mul_sum, mul_sum, ← sum_sub_distrib]
  refine sum_le_sum ?_
  intro i hi
  have h := hd i hi
  have hn := div_nonneg (sq_nonneg (d i*x i - y*a i)) h.le
  have he : (d i*x i - y*a i)^2 / d i =
      d i*x i^2 - (2*y*(a i*x i) - y^2*(a i^2/d i)) := by
    field_simp
    ring
  linarith

theorem scalarDual {ι : Type} (s : Finset ι) (e a x : ι → ℝ)
    (t S f : ℝ) (ht : 0 < t) (he : ∀ i ∈ s, 0 ≤ e i)
    (hS : S = ∑ i ∈ s, a i^2/(e i+t)) (hp : 0 < S)
    (norm : ∑ i ∈ s, x i^2 = 1) (hf : f ≤ (∑ i ∈ s, a i*x i)^2) :
    f/S - t ≤ ∑ i ∈ s, e i*x i^2 := by
  let u := ∑ i ∈ s, a i*x i
  have h := squareBound s (fun i => e i+t) a x
    (fun i hi => add_pos_of_nonneg_of_pos (he i hi) ht) (u/S)
  rw [← hS] at h
  have eq : 2*(u/S)*u - (u/S)^2*S = u^2/S := by
    field_simp
    ring
  change 2*(u/S)*u - (u/S)^2*S ≤ _ at h
  rw [eq] at h
  simp only [add_mul, sum_add_distrib, ← mul_sum, norm, mul_one] at h
  exact sub_le_iff_le_add.mpr ((div_le_div_of_nonneg_right hf hp.le).trans h)

theorem profileEquality (S B t : ℝ) (_hs : 0 < S) (_hb : 0 < B) :
    (S^2/B)/S - t = S/B - t := by
  field_simp

theorem profileCost {ι : Type} (s : Finset ι) (e l : ι → ℝ)
    (B t : ℝ) (hd : ∀ i ∈ s, 0 < e i+t) (hb : 0 < B)
    (hB : B = ∑ i ∈ s, l i/(e i+t)^2) :
    ∑ i ∈ s, e i * (l i/(e i+t)^2/B) =
      (∑ i ∈ s, l i/(e i+t))/B - t := by
  have hn : ∑ i ∈ s, l i/(e i+t)^2/B = 1 := by
    simp only [div_eq_mul_inv _ B, ← sum_mul, ← hB, mul_inv_cancel₀ hb.ne']
  apply eq_sub_of_add_eq
  calc
    _ = ∑ i ∈ s, (e i * (l i/(e i+t)^2/B) + t * (l i/(e i+t)^2/B)) := by
        rw [sum_add_distrib, ← mul_sum, hn, mul_one]
    _ = _ := by
        rw [div_eq_mul_inv _ B, sum_mul]
        refine sum_congr rfl ?_
        intro i hi
        have h := hd i hi
        field_simp

def pref (p : ℕ → ℝ) (n : ℕ) : ℝ := ∑ i ∈ range n, p i
def passive (e p : ℕ → ℝ) (n : ℕ) : ℝ := ∑ i ∈ range n, e i * p i

/-- Finite summation by parts in prefix form. -/
theorem gapSum (e p : ℕ → ℝ) (n : ℕ) :
    passive e p n + ∑ i ∈ range n, (e (i+1)-e i)*pref p (i+1) =
      e n * pref p n := by
  induction n with
  | zero => simp [passive, pref]
  | succ n ih =>
    have hp : pref p (n+1) = pref p n + p n := sum_range_succ _ _
    have hc : passive e p (n+1) = passive e p n + e n*p n := sum_range_succ _ _
    rw [hc, sum_range_succ, hp]
    linarith

theorem majorization (e p q : ℕ → ℝ) (n : ℕ)
    (he : ∀ i < n, e i ≤ e (i+1))
    (hm : pref p n = pref q n)
    (hp : ∀ k ≤ n, pref q k ≤ pref p k) :
    passive e p n ≤ passive e q n := by
  have hgap : (∑ i ∈ range n, (e (i+1)-e i)*pref q (i+1)) ≤
      ∑ i ∈ range n, (e (i+1)-e i)*pref p (i+1) := by
    refine sum_le_sum ?_
    intro i hi
    exact mul_le_mul_of_nonneg_left (hp _ (mem_range.mp hi))
      (sub_nonneg.mpr (he _ (mem_range.mp hi)))
  have h := gapSum e p n
  rw [hm] at h
  linarith [gapSum e q n]

/-- A threshold separating the leading and remaining eigenvalues
    proves the Ky Fan inequality for fractional diagonal weights. -/
theorem kyFan {ι : Type} (s : Finset ι) (p z w : ι → ℝ) (c : ℝ)
    (hw : ∀ i ∈ s, 0 ≤ w i ∧ w i ≤ 1)
    (hz : ∀ i ∈ s, (z i = 1 ∧ c ≤ p i) ∨ (z i = 0 ∧ p i ≤ c))
    (hm : ∑ i ∈ s, w i = ∑ i ∈ s, z i) :
    ∑ i ∈ s, p i * w i ≤ ∑ i ∈ s, p i * z i := by
  have h : ∑ i ∈ s, (p i-c)*w i ≤ ∑ i ∈ s, (p i-c)*z i := by
    refine sum_le_sum ?_
    intro i hi
    rcases hz i hi with ⟨h1,h2⟩ | ⟨h1,h2⟩
    · rw [h1]
      exact mul_le_mul_of_nonneg_left (hw i hi).2 (sub_nonneg.mpr h2)
    · rw [h1, mul_zero]
      exact mul_nonpos_of_nonpos_of_nonneg (sub_nonpos.mpr h2) (hw i hi).1
  simp only [sub_mul, sum_sub_distrib, ← mul_sum, hm] at h
  linarith

/-- Diagonal product-basis table after sorting cells by joint cost.
    Only the receiver marginal and the diagonal prefix comparisons are needed. -/
theorem crossing {I J : Type} [Fintype I] [Fintype J] {n : ℕ}
    (cells : Fin n ≃ I × J) (u : I → ℝ) (v : J → ℝ) (a : I → ℝ)
    (d : I → J → ℝ) (e b q : ℕ → ℝ)
    (hr : ∀ i, ∑ j, d i j = a i)
    (hs : ∀ i : Fin n, e i.val = u (cells i).1 + v (cells i).2)
    (hd : ∀ i : Fin n, q i.val = d (cells i).1 (cells i).2)
    (he : ∀ i < n, e i ≤ e (i+1))
    (hm : pref b n = pref q n)
    (hp : ∀ k ≤ n, pref q k ≤ pref b k) :
    passive e b n ≤ (∑ i, u i * a i) + ∑ i, ∑ j, v j * d i j := by
  apply (majorization e b q n he hm hp).trans
  apply le_of_eq
  have hid : passive e q n = ∑ i : Fin n, e i.val * q i.val := by
    rw [sum_fin_eq_sum_range]
    exact sum_congr rfl fun i hi => by simp [mem_range.mp hi]
  rw [hid, Fintype.sum_equiv cells (fun i => e i.val*q i.val)
    (fun z => (u z.1 + v z.2) * d z.1 z.2) (fun i => by rw [hs, hd])]
  rw [Fintype.sum_prod_type]
  simp only [add_mul, sum_add_distrib, ← mul_sum, hr]

/-- Average decrease through local instruments in subnormalized form. -/
theorem localStep {ι : Type} (s : Finset ι) (e a : ℕ → ℝ)
    (b : ι → ℕ → ℝ) (n : ℕ) (he : ∀ i < n, e i ≤ e (i+1))
    (hm : pref (fun j => ∑ i ∈ s, b i j) n = pref a n)
    (hp : ∀ k ≤ n, pref a k ≤ pref (fun j => ∑ i ∈ s, b i j) k) :
    ∑ i ∈ s, passive e (b i) n ≤ passive e a n := by
  have h := majorization e _ _ n he hm hp
  unfold passive at *
  simp only [mul_sum] at h
  rw [sum_comm] at h
  exact h

theorem telescope (p c : ℕ → ℝ) (h0 : p 0 = 0)
    (step : ∀ k, p (k+1) ≤ p k + c k) (n : ℕ) :
    p n ≤ ∑ i ∈ range n, c i := by
  induction n with
  | zero => simp [h0]
  | succ n ih =>
    rw [sum_range_succ]
    exact (step n).trans (add_le_add_left ih _)

/-- Affine transmission-count certificate for the price mixture. -/
theorem countDual {ι : Type} (s : Finset ι) (p f c k : ι → ℝ)
    (α δ τ T : ℝ) (hp : ∀ i ∈ s, 0 ≤ p i) (hs : ∑ i ∈ s, p i = 1)
    (hd : 0 ≤ δ) (ht : ∑ i ∈ s, p i * k i ≤ T)
    (h : ∀ i ∈ s, α * f i ≤ c i + τ + δ * k i) :
    α * (∑ i ∈ s, p i * f i) - τ - δ*T ≤ ∑ i ∈ s, p i*c i := by
  have hh : (∑ i ∈ s, α*(p i*f i)) ≤
      ∑ i ∈ s, (p i*c i + τ*p i + δ*(p i*k i)) := by
    refine sum_le_sum ?_
    intro i hi
    linarith [mul_le_mul_of_nonneg_left (h i hi) (hp i hi)]
  rw [sum_add_distrib, sum_add_distrib, ← mul_sum, ← mul_sum, ← mul_sum, hs] at hh
  linarith [mul_le_mul_of_nonneg_left ht hd]

theorem tangent (n : ℕ) (x : ℝ) (hx : 0 ≤ x) :
    0 ≤ x^(n+1) - (n+1 : ℝ)*x + n := by
  induction n with
  | zero => simp
  | succ n ih =>
    push_cast
    have h := mul_nonneg hx ih
    have g := mul_nonneg (show 0 ≤ (n:ℝ)+1 by positivity) (sq_nonneg (x-1))
    rw [pow_succ x (n+1)]
    linarith

/-- Scale-free optimization. x is optimal beta divided by trial beta.
    J=(p+1)A at the normalized optimum. -/
theorem heatOpt (p : ℕ) (A x : ℝ) (ha : 0 ≤ A) (hx : 0 ≤ x) :
    ((p+1 : ℝ)*A - A*x^p)*x ≤ p*A ∧
    ((p+1 : ℝ)*A - A*1^p)*1 = p*A := by
  constructor
  · have h := mul_nonneg ha (tangent p x hx)
    rw [pow_succ] at h
    linarith
  · simp only [one_pow, mul_one]
    ring

end Spectral

#print axioms Spectral.squareBound
#print axioms Spectral.scalarDual
#print axioms Spectral.profileEquality
#print axioms Spectral.profileCost
#print axioms Spectral.gapSum
#print axioms Spectral.majorization
#print axioms Spectral.kyFan
#print axioms Spectral.crossing
#print axioms Spectral.localStep
#print axioms Spectral.telescope
#print axioms Spectral.countDual
#print axioms Spectral.tangent
#print axioms Spectral.heatOpt
