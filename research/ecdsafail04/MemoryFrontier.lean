import Mathlib.Tactic
import Mathlib.Algebra.Order.BigOperators.Ring.Finset

/-! The scalar integer-qubit frontier. Fidelity is expressed in units D*F
until the final division, avoiding unnecessary divisions by D. This module
does not assume any result about a quantum circuit. -/

open scoped BigOperators
namespace MemoryFrontier
noncomputable section

def cap (D : ℝ) (m : ℕ) : ℝ := min D ((2 : ℝ)^m)
def slope (k : ℕ) : ℝ := ((2 : ℝ)^k - 1) / k

theorem slope_nonneg (k : ℕ) : 0 ≤ slope k := by
  unfold slope
  have h : (1 : ℝ) ≤ 2^k := one_le_pow₀ (by norm_num)
  exact div_nonneg (sub_nonneg.mpr h) (by positivity)

theorem slope_mul (k : ℕ) (hk : 0 < k) : slope k * k = (2 : ℝ)^k - 1 := by
  unfold slope
  exact div_mul_cancel₀ _ (by exact_mod_cast Nat.ne_of_gt hk)

/-- Increasing secant slope of the exponential on nonnegative integers. -/
theorem slope_mono : Monotone slope := by
  apply monotone_nat_of_le_succ
  intro k
  by_cases hk : k = 0
  · subst k
    norm_num [slope]
  · have hkr : (0 : ℝ) < k := by exact_mod_cast Nat.pos_of_ne_zero hk
    have hk1 : (1 : ℝ) ≤ k := by exact_mod_cast Nat.one_le_iff_ne_zero.mpr hk
    have hp : 0 ≤ (2 : ℝ)^k := by positivity
    unfold slope
    rw [Nat.cast_succ, pow_succ]
    apply (div_le_div_iff₀ hkr (by positivity : (0 : ℝ) < (k : ℝ)+1)).2
    nlinarith [mul_nonneg (sub_nonneg.mpr hk1) hp]

theorem exponential_chord (m k : ℕ) (hmk : m ≤ k) :
    (2 : ℝ)^m ≤ 1 + slope k * m := by
  by_cases hm : m = 0
  · subst m
    simp
  · have hmp : 0 < m := Nat.pos_of_ne_zero hm
    have h := mul_le_mul_of_nonneg_right (slope_mono hmk) (by positivity : 0 ≤ (m : ℝ))
    rw [slope_mul m hmp] at h
    linarith

/-- General support through (0,1), for a ceiling K equal to k or k+1. -/
theorem support_zero (D : ℝ) (k K : ℕ) (hK : K ≤ k+1) (s : ℝ)
    (hs : 0 ≤ s) (hslope : slope k ≤ s) (hsat : D ≤ 1 + s*K) (m : ℕ) :
    cap D m ≤ 1 + s*m := by
  by_cases hmk : m ≤ k
  · apply (min_le_right D _).trans
    apply (exponential_chord m k hmk).trans
    have hm0 : 0 ≤ (m : ℝ) := by positivity
    have hh := mul_le_mul_of_nonneg_right hslope hm0
    linarith
  · have hKm : K ≤ m := hK.trans (Nat.succ_le_of_lt (Nat.lt_of_not_ge hmk))
    have hm : (K : ℝ) ≤ m := by exact_mod_cast hKm
    have hh := mul_le_mul_of_nonneg_left hm hs
    exact (min_le_left D _).trans (hsat.trans (by linarith))

/-- Straight hull: one supporting line is sufficient. -/
theorem straight_support (D : ℝ) (k K : ℕ) (hD : 1 ≤ D)
    (hK0 : 0 < K) (hK : K ≤ k+1) (hs : slope k ≤ (D-1)/K) (m : ℕ) :
    cap D m ≤ 1 + ((D-1)/K)*m := by
  have hz : (0 : ℝ) < K := by exact_mod_cast hK0
  apply support_zero D k K hK ((D-1)/K) (div_nonneg (sub_nonneg.mpr hD) hz.le) hs
  have he : ((D-1)/(K:ℝ)) * K = D-1 := by field_simp
  linarith

/-- Split hull: the first supporting line through the origin level. -/
theorem split_support_left (D : ℝ) (k : ℕ) (hk : 0 < k)
    (hs : D - (2 : ℝ)^k ≤ slope k) (m : ℕ) :
    cap D m ≤ 1 + slope k*m := by
  apply support_zero D k (k+1) le_rfl (slope k) (slope_nonneg k) le_rfl
  rw [Nat.cast_succ, mul_add, mul_one, slope_mul k hk]
  linarith

