import Lean

namespace CBS08

def mass : List (Nat × Nat) → Nat
  | [] => 0
  | (w, _) :: xs => w + mass xs

def weighted : List (Nat × Nat) → Nat
  | [] => 0
  | (w, x) :: xs => w * x + weighted xs

/-- If every successor label dominates l, so does its probability-weighted
mean after multiplying through by the total integer mass. -/
theorem weighted_lower (l : Nat) (xs : List (Nat × Nat))
    (h : ∀ p ∈ xs, l ≤ p.2) :
    mass xs * l ≤ weighted xs := by
  induction xs with
  | nil => simp [mass, weighted]
  | cons p ps ih =>
    cases p with
    | mk w x =>
      have hx : l ≤ x := h (w,x) (by simp)
      have ht : ∀ a ∈ ps, l ≤ a.2 := by
        intro a ha
        exact h a (by simp [ha])
      have hprod := Nat.mul_le_mul_left w hx
      have hrec := ih ht
      simp only [mass, weighted, Nat.add_mul]
      omega

/-- At a minimum-label state of a closed greedy trap, the local residual
is at least the positive action fee. Probabilities are cleared exactly. -/
theorem trap_residual (l c q d : Nat) (xs : List (Nat × Nat))
    (h : ∀ p ∈ xs, l ≤ p.2)
    (hm : d = mass xs) (hd : 0 < d)
    (heq : d * q = d * c + weighted xs) :
    l + c ≤ q := by
  have hw := weighted_lower l xs h
  rw [← hm] at hw
  by_cases hc : l + c ≤ q
  · exact hc
  · have hlt : q < l + c := by omega
    have hh := Nat.mul_lt_mul_of_pos_left hlt hd
    simp only [Nat.mul_add] at hh
    omega

theorem positive_trap_split (l q r fee : Nat)
    (hfee : 0 < fee) (hq : l + fee ≤ q) (hr : r = l) :
    r < q := by
  omega

/-- The scalar cancellation in a denominator-cleared rank-one inverse
update. Matrix identities supplying these scalars are separate hypotheses
in the manuscript proof. -/
theorem rank_one_cancel (d t z a : Int) (hd : d = 1 + t) :
    d*a + d*z - z - t*z = d*a := by
  rw [hd]
  simp only [Int.add_mul, Int.one_mul]
  omega

inductive Reach {V : Type} (edge : V → V → Prop) (t : V) : V → Prop where
  | done : Reach edge t t
  | step {u v : V} : edge u v → Reach edge t v → Reach edge t u

/-- Replacing the outgoing row at x preserves every old path to the
terminal whenever x has a new path. Old paths can be cut at x. -/
theorem replace_row_preserves_reach {V : Type} (old new : V → V → Prop)
    (t x : V)
    (keep : ∀ u v, u ≠ x → old u v → new u v)
    (hx : Reach new t x) {s : V} (hs : Reach old t s) :
    Reach new t s := by
  induction hs with
  | done => exact Reach.done
  | @step u v he hp ih =>
    by_cases h : u = x
    · rw [h]
      exact hx
    · exact Reach.step (keep u v h he) ih

/-- The explicit two-state migration control after clearing denominators.
Old and target chains are proper; changing row zero first closes a cycle. -/
theorem unsafe_row_first :
    (1 : Int) * 1 - 1 * 0 = 1 ∧
    (1 : Int) * 1 - (-1) * (-1) = 0 ∧
    (1 : Int) * 1 - 0 * (-1) = 1 := by
  decide

#print axioms weighted_lower
#print axioms trap_residual
#print axioms positive_trap_split
#print axioms rank_one_cancel
#print axioms replace_row_preserves_reach
#print axioms unsafe_row_first

end CBS08
