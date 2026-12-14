import Lean

namespace CBS02

/-- A weighted walk with a right-appended edge. -/
inductive Walk {V W : Type} (add : W → W → W) (zero : W)
    (edge : V → V → W → Prop) : V → V → W → Prop where
  | nil (v : V) : Walk add zero edge v v zero
  | snoc {s u v : V} {x w : W} :
      Walk add zero edge s u x → edge u v w →
      Walk add zero edge s v (add x w)

/-- A closed family of upper envelopes propagates through every finite walk.
The relation and right translation monotonicity are explicit hypotheses. -/
theorem walk_cover {V W : Type} (add : W → W → W) (zero : W)
    (le : W → W → Prop)
    (trans : ∀ {a b c : W}, le a b → le b c → le a c)
    (mono : ∀ {a b : W} (w : W), le a b → le (add a w) (add b w))
    (edge : V → V → W → Prop) (C : V → W → Prop)
    (closed : ∀ {u v : V} {w p : W}, edge u v w → C u p →
      ∃ q, C v q ∧ le (add p w) q) :
    ∀ {s t : V} {x : W}, Walk add zero edge s t x →
      (∃ p, C s p ∧ le zero p) → ∃ q, C t q ∧ le x q := by
  intro s t x h
  induction h with
  | nil v =>
    intro hbase
    exact hbase
  | snoc hw he ih =>
    intro hbase
    obtain ⟨p, hp, hxp⟩ := ih hbase
    obtain ⟨q, hq, hpq⟩ := closed he hp
    exact ⟨q, hq, trans (mono _ hxp) hpq⟩

/-- A cap on the accepting envelopes bounds the weight of each accepting walk. -/
theorem walk_cap {V W : Type} (add : W → W → W) (zero : W)
    (le : W → W → Prop)
    (trans : ∀ {a b c : W}, le a b → le b c → le a c)
    (mono : ∀ {a b : W} (w : W), le a b → le (add a w) (add b w))
    (edge : V → V → W → Prop) (C : V → W → Prop)
    (closed : ∀ {u v : V} {w p : W}, edge u v w → C u p →
      ∃ q, C v q ∧ le (add p w) q)
    (accept : V → Prop) (B : W)
    (accept_cap : ∀ {v : V} {p : W}, accept v → C v p → le p B)
    {s t : V} {x : W} (h : Walk add zero edge s t x)
    (base : ∃ p, C s p ∧ le zero p) (ha : accept t) : le x B := by
  obtain ⟨q, hq, hxq⟩ := walk_cover add zero le trans mono edge C closed h base
  exact trans hxq (accept_cap ha hq)

def repeatWeight (c : Int) : Nat → Int
  | 0 => 0
  | n + 1 => repeatWeight c n + c

theorem repeat_ge_count (c : Int) (hc : 0 < c) (n : Nat) :
    (n : Int) ≤ repeatWeight c n := by
  induction n with
  | zero => simp [repeatWeight]
  | succ n ih =>
    simp only [repeatWeight]
    omega

/-- Projected integer height of a positive cycle escapes any standard cap. -/
theorem positive_cycle_escape (prefix cycle suffix B : Int) (hc : 0 < cycle) :
    ∃ n : Nat, B < prefix + repeatWeight cycle n + suffix := by
  let n : Nat := (B - prefix - suffix + 1).toNat
  have h := repeat_ge_count cycle hc n
  refine ⟨n, ?_⟩
  have ht : B - prefix - suffix + 1 ≤ (n : Int) := by
    dsimp [n]
    omega
  omega

#print axioms walk_cover
#print axioms walk_cap
#print axioms repeat_ge_count
#print axioms positive_cycle_escape

end CBS02
