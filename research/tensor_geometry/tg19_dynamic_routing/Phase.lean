import Std

/- Phase difference between a Toffoli gate and its relative-phase version
   along one basis trajectory. One unit of extra phase is i. -/
namespace Relative

def toggle (a b t : Bool) : Bool := t ^^ (a && b)
def extra (a b t : Bool) : Nat := (a && b).toNat + 2 * (a && t).toNat

theorem reverse (a b t : Bool) :
    toggle a b (toggle a b t) = t ∧
    (extra a b t + extra a b (toggle a b t)) % 4 = 0 := by
  cases a <;> cases b <;> cases t <;> decide

-- Interleaved phase contributions are allowed. The permutation applies
-- to the integer contributions after evaluating the basis trajectory.
inductive Paired : List Nat → Prop
  | nil : Paired []
  | add {xs} (a b t : Bool) : Paired xs →
      Paired (extra a b t :: extra a b (toggle a b t) :: xs)
  | perm {xs ys} : Paired xs → xs.Perm ys → Paired ys

theorem sameSum {xs ys : List Nat} (p : xs.Perm ys) : xs.sum = ys.sum := by
  induction p with
  | nil => rfl
  | cons _ _ ih => simp only [List.sum_cons, ih]
  | swap => simp only [List.sum_cons]; omega
  | trans _ _ h k => exact h.trans k

theorem exactPhase {xs : List Nat} (h : Paired xs) (original : Nat) :
    (original + xs.sum) % 4 = original % 4 := by
  induction h with
  | nil => simp
  | add a b t _ ih =>
      have ok := (reverse a b t).2
      simp only [List.sum_cons]
      omega
  | perm _ p ih =>
      rw [← sameSum p]
      exact ih

-- A reversed control order may preserve the permutation while breaking phase.
theorem badOrder :
    (extra true false true + extra false true true) % 4 = 2 := by decide

end Relative
