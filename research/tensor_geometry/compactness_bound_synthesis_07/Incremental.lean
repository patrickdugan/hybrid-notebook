import Lean

namespace CBS07

/-- A weighted action uses exactly the labels on its support. -/
def weightedSum (v : Nat → Int) : List (Nat × Nat) → Int
  | [] => 0
  | (i,w) :: xs => (w : Int) * v i + weightedSum v xs

theorem weighted_sum_unchanged (v u : Nat → Int) (xs : List (Nat × Nat))
    (h : ∀ p ∈ xs, v p.1 = u p.1) :
    weightedSum v xs = weightedSum u xs := by
  induction xs with
  | nil => rfl
  | cons p ps ih =>
    cases p with
    | mk i w =>
      have hp : v i = u i := h (i,w) (by simp)
      have ht : ∀ a ∈ ps, v a.1 = u a.1 := by
        intro a ha
        exact h a (by simp [ha])
      simp [weightedSum, hp, ih ht]

/-- A finite prefix of nonnegative survival mass or residual. -/
def prefixSum (f : Nat → Int) : Nat → Int
  | 0 => 0
  | n+1 => prefixSum f n + f n

/-- With a finite expected-potential drift inequality at every time,
every finite accumulated survival mass is bounded by the initial potential. -/
theorem drift_prefix (mass potential : Nat → Int)
    (h : ∀ k, mass k + potential (k+1) ≤ potential k) (n : Nat) :
    prefixSum mass n + potential n ≤ potential 0 := by
  induction n with
  | zero => simp [prefixSum]
  | succ n ih =>
    have hn := h n
    simp only [prefixSum]
    omega

theorem survival_bound (mass potential : Nat → Int)
    (h : ∀ k, mass k + potential (k+1) ≤ potential k)
    (hn : ∀ k, 0 ≤ potential k) (n : Nat) :
    prefixSum mass n ≤ potential 0 := by
  have hp := drift_prefix mass potential h n
  have hz := hn n
  omega

/-- Exact finite-prefix residual accounting, including the residual tail. -/
theorem residual_prefix (residual gap : Nat → Int)
    (h : ∀ k, gap k = residual k + gap (k+1)) (n : Nat) :
    prefixSum residual n + gap n = gap 0 := by
  induction n with
  | zero => simp [prefixSum]
  | succ n ih =>
    have hn := h n
    simp only [prefixSum]
    omega

/-- Values 8/3 and 5/3 for the two-phase retry fixture, scaled by three.
The waiting and attempting policy equations and both unused-action
lower inequalities are checked after clearing probability denominators. -/
theorem phase_retry_certificate :
    (8 : Nat) = 3 + 5 ∧
    4 * (5 : Nat) = 4 * 3 + 8 ∧
    4 * (8 : Nat) ≤ 4 * 6 + 3 * 5 ∧
    (5 : Nat) ≤ 3 + 8 := by
  decide

/-- Probability 3/4 is retained when two equal-value outcome classes merge. -/
theorem weighted_merge_control :
    8 * (7 : Nat) = 8 + 2 * 8 + 4 * 8 ∧
    2 * (5 : Nat) = 2 + 8 ∧ (5 : Nat) < 7 := by
  decide

#print axioms weighted_sum_unchanged
#print axioms drift_prefix
#print axioms survival_bound
#print axioms residual_prefix
#print axioms phase_retry_certificate
#print axioms weighted_merge_control

end CBS07
