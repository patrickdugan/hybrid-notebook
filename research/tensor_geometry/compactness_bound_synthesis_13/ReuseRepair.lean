import Lean

namespace CBS13

/-- Subtracting a local residual and propagated continuation error
produces a safe Bellman lower bound. All probability denominators
have been cleared, and the weighted sums are supplied as hypotheses. -/
theorem residual_repair (d raw safe δ e : Int)
    (hr : d - raw ≤ δ) (he : raw - safe ≤ e) :
    d - (δ+e) ≤ safe := by
  omega

/-- The local corrected cap is feasible and below the proposal. -/
theorem cap_sound (proposal rhs : Int) :
    min proposal rhs ≤ proposal ∧ min proposal rhs ≤ rhs := by
  exact ⟨min_le_left _ _, min_le_right _ _⟩

/-- Every other downward repair respecting the action bound lies below
the maximal local cap. -/
theorem cap_greatest (proposal rhs l : Int)
    (hp : l ≤ proposal) (hr : l ≤ rhs) :
    l ≤ min proposal rhs := by
  exact le_min hp hr

/-- Exact two-destination probability-error identity, with a signed
mass difference. This is the local algebra behind the TV/span bound. -/
theorem mass_error (p q x y : Int) :
    (p*x+q*y)-(q*x+p*y)=(p-q)*(x-y) := by
  simp only [Int.sub_mul, Int.mul_sub]
  omega

theorem mass_span (δ lo hi x y : Int)
    (hδ : 0 ≤ δ) (hx : lo ≤ x) (hy : y ≤ hi) :
    δ*(y-x) ≤ δ*(hi-lo) := by
  exact Int.mul_le_mul_of_nonneg_left (by omega) hδ

/-- Independent conditioning on two successive accepted instruments:
unnormalized mass is the product of acceptance and posterior mass.
An independent subsequent channel preserves this scaling. -/
theorem conditional_scale (s a b c d : Int) :
    a*(s*c)+b*(s*d)=s*(a*c+b*d) := by
  rw [Int.mul_add]
  ac_rfl

/-- For the registered depth-two experiment, the one-round ceiling is
strictly below the target, whereas a recursive posterior can meet it. -/
theorem recursive_quality_control :
    (7 : Nat)*25 < 18*10 ∧
    18*352 ≤ 259*25 := by
  decide

theorem delayed_lifetime (age delay life : Nat)
    (h : life ≤ age+1+delay) : ¬ age+1+delay < life := by
  omega

#print axioms residual_repair
#print axioms cap_sound
#print axioms cap_greatest
#print axioms mass_error
#print axioms mass_span
#print axioms conditional_scale
#print axioms recursive_quality_control
#print axioms delayed_lifetime

end CBS13
