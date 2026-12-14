import Lean

namespace CBS11

/-- A point to the left of a previously supported endpoint cannot improve
upon that endpoint when the reliability price is increased. -/
theorem support_left (ca cx pa px la l : Int)
    (hp : px ≤ pa) (hl : la ≤ l)
    (ha : ca - la*pa ≤ cx - la*px) :
    ca - l*pa ≤ cx - l*px := by
  have hm := Int.mul_nonneg (show 0 ≤ l-la by omega)
    (show 0 ≤ pa-px by omega)
  simp only [Int.sub_mul, Int.mul_sub] at hm
  omega

/-- Symmetric support exclusion at the right endpoint. -/
theorem support_right (cb cx pb px lb l : Int)
    (hp : pb ≤ px) (hl : l ≤ lb)
    (hb : cb - lb*pb ≤ cx - lb*px) :
    cb - l*pb ≤ cx - l*px := by
  have hm := Int.mul_nonneg (show 0 ≤ lb-l by omega)
    (show 0 ≤ px-pb by omega)
  simp only [Int.sub_mul, Int.mul_sub] at hm
  omega

/-- Denominator-cleared interpolation of two optimal policies on
one support face. -/
theorem support_mix (w v p q c e l z : Int)
    (hc : c = z+l*p) (he : e = z+l*q) :
    w*c+v*e = (w+v)*z+l*(w*p+v*q) := by
  rw [hc, he]
  simp only [Int.mul_add, Int.add_mul]
  ac_rfl

/-- Independent local bound after changing the reliability target. -/
theorem target_lower (c p a l d : Int)
    (hl : 0 ≤ l) (hp : a ≤ p)
    (hd : d ≤ c-l*p) : d+l*a ≤ c := by
  have hm := Int.mul_le_mul_of_nonneg_left hp hl
  omega

/-- Integer-weight update for the even-minus-odd phase-error mass
when an independent Bernoulli phase flip is applied. -/
theorem phase_parity (even odd d p : Int) :
    ((d-p)*even+p*odd) - ((d-p)*odd+p*even) =
      (d-2*p)*(even-odd) := by
  simp only [Int.sub_mul, Int.mul_sub, Int.mul_assoc, Int.two_mul]
  omega

/-- With a phase error rate of 1/8 per exposure, two unavoidable
report-delay exposures give fidelity 25/32, below 7/8. -/
theorem report_quality_control :
    (2 : Nat)*25 = 32+18 ∧ (25 : Nat)*8 < 7*32 := by
  decide

#print axioms support_left
#print axioms support_right
#print axioms support_mix
#print axioms target_lower
#print axioms phase_parity
#print axioms report_quality_control

end CBS11
