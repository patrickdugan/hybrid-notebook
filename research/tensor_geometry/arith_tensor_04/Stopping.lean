import Mathlib.Basic.Real.Basic
import Mathlib.Algebra.Order.BigOperators.Ring.Finset
import Mathlib.Algebra.BigOperators.Intervals
import Mathlib.Tactic.FieldSimp
import Mathlib.Tactic.Linarith
import Mathlib.Tactic.Ring
import Mathlib.Tactic.Positivity

/- Scalar core of AT-04. No matrix, separation or operational axioms. -/
namespace Stop
open Finset

noncomputable def back (B : ℝ) : ℕ → ℝ × ℝ
  | 0 => (1, 1)
  | n+1 =>
    let z := back B n
    let h := max z.1 (z.2/B)
    (h, z.2+h)

theorem start (B : ℝ) (hb : 0 < B) (n : ℕ) (h : (n : ℝ) ≤ B) :
    back B n = (1, (n:ℝ)+1) := by
  induction n with
  | zero => simp [back]
  | succ n ih =>
    push_cast at h ⊢
    have h1 : ((n:ℝ)+1)/B ≤ 1 := (div_le_iff₀ hb).mpr (by linarith)
    rw [back, ih (by linarith)]
    simp only [max_eq_left h1]

theorem grow (B t : ℝ) (hb : 0 < B) (ht : 0 ≤ t) :
    max t ((B+1)*t/B) = t*(1+1/B) := by
  have h : t ≤ (B+1)*t/B := (le_div_iff₀ hb).mpr (by linarith)
  rw [max_eq_right h]
  field_simp

theorem closedForm (B : ℝ) (q m : ℕ) (hb : 0 < B)
    (hq : (q:ℝ) ≤ B) (hu : B < (q:ℝ)+1) :
    back B (q+1+m) =
      (((q:ℝ)+1)/B*(1+1/B)^m, (B+1)*(((q:ℝ)+1)/B*(1+1/B)^m)) := by
  induction m with
  | zero =>
    have h1 : 1 ≤ ((q:ℝ)+1)/B := (le_div_iff₀ hb).mpr (by linarith)
    rw [Nat.add_zero, back, start B hb q hq]
    simp only [max_eq_right h1, pow_zero, mul_one, Prod.mk.injEq, true_and]
    field_simp
  | succ m ih =>
    rw [Nat.add_succ, back, ih]
    have ht : 0 ≤ ((q:ℝ)+1)/B*(1+1/B)^m := by positivity
    simp only [grow B _ hb ht, Prod.mk.injEq]
    rw [pow_succ]
    constructor
    · ring
    · field_simp

theorem backwardBound (B : ℝ) (s : ℕ → ℝ) (hb : 0 < B)
    (h0 : 0 ≤ s 0) (n : ℕ) (hs : ∀ i < n, s i ≤ s (i+1))
    (ht : ∀ i < n, (∑ j ∈ range (i+1), s j) ≤ B*s (i+1)) :
    (back B n).1 * s 0 ≤ s n ∧
      (back B n).2 * s 0 ≤ ∑ j ∈ range (n+1), s j := by
  induction n with
  | zero => simp [back]
  | succ n ih =>
    obtain ⟨p, t⟩ := ih (fun i h => hs i (Nat.lt_succ_of_lt h))
      (fun i h => ht i (Nat.lt_succ_of_lt h))
    have f : (back B (n+1)).1 * s 0 ≤ s (n+1) := by
      rw [back]
      change max _ _ * _ ≤ _
      rw [max_mul_of_nonneg _ _ h0]
      refine max_le (p.trans (hs n (Nat.lt_succ_self n))) ?_
      rw [div_mul_eq_mul_div]
      apply (div_le_iff₀ hb).mpr
      linarith [ht n (Nat.lt_succ_self n)]
    refine ⟨f, ?_⟩
    have add : (back B (n+1)).2 = (back B n).2 + (back B (n+1)).1 := by rfl
    rw [add, add_mul, sum_range_succ]
    exact add_le_add t f

theorem preShift (M p B : ℝ) (h : p+M ≤ B*p) :
    M ≤ (B-1)*p := by linarith

/- D is the score lost to truncation. g bounds the preceding depth.
   The second coordinate in the proof is the deficit A-v. -/
theorem combine (g A d v D : ℝ) (ha : 0 < A) (hd : 0 ≤ g)
    (hstop : D ≤ v) (hgo : (A-g)*D ≤ g*(A-v-d)) :
    D ≤ g*(1-d/A) := by
  have h : A*D ≤ g*(A-d) := by
    nlinarith [mul_le_mul_of_nonneg_left hstop hd]
  have he : g*(1-d/A) = g*(A-d)/A := by field_simp
  rw [he, le_div_iff₀ ha]
  linarith

