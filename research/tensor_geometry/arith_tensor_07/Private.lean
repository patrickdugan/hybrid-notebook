import Mathlib.Basic.Real.Basic
import Mathlib.Algebra.Order.BigOperators.Ring.Finset
import Mathlib.Tactic.Linarith

set_option autoImplicit false
noncomputable section
open Finset
namespace AT07

abbrev Tape := List Bool

/-- Probability under exactly n independent bits. A test may ignore any suffix. -/
def mean : ℕ → (Tape → ℝ) → ℝ
  | 0, f => f []
  | n+1, f => (mean n (fun s => f (false :: s)) + mean n (fun s => f (true :: s))) / 2

def keep : Tape → Tape → ℝ → ℝ
  | [], _, q => q
  | _ :: _, [], _ => 0
  | a :: p, b :: s, q => if a = b then keep p s q else 0

theorem meanConst (n : ℕ) (c : ℝ) : mean n (fun _ => c) = c := by
  induction n with
  | zero => rfl
  | succ n ih => rw [mean, ih]; ring

theorem cylinder (p : Tape) (n : ℕ) (q : ℝ) (h : p.length ≤ n) :
    mean n (fun s => keep p s q) = q / 2^p.length := by
  induction p generalizing n with
  | nil => simpa [keep] using meanConst n q
  | cons a p ih =>
    cases n with
    | zero => simp at h
    | succ n =>
      have h1 : p.length ≤ n := Nat.le_of_succ_le_succ h
      cases a <;> simp only [mean, keep, Bool.false_eq_true, Bool.true_eq_false,
        ite_true, ite_false, meanConst, ih n h1, List.length_cons, pow_succ] <;> ring

theorem meanSum {ι : Type} [Fintype ι] (n : ℕ) (f : ι → Tape → ℝ) :
    mean n (fun s => ∑ i, f i s) = ∑ i, mean n (f i) := by
  induction n generalizing f with
  | zero => rfl
  | succ n ih =>
    simp only [mean, ih (fun i s => f i (false :: s)), ih (fun i s => f i (true :: s)),
      div_eq_mul_inv, ← Finset.sum_mul, ← Finset.sum_add_distrib]

theorem meanBound (n : ℕ) (f : Tape → ℝ) (C : ℝ)
    (h : ∀ s, s.length = n → f s ≤ C) : mean n f ≤ C := by
  induction n generalizing f with
  | zero => exact h [] rfl
  | succ n ih =>
    have l := ih (fun s => f (false :: s)) (fun s hs => h _ (by simp [hs]))
    have r := ih (fun s => f (true :: s)) (fun s hs => h _ (by simp [hs]))
    rw [mean]
    linarith

/-- Each history supplies its actually consumed prefix. Neither distinct words
    nor equal lengths are required. The operator bound is per fixed tape. -/
theorem guessedMass {ι : Type} [Fintype ι] (p : ι → Tape) (q : ι → ℝ)
    (n : ℕ) (C : ℝ) (fits : ∀ i, (p i).length ≤ n)
    (test : ∀ s : Tape, s.length = n → ∑ i, keep (p i) s (q i) ≤ C) :
    ∑ i, q i / 2^(p i).length ≤ C := by
  have h := meanBound n (fun s => ∑ i, keep (p i) s (q i)) C test
  rw [meanSum n (fun i s => keep (p i) s (q i))] at h
  simpa only [cylinder _ n _ (fits _)] using h

/-- A marked prefix consumes its whole remaining subtree. A split can refine
    only an unmarked prefix. Replacing a later physical subtree is allowed. -/
inductive FirstHit : ℝ → ℝ → Prop
  | absent (m : ℝ) (h : 0 ≤ m) : FirstHit m 0
  | hit (m z : ℝ) (h : z ≤ m) : FirstHit m z
  | split (l r a b : ℝ) (hl : FirstHit l a) (hr : FirstHit r b) : FirstHit (l+r) (a+b)

theorem firstHitBound (m z : ℝ) (h : FirstHit m z) : z ≤ m := by
  induction h with
  | absent _ h => exact h
  | hit _ _ h => exact h
  | split _ _ _ _ _ _ hl hr => exact add_le_add hl hr

end AT07

#print axioms AT07.meanConst
#print axioms AT07.cylinder
#print axioms AT07.meanSum
#print axioms AT07.meanBound
#print axioms AT07.guessedMass
#print axioms AT07.firstHitBound
