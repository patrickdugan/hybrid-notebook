import Lean

namespace CBS17

/-- Probability is higher and cost plus probability is lower.
All costs and probabilities use a common positive integer scale. -/
def Better (c p d q : Int) : Prop :=
  q ≤ p ∧ c+p ≤ d+q

theorem better_add (c p d q e r f s : Int)
    (h : Better c p d q) (k : Better e r f s) :
    Better (c+e) (p+r) (d+f) (q+s) := by
  unfold Better at *
  omega

theorem better_fee (c p d q a b : Int)
    (h : Better c p d q) (hab : a ≤ b) :
    Better (a+c) p (b+d) q := by
  unfold Better at *
  omega

theorem terminal_better (unit c p : Int)
    (hu : 0 ≤ unit) (hc : unit ≤ c) (hp : 0 ≤ p) (hb : p ≤ unit) :
    Better 0 unit c p := by
  unfold Better
  omega

/-- If a coupling preserves the stronger two-coordinate order,
a nonnegative scalar support price preserves it strictly whenever
the improved policy has larger success probability. -/
theorem support_strict (c p d q lam : Int)
    (h : Better c p d q) (hl : 0 ≤ lam) (hp : q < p) :
    c-lam*p < d-lam*q := by
  have hm := Int.mul_le_mul_of_nonneg_left (show q ≤ p by omega) hl
  unfold Better at h
  omega

theorem support_tie (c p d q lam : Int)
    (h : Better c p d q) (hl : 0 ≤ lam)
    (he : c-lam*p = d-lam*q) : p=q ∧ c=d := by
  by_cases hp : q < p
  · have hs := support_strict c p d q lam h hl hp
    omega
  · have hh := h.1
    have hpq : p=q := by omega
    subst q
    omega

structure Atom where
  weight : Int
  costGood : Int
  probGood : Int
  costBad : Int
  probBad : Int

/-- The two nonnegative differences transported by a coupling. -/
def gaps : List Atom → Int × Int
  | [] => (0,0)
  | a::xs =>
      (a.weight*(a.probGood-a.probBad)+(gaps xs).1,
       a.weight*(a.costBad+a.probBad-(a.costGood+a.probGood))+(gaps xs).2)

theorem transport_gaps (xs : List Atom)
    (h : ∀ a ∈ xs, 0 ≤ a.weight ∧ Better a.costGood a.probGood a.costBad a.probBad) :
    0 ≤ (gaps xs).1 ∧ 0 ≤ (gaps xs).2 := by
  induction xs with
  | nil => simp [gaps]
  | cons a xs ih =>
    have ha := h a (by simp)
    have ht : ∀ b ∈ xs, 0 ≤ b.weight ∧ Better b.costGood b.probGood b.costBad b.probBad := by
      intro b hb
      exact h b (by simp [hb])
    have he := ha.2
    unfold Better at he
    have hp : 0 ≤ a.probGood-a.probBad := by omega
    have hc : 0 ≤ a.costBad+a.probBad-(a.costGood+a.probGood) := by omega
    have h1 := Int.mul_nonneg ha.1 hp
    have h2 := Int.mul_nonneg ha.1 hc
    have hr := ih ht
    change 0 ≤ a.weight*(a.probGood-a.probBad)+(gaps xs).1 ∧
      0 ≤ a.weight*(a.costBad+a.probBad-(a.costGood+a.probGood))+(gaps xs).2
    exact ⟨Int.add_nonneg h1 hr.1, Int.add_nonneg h2 hr.2⟩

/-- Recurrence normalization factors in the transformed fixed-basis
Walsh coordinates. Clearing denominators gives this product identity. -/
theorem recurrence_normalizer (u x : Int) :
    1+u*x+u+x=(1+u)*(1+x) := by
  simp only [Int.mul_add, Int.add_mul, Int.mul_one, Int.one_mul]
  omega

/-- Componentwise order of ratio numerators is preserved by
nonnegative partner-coordinate combinations. -/
theorem ratio_mix (v w v' w' a b y z : Int)
    (hv : v'*a ≤ v*b) (hw : w'*a ≤ w*b)
    (hy : 0 ≤ y) (hz : 0 ≤ z) :
    (v'*y+w'*z)*a ≤ (v*y+w*z)*b := by
  have h1 := Int.mul_le_mul_of_nonneg_right hv hy
  have h2 := Int.mul_le_mul_of_nonneg_right hw hz
  have h3 : v'*a*y+w'*a*z ≤ v*b*y+w*b*z := by omega
  calc
    (v'*y+w'*z)*a = v'*a*y+w'*a*z := by
      rw [Int.add_mul]
      ac_rfl
    _ ≤ v*b*y+w*b*z := h3
    _ = (v*y+w*z)*b := by
      rw [Int.add_mul]
      ac_rfl

/-- For an independent channel with coordinate t/d in [0,1],
the factor (1+u)/(1+u*t/d) increases with u. -/
theorem channel_factor (u x t d : Int)
    (hx : x ≤ u) (ht : t ≤ d) :
    (1+x)*(d+u*t) ≤ (1+u)*(d+x*t) := by
  have h1 : 0 ≤ u-x := by omega
  have h2 : 0 ≤ d-t := by omega
  have h := Int.mul_nonneg h1 h2
  simp only [Int.sub_mul, Int.mul_sub] at h
  have he : x*(u*t) = u*(x*t) := by ac_rfl
  simp only [Int.mul_add, Int.add_mul, Int.one_mul]
  rw [he]
  omega

/-- If positive continuation cost is dropped, a zero-cost wait and
a zero-cost terminal action can tie while having different reliability. -/
theorem zero_cost_tie_control :
    (0 : Int)-0*0 = 0-0*1 ∧ (0 : Int) < 1 ∧ ¬ Better 0 1 0 0 := by
  unfold Better
  decide

#print axioms better_add
#print axioms better_fee
#print axioms terminal_better
#print axioms support_strict
#print axioms support_tie
#print axioms transport_gaps
#print axioms recurrence_normalizer
#print axioms ratio_mix
#print axioms channel_factor
#print axioms zero_cost_tie_control

end CBS17
