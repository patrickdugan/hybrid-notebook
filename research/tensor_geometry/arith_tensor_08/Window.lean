import Blocks
import BadPaths

set_option autoImplicit false
noncomputable section
namespace AT08

variable {D V : Type} [Fintype D] [Fintype V]

def overlap (family : Bool → Set D) := ∃ j, ∀ i, j ∈ family i

/-- A certificate interface for each pair of starting rows. A bad root may
    depend on the pair. Only transitions whose endpoint is bad need ranks. -/
structure PairAudit (D V : Type) [Fintype D] (P : Table D) (n : ℕ) where
  edge : V → V → Prop
  rows : V → Bool → Set D
  update : ∀ a b, edge a b → ∃ M : Table D, stochastic M ∧
    ∀ i, rows b i = image (rows a i) M
  follow : ∀ i j, ∃ a b, Walk edge n a b ∧
    rows b false = supp (P i) ∧ rows b true = supp (P j)

variable {n : ℕ} {P : Table D}

omit [Fintype V] in
theorem overlapClosed (A : PairAudit D V P n) (a b : V) (e : A.edge a b)
    (h : overlap (A.rows a)) : overlap (A.rows b) := by
  obtain ⟨M,g,hM⟩ := A.update a b e
  obtain ⟨k,hk⟩ := persist (A.rows a) g h
  exact ⟨k,fun i => by rw [hM]; exact hk i⟩

omit [Fintype V] in
theorem rankedWindow (A : PairAudit D V P n)
    (rank : V → ℕ) (desc : ∀ a b, badEdge A.edge (fun z => overlap (A.rows z)) a b →
      rank b < rank a) (cap : ∀ a, rank a < n)
    (g : stochastic P) {u : ℝ} (lo : ∀ i, floorAt (P i) u) (hu : u ≤ 1)
    {x y : Row D} (hx : normed x) (hy : normed y) {r : ℝ} (hr : 0 ≤ r)
    (dist : tvBound x y r) : tvBound (push x P) (push y P) ((1-u)*r) := by
  apply contraction hx hy g hr hu dist
  intro i j
  obtain ⟨a,b,path,u₁,u₂⟩ := A.follow i j
  obtain ⟨l,h⟩ := blockGood (fun z => overlap (A.rows z))
    (overlapClosed A) rank desc path (cap a)
  have h₁ := h false
  have h₂ := h true
  rw [u₁] at h₁
  rw [u₂] at h₂
  exact ⟨l,lo i l h₁,lo j l h₂⟩

theorem acyclicWindow (A : PairAudit D V P n)
    (dag : cycleFree (badEdge A.edge (fun z => overlap (A.rows z))))
    (long : Fintype.card V ≤ n) (g : stochastic P)
    {q : ℝ} (lo : ∀ i, floorAt (P i) (q^n)) (hq : 0 ≤ q) (q1 : q ≤ 1)
    {x y : Row D} (hx : normed x) (hy : normed y) {r : ℝ} (hr : 0 ≤ r)
    (dist : tvBound x y r) : tvBound (push x P) (push y P) ((1-q^n)*r) := by
  obtain ⟨rank,cap,desc⟩ := rankExists dag
  exact rankedWindow A rank desc (fun a => lt_of_lt_of_le (cap a) long)
    g lo (pow_le_one₀ hq q1) hx hy hr dist

omit [Fintype V] in
theorem disjointWindow (A : PairAudit D V P n) (i j : D) (b : V)
    (fst : A.rows b false = supp (P i)) (snd : A.rows b true = supp (P j))
    (bad : ¬ overlap (A.rows b)) (g : stochastic P) {k : ℝ} (small : k < 1) :
    ¬ tvBound (P i) (P j) k := by
  apply separated (g i) (g j) _ small
  intro z a c
  apply bad
  refine ⟨z,?_⟩
  intro bit
  cases bit with
  | false => rw [fst]; exact a
  | true => rw [snd]; exact c

end AT08

#print axioms AT08.overlapClosed
#print axioms AT08.rankedWindow
#print axioms AT08.acyclicWindow
#print axioms AT08.disjointWindow
