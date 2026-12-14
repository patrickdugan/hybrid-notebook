import Mathlib.Analysis.Convex.Birkhoff
import Mathlib.Data.Finset.Sort
import Mathlib.Tactic.Linarith

set_option autoImplicit false
open Finset Matrix
namespace AT05

theorem assignment {n : Type} [DecidableEq n] [Fintype n]
    (M : Matrix n n ℝ) (h : M ∈ doublyStochastic ℝ n)
    (c : n → n → ℝ) (b : ℝ) (hp : ∀ σ : Equiv.Perm n, ∑ j, c j (σ j) ≤ b) :
    ∑ j, ∑ i, M j i * c j i ≤ b := by
  obtain ⟨w, hn, he, rfl⟩ := exists_eq_sum_perm_of_mem_doublyStochastic h
  calc
    _ = ∑ σ, w σ * (∑ j, c j (σ j)) := by
      simp_rw [Matrix.sum_apply, Finset.sum_mul, Matrix.smul_apply, smul_eq_mul]
      rw [show (∑ σ : Equiv.Perm n, w σ * (∑ j, c j (σ j))) =
          ∑ j, ∑ σ : Equiv.Perm n, w σ * c j (σ j) by
        simp_rw [Finset.mul_sum]
        rw [Finset.sum_comm]]
      apply sum_congr rfl
      intro j _
      rw [Finset.sum_comm]
      apply sum_congr rfl
      intro σ _
      simp [Equiv.toPEquiv_apply]
    _ ≤ ∑ σ, w σ * b := sum_le_sum fun σ _ => mul_le_mul_of_nonneg_left (hp σ) (hn σ)
    _ = b := by rw [← Finset.sum_mul, he, one_mul]

variable {n k : ℕ}

/-- Moving an increasing list of selected slots to the front only increases
    the reciprocal price, independently of the permutation of the labels. -/
theorem compressSlots (J : Finset (Fin n)) (hk : J.card = k) (le : k ≤ n)
    (σ : Equiv.Perm (Fin n)) (c : Fin n → Fin n → ℝ)
    (anti : ∀ i, Antitone fun j => c j i)
    (b : ℝ) (test : ∀ f : Fin k ↪ Fin n, ∑ j, c (Fin.castLE le j) (f j) ≤ b) :
    ∑ j ∈ J, c j (σ j) ≤ b := by
  let e := J.orderEmbOfFin hk
  have ge : ∀ j : Fin k, j.val ≤ (e j).val := by
    cases k with
    | zero => exact fun j => Fin.elim0 j
    | succ k =>
     intro j
     induction j using Fin.induction with
     | zero => exact Nat.zero_le _
     | succ j ih =>
      have H : (e j.castSucc).val < (e j.succ).val := e.strictMono Fin.castSucc_lt_succ
      exact Nat.succ_le_of_lt (lt_of_le_of_lt ih H)
  have r : J = univ.map e.toEmbedding := (J.map_orderEmbOfFin_univ hk).symm
  rw [r, Finset.sum_map]
  refine le_trans ?_ (test (e.toEmbedding.trans σ.toEmbedding))
  exact sum_le_sum fun j _ => anti (σ (e j)) (show Fin.castLE le j ≤ e j from ge j)

/-- Square padding may hide either unavailable slots or dummy target labels.
    For each permutation only k entries can contribute. -/
theorem rectangular (le : k ≤ n) (M : Matrix (Fin n) (Fin n) ℝ)
    (h : M ∈ doublyStochastic ℝ (Fin n)) (c : Fin n → Fin n → ℝ)
    (anti : ∀ i, Antitone fun j => c j i)
    (support : ∀ σ : Equiv.Perm (Fin n), ∃ J : Finset (Fin n), J.card = k ∧
      ∀ j ∉ J, c j (σ j) = 0)
    (test : ∀ f : Fin k ↪ Fin n, ∑ j, c (Fin.castLE le j) (f j) ≤ 1) :
    ∑ j, ∑ i, M j i * c j i ≤ 1 := by
  apply assignment M h c
  intro σ
  obtain ⟨J,hk,h0⟩ := support σ
  rw [← sum_subset (subset_univ J) (fun j _ hj => h0 j hj)]
  exact compressSlots J hk le σ c anti _ test

/-- A sorted spectrum dominates the sum against any fractional rank-k
    projector diagonal. An anchor between the two parts suffices. -/
theorem kyFan {ι : Type} [Fintype ι] [DecidableEq ι] (s : Finset ι)
    (p d : ι → ℝ) (a : ℝ)
    (upper : ∀ i ∈ s, a ≤ p i) (lower : ∀ i ∉ s, p i ≤ a)
    (hd : ∀ i, 0 ≤ d i ∧ d i ≤ 1) (mass : ∑ i, d i = s.card) :
    ∑ i, p i * d i ≤ ∑ i ∈ s, p i := by
  have h : ∑ i, (p i-a)*d i ≤ ∑ i, if i ∈ s then p i-a else 0 := by
    apply sum_le_sum
    intro i _
    by_cases hi : i ∈ s
    · rw [ite_eq_left hi]
      exact mul_le_of_le_one_right (sub_nonneg.mpr (upper i hi)) (hd i).2
    · rw [ite_eq_right hi]
      exact mul_nonpos_of_nonpos_of_nonneg (sub_nonpos.mpr (lower i hi)) (hd i).1
  simp_rw [sub_mul, sum_sub_distrib, ← Finset.mul_sum, mass] at h
  rw [← sum_filter, filter_mem_eq_inter, univ_inter, sum_sub_distrib, sum_const,
    nsmul_eq_mul, mul_comm _ a] at h
  linarith

end AT05
#print axioms AT05.assignment
#print axioms AT05.compressSlots
#print axioms AT05.rectangular
#print axioms AT05.kyFan