theorem deficitStep (A g d D v : ℝ) (h0 : 0 ≤ g)
    (hd : 0 ≤ d) (ha : 0 < A)
    (h : D ≤ v) (hgo : (A-g)*D ≤ g*(A-v-d)) :
    (A-g*(1-d/A))*D ≤ g*(1-d/A)*(A-v) := by
  have id : A*(g*d/A) = g*d := by field_simp
  have aux := mul_le_mul_of_nonneg_left h (div_nonneg (mul_nonneg h0 hd) ha.le)
  have he : g*(1-d/A) = g-g*d/A := by ring
  rw [he]
  linarith

theorem firstCut (A d D v : ℝ) (hd : 0 ≤ d) (hh : d ≤ A)
    (h1 : D ≤ v) (h2 : v ≤ A-d) :
    D ≤ A-d ∧ d*D ≤ (A-d)*(A-v) := by
  have h := h1.trans h2
  refine ⟨h, ?_⟩
  nlinarith [mul_le_mul_of_nonneg_left h hd,
    mul_le_mul_of_nonneg_left h2 (sub_nonneg.mpr hh)]

theorem geometricStep (A d : ℝ) (k : ℕ) :
    (A*(1-d/A)^(k+1))*(1-d/A) = A*(1-d/A)^(k+1+1) := by
  rw [pow_succ _ (k+1), mul_assoc]

theorem sharpCoin (A d v : ℝ) (ha : 0 < A) :
    (d/A)*A+(1-d/A)*v-d = (1-d/A)*v := by field_simp; ring

theorem restore (error s x : ℝ) (hs : 0 < s) (he : 0 ≤ error)
    (hx : x ≤ error) :
    (1-error/(error+s))*x + error/(error+s)*(-s) ≤ 0 := by
  have hp : 0 < error+s := by positivity
  field_simp
  nlinarith [mul_le_mul_of_nonneg_right hx hs.le]

theorem positiveNormal (u z : ℝ) (hz : z < 0)
    (h : 0 ≤ u+z) : 0 < u := by linarith

theorem multipliers {ι : Type} (s : Finset ι) (l m : ι → ℝ)
    (a sf C L : ℝ) (hs : 0 < sf) (hl : ∀ i ∈ s, 0 ≤ l i)
    (hm : ∀ i ∈ s, 0 ≤ m i)
    (h : L ≤ C - a*sf - ∑ i ∈ s, l i * m i) :
    a*sf + (∑ i ∈ s, l i * m i) ≤ C-L ∧ a ≤ (C-L)/sf := by
  have hp : 0 ≤ ∑ i ∈ s, l i * m i := sum_nonneg fun i hi => mul_nonneg (hl i hi) (hm i hi)
  constructor
  · linarith
  · rw [le_div_iff₀ hs]
    linarith

theorem transfer (M K score V Vk e : ℝ)
    (hu : K = score - Vk) (hl : score - V ≤ M) (h : V-Vk ≤ e) :
    K - M ≤ e := by linarith

theorem residual {ι : Type} (s : Finset ι) (d p : ι → ℝ)
    (u f eta B : ℝ) (he : 0 ≤ eta) (h : ∀ i ∈ s, d i ≤ eta*p i)
    (hn : (∑ i ∈ s, p i) ≤ B) (ht : f ≤ u + ∑ i ∈ s, d i) :
    f ≤ u+eta*B := by
  have hh := sum_le_sum h
  rw [← mul_sum] at hh
  linarith [mul_le_mul_of_nonneg_left hn he]

theorem weighted {ι : Type} (s : Finset ι) (p x d : ι → ℝ)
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
        d i*x i^2 - (2*z*(p i*x i) - z^2*(p i^2/d i)) := by field_simp; ring
    linarith
  rw [sum_sub_distrib, ← mul_sum, ← mul_sum] at h
  change 2*z*z - z^2*(∑ i ∈ s, p i^2/d i) ≤ _ at h
  change z^2 ≤ _
  linarith [mul_le_mul_of_nonneg_left hw (sq_nonneg z)]

theorem autoMenu (a z fee r : ℝ) (h : z ≤ r*a) (hc : (r-1)*a ≤ fee) :
    z ≤ a+fee := by linarith

theorem sortPrice (x y a b : ℝ) (hx : 0 < y) (hxy : y ≤ x)
    (ha : 0 ≤ b) (hab : b ≤ a) : a^2/x+b^2/y ≤ a^2/y+b^2/x := by
  have hp := hx.trans_le hxy
  have h : 0 ≤ a^2-b^2 := by nlinarith
  field_simp
  nlinarith [mul_nonneg h (sub_nonneg.mpr hxy)]

