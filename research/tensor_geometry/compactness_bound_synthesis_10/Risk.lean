import Lean

namespace CBS10

/-- A supporting line for cost minus lambda times delivery probability
gives a lower bound on every feasible policy. All labels are scaled
integers, with probability units absorbed into lambda. -/
theorem dual_lower (cost probability target lambda lower : Int)
    (hl : 0 ≤ lambda) (hp : target ≤ probability)
    (hb : lower ≤ cost - lambda * probability) :
    lower + lambda * target ≤ cost := by
  have hm := Int.mul_le_mul_of_nonneg_left hp hl
  omega

/-- Both endpoints on one support line imply that their weighted
mixture is on the same line, after clearing the mixing denominator. -/
theorem mixture_support (a b p q c d lambda z : Int)
    (hc : c = z + lambda*p) (hd : d = z + lambda*q) :
    a*c + b*d = (a+b)*z + lambda*(a*p+b*q) := by
  rw [hc, hd]
  simp only [Int.mul_add, Int.add_mul]
  ac_rfl

/-- Weighted lower bounds are preserved when conditioning on outcomes. -/
theorem weighted_lower (a b x y u v : Int)
    (ha : 0 ≤ a) (hb : 0 ≤ b) (hx : x ≤ u) (hy : y ≤ v) :
    a*x + b*y ≤ a*u + b*v := by
  have h1 := Int.mul_le_mul_of_nonneg_left hx ha
  have h2 := Int.mul_le_mul_of_nonneg_left hy hb
  omega

theorem deadline_infeasible (p maxP target : Int)
    (hmax : p ≤ maxP) (hbad : maxP < target) : ¬ target ≤ p := by
  omega

/-- A report at age D can be usable only when D is strictly below
the finite lifetime L. -/
theorem expired_before_report (D L age : Nat)
    (hD : L ≤ D) (hreport : D ≤ age) : ¬ age < L := by
  omega

/-- Fixture: probability scaled by four, cost scaled by two.
The half mixture reaches the required 3/4 with cost 5/2,
strictly below the deterministic fast action's cost 3. -/
theorem strict_mixture_fixture :
    (2 : Nat) + 4 = 2 * 3 ∧
    (4 : Nat) + 6 = 2 * 5 ∧
    (5 : Nat) < 6 := by
  decide

#print axioms dual_lower
#print axioms mixture_support
#print axioms weighted_lower
#print axioms deadline_infeasible
#print axioms expired_before_report
#print axioms strict_mixture_fixture

end CBS10
