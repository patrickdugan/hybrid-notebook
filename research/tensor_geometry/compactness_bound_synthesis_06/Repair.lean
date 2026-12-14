import Lean

namespace CBS06

/-- The greatest integer root label permitted by a cap and one binary
equiprobable Bellman constraint, with already repaired child labels. -/
def repairTwo (cap c x y : Nat) : Nat :=
  min cap (c + (x + y) / 2)

theorem repair_two_sound (cap c x y : Nat) :
    repairTwo cap c x y ≤ cap ∧
    2 * repairTwo cap c x y ≤ 2 * c + x + y := by
  unfold repairTwo
  omega

theorem repair_two_greatest (cap c x y l x' y' : Nat)
    (hcap : l ≤ cap) (hx : x' ≤ x) (hy : y' ≤ y)
    (h : 2 * l ≤ 2 * c + x' + y') :
    l ≤ repairTwo cap c x y := by
  unfold repairTwo
  omega

/-- A deterministic action contributes exactly its local Bellman residual
plus the continuation gap. -/
theorem residual_one (U L Q U₁ L₁ c : Int)
    (hu : U = c + U₁) (hq : Q = c + L₁) :
    U - L = Q - L + (U₁ - L₁) := by
  omega

/-- Twice the expected gap, decomposed into the immediate residual
and the two child gaps. -/
theorem residual_two (U L Q U₁ U₂ L₁ L₂ c : Int)
    (hu : 2 * U = 2 * c + U₁ + U₂)
    (hq : 2 * Q = 2 * c + L₁ + L₂) :
    2 * (U - L) = 2 * (Q - L) + (U₁ - L₁) + (U₂ - L₂) := by
  omega

theorem residual_four (U L Q U₁ U₂ U₃ U₄ L₁ L₂ L₃ L₄ c : Int)
    (hu : 4 * U = 4 * c + U₁ + U₂ + U₃ + U₄)
    (hq : 4 * Q = 4 * c + L₁ + L₂ + L₃ + L₄) :
    4 * (U - L) =
      4 * (Q - L) + (U₁ - L₁) + (U₂ - L₂) + (U₃ - L₃) + (U₄ - L₄) := by
  omega

/-- Two realizations with distinct best action values cannot stay in a
single value class if both are to have zero local residual. -/
theorem split_needed (a b p : Int) (hab : a < b)
    (ha : p = a) : 0 < b - p := by
  omega

#print axioms repair_two_sound
#print axioms repair_two_greatest
#print axioms residual_one
#print axioms residual_two
#print axioms residual_four
#print axioms split_needed

end CBS06
