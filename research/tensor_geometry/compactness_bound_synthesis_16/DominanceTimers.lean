import Lean

namespace CBS16

/-- Nonnegative Walsh coordinates preserve multiplication order
under a nonnegative independent-channel coordinate. -/
theorem walsh_channel_monotone (a b c : Int)
    (h : b ≤ a) (hc : 0 ≤ c) : b*c ≤ a*c :=
  Int.mul_le_mul_of_nonneg_right h hc

/-- The zero-label swap mass is one plus the sum of three Walsh
products, divided by four. This lemma clears the denominator. -/
theorem swap_mass_monotone (a b c x y z u v w : Int)
    (ha : x ≤ a) (hb : y ≤ b) (hc : z ≤ c)
    (hu : 0 ≤ u) (hv : 0 ≤ v) (hw : 0 ≤ w) :
    1+x*u+y*v+z*w ≤ 1+a*u+b*v+c*w := by
  have h1 := Int.mul_le_mul_of_nonneg_right ha hu
  have h2 := Int.mul_le_mul_of_nonneg_right hb hv
  have h3 := Int.mul_le_mul_of_nonneg_right hc hw
  omega

/-- Acceptance monotonicity in the checked parity bias. -/
theorem acceptance_monotone (a b x : Int) (hab : b ≤ a)
    (hx : 0 ≤ x) : 1+b*x ≤ 1+a*x := by
  have h := Int.mul_le_mul_of_nonneg_right hab hx
  omega

/-- When acceptance bias is held fixed, the recurrence numerator
for either complementary Walsh coordinate is monotone. -/
theorem fixed_bias_numerator (v w v' w' y z : Int)
    (hv : v' ≤ v) (hw : w' ≤ w) (hy : 0 ≤ y) (hz : 0 ≤ z) :
    v'*y+w'*z ≤ v*y+w*z := by
  have h1 := Int.mul_le_mul_of_nonneg_right hv hy
  have h2 := Int.mul_le_mul_of_nonneg_right hw hz
  omega

/-- Weighted terminal-advantage terms after clearing denominators. -/
def excess : List (Int × Int) → Int
  | [] => 0
  | (w,v)::xs => w*v + excess xs

theorem excess_nonneg (xs : List (Int × Int))
    (h : ∀ p ∈ xs, 0 ≤ p.1 ∧ 0 ≤ p.2) :
    0 ≤ excess xs := by
  induction xs with
  | nil => simp [excess]
  | cons p ps ih =>
    cases p with
    | mk w v =>
      have hp := h (w,v) (by simp)
      have ht : ∀ a ∈ ps, 0 ≤ a.1 ∧ 0 ≤ a.2 := by
        intro a ha
        exact h a (by simp [ha])
      have hw : 0 ≤ w := hp.1
      have hv : 0 ≤ v := hp.2
      have h1 : 0 ≤ w*v := Int.mul_nonneg hw hv
      have h2 : 0 ≤ excess ps := ih ht
      change 0 ≤ w*v + excess ps
      exact Int.add_nonneg h1 h2

/-- At least one positive mass shift from a strictly more expensive
continuation to terminal creates a strict scalar improvement. -/
theorem strict_terminal_shift (w v rest feeGap : Int)
    (hw : 0 < w) (hv : 0 < v) (hr : 0 ≤ rest) (hf : 0 ≤ feeGap) :
    0 < w*v+rest+feeGap := by
  have h := Int.mul_pos hw hv
  omega

/-- Exact recurrence counterexample, denominator-cleared:
acceptance increases 1/2 -> 11/16 while fidelity falls 5/8 -> 27/44. -/
theorem recurrence_counterexample :
    (11 : Nat)*2 > 16 ∧ 27*8 < 5*44 ∧
    5*5+1*2=27 ∧ 4*5=20 := by
  decide

theorem equal_fidelity_swap_counterexample :
    (6 : Nat)^2+2^2=40 ∧ 6^2=36 ∧ 36<40 := by
  decide

/-- A countdown exceeding one cannot be a due report. -/
theorem deferred_report (remaining : Nat) (h : 1 < remaining) :
    0 < remaining-1 ∧ remaining-1 < remaining := by
  omega

#print axioms walsh_channel_monotone
#print axioms swap_mass_monotone
#print axioms acceptance_monotone
#print axioms fixed_bias_numerator
#print axioms excess_nonneg
#print axioms strict_terminal_shift
#print axioms recurrence_counterexample
#print axioms equal_fidelity_swap_counterexample
#print axioms deferred_report

end CBS16