/-- The other split-hull supporting line passes through (k,2^k)
and (k+1,D). The tail is saturated at D. -/
theorem split_support_right (D : ℝ) (k : ℕ) (hk : 0 < k)
    (hD : (2 : ℝ)^k ≤ D) (hs : D - (2 : ℝ)^k ≤ slope k) (m : ℕ) :
    cap D m ≤ (2 : ℝ)^k + (D-(2 : ℝ)^k)*((m : ℝ)-k) := by
  by_cases hmk : m ≤ k
  · have hm : (m : ℝ) ≤ k := by exact_mod_cast hmk
    have h := exponential_chord m k hmk
    have hsk := slope_mul k hk
    have hprod := mul_nonneg (sub_nonneg.mpr hs) (sub_nonneg.mpr hm)
    have hline : 1+slope k*m ≤ (2 : ℝ)^k+(D-(2 : ℝ)^k)*((m : ℝ)-k) := by
      nlinarith
    exact (min_le_right D _).trans (h.trans hline)
  · have hm : (k : ℝ)+1 ≤ m := by
      exact_mod_cast Nat.succ_le_of_lt (Nat.lt_of_not_ge hmk)
    have hprod := mul_nonneg (sub_nonneg.mpr hD) (show 0 ≤ (m:ℝ)-k-1 by linarith)
    apply (min_le_left D _).trans
    nlinarith

variable {H : Type*} [Fintype H]

def avg (p : H → ℝ) (x : H → ℝ) : ℝ := ∑ h, p h * x h
def cost (p : H → ℝ) (m : H → ℕ) : ℝ := avg p (fun h => (m h : ℝ))

theorem avg_mono (p : H → ℝ) (hp : ∀ h, 0 ≤ p h) (x y : H → ℝ)
    (hxy : ∀ h, x h ≤ y h) : avg p x ≤ avg p y := by
  apply Finset.sum_le_sum
  intro h _
  exact mul_le_mul_of_nonneg_left (hxy h) (hp h)

theorem avg_affine (p : H → ℝ) (hn : ∑ h, p h = 1)
    (a s : ℝ) (x : H → ℝ) :
    avg p (fun h => a+s*x h) = a+s*avg p x := by
  unfold avg
  simp only [mul_add, Finset.sum_add_distrib]
  rw [← Finset.sum_mul, hn, one_mul, Finset.mul_sum]
  congr 1
  apply Finset.sum_congr rfl
  intro h _
  ring

theorem cost_nonneg (p : H → ℝ) (hp : ∀ h, 0 ≤ p h) (m : H → ℕ) :
    0 ≤ cost p m := Finset.sum_nonneg (fun h _ => mul_nonneg (hp h) (by positivity))

/-- All later expected-cost results use this one finite weighted support lemma. -/
theorem bound_from_support (D F : ℝ) (p : H → ℝ) (m : H → ℕ)
    (hp : ∀ h, 0 ≤ p h) (hn : ∑ h, p h = 1)
    (hf : D*F ≤ avg p (fun h => cap D (m h)))
    (a s : ℝ) (hs : ∀ j, cap D j ≤ a+s*j) :
    D*F ≤ a+s*cost p m := by
  have hh := avg_mono p hp _ _ (fun h => hs (m h))
  rw [avg_affine p hn] at hh
  exact hf.trans hh

/-- A lower bound for the straight hull, with the factor K written
explicitly. No choice of a particular distribution is assumed. -/
theorem straight_cost (D F : ℝ) (p : H → ℝ) (m : H → ℕ)
    (hp : ∀ h, 0 ≤ p h) (hn : ∑ h, p h = 1)
    (hf : D*F ≤ avg p (fun h => cap D (m h)))
    (k K : ℕ) (hD : 1 < D) (hK0 : 0 < K) (hK : K ≤ k+1)
    (hs : slope k ≤ (D-1)/K) :
    max 0 ((D*F-1)/((D-1)/K)) ≤ cost p m := by
  have hk : (0:ℝ) < K := by exact_mod_cast hK0
  have hpos : 0 < (D-1)/(K:ℝ) := div_pos (by linarith) hk
  have h := bound_from_support D F p m hp hn hf 1 ((D-1)/K)
    (straight_support D k K hD.le hK0 hK hs)
  apply max_le (cost_nonneg p hp m)
  apply (div_le_iff₀ hpos).2
  linarith [mul_comm ((D-1)/(K:ℝ)) (cost p m)]

