import Mathlib.Basic.Real.Basic
import Mathlib.Algebra.Order.BigOperators.Ring.Finset
import Mathlib.Data.Fintype.Order
import Mathlib.Tactic.Linarith
import Mathlib.Tactic.Ring

set_option autoImplicit false
noncomputable section
open Finset
namespace AT08

variable {D : Type} [Fintype D]
abbrev Row (D : Type) := D → ℝ
abbrev Table (D : Type) := D → Row D
def push (x : Row D) (P : Table D) (j : D) := ∑ i, x i * P i j
def image (s : Set D) (P : Table D) : Set D := {j | ∃ i ∈ s, 0 < P i j}
def supp (x : Row D) : Set D := {i | 0 < x i}
def normed (x : Row D) := (∀ i, 0 ≤ x i) ∧ ∑ i, x i = 1
def stochastic (P : Table D) := ∀ i, normed (P i)

theorem pushNorm {x : Row D} {P : Table D} (h : normed x) (g : stochastic P) :
    normed (push x P) := by
  constructor
  · intro j
    exact sum_nonneg fun i _ => mul_nonneg (h.1 i) ((g i).1 j)
  · unfold push
    rw [sum_comm]
    simp only [← Finset.mul_sum, fun i => (g i).2, mul_one, h.2]

theorem propagate {x : Row D} {P : Table D} (h : normed x) (g : stochastic P) :
    supp (push x P) = image (supp x) P := by
  ext j
  change 0 < ∑ i, x i * P i j ↔ ∃ i, 0 < x i ∧ 0 < P i j
  have hn : ∀ i ∈ (univ : Finset D), 0 ≤ x i * P i j :=
    fun i _ => mul_nonneg (h.1 i) ((g i).1 j)
  constructor
  · intro ht
    by_contra bad
    have z : ∑ i, x i * P i j ≤ 0 := by
      apply sum_nonpos
      intro i _
      by_cases b : 0 < x i
      · exact mul_nonpos_of_nonneg_of_nonpos b.le (le_of_not_gt fun c => bad ⟨i,b,c⟩)
      · exact mul_nonpos_of_nonpos_of_nonneg (le_of_not_gt b) ((g i).1 j)
    exact (not_lt_of_ge z) ht
  · rintro ⟨i,b,c⟩
    exact lt_of_lt_of_le (mul_pos b c) (single_le_sum hn (mem_univ i))

theorem persist {I : Type} (f : I → Set D) {P : Table D} (g : stochastic P)
    (shared : ∃ j, ∀ i, j ∈ f i) : ∃ k, ∀ i, k ∈ image (f i) P := by
  obtain ⟨j,hj⟩ := shared
  have pos : ∃ k, 0 < P j k := by
    by_contra bad
    have t : ∑ k, P j k ≤ 0 := sum_nonpos fun k _ => le_of_not_gt fun c => bad ⟨k,c⟩
    rw [(g j).2] at t
    exact one_pos.not_ge t
  obtain ⟨k,hk⟩ := pos
  exact ⟨k,fun i => ⟨j,hj i,hk⟩⟩

def floorAt (x : Row D) (r : ℝ) := ∀ i, 0 < x i → r ≤ x i

theorem entryStep {x : Row D} {P : Table D} {q r : ℝ} (h : normed x)
    (g : stochastic P) (lo : floorAt x r) (minP : ∀ i, floorAt (P i) q)
    (hq : 0 ≤ q) : floorAt (push x P) (r*q) := by
  intro j hj
  have s : j ∈ supp (push x P) := hj
  rw [propagate h g] at s
  obtain ⟨i,a,b⟩ := s
  exact le_trans (mul_le_mul (lo i a) (minP i j b) hq (h.1 i))
    (single_le_sum (f := fun k => x k * P k j)
      (fun k _ => mul_nonneg (h.1 k) ((g k).1 j)) (mem_univ i))

