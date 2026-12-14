import Orbit
import Mathlib.Algebra.Order.BigOperators.Ring.Finset
import Mathlib.Algebra.Order.Archimedean.Real.Basic
import Mathlib.Tactic.Positivity
import Mathlib.Tactic.FieldSimp

set_option autoImplicit false
noncomputable section
open Finset
namespace AT07

/-- A finite policy, with one child per visible result. Repeated actions
    are allowed and the children need not be Markov in the control node. -/
inductive Plan (A T O : Type) where
  | exit (t : T)
  | act (a : A) (child : O → Plan A T O)

variable {A T O S : Type} [Fintype O]

structure Law (A T O S : Type) [Fintype O] where
  prob : A → S → O → ℝ
  next : A → S → O → S
  pos : ∀ a s i, 0 ≤ prob a s i
  norm : ∀ a s, ∑ i, prob a s i = 1
  stop : T → S → ℝ
  lo : ∀ t s, 0 ≤ stop t s
  hi : ∀ t s, stop t s ≤ 1
  abort : T
  zero : ∀ s, stop abort s = 0
  cost : A → S → ℝ
  paid : A → Bool
  d : ℝ
  C : ℝ
  gap : 0 < d
  bound : 0 ≤ C
  free : ∀ a, paid a = false → ∀ s, cost a s = 0
  fee : ∀ a, paid a = true → ∀ s, d ≤ cost a s ∧ cost a s ≤ C

variable (G : Law A T O S)

def Plan.depth : Plan A T O → ℕ
  | .exit _ => 0
  | .act _ p => (univ.sup fun i => (p i).depth)+1

def avg (a : A) (s : S) (x : O → ℝ) := ∑ i, G.prob a s i * x i

theorem avgLe (a : A) (s : S) (x : O → ℝ) (c : ℝ) (h : ∀ i, x i ≤ c) :
    avg G a s x ≤ c := by
  have t := sum_le_sum (s := univ) (fun i _ => mul_le_mul_of_nonneg_left (h i) (G.pos a s i))
  rwa [← sum_mul, G.norm, one_mul] at t

theorem leAvg (a : A) (s : S) (x : O → ℝ) (c : ℝ) (h : ∀ i, c ≤ x i) :
    c ≤ avg G a s x := by
  have t := sum_le_sum (s := univ) (fun i _ => mul_le_mul_of_nonneg_left (h i) (G.pos a s i))
  rwa [← sum_mul, G.norm, one_mul] at t

def reward : Plan A T O → S → ℝ
  | .exit t, s => G.stop t s
  | .act a p, s => avg G a s (fun i => reward (p i) (G.next a s i))

def spent : Plan A T O → S → ℝ
  | .exit _, _ => 0
  | .act a p, s => G.cost a s + avg G a s (fun i => spent (p i) (G.next a s i))

def val (p : Plan A T O) (s : S) := reward G p s - spent G p s

def prune : Plan A T O → ℕ → Plan A T O
  | .exit t, _ => .exit t
  | .act a p, k =>
    if G.paid a then
      match k with
      | 0 => .exit G.abort
      | k+1 => .act a (fun i => prune (p i) k)
    else .act a (fun i => prune (p i) k)

theorem billNonneg (a : A) (s : S) : 0 ≤ G.cost a s := by
  cases h : G.paid a with
  | false => exact le_of_eq (G.free _ h s).symm
  | true => exact G.gap.le.trans (G.fee _ h s).1

theorem rewardBounds (p : Plan A T O) (s : S) :
    0 ≤ reward G p s ∧ reward G p s ≤ 1 ∧ 0 ≤ spent G p s := by
  induction p generalizing s with
  | exit t => exact ⟨G.lo t s,G.hi t s, le_rfl⟩
  | act a p ih =>
    rw [reward, spent]
    exact ⟨leAvg _ _ _ _ _ (fun i => (ih i _).1), avgLe _ _ _ _ _ (fun i => (ih i _).2.1),
      add_nonneg (billNonneg _ _ _) (leAvg _ _ _ _ _ (fun i => (ih i _).2.2))⟩

