import Lean

namespace CBS04

/-- Finite, fully branched control trees, with worst-branch cost. -/
inductive Policy {V : Type} (terminal : V → Prop)
    (one : V → V → Nat → Prop)
    (two : V → V → V → Nat → Prop) : V → Nat → Prop where
  | done {s : V} : terminal s → Policy terminal one two s 0
  | step {s t : V} {c b : Nat} :
      one s t c → Policy terminal one two t b →
      Policy terminal one two s (c + b)
  | branch {s t u : V} {c b d : Nat} :
      two s t u c → Policy terminal one two t b →
      Policy terminal one two u d →
      Policy terminal one two s (c + max b d)

/-- A Bellman subsolution lower-bounds every proper finite policy. -/
theorem policy_lower {V : Type} (terminal : V → Prop)
    (one : V → V → Nat → Prop) (two : V → V → V → Nat → Prop)
    (L : V → Nat)
    (hz : ∀ {s : V}, terminal s → L s = 0)
    (h1 : ∀ {s t : V} {c : Nat}, one s t c → L s ≤ c + L t)
    (h2 : ∀ {s t u : V} {c : Nat},
       two s t u c → L s ≤ c + max (L t) (L u))
    {s : V} {b : Nat} (P : Policy terminal one two s b) : L s ≤ b := by
  induction P with
  | done ht =>
    have h := hz ht
    omega
  | step ha hp ih =>
    have h := h1 ha
    omega
  | branch ha hp hq ihp ihq =>
    have h := h2 ha
    omega

theorem clip_one (p q c B : Nat) (h : p ≤ c + q) :
    min p B ≤ c + min q B := by
  omega

theorem clip_two (p q r c B : Nat) (h : p ≤ c + max q r) :
    min p B ≤ c + max (min q B) (min r B) := by
  omega

/-- A path with two CNOTs and the two-use base lower bound, or
a path with at least three CNOTs and the universal base lower bound,
certifies the lower envelope of the two tariff lines. -/
theorem tariff_lower (a b lam n charge : Nat)
    (h : (n = 2 ∧ a ≤ charge) ∨ (3 ≤ n ∧ b ≤ charge)) :
    min (a + 2 * lam) (b + 3 * lam) ≤ charge + n * lam := by
  rcases h with h | h
  · obtain ⟨hn, hc⟩ := h
    subst n
    omega
  · obtain ⟨hn, hc⟩ := h
    have hmul := Nat.mul_le_mul_right lam hn
    omega

#print axioms policy_lower
#print axioms clip_one
#print axioms clip_two
#print axioms tariff_lower

end CBS04