theorem tangent (w z y : ℝ) (hz : 0 < z) (hy : 0 < y) :
    w^2/z ≥ 2*w^2/y - (w^2/y^2)*z := by
  field_simp
  nlinarith [sq_nonneg (w*(z-y))]

theorem uniformCut (A b d : ℝ) (k : ℕ) (hb : 0 < b)
    (ha : b ≤ A) (hd : 0 ≤ d) (hs : d ≤ b) :
    b*(1-d/b)^(k+1) ≤ A*(1-d/A)^(k+1) := by
  have h1 : 0 ≤ 1-d/b := sub_nonneg.mpr ((div_le_one hb).mpr hs)
  have h2 : 1-d/b ≤ 1-d/A := sub_le_sub_left (div_le_div_of_nonneg_left hd hb ha) _
  exact mul_le_mul ha (pow_le_pow_left₀ h1 h2 _) (pow_nonneg h1 _) (hb.le.trans ha)

theorem freqCut (M K A d e : ℝ) (k : ℕ)
    (h : K-M ≤ A*(1-d/A)^(k+1)) (hc : A*(1-d/A)^(k+1) ≤ e) :
    K ≤ M+e := by linarith

theorem pricedFloor {ι : Type} (s : Finset ι) (q p : ι → ℝ) (d : ℝ)
    (hc : ∀ i ∈ s, d*p i ≤ q i) :
    d*(∑ i ∈ s, p i) ≤ ∑ i ∈ s, q i := by
  rw [mul_sum]
  exact sum_le_sum hc

theorem nestedGaps {ι : Type} (s : Finset ι) (g p q : ι → ℝ)
    (hg : ∀ i ∈ s, 0 ≤ g i) (hp : ∀ i ∈ s, q i ≤ p i) :
    ∑ i ∈ s, g i*q i ≤ ∑ i ∈ s, g i*p i := by
  exact sum_le_sum fun i hi => mul_le_mul_of_nonneg_left (hp i hi) (hg i hi)

theorem averageAssignments {ι : Type} (s : Finset ι) (p f : ι → ℝ)
    (hp : ∀ i ∈ s, 0 ≤ p i) (hs : ∑ i ∈ s, p i = 1)
    (hf : ∀ i ∈ s, f i ≤ 1) : ∑ i ∈ s, p i*f i ≤ 1 := by
  exact le_trans (sum_le_sum fun i hi =>
    mul_le_of_le_one_right (hp i hi) (hf i hi)) hs.le

/-- Full and capped values of one finite scalar decision tree.
   A binary mixture permits arbitrary finite outcome distributions.
   After cutting, prefer a free abort to a negative continuation. -/
inductive Pair (A d : ℝ) : ℕ → ℝ → ℝ → Prop
  | leaf (k : ℕ) (r : ℝ) (hr : 0 ≤ r) (hi : r ≤ A) : Pair A d k r r
  | mix {k : ℕ} {x y z w : ℝ} (p : ℝ) (hp : 0 ≤ p) (hq : p ≤ 1)
      (u : Pair A d k x y) (v : Pair A d k z w) :
      Pair A d k (p*x+(1-p)*z) (p*y+(1-p)*w)
  | free {k : ℕ} {x y : ℝ} (c : ℝ) (hc : 0 ≤ c) (u : Pair A d k x y) :
      Pair A d k (x-c) (max 0 (y-c))
  | cut (x c : ℝ) (hx : x ≤ A) (hc : d ≤ c) : Pair A d 0 (x-c) 0
  | paid {k : ℕ} {x y : ℝ} (c : ℝ) (hc : d ≤ c) (u : Pair A d k x y) :
      Pair A d (k+1) (x-c) (max 0 (y-c))

noncomputable def gap (A d : ℝ) (k : ℕ) := A*(1-d/A)^(k+1)

theorem gapRange (A d : ℝ) (k : ℕ) (ha : 0 < A) (hd : 0 ≤ d) (hu : d ≤ A) :
    0 ≤ gap A d k ∧ gap A d k ≤ A := by
  have h : 0 ≤ 1-d/A := sub_nonneg.mpr ((div_le_one ha).mpr hu)
  have h1 : 1-d/A ≤ 1 := sub_le_self _ (div_nonneg hd ha.le)
  unfold gap
  exact ⟨by positivity, mul_le_of_le_one_right ha.le (pow_le_one₀ h h1)⟩

