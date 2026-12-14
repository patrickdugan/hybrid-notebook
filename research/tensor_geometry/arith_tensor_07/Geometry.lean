import Target

set_option autoImplicit false
noncomputable section
open Finset
namespace AT07

/-- Nearest-line coordinates of one column. A test of norm sqrt(3)
    has the indicated lower projection and upper complementary norm.
    The proof includes the zero-mass boundary without dividing by it. -/
theorem nearOverlap (x e along test d : ℝ)
    (mass : 0 ≤ x) (err : 0 ≤ e) (pos : 0 ≤ along)
    (pyth : x^2 = along^2 + e^2) (defect : 6/5*e^2 ≤ d)
    (angle : 1619/1000*along - 62/100*e ≤ test)
    (near : d < 7/1000*x^2) : 156/100*x ≤ test := by
  have small : e ≤ 77/1000*x := by
    by_contra! bad
    have t := pow_le_pow_left₀ (show 0 ≤ 77/1000*x by linarith) bad.le 2
    nlinarith only [t, defect, near, sq_nonneg x]
  have s := pow_le_pow_left₀ err small 2
  have big : 997/1000*x ≤ along := by
    by_contra! bad
    have t := mul_self_lt_mul_self pos bad
    nlinarith only [t, pyth, s, sq_nonneg x]
  linarith only [mass, small, big, angle]

/-- The complement is discarded only for reward. Both mass and cost stay
    in the inequality. All three guess tests use this same one-column bound. -/
theorem payoffColumn {k : Type} [Fintype k] (z y v h : k → ℝ)
    (x e along m d rest loss : ℝ)
    (mass : 0 ≤ x) (err : 0 ≤ e) (pos : 0 ≤ along)
    (hm : 0 ≤ m) (hr : 0 ≤ rest) (extra : 6/5*rest ≤ loss)
    (pyth : x^2 = along^2 + e^2) (defect : 6/5*e^2 ≤ d)
    (angle : 1619/1000*along - 62/100*e ≤ ∑ i, z i*v i)
    (hz : ∀ i, 0 ≤ z i) (hy : ∀ i, 0 ≤ y i) (hh : ∀ i, 0 ≤ h i)
    (norm : ∑ i, (z i)^2 = x^2) (eq : ∀ i, y i*h i = z i)
    (quad : (∑ i, (y i)^2)^2 ≤ m*(∑ i, (y i)^2))
    (mix : ∑ i, (v i)^2*h i ≤ 1) :
    x^2 + rest ≤ 17/100*m + 1000/7*(d+loss) := by
  apply selectedCap _ _ _ _ _ (sq_nonneg _) hm (by nlinarith [sq_nonneg e]) hr extra
  intro near
  have close := nearOverlap x e along _ d mass err pos pyth defect angle near
  have test := fourthPower z y v h m hz hy hh eq (whitenBudget _ m hm quad) mix
  rw [norm] at test
  have p := pow_le_pow_left₀ (show 0 ≤ 156/100*x by linarith) close 4
  linarith only [p, test]

/-- The variational form of the smallest Schmidt weight on a common
    padded support. Use the untouched marginal of the instrument. -/
theorem tailSplit {ι : Type} [Fintype ι] {U : Type} (before : U → ℝ)
    (after : ι → U → ℝ) (tail : ι → ℝ)
    (keep : ∀ u, ∑ i, after i u = before u)
    (lb : ∀ i u, tail i ≤ after i u) (u : U) :
    ∑ i, tail i ≤ before u := by
  rw [← keep u]
  exact sum_le_sum fun i _ => lb i u

end AT07

#print axioms AT07.nearOverlap
#print axioms AT07.payoffColumn
#print axioms AT07.tailSplit
