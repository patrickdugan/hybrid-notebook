import Std

/- Ordered paths with unrestricted interior frames. No matrix representation,
   commutativity, finiteness, or conjugation invariance is assumed. -/
namespace Holonomy

structure MetricGroup (G : Type) where
  one : G
  mul : G → G → G
  inv : G → G
  len : G → Nat
  assoc (x y z) : mul (mul x y) z = mul x (mul y z)
  left (x) : mul one x = x
  right (x) : mul x one = x
  cancel (x) : mul (inv x) x = one
  undo (x) : mul x (inv x) = one
  zero : len one = 0
  triangle (x y) : len (mul x y) ≤ len x + len y

variable {G : Type} (M : MetricGroup G)
local infixl:70 " ⋆ " => M.mul
abbrev Edges (G : Type) := List (Nat × G)

def hol : Edges G → G
  | [] => M.one
  | (_, u) :: es => hol es ⋆ u

def transfer (x y u : G) := y ⋆ u ⋆ M.inv x

-- One physical frame y connects a traversal to its suffix.
inductive Path : Edges G → G → G → Nat → Prop
  | nil (x) : Path [] x x 0
  | step {x y z u w es c} : Path es y z c →
      Path ((w,u)::es) x z (w * M.len (transfer M x y u) + c)

theorem telescope (x y z u v : G) :
    transfer M x z (v ⋆ u) = transfer M y z v ⋆ transfer M x y u := by
  unfold transfer
  simp only [M.assoc]
  rw [← M.assoc (M.inv y) y, M.cancel, M.left]

theorem lower {es : Edges G} {x z c a}
    (p : Path M es x z c) (small : ∀ e ∈ es, a ≤ e.1) :
    a * M.len (transfer M x z (hol M es)) ≤ c := by
  induction p with
  | nil x => simp [hol, transfer, M.right, M.undo, M.zero]
  | @step x y z u w es c p ih =>
    have hw : a ≤ w := small (w,u) (by simp)
    have ht := ih (fun e h => small e (List.mem_cons_of_mem _ h))
    rw [hol, telescope M x y]
    refine Nat.le_trans (Nat.mul_le_mul_left a (M.triangle _ _)) ?_
    rw [Nat.mul_add, Nat.add_comm]
    exact Nat.add_le_add (Nat.mul_le_mul_right _ hw) ht

theorem idle (es : Edges G) (z : G) : Path M es (z ⋆ hol M es) z 0 := by
  induction es with
  | nil => simpa [hol, M.right] using Path.nil (M := M) z
  | cons e es ih =>
    obtain ⟨w,u⟩ := e
    have h := Path.step (x := z ⋆ (hol M es ⋆ u)) (w := w) (u := u) ih
    simpa [hol, transfer, M.assoc z (hol M es) u, M.undo, M.zero] using h

-- Put the entire boundary transfer on a chosen edge of price a.
theorem concentrate (es : Edges G) (x z : G) (a : Nat)
    (hit : ∃ u, (a,u) ∈ es) :
    Path M es x z (a * M.len (transfer M x z (hol M es))) := by
  induction es generalizing x with
  | nil => simp at hit
  | cons e es ih =>
    obtain ⟨w,u⟩ := e
    obtain ⟨v,h⟩ := hit
    rcases List.mem_cons.mp h with h | h
    · cases h
      simpa only [hol, transfer, M.assoc z (hol M es) _, Nat.add_zero] using
        Path.step (x := x) (w := a) (u := u) (idle M es z)
    · let y := x ⋆ M.inv u
      have he : transfer M x y u = M.one := by
        unfold transfer y
        rw [M.assoc x (M.inv u) u, M.cancel, M.right, M.undo]
      rw [hol, telescope M x y, he, M.right]
      simpa only [he, M.zero, Nat.mul_zero, Nat.zero_add] using
        Path.step (x := x) (w := w) (u := u) (ih y ⟨v,h⟩)

structure Cycle (G : Type) where
  es : Edges G
  a : Nat
  small : ∀ e ∈ es, a ≤ e.1
  hit : ∃ u, (a,u) ∈ es

def price (C : Cycle G) (g : G) :=
  C.a * M.len (transfer M g g (hol M C.es))

def Minimum (P : Nat → Prop) (m : Nat) := P m ∧ ∀ n, P n → m ≤ n

theorem weightedCycle (C : Cycle G) (g : G) :
    Minimum (Path M C.es g g) (price M C g) :=
  ⟨concentrate M _ _ _ _ C.hit, fun _ p => lower M p C.small⟩

-- Independent interiors, exactly one common root.
inductive Bouquet (g : G) : List (Cycle G) → Nat → Prop
  | nil : Bouquet g [] 0
  | cons {C cs c d} : Path M C.es g g c → Bouquet g cs d →
      Bouquet g (C :: cs) (c + d)

def total (g : G) (cs : List (Cycle G)) := (cs.map (fun C => price M C g)).sum

theorem fixedRoot (g : G) (cs : List (Cycle G)) :
    Minimum (Bouquet M g cs) (total M g cs) := by
  induction cs with
  | nil =>
    exact ⟨Bouquet.nil, fun n _ => Nat.zero_le n⟩
  | cons C cs ih =>
    have hc := weightedCycle M C g
    rw [show total M g (C::cs) = price M C g + total M g cs by simp [total]]
    refine ⟨Bouquet.cons hc.1 ih.1, ?_⟩
    intro n hn
    cases hn with
    | cons p b => exact Nat.add_le_add (hc.2 _ p) (ih.2 _ b)

private theorem least (P : Nat → Prop) (n : Nat) (h : P n) :
    ∃ m, Minimum P m := by
  classical
  induction n using Nat.strongRecOn with
  | ind n ih =>
    by_cases hn : ∃ k, k < n ∧ P k
    · obtain ⟨k,lt,hk⟩ := hn
      exact ih k lt hk
    · exact ⟨n, h, fun k hk => Nat.le_of_not_gt (fun lt => hn ⟨k, lt, hk⟩)⟩

theorem commonRoot (cs : List (Cycle G)) :
    ∃ g, (∀ h, total M g cs ≤ total M h cs) ∧
      Minimum (fun n => ∃ h, Bouquet M h cs n) (total M g cs) := by
  obtain ⟨_, ⟨g,rfl⟩, hmin⟩ := least (fun n => ∃ h, total M h cs = n)
    (total M M.one cs) ⟨M.one,rfl⟩
  refine ⟨g, fun h => hmin _ ⟨h,rfl⟩, ⟨g,(fixedRoot M g cs).1⟩, ?_⟩
  rintro n ⟨h,hb⟩
  exact Nat.le_trans (hmin _ ⟨h,rfl⟩) ((fixedRoot M h cs).2 n hb)

#print axioms weightedCycle
#print axioms commonRoot
end Holonomy
