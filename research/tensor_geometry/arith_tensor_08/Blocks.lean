import Mixing
import Mathlib.Algebra.Module.Basic

set_option autoImplicit false
noncomputable section
open Finset
namespace AT08
variable {D : Type}

/-- R t records positive support across block t, for one fixed legal word. -/
def reaches (R : ℕ → D → D → Prop) : ℕ → D → D → Prop
  | 0, x, y => x = y
  | k+1, x, y => ∃ z, reaches R k x z ∧ R k z y

/-- Merge the two halves separately, then use just one more block. -/
theorem merge (R : ℕ → D → D → Prop) (k : ℕ)
    (pair : ∀ t < k, ∀ x y, ∃ z, R t x z ∧ R t y z) (f : ℕ → D) :
    ∃ z, ∀ i < 2^k, reaches R k (f i) z := by
  induction k generalizing f with
  | zero =>
    refine ⟨f 0, ?_⟩
    intro i hi
    have : i = 0 := by simp at hi; omega
    rw [this, reaches]
  | succ k ih =>
    have short := fun t (h : t < k) => pair t (by omega)
    obtain ⟨x,hx⟩ := ih short f
    obtain ⟨y,hy⟩ := ih short (fun i => f (2^k+i))
    obtain ⟨z,a,b⟩ := pair k (by omega) x y
    refine ⟨z, ?_⟩
    intro i hi
    rw [pow_succ] at hi
    rw [reaches]
    by_cases left : i < 2^k
    · exact ⟨x,hx i left,a⟩
    · have h := hy (i-2^k) (by omega)
      rw [Nat.add_sub_of_le (by omega : 2^k ≤ i)] at h
      exact ⟨y,h,b⟩

theorem pairToReset (R : ℕ → D → D → Prop) (k : ℕ)
    (pair : ∀ t < k, ∀ x y, ∃ z, R t x z ∧ R t y z)
    (f : ℕ → D) (cover : ∀ x, ∃ i < 2^k, f i = x) :
    ∃ z, ∀ x, reaches R k x z := by
  obtain ⟨z,h⟩ := merge R k pair f
  refine ⟨z,fun x => ?_⟩
  obtain ⟨i,hi,rfl⟩ := cover x
  exact h i hi

variable [Fintype D]

theorem column (P : ℕ → Table D) (ok : ∀ i, stochastic (P i))
    (rows : ℕ → Table D) (valid : ∀ t x, normed (rows t x))
    (base : ∀ x, 0 < rows 0 x x)
    (advance : ∀ t x, rows (t+1) x = push (rows t x) (P t))
    (k : ℕ) (x y : D)
    (path : reaches (fun t i j => 0 < P t i j) k x y) : 0 < rows k x y := by
  induction k generalizing y with
  | zero => rw [reaches] at path; exact path ▸ base x
  | succ k ih =>
    rw [reaches] at path
    obtain ⟨z,h,g⟩ := path
    change y ∈ supp (rows (k+1) x)
    rw [advance,propagate (valid k x) (ok k)]
    exact ⟨z,ih z h,g⟩

theorem separated {x y : Row D} (hx : normed x) (hy : normed y)
    (disjoint : ∀ i, 0 < x i → ¬ 0 < y i) {k : ℝ} (small : k < 1) :
    ¬ tvBound x y k := by
  classical
  let f : Row D := fun i => if 0 < x i then 1 else 0
  have xx (i : D) : x i * f i = x i := by
    unfold f
    split
    · exact mul_one _
    · rename_i h
      rw [mul_zero,le_antisymm (le_of_not_gt h) (hx.1 i)]
  have yy (i : D) : y i * f i = 0 := by
    unfold f
    split
    · rename_i h
      rw [mul_one]
      exact le_antisymm (le_of_not_gt (disjoint i h)) (hy.1 i)
    · exact mul_zero _
  intro h
  have hd := h f (by intro i; unfold f; split <;> simp)
  simp only [expectation,xx,yy,hx.2,sum_const_zero,sub_zero] at hd
  exact small.not_ge hd

theorem suffix {k : ℝ} (hk : 0 ≤ k) (_hu : k ≤ 1)
    (P : ℕ → Table D) (ok : ∀ t, stochastic (P t))
    (hit : ∀ t i j, ∃ l, 1-k ≤ P t i l ∧ 1-k ≤ P t j l)
    (x y : ℕ → Row D) (X : ∀ t, normed (x t)) (Y : ∀ t, normed (y t))
    (u : ∀ t, x (t+1) = push (x t) (P t)) (v : ∀ t, y (t+1) = push (y t) (P t))
    (n : ℕ) : tvBound (x n) (y n) (k^n) := by
  induction n with
  | zero =>
    intro f hf
    have a : expectation (x 0) f ≤ ∑ i, x 0 i :=
      sum_le_sum fun i _ => mul_le_of_le_one_right ((X 0).1 i) (hf i).2
    have b : 0 ≤ expectation (y 0) f :=
      sum_nonneg fun i _ => mul_nonneg ((Y 0).1 i) (hf i).1
    rw [pow_zero]
    rw [(X 0).2] at a
    exact le_trans (sub_le_self _ b) a
  | succ n ih =>
    have z := contraction (X n) (Y n) (ok n) (pow_nonneg hk n)
      (show 1-k ≤ 1 by linarith) ih (hit n)
    rw [sub_sub_cancel] at z
    rw [u,v,pow_succ']
    exact z

omit [Fintype D] in
theorem telescope (v : ℕ → ℝ) (A C e : ℝ) (n : ℕ)
    (step : ∀ i < n, v (i+1)-v i ≤ (A+i*C)*e) :
    v n-v 0 ≤ (n*A+n*((n:ℝ)-1)*C/2)*e := by
  induction n with
  | zero => simp
  | succ n ih =>
    have s := step n (by omega)
    have p := ih (fun i hi => step i (by omega))
    push_cast
    linarith

omit [Fintype D] in
/-- Same untouched marginal cancels exactly. Contractivity of the residual
    on the joint space is a separate hypothesis. -/
theorem fiber {E : Type} [AddCommGroup E] [Module ℝ E] (F G R : E → E)
    (norm : E → ℝ) (x y : E) (t : ℝ) (ht : t ≤ 1)
    (mix : ∀ z, F z = t • R z + (1-t) • G z) (same : R x = R y)
    (scale : ∀ z, norm ((1-t) • z) = (1-t)*norm z)
    (residual : norm (G x-G y) ≤ norm (x-y)) :
    norm (F x-F y) ≤ (1-t)*norm (x-y) := by
  rw [mix x,mix y,same,add_sub_add_left_eq_sub,← smul_sub,scale]
  exact mul_le_mul_of_nonneg_left residual (sub_nonneg.mpr ht)

end AT08

#print axioms AT08.merge
#print axioms AT08.pairToReset
#print axioms AT08.column
#print axioms AT08.separated
#print axioms AT08.suffix
#print axioms AT08.telescope
#print axioms AT08.fiber