theorem entryProduct {q : ℝ} (hq : 0 ≤ q) (ps : List (Table D))
    (valid : ∀ P ∈ ps, stochastic P ∧ ∀ i, floorAt (P i) q)
    (x : Row D) (h : normed x) {r : ℝ} (hx : floorAt x r) :
    floorAt (ps.foldl push x) (r*q^ps.length) := by
  induction ps generalizing x r with
  | nil => simpa
  | cons p ps ih =>
    have g := valid p (by simp)
    rw [List.foldl_cons,List.length_cons,pow_succ',← mul_assoc]
    exact ih (fun P hp => valid P (by simp [hp])) _ (pushNorm h g.1)
      (entryStep h g.1 hx g.2 hq)

def expectation (x f : Row D) := ∑ i, x i * f i
def test (f : Row D) := ∀ i, 0 ≤ f i ∧ f i ≤ 1
def tvBound (x y : Row D) (r : ℝ) :=
  ∀ f, test f → expectation x f - expectation y f ≤ r

theorem atCommon {x y f : Row D} (hx : normed x) (hy : normed y)
    (hf : test f) (j : D) {u : ℝ} (a : u ≤ x j) (b : u ≤ y j) :
    expectation x f - expectation y f ≤ 1-u := by
  have p : u*(1-f j) ≤ ∑ i, x i*(1-f i) :=
    le_trans (mul_le_mul_of_nonneg_right a (sub_nonneg.mpr (hf j).2))
      (single_le_sum (f := fun i => x i*(1-f i))
        (fun i _ => mul_nonneg (hx.1 i) (sub_nonneg.mpr (hf i).2)) (mem_univ j))
  have t : u*f j ≤ ∑ i, y i*f i :=
    le_trans (mul_le_mul_of_nonneg_right b (hf j).1)
      (single_le_sum (f := fun i => y i*f i)
        (fun i _ => mul_nonneg (hy.1 i) (hf i).1) (mem_univ j))
  simp only [mul_sub, mul_one, sum_sub_distrib, hx.2] at p
  unfold expectation
  linarith

theorem rescale {x y f : Row D} (hx : normed x) (hy : normed y)
    {r k : ℝ} (_hr : 0 ≤ r) (hk : 0 ≤ k) (h : tvBound x y r)
    (osc : ∀ i j, f i - f j ≤ k) :
    expectation x f - expectation y f ≤ k*r := by
  have someD : (univ : Finset D).Nonempty := by
    by_contra e
    have z := hx.2
    rw [not_nonempty_iff_eq_empty.mp e,sum_empty] at z
    exact zero_ne_one z
  obtain ⟨j,_,hj⟩ := exists_min_image univ f someD
  by_cases hk0 : k = 0
  · have eq : ∀ i, f i = f j := fun i =>
      le_antisymm (sub_nonpos.mp (hk0 ▸ osc i j)) (hj i (mem_univ i))
    simp only [expectation, eq, ← sum_mul, hx.2,hy.2, hk0, zero_mul,sub_self, le_refl]
  have kp := lt_of_le_of_ne hk (Ne.symm hk0)
  let t : Row D := fun i => (f i - f j) / k
  have ht : test t := fun i => ⟨div_nonneg (sub_nonneg.mpr (hj i (mem_univ i))) hk,
    (div_le_iff₀ kp).mpr (by simpa using osc i j)⟩
  have key (z : Row D) (hz : normed z) :
      expectation z t * k = expectation z f - f j := by
    simp only [expectation, t, sum_mul, mul_assoc, div_mul_cancel₀ _ hk0, mul_sub,
      sum_sub_distrib]
    rw [← sum_mul, hz.2, one_mul]
  have v := mul_le_mul_of_nonneg_right (h t ht) hk
  rw [sub_mul,key x hx,key y hy] at v
  linarith

theorem contraction {x y : Row D} {P : Table D} {r u : ℝ}
    (hx : normed x) (hy : normed y) (g : stochastic P)
    (hr : 0 ≤ r) (hu : u ≤ 1) (h : tvBound x y r)
    (inter : ∀ i j, ∃ l, u ≤ P i l ∧ u ≤ P j l) :
    tvBound (push x P) (push y P) ((1-u)*r) := by
  intro f hf
  have pull (z : Row D) : expectation (push z P) f =
      expectation z (fun i => expectation (P i) f) := by
    simp only [expectation, push, sum_mul, mul_assoc, mul_sum]
    rw [sum_comm]
  rw [pull,pull]
  apply rescale hx hy hr (sub_nonneg.mpr hu) h
  intro i j
  obtain ⟨l,a,b⟩ := inter i j
  exact atCommon (g i) (g j) hf l a b

end AT08

#print axioms AT08.pushNorm
#print axioms AT08.propagate
#print axioms AT08.persist
#print axioms AT08.entryStep
#print axioms AT08.entryProduct
#print axioms AT08.atCommon
#print axioms AT08.rescale
#print axioms AT08.contraction
