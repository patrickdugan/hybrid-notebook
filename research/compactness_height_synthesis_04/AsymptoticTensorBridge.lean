/-
CHS-04: Asymptotic Tensor Spectrum & GHZ/Bell-Wire Simulation Bridge
(grounded in `constantterm/gln` `ForMathlib.AsymptoticSpectrum.Tensor.{Image,Classes,Mass}`
and CHS-03 `FourQubitInvariants.lean`)

Mechanizes in pure Lean 4.34.1 (Init only, no Mathlib, standard axioms only):
1. Exact finite enumeration (`FinType`) and integer/natural finite sums (`sumInt`, `sumNat`)
   supporting `Unit`, `Bool`, `Fin n`, `Prod`, `Party4`, and `Bit4`.
2. Concrete partition systems (`Partitions V Ω`), box closure (`IsBox`), pushforward (`push`),
   product (`prod`), Kronecker weight product (`kron`, `⊠`), fibre-sum images (`fibreSum`,
   `images`), and Strassen-style tensor simulation preorder (`IsSimulatedBy`), including
   `of_sum_fiber`, `of_injective`, `of_eq`, `of_equiv`, `graph`, `push`, `prod_left`, and
   `kron_mono`.
3. `WeightedSamples`, `ghzSample` (`greenbergerHorneZeilinger`), `edgeWire` (`boolEdgeWire`),
   and full proofs of:
   - `wire_le_wire_add_wire`: EPR/Bell-wire routing triangle inequality
     `edgeWire p r ≲ (edgeWire p q).kron (edgeWire q r)` via `IsSimulatedBy.graph`,
   - `wire_symm`, `wire_chain_3`, `edgeWire_le_ghz4`, `ghz4_le_bell_tree`,
     `ghz4_le_bell_star`, and concrete Bell-wire party relocation (`push_relocate_one_bit`).
4. Exact-integer multiplicative height / `LogMassLE` (`totalMass`, `MassBound`):
   - Exact Kronecker multiplicativity `totalMass (μ ⊠ ν) = totalMass μ * totalMass ν` and
     `massBound_kron`, `massBound_push`, `massBound_kronPow` (`B ^ n`),
   - Exact fibre-sum dot-product height bound `massBound_height_dotProduct_le`
     (exact-integer counterpart of `Tensor.LogMassLE.height_dotProduct_le`).
5. Bridge to CHS-03 4-qubit invariants (`H4`, `L4`, `M4`, `N4`):
   - Universal box factorization `box_bit4_factorization`,
   - Mutual simulation equivalence between abstract `WeightedSamples` (`ghz`, `edgeWire ⊗ edgeWire`,
     `w4Sample`) and concrete `Bit4` tensor realizations,
   - Strict non-simulation obstruction certificates in `WeightedSamples Party4`:
     * `GHZ_4` and `Bell_{12} ⊗ Bell_{34}` are strictly incomparable,
     * `GHZ_4`, `Bell_{12} ⊗ Bell_{34}`, and `witnessT4` cannot be simulated by `W_4`,
     * `Bell_{12} ⊗ Bell_{34}` and `witnessT4` cannot be simulated by `GHZ_4` or `GHZ_4(Fin 3)`,
     * `Bell_{13} ⊗ Bell_{24}` and `witnessT4` cannot be simulated by `Bell_{12} ⊗ Bell_{34}`,
   - Exact tight mass-to-invariant height bounds (`4 * |H4(T)| ≤ B^2`,
     `256 * |L4(T)|, |M4(T)|, |N4(T)| ≤ B^4`) and Farey unique-snap soundness under
     Kronecker-power mass scaling (`mass_kronPow_farey_snap_sound`).
-/

namespace CHS04

/-! ## 1. Finite Enumeration (`FinType`) & Exact Integer / Natural Finite Sums -/

/-- Duplicate-free list predicate (self-contained in `Init`). -/
inductive NoDup {α : Type} : List α → Prop where
  | nil : NoDup []
  | cons : ∀ {x : α} {xs : List α}, x ∉ xs → NoDup xs → NoDup (x :: xs)

/-- Concrete finite enumeration class without Mathlib `Fintype`. -/
class FinType (α : Type) where
  elems : List α
  complete : ∀ x : α, x ∈ elems
  nodup : NoDup elems

private theorem noDup_append {α : Type} {l₁ l₂ : List α}
    (h₁ : NoDup l₁) (h₂ : NoDup l₂) (hdisj : ∀ x, x ∈ l₁ → x ∉ l₂) :
    NoDup (l₁ ++ l₂) := by
  induction h₁ with
  | nil => exact h₂
  | cons hnot hrest ih =>
    apply NoDup.cons
    · intro hmem
      rcases List.mem_append.mp hmem with hm | hm
      · exact hnot hm
      · exact hdisj _ (List.Mem.head _) hm
    · exact ih (fun y hy => hdisj y (List.Mem.tail _ hy))

private theorem noDup_map {α β : Type} {f : α → β} (hinj : ∀ a b, f a = f b → a = b)
    {l : List α} (h : NoDup l) : NoDup (l.map f) := by
  induction h with
  | nil => exact NoDup.nil
  | cons hnot hrest ih =>
    apply NoDup.cons
    · intro hmem
      rcases List.mem_map.mp hmem with ⟨y, hy, hfy⟩
      have heq := hinj _ _ hfy
      subst heq
      exact hnot hy
    · exact ih

private theorem noDup_flatMap_prod {α β : Type} {la : List α} {lb : List β}
    (ha : NoDup la) (hb : NoDup lb) :
    NoDup (la.flatMap (fun a => lb.map (fun b => (a, b)))) := by
  induction ha with
  | nil => exact NoDup.nil
  | cons hnot hrest ih =>
    simp only [List.flatMap_cons]
    apply noDup_append
    · exact noDup_map (fun _ _ h => (Prod.mk.inj h).2) hb
    · exact ih
    · intro z hz hmem
      rcases List.mem_map.mp hz with ⟨b, _, rfl⟩
      rcases List.mem_flatMap.mp hmem with ⟨a', ha', hm'⟩
      rcases List.mem_map.mp hm' with ⟨b', _, hpair⟩
      have haeq : a' = _ := (Prod.mk.inj hpair).1
      rw [haeq] at ha'
      exact hnot ha'

instance : FinType Unit where
  elems := [()]
  complete := fun () => List.Mem.head _
  nodup := NoDup.cons (by simp) NoDup.nil

instance : FinType Bool where
  elems := [false, true]
  complete := fun b => by cases b <;> simp
  nodup := NoDup.cons (by simp) (NoDup.cons (by simp) NoDup.nil)

instance {α β : Type} [FinType α] [FinType β] : FinType (α × β) where
  elems := (FinType.elems (α := α)).flatMap (fun a => (FinType.elems (α := β)).map (fun b => (a, b)))
  complete := fun ⟨a, b⟩ => by
    apply List.mem_flatMap.mpr
    exact ⟨a, FinType.complete a, List.mem_map.mpr ⟨b, FinType.complete b, rfl⟩⟩
  nodup := noDup_flatMap_prod (FinType.nodup (α := α)) (FinType.nodup (α := β))

/-- Explicit enumeration of `Fin n` without relying on external lemmas. -/
def finElems : (n : Nat) → List (Fin n)
  | 0 => []
  | n + 1 => ⟨0, Nat.zero_lt_succ n⟩ :: (finElems n).map Fin.succ

private theorem mem_finElems {n : Nat} (i : Fin n) : i ∈ finElems n := by
  induction n with
  | zero => exact Fin.elim0 i
  | succ n ih =>
    rcases i with ⟨k, hk⟩
    cases k with
    | zero => exact List.Mem.head _
    | succ k' =>
      apply List.Mem.tail
      apply List.mem_map.mpr
      exact ⟨⟨k', Nat.lt_of_succ_lt_succ hk⟩, ih ⟨k', Nat.lt_of_succ_lt_succ hk⟩, rfl⟩

private theorem noDup_finElems (n : Nat) : NoDup (finElems n) := by
  induction n with
  | zero => exact NoDup.nil
  | succ n ih =>
    apply NoDup.cons
    · intro hmem
      rcases List.mem_map.mp hmem with ⟨j, _, hj⟩
      have h0 : j.val + 1 = 0 := congrArg Fin.val hj
      omega
    · refine noDup_map ?_ ih
      intro a b h
      have hv : a.val + 1 = b.val + 1 := congrArg Fin.val h
      exact Fin.ext (by omega)

instance {n : Nat} : FinType (Fin n) where
  elems := finElems n
  complete := mem_finElems
  nodup := noDup_finElems n

/-- Exact integer sum over a list. -/
def listSumInt {α : Type} : List α → (α → Int) → Int
  | [], _ => 0
  | x :: xs, f => f x + listSumInt xs f

/-- Exact natural-number sum over a list. -/
def listSumNat {α : Type} : List α → (α → Nat) → Nat
  | [], _ => 0
  | x :: xs, f => f x + listSumNat xs f

/-- Exact integer sum over a `FinType`. -/
def sumInt {α : Type} [FinType α] (f : α → Int) : Int :=
  listSumInt (FinType.elems (α := α)) f

/-- Exact natural-number sum over a `FinType`. -/
def sumNat {α : Type} [FinType α] (f : α → Nat) : Nat :=
  listSumNat (FinType.elems (α := α)) f

private theorem listSumInt_congr {α : Type} {l : List α} {f g : α → Int}
    (h : ∀ x, x ∈ l → f x = g x) : listSumInt l f = listSumInt l g := by
  induction l with
  | nil => rfl
  | cons x xs ih =>
    simp only [listSumInt]
    rw [h x (List.Mem.head _), ih (fun y hy => h y (List.Mem.tail _ hy))]

private theorem listSumInt_zero {α : Type} (l : List α) : listSumInt l (fun _ => 0) = 0 := by
  induction l with
  | nil => rfl
  | cons _ xs ih => simp [listSumInt, ih]

private theorem listSumInt_add {α : Type} (l : List α) (f g : α → Int) :
    listSumInt l (fun x => f x + g x) = listSumInt l f + listSumInt l g := by
  induction l with
  | nil => rfl
  | cons x xs ih => simp only [listSumInt, ih]; omega

private theorem listSumInt_mul_left {α : Type} (l : List α) (c : Int) (f : α → Int) :
    listSumInt l (fun x => c * f x) = c * listSumInt l f := by
  induction l with
  | nil => simp [listSumInt]
  | cons x xs ih => simp only [listSumInt, ih, Int.mul_add]

private theorem listSumInt_append {α : Type} (l₁ l₂ : List α) (f : α → Int) :
    listSumInt (l₁ ++ l₂) f = listSumInt l₁ f + listSumInt l₂ f := by
  induction l₁ with
  | nil => simp [listSumInt]
  | cons x xs ih => simp only [List.cons_append, listSumInt, ih]; omega

private theorem listSumInt_map {α β : Type} (l : List α) (g : α → β) (f : β → Int) :
    listSumInt (l.map g) f = listSumInt l (fun x => f (g x)) := by
  induction l with
  | nil => rfl
  | cons x xs ih => simp [listSumInt, ih]

private theorem listSumInt_flatMap {α β : Type} (l : List α) (g : α → List β) (f : β → Int) :
    listSumInt (l.flatMap g) f = listSumInt l (fun x => listSumInt (g x) f) := by
  induction l with
  | nil => rfl
  | cons x xs ih => simp [List.flatMap_cons, listSumInt_append, listSumInt, ih]

private theorem listSumInt_swap {α β : Type} (la : List α) (lb : List β) (f : α → β → Int) :
    listSumInt la (fun a => listSumInt lb (fun b => f a b)) =
      listSumInt lb (fun b => listSumInt la (fun a => f a b)) := by
  induction la with
  | nil => simp [listSumInt, listSumInt_zero]
  | cons a as ih =>
    simp only [listSumInt, ih, listSumInt_add]

private theorem listSumInt_eq_zero_of_all {α : Type} {l : List α} {f : α → Int}
    (h : ∀ x, x ∈ l → f x = 0) : listSumInt l f = 0 := by
  rw [listSumInt_congr h, listSumInt_zero]

private theorem listSumInt_single {α : Type} {l : List α} (hnd : NoDup l) (y : α)
    (hy : y ∈ l) (c : Int) [DecidableEq α] :
    listSumInt l (fun x => if y = x then c else 0) = c := by
  induction hnd with
  | nil => cases hy
  | @cons x xs hnot hrest ih =>
    simp only [listSumInt]
    by_cases heq : y = x
    · subst heq
      have h0 : listSumInt xs (fun z => if y = z then c else 0) = 0 := by
        apply listSumInt_eq_zero_of_all
        intro z hz
        have hne : y ≠ z := fun h => hnot (h ▸ hz)
        simp [hne]
      simp [h0]
    · have hmem : y ∈ xs := by
        cases hy with
        | head => exact absurd rfl heq
        | tail _ hm => exact hm
      simp [heq, ih hmem]

private theorem sumInt_congr {α : Type} [FinType α] {f g : α → Int}
    (h : ∀ x, f x = g x) : sumInt f = sumInt g :=
  listSumInt_congr (fun x _ => h x)

private theorem sumInt_prod {α β : Type} [FinType α] [FinType β] (f : α × β → Int) :
    sumInt f = sumInt (fun a => sumInt (fun b => f (a, b))) := by
  unfold sumInt
  change listSumInt ((FinType.elems (α := α)).flatMap (fun a => (FinType.elems (α := β)).map (fun b => (a, b)))) f = _
  rw [listSumInt_flatMap]
  apply listSumInt_congr
  intro a _
  rw [listSumInt_map]

private theorem sumInt_swap {α β : Type} [FinType α] [FinType β] (f : α → β → Int) :
    sumInt (fun a => sumInt (fun b => f a b)) = sumInt (fun b => sumInt (fun a => f a b)) :=
  listSumInt_swap _ _ f

private theorem sumInt_mul_left {α : Type} [FinType α] (c : Int) (f : α → Int) :
    sumInt (fun x => c * f x) = c * sumInt f :=
  listSumInt_mul_left _ c f

private theorem sumInt_single {α : Type} [FinType α] [DecidableEq α] (y : α) (c : Int) :
    sumInt (fun x => if y = x then c else 0) = c :=
  listSumInt_single (FinType.nodup (α := α)) y (FinType.complete y) c

