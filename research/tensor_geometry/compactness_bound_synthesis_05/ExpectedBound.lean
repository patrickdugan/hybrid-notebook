import Lean

namespace CBS05

/-- A proper finite policy tree with exactly represented scaled expected cost.
For a two-outcome action both outcomes have probability one half.
The scale is fixed externally; deterministic costs are already scaled. -/
inductive ExpectedPolicy {V : Type} (terminal : V → Prop)
    (one : V → V → Nat → Prop)
    (two : V → V → V → Nat → Prop) : V → Nat → Prop where
  | done {s : V} : terminal s → ExpectedPolicy terminal one two s 0
  | step {s t : V} {c b : Nat} :
      one s t c → ExpectedPolicy terminal one two t b →
      ExpectedPolicy terminal one two s (c + b)
  | branch {s t u : V} {c x y b : Nat} :
      two s t u c → ExpectedPolicy terminal one two t x →
      ExpectedPolicy terminal one two u y →
      2 * b = 2 * c + x + y →
      ExpectedPolicy terminal one two s b

theorem expected_policy_lower {V : Type} (terminal : V → Prop)
    (one : V → V → Nat → Prop) (two : V → V → V → Nat → Prop)
    (L : V → Nat)
    (hz : ∀ {s : V}, terminal s → L s = 0)
    (h1 : ∀ {s t : V} {c : Nat}, one s t c → L s ≤ c + L t)
    (h2 : ∀ {s t u : V} {c : Nat},
       two s t u c → 2 * L s ≤ 2 * c + L t + L u)
    {s : V} {b : Nat} (P : ExpectedPolicy terminal one two s b) :
    L s ≤ b := by
  induction P with
  | done ht =>
    have h := hz ht
    omega
  | step ha hp ih =>
    have h := h1 ha
    omega
  | branch ha hp hq hb ihp ihq =>
    have h := h2 ha
    omega

/-- Equal-value grouping preserves the two-outcome inequality when
multiplicity is retained. -/
theorem merge_two {V A : Type} (f : V → A) (p : A → Nat)
    (s t u : V) (c : Nat)
    (h : 2 * p (f s) ≤ 2 * c + p (f t) + p (f u))
    (he : f t = f u) :
    p (f s) ≤ c + p (f t) := by
  rw [he] at h ⊢
  omega

/-- Scale by four: root value 5, action fee 1, child values 8 and 0.
Root clipping breaks the expected Bellman inequality. -/
theorem expected_clip_failure :
    (2 * (20 : Nat) = 2 * 4 + 32 + 0) ∧
    ¬ (2 * min (20 : Nat) 20 ≤ 2 * 4 + min 32 20 + min 0 20) := by
  decide

/-- Four equiprobable branches with values 8,8,8,0 have mean 6.
Deduplicating classes changes their weights and gives mean 4. -/
theorem multiplicity_failure :
    (4 * (7 : Nat) = 4 * 1 + 8 + 8 + 8 + 0) ∧
    (2 * (5 : Nat) = 2 * 1 + 8 + 0) ∧ (5 : Nat) < 7 := by
  decide

#print axioms expected_policy_lower
#print axioms merge_two
#print axioms expected_clip_failure
#print axioms multiplicity_failure

end CBS05