theorem pruneBills (p : Plan A T O) (s : S) (k : ℕ) :
    spent G (prune G p k) s ≤ spent G p s ∧ spent G (prune G p k) s ≤ (k:ℝ)*G.C := by
  induction p generalizing s k with
  | exit t =>
    simp only [prune, spent]
    exact ⟨le_rfl,mul_nonneg (by positivity) G.bound⟩
  | act a p ih =>
    have branch : ∀ l : ℕ, spent G (.act a fun i => prune G (p i) l) s ≤ spent G (.act a p) s ∧
        spent G (.act a fun i => prune G (p i) l) s ≤ G.cost a s + l*G.C := by
      intro l
      rw [spent, spent]
      constructor
      · apply add_le_add_right
        exact sum_le_sum (fun i _ => mul_le_mul_of_nonneg_left (ih i _ l).1 (G.pos a s i))
      · exact add_le_add le_rfl (avgLe _ _ _ _ _ (fun i => (ih i _ l).2))
    cases e : G.paid a with
    | false =>
      have h := branch k
      rw [G.free _ e, zero_add] at h
      cases k <;> simpa only [prune, e, Bool.false_eq_true, ite_false] using h
    | true =>
      cases k with
      | zero =>
        simp only [prune, e, ite_true, spent, Nat.cast_zero, zero_mul]
        exact ⟨(rewardBounds G (.act a p) s).2.2, le_rfl⟩
      | succ k =>
        simp only [prune, e, ite_true, Nat.cast_succ]
        exact ⟨(branch k).1, (branch k).2.trans (by linarith [(G.fee a e s).2])⟩

theorem pruneLoss (p : Plan A T O) (s : S) (k : ℕ) :
    ((k:ℝ)+1)*G.d*(reward G p s - reward G (prune G p k) s) ≤ spent G p s := by
  induction p generalizing s k with
  | exit t => simp [prune, reward, spent]
  | act a p ih =>
    let diff := fun l => reward G (.act a p) s - reward G (.act a fun i => prune G (p i) l) s
    have branch : ∀ l : ℕ, ((l:ℝ)+1)*G.d*diff l ≤
        avg G a s (fun i => spent G (p i) (G.next a s i)) := by
      intro l
      unfold diff
      rw [reward, reward]
      unfold avg
      rw [← Finset.sum_sub_distrib, Finset.mul_sum]
      apply sum_le_sum
      intro i _
      rw [← mul_sub, mul_left_comm]
      exact mul_le_mul_of_nonneg_left (ih i _ l) (G.pos a s i)
    cases e : G.paid a with
    | false =>
      have h := branch k
      rw [spent, G.free _ e, zero_add]
      cases k <;> simpa only [prune, e, Bool.false_eq_true, ite_false, diff] using h
    | true =>
      have fee := (G.fee a e s).1
      cases k with
      | zero =>
        have h := (rewardBounds G (.act a p) s).2.1
        have t := leAvg G a s (fun i => spent G (p i) (G.next a s i)) 0
          (fun i => (rewardBounds G _ _).2.2)
        simp only [prune, e, ite_true, Nat.cast_zero, zero_add, one_mul, spent,
          reward, G.zero, sub_zero]
        rw [reward] at h
        linarith only [mul_le_mul_of_nonneg_left h G.gap.le, fee, t]
      | succ k =>
        have h : diff k ≤ 1 := sub_le_self _ (rewardBounds G _ _).1 |>.trans
          (rewardBounds G _ _).2.1
        simp only [prune, e, ite_true, Nat.cast_succ, spent]
        change ((k:ℝ)+1+1)*G.d*diff k ≤ _
        linarith only [branch k, mul_le_mul_of_nonneg_left h G.gap.le, fee]

end AT07

#print axioms AT07.avgLe
#print axioms AT07.leAvg
#print axioms AT07.billNonneg
#print axioms AT07.rewardBounds
#print axioms AT07.pruneBills
#print axioms AT07.pruneLoss