private theorem sumInt_single_symm {α : Type} [FinType α] [DecidableEq α] (y : α) (c : Int) :
    sumInt (fun x => if x = y then c else 0) = c := by
  rw [sumInt_congr (g := fun x => if y = x then c else 0) (fun x => by
    by_cases h : x = y
    · subst h; simp
    · have h' : y ≠ x := fun heq => h heq.symm
      simp [h, h'])]
  exact sumInt_single y c

private theorem sumInt_single_fn {α : Type} [FinType α] [DecidableEq α] (y : α) (f : α → Int) :
    sumInt (fun x => if x = y then f x else 0) = f y := by
  rw [sumInt_congr (g := fun x => if x = y then f y else 0) (fun x => by
    by_cases h : x = y
    · subst h; simp
    · simp [h])]
  exact sumInt_single_symm y (f y)

private theorem sumInt_fiberwise {Ξ Θ : Type} [FinType Ξ] [FinType Θ] [DecidableEq Θ]
    (h : Ξ → Θ) (P : Θ → Prop) [DecidablePred P] (ξ : Ξ → Int) :
    sumInt (fun t : Θ => if P t then sumInt (fun x : Ξ => if h x = t then ξ x else 0) else 0) =
      sumInt (fun x : Ξ => if P (h x) then ξ x else 0) := by
  have h1 : sumInt (fun t : Θ => if P t then sumInt (fun x : Ξ => if h x = t then ξ x else 0) else 0) =
      sumInt (fun t : Θ => sumInt (fun x : Ξ => if h x = t then (if P (h x) then ξ x else 0) else 0)) := by
    apply sumInt_congr
    intro t
    by_cases hp : P t
    · simp only [hp, ↓reduceIte]
      apply sumInt_congr
      intro x
      by_cases hxt : h x = t
      · rw [hxt]; simp [hp]
      · simp [hxt]
    · simp only [hp, ↓reduceIte]
      symm
      apply listSumInt_eq_zero_of_all
      intro x _
      by_cases hxt : h x = t
      · rw [hxt]; simp [hp]
      · simp [hxt]
  rw [h1, sumInt_swap]
  apply sumInt_congr
  intro x
  exact sumInt_single (h x) (if P (h x) then ξ x else 0)

private theorem listSumNat_congr {α : Type} {l : List α} {f g : α → Nat}
    (h : ∀ x, x ∈ l → f x = g x) : listSumNat l f = listSumNat l g := by
  induction l with
  | nil => rfl
  | cons x xs ih =>
    simp only [listSumNat]
    rw [h x (List.Mem.head _), ih (fun y hy => h y (List.Mem.tail _ hy))]

private theorem listSumNat_le {α : Type} {l : List α} {f g : α → Nat}
    (h : ∀ x, x ∈ l → f x ≤ g x) : listSumNat l f ≤ listSumNat l g := by
  induction l with
  | nil => exact Nat.le_refl 0
  | cons x xs ih =>
    simp only [listSumNat]
    exact Nat.add_le_add (h x (List.Mem.head _)) (ih (fun y hy => h y (List.Mem.tail _ hy)))

private theorem listSumNat_mul_left {α : Type} (l : List α) (c : Nat) (f : α → Nat) :
    listSumNat l (fun x => c * f x) = c * listSumNat l f := by
  induction l with
  | nil => simp [listSumNat]
  | cons x xs ih => simp only [listSumNat, ih, Nat.mul_add]

private theorem listSumNat_mul_right {α : Type} (l : List α) (f : α → Nat) (c : Nat) :
    listSumNat l (fun x => f x * c) = listSumNat l f * c := by
  induction l with
  | nil => simp [listSumNat]
  | cons x xs ih => simp only [listSumNat, ih, Nat.add_mul]

private theorem listSumNat_append {α : Type} (l₁ l₂ : List α) (f : α → Nat) :
    listSumNat (l₁ ++ l₂) f = listSumNat l₁ f + listSumNat l₂ f := by
  induction l₁ with
  | nil => simp [listSumNat]
  | cons x xs ih => simp only [List.cons_append, listSumNat, ih]; omega

private theorem listSumNat_map {α β : Type} (l : List α) (g : α → β) (f : β → Nat) :
    listSumNat (l.map g) f = listSumNat l (fun x => f (g x)) := by
  induction l with
  | nil => rfl
  | cons x xs ih => simp [listSumNat, ih]

private theorem listSumNat_flatMap {α β : Type} (l : List α) (g : α → List β) (f : β → Nat) :
    listSumNat (l.flatMap g) f = listSumNat l (fun x => listSumNat (g x) f) := by
  induction l with
  | nil => rfl
  | cons x xs ih => simp [List.flatMap_cons, listSumNat_append, listSumNat, ih]

private theorem natAbs_listSumInt_le {α : Type} (l : List α) (f : α → Int) :
    (listSumInt l f).natAbs ≤ listSumNat l (fun x => (f x).natAbs) := by
  induction l with
  | nil => simp [listSumInt, listSumNat]
  | cons x xs ih =>
    simp only [listSumInt, listSumNat]
    exact Nat.le_trans (Int.natAbs_add_le _ _) (Nat.add_le_add_left ih _)

private theorem natAbs_sumInt_le {α : Type} [FinType α] (f : α → Int) :
    (sumInt f).natAbs ≤ sumNat (fun x => (f x).natAbs) :=
  natAbs_listSumInt_le _ f

private theorem sumNat_prod {α β : Type} [FinType α] [FinType β] (f : α × β → Nat) :
    sumNat f = sumNat (fun a => sumNat (fun b => f (a, b))) := by
  unfold sumNat
  change listSumNat ((FinType.elems (α := α)).flatMap (fun a => (FinType.elems (α := β)).map (fun b => (a, b)))) f = _
  rw [listSumNat_flatMap]
  apply listSumNat_congr
  intro a _
  rw [listSumNat_map]

private theorem sumNat_le {α : Type} [FinType α] {f g : α → Nat}
    (h : ∀ x, f x ≤ g x) : sumNat f ≤ sumNat g :=
  listSumNat_le (fun x _ => h x)

/-! ## 2. Partition Systems, Box Closure, Fibre-Sum Images, & Tensor Simulation Preorder
       (Exact counterpart of `gln` `ForMathlib.AsymptoticSpectrum.Tensor.Image`) -/

/-- A `V`-indexed family of equivalence relations on sample space `Ω`. -/
abbrev Partitions (V Ω : Type) : Type := V → Setoid Ω

@[instance_reducible]
def setoidBot (Ω : Type) : Setoid Ω where
  r a b := a = b
  iseqv := ⟨fun _ => rfl, fun h => h.symm, fun h1 h2 => h1.trans h2⟩

@[instance_reducible]
def setoidTop (Ω : Type) : Setoid Ω where
  r _ _ := True
  iseqv := ⟨fun _ => trivial, fun _ => trivial, fun _ _ => trivial⟩

@[instance_reducible]
def setoidProd {Ω Θ : Type} (s₁ : Setoid Ω) (s₂ : Setoid Θ) : Setoid (Ω × Θ) where
  r p q := s₁.r p.1 q.1 ∧ s₂.r p.2 q.2
  iseqv :=
    ⟨fun _ => ⟨s₁.iseqv.refl _, s₂.iseqv.refl _⟩,
     fun ⟨h1, h2⟩ => ⟨s₁.iseqv.symm h1, s₂.iseqv.symm h2⟩,
     fun ⟨h1, h2⟩ ⟨h1', h2'⟩ => ⟨s₁.iseqv.trans h1 h1', s₂.iseqv.trans h2 h2'⟩⟩

namespace Partitions

/-- Discrete partition `⊥`: every party observes the exact sample `s ∈ Ω`. -/
@[instance_reducible]
def bot (V Ω : Type) : Partitions V Ω := fun _ => setoidBot Ω

/-- Indiscrete partition `⊤`: no party observes anything about `s ∈ Ω`. -/
@[instance_reducible]
def top (V Ω : Type) : Partitions V Ω := fun _ => setoidTop Ω

/-- Pushforward `κ.push g` along a party map `g : V → W` (`gln` `Partitions.push`). -/
@[instance_reducible]
def push {V W Ω : Type} (κ : Partitions V Ω) (g : V → W) : Partitions W Ω := fun w =>
  { r := fun s t => ∀ v, g v = w → (κ v).r s t
    iseqv :=
      ⟨fun _ _ _ => (κ _).iseqv.refl _,
       fun h v hv => (κ v).iseqv.symm (h v hv),
       fun h1 h2 v hv => (κ v).iseqv.trans (h1 v hv) (h2 v hv)⟩ }

/-- Product partition `κ.prod κ'` on `Ω × Θ` (`gln` `Partitions.prod`). -/
@[instance_reducible]
def prod {V Ω Θ : Type} (κ : Partitions V Ω) (κ' : Partitions V Θ) : Partitions V (Ω × Θ) :=
  fun v => setoidProd (κ v) (κ' v)

/-- Box-closure predicate (`gln` `Partitions.IsBox`). -/
def IsBox {V Ω : Type} (κ : Partitions V Ω) (E : Ω → Prop) : Prop :=
  ∀ s, (∀ v, ∃ t, E t ∧ (κ v).r s t) → E s

theorem push_apply {V W Ω : Type} {κ : Partitions V Ω} {g : V → W} {w : W} {s t : Ω} :
    (κ.push g w).r s t ↔ ∀ v, g v = w → (κ v).r s t := Iff.rfl

theorem prod_apply {V Ω Θ : Type} {κ : Partitions V Ω} {κ' : Partitions V Θ}
    {v : V} {s t : Ω × Θ} :
    (κ.prod κ' v).r s t ↔ (κ v).r s.1 t.1 ∧ (κ' v).r s.2 t.2 := Iff.rfl

private theorem setoid_ext {Ω : Type} {s₁ s₂ : Setoid Ω}
    (h : ∀ a b, s₁.r a b ↔ s₂.r a b) : s₁ = s₂ := by
  cases s₁; cases s₂
  have hr : _ = _ := funext (fun a => funext (fun b => propext (h a b)))
  subst hr
  rfl

theorem ext {V Ω : Type} {κ κ' : Partitions V Ω}
    (h : ∀ v s t, (κ v).r s t ↔ (κ' v).r s t) : κ = κ' :=
  funext (fun v => setoid_ext (h v))

theorem push_id {V Ω : Type} (κ : Partitions V Ω) : κ.push id = κ := by
  apply ext
  intro v s t
  constructor
  · intro h; exact h v rfl
  · intro h u hu; subst hu; exact h

theorem push_push {V W W' Ω : Type} (κ : Partitions V Ω) (f : V → W) (g : W → W') :
    (κ.push f).push g = κ.push (g ∘ f) := by
  apply ext
  intro w' s t
  constructor
  · intro h v hv; exact h (f v) hv v rfl
  · intro h w hw v hv; exact h v (by simp [Function.comp, hv, hw])

theorem isBox_preimage {V W Ω Θ : Type} {κ : Partitions V Ω} {E : Ω → Prop}
    (hE : κ.IsBox E) {κ' : Partitions W Θ} (g : V → W) (e : Θ → Ω)
    (known : ∀ v s t, (κ' (g v)).r s t → (κ v).r (e s) (e t)) :
    κ'.IsBox (fun t => E (e t)) := by
  intro s near
  apply hE (e s)
  intro v
  rcases near (g v) with ⟨t, ht, hrel⟩
  exact ⟨e t, ht, known v s t hrel⟩

theorem isBox_hull {V Ω : Type} (κ : Partitions V Ω) (D : Ω → Prop) :
    κ.IsBox (fun s => ∀ v, ∃ t, D t ∧ (κ v).r s t) := by
  intro s near v
  rcases near v with ⟨t, ht, hrel⟩
  rcases ht v with ⟨u, hu, hrel'⟩
  exact ⟨u, hu, (κ v).iseqv.trans hrel hrel'⟩

end Partitions

open Partitions

/-- Kronecker weight product `μ ⊠ ν` (`gln` `Tensor.kron`). -/
def kron {Ω Θ : Type} (μ : Ω → Int) (ν : Θ → Int) (z : Ω × Θ) : Int :=
  μ z.1 * ν z.2

scoped infixl:70 " ⊠ " => kron

/-- Fibre sum of `μ` over a box/predicate `E ⊆ A × Ω` (`gln` `Tensor.fibreSum`). -/
noncomputable def fibreSum {A Ω : Type} [FinType Ω] (E : A × Ω → Prop) (μ : Ω → Int) (a : A) : Int :=
  letI := Classical.propDecidable
  sumInt (fun s => if E (a, s) then μ s else 0)

/-- Image set `images κ μ g τ` of all box-masked fibre sums (`gln` `Tensor.images`). -/
def images {V W A Ω : Type} [FinType Ω]
    (κ : Partitions V Ω) (μ : Ω → Int) (g : V → W) (τ : Partitions W A) (R : A → Int) : Prop :=
  ∃ E : A × Ω → Prop, (τ.prod (κ.push g)).IsBox E ∧ R = fibreSum E μ

theorem images_push {V W W' A Ω : Type} [FinType Ω]
    (κ : Partitions V Ω) (μ : Ω → Int) (g : V → W) (h : W → W') (τ : Partitions W' A)
    (R : A → Int) :
    images (κ.push g) μ h τ R ↔ images κ μ (h ∘ g) τ R := by
  unfold images
  rw [Partitions.push_push]

theorem images_prod {V W A Ω Θ : Type} [FinType Ω] [FinType Θ]
    (κ : Partitions V Ω) (κ' : Partitions V Θ) (μ : Ω → Int) (ν : Θ → Int)
    (g : V → W) (τ : Partitions W A) (R : A → Int) :
    images (κ'.prod κ) (ν ⊠ μ) g τ R ↔
      ∃ R₀ : A × Θ → Int, images κ μ g (τ.prod (κ'.push g)) R₀ ∧
        R = fun a => sumInt (fun u => ν u * R₀ (a, u)) := by
  let e : (A × Θ) × Ω → A × (Θ × Ω) := fun ⟨⟨a, u⟩, s⟩ => (a, (u, s))
  let eInv : A × (Θ × Ω) → (A × Θ) × Ω := fun ⟨a, ⟨u, s⟩⟩ => ((a, u), s)
  have hBoxFwd : ∀ E : A × (Θ × Ω) → Prop,
      (τ.prod ((κ'.prod κ).push g)).IsBox E →
      ((τ.prod (κ'.push g)).prod (κ.push g)).IsBox (fun z => E (e z)) := by
    intro E hE
    exact Partitions.isBox_preimage hE id e (fun w z₁ z₂ h => by
      rcases h with ⟨⟨hτ, hκ'⟩, hκ⟩
      exact ⟨hτ, fun v hv => ⟨hκ' v hv, hκ v hv⟩⟩)
  have hBoxBwd : ∀ E' : (A × Θ) × Ω → Prop,
      ((τ.prod (κ'.push g)).prod (κ.push g)).IsBox E' →
      (τ.prod ((κ'.prod κ).push g)).IsBox (fun z => E' (eInv z)) := by
    intro E' hE'
    exact Partitions.isBox_preimage hE' id eInv (fun w z₁ z₂ h => by
      rcases h with ⟨hτ, hprod⟩
      exact ⟨⟨hτ, fun v hv => (hprod v hv).1⟩, fun v hv => (hprod v hv).2⟩)
  have hSumEq : ∀ (E : A × (Θ × Ω) → Prop) (a : A),
      fibreSum E (ν ⊠ μ) a = sumInt (fun u => ν u * fibreSum (fun z => E (e z)) μ (a, u)) := by
    intro E a
    classical
    unfold fibreSum kron
    rw [sumInt_prod]
    apply sumInt_congr
    intro u
    rw [← sumInt_mul_left]
    apply sumInt_congr
    intro s
    by_cases hE : E (a, (u, s))
    · simp [e, hE]
    · simp [e, hE]
  constructor
  · rintro ⟨E, hbox, rfl⟩
    refine ⟨fibreSum (fun z => E (e z)) μ, ⟨fun z => E (e z), hBoxFwd E hbox, rfl⟩, ?_⟩
    funext a
    exact hSumEq E a
  · rintro ⟨R₀, ⟨E', hbox', rfl⟩, rfl⟩
    refine ⟨fun z => E' (eInv z), hBoxBwd E' hbox', ?_⟩
    funext a
    exact (hSumEq (fun z => E' (eInv z)) a).symm

/-- Strassen-style combinatorial tensor simulation preorder (`gln` `Tensor.IsSimulatedBy`). -/
def IsSimulatedBy {V Ω Θ : Type} [FinType Ω] [FinType Θ]
    (κ : Partitions V Ω) (μ : Ω → Int) (κ' : Partitions V Θ) (ν : Θ → Int) : Prop :=
  ∀ ⦃W A : Type⦄ (g : V → W) (τ : Partitions W A) (R : A → Int),
    images κ μ g τ R → images κ' ν g τ R

theorem isSimulatedBy_refl {V Ω : Type} [FinType Ω] (κ : Partitions V Ω) (μ : Ω → Int) :
    IsSimulatedBy κ μ κ μ :=
  fun _ _ _ _ _ h => h

theorem isSimulatedBy_trans {V Ω Θ Ξ : Type} [FinType Ω] [FinType Θ] [FinType Ξ]
    {κ : Partitions V Ω} {μ : Ω → Int} {κ' : Partitions V Θ} {ν : Θ → Int}
    {κ'' : Partitions V Ξ} {ξ : Ξ → Int}
    (h₁ : IsSimulatedBy κ μ κ' ν) (h₂ : IsSimulatedBy κ' ν κ'' ξ) :
    IsSimulatedBy κ μ κ'' ξ :=
  fun _ _ g τ R hR => h₂ g τ R (h₁ g τ R hR)

/-- Master fibre-sum simulation criterion (`gln` `IsSimulatedBy.of_sum_fiber`). -/
theorem isSimulatedBy_of_sum_fiber {V Ω Θ Ξ : Type} [FinType Ω] [FinType Θ] [FinType Ξ]
    {κ : Partitions V Ω} {μ : Ω → Int} {κ' : Partitions V Θ} {ν : Θ → Int}
    (ξ : Ξ → Int) (f : Ξ → Ω) (h : Ξ → Θ)
    (hμ : ∀ s, μ s = letI := Classical.propDecidable; sumInt (fun x => if f x = s then ξ x else 0))
    (hν : ∀ t, (∀ v, ∃ x, ξ x ≠ 0 ∧ (κ' v).r t (h x)) →
      ν t = letI := Classical.propDecidable; sumInt (fun x => if h x = t then ξ x else 0))
    (known : ∀ v x x', ξ x ≠ 0 → ξ x' ≠ 0 → (κ' v).r (h x) (h x') → (κ v).r (f x) (f x')) :
    IsSimulatedBy κ μ κ' ν := by
  classical
  rintro W A g τ R ⟨E, hbox, rfl⟩
  let D : A × Θ → Prop := fun z => ∃ x : Ξ, ξ x ≠ 0 ∧ E (z.1, f x) ∧ h x = z.2
  let E' : A × Θ → Prop := fun z => ∀ w, ∃ z', D z' ∧ ((τ.prod (κ'.push g)) w).r z z'
  have hwitness : ∀ {a t}, E' (a, t) → ∀ w, ∃ a' x, ξ x ≠ 0 ∧ E (a', f x) ∧
      (τ w).r a a' ∧ ∀ v, g v = w → (κ' v).r t (h x) := by
    intro a t hmem w
    rcases hmem w with ⟨⟨a', t'⟩, ⟨x, hx, hEx, htx⟩, hrow, hpart⟩
    subst htx
    exact ⟨a', x, hx, hEx, hrow, hpart⟩
  have hnear : ∀ {a t}, E' (a, t) → ∀ v, ∃ x, ξ x ≠ 0 ∧ (κ' v).r t (h x) := by
    intro a t hmem v
    rcases hwitness hmem (g v) with ⟨_, x, hx, _, _, hpart⟩
    exact ⟨x, hx, hpart v rfl⟩
  have hmem_iff : ∀ a x, ξ x ≠ 0 → (E' (a, h x) ↔ E (a, f x)) := by
    intro a x hx
    constructor
    · intro hmem
      apply hbox (a, f x)
      intro w
      rcases hwitness hmem w with ⟨a', x', hx', hEx', hrow, hpart⟩
      refine ⟨(a', f x'), hEx', hrow, fun v hv => known v x x' hx hx' (hpart v hv)⟩
    · intro hEx w
      exact ⟨(a, h x), ⟨x, hx, hEx, rfl⟩, (τ w).iseqv.refl a, fun v _ => (κ' v).iseqv.refl (h x)⟩
  refine ⟨E', Partitions.isBox_hull (τ.prod (κ'.push g)) D, ?_⟩
  funext a
  unfold fibreSum
  have step1 :
      sumInt (fun t => if E' (a, t) then ν t else 0) =
      sumInt (fun t => if E' (a, t) then sumInt (fun x => if h x = t then ξ x else 0) else 0) := by
    apply sumInt_congr
    intro t
    by_cases ht : E' (a, t)
    · simp only [ht, ↓reduceIte]; exact hν t (hnear ht)
    · simp [ht]
  have step2 :
      sumInt (fun t => if E' (a, t) then sumInt (fun x => if h x = t then ξ x else 0) else 0) =
      sumInt (fun x => if E' (a, h x) then ξ x else 0) :=
    sumInt_fiberwise h (fun t => E' (a, t)) ξ
  have step3 :
      sumInt (fun x => if E' (a, h x) then ξ x else 0) =
      sumInt (fun x => if E (a, f x) then ξ x else 0) := by
    apply sumInt_congr
    intro x
    by_cases hx : ξ x = 0
    · simp [hx]
    · by_cases hE : E (a, f x)
      · have hE' : E' (a, h x) := (hmem_iff a x hx).mpr hE
        simp [hE, hE']
      · have hE' : ¬ E' (a, h x) := fun h' => hE ((hmem_iff a x hx).mp h')
        simp [hE, hE']
  have step4 :
      sumInt (fun s => if E (a, s) then μ s else 0) =
      sumInt (fun x => if E (a, f x) then ξ x else 0) := by
    have h4a : sumInt (fun s => if E (a, s) then μ s else 0) =
        sumInt (fun s => if E (a, s) then sumInt (fun x => if f x = s then ξ x else 0) else 0) := by
      apply sumInt_congr
      intro s
      by_cases hs : E (a, s)
      · simp only [hs, ↓reduceIte]; exact hμ s
      · simp [hs]
    rw [h4a]
    exact sumInt_fiberwise f (fun s => E (a, s)) ξ
  rw [step4, ← step3, ← step2, ← step1]

/-- Injective sample simulation criterion (`gln` `IsSimulatedBy.of_injective`). -/
theorem isSimulatedBy_of_injective {V Ω Θ : Type} [FinType Ω] [FinType Θ]
    {κ : Partitions V Ω} {μ : Ω → Int} {κ' : Partitions V Θ} {ν : Θ → Int}
    {h : Ω → Θ} (hinj : ∀ s s', h s = h s' → s = s')
    (heq : ∀ s, μ s = ν (h s))
    (honto : ∀ t, ν t ≠ 0 → (∀ v, ∃ s, μ s ≠ 0 ∧ (κ' v).r t (h s)) → ∃ s, h s = t)
    (known : ∀ v s s', μ s ≠ 0 → μ s' ≠ 0 → (κ' v).r (h s) (h s') → (κ v).r s s') :
    IsSimulatedBy κ μ κ' ν := by
  classical
  refine isSimulatedBy_of_sum_fiber μ id h ?_ ?_ known
  · intro s
    dsimp only [id]
    exact (sumInt_single_fn s μ).symm
  · intro t near
    by_cases hrange : ∃ s, h s = t
    · rcases hrange with ⟨s, rfl⟩
      rw [← heq s]
      have hcongr : sumInt (fun x => if h x = h s then μ x else 0) =
          sumInt (fun x => if x = s then μ x else 0) := by
        apply sumInt_congr
        intro x
        by_cases hxs : x = s
        · subst hxs; simp
        · have hne : h x ≠ h s := fun he => hxs (hinj x s he)
          simp [hxs, hne]
      rw [hcongr, sumInt_single_fn]
    · have hν0 : ν t = 0 := Classical.byContradiction (fun hne => hrange (honto t hne near))
      rw [hν0]
      symm
      apply listSumInt_eq_zero_of_all
      intro x _
      have hne : h x ≠ t := fun hx => hrange ⟨x, hx⟩
      simp [hne]

theorem isSimulatedBy_of_eq {V Ω : Type} [FinType Ω]
    {κ κ' : Partitions V Ω} {μ ν : Ω → Int}
    (heq : ∀ t, (∀ v, ∃ s, μ s ≠ 0 ∧ (κ' v).r t s) → ν t = μ t)
    (known : ∀ v s s', μ s ≠ 0 → μ s' ≠ 0 → (κ' v).r s s' → (κ v).r s s') :
    IsSimulatedBy κ μ κ' ν := by
  classical
  refine isSimulatedBy_of_sum_fiber μ id id ?_ ?_ known
  · intro s
    dsimp only [id]
    exact (sumInt_single_fn s μ).symm
  · intro t near
    dsimp only [id] at near ⊢
    rw [heq t near, sumInt_single_fn]

theorem isSimulatedBy_of_equiv {V Ω Θ : Type} [FinType Ω] [FinType Θ]
    {κ : Partitions V Ω} {μ : Ω → Int} {κ' : Partitions V Θ} {ν : Θ → Int}
    (e : Ω → Θ) (eInv : Θ → Ω)
    (hleft : ∀ s, eInv (e s) = s) (hright : ∀ t, e (eInv t) = t)
    (heq : ∀ s, μ s = ν (e s))
    (known : ∀ v s s', (κ' v).r (e s) (e s') → (κ v).r s s') :
    IsSimulatedBy κ μ κ' ν := by
  refine isSimulatedBy_of_injective (h := e)
    (fun s s' h => by have := congrArg eInv h; rw [hleft, hleft] at this; exact this)
    heq
    (fun t _ _ => ⟨eInv t, hright t⟩)
    (fun v s s' _ _ hrel => known v s s' hrel)

/-- Graph simulation criterion (`gln` `IsSimulatedBy.graph`) — key engine for
    Bell-wire entanglement swapping `wire_le_wire_add_wire`. -/
theorem isSimulatedBy_graph {V Ω Θ : Type} [FinType Ω] [FinType Θ]
    {κ κ₀ : Partitions V Ω} {κ' : Partitions V Θ} {μ : Ω → Int} {ξ : Ω × Θ → Int}
    (c : Ω → Θ) (v : V)
    (knows : ∀ s t, (κ₀ v).r s t → c s = c t)
    (knows' : ∀ a b, (κ' v).r a b → a = b)
    (heq : ∀ s, μ s = ξ (s, c s))
    (known : ∀ w s t, (κ₀ w).r s t → (κ' w).r (c s) (c t) → (κ w).r s t) :
    IsSimulatedBy κ μ (κ₀.prod κ') ξ := by
  refine isSimulatedBy_of_injective (h := fun s => (s, c s))
    (fun _ _ h => (Prod.mk.inj h).1) heq ?_
    (fun w s t _ _ hrel => known w s t hrel.1 hrel.2)
  rintro ⟨t, a⟩ _ near
  rcases near v with ⟨s, _, hsame, hsame'⟩
  have hcheck : c t = a := (knows t s hsame).trans (knows' a (c s) hsame').symm
  exact ⟨t, Prod.ext rfl hcheck⟩

theorem isSimulatedBy_push {V W Ω Θ : Type} [FinType Ω] [FinType Θ]
    {κ : Partitions V Ω} {μ : Ω → Int} {κ' : Partitions V Θ} {ν : Θ → Int}
    (h : IsSimulatedBy κ μ κ' ν) (f : V → W) :
    IsSimulatedBy (κ.push f) μ (κ'.push f) ν := by
  intro W' A g τ R hR
  rw [images_push] at hR ⊢
  exact h (g ∘ f) τ R hR

theorem isSimulatedBy_prod_left {V Ω Θ Ξ : Type} [FinType Ω] [FinType Θ] [FinType Ξ]
    {κ : Partitions V Ω} {μ : Ω → Int} {κ' : Partitions V Θ} {ν : Θ → Int}
    (h : IsSimulatedBy κ μ κ' ν) (κ'' : Partitions V Ξ) (ξ : Ξ → Int) :
    IsSimulatedBy (κ''.prod κ) (ξ ⊠ μ) (κ''.prod κ') (ξ ⊠ ν) := by
  intro W A g τ R hR
  rw [images_prod] at hR ⊢
  rcases hR with ⟨R₀, hR₀, rfl⟩
  exact ⟨R₀, h g (τ.prod (κ''.push g)) R₀ hR₀, rfl⟩

theorem isSimulatedBy_kron_comm {V Ω Θ : Type} [FinType Ω] [FinType Θ]
    (κ : Partitions V Ω) (μ : Ω → Int) (κ' : Partitions V Θ) (ν : Θ → Int) :
    IsSimulatedBy (κ.prod κ') (μ ⊠ ν) (κ'.prod κ) (ν ⊠ μ) := by
  refine isSimulatedBy_of_equiv Prod.swap Prod.swap
    (fun ⟨_, _⟩ => rfl) (fun ⟨_, _⟩ => rfl)
    (fun ⟨s, t⟩ => Int.mul_comm (μ s) (ν t))
    (fun _ _ _ h => ⟨h.2, h.1⟩)

theorem isSimulatedBy_kron_mono {V Ω Ω' Θ Θ' : Type}
    [FinType Ω] [FinType Ω'] [FinType Θ] [FinType Θ']
    {κ₁ : Partitions V Ω} {μ₁ : Ω → Int} {κ₁' : Partitions V Ω'} {μ₁' : Ω' → Int}
    {κ₂ : Partitions V Θ} {μ₂ : Θ → Int} {κ₂' : Partitions V Θ'} {μ₂' : Θ' → Int}
    (h₁ : IsSimulatedBy κ₁ μ₁ κ₁' μ₁') (h₂ : IsSimulatedBy κ₂ μ₂ κ₂' μ₂') :
    IsSimulatedBy (κ₁.prod κ₂) (μ₁ ⊠ μ₂) (κ₁'.prod κ₂') (μ₁' ⊠ μ₂') := by
  have step1 := isSimulatedBy_prod_left h₂ κ₁ μ₁
  have step2 := isSimulatedBy_kron_comm κ₁ μ₁ κ₂' μ₂'
  have step3 := isSimulatedBy_prod_left h₁ κ₂' μ₂'
  have step4 := isSimulatedBy_kron_comm κ₂' μ₂' κ₁' μ₁'
  exact isSimulatedBy_trans step1 (isSimulatedBy_trans step2 (isSimulatedBy_trans step3 step4))

/-! ## 3. `WeightedSamples`, GHZ, Bell-Wire Routing, & `wire_le_wire_add_wire`
       (Exact counterpart of `gln` `ForMathlib.AsymptoticSpectrum.Tensor.Classes`) -/

/-- Weighted finite sample tensor over `Int` (`gln` `Tensor.WeightedSamples`). -/
structure WeightedSamples (V : Type) : Type 1 where
  {Ω : Type}
  [fin : FinType Ω]
  partitions : Partitions V Ω
  weight : Ω → Int

attribute [instance] WeightedSamples.fin

namespace WeightedSamples

/-- Simulation preorder `S ≲ T` on `WeightedSamples V`. -/
def sim {V : Type} (S T : WeightedSamples V) : Prop :=
  IsSimulatedBy S.partitions S.weight T.partitions T.weight

/-- Mutual simulation equivalence `S ≈ₛ T`. -/
def simEquiv {V : Type} (S T : WeightedSamples V) : Prop :=
  sim S T ∧ sim T S

/-- Kronecker product `S ⊗ T` of weighted sample tensors. -/
def kron {V : Type} (S T : WeightedSamples V) : WeightedSamples V :=
  ⟨S.partitions.prod T.partitions, S.weight ⊠ T.weight⟩

/-- Pushforward of parties along `f : V → W`. -/
def push {V W : Type} (f : V → W) (S : WeightedSamples V) : WeightedSamples W :=
  ⟨S.partitions.push f, S.weight⟩

/-- Scalar sample tensor `γ` (`gln` `Classes.scalar`). -/
def scalar (V : Type) (γ : Int) : WeightedSamples V :=
  ⟨Partitions.top V Unit, fun _ => γ⟩

/-- Iterated `n`-fold Kronecker power `S^{⊗ n}` with `S^{⊗ 0} = scalar 1`. -/
def kronPow {V : Type} : Nat → WeightedSamples V → WeightedSamples V
  | 0, _ => scalar V 1
  | n + 1, S => (kronPow n S).kron S

/-- `|A|`-level GHZ sample on party set `V` (`gln` `Classes.greenbergerHorneZeilinger`). -/
def ghz (V A : Type) [FinType A] : WeightedSamples V :=
  ⟨Partitions.bot V A, fun _ => 1⟩

/-- `|A|`-level maximally entangled edge between parties `p` and `q` (`gln` `Classes.edge`). -/
def edge (A : Type) [FinType A] {W : Type} (p q : W) : WeightedSamples W :=
  (ghz Bool A).push (fun b => if b then q else p)

/-- Single ebit / Bell-pair wire between parties `p` and `q` (`gln` `Classes.boolEdgeWire`). -/
abbrev edgeWire {W : Type} (p q : W) : WeightedSamples W :=
  edge Bool p q

end WeightedSamples

scoped infix:50 " ≲ " => WeightedSamples.sim
scoped infix:50 " ≈ₛ " => WeightedSamples.simEquiv

theorem sim_refl {V : Type} (S : WeightedSamples V) : S ≲ S :=
  isSimulatedBy_refl S.partitions S.weight

theorem sim_trans {V : Type} {S T U : WeightedSamples V} (h₁ : S ≲ T) (h₂ : T ≲ U) : S ≲ U :=
  isSimulatedBy_trans h₁ h₂

theorem sim_kron_mono {V : Type} {S S' T T' : WeightedSamples V}
    (h₁ : S ≲ S') (h₂ : T ≲ T') : S.kron T ≲ S'.kron T' :=
  isSimulatedBy_kron_mono h₁ h₂

theorem sim_push_mono {V W : Type} (f : V → W) {S T : WeightedSamples V} (h : S ≲ T) :
    S.push f ≲ T.push f :=
  isSimulatedBy_push h f

theorem push_edgeWire_eq {W V' : Type} (y : W → V') (p q : W) :
    (WeightedSamples.edgeWire p q).push y = WeightedSamples.edgeWire (y p) (y q) := by
  unfold WeightedSamples.edgeWire WeightedSamples.edge WeightedSamples.push
  congr 1
  rw [Partitions.push_push]
  congr 1
  funext b
  cases b <;> rfl

theorem ghz_kron_sim {V A B : Type} [FinType A] [FinType B] :
    (WeightedSamples.ghz V A).kron (WeightedSamples.ghz V B) ≲ WeightedSamples.ghz V (A × B) := by
  refine isSimulatedBy_of_equiv id id (fun _ => rfl) (fun _ => rfl) (fun _ => rfl) ?_
  intro v ⟨a₁, b₁⟩ ⟨a₂, b₂⟩ heq
  rcases Prod.mk.inj heq with ⟨ha, hb⟩
  exact ⟨ha, hb⟩

theorem ghz_sim_kron {V A B : Type} [FinType A] [FinType B] :
    WeightedSamples.ghz V (A × B) ≲ (WeightedSamples.ghz V A).kron (WeightedSamples.ghz V B) := by
  refine isSimulatedBy_of_equiv id id (fun _ => rfl) (fun _ => rfl) (fun _ => rfl) ?_
  intro v ⟨a₁, b₁⟩ ⟨a₂, b₂⟩ ⟨ha, hb⟩
  exact Prod.ext ha hb

theorem push_ghz_le_of_inj {V V' A B : Type} [FinType A] [FinType B]
    (v₀ : V') (f : V' → V) (e : A → B) (hinj : ∀ a a', e a = e a' → a = a') :
    (WeightedSamples.ghz V' A).push f ≲ WeightedSamples.ghz V B := by
  refine isSimulatedBy_of_injective (h := e) hinj (fun _ => rfl) ?_ ?_
  · intro t _ near
    rcases near (f v₀) with ⟨s, _, heq⟩
    exact ⟨s, heq.symm⟩
  · intro v s s' _ _ heq
    have hs : s = s' := hinj s s' heq
    intro _ _
    exact hs

/-- **EPR / Bell-Wire Routing Triangle Inequality** (`gln` `Classes.wire_le_wire_add_wire`):
    a direct Bell wire `p — r` is simulated by the Kronecker product of Bell wires
    `p — q` and `q — r` via coherent projection at the intermediate relay party `q`. -/
theorem wire_le_wire_add_wire {W : Type} (p q r : W) :
    WeightedSamples.edgeWire p r ≲
      (WeightedSamples.edgeWire p q).kron (WeightedSamples.edgeWire q r) := by
  unfold WeightedSamples.sim WeightedSamples.kron WeightedSamples.edgeWire
    WeightedSamples.edge WeightedSamples.push WeightedSamples.ghz
  refine isSimulatedBy_graph id q ?_ ?_ (fun _ => rfl) ?_
  · intro s t hsame
    exact hsame true rfl
  · intro a b hsame
    exact hsame false rfl
  · intro w s t h1 h2 b hb
    cases b with
    | false => exact h1 false hb
    | true => exact h2 true hb

/-- Bell-wire symmetry `wire(p, q) ≲ wire(q, p)`. -/
theorem wire_symm {W : Type} (p q : W) :
    WeightedSamples.edgeWire p q ≲ WeightedSamples.edgeWire q p := by
  refine isSimulatedBy_of_equiv id id (fun _ => rfl) (fun _ => rfl) (fun _ => rfl) ?_
  intro w s t h b hb
  cases b with
  | false => exact h true hb
  | true => exact h false hb

/-- Two-hop Bell-wire routing chain:
    `wire(p, s) ≲ (wire(p, q) ⊗ wire(q, r)) ⊗ wire(r, s)`. -/
theorem wire_chain_3 {W : Type} (p q r s : W) :
    WeightedSamples.edgeWire p s ≲
      ((WeightedSamples.edgeWire p q).kron (WeightedSamples.edgeWire q r)).kron
        (WeightedSamples.edgeWire r s) := by
  exact sim_trans (wire_le_wire_add_wire p r s)
    (sim_kron_mono (wire_le_wire_add_wire p q r) (sim_refl _))

/-- Concrete 4-party vertex set `{p1, p2, p3, p4}` matching the 4 qubits of CHS-03. -/
inductive Party4 : Type where
  | p1 | p2 | p3 | p4
deriving DecidableEq

instance : FinType Party4 where
  elems := [Party4.p1, Party4.p2, Party4.p3, Party4.p4]
  complete := fun p => by cases p <;> simp
  nodup :=
    NoDup.cons (by simp)
      (NoDup.cons (by simp)
        (NoDup.cons (by simp)
          (NoDup.cons (by simp) NoDup.nil)))

/-- Any single Bell wire `p — q` on 4 parties is simulated by `GHZ_4`
    (measuring out the remaining two qubits collapses `GHZ_4` to a Bell pair). -/
theorem edgeWire_le_ghz4 (p q : Party4) :
    WeightedSamples.edgeWire p q ≲ WeightedSamples.ghz Party4 Bool := by
  refine isSimulatedBy_of_eq (fun _ _ => rfl) ?_
  intro v s s' _ _ heq b _
  exact heq

/-- Spanning-tree Bell-wire synthesis of `GHZ_4`:
    `GHZ_4 ≲ (wire(p1,p2) ⊗ wire(p2,p3)) ⊗ wire(p3,p4)`. -/
theorem ghz4_le_bell_tree :
    WeightedSamples.ghz Party4 Bool ≲
      ((WeightedSamples.edgeWire Party4.p1 Party4.p2).kron
        (WeightedSamples.edgeWire Party4.p2 Party4.p3)).kron
        (WeightedSamples.edgeWire Party4.p3 Party4.p4) := by
  refine isSimulatedBy_of_injective (h := fun b => ((b, b), b))
    (fun _ _ h => (Prod.mk.inj h).2) (fun _ => rfl) ?_ ?_
  · rintro ⟨⟨a, b⟩, c⟩ _ near
    rcases near Party4.p2 with ⟨s₂, _, ⟨hab1, hab2⟩, _⟩
    have ha : a = s₂ := hab1 true rfl
    have hb : b = s₂ := hab2 false rfl
    rcases near Party4.p3 with ⟨s₃, _, ⟨_, hbc1⟩, hbc2⟩
    have hb' : b = s₃ := hbc1 true rfl
    have hc : c = s₃ := hbc2 false rfl
    refine ⟨a, ?_⟩
    subst ha; subst hb; subst hb'; subst hc; rfl
  · intro v s s' _ _ hrel
    cases v with
    | p1 => exact hrel.1.1 false rfl
    | p2 => exact hrel.1.1 true rfl
    | p3 => exact hrel.1.2 true rfl
    | p4 => exact hrel.2 true rfl

/-- Star-topology Bell-wire synthesis of `GHZ_4`:
    `GHZ_4 ≲ (wire(p1,p2) ⊗ wire(p1,p3)) ⊗ wire(p1,p4)`. -/
theorem ghz4_le_bell_star :
    WeightedSamples.ghz Party4 Bool ≲
      ((WeightedSamples.edgeWire Party4.p1 Party4.p2).kron
        (WeightedSamples.edgeWire Party4.p1 Party4.p3)).kron
        (WeightedSamples.edgeWire Party4.p1 Party4.p4) := by
  refine isSimulatedBy_of_injective (h := fun b => ((b, b), b))
    (fun _ _ h => (Prod.mk.inj h).2) (fun _ => rfl) ?_ ?_
  · rintro ⟨⟨a, b⟩, c⟩ _ near
    rcases near Party4.p1 with ⟨s₁, _, ⟨h1, h2⟩, h3⟩
    have ha : a = s₁ := h1 false rfl
    have hb : b = s₁ := h2 false rfl
    have hc : c = s₁ := h3 false rfl
    refine ⟨a, ?_⟩
    subst ha; subst hb; subst hc; rfl
  · intro v s s' _ _ hrel
    cases v with
    | p1 => exact hrel.1.1 false rfl
    | p2 => exact hrel.1.1 true rfl
    | p3 => exact hrel.1.2 true rfl
    | p4 => exact hrel.2 true rfl

/-- Concrete single-qubit teleportation / party relocation instance of `gln`'s
    `Classes.exists_push_le_push_add_sum_boolEdgeWire`: if party `v₀` of `S` has a
    Boolean-valued partition invariant `word : S.Ω → Bool` characterizing `(S.partitions v₀).r`,
    then relocating `y v₀ ↦ y' v₀` (with `y v = y' v` for `v ≠ v₀`) is simulated by
    `(S.push y).kron (edgeWire (y v₀) (y' v₀))`. -/
theorem push_relocate_one_bit {V W : Type} [DecidableEq V]
    (S : WeightedSamples V) (v₀ : V) (y y' : V → W)
    (hsame : ∀ v, v ≠ v₀ → y' v = y v)
    (word : S.Ω → Bool)
    (hword : ∀ s t, (S.partitions v₀).r s t ↔ word s = word t) :
    S.push y' ≲ (S.push y).kron (WeightedSamples.edgeWire (y v₀) (y' v₀)) := by
  refine isSimulatedBy_of_injective (h := fun s => (s, word s))
    (fun _ _ h => (Prod.mk.inj h).1) (fun s => (Int.mul_one (S.weight s)).symm) ?_ ?_
  · rintro ⟨t, b⟩ _ near
    rcases near (y v₀) with ⟨s, _, hS, hW⟩
    have hts : word t = word s := (hword t s).mp (hS v₀ rfl)
    have hsb : b = word s := hW false rfl
    exact ⟨t, Prod.ext rfl (hts.trans hsb.symm)⟩
  · intro w s t _ _ ⟨hS, hW⟩ v hv
    by_cases hv0 : v = v₀
    · subst hv0
      exact (hword s t).mpr (hW true hv)
    · exact hS v ((hsame v hv0).symm.trans hv)

/-! ## 4. Exact-Integer Multiplicative Height / `LogMassLE` (`MassBound`)
       (Exact counterpart of `gln` `ForMathlib.AsymptoticSpectrum.Tensor.Mass`) -/

/-- Total exact-integer `ℓ¹` mass `∑ |μ s|` (the exact-integer exponential form of
    `gln`'s `LogMassLE μ h : ∑ height (μ s) ≤ exp h`). -/
def totalMass {Ω : Type} [FinType Ω] (μ : Ω → Int) : Nat :=
  sumNat (fun s => (μ s).natAbs)

/-- Exact-integer mass bound `∑ |μ s| ≤ B` (`gln` `LogMassLE`). -/
def MassBound {Ω : Type} [FinType Ω] (μ : Ω → Int) (B : Nat) : Prop :=
  totalMass μ ≤ B

/-- Exact integer inner product `φ ⬝ᵥ R`. -/
def dotProd {A : Type} [FinType A] (φ R : A → Int) : Int :=
  sumInt (fun a => φ a * R a)

theorem totalMass_kron {Ω Θ : Type} [FinType Ω] [FinType Θ] (μ : Ω → Int) (ν : Θ → Int) :
    totalMass (μ ⊠ ν) = totalMass μ * totalMass ν := by
  unfold totalMass kron
  rw [sumNat_prod]
  have h1 : sumNat (fun a : Ω => sumNat (fun b : Θ => (μ a * ν b).natAbs)) =
      sumNat (fun a : Ω => (μ a).natAbs * sumNat (fun b : Θ => (ν b).natAbs)) := by
    unfold sumNat
    apply listSumNat_congr
    intro a _
    rw [← listSumNat_mul_left]
    apply listSumNat_congr
    intro b _
    exact Int.natAbs_mul (μ a) (ν b)
  rw [h1]
  unfold sumNat
  exact listSumNat_mul_right _ _ _

theorem massBound_one : MassBound (fun _ : Unit => (1 : Int)) 1 := by
  dsimp [MassBound, totalMass, sumNat, FinType.elems, listSumNat]
  exact Nat.le_refl 1

theorem massBound_scale {Ω : Type} [FinType Ω] {μ : Ω → Int} {B : Nat}
    (c : Int) (hμ : MassBound μ B) :
    MassBound (fun s => c * μ s) (c.natAbs * B) := by
  unfold MassBound totalMass at *
  have h1 : sumNat (fun s => (c * μ s).natAbs) = c.natAbs * sumNat (fun s => (μ s).natAbs) := by
    unfold sumNat
    rw [← listSumNat_mul_left]
    apply listSumNat_congr
    intro s _
    exact Int.natAbs_mul c (μ s)
  rw [h1]
  exact Nat.mul_le_mul_left c.natAbs hμ

/-- Kronecker submultiplicativity of `MassBound` (`gln` `LogMassLE.kron`). -/
theorem massBound_kron {Ω Θ : Type} [FinType Ω] [FinType Θ]
    {μ : Ω → Int} {ν : Θ → Int} {B₁ B₂ : Nat}
    (hμ : MassBound μ B₁) (hν : MassBound ν B₂) :
    MassBound (μ ⊠ ν) (B₁ * B₂) := by
  unfold MassBound
  rw [totalMass_kron]
  exact Nat.mul_le_mul hμ hν

/-- Pushforward invariance of `MassBound` (`gln` `push_mem_logMassBounds`). -/
theorem massBound_push {V W : Type} (f : V → W) {S : WeightedSamples V} {B : Nat}
    (hS : MassBound S.weight B) :
    MassBound (S.push f).weight B :=
  hS

theorem massBound_kron_sample {V : Type} {S T : WeightedSamples V} {B₁ B₂ : Nat}
    (hS : MassBound S.weight B₁) (hT : MassBound T.weight B₂) :
    MassBound (S.kron T).weight (B₁ * B₂) :=
  massBound_kron hS hT

/-- Exact exponential mass bound on `n`-fold Kronecker powers:
    `MassBound S.weight B → MassBound (S.kronPow n).weight (B ^ n)`. -/
theorem massBound_kronPow {V : Type} (S : WeightedSamples V) {B : Nat}
    (hS : MassBound S.weight B) (n : Nat) :
    MassBound (S.kronPow n).weight (B ^ n) := by
  induction n with
  | zero => exact massBound_one
  | succ n ih => exact massBound_kron_sample ih hS

/-- Exact-integer counterpart of `gln`'s `LogMassLE.height_dotProduct_le`:
    any inner product `φ ⬝ᵥ R` against a box-masked fibre-sum image `R ∈ images κ μ g τ`
    satisfies `|φ ⬝ᵥ R| ≤ Bφ * Bμ`. -/
theorem massBound_height_dotProduct_le {V W A Ω : Type} [FinType A] [FinType Ω]
    {κ : Partitions V Ω} {μ : Ω → Int} {φ : A → Int}
    {Bφ Bμ : Nat} (hφ : MassBound φ Bφ) (hμ : MassBound μ Bμ)
    {g : V → W} {τ : Partitions W A} {R : A → Int}
    (hR : images κ μ g τ R) :
    (dotProd φ R).natAbs ≤ Bφ * Bμ := by
  classical
  rcases hR with ⟨E, _, rfl⟩
  have hDotEq : dotProd φ (fibreSum E μ) =
      sumInt (fun z : A × Ω => if E z then (φ ⊠ μ) z else 0) := by
    unfold dotProd fibreSum kron
    rw [sumInt_prod]
    apply sumInt_congr
    intro a
    rw [← sumInt_mul_left]
    apply sumInt_congr
    intro s
    by_cases hE : E (a, s) <;> simp [hE]
  rw [hDotEq]
  have hAbs := natAbs_sumInt_le (fun z : A × Ω => if E z then (φ ⊠ μ) z else 0)
  have hFilter : sumNat (fun z : A × Ω => (if E z then (φ ⊠ μ) z else 0).natAbs) ≤
      totalMass (φ ⊠ μ) := by
    apply sumNat_le
    intro z
    by_cases hE : E z
    · simp [hE]
    · simp [hE]
  exact Nat.le_trans hAbs (Nat.le_trans hFilter (massBound_kron hφ hμ))

/-- Entrywise height bound on every box-masked fibre-sum image `R ∈ images κ μ g τ`. -/
theorem massBound_image_entry_le {V W A Ω : Type} [FinType A] [DecidableEq A] [FinType Ω]
    {κ : Partitions V Ω} {μ : Ω → Int} {Bμ : Nat} (hμ : MassBound μ Bμ)
    {g : V → W} {τ : Partitions W A} {R : A → Int}
    (hR : images κ μ g τ R) (a : A) :
    (R a).natAbs ≤ Bμ := by
  let δ : A → Int := fun x => if x = a then 1 else 0
  have hδMass : MassBound δ 1 := by
    unfold MassBound totalMass
    have h1 : sumNat (fun x => (δ x).natAbs) =
        listSumNat (FinType.elems (α := A)) (fun x => if x = a then 1 else 0) := by
      unfold sumNat
      apply listSumNat_congr
      intro x _
      by_cases hx : x = a <;> simp [δ, hx]
    rw [h1]
    have hsingle : ∀ (l : List A), NoDup l → a ∈ l →
        listSumNat l (fun x => if x = a then 1 else 0) = 1 := by
      intro l hnd hm
      induction hnd with
      | nil => cases hm
      | @cons x xs hnot hrest ih =>
        simp only [listSumNat]
        by_cases hxa : x = a
        · subst hxa
          have h0 : listSumNat xs (fun y => if y = x then 1 else 0) = 0 := by
            clear ih hm hrest
            induction xs with
            | nil => rfl
            | cons z zs ihz =>
              simp only [listSumNat]
              have hne : z ≠ x := fun h => hnot (h ▸ List.Mem.head _)
              simp [hne, ihz (fun hm' => hnot (List.Mem.tail _ hm'))]
          simp [h0]
        · have hmem : a ∈ xs := by
            cases hm with
            | head => exact absurd rfl hxa
            | tail _ h => exact h
          simp [hxa, ih hmem]
    rw [hsingle _ (FinType.nodup (α := A)) (FinType.complete a)]
    exact Nat.le_refl 1
  have hDotVal : dotProd δ R = R a := by
    unfold dotProd
    have h1 : sumInt (fun x => δ x * R x) = sumInt (fun x => if x = a then R a else 0) := by
      apply sumInt_congr
      intro x
      by_cases hx : x = a
      · subst hx; simp [δ]
      · simp [δ, hx]
    rw [h1, sumInt_single_symm]
  have hBound := massBound_height_dotProduct_le hδMass hμ hR
  rw [hDotVal, Nat.one_mul] at hBound
  exact hBound

/-! ## 5. Bridge to CHS-03 4-Qubit Invariants (`H4`, `L4`, `M4`, `N4`),
       Strict Non-Simulation Certificates, & Sharp Mass/Farey Bounds -/

/-- 4-qubit computational basis index `(b1, (b2, (b3, b4))) ∈ {0,1}^4`. -/
abbrev Bit4 : Type := Bool × (Bool × (Bool × Bool))

/-- Standard 4-party coordinate partition on `Bit4`: party `p_m` sees bit `b_m`. -/
@[instance_reducible]
def stdPart4 : Partitions Party4 Bit4
  | Party4.p1 =>
      { r := fun b b' => b.1 = b'.1
        iseqv := ⟨fun _ => rfl, fun h => h.symm, fun h1 h2 => h1.trans h2⟩ }
  | Party4.p2 =>
      { r := fun b b' => b.2.1 = b'.2.1
        iseqv := ⟨fun _ => rfl, fun h => h.symm, fun h1 h2 => h1.trans h2⟩ }
  | Party4.p3 =>
      { r := fun b b' => b.2.2.1 = b'.2.2.1
        iseqv := ⟨fun _ => rfl, fun h => h.symm, fun h1 h2 => h1.trans h2⟩ }
  | Party4.p4 =>
      { r := fun b b' => b.2.2.2 = b'.2.2.2
        iseqv := ⟨fun _ => rfl, fun h => h.symm, fun h1 h2 => h1.trans h2⟩ }

/-- **Universal Box Factorization on 4-Qubit Tensors**:
    every `stdPart4.prod κ`-box `E ⊆ Bit4 × Ω` factors strictly as a conjunction of
    four single-party predicates `A1, A2, A3, A4` that each depend only on the local
    qubit bit `b_m` and the local partition class `(κ p_m)` of `s`. -/
theorem box_bit4_factorization {Ω : Type} (κ : Partitions Party4 Ω)
    {E : Bit4 × Ω → Prop} (hBox : (stdPart4.prod κ).IsBox E) :
    ∃ (A1 A2 A3 A4 : Bool → Ω → Prop),
      (∀ b s t, (κ Party4.p1).r s t → (A1 b s ↔ A1 b t)) ∧
      (∀ b s t, (κ Party4.p2).r s t → (A2 b s ↔ A2 b t)) ∧
      (∀ b s t, (κ Party4.p3).r s t → (A3 b s ↔ A3 b t)) ∧
      (∀ b s t, (κ Party4.p4).r s t → (A4 b s ↔ A4 b t)) ∧
      (∀ b1 b2 b3 b4 s, E ((b1, (b2, (b3, b4))), s) ↔
        A1 b1 s ∧ A2 b2 s ∧ A3 b3 s ∧ A4 b4 s) := by
  let A1 : Bool → Ω → Prop := fun b s => ∃ t, E t ∧ b = t.1.1 ∧ (κ Party4.p1).r s t.2
  let A2 : Bool → Ω → Prop := fun b s => ∃ t, E t ∧ b = t.1.2.1 ∧ (κ Party4.p2).r s t.2
  let A3 : Bool → Ω → Prop := fun b s => ∃ t, E t ∧ b = t.1.2.2.1 ∧ (κ Party4.p3).r s t.2
  let A4 : Bool → Ω → Prop := fun b s => ∃ t, E t ∧ b = t.1.2.2.2 ∧ (κ Party4.p4).r s t.2
  refine ⟨A1, A2, A3, A4, ?_, ?_, ?_, ?_, ?_⟩
  · intro b s t hst
    exact ⟨fun ⟨u, hu, hb, hr⟩ => ⟨u, hu, hb, (κ Party4.p1).iseqv.trans ((κ Party4.p1).iseqv.symm hst) hr⟩,
           fun ⟨u, hu, hb, hr⟩ => ⟨u, hu, hb, (κ Party4.p1).iseqv.trans hst hr⟩⟩
  · intro b s t hst
    exact ⟨fun ⟨u, hu, hb, hr⟩ => ⟨u, hu, hb, (κ Party4.p2).iseqv.trans ((κ Party4.p2).iseqv.symm hst) hr⟩,
           fun ⟨u, hu, hb, hr⟩ => ⟨u, hu, hb, (κ Party4.p2).iseqv.trans hst hr⟩⟩
  · intro b s t hst
    exact ⟨fun ⟨u, hu, hb, hr⟩ => ⟨u, hu, hb, (κ Party4.p3).iseqv.trans ((κ Party4.p3).iseqv.symm hst) hr⟩,
           fun ⟨u, hu, hb, hr⟩ => ⟨u, hu, hb, (κ Party4.p3).iseqv.trans hst hr⟩⟩
  · intro b s t hst
    exact ⟨fun ⟨u, hu, hb, hr⟩ => ⟨u, hu, hb, (κ Party4.p4).iseqv.trans ((κ Party4.p4).iseqv.symm hst) hr⟩,
           fun ⟨u, hu, hb, hr⟩ => ⟨u, hu, hb, (κ Party4.p4).iseqv.trans hst hr⟩⟩
  · intro b1 b2 b3 b4 s
    constructor
    · intro hE
      exact ⟨⟨_, hE, rfl, (κ Party4.p1).iseqv.refl s⟩,
             ⟨_, hE, rfl, (κ Party4.p2).iseqv.refl s⟩,
             ⟨_, hE, rfl, (κ Party4.p3).iseqv.refl s⟩,
             ⟨_, hE, rfl, (κ Party4.p4).iseqv.refl s⟩⟩
    · rintro ⟨h1, h2, h3, h4⟩
      apply hBox ((b1, (b2, (b3, b4))), s)
      intro v
      cases v with
      | p1 => rcases h1 with ⟨t, ht, hb, hr⟩; exact ⟨t, ht, hb, hr⟩
      | p2 => rcases h2 with ⟨t, ht, hb, hr⟩; exact ⟨t, ht, hb, hr⟩
      | p3 => rcases h3 with ⟨t, ht, hb, hr⟩; exact ⟨t, ht, hb, hr⟩
      | p4 => rcases h4 with ⟨t, ht, hb, hr⟩; exact ⟨t, ht, hb, hr⟩

/-- CHS-03 4-qubit tensor record (`Z^2 ⊗ Z^2 ⊗ Z^2 ⊗ Z^2`), synced with `FourQubitInvariants.lean`. -/
structure Tensor4 where
  a0000 : Int
  a0001 : Int
  a0010 : Int
  a0011 : Int
  a0100 : Int
  a0101 : Int
  a0110 : Int
  a0111 : Int
  a1000 : Int
  a1001 : Int
  a1010 : Int
  a1011 : Int
  a1100 : Int
  a1101 : Int
  a1110 : Int
  a1111 : Int

def toTensor4 (R : Bit4 → Int) : Tensor4 where
  a0000 := R (false, (false, (false, false)))
  a0001 := R (false, (false, (false, true)))
  a0010 := R (false, (false, (true, false)))
  a0011 := R (false, (false, (true, true)))
  a0100 := R (false, (true, (false, false)))
  a0101 := R (false, (true, (false, true)))
  a0110 := R (false, (true, (true, false)))
  a0111 := R (false, (true, (true, true)))
  a1000 := R (true, (false, (false, false)))
  a1001 := R (true, (false, (false, true)))
  a1010 := R (true, (false, (true, false)))
  a1011 := R (true, (false, (true, true)))
  a1100 := R (true, (true, (false, false)))
  a1101 := R (true, (true, (false, true)))
  a1110 := R (true, (true, (true, false)))
  a1111 := R (true, (true, (true, true)))

def ofTensor4 (T : Tensor4) : Bit4 → Int
  | (false, (false, (false, false))) => T.a0000
  | (false, (false, (false, true)))  => T.a0001
  | (false, (false, (true, false)))  => T.a0010
  | (false, (false, (true, true)))   => T.a0011
  | (false, (true, (false, false)))  => T.a0100
  | (false, (true, (false, true)))   => T.a0101
  | (false, (true, (true, false)))   => T.a0110
  | (false, (true, (true, true)))    => T.a0111
  | (true, (false, (false, false)))  => T.a1000
  | (true, (false, (false, true)))   => T.a1001
  | (true, (false, (true, false)))   => T.a1010
  | (true, (false, (true, true)))    => T.a1011
  | (true, (true, (false, false)))   => T.a1100
  | (true, (true, (false, true)))    => T.a1101
  | (true, (true, (true, false)))    => T.a1110
  | (true, (true, (true, true)))     => T.a1111

structure Mat2 where
  p : Int
  q : Int
  r : Int
  s : Int

def det2 (g : Mat2) : Int := g.p * g.s - g.q * g.r

def actMode1 (g : Mat2) (T : Tensor4) : Tensor4 where
  a0000 := g.p * T.a0000 + g.q * T.a1000; a0001 := g.p * T.a0001 + g.q * T.a1001
  a0010 := g.p * T.a0010 + g.q * T.a1010; a0011 := g.p * T.a0011 + g.q * T.a1011
  a0100 := g.p * T.a0100 + g.q * T.a1100; a0101 := g.p * T.a0101 + g.q * T.a1101
  a0110 := g.p * T.a0110 + g.q * T.a1110; a0111 := g.p * T.a0111 + g.q * T.a1111
  a1000 := g.r * T.a0000 + g.s * T.a1000; a1001 := g.r * T.a0001 + g.s * T.a1001
  a1010 := g.r * T.a0010 + g.s * T.a1010; a1011 := g.r * T.a0011 + g.s * T.a1011
  a1100 := g.r * T.a0100 + g.s * T.a1100; a1101 := g.r * T.a0101 + g.s * T.a1101
  a1110 := g.r * T.a0110 + g.s * T.a1110; a1111 := g.r * T.a0111 + g.s * T.a1111

def actMode2 (g : Mat2) (T : Tensor4) : Tensor4 where
  a0000 := g.p * T.a0000 + g.q * T.a0100; a0001 := g.p * T.a0001 + g.q * T.a0101
  a0010 := g.p * T.a0010 + g.q * T.a0110; a0011 := g.p * T.a0011 + g.q * T.a0111
  a0100 := g.r * T.a0000 + g.s * T.a0100; a0101 := g.r * T.a0001 + g.s * T.a0101
  a0110 := g.r * T.a0010 + g.s * T.a0110; a0111 := g.r * T.a0011 + g.s * T.a0111
  a1000 := g.p * T.a1000 + g.q * T.a1100; a1001 := g.p * T.a1001 + g.q * T.a1101
  a1010 := g.p * T.a1010 + g.q * T.a1110; a1011 := g.p * T.a1011 + g.q * T.a1111
  a1100 := g.r * T.a1000 + g.s * T.a1100; a1101 := g.r * T.a1001 + g.s * T.a1101
  a1110 := g.r * T.a1010 + g.s * T.a1110; a1111 := g.r * T.a1011 + g.s * T.a1111

def actMode3 (g : Mat2) (T : Tensor4) : Tensor4 where
  a0000 := g.p * T.a0000 + g.q * T.a0010; a0001 := g.p * T.a0001 + g.q * T.a0011
  a0010 := g.r * T.a0000 + g.s * T.a0010; a0011 := g.r * T.a0001 + g.s * T.a0011
  a0100 := g.p * T.a0100 + g.q * T.a0110; a0101 := g.p * T.a0101 + g.q * T.a0111
  a0110 := g.r * T.a0100 + g.s * T.a0110; a0111 := g.r * T.a0101 + g.s * T.a0111
  a1000 := g.p * T.a1000 + g.q * T.a1010; a1001 := g.p * T.a1001 + g.q * T.a1011
  a1010 := g.r * T.a1000 + g.s * T.a1010; a1011 := g.r * T.a1001 + g.s * T.a1011
  a1100 := g.p * T.a1100 + g.q * T.a1110; a1101 := g.p * T.a1101 + g.q * T.a1111
  a1110 := g.r * T.a1100 + g.s * T.a1110; a1111 := g.r * T.a1101 + g.s * T.a1111

def actMode4 (g : Mat2) (T : Tensor4) : Tensor4 where
  a0000 := g.p * T.a0000 + g.q * T.a0001; a0001 := g.r * T.a0000 + g.s * T.a0001
  a0010 := g.p * T.a0010 + g.q * T.a0011; a0011 := g.r * T.a0010 + g.s * T.a0011
  a0100 := g.p * T.a0100 + g.q * T.a0101; a0101 := g.r * T.a0100 + g.s * T.a0101
  a0110 := g.p * T.a0110 + g.q * T.a0111; a0111 := g.r * T.a0110 + g.s * T.a0111
  a1000 := g.p * T.a1000 + g.q * T.a1001; a1001 := g.r * T.a1000 + g.s * T.a1001
  a1010 := g.p * T.a1010 + g.q * T.a1011; a1011 := g.r * T.a1010 + g.s * T.a1011
  a1100 := g.p * T.a1100 + g.q * T.a1101; a1101 := g.r * T.a1100 + g.s * T.a1101
  a1110 := g.p * T.a1110 + g.q * T.a1111; a1111 := g.r * T.a1110 + g.s * T.a1111

def actLocal4 (g1 g2 g3 g4 : Mat2) (T : Tensor4) : Tensor4 :=
  actMode4 g4 (actMode3 g3 (actMode2 g2 (actMode1 g1 T)))

def addT4 (A B : Tensor4) : Tensor4 where
  a0000 := A.a0000 + B.a0000; a0001 := A.a0001 + B.a0001
  a0010 := A.a0010 + B.a0010; a0011 := A.a0011 + B.a0011
  a0100 := A.a0100 + B.a0100; a0101 := A.a0101 + B.a0101
  a0110 := A.a0110 + B.a0110; a0111 := A.a0111 + B.a0111
  a1000 := A.a1000 + B.a1000; a1001 := A.a1001 + B.a1001
  a1010 := A.a1010 + B.a1010; a1011 := A.a1011 + B.a1011
  a1100 := A.a1100 + B.a1100; a1101 := A.a1101 + B.a1101
  a1110 := A.a1110 + B.a1110; a1111 := A.a1111 + B.a1111

def rank1T4 (u0 u1 v0 v1 w0 w1 z0 z1 : Int) : Tensor4 where
  a0000 := u0 * v0 * w0 * z0; a0001 := u0 * v0 * w0 * z1
  a0010 := u0 * v0 * w1 * z0; a0011 := u0 * v0 * w1 * z1
  a0100 := u0 * v1 * w0 * z0; a0101 := u0 * v1 * w0 * z1
  a0110 := u0 * v1 * w1 * z0; a0111 := u0 * v1 * w1 * z1
  a1000 := u1 * v0 * w0 * z0; a1001 := u1 * v0 * w0 * z1
  a1010 := u1 * v0 * w1 * z0; a1011 := u1 * v0 * w1 * z1
  a1100 := u1 * v1 * w0 * z0; a1101 := u1 * v1 * w0 * z1
  a1110 := u1 * v1 * w1 * z0; a1111 := u1 * v1 * w1 * z1

def rank3T4
    (u10 u11 v10 v11 w10 w11 z10 z11
     u20 u21 v20 v21 w20 w21 z20 z21
     u30 u31 v30 v31 w30 w31 z30 z31 : Int) : Tensor4 :=
  addT4
    (addT4 (rank1T4 u10 u11 v10 v11 w10 w11 z10 z11)
           (rank1T4 u20 u21 v20 v21 w20 w21 z20 z21))
    (rank1T4 u30 u31 v30 v31 w30 w31 z30 z31)

def bisepMode3 (u0 u1 b000 b001 b010 b011 b100 b101 b110 b111 : Int) : Tensor4 where
  a0000 := u0 * b000; a0001 := u0 * b001; a0010 := u1 * b000; a0011 := u1 * b001
  a0100 := u0 * b010; a0101 := u0 * b011; a0110 := u1 * b010; a0111 := u1 * b011
  a1000 := u0 * b100; a1001 := u0 * b101; a1010 := u1 * b100; a1011 := u1 * b101
  a1100 := u0 * b110; a1101 := u0 * b111; a1110 := u1 * b110; a1111 := u1 * b111

def bisep12_34 (A B : Mat2) : Tensor4 where
  a0000 := A.p * B.p; a0001 := A.p * B.q; a0010 := A.p * B.r; a0011 := A.p * B.s
  a0100 := A.q * B.p; a0101 := A.q * B.q; a0110 := A.q * B.r; a0111 := A.q * B.s
  a1000 := A.r * B.p; a1001 := A.r * B.q; a1010 := A.r * B.r; a1011 := A.r * B.s
  a1100 := A.s * B.p; a1101 := A.s * B.q; a1110 := A.s * B.r; a1111 := A.s * B.s

/-- Canonical 4-qubit benchmark states from CHS-03. -/
def GHZ4 : Tensor4 where
  a0000 := 1; a0001 := 0; a0010 := 0; a0011 := 0
  a0100 := 0; a0101 := 0; a0110 := 0; a0111 := 0
  a1000 := 0; a1001 := 0; a1010 := 0; a1011 := 0
  a1100 := 0; a1101 := 0; a1110 := 0; a1111 := 1

def W4 : Tensor4 where
  a0000 := 0; a0001 := 1; a0010 := 1; a0011 := 0
  a0100 := 1; a0101 := 0; a0110 := 0; a0111 := 0
  a1000 := 1; a1001 := 0; a1010 := 0; a1011 := 0
  a1100 := 0; a1101 := 0; a1110 := 0; a1111 := 0

def bell12_34 : Tensor4 where
  a0000 := 1; a0001 := 0; a0010 := 0; a0011 := 1
  a0100 := 0; a0101 := 0; a0110 := 0; a0111 := 0
  a1000 := 0; a1001 := 0; a1010 := 0; a1011 := 0
  a1100 := 1; a1101 := 0; a1110 := 0; a1111 := 1

def bell13_24 : Tensor4 where
  a0000 := 1; a0001 := 0; a0010 := 0; a0011 := 0
  a0100 := 0; a0101 := 1; a0110 := 0; a0111 := 0
  a1000 := 0; a1001 := 0; a1010 := 1; a1011 := 0
  a1100 := 0; a1101 := 0; a1110 := 0; a1111 := 1

def bell14_23 : Tensor4 where
  a0000 := 1; a0001 := 0; a0010 := 0; a0011 := 0
  a0100 := 0; a0101 := 0; a0110 := 1; a0111 := 0
  a1000 := 0; a1001 := 1; a1010 := 0; a1011 := 0
  a1100 := 0; a1101 := 0; a1110 := 0; a1111 := 1

def witnessT4 : Tensor4 where
  a0000 := 2;  a0001 := 0;  a0010 := 0;  a0011 := 1
  a0100 := -1; a0101 := -1; a0110 := 0;  a0111 := 0
  a1000 := 0;  a1001 := 0;  a1010 := -1; a1011 := 0
  a1100 := 0;  a1101 := 1;  a1110 := 0;  a1111 := -1

/-- Luque-Thibon degree-2 invariant `H4` and quartic flattening determinants `L4, M4, N4`. -/
def H4 (T : Tensor4) : Int :=
  T.a0000 * T.a1111 - T.a0001 * T.a1110 - T.a0010 * T.a1101 + T.a0011 * T.a1100
  - T.a0100 * T.a1011 + T.a0101 * T.a1010 + T.a0110 * T.a1001 - T.a0111 * T.a1000

structure Vec4 where
  x0 : Int
  x1 : Int
  x2 : Int
  x3 : Int

def addV4 (u v : Vec4) : Vec4 := ⟨u.x0 + v.x0, u.x1 + v.x1, u.x2 + v.x2, u.x3 + v.x3⟩
def scaleV4 (c : Int) (u : Vec4) : Vec4 := ⟨c * u.x0, c * u.x1, c * u.x2, c * u.x3⟩

structure Mat4 where
  r0 : Vec4
  r1 : Vec4
  r2 : Vec4
  r3 : Vec4

def det3 (a00 a01 a02 a10 a11 a12 a20 a21 a22 : Int) : Int :=
  a00 * (a11 * a22 - a12 * a21)
  - a01 * (a10 * a22 - a12 * a20)
  + a02 * (a10 * a21 - a11 * a20)

def det4 (M : Mat4) : Int :=
  M.r0.x0 * det3 M.r1.x1 M.r1.x2 M.r1.x3 M.r2.x1 M.r2.x2 M.r2.x3 M.r3.x1 M.r3.x2 M.r3.x3
  - M.r0.x1 * det3 M.r1.x0 M.r1.x2 M.r1.x3 M.r2.x0 M.r2.x2 M.r2.x3 M.r3.x0 M.r3.x2 M.r3.x3
  + M.r0.x2 * det3 M.r1.x0 M.r1.x1 M.r1.x3 M.r2.x0 M.r2.x1 M.r2.x3 M.r3.x0 M.r3.x1 M.r3.x3
  - M.r0.x3 * det3 M.r1.x0 M.r1.x1 M.r1.x2 M.r2.x0 M.r2.x1 M.r2.x2 M.r3.x0 M.r3.x1 M.r3.x2

def flat12_34 (T : Tensor4) : Mat4 where
  r0 := ⟨T.a0000, T.a0001, T.a0010, T.a0011⟩
  r1 := ⟨T.a0100, T.a0101, T.a0110, T.a0111⟩
  r2 := ⟨T.a1000, T.a1001, T.a1010, T.a1011⟩
  r3 := ⟨T.a1100, T.a1101, T.a1110, T.a1111⟩

def flat13_24 (T : Tensor4) : Mat4 where
  r0 := ⟨T.a0000, T.a0001, T.a0100, T.a0101⟩
  r1 := ⟨T.a0010, T.a0011, T.a0110, T.a0111⟩
  r2 := ⟨T.a1000, T.a1001, T.a1100, T.a1101⟩
  r3 := ⟨T.a1010, T.a1011, T.a1110, T.a1111⟩

def flat14_23 (T : Tensor4) : Mat4 where
  r0 := ⟨T.a0000, T.a0010, T.a0100, T.a0110⟩
  r1 := ⟨T.a0001, T.a0011, T.a0101, T.a0111⟩
  r2 := ⟨T.a1000, T.a1010, T.a1100, T.a1110⟩
  r3 := ⟨T.a1001, T.a1011, T.a1101, T.a1111⟩

def L4 (T : Tensor4) : Int := det4 (flat12_34 T)
def M4 (T : Tensor4) : Int := det4 (flat13_24 T)
def N4 (T : Tensor4) : Int := det4 (flat14_23 T)

private theorem h4_gl2_mode1 (g : Mat2) (T : Tensor4) : H4 (actMode1 g T) = det2 g * H4 T := by
  dsimp [H4, actMode1, det2]; grind
private theorem h4_gl2_mode2 (g : Mat2) (T : Tensor4) : H4 (actMode2 g T) = det2 g * H4 T := by
  dsimp [H4, actMode2, det2]; grind
private theorem h4_gl2_mode3 (g : Mat2) (T : Tensor4) : H4 (actMode3 g T) = det2 g * H4 T := by
  dsimp [H4, actMode3, det2]; grind
private theorem h4_gl2_mode4 (g : Mat2) (T : Tensor4) : H4 (actMode4 g T) = det2 g * H4 T := by
  dsimp [H4, actMode4, det2]; grind

theorem h4_gl2_local4 (g1 g2 g3 g4 : Mat2) (T : Tensor4) :
    H4 (actLocal4 g1 g2 g3 g4 T) = det2 g1 * det2 g2 * det2 g3 * det2 g4 * H4 T := by
  dsimp [actLocal4]
  rw [h4_gl2_mode4, h4_gl2_mode3, h4_gl2_mode2, h4_gl2_mode1]
  grind

theorem h4_w4_orbit_zero (g1 g2 g3 g4 : Mat2) :
    H4 (actLocal4 g1 g2 g3 g4 W4) = 0 := by
  rw [h4_gl2_local4]
  have hw : H4 W4 = 0 := rfl
  rw [hw, Int.mul_zero]

theorem h4_bisep_mode3_zero (u0 u1 b000 b001 b010 b011 b100 b101 b110 b111 : Int) :
    H4 (bisepMode3 u0 u1 b000 b001 b010 b011 b100 b101 b110 b111) = 0 := by
  dsimp [H4, bisepMode3]; grind

theorem h4_bisep12_34_formula (A B : Mat2) :
    H4 (bisep12_34 A B) = 2 * det2 A * det2 B := by
  dsimp [H4, bisep12_34, det2]; grind

theorem l4_bisep12_34_zero (A B : Mat2) :
    L4 (bisep12_34 A B) = 0 := by
  dsimp [L4, flat12_34, bisep12_34, det4, det3]; grind

theorem l4_m4_n4_syzygy (T : Tensor4) : L4 T - M4 T + N4 T = 0 := by
  dsimp [L4, M4, N4, flat12_34, flat13_24, flat14_23, det4, det3]; grind

private theorem det4_row0_add (u v r1 r2 r3 : Vec4) :
    det4 ⟨addV4 u v, r1, r2, r3⟩ = det4 ⟨u, r1, r2, r3⟩ + det4 ⟨v, r1, r2, r3⟩ := by
  dsimp [det4, det3, addV4]; grind
private theorem det4_row1_add (r0 u v r2 r3 : Vec4) :
    det4 ⟨r0, addV4 u v, r2, r3⟩ = det4 ⟨r0, u, r2, r3⟩ + det4 ⟨r0, v, r2, r3⟩ := by
  dsimp [det4, det3, addV4]; grind
private theorem det4_row2_add (r0 r1 u v r3 : Vec4) :
    det4 ⟨r0, r1, addV4 u v, r3⟩ = det4 ⟨r0, r1, u, r3⟩ + det4 ⟨r0, r1, v, r3⟩ := by
  dsimp [det4, det3, addV4]; grind
private theorem det4_row3_add (r0 r1 r2 u v : Vec4) :
    det4 ⟨r0, r1, r2, addV4 u v⟩ = det4 ⟨r0, r1, r2, u⟩ + det4 ⟨r0, r1, r2, v⟩ := by
  dsimp [det4, det3, addV4]; grind
private theorem det4_row0_scale (c : Int) (r0 r1 r2 r3 : Vec4) :
    det4 ⟨scaleV4 c r0, r1, r2, r3⟩ = c * det4 ⟨r0, r1, r2, r3⟩ := by
  dsimp [det4, det3, scaleV4]; grind
private theorem det4_row1_scale (c : Int) (r0 r1 r2 r3 : Vec4) :
    det4 ⟨r0, scaleV4 c r1, r2, r3⟩ = c * det4 ⟨r0, r1, r2, r3⟩ := by
  dsimp [det4, det3, scaleV4]; grind
private theorem det4_row2_scale (c : Int) (r0 r1 r2 r3 : Vec4) :
    det4 ⟨r0, r1, scaleV4 c r2, r3⟩ = c * det4 ⟨r0, r1, r2, r3⟩ := by
  dsimp [det4, det3, scaleV4]; grind
private theorem det4_row3_scale (c : Int) (r0 r1 r2 r3 : Vec4) :
    det4 ⟨r0, r1, r2, scaleV4 c r3⟩ = c * det4 ⟨r0, r1, r2, r3⟩ := by
  dsimp [det4, det3, scaleV4]; grind

private theorem det4_of_dup_row (r0 r1 r2 r3 : Vec4)
    (h : r0 = r1 ∨ r0 = r2 ∨ r0 = r3 ∨ r1 = r2 ∨ r1 = r3 ∨ r2 = r3) :
    det4 ⟨r0, r1, r2, r3⟩ = 0 := by
  rcases h with rfl | rfl | rfl | rfl | rfl | rfl <;> (dsimp [det4, det3]; grind)

private theorem det4_pick3_zero (q1 q2 q3 r0 r1 r2 r3 : Vec4)
    (h0 : r0 = q1 ∨ r0 = q2 ∨ r0 = q3) (h1 : r1 = q1 ∨ r1 = q2 ∨ r1 = q3)
    (h2 : r2 = q1 ∨ r2 = q2 ∨ r2 = q3) (h3 : r3 = q1 ∨ r3 = q2 ∨ r3 = q3) :
    det4 ⟨r0, r1, r2, r3⟩ = 0 := by
  apply det4_of_dup_row
  rcases h0 with rfl | rfl | rfl <;> rcases h1 with rfl | rfl | rfl <;>
  rcases h2 with rfl | rfl | rfl <;> rcases h3 with rfl | rfl | rfl <;> simp

private def linComb3 (a b c : Int) (q1 q2 q3 : Vec4) : Vec4 :=
  addV4 (addV4 (scaleV4 a q1) (scaleV4 b q2)) (scaleV4 c q3)

private theorem det4_row0_linComb3 (a b c : Int) (q1 q2 q3 r1 r2 r3 : Vec4) :
    det4 ⟨linComb3 a b c q1 q2 q3, r1, r2, r3⟩ =
      a * det4 ⟨q1, r1, r2, r3⟩ + b * det4 ⟨q2, r1, r2, r3⟩ + c * det4 ⟨q3, r1, r2, r3⟩ := by
  dsimp only [linComb3]
  rw [det4_row0_add, det4_row0_add, det4_row0_scale, det4_row0_scale, det4_row0_scale]

private theorem det4_row1_linComb3 (a b c : Int) (q1 q2 q3 r0 r2 r3 : Vec4) :
    det4 ⟨r0, linComb3 a b c q1 q2 q3, r2, r3⟩ =
      a * det4 ⟨r0, q1, r2, r3⟩ + b * det4 ⟨r0, q2, r2, r3⟩ + c * det4 ⟨r0, q3, r2, r3⟩ := by
  dsimp only [linComb3]
  rw [det4_row1_add, det4_row1_add, det4_row1_scale, det4_row1_scale, det4_row1_scale]

private theorem det4_row2_linComb3 (a b c : Int) (q1 q2 q3 r0 r1 r3 : Vec4) :
    det4 ⟨r0, r1, linComb3 a b c q1 q2 q3, r3⟩ =
      a * det4 ⟨r0, r1, q1, r3⟩ + b * det4 ⟨r0, r1, q2, r3⟩ + c * det4 ⟨r0, r1, q3, r3⟩ := by
  dsimp only [linComb3]
  rw [det4_row2_add, det4_row2_add, det4_row2_scale, det4_row2_scale, det4_row2_scale]

private theorem det4_row3_linComb3 (a b c : Int) (q1 q2 q3 r0 r1 r2 : Vec4) :
    det4 ⟨r0, r1, r2, linComb3 a b c q1 q2 q3⟩ =
      a * det4 ⟨r0, r1, r2, q1⟩ + b * det4 ⟨r0, r1, r2, q2⟩ + c * det4 ⟨r0, r1, r2, q3⟩ := by
  dsimp only [linComb3]
  rw [det4_row3_add, det4_row3_add, det4_row3_scale, det4_row3_scale, det4_row3_scale]

private theorem det4_span3_zero (q1 q2 q3 : Vec4)
    (a0 b0 c0 a1 b1 c1 a2 b2 c2 a3 b3 c3 : Int) :
    det4 ⟨linComb3 a0 b0 c0 q1 q2 q3, linComb3 a1 b1 c1 q1 q2 q3,
          linComb3 a2 b2 c2 q1 q2 q3, linComb3 a3 b3 c3 q1 q2 q3⟩ = 0 := by
  have h3 : ∀ r0 r1 r2,
      (r0 = q1 ∨ r0 = q2 ∨ r0 = q3) → (r1 = q1 ∨ r1 = q2 ∨ r1 = q3) →
      (r2 = q1 ∨ r2 = q2 ∨ r2 = q3) →
      det4 ⟨r0, r1, r2, linComb3 a3 b3 c3 q1 q2 q3⟩ = 0 := by
    intro r0 r1 r2 h0 h1 h2
    rw [det4_row3_linComb3,
        det4_pick3_zero q1 q2 q3 r0 r1 r2 q1 h0 h1 h2 (Or.inl rfl),
        det4_pick3_zero q1 q2 q3 r0 r1 r2 q2 h0 h1 h2 (Or.inr (Or.inl rfl)),
        det4_pick3_zero q1 q2 q3 r0 r1 r2 q3 h0 h1 h2 (Or.inr (Or.inr rfl))]
    grind
  have h2 : ∀ r0 r1,
      (r0 = q1 ∨ r0 = q2 ∨ r0 = q3) → (r1 = q1 ∨ r1 = q2 ∨ r1 = q3) →
      det4 ⟨r0, r1, linComb3 a2 b2 c2 q1 q2 q3, linComb3 a3 b3 c3 q1 q2 q3⟩ = 0 := by
    intro r0 r1 h0 h1
    rw [det4_row2_linComb3,
        h3 r0 r1 q1 h0 h1 (Or.inl rfl), h3 r0 r1 q2 h0 h1 (Or.inr (Or.inl rfl)),
        h3 r0 r1 q3 h0 h1 (Or.inr (Or.inr rfl))]
    grind
  have h1 : ∀ r0, (r0 = q1 ∨ r0 = q2 ∨ r0 = q3) →
      det4 ⟨r0, linComb3 a1 b1 c1 q1 q2 q3, linComb3 a2 b2 c2 q1 q2 q3,
            linComb3 a3 b3 c3 q1 q2 q3⟩ = 0 := by
    intro r0 h0
    rw [det4_row1_linComb3,
        h2 r0 q1 h0 (Or.inl rfl), h2 r0 q2 h0 (Or.inr (Or.inl rfl)),
        h2 r0 q3 h0 (Or.inr (Or.inr rfl))]
    grind
  rw [det4_row0_linComb3,
      h1 q1 (Or.inl rfl), h1 q2 (Or.inr (Or.inl rfl)), h1 q3 (Or.inr (Or.inr rfl))]
  grind

theorem l4_rank3_zero
    (u10 u11 v10 v11 w10 w11 z10 z11
     u20 u21 v20 v21 w20 w21 z20 z21
     u30 u31 v30 v31 w30 w31 z30 z31 : Int) :
    L4 (rank3T4 u10 u11 v10 v11 w10 w11 z10 z11
                u20 u21 v20 v21 w20 w21 z20 z21
                u30 u31 v30 v31 w30 w31 z30 z31) = 0 := by
  let q1 : Vec4 := ⟨w10 * z10, w10 * z11, w11 * z10, w11 * z11⟩
  let q2 : Vec4 := ⟨w20 * z20, w20 * z21, w21 * z20, w21 * z21⟩
  let q3 : Vec4 := ⟨w30 * z30, w30 * z31, w31 * z30, w31 * z31⟩
  have hFlat :
      flat12_34 (rank3T4 u10 u11 v10 v11 w10 w11 z10 z11
                         u20 u21 v20 v21 w20 w21 z20 z21
                         u30 u31 v30 v31 w30 w31 z30 z31) =
        ⟨linComb3 (u10 * v10) (u20 * v20) (u30 * v30) q1 q2 q3,
         linComb3 (u10 * v11) (u20 * v21) (u30 * v31) q1 q2 q3,
         linComb3 (u11 * v10) (u21 * v20) (u31 * v30) q1 q2 q3,
         linComb3 (u11 * v11) (u21 * v21) (u31 * v31) q1 q2 q3⟩ := by
    dsimp [flat12_34, rank3T4, addT4, rank1T4, linComb3, addV4, scaleV4, q1, q2, q3]
    congr 1 <;> congr 1 <;> grind
  dsimp [L4]; rw [hFlat]
  exact det4_span3_zero q1 q2 q3 _ _ _ _ _ _ _ _ _ _ _ _

theorem m4_rank3_zero
    (u10 u11 v10 v11 w10 w11 z10 z11
     u20 u21 v20 v21 w20 w21 z20 z21
     u30 u31 v30 v31 w30 w31 z30 z31 : Int) :
    M4 (rank3T4 u10 u11 v10 v11 w10 w11 z10 z11
                u20 u21 v20 v21 w20 w21 z20 z21
                u30 u31 v30 v31 w30 w31 z30 z31) = 0 := by
  let q1 : Vec4 := ⟨v10 * z10, v10 * z11, v11 * z10, v11 * z11⟩
  let q2 : Vec4 := ⟨v20 * z20, v20 * z21, v21 * z20, v21 * z21⟩
  let q3 : Vec4 := ⟨v30 * z30, v30 * z31, v31 * z30, v31 * z31⟩
  have hFlat :
      flat13_24 (rank3T4 u10 u11 v10 v11 w10 w11 z10 z11
                         u20 u21 v20 v21 w20 w21 z20 z21
                         u30 u31 v30 v31 w30 w31 z30 z31) =
        ⟨linComb3 (u10 * w10) (u20 * w20) (u30 * w30) q1 q2 q3,
         linComb3 (u10 * w11) (u20 * w21) (u30 * w31) q1 q2 q3,
         linComb3 (u11 * w10) (u21 * w20) (u31 * w30) q1 q2 q3,
         linComb3 (u11 * w11) (u21 * w21) (u31 * w31) q1 q2 q3⟩ := by
    dsimp [flat13_24, rank3T4, addT4, rank1T4, linComb3, addV4, scaleV4, q1, q2, q3]
    congr 1 <;> congr 1 <;> grind
  dsimp [M4]; rw [hFlat]
  exact det4_span3_zero q1 q2 q3 _ _ _ _ _ _ _ _ _ _ _ _

theorem n4_rank3_zero
    (u10 u11 v10 v11 w10 w11 z10 z11
     u20 u21 v20 v21 w20 w21 z20 z21
     u30 u31 v30 v31 w30 w31 z30 z31 : Int) :
    N4 (rank3T4 u10 u11 v10 v11 w10 w11 z10 z11
                u20 u21 v20 v21 w20 w21 z20 z21
                u30 u31 v30 v31 w30 w31 z30 z31) = 0 := by
  have hL := l4_rank3_zero u10 u11 v10 v11 w10 w11 z10 z11
    u20 u21 v20 v21 w20 w21 z20 z21 u30 u31 v30 v31 w30 w31 z30 z31
  have hM := m4_rank3_zero u10 u11 v10 v11 w10 w11 z10 z11
    u20 u21 v20 v21 w20 w21 z20 z21 u30 u31 v30 v31 w30 w31 z30 z31
  have hS := l4_m4_n4_syzygy (rank3T4 u10 u11 v10 v11 w10 w11 z10 z11
    u20 u21 v20 v21 w20 w21 z20 z21 u30 u31 v30 v31 w30 w31 z30 z31)
  omega

/-- Canonical embedding of any 4-qubit tensor `T : Tensor4` into `WeightedSamples Party4`. -/
def tensorSample (T : Tensor4) : WeightedSamples Party4 :=
  ⟨stdPart4, ofTensor4 T⟩

/-- Compact 4-sample `WeightedSamples Party4` model of `W_4` on `Fin 4` with unit weights
    and `bit_m`-coordinate partitions (exact `totalMass = 4`). -/
def w4Index : Fin 4 → Bit4
  | ⟨0, _⟩ => (false, (false, (false, true)))
  | ⟨1, _⟩ => (false, (false, (true, false)))
  | ⟨2, _⟩ => (false, (true, (false, false)))
  | ⟨3, _⟩ => (true, (false, (false, false)))

@[instance_reducible]
def w4Part : Partitions Party4 (Fin 4) := fun v =>
  { r := fun i j => (stdPart4 v).r (w4Index i) (w4Index j)
    iseqv :=
      ⟨fun _ => (stdPart4 v).iseqv.refl _,
       fun h => (stdPart4 v).iseqv.symm h,
       fun h1 h2 => (stdPart4 v).iseqv.trans h1 h2⟩ }

def w4Sample : WeightedSamples Party4 :=
  ⟨w4Part, fun _ => 1⟩

/-- Every 4-qubit tensor `T` appears in the standard 4-party box-images of `tensorSample T`. -/
theorem tensor_in_own_images (T : Tensor4) :
    images (tensorSample T).partitions (tensorSample T).weight id stdPart4 (ofTensor4 T) := by
  let E : Bit4 × Bit4 → Prop := fun z => z.1 = z.2
  have hBox : (stdPart4.prod (stdPart4.push id)).IsBox E := by
    rintro ⟨⟨b1, b2, b3, b4⟩, ⟨s1, s2, s3, s4⟩⟩ near
    rcases near Party4.p1 with ⟨⟨t1, t2⟩, ht, hb1, hs1⟩
    rcases near Party4.p2 with ⟨⟨u1, u2⟩, hu, hb2, hs2⟩
    rcases near Party4.p3 with ⟨⟨v1, v2⟩, hv, hb3, hs3⟩
    rcases near Party4.p4 with ⟨⟨w1, w2⟩, hw, hb4, hs4⟩
    have h1 : b1 = s1 := hb1.trans ((congrArg Prod.fst ht).trans (hs1 Party4.p1 rfl).symm)
    have h2 : b2 = s2 := hb2.trans ((congrArg (fun x => x.2.1) hu).trans (hs2 Party4.p2 rfl).symm)
    have h3 : b3 = s3 := hb3.trans ((congrArg (fun x => x.2.2.1) hv).trans (hs3 Party4.p3 rfl).symm)
    have h4 : b4 = s4 := hb4.trans ((congrArg (fun x => x.2.2.2) hw).trans (hs4 Party4.p4 rfl).symm)
    subst h1; subst h2; subst h3; subst h4; rfl
  refine ⟨E, hBox, ?_⟩
  classical
  funext b
  unfold fibreSum tensorSample
  dsimp only [E]
  symm
  refine Eq.trans (sumInt_congr (g := fun s => if b = s then ofTensor4 T b else 0) (fun s => ?_))
    (sumInt_single b (ofTensor4 T b))
  by_cases h : b = s
  · subst h; simp
  · simp [h]

/-- **Mutual simulation equivalence**: abstract `WeightedSamples.ghz Party4 Bool` is
    simulation-equivalent (`≈ₛ`) to the concrete CHS-03 tensor `tensorSample GHZ4`. -/
theorem ghzSample_equiv_tensorSample_GHZ4 :
    WeightedSamples.ghz Party4 Bool ≈ₛ tensorSample GHZ4 := by
  let h : Bool → Bit4 := fun b => (b, (b, (b, b)))
  have hinj : ∀ b b', h b = h b' → b = b' := fun b b' heq => (Prod.mk.inj heq).1
  have hsupp : ∀ t : Bit4, ofTensor4 GHZ4 t ≠ 0 → ∃ b, h b = t := by
    rintro ⟨b1, ⟨b2, ⟨b3, b4⟩⟩⟩ hne
    cases b1 <;> cases b2 <;> cases b3 <;> cases b4 <;> simp [ofTensor4, GHZ4] at hne
    · exact ⟨false, rfl⟩
    · exact ⟨true, rfl⟩
  constructor
  · refine isSimulatedBy_of_injective (h := h) hinj (fun b => by cases b <;> rfl)
      (fun t ht _ => hsupp t ht) ?_
    intro v b b' _ _ hr
    cases v <;> exact hr
  · classical
    refine isSimulatedBy_of_sum_fiber (fun _ : Bool => (1 : Int)) h id ?_ ?_ ?_
    · rintro ⟨b1, ⟨b2, ⟨b3, b4⟩⟩⟩
      cases b1 <;> cases b2 <;> cases b3 <;> cases b4 <;>
        simp [tensorSample, ofTensor4, GHZ4, sumInt, FinType.elems, listSumInt, h]
    · intro b _
      cases b <;> simp [WeightedSamples.ghz, sumInt, FinType.elems, listSumInt]
    · intro v b b' _ _ hr
      have hb : b = b' := hr
      subst hb
      exact (stdPart4 v).iseqv.refl _

/-- **Mutual simulation equivalence**: `(edgeWire p1 p2) ⊗ (edgeWire p3 p4)` is
    simulation-equivalent (`≈ₛ`) to the concrete CHS-03 tensor `tensorSample bell12_34`. -/
theorem bell12_34_wires_equiv_tensorSample :
    (WeightedSamples.edgeWire Party4.p1 Party4.p2).kron
      (WeightedSamples.edgeWire Party4.p3 Party4.p4) ≈ₛ tensorSample bell12_34 := by
  let h : Bool × Bool → Bit4 := fun ⟨a, b⟩ => (a, (a, (b, b)))
  have hinj : ∀ p q, h p = h q → p = q := by
    rintro ⟨a1, b1⟩ ⟨a2, b2⟩ heq
    have ha : a1 = a2 := (Prod.mk.inj heq).1
    have hb : b1 = b2 := (Prod.mk.inj (Prod.mk.inj (Prod.mk.inj heq).2).2).1
    exact Prod.ext ha hb
  have hsupp : ∀ t : Bit4, ofTensor4 bell12_34 t ≠ 0 → ∃ p, h p = t := by
    rintro ⟨b1, ⟨b2, ⟨b3, b4⟩⟩⟩ hne
    cases b1 <;> cases b2 <;> cases b3 <;> cases b4 <;> simp [ofTensor4, bell12_34] at hne
    · exact ⟨(false, false), rfl⟩
    · exact ⟨(false, true), rfl⟩
    · exact ⟨(true, false), rfl⟩
    · exact ⟨(true, true), rfl⟩
  constructor
  · refine isSimulatedBy_of_injective (h := h) hinj (fun ⟨a, b⟩ => by cases a <;> cases b <;> rfl)
      (fun t ht _ => hsupp t ht) ?_
    rintro v ⟨a1, b1⟩ ⟨a2, b2⟩ _ _ hr
    cases v with
    | p1 =>
      constructor
      · intro b hb; cases b <;> simp at hb; exact hr
      · intro b hb; cases b <;> simp at hb
    | p2 =>
      constructor
      · intro b hb; cases b <;> simp at hb; exact hr
      · intro b hb; cases b <;> simp at hb
    | p3 =>
      constructor
      · intro b hb; cases b <;> simp at hb
      · intro b hb; cases b <;> simp at hb; exact hr
    | p4 =>
      constructor
      · intro b hb; cases b <;> simp at hb
      · intro b hb; cases b <;> simp at hb; exact hr
  · classical
    refine isSimulatedBy_of_sum_fiber (fun _ : Bool × Bool => (1 : Int)) h id ?_ ?_ ?_
    · rintro ⟨b1, ⟨b2, ⟨b3, b4⟩⟩⟩
      cases b1 <;> cases b2 <;> cases b3 <;> cases b4 <;>
        simp [tensorSample, ofTensor4, bell12_34, sumInt, FinType.elems, listSumInt, h]
    · rintro ⟨a, b⟩ _
      cases a <;> cases b <;>
        simp [WeightedSamples.kron, kron, WeightedSamples.edgeWire, WeightedSamples.edge,
              WeightedSamples.push, WeightedSamples.ghz, sumInt, FinType.elems, listSumInt]
    · rintro v ⟨a1, b1⟩ ⟨a2, b2⟩ _ _ ⟨h1, h2⟩
      cases v with
      | p1 => exact h1 false rfl
      | p2 => exact h1 true rfl
      | p3 => exact h2 false rfl
      | p4 => exact h2 true rfl

/-- **Mutual simulation equivalence**: `w4Sample` on `Fin 4` is simulation-equivalent (`≈ₛ`)
    to the concrete CHS-03 tensor `tensorSample W4`. -/
theorem w4Sample_equiv_tensorSample_W4 :
    w4Sample ≈ₛ tensorSample W4 := by
  have hinj : ∀ i j : Fin 4, w4Index i = w4Index j → i = j := by
    intro i j heq
    rcases i with ⟨i, hi⟩; rcases j with ⟨j, hj⟩
    have hi4 : i = 0 ∨ i = 1 ∨ i = 2 ∨ i = 3 := by omega
    have hj4 : j = 0 ∨ j = 1 ∨ j = 2 ∨ j = 3 := by omega
    rcases hi4 with rfl | rfl | rfl | rfl <;>
    rcases hj4 with rfl | rfl | rfl | rfl <;>
    simp [w4Index] at heq ⊢
  have hsupp : ∀ t : Bit4, ofTensor4 W4 t ≠ 0 → ∃ i : Fin 4, w4Index i = t := by
    rintro ⟨b1, ⟨b2, ⟨b3, b4⟩⟩⟩ hne
    cases b1 <;> cases b2 <;> cases b3 <;> cases b4 <;> simp [ofTensor4, W4] at hne
    · exact ⟨⟨0, by omega⟩, rfl⟩
    · exact ⟨⟨1, by omega⟩, rfl⟩
    · exact ⟨⟨2, by omega⟩, rfl⟩
    · exact ⟨⟨3, by omega⟩, rfl⟩
  constructor
  · refine isSimulatedBy_of_injective (h := w4Index) hinj
      (fun ⟨i, hi⟩ => by
        have h4 : i = 0 ∨ i = 1 ∨ i = 2 ∨ i = 3 := by omega
        rcases h4 with rfl | rfl | rfl | rfl <;> rfl)
      (fun t ht _ => hsupp t ht) (fun _ _ _ _ _ hr => hr)
  · classical
    refine isSimulatedBy_of_sum_fiber (fun _ : Fin 4 => (1 : Int)) w4Index id ?_ ?_
      (fun _ _ _ _ _ hr => hr)
    · rintro ⟨b1, ⟨b2, ⟨b3, b4⟩⟩⟩
      cases b1 <;> cases b2 <;> cases b3 <;> cases b4 <;>
        simp [tensorSample, ofTensor4, W4, sumInt, FinType.elems, finElems, listSumInt, w4Index]
    · rintro ⟨i, hi⟩ _
      have h4 : i = 0 ∨ i = 1 ∨ i = 2 ∨ i = 3 := by omega
      rcases h4 with rfl | rfl | rfl | rfl <;>
        simp [w4Sample, sumInt, FinType.elems, finElems, listSumInt]

private noncomputable def propInd (P : Prop) : Int :=
  letI := Classical.propDecidable
  if P then 1 else 0

private theorem propInd_mul_and (P Q : Prop) :
    propInd (P ∧ Q) = propInd P * propInd Q := by
  classical
  unfold propInd
  by_cases hp : P <;> by_cases hq : Q <;> simp [hp, hq]

/-- Every 4-qubit image of a single Bell wire `edgeWire p1 p2` is 1-vs-3 biseparable
    on mode 3, hence annihilates Luque-Thibon's `H4`. -/
theorem image_edgeWire12_h4_zero (R : Bit4 → Int)
    (hR : images (WeightedSamples.edgeWire Party4.p1 Party4.p2).partitions
      (WeightedSamples.edgeWire Party4.p1 Party4.p2).weight id stdPart4 R) :
    H4 (toTensor4 R) = 0 := by
  classical
  rcases hR with ⟨E, hBox, rfl⟩
  rw [Partitions.push_id] at hBox
  rcases box_bit4_factorization _ hBox with ⟨A1, A2, A3, A4, _, _, h3ind, _, hfac⟩
  have hA3const : ∀ b s, A3 b s ↔ A3 b false := by
    intro b s
    apply h3ind b s false
    intro b' hb'
    cases b' <;> simp at hb'
  have hEval : ∀ b1 b2 b3 b4,
      fibreSum E (WeightedSamples.edgeWire Party4.p1 Party4.p2).weight (b1, (b2, (b3, b4))) =
        propInd (A3 b3 false) *
          (propInd (A1 b1 false) * propInd (A2 b2 false) * propInd (A4 b4 false) +
           propInd (A1 b1 true) * propInd (A2 b2 true) * propInd (A4 b4 true)) := by
    intro b1 b2 b3 b4
    unfold fibreSum WeightedSamples.edgeWire WeightedSamples.edge WeightedSamples.push
      WeightedSamples.ghz sumInt
    change (if E ((b1, (b2, (b3, b4))), false) then (1 : Int) else 0) +
           ((if E ((b1, (b2, (b3, b4))), true) then (1 : Int) else 0) + 0) = _
    have hf : (if E ((b1, (b2, (b3, b4))), false) then (1 : Int) else 0) =
        propInd (A1 b1 false) * propInd (A2 b2 false) * propInd (A3 b3 false) * propInd (A4 b4 false) := by
      have hiff := hfac b1 b2 b3 b4 false
      change propInd (E ((b1, (b2, (b3, b4))), false)) = _
      rw [propext hiff, propInd_mul_and, propInd_mul_and, propInd_mul_and]
      grind
    have ht : (if E ((b1, (b2, (b3, b4))), true) then (1 : Int) else 0) =
        propInd (A1 b1 true) * propInd (A2 b2 true) * propInd (A3 b3 false) * propInd (A4 b4 true) := by
      have hiff := hfac b1 b2 b3 b4 true
      change propInd (E ((b1, (b2, (b3, b4))), true)) = _
      rw [propext hiff, propext (hA3const b3 true), propInd_mul_and, propInd_mul_and, propInd_mul_and]
      grind
    rw [hf, ht]
    grind
  let Bfn (b1 b2 b4 : Bool) : Int :=
    propInd (A1 b1 false) * propInd (A2 b2 false) * propInd (A4 b4 false) +
    propInd (A1 b1 true) * propInd (A2 b2 true) * propInd (A4 b4 true)
  have hEq : toTensor4 (fibreSum E (WeightedSamples.edgeWire Party4.p1 Party4.p2).weight) =
      bisepMode3 (propInd (A3 false false)) (propInd (A3 true false))
        (Bfn false false false) (Bfn false false true)
        (Bfn false true false)  (Bfn false true true)
        (Bfn true false false)  (Bfn true false true)
        (Bfn true true false)   (Bfn true true true) := by
    dsimp [toTensor4, bisepMode3, Bfn]
    congr 1 <;> exact hEval _ _ _ _
  rw [hEq]
  exact h4_bisep_mode3_zero _ _ _ _ _ _ _ _ _ _

/-- Every 4-qubit image of `w4Sample` lies in the `GL_2^(⊗4)`-orbit of `W_4`, hence
    annihilates Luque-Thibon's `H4`. -/
theorem image_w4Sample_h4_zero (R : Bit4 → Int)
    (hR : images w4Sample.partitions w4Sample.weight id stdPart4 R) :
    H4 (toTensor4 R) = 0 := by
  classical
  rcases hR with ⟨E, hBox, rfl⟩
  rw [Partitions.push_id] at hBox
  rcases box_bit4_factorization _ hBox with ⟨A1, A2, A3, A4, h1ind, h2ind, h3ind, h4ind, hfac⟩
  let i0 : Fin 4 := ⟨0, by omega⟩
  let i1 : Fin 4 := ⟨1, by omega⟩
  let i2 : Fin 4 := ⟨2, by omega⟩
  let i3 : Fin 4 := ⟨3, by omega⟩
  let g1 : Mat2 := ⟨propInd (A1 false i0), propInd (A1 false i3), propInd (A1 true i0), propInd (A1 true i3)⟩
  let g2 : Mat2 := ⟨propInd (A2 false i0), propInd (A2 false i2), propInd (A2 true i0), propInd (A2 true i2)⟩
  let g3 : Mat2 := ⟨propInd (A3 false i0), propInd (A3 false i1), propInd (A3 true i0), propInd (A3 true i1)⟩
  let g4 : Mat2 := ⟨propInd (A4 false i1), propInd (A4 false i0), propInd (A4 true i1), propInd (A4 true i0)⟩
  have hA1_01 : ∀ b, A1 b i1 ↔ A1 b i0 := fun b => h1ind b i1 i0 rfl
  have hA1_02 : ∀ b, A1 b i2 ↔ A1 b i0 := fun b => h1ind b i2 i0 rfl
  have hA2_01 : ∀ b, A2 b i1 ↔ A2 b i0 := fun b => h2ind b i1 i0 rfl
  have hA2_03 : ∀ b, A2 b i3 ↔ A2 b i0 := fun b => h2ind b i3 i0 rfl
  have hA3_02 : ∀ b, A3 b i2 ↔ A3 b i0 := fun b => h3ind b i2 i0 rfl
  have hA3_03 : ∀ b, A3 b i3 ↔ A3 b i0 := fun b => h3ind b i3 i0 rfl
  have hA4_12 : ∀ b, A4 b i2 ↔ A4 b i1 := fun b => h4ind b i2 i1 rfl
  have hA4_13 : ∀ b, A4 b i3 ↔ A4 b i1 := fun b => h4ind b i3 i1 rfl
  have hTerm : ∀ b1 b2 b3 b4 i,
      (if E ((b1, (b2, (b3, b4))), i) then (1 : Int) else 0) =
        propInd (A1 b1 i) * propInd (A2 b2 i) * propInd (A3 b3 i) * propInd (A4 b4 i) := by
    intro b1 b2 b3 b4 i
    change propInd (E ((b1, (b2, (b3, b4))), i)) = _
    rw [propext (hfac b1 b2 b3 b4 i), propInd_mul_and, propInd_mul_and, propInd_mul_and]
    grind
  have hSum : ∀ b1 b2 b3 b4,
      fibreSum E w4Sample.weight (b1, (b2, (b3, b4))) =
        propInd (A1 b1 i0) * propInd (A2 b2 i0) * propInd (A3 b3 i0) * propInd (A4 b4 i0) +
        propInd (A1 b1 i0) * propInd (A2 b2 i0) * propInd (A3 b3 i1) * propInd (A4 b4 i1) +
        propInd (A1 b1 i0) * propInd (A2 b2 i2) * propInd (A3 b3 i0) * propInd (A4 b4 i1) +
        propInd (A1 b1 i3) * propInd (A2 b2 i0) * propInd (A3 b3 i0) * propInd (A4 b4 i1) := by
    intro b1 b2 b3 b4
    unfold fibreSum w4Sample sumInt
    change (if E ((b1, (b2, (b3, b4))), i0) then (1 : Int) else 0) +
           ((if E ((b1, (b2, (b3, b4))), i1) then (1 : Int) else 0) +
           ((if E ((b1, (b2, (b3, b4))), i2) then (1 : Int) else 0) +
           ((if E ((b1, (b2, (b3, b4))), i3) then (1 : Int) else 0) + 0))) = _
    rw [hTerm b1 b2 b3 b4 i0, hTerm b1 b2 b3 b4 i1, hTerm b1 b2 b3 b4 i2, hTerm b1 b2 b3 b4 i3,
        propext (hA1_01 b1), propext (hA1_02 b1),
        propext (hA2_01 b2), propext (hA2_03 b2),
        propext (hA3_02 b3), propext (hA3_03 b3),
        propext (hA4_12 b4), propext (hA4_13 b4)]
    grind
  have hEq : toTensor4 (fibreSum E w4Sample.weight) = actLocal4 g1 g2 g3 g4 W4 := by
    dsimp [toTensor4, actLocal4, actMode4, actMode3, actMode2, actMode1, W4, g1, g2, g3, g4]
    congr 1 <;> (rw [hSum]; grind)
  rw [hEq]
  exact h4_w4_orbit_zero g1 g2 g3 g4

/-- Every 4-qubit image of `GHZ_4(Fin 3)` (hence also `GHZ_4(Bool)`) is a sum of `≤ 3`
    rank-1 tensors, so all three quartic flattening invariants `L4, M4, N4` vanish identically. -/
theorem image_ghz4_fin3_quartics_zero (R : Bit4 → Int)
    (hR : images (WeightedSamples.ghz Party4 (Fin 3)).partitions
      (WeightedSamples.ghz Party4 (Fin 3)).weight id stdPart4 R) :
    L4 (toTensor4 R) = 0 ∧ M4 (toTensor4 R) = 0 ∧ N4 (toTensor4 R) = 0 := by
  classical
  rcases hR with ⟨E, hBox, rfl⟩
  rw [Partitions.push_id] at hBox
  rcases box_bit4_factorization _ hBox with ⟨A1, A2, A3, A4, _, _, _, _, hfac⟩
  let i0 : Fin 3 := ⟨0, by omega⟩
  let i1 : Fin 3 := ⟨1, by omega⟩
  let i2 : Fin 3 := ⟨2, by omega⟩
  have hTerm : ∀ b1 b2 b3 b4 i,
      (if E ((b1, (b2, (b3, b4))), i) then (1 : Int) else 0) =
        propInd (A1 b1 i) * propInd (A2 b2 i) * propInd (A3 b3 i) * propInd (A4 b4 i) := by
    intro b1 b2 b3 b4 i
    change propInd (E ((b1, (b2, (b3, b4))), i)) = _
    rw [propext (hfac b1 b2 b3 b4 i), propInd_mul_and, propInd_mul_and, propInd_mul_and]
    grind
  have hSum : ∀ b1 b2 b3 b4,
      fibreSum E (WeightedSamples.ghz Party4 (Fin 3)).weight (b1, (b2, (b3, b4))) =
        propInd (A1 b1 i0) * propInd (A2 b2 i0) * propInd (A3 b3 i0) * propInd (A4 b4 i0) +
        propInd (A1 b1 i1) * propInd (A2 b2 i1) * propInd (A3 b3 i1) * propInd (A4 b4 i1) +
        propInd (A1 b1 i2) * propInd (A2 b2 i2) * propInd (A3 b3 i2) * propInd (A4 b4 i2) := by
    intro b1 b2 b3 b4
    unfold fibreSum WeightedSamples.ghz sumInt
    change (if E ((b1, (b2, (b3, b4))), i0) then (1 : Int) else 0) +
           ((if E ((b1, (b2, (b3, b4))), i1) then (1 : Int) else 0) +
           ((if E ((b1, (b2, (b3, b4))), i2) then (1 : Int) else 0) + 0)) = _
    rw [hTerm b1 b2 b3 b4 i0, hTerm b1 b2 b3 b4 i1, hTerm b1 b2 b3 b4 i2]
    grind
  have hEq : toTensor4 (fibreSum E (WeightedSamples.ghz Party4 (Fin 3)).weight) =
      rank3T4
        (propInd (A1 false i0)) (propInd (A1 true i0))
        (propInd (A2 false i0)) (propInd (A2 true i0))
        (propInd (A3 false i0)) (propInd (A3 true i0))
        (propInd (A4 false i0)) (propInd (A4 true i0))
        (propInd (A1 false i1)) (propInd (A1 true i1))
        (propInd (A2 false i1)) (propInd (A2 true i1))
        (propInd (A3 false i1)) (propInd (A3 true i1))
        (propInd (A4 false i1)) (propInd (A4 true i1))
        (propInd (A1 false i2)) (propInd (A1 true i2))
        (propInd (A2 false i2)) (propInd (A2 true i2))
        (propInd (A3 false i2)) (propInd (A3 true i2))
        (propInd (A4 false i2)) (propInd (A4 true i2)) := by
    dsimp [toTensor4, rank3T4, addT4, rank1T4]
    congr 1 <;> exact hSum _ _ _ _
  rw [hEq]
  exact ⟨l4_rank3_zero _ _ _ _ _ _ _ _ _ _ _ _ _ _ _ _ _ _ _ _ _ _ _ _,
         m4_rank3_zero _ _ _ _ _ _ _ _ _ _ _ _ _ _ _ _ _ _ _ _ _ _ _ _,
         n4_rank3_zero _ _ _ _ _ _ _ _ _ _ _ _ _ _ _ _ _ _ _ _ _ _ _ _⟩

theorem image_ghz4_quartics_zero (R : Bit4 → Int)
    (hR : images (WeightedSamples.ghz Party4 Bool).partitions
      (WeightedSamples.ghz Party4 Bool).weight id stdPart4 R) :
    L4 (toTensor4 R) = 0 ∧ M4 (toTensor4 R) = 0 ∧ N4 (toTensor4 R) = 0 := by
  let e : Bool → Fin 3 := fun b => if b then ⟨1, by omega⟩ else ⟨0, by omega⟩
  have hinj : ∀ a b, e a = e b → a = b := by
    intro a b h
    cases a <;> cases b <;> simp [e] at h ⊢
  have hSim : WeightedSamples.ghz Party4 Bool ≲ WeightedSamples.ghz Party4 (Fin 3) := by
    have hp := push_ghz_le_of_inj Party4.p1 id e hinj
    simpa [WeightedSamples.push, Partitions.push_id] using hp
  exact image_ghz4_fin3_quartics_zero R (hSim id stdPart4 R hR)

/-- Every 4-qubit image of `Bell_{12} ⊗ Bell_{34}` factors strictly as `bisep12_34 A B`,
    so `L4(R) = 0`, its `(12)|(34)` corner minor `a0000*a1111 - a0011*a1100` vanishes,
    and `H4(R) = 2 * det2 A * det2 B` is always even. -/
theorem image_bell12_34_bisep_obstructions (R : Bit4 → Int)
    (hR : images ((WeightedSamples.edgeWire Party4.p1 Party4.p2).kron
        (WeightedSamples.edgeWire Party4.p3 Party4.p4)).partitions
      ((WeightedSamples.edgeWire Party4.p1 Party4.p2).kron
        (WeightedSamples.edgeWire Party4.p3 Party4.p4)).weight id stdPart4 R) :
    ∃ A B : Mat2, toTensor4 R = bisep12_34 A B ∧
      L4 (toTensor4 R) = 0 ∧
      H4 (toTensor4 R) = 2 * det2 A * det2 B ∧
      (toTensor4 R).a0000 * (toTensor4 R).a1111 = (toTensor4 R).a0011 * (toTensor4 R).a1100 := by
  classical
  rcases hR with ⟨E, hBox, rfl⟩
  rw [Partitions.push_id] at hBox
  rcases box_bit4_factorization _ hBox with ⟨A1, A2, A3, A4, h1ind, h2ind, h3ind, h4ind, hfac⟩
  have hA1 : ∀ b s t, A1 b (s, t) ↔ A1 b (s, false) := by
    intro b s t
    apply h1ind b (s, t) (s, false)
    exact ⟨fun b' hb' => by cases b' <;> simp at hb'; rfl,
           fun b' hb' => by cases b' <;> simp at hb'⟩
  have hA2 : ∀ b s t, A2 b (s, t) ↔ A2 b (s, false) := by
    intro b s t
    apply h2ind b (s, t) (s, false)
    exact ⟨fun b' hb' => by cases b' <;> simp at hb'; rfl,
           fun b' hb' => by cases b' <;> simp at hb'⟩
  have hA3 : ∀ b s t, A3 b (s, t) ↔ A3 b (false, t) := by
    intro b s t
    apply h3ind b (s, t) (false, t)
    exact ⟨fun b' hb' => by cases b' <;> simp at hb',
           fun b' hb' => by cases b' <;> simp at hb'; rfl⟩
  have hA4 : ∀ b s t, A4 b (s, t) ↔ A4 b (false, t) := by
    intro b s t
    apply h4ind b (s, t) (false, t)
    exact ⟨fun b' hb' => by cases b' <;> simp at hb',
           fun b' hb' => by cases b' <;> simp at hb'; rfl⟩
  let Afn (b1 b2 : Bool) : Int :=
    propInd (A1 b1 (false, false)) * propInd (A2 b2 (false, false)) +
    propInd (A1 b1 (true, false)) * propInd (A2 b2 (true, false))
  let Bfn (b3 b4 : Bool) : Int :=
    propInd (A3 b3 (false, false)) * propInd (A4 b4 (false, false)) +
    propInd (A3 b3 (false, true)) * propInd (A4 b4 (false, true))
  let A : Mat2 := ⟨Afn false false, Afn false true, Afn true false, Afn true true⟩
  let B : Mat2 := ⟨Bfn false false, Bfn false true, Bfn true false, Bfn true true⟩
  have hTerm : ∀ b1 b2 b3 b4 s t,
      (if E ((b1, (b2, (b3, b4))), (s, t)) then (1 : Int) else 0) =
        (propInd (A1 b1 (s, false)) * propInd (A2 b2 (s, false))) *
        (propInd (A3 b3 (false, t)) * propInd (A4 b4 (false, t))) := by
    intro b1 b2 b3 b4 s t
    change propInd (E ((b1, (b2, (b3, b4))), (s, t))) = _
    rw [propext (hfac b1 b2 b3 b4 (s, t)),
        propext (hA1 b1 s t), propext (hA2 b2 s t), propext (hA3 b3 s t), propext (hA4 b4 s t),
        propInd_mul_and, propInd_mul_and, propInd_mul_and]
    grind
  have hSum : ∀ b1 b2 b3 b4,
      fibreSum E ((WeightedSamples.edgeWire Party4.p1 Party4.p2).kron
        (WeightedSamples.edgeWire Party4.p3 Party4.p4)).weight (b1, (b2, (b3, b4))) =
        Afn b1 b2 * Bfn b3 b4 := by
    intro b1 b2 b3 b4
    unfold fibreSum WeightedSamples.kron kron WeightedSamples.edgeWire WeightedSamples.edge
      WeightedSamples.push WeightedSamples.ghz sumInt
    change (if E ((b1, (b2, (b3, b4))), (false, false)) then (1 : Int) else 0) +
           ((if E ((b1, (b2, (b3, b4))), (false, true)) then (1 : Int) else 0) +
           ((if E ((b1, (b2, (b3, b4))), (true, false)) then (1 : Int) else 0) +
           ((if E ((b1, (b2, (b3, b4))), (true, true)) then (1 : Int) else 0) + 0))) = _
    rw [hTerm b1 b2 b3 b4 false false, hTerm b1 b2 b3 b4 false true,
        hTerm b1 b2 b3 b4 true false, hTerm b1 b2 b3 b4 true true]
    dsimp [Afn, Bfn]
    grind
  have hEq : toTensor4 (fibreSum E ((WeightedSamples.edgeWire Party4.p1 Party4.p2).kron
        (WeightedSamples.edgeWire Party4.p3 Party4.p4)).weight) = bisep12_34 A B := by
    dsimp [toTensor4, bisep12_34, A, B]
    congr 1 <;> exact hSum _ _ _ _
  refine ⟨A, B, hEq, ?_, ?_, ?_⟩
  · rw [hEq]; exact l4_bisep12_34_zero A B
  · rw [hEq]; exact h4_bisep12_34_formula A B
  · rw [hEq]; dsimp [bisep12_34]; grind

/-! ### Strict Non-Simulation Certificates in `WeightedSamples Party4` -/

private theorem toTensor4_ofTensor4 (T : Tensor4) : toTensor4 (ofTensor4 T) = T := by
  cases T; rfl

/-- Strict separation: `GHZ_4` CANNOT be simulated by a single Bell wire `edgeWire p1 p2`
    (certified by `H4(GHZ_4) = 1 ≠ 0`). -/
theorem not_ghz4_sim_edgeWire12 :
    ¬ (WeightedSamples.ghz Party4 Bool ≲ WeightedSamples.edgeWire Party4.p1 Party4.p2) := by
  intro hSim
  have hImg : images (WeightedSamples.edgeWire Party4.p1 Party4.p2).partitions
      (WeightedSamples.edgeWire Party4.p1 Party4.p2).weight id stdPart4 (ofTensor4 GHZ4) :=
    hSim id stdPart4 _ (ghzSample_equiv_tensorSample_GHZ4.2 id stdPart4 _ (tensor_in_own_images GHZ4))
  have h0 := image_edgeWire12_h4_zero _ hImg
  rw [toTensor4_ofTensor4] at h0
  exact absurd h0 (by decide)

/-- Strict separation: `GHZ_4` CANNOT be simulated by `w4Sample`
    (certified by `H4(GHZ_4) = 1` vs `H4(GL_2^(⊗4) · W_4) = 0`). -/
theorem not_ghz4_sim_w4Sample :
    ¬ (WeightedSamples.ghz Party4 Bool ≲ w4Sample) := by
  intro hSim
  have hImg := hSim id stdPart4 _
    (ghzSample_equiv_tensorSample_GHZ4.2 id stdPart4 _ (tensor_in_own_images GHZ4))
  have h0 := image_w4Sample_h4_zero _ hImg
  rw [toTensor4_ofTensor4] at h0
  exact absurd h0 (by decide)

/-- Strict separation: `Bell_{12} ⊗ Bell_{34}` CANNOT be simulated by `w4Sample`
    (certified by `H4(Bell_{12} ⊗ Bell_{34}) = 2 ≠ 0`). -/
theorem not_bell12_34_sim_w4Sample :
    ¬ ((WeightedSamples.edgeWire Party4.p1 Party4.p2).kron
        (WeightedSamples.edgeWire Party4.p3 Party4.p4) ≲ w4Sample) := by
  intro hSim
  have hImg := hSim id stdPart4 _
    (bell12_34_wires_equiv_tensorSample.2 id stdPart4 _ (tensor_in_own_images bell12_34))
  have h0 := image_w4Sample_h4_zero _ hImg
  rw [toTensor4_ofTensor4] at h0
  exact absurd h0 (by decide)

/-- Strict separation: `Bell_{12} ⊗ Bell_{34}` CANNOT be simulated by `GHZ_4(Fin 3)`
    (certified by CHS-03's quartic secant-3 obstruction `M4(Bell_{12} ⊗ Bell_{34}) = 1 ≠ 0`). -/
theorem not_bell12_34_sim_ghz4_fin3 :
    ¬ ((WeightedSamples.edgeWire Party4.p1 Party4.p2).kron
        (WeightedSamples.edgeWire Party4.p3 Party4.p4) ≲ WeightedSamples.ghz Party4 (Fin 3)) := by
  intro hSim
  have hImg := hSim id stdPart4 _
    (bell12_34_wires_equiv_tensorSample.2 id stdPart4 _ (tensor_in_own_images bell12_34))
  have h0 := (image_ghz4_fin3_quartics_zero _ hImg).2.1
  rw [toTensor4_ofTensor4] at h0
  exact absurd h0 (by decide)

/-- Strict separation: `Bell_{12} ⊗ Bell_{34}` CANNOT be simulated by `GHZ_4`. -/
theorem not_bell12_34_sim_ghz4 :
    ¬ ((WeightedSamples.edgeWire Party4.p1 Party4.p2).kron
        (WeightedSamples.edgeWire Party4.p3 Party4.p4) ≲ WeightedSamples.ghz Party4 Bool) := by
  intro hSim
  have hImg := hSim id stdPart4 _
    (bell12_34_wires_equiv_tensorSample.2 id stdPart4 _ (tensor_in_own_images bell12_34))
  have h0 := (image_ghz4_quartics_zero _ hImg).2.1
  rw [toTensor4_ofTensor4] at h0
  exact absurd h0 (by decide)

/-- Strict separation: `GHZ_4` CANNOT be simulated by `Bell_{12} ⊗ Bell_{34}`
    (certified simultaneously by the `(12)|(34)` rank-1 minor and `H4` parity).
    Combined with `not_bell12_34_sim_ghz4`, `GHZ_4` and `Bell_{12} ⊗ Bell_{34}` are
    **strictly incomparable** in `WeightedSamples Party4`! -/
theorem not_ghz4_sim_bell12_34 :
    ¬ (WeightedSamples.ghz Party4 Bool ≲
        (WeightedSamples.edgeWire Party4.p1 Party4.p2).kron
          (WeightedSamples.edgeWire Party4.p3 Party4.p4)) := by
  intro hSim
  have hImg := hSim id stdPart4 _
    (ghzSample_equiv_tensorSample_GHZ4.2 id stdPart4 _ (tensor_in_own_images GHZ4))
  rcases image_bell12_34_bisep_obstructions _ hImg with ⟨_, _, _, _, _, hMinor⟩
  rw [toTensor4_ofTensor4] at hMinor
  exact absurd hMinor (by decide)

/-- Strict separation: `Bell_{13} ⊗ Bell_{24}` CANNOT be simulated by `Bell_{12} ⊗ Bell_{34}`
    (certified by `L4(Bell_{13} ⊗ Bell_{24}) = 1 ≠ 0` vs `L4(bisep12_34) = 0`). -/
theorem not_bell13_24_sim_bell12_34 :
    ¬ (tensorSample bell13_24 ≲
        (WeightedSamples.edgeWire Party4.p1 Party4.p2).kron
          (WeightedSamples.edgeWire Party4.p3 Party4.p4)) := by
  intro hSim
  have hImg := hSim id stdPart4 _ (tensor_in_own_images bell13_24)
  rcases image_bell12_34_bisep_obstructions _ hImg with ⟨_, _, _, hL0, _, _⟩
  rw [toTensor4_ofTensor4] at hL0
  exact absurd hL0 (by decide)

/-- Strict separation: CHS-03's rank-4 witness `witnessT4` CANNOT be simulated by `GHZ_4(Fin 3)`
    (certified by `L4(witnessT4) = -1 ≠ 0`). -/
theorem not_witnessT4_sim_ghz4_fin3 :
    ¬ (tensorSample witnessT4 ≲ WeightedSamples.ghz Party4 (Fin 3)) := by
  intro hSim
  have hImg := hSim id stdPart4 _ (tensor_in_own_images witnessT4)
  have h0 := (image_ghz4_fin3_quartics_zero _ hImg).1
  rw [toTensor4_ofTensor4] at h0
  exact absurd h0 (by decide)

/-- Strict separation: `witnessT4` CANNOT be simulated by `Bell_{12} ⊗ Bell_{34}`
    (certified by `L4(witnessT4) = -1 ≠ 0`). -/
theorem not_witnessT4_sim_bell12_34 :
    ¬ (tensorSample witnessT4 ≲
        (WeightedSamples.edgeWire Party4.p1 Party4.p2).kron
          (WeightedSamples.edgeWire Party4.p3 Party4.p4)) := by
  intro hSim
  have hImg := hSim id stdPart4 _ (tensor_in_own_images witnessT4)
  rcases image_bell12_34_bisep_obstructions _ hImg with ⟨_, _, _, hL0, _, _⟩
  rw [toTensor4_ofTensor4] at hL0
  exact absurd hL0 (by decide)

/-- Strict separation: `witnessT4` CANNOT be simulated by `w4Sample`
    (certified by `H4(witnessT4) = -1 ≠ 0`). -/
theorem not_witnessT4_sim_w4Sample :
    ¬ (tensorSample witnessT4 ≲ w4Sample) := by
  intro hSim
  have hImg := hSim id stdPart4 _ (tensor_in_own_images witnessT4)
  have h0 := image_w4Sample_h4_zero _ hImg
  rw [toTensor4_ofTensor4] at h0
  exact absurd h0 (by decide)

/-! ### Exact Canonical Mass Values, Tight Invariant Height Inequalities, & Farey Snap Bridge -/

theorem canonical_states_totalMass :
    totalMass (WeightedSamples.ghz Party4 Bool).weight = 2 ∧
    totalMass ((WeightedSamples.edgeWire Party4.p1 Party4.p2).kron
      (WeightedSamples.edgeWire Party4.p3 Party4.p4)).weight = 4 ∧
    totalMass w4Sample.weight = 4 ∧
    totalMass (tensorSample witnessT4).weight = 8 := by
  decide

private theorem totalMass_ofTensor4_eq (T : Tensor4) :
    totalMass (ofTensor4 T) =
      T.a0000.natAbs + T.a0001.natAbs + T.a0010.natAbs + T.a0011.natAbs +
      T.a0100.natAbs + T.a0101.natAbs + T.a0110.natAbs + T.a0111.natAbs +
      T.a1000.natAbs + T.a1001.natAbs + T.a1010.natAbs + T.a1011.natAbs +
      T.a1100.natAbs + T.a1101.natAbs + T.a1110.natAbs + T.a1111.natAbs := by
  simp [totalMass, sumNat, FinType.elems, listSumNat, ofTensor4]
  omega

private theorem four_mul_le_add_sq (a b : Nat) : 4 * (a * b) ≤ (a + b) * (a + b) := by
  by_cases hab : a ≤ b
  · have hd : b = a + (b - a) := (Nat.add_sub_of_le hab).symm
    generalize b - a = d at hd
    subst hd
    have hexp : (a + (a + d)) * (a + (a + d)) = 4 * (a * (a + d)) + d * d := by grind
    omega
  · have hba : b ≤ a := by omega
    have hd : a = b + (a - b) := (Nat.add_sub_of_le hba).symm
    generalize a - b = d at hd
    subst hd
    have hexp : ((b + d) + b) * ((b + d) + b) = 4 * ((b + d) * b) + d * d := by grind
    omega

private theorem sum_sq_le_sq_sum_8 (s0 s1 s2 s3 s4 s5 s6 s7 : Nat) :
    s0 * s0 + s1 * s1 + s2 * s2 + s3 * s3 + s4 * s4 + s5 * s5 + s6 * s6 + s7 * s7 ≤
      (s0 + s1 + s2 + s3 + s4 + s5 + s6 + s7) * (s0 + s1 + s2 + s3 + s4 + s5 + s6 + s7) := by
  have h2 : ∀ x y : Nat, x * x + y * y ≤ (x + y) * (x + y) := by
    intro x y
    rw [Nat.add_mul, Nat.mul_add, Nat.mul_add]; omega
  have ha := h2 s0 s1
  have hb := h2 (s0 + s1) s2
  have hc := h2 (s0 + s1 + s2) s3
  have hd := h2 (s0 + s1 + s2 + s3) s4
  have he := h2 (s0 + s1 + s2 + s3 + s4) s5
  have hf := h2 (s0 + s1 + s2 + s3 + s4 + s5) s6
  have hg := h2 (s0 + s1 + s2 + s3 + s4 + s5 + s6) s7
  omega

/-- **Exact tight mass bound on `H4`**:
    any 4-qubit tensor `T` with `MassBound (ofTensor4 T) B` satisfies
    `4 * |H4(T)| ≤ B^2` (tight on `GHZ_4` where `B = 2, |H4| = 1, 4*1 = 2^2`). -/
theorem h4_height_le_mass_sq (T : Tensor4) {B : Nat} (hB : MassBound (ofTensor4 T) B) :
    4 * (H4 T).natAbs ≤ B * B := by
  have hTri : (H4 T).natAbs ≤
      T.a0000.natAbs * T.a1111.natAbs + T.a0001.natAbs * T.a1110.natAbs +
      T.a0010.natAbs * T.a1101.natAbs + T.a0011.natAbs * T.a1100.natAbs +
      T.a0100.natAbs * T.a1011.natAbs + T.a0101.natAbs * T.a1010.natAbs +
      T.a0110.natAbs * T.a1001.natAbs + T.a0111.natAbs * T.a1000.natAbs := by
    have hsub : ∀ x y : Int, (x - y).natAbs ≤ x.natAbs + y.natAbs := by intro x y; omega
    have hadd : ∀ x y : Int, (x + y).natAbs ≤ x.natAbs + y.natAbs := Int.natAbs_add_le
    unfold H4
    have h1 := hsub (T.a0000 * T.a1111 - T.a0001 * T.a1110 - T.a0010 * T.a1101 +
      T.a0011 * T.a1100 - T.a0100 * T.a1011 + T.a0101 * T.a1010 + T.a0110 * T.a1001)
      (T.a0111 * T.a1000)
    have h2 := hadd (T.a0000 * T.a1111 - T.a0001 * T.a1110 - T.a0010 * T.a1101 +
      T.a0011 * T.a1100 - T.a0100 * T.a1011 + T.a0101 * T.a1010) (T.a0110 * T.a1001)
    have h3 := hadd (T.a0000 * T.a1111 - T.a0001 * T.a1110 - T.a0010 * T.a1101 +
      T.a0011 * T.a1100 - T.a0100 * T.a1011) (T.a0101 * T.a1010)
    have h4 := hsub (T.a0000 * T.a1111 - T.a0001 * T.a1110 - T.a0010 * T.a1101 +
      T.a0011 * T.a1100) (T.a0100 * T.a1011)
    have h5 := hadd (T.a0000 * T.a1111 - T.a0001 * T.a1110 - T.a0010 * T.a1101) (T.a0011 * T.a1100)
    have h6 := hsub (T.a0000 * T.a1111 - T.a0001 * T.a1110) (T.a0010 * T.a1101)
    have h7 := hsub (T.a0000 * T.a1111) (T.a0001 * T.a1110)
    simp only [Int.natAbs_mul] at h1 h2 h3 h4 h5 h6 h7
    omega
  have hp0 := four_mul_le_add_sq T.a0000.natAbs T.a1111.natAbs
  have hp1 := four_mul_le_add_sq T.a0001.natAbs T.a1110.natAbs
  have hp2 := four_mul_le_add_sq T.a0010.natAbs T.a1101.natAbs
  have hp3 := four_mul_le_add_sq T.a0011.natAbs T.a1100.natAbs
  have hp4 := four_mul_le_add_sq T.a0100.natAbs T.a1011.natAbs
  have hp5 := four_mul_le_add_sq T.a0101.natAbs T.a1010.natAbs
  have hp6 := four_mul_le_add_sq T.a0110.natAbs T.a1001.natAbs
  have hp7 := four_mul_le_add_sq T.a0111.natAbs T.a1000.natAbs
  have hsq := sum_sq_le_sq_sum_8
    (T.a0000.natAbs + T.a1111.natAbs) (T.a0001.natAbs + T.a1110.natAbs)
    (T.a0010.natAbs + T.a1101.natAbs) (T.a0011.natAbs + T.a1100.natAbs)
    (T.a0100.natAbs + T.a1011.natAbs) (T.a0101.natAbs + T.a1010.natAbs)
    (T.a0110.natAbs + T.a1001.natAbs) (T.a0111.natAbs + T.a1000.natAbs)
  have hM : (T.a0000.natAbs + T.a1111.natAbs) + (T.a0001.natAbs + T.a1110.natAbs) +
      (T.a0010.natAbs + T.a1101.natAbs) + (T.a0011.natAbs + T.a1100.natAbs) +
      (T.a0100.natAbs + T.a1011.natAbs) + (T.a0101.natAbs + T.a1010.natAbs) +
      (T.a0110.natAbs + T.a1001.natAbs) + (T.a0111.natAbs + T.a1000.natAbs) ≤ B := by
    unfold MassBound at hB
    rw [totalMass_ofTensor4_eq] at hB
    omega
  have hMB : _ * _ ≤ B * B := Nat.mul_le_mul hM hM
  omega

private def rowMass (v : Vec4) : Nat :=
  v.x0.natAbs + v.x1.natAbs + v.x2.natAbs + v.x3.natAbs

private theorem det3_natAbs_le (a00 a01 a02 a10 a11 a12 a20 a21 a22 : Int) :
    (det3 a00 a01 a02 a10 a11 a12 a20 a21 a22).natAbs ≤
      (a00.natAbs + a01.natAbs + a02.natAbs) *
      (a10.natAbs + a11.natAbs + a12.natAbs) *
      (a20.natAbs + a21.natAbs + a22.natAbs) := by
  have hsub : ∀ x y : Int, (x - y).natAbs ≤ x.natAbs + y.natAbs := by intro x y; omega
  have hadd : ∀ x y : Int, (x + y).natAbs ≤ x.natAbs + y.natAbs := Int.natAbs_add_le
  unfold det3
  have h1 := hadd (a00 * (a11 * a22 - a12 * a21) - a01 * (a10 * a22 - a12 * a20))
                  (a02 * (a10 * a21 - a11 * a20))
  have h2 := hsub (a00 * (a11 * a22 - a12 * a21)) (a01 * (a10 * a22 - a12 * a20))
  have hm0 : (a00 * (a11 * a22 - a12 * a21)).natAbs ≤
      a00.natAbs * (a11.natAbs * a22.natAbs + a12.natAbs * a21.natAbs) := by
    rw [Int.natAbs_mul]
    exact Nat.mul_le_mul_left _ (by have := hsub (a11 * a22) (a12 * a21); simp only [Int.natAbs_mul] at this; exact this)
  have hm1 : (a01 * (a10 * a22 - a12 * a20)).natAbs ≤
      a01.natAbs * (a10.natAbs * a22.natAbs + a12.natAbs * a20.natAbs) := by
    rw [Int.natAbs_mul]
    exact Nat.mul_le_mul_left _ (by have := hsub (a10 * a22) (a12 * a20); simp only [Int.natAbs_mul] at this; exact this)
  have hm2 : (a02 * (a10 * a21 - a11 * a20)).natAbs ≤
      a02.natAbs * (a10.natAbs * a21.natAbs + a11.natAbs * a20.natAbs) := by
    rw [Int.natAbs_mul]
    exact Nat.mul_le_mul_left _ (by have := hsub (a10 * a21) (a11 * a20); simp only [Int.natAbs_mul] at this; exact this)
  let R1 := a10.natAbs + a11.natAbs + a12.natAbs
  let R2 := a20.natAbs + a21.natAbs + a22.natAbs
  have hb0 : a11.natAbs * a22.natAbs + a12.natAbs * a21.natAbs ≤ R1 * R2 := by
    dsimp [R1, R2]; rw [Nat.add_mul, Nat.add_mul, Nat.mul_add, Nat.mul_add, Nat.mul_add, Nat.mul_add, Nat.mul_add, Nat.mul_add]; omega
  have hb1 : a10.natAbs * a22.natAbs + a12.natAbs * a20.natAbs ≤ R1 * R2 := by
    dsimp [R1, R2]; rw [Nat.add_mul, Nat.add_mul, Nat.mul_add, Nat.mul_add, Nat.mul_add, Nat.mul_add, Nat.mul_add, Nat.mul_add]; omega
  have hb2 : a10.natAbs * a21.natAbs + a11.natAbs * a20.natAbs ≤ R1 * R2 := by
    dsimp [R1, R2]; rw [Nat.add_mul, Nat.add_mul, Nat.mul_add, Nat.mul_add, Nat.mul_add, Nat.mul_add, Nat.mul_add, Nat.mul_add]; omega
  have hc0 := Nat.le_trans hm0 (Nat.mul_le_mul_left a00.natAbs hb0)
  have hc1 := Nat.le_trans hm1 (Nat.mul_le_mul_left a01.natAbs hb1)
  have hc2 := Nat.le_trans hm2 (Nat.mul_le_mul_left a02.natAbs hb2)
  have hsum : a00.natAbs * (R1 * R2) + a01.natAbs * (R1 * R2) + a02.natAbs * (R1 * R2) =
      (a00.natAbs + a01.natAbs + a02.natAbs) * R1 * R2 := by grind
  change _ ≤ (a00.natAbs + a01.natAbs + a02.natAbs) * R1 * R2
  omega

private theorem det4_natAbs_le_rowMass_prod (M : Mat4) :
    (det4 M).natAbs ≤ rowMass M.r0 * rowMass M.r1 * rowMass M.r2 * rowMass M.r3 := by
  have hsub : ∀ x y : Int, (x - y).natAbs ≤ x.natAbs + y.natAbs := by intro x y; omega
  have hadd : ∀ x y : Int, (x + y).natAbs ≤ x.natAbs + y.natAbs := Int.natAbs_add_le
  unfold det4
  have h1 := hsub
    (M.r0.x0 * det3 M.r1.x1 M.r1.x2 M.r1.x3 M.r2.x1 M.r2.x2 M.r2.x3 M.r3.x1 M.r3.x2 M.r3.x3
     - M.r0.x1 * det3 M.r1.x0 M.r1.x2 M.r1.x3 M.r2.x0 M.r2.x2 M.r2.x3 M.r3.x0 M.r3.x2 M.r3.x3
     + M.r0.x2 * det3 M.r1.x0 M.r1.x1 M.r1.x3 M.r2.x0 M.r2.x1 M.r2.x3 M.r3.x0 M.r3.x1 M.r3.x3)
    (M.r0.x3 * det3 M.r1.x0 M.r1.x1 M.r1.x2 M.r2.x0 M.r2.x1 M.r2.x2 M.r3.x0 M.r3.x1 M.r3.x2)
  have h2 := hadd
    (M.r0.x0 * det3 M.r1.x1 M.r1.x2 M.r1.x3 M.r2.x1 M.r2.x2 M.r2.x3 M.r3.x1 M.r3.x2 M.r3.x3
     - M.r0.x1 * det3 M.r1.x0 M.r1.x2 M.r1.x3 M.r2.x0 M.r2.x2 M.r2.x3 M.r3.x0 M.r3.x2 M.r3.x3)
    (M.r0.x2 * det3 M.r1.x0 M.r1.x1 M.r1.x3 M.r2.x0 M.r2.x1 M.r2.x3 M.r3.x0 M.r3.x1 M.r3.x3)
  have h3 := hsub
    (M.r0.x0 * det3 M.r1.x1 M.r1.x2 M.r1.x3 M.r2.x1 M.r2.x2 M.r2.x3 M.r3.x1 M.r3.x2 M.r3.x3)
    (M.r0.x1 * det3 M.r1.x0 M.r1.x2 M.r1.x3 M.r2.x0 M.r2.x2 M.r2.x3 M.r3.x0 M.r3.x2 M.r3.x3)
  let P := rowMass M.r1 * rowMass M.r2 * rowMass M.r3
  have hd0 : (det3 M.r1.x1 M.r1.x2 M.r1.x3 M.r2.x1 M.r2.x2 M.r2.x3 M.r3.x1 M.r3.x2 M.r3.x3).natAbs ≤ P := by
    exact Nat.le_trans (det3_natAbs_le _ _ _ _ _ _ _ _ _)
      (Nat.mul_le_mul (Nat.mul_le_mul (by unfold rowMass; omega) (by unfold rowMass; omega)) (by unfold rowMass; omega))
  have hd1 : (det3 M.r1.x0 M.r1.x2 M.r1.x3 M.r2.x0 M.r2.x2 M.r2.x3 M.r3.x0 M.r3.x2 M.r3.x3).natAbs ≤ P := by
    exact Nat.le_trans (det3_natAbs_le _ _ _ _ _ _ _ _ _)
      (Nat.mul_le_mul (Nat.mul_le_mul (by unfold rowMass; omega) (by unfold rowMass; omega)) (by unfold rowMass; omega))
  have hd2 : (det3 M.r1.x0 M.r1.x1 M.r1.x3 M.r2.x0 M.r2.x1 M.r2.x3 M.r3.x0 M.r3.x1 M.r3.x3).natAbs ≤ P := by
    exact Nat.le_trans (det3_natAbs_le _ _ _ _ _ _ _ _ _)
      (Nat.mul_le_mul (Nat.mul_le_mul (by unfold rowMass; omega) (by unfold rowMass; omega)) (by unfold rowMass; omega))
  have hd3 : (det3 M.r1.x0 M.r1.x1 M.r1.x2 M.r2.x0 M.r2.x1 M.r2.x2 M.r3.x0 M.r3.x1 M.r3.x2).natAbs ≤ P := by
    exact Nat.le_trans (det3_natAbs_le _ _ _ _ _ _ _ _ _)
      (Nat.mul_le_mul (Nat.mul_le_mul (by unfold rowMass; omega) (by unfold rowMass; omega)) (by unfold rowMass; omega))
  have hc0 := Nat.mul_le_mul_left M.r0.x0.natAbs hd0
  have hc1 := Nat.mul_le_mul_left M.r0.x1.natAbs hd1
  have hc2 := Nat.mul_le_mul_left M.r0.x2.natAbs hd2
  have hc3 := Nat.mul_le_mul_left M.r0.x3.natAbs hd3
  simp only [Int.natAbs_mul] at h1 h2 h3
  have hsum : M.r0.x0.natAbs * P + M.r0.x1.natAbs * P + M.r0.x2.natAbs * P + M.r0.x3.natAbs * P =
      rowMass M.r0 * rowMass M.r1 * rowMass M.r2 * rowMass M.r3 := by
    dsimp [rowMass, P]; grind
  omega

private theorem amgm4_nat (a b c d : Nat) :
    256 * (a * b * c * d) ≤ (a + b + c + d) * (a + b + c + d) * (a + b + c + d) * (a + b + c + d) := by
  have h1 := four_mul_le_add_sq a b
  have h2 := four_mul_le_add_sq c d
  have h3 := four_mul_le_add_sq (a + b) (c + d)
  have h12 : (4 * (a * b)) * (4 * (c * d)) ≤ ((a + b) * (a + b)) * ((c + d) * (c + d)) :=
    Nat.mul_le_mul h1 h2
  have h3sq : (4 * ((a + b) * (c + d))) * (4 * ((a + b) * (c + d))) ≤
      (((a + b) + (c + d)) * ((a + b) + (c + d))) * (((a + b) + (c + d)) * ((a + b) + (c + d))) :=
    Nat.mul_le_mul h3 h3
  have hL : 256 * (a * b * c * d) = 16 * ((4 * (a * b)) * (4 * (c * d))) := by grind
  have hM : 16 * (((a + b) * (a + b)) * ((c + d) * (c + d))) =
      (4 * ((a + b) * (c + d))) * (4 * ((a + b) * (c + d))) := by grind
  have hR : (((a + b) + (c + d)) * ((a + b) + (c + d))) * (((a + b) + (c + d)) * ((a + b) + (c + d))) =
      (a + b + c + d) * (a + b + c + d) * (a + b + c + d) * (a + b + c + d) := by grind
  have hstep1 := Nat.mul_le_mul_left 16 h12
  rw [← hL, hM] at hstep1
  rw [hR] at h3sq
  exact Nat.le_trans hstep1 h3sq

private theorem det4_height_le_mass_pow4 (M : Mat4) {B : Nat}
    (hsum : rowMass M.r0 + rowMass M.r1 + rowMass M.r2 + rowMass M.r3 ≤ B) :
    256 * (det4 M).natAbs ≤ B * B * B * B := by
  have h1 := Nat.mul_le_mul_left 256 (det4_natAbs_le_rowMass_prod M)
  have h2 := amgm4_nat (rowMass M.r0) (rowMass M.r1) (rowMass M.r2) (rowMass M.r3)
  have h3 := Nat.mul_le_mul (Nat.mul_le_mul (Nat.mul_le_mul hsum hsum) hsum) hsum
  exact Nat.le_trans h1 (Nat.le_trans h2 h3)

/-- **Exact tight mass bound on `L4`**: `256 * |L4(T)| ≤ B^4`
    (exact equality on `Bell_{13} ⊗ Bell_{24}` where `B = 4, |L4| = 1, 256*1 = 4^4`). -/
theorem l4_height_le_mass_pow4 (T : Tensor4) {B : Nat} (hB : MassBound (ofTensor4 T) B) :
    256 * (L4 T).natAbs ≤ B * B * B * B := by
  apply det4_height_le_mass_pow4 (flat12_34 T)
  unfold MassBound at hB
  rw [totalMass_ofTensor4_eq] at hB
  dsimp [flat12_34, rowMass]
  omega

/-- **Exact tight mass bound on `M4`**: `256 * |M4(T)| ≤ B^4`
    (exact equality on `Bell_{12} ⊗ Bell_{34}` where `B = 4, |M4| = 1`). -/
theorem m4_height_le_mass_pow4 (T : Tensor4) {B : Nat} (hB : MassBound (ofTensor4 T) B) :
    256 * (M4 T).natAbs ≤ B * B * B * B := by
  apply det4_height_le_mass_pow4 (flat13_24 T)
  unfold MassBound at hB
  rw [totalMass_ofTensor4_eq] at hB
  dsimp [flat13_24, rowMass]
  omega

/-- **Exact tight mass bound on `N4`**: `256 * |N4(T)| ≤ B^4`
    (exact equality on `Bell_{14} ⊗ Bell_{23}` where `B = 4, |N4| = 1`). -/
theorem n4_height_le_mass_pow4 (T : Tensor4) {B : Nat} (hB : MassBound (ofTensor4 T) B) :
    256 * (N4 T).natAbs ≤ B * B * B * B := by
  apply det4_height_le_mass_pow4 (flat14_23 T)
  unfold MassBound at hB
  rw [totalMass_ofTensor4_eq] at hB
  dsimp [flat14_23, rowMass]
  omega

/-- Exact Farey denominator gap (synced with CHS-03). -/
theorem farey_distinct_gap (p1 q1 p2 q2 : Int) (hNe : p1 * q2 ≠ p2 * q1) :
    (p1 * q2 - p2 * q1).natAbs ≥ 1 := by
  have hDiff : p1 * q2 - p2 * q1 ≠ 0 := by omega
  have hNat : (p1 * q2 - p2 * q1).natAbs ≠ 0 := fun h0 => hDiff (Int.natAbs_eq_zero.mp h0)
  omega

/-- Unique bounded-denominator Farey snapping soundness (synced with CHS-03). -/
theorem farey_unique_snap_within_half_gap (x D p1 q1 p2 q2 Q : Int)
    (hD : D > 0) (hq1 : q1 > 0) (hq2 : q2 > 0) (hQ : q2 ≤ Q)
    (hNe : p1 * q2 ≠ p2 * q1)
    (hClose1 : 2 * Q * (x * q1 - p1 * D).natAbs < D) :
    (x * q1 - p1 * D).natAbs * q2 < (x * q2 - p2 * D).natAbs * q1 := by
  have hGap : (p1 * q2 - p2 * q1).natAbs ≥ 1 := farey_distinct_gap p1 q1 p2 q2 hNe
  have hId : (p1 * q2 - p2 * q1) * D =
      (x * q2 - p2 * D) * q1 - (x * q1 - p1 * D) * q2 := by grind
  have hProd : 2 * q2 * ((x * q1 - p1 * D).natAbs : Int) ≤
      2 * Q * ((x * q1 - p1 * D).natAbs : Int) := by
    have hNonneg : (0 : Int) ≤ ((x * q1 - p1 * D).natAbs : Int) := Int.natCast_nonneg _
    have h2 : 2 * q2 ≤ 2 * Q := by omega
    exact Int.mul_le_mul_of_nonneg_right h2 hNonneg
  have hLtD : 2 * q2 * ((x * q1 - p1 * D).natAbs : Int) < D := by omega
  have hTri : ((p1 * q2 - p2 * q1).natAbs : Int) * D ≤
      ((x * q2 - p2 * D).natAbs : Int) * q1 + ((x * q1 - p1 * D).natAbs : Int) * q2 := by
    have hAbsEq : (((p1 * q2 - p2 * q1) * D).natAbs : Int) =
        ((p1 * q2 - p2 * q1).natAbs : Int) * D := by
      rw [Int.natAbs_mul]; have hDn : (D.natAbs : Int) = D := Int.natAbs_of_nonneg (by omega)
      push_cast; rw [hDn]
    have h1 : (((x * q2 - p2 * D) * q1).natAbs : Int) =
        ((x * q2 - p2 * D).natAbs : Int) * q1 := by
      rw [Int.natAbs_mul]; have hq1n : (q1.natAbs : Int) = q1 := Int.natAbs_of_nonneg (by omega)
      push_cast; rw [hq1n]
    have h2 : (((x * q1 - p1 * D) * q2).natAbs : Int) =
        ((x * q1 - p1 * D).natAbs : Int) * q2 := by
      rw [Int.natAbs_mul]; have hq2n : (q2.natAbs : Int) = q2 := Int.natAbs_of_nonneg (by omega)
      push_cast; rw [hq2n]
    have hSub : ∀ a b : Int, ((a - b).natAbs : Int) ≤ (a.natAbs : Int) + (b.natAbs : Int) := by
      intro a b; omega
    have hT := hSub ((x * q2 - p2 * D) * q1) ((x * q1 - p1 * D) * q2)
    rw [← hId, hAbsEq, h1, h2] at hT
    exact hT
  have hGeD : D ≤ ((p1 * q2 - p2 * q1).natAbs : Int) * D := by
    have h1 : (1 : Int) ≤ ((p1 * q2 - p2 * q1).natAbs : Int) := by omega
    simpa using Int.mul_le_mul_of_nonneg_right h1 (by omega : (0 : Int) ≤ D)
  have hComm : 2 * q2 * ((x * q1 - p1 * D).natAbs : Int) =
      2 * (((x * q1 - p1 * D).natAbs : Int) * q2) := by grind
  omega

/-- **LogMassLE → Kronecker-Power Farey Snapping Theorem**:
    If `S` satisfies `MassBound S.weight B`, then for the `n`-th Kronecker power
    `S.kronPow n`, any positive rational target `p1 / q1` whose denominator is bounded by
    `totalMass (S.kronPow n).weight` (e.g., a normalized weight or invariant ratio with
    `q1 ≤ totalMass (S.kronPow n).weight ≤ B^n`) is uniquely snapped among all rationals
    with denominator `≤ Q` whenever the integer-scaled observation `x / D` has error
    `≤ err / D` with `2 * Q * B^n * err < D` (i.e., `ε < 1 / (2 * Q * B^n)`). -/
theorem mass_kronPow_farey_snap_sound {V : Type} (S : WeightedSamples V) {B n : Nat}
    (hB : MassBound S.weight B)
    (x D p1 q1 p2 q2 Q err : Int)
    (hD : D > 0) (hq1 : q1 > 0) (hq2 : q2 > 0) (hQ : q2 ≤ Q) (herr : err ≥ 0)
    (hDenom : q1 ≤ (totalMass (S.kronPow n).weight : Int))
    (hNe : p1 * q2 ≠ p2 * q1)
    (hErr : ((x * q1 - p1 * D).natAbs : Int) ≤ q1 * err)
    (hThresh : 2 * Q * ((B ^ n : Nat) : Int) * err < D) :
    (x * q1 - p1 * D).natAbs * q2 < (x * q2 - p2 * D).natAbs * q1 := by
  have hPow : totalMass (S.kronPow n).weight ≤ B ^ n := massBound_kronPow S hB n
  have hq1Le : q1 ≤ ((B ^ n : Nat) : Int) := by omega
  have hQnonneg : (0 : Int) ≤ 2 * Q := by omega
  have hq1Err : q1 * err ≤ ((B ^ n : Nat) : Int) * err :=
    Int.mul_le_mul_of_nonneg_right hq1Le herr
  have hMul : 2 * Q * ((x * q1 - p1 * D).natAbs : Int) ≤
      2 * Q * (((B ^ n : Nat) : Int) * err) :=
    Int.mul_le_mul_of_nonneg_left (Int.le_trans hErr hq1Err) hQnonneg
  have hAssoc : 2 * Q * (((B ^ n : Nat) : Int) * err) =
      2 * Q * ((B ^ n : Nat) : Int) * err := by grind
  have hClose : 2 * Q * ((x * q1 - p1 * D).natAbs : Int) < D := by omega
  exact farey_unique_snap_within_half_gap x D p1 q1 p2 q2 Q hD hq1 hq2 hQ hNe hClose

end CHS04
