import Mathlib.Data.Fintype.Card

set_option autoImplicit false
namespace AT08

variable {V : Type} {R : V → V → Prop} {a b c : V} {m n : ℕ}

inductive Walk (E : V → V → Prop) : ℕ → V → V → Prop where
  | done (x : V) : Walk E 0 x x
  | step {i : ℕ} {x y z : V} : E x y → Walk E i y z → Walk E (i+1) x z

theorem join (u : Walk R m a b) (v : Walk R n b c) : Walk R (n+m) a c := by
  induction u with
  | done => exact v
  | step e _ ih => exact .step e (ih v)

theorem splitAt (u : Walk R m a b) (h : n ≤ m) :
    ∃ c, Walk R n a c ∧ Walk R (m-n) c b := by
  induction n generalizing m a with
  | zero => exact ⟨a, .done a, u⟩
  | succ n ih =>
    cases u with
    | done => omega
    | step e p =>
      obtain ⟨z,h₁,h₂⟩ := ih p (Nat.le_of_succ_le_succ h)
      exact ⟨z, .step e h₁, by simpa using h₂⟩

def cycleFree (E : V → V → Prop) : Prop :=
  ∀ (x : V) (i : ℕ), 0 < i → ¬ Walk E i x x

/-- Strict descent certificate computed from the reflexive future. -/
theorem rankExists [Fintype V] (h : cycleFree R) :
    ∃ r : V → ℕ, (∀ x, r x < Fintype.card V) ∧ ∀ x y, R x y → r y < r x := by
  classical
  let f (x : V) := Finset.univ.filter (fun z => ∃ i, Walk R i x z)
  have self (x : V) : x ∈ f x := Finset.mem_filter.mpr
    ⟨Finset.mem_univ _, 0, .done x⟩
  refine ⟨fun x => (f x).card - 1, ?_, ?_⟩
  · intro x
    have s := Finset.card_le_univ (f x)
    have p := Finset.card_pos.mpr (show (f x).Nonempty from ⟨x,self x⟩)
    dsimp only
    omega
  · intro x y e
    have s : f y ⊂ f x := by
      constructor
      · intro z hz
        obtain ⟨_, i, p⟩ := Finset.mem_filter.mp hz
        exact Finset.mem_filter.mpr ⟨Finset.mem_univ _,i+1,.step e p⟩
      · intro sub
        obtain ⟨_, i, p⟩ := Finset.mem_filter.mp (sub (self x))
        exact h x (i+1) (by omega) (.step e p)
    have t := Finset.card_lt_card s
    have p := Finset.card_pos.mpr (show (f y).Nonempty from ⟨y,self y⟩)
    dsimp only
    omega

theorem pathBound (r : V → ℕ) (h : ∀ x y, R x y → r y < r x)
    (p : Walk R n a b) : n + r b ≤ r a := by
  induction p with
  | done => omega
  | step e _ ih => have := h _ _ e; omega

theorem dagBound [Fintype V] (h : cycleFree R) (p : Walk R n a b) :
    n < Fintype.card V := by
  obtain ⟨r,s,t⟩ := rankExists h
  have := pathBound r t p
  exact lt_of_le_of_lt (by omega : n ≤ r a) (s a)

/-- Prefix and nonempty loop imply bad walks of every prescribed length. -/
theorem lasso (u : Walk R m a b) (v : Walk R n b b) (pos : 0 < n) (k : ℕ) :
    ∃ z, Walk R k a z := by
  have big (i : ℕ) : ∃ j, i ≤ j ∧ Walk R j a b := by
    induction i with
    | zero => exact ⟨m,Nat.zero_le _,u⟩
    | succ i ih =>
      obtain ⟨j,le,p⟩ := ih
      exact ⟨n+j,by omega,join p v⟩
  obtain ⟨_,le,p⟩ := big k
  obtain ⟨z,q,_⟩ := splitAt p le
  exact ⟨z,q⟩

/-- Only reachable vertices belong in V. A uniform cutoff exists exactly
    when no root reaches a cycle. -/
theorem cutoffIff [Fintype V] (root : V → Prop)
    (reach : ∀ x, ∃ a i, root a ∧ Walk R i a x) :
    (∃ k, ∀ a z, root a → ¬ Walk R k a z) ↔ cycleFree R := by
  constructor
  · rintro ⟨k,H⟩ x i hi p
    obtain ⟨a,j,ha,u⟩ := reach x
    obtain ⟨z,q⟩ := lasso u p hi k
    exact H a z ha q
  · exact fun h => ⟨Fintype.card V,fun _ _ _ p => (Nat.lt_irrefl _) (dagBound h p)⟩

def badEdge (R : V → V → Prop) (good : V → Prop) (x y : V) :=
  R x y ∧ ¬ good x ∧ ¬ good y

theorem badPrefix (good : V → Prop) (closed : ∀ x y, R x y → good x → good y)
    (p : Walk R n a b) (hb : ¬ good b) :
    ¬ good a ∧ Walk (badEdge R good) n a b := by
  induction p with
  | done => exact ⟨hb,.done _⟩
  | step e _ ih =>
    obtain ⟨hy,q⟩ := ih hb
    have hx := mt (closed _ _ e) hy
    exact ⟨hx,.step ⟨e,hx,hy⟩ q⟩

theorem blockGood (good : V → Prop) (closed : ∀ x y, R x y → good x → good y)
    (r : V → ℕ) (desc : ∀ x y, badEdge R good x y → r y < r x)
    (p : Walk R n a b) (len : r a < n) : good b := by
  by_contra hb
  have := pathBound r desc (badPrefix good closed p hb).2
  omega

end AT08

#print axioms AT08.join
#print axioms AT08.splitAt
#print axioms AT08.rankExists
#print axioms AT08.pathBound
#print axioms AT08.dagBound
#print axioms AT08.lasso
#print axioms AT08.cutoffIff
#print axioms AT08.badPrefix
#print axioms AT08.blockGood
