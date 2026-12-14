import Lean

namespace CBS14

/-- Accumulated lower and feasible upper bounds can only improve
the width of a certified interval. -/
theorem interval_tightens (l u l' u' : Int)
    (hl : l ≤ l') (hu : u' ≤ u) (h : l' ≤ u') :
    0 ≤ u' - l' ∧ u' - l' ≤ u - l := by
  omega

theorem tolerance_certificate (l u optimum eps : Int)
    (hl : l ≤ optimum) (hu : optimum ≤ u)
    (he : u - l ≤ eps) :
    u - optimum ≤ eps ∧ optimum - l ≤ eps := by
  omega

/-- A supporting lower certificate at any nonnegative price is valid
for all policies meeting the reliability threshold. -/
theorem price_lower (l c p alpha lam : Int)
    (h : l ≤ c - lam*p) (hp : alpha ≤ p) (hl : 0 ≤ lam) :
    l + lam*alpha ≤ c := by
  have hm := Int.mul_le_mul_of_nonneg_left hp hl
  omega

/-- A strictly improving exact support score cannot have belonged
to a candidate set whose chord supports that entire set. -/
theorem strict_new_point (score chord : Int)
    (hs : score < chord) : ¬ chord ≤ score := by
  omega

/-- One pending source reserves a pair even before its hidden report.
The capacity bound holds whether acceptance is zero or one. -/
theorem reserved_capacity (held own other cap accepted : Nat)
    (h : 1 + held + own + other ≤ cap) (ha : accepted ≤ 1) :
    accepted + held + own + other ≤ cap := by
  omega

/-- Product mass for independent acceptance and elementary trials,
with their common denominators cleared. -/
theorem product_mass (a d x y : Int) :
    a*x + a*y + (d-a)*x + (d-a)*y = d*(x+y) := by
  simp only [Int.sub_mul, Int.mul_add]
  omega

/-- Row elimination preserves an equation when the eliminated
equation is subtracted with an arbitrary integer multiplier.
The rational solver clears denominators separately. -/
theorem row_equation (lhs rhs pivot pivotRhs k : Int)
    (h : lhs = rhs) (hp : pivot = pivotRhs) :
    lhs - k*pivot = rhs - k*pivotRhs := by
  rw [h,hp]

/-- In the registered age convention a fresh pair can survive a
recurrence and a report slot at life three; an age-two source cannot. -/
theorem source_refresh_control :
    (0 : Nat)+1+1 < 3 ∧ ¬ (2 : Nat)+1+1 < 3 := by
  decide

#print axioms interval_tightens
#print axioms tolerance_certificate
#print axioms price_lower
#print axioms strict_new_point
#print axioms reserved_capacity
#print axioms product_mass
#print axioms row_equation
#print axioms source_refresh_control

end CBS14
