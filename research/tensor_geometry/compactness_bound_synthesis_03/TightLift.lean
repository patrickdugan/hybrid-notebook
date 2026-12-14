import Lean

namespace CBS03

inductive Walk {V : Type} (edge : V → V → Int → Prop) : V → V → Int → Prop where
  | nil (v : V) : Walk edge v v 0
  | snoc {s u v : V} {x w : Int} :
    Walk edge s u x → edge u v w → Walk edge s v (x + w)

theorem walk_le {V : Type} (p : V → Int) (edge : V → V → Int → Prop)
    (upper : ∀ {u v : V} {w : Int}, edge u v w → w ≤ p v - p u)
    {s t : V} {w : Int} (h : Walk edge s t w) : w ≤ p t - p s := by
  induction h with
  | nil => omega
  | snoc hw he ih =>
    have hloc := upper he
    omega

theorem tight_walk_eq {V : Type} (p : V → Int) (edge : V → V → Int → Prop)
    {s t : V} {w : Int}
    (h : Walk (fun u v z => edge u v z ∧ z = p v - p u) s t w) :
    w = p t - p s := by
  induction h with
  | nil => omega
  | snoc hw he ih =>
    have hloc := he.2
    omega

theorem tight_of_eq {V : Type} (p : V → Int) (edge : V → V → Int → Prop)
    (upper : ∀ {u v : V} {w : Int}, edge u v w → w ≤ p v - p u)
    {s t : V} {w : Int} (h : Walk edge s t w) :
    w = p t - p s →
    Walk (fun u v z => edge u v z ∧ z = p v - p u) s t w := by
  induction h with
  | nil =>
    intro _
    exact Walk.nil _
  | snoc hw he ih =>
    intro heq
    have hp := walk_le p edge upper hw
    have hloc := upper he
    exact Walk.snoc (ih (by omega)) ⟨he, by omega⟩

/-- An upper simulation plus an abstract potential bounds every concrete walk. -/
theorem quotient_walk_bound {V A : Type} (edge : V → V → Int → Prop)
    (f : V → A) (p : A → Int)
    (simulate : ∀ {u v : V} {w : Int}, edge u v w → w ≤ p (f v) - p (f u))
    (B : Int) (cap : ∀ a : A, p a ≤ B)
    {s t : V} {w : Int} (h : Walk edge s t w) (root : p (f s) = 0) :
    w ≤ B := by
  have hp := walk_le (fun v => p (f v)) edge simulate h
  have ht := cap (f t)
  omega

#print axioms walk_le
#print axioms tight_walk_eq
#print axioms tight_of_eq
#print axioms quotient_walk_bound

end CBS03
