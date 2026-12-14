import Lean

namespace CBS15

/-- Prefix recurrence invariance: a table computed through a longer
horizon agrees with every shorter prefix using the same boundary
and deterministic Bellman operator. -/
theorem prefix_agrees {A : Type} (F : Nat → A → A)
    (x y : Nat → A) (H : Nat)
    (base : x 0 = y 0)
    (hx : ∀ k, k < H → x (k+1) = F k (x k))
    (hy : ∀ k, k < H → y (k+1) = F k (y k))
    (k : Nat) (hk : k ≤ H) : x k = y k := by
  induction k with
  | zero => exact base
  | succ k ih =>
    have hlt : k < H := by omega
    have he := ih (by omega)
    rw [hx k hlt, hy k hlt, he]

/-- Two independent binary reports have a normalized product law
after clearing probability denominators. -/
theorem joint_report_mass (a b d e : Int) :
    a*b + a*(e-b) + (d-a)*b + (d-a)*(e-b) = d*e := by
  simp only [Int.sub_mul, Int.mul_sub]
  omega

theorem report_marginal (a b e : Int) :
    a*b + a*(e-b) = a*e := by
  simp only [Int.mul_sub]
  omega

/-- Both unresolved sources must be reserved before independent
generation starts, irrespective of the reports subsequently received. -/
theorem two_pending_capacity (a b k l cap : Nat)
    (ha : a ≤ 1) (hb : b ≤ 1)
    (h : 2+k+l ≤ cap) : a+b+k+l ≤ cap := by
  omega

theorem independent_products_nonnegative (a b : Int)
    (ha : 0 ≤ a) (hb : 0 ≤ b) : 0 ≤ a*b :=
  Int.mul_nonneg ha hb

/-- Positive fee and decreasing duration label give a strict
one-step decrease in expectation after clearing a denominator. -/
theorem drift_decreases (d current continuation : Int)
    (hd : 0 < d) (h : d + continuation ≤ current) :
    continuation < current := by
  omega

/-- Two identical depth-two Bell distributions with integer
weights (79,1,7,1)/88 have swap fidelity 13/16 under ideal storage. -/
theorem double_recursive_fidelity :
    (79 : Nat)+1+7+1=88 ∧
    (79^2+1^2+7^2+1^2 : Nat)*16=13*88^2 := by
  decide

theorem strict_floor_separation :
    (259 : Nat)*4 < 3*352 ∧
    3*16 ≤ 13*4 := by
  decide

#print axioms prefix_agrees
#print axioms joint_report_mass
#print axioms report_marginal
#print axioms two_pending_capacity
#print axioms independent_products_nonnegative
#print axioms drift_decreases
#print axioms double_recursive_fidelity
#print axioms strict_floor_separation

end CBS15