/-- Both split-hull supporting lines yield lower bounds on cost. -/
theorem split_cost (D F : ℝ) (p : H → ℝ) (m : H → ℕ)
    (hp : ∀ h, 0 ≤ p h) (hn : ∑ h, p h = 1)
    (hf : D*F ≤ avg p (fun h => cap D (m h)))
    (k : ℕ) (hk : 0 < k) (hD : (2 : ℝ)^k < D)
    (hs : D-(2 : ℝ)^k ≤ slope k) :
    max 0 (max ((D*F-1)/slope k)
      ((k:ℝ)+(D*F-(2 : ℝ)^k)/(D-(2 : ℝ)^k))) ≤ cost p m := by
  have ht : 0 < D-(2:ℝ)^k := sub_pos.mpr hD
  have hpos : 0 < slope k := ht.trans_le hs
  have hl := bound_from_support D F p m hp hn hf 1 (slope k)
    (split_support_left D k hk hs)
  have hr := bound_from_support D F p m hp hn hf
    ((2:ℝ)^k-(D-(2:ℝ)^k)*k) (D-(2:ℝ)^k) (by
      intro j
      have h := split_support_right D k hk hD.le hs j
      linarith)
  apply max_le (cost_nonneg p hp m)
  apply max_le
  · apply (div_le_iff₀ hpos).2
    linarith [mul_comm (slope k) (cost p m)]
  · have hh : D*F-(2:ℝ)^k ≤ (cost p m-(k:ℝ))*(D-(2:ℝ)^k) := by
      nlinarith
    have hz := (div_le_iff₀ ht).2 hh
    linarith

/-- The exact-history special case. Equality of fidelity forces
each positive-probability history to have sufficient memory. -/
theorem exact_history (D : ℝ) (p : H → ℝ) (m : H → ℕ)
    (hp : ∀ h, 0 ≤ p h) (hn : ∑ h, p h = 1)
    (hf : D ≤ avg p (fun h => cap D (m h)))
    (h : H) (hph : 0 < p h) : D ≤ (2:ℝ)^(m h) := by
  classical
  have hz (j : H) : 0 ≤ p j * (D-cap D (m j)) :=
    mul_nonneg (hp j) (sub_nonneg.mpr (min_le_left _ _))
  have hsum : (∑ j, p j * (D-cap D (m j))) ≤ 0 := by
    simp only [mul_sub, Finset.sum_sub_distrib, ← Finset.sum_mul, hn, one_mul]
    exact sub_nonpos.mpr hf
  have hh : p h*(D-cap D (m h)) ≤ 0 :=
    (Finset.single_le_sum (fun j _ => hz j) (Finset.mem_univ h)).trans hsum
  by_contra! hlt
  have hc : cap D (m h) = (2:ℝ)^(m h) := min_eq_right hlt.le
  rw [hc] at hh
  exact (not_le_of_gt (mul_pos hph (sub_pos.mpr hlt))) hh

/-- A finite, nonnegative time partition. All cut bounds use the same
fidelity target. This proves discrete time accounting; a continuous
version additionally requires measurable path costs and integration. -/
theorem finite_time_bound {T : Type*} [Fintype T]
    (dt c : T → ℝ) (g : ℝ) (ht : ∀ t, 0 ≤ dt t) (hc : ∀ t, g ≤ c t) :
    (∑ t, dt t)*g ≤ ∑ t, dt t*c t := by
  rw [Finset.sum_mul]
  exact Finset.sum_le_sum (fun t _ => mul_le_mul_of_nonneg_left (hc t) (ht t))

/-- Exact interpolation at the scalar hull vertices; the physical
realization of each level is a separate instrument construction. -/
theorem mix_interpolation (a b z : ℝ) (hab : a < b) (haz : a ≤ z) (hzb : z ≤ b) :
    let t := (z-a)/(b-a)
    0 ≤ t ∧ t ≤ 1 ∧ (1-t)*a+t*b = z := by
  dsimp
  have h : 0 < b-a := sub_pos.mpr hab
  refine ⟨div_nonneg (sub_nonneg.mpr haz) h.le, ?_, ?_⟩
  · apply (div_le_iff₀ h).2
    linarith
  · field_simp
    ring

end
end MemoryFrontier

#print axioms MemoryFrontier.cap
#print axioms MemoryFrontier.slope
#print axioms MemoryFrontier.slope_nonneg
#print axioms MemoryFrontier.slope_mul
#print axioms MemoryFrontier.slope_mono
#print axioms MemoryFrontier.exponential_chord
#print axioms MemoryFrontier.support_zero
#print axioms MemoryFrontier.straight_support
#print axioms MemoryFrontier.split_support_left
#print axioms MemoryFrontier.split_support_right
#print axioms MemoryFrontier.avg
#print axioms MemoryFrontier.cost
#print axioms MemoryFrontier.avg_mono
#print axioms MemoryFrontier.avg_affine
#print axioms MemoryFrontier.cost_nonneg
#print axioms MemoryFrontier.bound_from_support
#print axioms MemoryFrontier.straight_cost
#print axioms MemoryFrontier.split_cost
#print axioms MemoryFrontier.exact_history
#print axioms MemoryFrontier.finite_time_bound
#print axioms MemoryFrontier.mix_interpolation
