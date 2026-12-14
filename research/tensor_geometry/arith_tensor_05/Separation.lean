import Mathlib.Analysis.LocallyConvex.Separation
import Mathlib.Analysis.Normed.Module.FiniteDimension
import Mathlib.Tactic.FieldSimp
import Mathlib.Tactic.Linarith

set_option autoImplicit false
open Finset Set
namespace AT05
variable {ι : Type} [Fintype ι] [DecidableEq ι]

/-- Coordinates are violations, except that c holds cost minus the feasible infimum.
    U need not be closed. -/
theorem slater (U : Set (ι → ℝ)) (c : ι) (conv : Convex ℝ U)
    (lower : ∀ x ∈ U, (∀ i, i ≠ c → x i ≤ 0) → 0 ≤ x c)
    (x₀ : ι → ℝ) (hx₀ : x₀ ∈ U) (strict : ∀ i, i ≠ c → x₀ i < 0) :
    ∃ w : ι → ℝ, w c = 1 ∧ (∀ i, 0 ≤ w i) ∧
      ∀ x ∈ closure U, 0 ≤ ∑ i, w i * x i := by
  let N : Set (ι → ℝ) := {x | ∀ i, x i < 0}
  have cv : Convex ℝ N := by
    intro x hx y hy a b ha hb he i
    change a * x i + b * y i < 0
    have hx' := hx i
    have hy' := hy i
    rcases ha.eq_or_lt with h | h
    · rw [← h, zero_mul, zero_add]
      exact mul_neg_of_pos_of_neg (by linarith) hy'
    · exact add_neg_of_neg_of_nonpos (mul_neg_of_pos_of_neg h hx')
        (mul_nonpos_of_nonneg_of_nonpos hb hy'.le)
  have op : IsOpen N := by
    have e : N = ⋂ i : ι, {x : ι → ℝ | x i < 0} := by ext; simp [N]
    rw [e]
    exact isOpen_iInter_of_finite fun i => isOpen_lt (continuous_apply i) continuous_const
  have ds : Disjoint N U := by
    refine Set.disjoint_left.mpr ?_
    intro x hx hu
    exact (hx c).not_ge (lower x hu fun i _ => (hx i).le)
  obtain ⟨f, u, neg, pos⟩ := geometric_hahn_banach_open cv op conv ds
  have h0 : 0 ≤ u := by
    by_contra! hn
    let z : ι → ℝ := fun _ => -1
    have hz : f z < u := neg z (fun _ => by norm_num [z])
    have hz' : 0 < u / (2 * f z) := div_pos_of_neg_of_neg hn (by linarith)
    have h := neg ((u/(2*f z)) • z) (fun i => mul_neg_of_pos_of_neg hz' (by simp [z]))
    rw [map_smul, smul_eq_mul, div_mul_eq_mul_div] at h
    have eq : u * f z / (2*f z) = u/2 := by
      have ne : f z ≠ 0 := by linarith
      field_simp
    linarith
  let e (i : ι) : ι → ℝ := fun j => if j = i then 1 else 0
  have hn : ∀ i, 0 ≤ f (e i) := by
    intro i
    by_contra! hi
    let z : ι → ℝ := fun _ => -1
    have hz := neg z (fun _ => by simp [z])
    let a := (u - f z)/f (e i)
    have ha : a < 0 := div_neg_of_pos_of_neg (sub_pos.mpr hz) hi
    have h : z + a • e i ∈ N := by
      intro j
      change -1 + a * (if j = i then (1 : ℝ) else 0) < 0
      split <;> linarith
    have H := neg _ h
    rw [map_add, map_smul, smul_eq_mul, show a*f (e i) = u-f z from
        div_mul_cancel₀ _ hi.ne] at H
    linarith
  have cp : 0 < f (e c) := by
    by_contra! h
    have hc := le_antisymm h (hn c)
    have hx : x₀ - (x₀ c+1) • e c ∈ N := by
      intro i
      by_cases hi : i = c
      · subst i; simp [e]
      · simpa [e, hi] using strict i hi
    have H := neg _ hx
    rw [map_sub, map_smul, hc, smul_zero, sub_zero] at H
    exact H.not_ge (pos x₀ hx₀)
  refine ⟨fun i => f (e i)/f (e c), div_self cp.ne',
      fun i => div_nonneg (hn i) cp.le, ?_⟩
  have hp : closure U ⊆ {x | u ≤ f x} :=
    closure_minimal pos (isClosed_le continuous_const f.continuous)
  intro x hx
  have ex : ∑ i, x i • e i = x := by
    ext j
    simp [Finset.sum_apply, e]
  have ef := congrArg f ex
  rw [map_sum] at ef
  simp only [map_smul, smul_eq_mul] at ef
  simp_rw [div_mul_eq_mul_div, mul_comm (f (e _))]
  simp_rw [div_eq_mul_inv]
  rw [← Finset.sum_mul, ef]
  exact mul_nonneg (h0.trans (hp hx)) (inv_nonneg.mpr cp.le)

omit [Fintype ι] [DecidableEq ι] in
/-- Simultaneous repair of every coordinate with the same free coin. -/
theorem repair (U : Set (ι → ℝ)) (conv : Convex ℝ U) (c : ι)
    (x y : ι → ℝ) (hx : x ∈ U) (hy : y ∈ U)
    (s b : ℝ) (hs : 0 < s) (hb : 0 ≤ b)
    (h : ∀ i, i ≠ c → x i ≤ b) (g : ∀ i, i ≠ c → y i ≤ -s) :
    ∃ z ∈ U, (∀ i, i ≠ c → z i ≤ 0) ∧ z c = (s*x c+b*y c)/(s+b) := by
  have hd : 0 < s+b := by linarith
  refine ⟨_, conv hx hy (div_nonneg hs.le hd.le) (div_nonneg hb hd.le)
    (by rw [← add_div, div_self hd.ne']), ?_, ?_⟩
  · intro i hi
    simp only [Pi.add_apply, Pi.smul_apply, smul_eq_mul, div_mul_eq_mul_div, ← add_div]
    exact div_nonpos_of_nonpos_of_nonneg (by
      nlinarith [mul_le_mul_of_nonneg_left (h i hi) hs.le,
        mul_le_mul_of_nonneg_left (g i hi) hb]) hd.le
  · simp only [Pi.add_apply, Pi.smul_apply, smul_eq_mul, div_mul_eq_mul_div, ← add_div]

/-- A nonnegative supporting multiplier lies in the common weighted simplex. -/
theorem commonBound (s w x : ι → ℝ) (c : ι) (C M L : ℝ)
    (hw : ∀ i, 0 ≤ w i) (hc : w c = 1) (hx : x c = C - M)
    (slack : ∀ i, i ≠ c → x i ≤ -s i) (hs : s c = 0)
    (h : 0 ≤ ∑ i, w i*x i) (hl : L ≤ M) :
    ∑ i, w i*s i ≤ C - L := by
  have ht : ∑ i, w i*x i + ∑ i, w i*s i ≤
      ∑ i : ι, if i = c then C-M else 0 := by
    rw [← Finset.sum_add_distrib]
    apply Finset.sum_le_sum
    intro i _
    by_cases hi : i = c
    · subst i; simp [hs, hc, hx]
    · rw [ite_eq_right hi, ← mul_add]
      exact mul_nonpos_of_nonneg_of_nonpos (hw i) (by linarith [slack i hi])
  simp at ht
  linarith

omit [DecidableEq ι] in
theorem compactMultipliers (s : ι → ℝ) (hs : ∀ i, 0 < s i) (B : ℝ) :
    IsCompact {w : ι → ℝ | (∀ i, 0 ≤ w i) ∧ ∑ i, w i*s i ≤ B} := by
  let U := {w : ι → ℝ | (∀ i, 0 ≤ w i) ∧ ∑ i, w i*s i ≤ B}
  have hcl : IsClosed U := by
    have e : U = Set.Ici 0 ∩ {w : ι → ℝ | ∑ i, w i*s i ≤ B} := by
      ext w
      exact Iff.rfl
    rw [e]
    exact isClosed_Ici.inter (isClosed_le (continuous_finsetSum _ fun i _ =>
      (continuous_apply i).mul continuous_const) continuous_const)
  apply (isCompact_Icc (a := (0 : ι → ℝ)) (b := fun i => B/s i)).of_isClosed_subset hcl
  intro w hw
  refine ⟨hw.1, ?_⟩
  intro i
  apply (le_div_iff₀ (hs i)).mpr
  exact le_trans (Finset.single_le_sum (f := fun j => w j*s j)
    (fun j _ => mul_nonneg (hw.1 j) (hs j).le) (mem_univ i)) hw.2

/-- A single supporting functional attains the dual. Even passing to closure
    cannot improve the feasible infimum. No primal minimizer is used. -/
theorem dual (U : Set (ι → ℝ)) (c : ι) (conv : Convex ℝ U)
    (opt : IsGLB {t | ∃ x ∈ U, (∀ i, i ≠ c → x i ≤ 0) ∧ x c = t} 0)
    (x₀ : ι → ℝ) (hx₀ : x₀ ∈ U) (strict : ∀ i, i ≠ c → x₀ i < 0) :
    ∃ w : ι → ℝ, w c = 1 ∧ (∀ i, 0 ≤ w i) ∧
      IsGLB ((fun x => ∑ i, w i*x i) '' U) 0 ∧
      IsGLB {t | ∃ x ∈ closure U, (∀ i, i ≠ c → x i ≤ 0) ∧ x c = t} 0 := by
  obtain ⟨w, hc, hn, h⟩ := slater U c conv
    (fun x hx hw => opt.1 ⟨x,hx,hw,rfl⟩) x₀ hx₀ strict
  have aux : ∀ x : ι → ℝ, (∀ i, i ≠ c → x i ≤ 0) → ∑ i, w i*x i ≤ x c := by
    intro x hx
    calc
      _ ≤ ∑ i : ι, if i = c then x c else 0 := by
        apply Finset.sum_le_sum
        intro i _
        by_cases hi : i = c
        · simp [hi, hc]
        · simpa [hi] using mul_nonpos_of_nonneg_of_nonpos (hn i) (hx i hi)
      _ = _ := by simp
  refine ⟨w,hc,hn,⟨?_,?_⟩,?_,?_⟩
  · rintro _ ⟨x,hx,rfl⟩
    exact h x (subset_closure hx)
  · intro t ht
    apply opt.2
    rintro _ ⟨x,hx,hf,rfl⟩
    exact le_trans (ht ⟨x,hx,rfl⟩) (aux x hf)
  · rintro _ ⟨x,hx,hf,rfl⟩
    exact le_trans (h x hx) (aux x hf)
  · intro t ht
    apply opt.2
    rintro _ ⟨x,hx,hf,rfl⟩
    exact ht ⟨x,subset_closure hx,hf,rfl⟩

end AT05
#print axioms AT05.dual
#print axioms AT05.slater
#print axioms AT05.repair
#print axioms AT05.commonBound
#print axioms AT05.compactMultipliers
