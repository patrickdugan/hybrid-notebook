import Lean

namespace CBS18

structure Face where
  d : Int
  lo : Int
  hi : Int

/-- A scalar lower label plus both tie extrema, with an attaining
action for each extremum. Units and probability denominators are
cleared before applying these local integer lemmas. -/
def FaceOK (actions : List Face) (f : Face) : Prop :=
  (∀ a ∈ actions, f.d ≤ a.d ∧
    (f.d = a.d → f.lo ≤ a.lo ∧ a.hi ≤ f.hi)) ∧
  (∃ a ∈ actions, f.d = a.d ∧ f.lo = a.lo) ∧
  (∃ a ∈ actions, f.d = a.d ∧ f.hi = a.hi)

theorem face_unique (actions : List Face) (a b : Face)
    (ha : FaceOK actions a) (hb : FaceOK actions b) :
    a.d = b.d ∧ a.lo = b.lo ∧ a.hi = b.hi := by
  rcases ha with ⟨ha, ⟨l, hl, hld, hll⟩, ⟨r, hr, hrd, hrr⟩⟩
  rcases hb with ⟨hb, ⟨s, hs, hsd, hsl⟩, ⟨t, ht, htd, htr⟩⟩
  have h1 := (ha s hs).1
  have h2 := (hb l hl).1
  have hd : a.d = b.d := by omega
  have h3 := ((ha s hs).2 (by omega)).1
  have h4 := ((hb l hl).2 (by omega)).1
  have h5 := ((ha t ht).2 (by omega)).2
  have h6 := ((hb r hr).2 (by omega)).2
  omega

structure Reach where
  p : Int
  cost : Int

def MaxOK (actions : List Reach) (m : Reach) : Prop :=
  (∀ a ∈ actions, a.p ≤ m.p ∧ (m.p = a.p → m.cost ≤ a.cost)) ∧
  (∃ a ∈ actions, m.p = a.p ∧ m.cost = a.cost)

theorem max_unique (actions : List Reach) (a b : Reach)
    (ha : MaxOK actions a) (hb : MaxOK actions b) :
    a.p = b.p ∧ a.cost = b.cost := by
  rcases ha with ⟨ha, ⟨s, hs, hsp, hsc⟩⟩
  rcases hb with ⟨hb, ⟨t, ht, htp, htc⟩⟩
  have h1 := (ha t ht).1
  have h2 := (hb s hs).1
  have hp : a.p = b.p := by omega
  have h3 := (ha t ht).2 (by omega)
  have h4 := (hb s hs).2 (by omega)
  omega

/-- Appending checked local transitions leaves the earlier proof valid. -/
theorem checked_prefix_append {A : Type} (Step : A → A → Prop)
    (x : Nat → A) (h H : Nat)
    (old : ∀ k, k < h → Step (x k) (x (k+1)))
    (suffix : ∀ k, h ≤ k → k < H → Step (x k) (x (k+1))) :
    ∀ k, k < H → Step (x k) (x (k+1)) := by
  intro k hk
  by_cases hlt : k < h
  · exact old k hlt
  · exact suffix k (by omega) hk

/-- If each local checker has a unique answer, all verified prefixes
agree with any other sequence of valid answers at every common layer. -/
theorem verified_prefix_unique {A : Type} (Step : A → A → Prop)
    (unique : ∀ a b c, Step a b → Step a c → b = c)
    (x y : Nat → A) (H : Nat) (base : x 0 = y 0)
    (hx : ∀ k, k < H → Step (x k) (x (k+1)))
    (hy : ∀ k, k < H → Step (y k) (y (k+1)))
    (k : Nat) (hk : k ≤ H) : x k = y k := by
  induction k with
  | zero => exact base
  | succ k ih =>
    have hlt : k < H := by omega
    have he := ih (by omega)
    have hs := hx k hlt
    have ht := hy k hlt
    rw [← he] at ht
    exact unique _ _ _ hs ht

theorem mixture_line (a b p q c e lam d : Int)
    (hc : c = d + lam*p) (he : e = d + lam*q) :
    a*c+b*e = (a+b)*d+lam*(a*p+b*q) := by
  rw [hc, he]
  simp only [Int.mul_add, Int.add_mul]
  ac_rfl

theorem query_lower (d lam target p c : Int)
    (hl : 0 ≤ lam) (hp : target ≤ p)
    (hd : d ≤ c-lam*p) :
    d+lam*target ≤ c := by
  have h := Int.mul_le_mul_of_nonneg_left hp hl
  omega

theorem query_sharp (d lam target p c : Int)
    (hl : 0 ≤ lam) (hp : target ≤ p)
    (hd : c = d+lam*p)
    (ht : lam*(p-target) = 0) :
    c = d+lam*target := by
  simp only [Int.mul_sub] at ht
  omega

/-- A forged minimum reliability can preserve the scalar score and
even have an attaining action, yet fails the full tie inequality. -/
theorem hidden_tie_rejected :
    ¬ FaceOK [⟨1,1,1⟩, ⟨1,2,2⟩] ⟨1,2,2⟩ := by
  intro h
  have hbad := ((h.1 ⟨1,1,1⟩ (by simp)).2 rfl).1
  change (2 : Int) ≤ 1 at hbad
  omega

#print axioms face_unique
#print axioms max_unique
#print axioms checked_prefix_append
#print axioms verified_prefix_unique
#print axioms mixture_line
#print axioms query_lower
#print axioms query_sharp
#print axioms hidden_tie_rejected

end CBS18