theorem pairBound {A d x y : ℝ} {k : ℕ} (ha : 0 < A) (hd : 0 ≤ d) (hu : d ≤ A)
    (t : Pair A d k x y) :
    x ≤ A ∧ 0 ≤ y ∧ x-y ≤ gap A d k ∧
    (A-gap A d k)*(x-y) ≤ gap A d k*(A-x) := by
  induction t with
  | leaf k r hr hi =>
    obtain ⟨h, _⟩ := gapRange A d k ha hd hu
    simp only [sub_self, mul_zero]
    exact ⟨hi, hr, h, mul_nonneg h (sub_nonneg.mpr hi)⟩
  | @mix k x y z w p hp hq _ _ l r =>
    have hn := sub_nonneg.mpr hq
    obtain ⟨la, lb, lc, ld⟩ := l
    obtain ⟨ra, rb, rc, rd⟩ := r
    refine ⟨?_, add_nonneg (mul_nonneg hp lb) (mul_nonneg hn rb), ?_, ?_⟩
    · linarith [mul_le_mul_of_nonneg_left la hp, mul_le_mul_of_nonneg_left ra hn]
    · linarith [mul_le_mul_of_nonneg_left lc hp, mul_le_mul_of_nonneg_left rc hn]
    · linarith [mul_le_mul_of_nonneg_left ld hp, mul_le_mul_of_nonneg_left rd hn]
  | @free k x y c hc _ ih =>
    obtain ⟨h, h1⟩ := gapRange A d k ha hd hu
    obtain ⟨ia, _, ic, id⟩ := ih
    have h2 : x-c-max 0 (y-c) ≤ x-y := by linarith [le_max_right (0:ℝ) (y-c)]
    refine ⟨by linarith, le_max_left _ _, h2.trans ic, ?_⟩
    linarith [mul_le_mul_of_nonneg_left h2 (sub_nonneg.mpr h1), mul_nonneg h hc]
  | cut x c hx hc =>
    have h : gap A d 0 = A-d := by unfold gap; simp; field_simp
    rw [h]
    exact ⟨by linarith, le_rfl, by linarith, by
      rw [sub_sub_cancel]
      exact (firstCut A d _ (x-c) hd hu (by linarith) (by linarith)).2⟩
  | @paid k x y c hc _ ih =>
    obtain ⟨h, h1⟩ := gapRange A d k ha hd hu
    obtain ⟨ia, _, _, id⟩ := ih
    have h2 : x-c-max 0 (y-c) ≤ x-y := by linarith [le_max_right (0:ℝ) (y-c)]
    have h3 : x-c-max 0 (y-c) ≤ x-c := sub_le_self _ (le_max_left _ _)
    have h4 : (A-gap A d k)*(x-c-max 0 (y-c)) ≤ gap A d k*(A-(x-c)-d) := by
      linarith [mul_le_mul_of_nonneg_left h2 (sub_nonneg.mpr h1),
        mul_le_mul_of_nonneg_left hc h]
    have he : gap A d (k+1) = gap A d k*(1-d/A) := (geometricStep A d k).symm
    rw [he]
    exact ⟨by linarith, le_max_left _ _, combine _ _ _ _ _ ha h h3 h4,
      deficitStep _ _ _ _ _ h hd ha h3 h4⟩

/-- At the supporting capped multiplier, weak duality suffices on
    the unrestricted side. Neither scalar optimum need be attained. -/
theorem constrainedStopping (A d M Mk b V Vk : ℝ) (k : ℕ)
    (ha : 0 < A) (hd : 0 ≤ d) (hu : d ≤ A)
    (support : Mk = b - Vk) (weak : b - V ≤ M)
    (T : ℝ → ℝ → Prop) (sound : ∀ x y, T x y → Pair A d k x y)
    (full : ∀ z : ℝ, (∀ x y, T x y → x ≤ z) → V ≤ z)
    (capped : ∀ x y, T x y → y ≤ Vk) :
    Mk - M ≤ gap A d k := by
  apply transfer M Mk b V Vk _ support weak
  have aux : V ≤ Vk + gap A d k := by
    apply full
    intro x y t
    linarith [(pairBound ha hd hu (sound x y t)).2.2.1, capped x y t]
  linarith

end Stop

#print axioms Stop.start
#print axioms Stop.grow
#print axioms Stop.closedForm
#print axioms Stop.backwardBound
#print axioms Stop.preShift
#print axioms Stop.combine
#print axioms Stop.deficitStep
#print axioms Stop.firstCut
#print axioms Stop.geometricStep
#print axioms Stop.sharpCoin
#print axioms Stop.restore
#print axioms Stop.positiveNormal
#print axioms Stop.multipliers
#print axioms Stop.transfer
#print axioms Stop.residual
#print axioms Stop.weighted
#print axioms Stop.autoMenu
#print axioms Stop.sortPrice
#print axioms Stop.tangent
#print axioms Stop.uniformCut
#print axioms Stop.freqCut
#print axioms Stop.pricedFloor
#print axioms Stop.nestedGaps
#print axioms Stop.averageAssignments
#print axioms Stop.gapRange
#print axioms Stop.pairBound
#print axioms Stop.constrainedStopping
