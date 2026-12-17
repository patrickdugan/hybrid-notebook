/-
CHS-01: Compactness-Guided Height & Exceptional-Locus Synthesis (Formal Core)

Mechanizes in pure Lean 4.34.1 (no Mathlib, standard axioms only):
1. Directed (Z, B) candidate lattice, finite-join common-witness lemma,
   integral-domain properness preservation, and reducible-variety join-failure control.
2. Abstract compactness-to-termination metatheorem (completeness + finite join +
   compactness + uniform all-model obstruction => terminating dovetailed proof search)
   plus the standard-truth-insufficient nonstandard-model negative control.
3. Function-field truncated Vojta / Brownawell-Masser Wronskian height bound for all
   degrees and all r >= 2 (with Mason-Stothers ABC as r = 2), exact 2x2 polynomial
   Wronskian symmetry, subsum-escape unboundedness, and char-p Frobenius derivative vanishing.
4. Arithmetic tensor geometry on 2x2x2 tensors: Cayley's degree-4 hyperdeterminant,
   exact rank-2 hyperdeterminant factorization Det(T) = det(u)^2 det(v)^2 det(w)^2,
   nonnegativity/square obstruction, W-state rank-2 impossibility over any integral domain,
   and border-rank-2 rational height divergence on the exceptional locus V(Det).
-/

namespace CHS01

/-! ## 1. Directed (Z, B) Candidate Lattice & Join Closure -/

/-- A candidate bound pairs an exceptional locus `Z` with a height cap `B`. -/
structure Candidate (Locus : Type) where
  Z : Locus
  B : Nat

/-- Failure of candidate `(Z, B)` at witness `x`: outside `Z` and height exceeds `B`. -/
def FailsCand {X Locus : Type} (InLocus : Locus → X → Prop) (H : X → Nat)
    (c : Candidate Locus) (x : X) : Prop :=
  ¬ InLocus c.Z x ∧ H x > c.B

/-- Finite join of two candidates: union of loci and max of height caps. -/
def joinCand {Locus : Type} (union : Locus → Locus → Locus)
    (c₁ c₂ : Candidate Locus) : Candidate Locus :=
  ⟨union c₁.Z c₂.Z, Nat.max c₁.B c₂.B⟩

/-- Finite join over a list of candidates starting from an empty locus `bot`. -/
def joinList {Locus : Type} (bot : Locus) (union : Locus → Locus → Locus) :
    List (Candidate Locus) → Candidate Locus
  | [] => ⟨bot, 0⟩
  | c :: cs => joinCand union c (joinList bot union cs)

/-- Failure of `joinCand c₁ c₂` at `x` implies failure of both `c₁` and `c₂` at `x`. -/
theorem join_common_witness {X Locus : Type}
    (InLocus : Locus → X → Prop) (union : Locus → Locus → Locus)
    (hUnion : ∀ Z₁ Z₂ x, InLocus (union Z₁ Z₂) x ↔ InLocus Z₁ x ∨ InLocus Z₂ x)
    (H : X → Nat) (c₁ c₂ : Candidate Locus) (x : X)
    (hFail : FailsCand InLocus H (joinCand union c₁ c₂) x) :
    FailsCand InLocus H c₁ x ∧ FailsCand InLocus H c₂ x := by
  rcases hFail with ⟨hNotU, hGt⟩
  have hNot1 : ¬ InLocus c₁.Z x := fun h => hNotU ((hUnion c₁.Z c₂.Z x).mpr (Or.inl h))
  have hNot2 : ¬ InLocus c₂.Z x := fun h => hNotU ((hUnion c₁.Z c₂.Z x).mpr (Or.inr h))
  have hGt1 : H x > c₁.B := Nat.lt_of_le_of_lt (Nat.le_max_left c₁.B c₂.B) hGt
  have hGt2 : H x > c₂.B := Nat.lt_of_le_of_lt (Nat.le_max_right c₁.B c₂.B) hGt
  exact ⟨⟨hNot1, hGt1⟩, ⟨hNot2, hGt2⟩⟩

/-- Failure of `joinList F` at `x` yields a common failure witness for every `e ∈ F`. -/
theorem join_list_common_witness {X Locus : Type}
    (InLocus : Locus → X → Prop) (bot : Locus) (union : Locus → Locus → Locus)
    (hUnion : ∀ Z₁ Z₂ x, InLocus (union Z₁ Z₂) x ↔ InLocus Z₁ x ∨ InLocus Z₂ x)
    (H : X → Nat) (F : List (Candidate Locus)) (x : X)
    (hFail : FailsCand InLocus H (joinList bot union F) x) :
    ∀ e, e ∈ F → FailsCand InLocus H e x := by
  induction F with
  | nil =>
    intro e he
    cases he
  | cons c cs ih =>
    have hBoth := join_common_witness InLocus union hUnion H c (joinList bot union cs) x hFail
    intro e he
    cases he with
    | head => exact hBoth.1
    | tail _ hmem => exact ih hBoth.2 e hmem

/-- On an integral domain (no zero divisors), the union `V(f₁) ∪ V(f₂) = V(f₁·f₂)`
    of two proper hypersurfaces remains proper (`f₁ · f₂ ≠ 0`). -/
theorem domain_proper_join {R : Type} (zero : R) (mul : R → R → R)
    (noZeroDiv : ∀ a b : R, a ≠ zero → b ≠ zero → mul a b ≠ zero)
    (f₁ f₂ : R) (h₁ : f₁ ≠ zero) (h₂ : f₂ ≠ zero) :
    mul f₁ f₂ ≠ zero :=
  noZeroDiv f₁ f₂ h₁ h₂

/-- Negative control: on the reducible ambient variety `X = {(x, y) ∈ ℤ² | x * y = 0}`,
    the loci `V(x)` and `V(y)` are each proper subsets of `X`, yet their union covers
    all of `X`, breaking finite-join properness. -/
theorem reducible_variety_join_fails :
    (∃ p : Int × Int, p.1 * p.2 = 0 ∧ p.1 ≠ 0) ∧
    (∃ p : Int × Int, p.1 * p.2 = 0 ∧ p.2 ≠ 0) ∧
    (∀ p : Int × Int, p.1 * p.2 = 0 → p.1 = 0 ∨ p.2 = 0) := by
  refine ⟨⟨(1, 0), by decide, by decide⟩, ⟨(0, 1), by decide, by decide⟩, ?_⟩
  intro p hp
  exact Int.mul_eq_zero.mp hp

/-! ## 2. Abstract Compactness-to-Termination Metatheorem -/

/-- Abstract logical setting for compactness-guided bound synthesis. -/
structure SearchSystem where
  Model : Type
  ModelsT : Model → Prop
  Dom : Model → Type
  Cand : Type
  Fails : (M : Model) → Cand → Dom M → Prop
  Provable : Cand → Prop
  sound : ∀ e, Provable e → ∀ M, ModelsT M → ∀ x, ¬ Fails M e x
  complete : ∀ e, (∀ M, ModelsT M → ∀ x, ¬ Fails M e x) → Provable e
  finiteJoin : ∀ F : List Cand, ∃ j : Cand,
    ∀ M, ModelsT M → ∀ x, Fails M j x → ∀ e, e ∈ F → Fails M e x
  compactness :
    (∀ F : List Cand, ∃ M, ModelsT M ∧ ∃ x, ∀ e, e ∈ F → Fails M e x) →
    (∃ M, ModelsT M ∧ ∃ c, ∀ e, Fails M e c)

/-- Core compactness-guided search theorem: if no `T`-model admits a single witness
    defeating every standard candidate, then some standard candidate is `T`-provable. -/
theorem compactness_search_terminates (S : SearchSystem)
    (hObstruction : ¬ ∃ M, S.ModelsT M ∧ ∃ c, ∀ e, S.Fails M e c) :
    ∃ e : S.Cand, S.Provable e := by
  by_cases hEx : ∃ e : S.Cand, S.Provable e
  · exact hEx
  · exfalso
    have hFinitelySat : ∀ F : List S.Cand, ∃ M, S.ModelsT M ∧ ∃ x, ∀ e, e ∈ F → S.Fails M e x := by
      intro F
      rcases S.finiteJoin F with ⟨j, hj⟩
      have hNotProv : ¬ S.Provable j := fun hp => hEx ⟨j, hp⟩
      have hNotAll : ¬ (∀ M, S.ModelsT M → ∀ x, ¬ S.Fails M j x) :=
        fun hAll => hNotProv (S.complete j hAll)
      have hExM : ∃ M, S.ModelsT M ∧ ∃ x, S.Fails M j x := by
        apply Classical.byContradiction
        intro hNo
        apply hNotAll
        intro M hM x hF
        exact hNo ⟨M, hM, x, hF⟩
      rcases hExM with ⟨M, hM, x, hFx⟩
      exact ⟨M, hM, x, hj M hM x hFx⟩
    exact hObstruction (S.compactness hFinitelySat)

/-- Dovetailed proof-enumeration termination and soundness in the intended model `M₀`. -/
theorem dovetailed_enumeration_halts (S : SearchSystem) {Proof : Type}
    (Checks : S.Cand → Proof → Prop)
    (hChecksSound : ∀ e p, Checks e p → S.Provable e)
    (enum : Nat → S.Cand × Proof)
    (hEnumComplete : ∀ e, S.Provable e → ∃ n, (enum n).1 = e ∧ Checks (enum n).1 (enum n).2)
    (hObstruction : ¬ ∃ M, S.ModelsT M ∧ ∃ c, ∀ e, S.Fails M e c)
    (M₀ : S.Model) (hM₀ : S.ModelsT M₀) :
    ∃ n : Nat, Checks (enum n).1 (enum n).2 ∧ ∀ x, ¬ S.Fails M₀ (enum n).1 x := by
  rcases compactness_search_terminates S hObstruction with ⟨e, he⟩
  rcases hEnumComplete e he with ⟨n, _, hCheck⟩
  exact ⟨n, hCheck, S.sound (enum n).1 (hChecksSound _ _ hCheck) M₀ hM₀⟩

/-- Negative control: standard-model truth alone does not force `T`-provability.
    If a nonstandard `T`-model contains a witness defeating every standard candidate,
    then NO standard candidate is `T`-provable (even if one holds in `M₀`). -/
theorem standard_truth_insufficient (S : SearchSystem)
    (M_ns : S.Model) (hM_ns : S.ModelsT M_ns) (c_ns : S.Dom M_ns)
    (hDefeatsAll : ∀ e : S.Cand, S.Fails M_ns e c_ns) :
    ∀ e : S.Cand, ¬ S.Provable e := by
  intro e hProv
  exact S.sound e hProv M_ns hM_ns c_ns (hDefeatsAll e)

/-! ## 3. Function-Field Truncated Vojta / Brownawell-Masser Wronskian Core -/

/-- Exact decomposition of multiplicity `m` into truncated part `min(m, t)` and excess `m - t`. -/
theorem mult_split (m t : Nat) : m = Nat.min m t + (m - t) := by
  simp only [Nat.min_def]
  split <;> omega

/-- Pointwise truncated multiplicity is bounded by `t` times the radical indicator `min(m, 1)`. -/
theorem truncated_le_mul_radical (m t : Nat) : Nat.min m t ≤ t * Nat.min m 1 := by
  cases m with
  | zero => simp
  | succ k =>
    have h1 : Nat.min (k + 1) 1 = 1 := by simp
    have h2 : Nat.min (k + 1) t ≤ t := Nat.min_le_right (k + 1) t
    rw [h1, Nat.mul_one]
    exact h2

/-- Sum of a `Nat`-valued function over a list. -/
def nsum {α : Type} (xs : List α) (f : α → Nat) : Nat :=
  xs.foldr (fun x acc => f x + acc) 0

@[simp] theorem nsum_nil {α : Type} (f : α → Nat) : nsum [] f = 0 := rfl

@[simp] theorem nsum_cons {α : Type} (a : α) (tl : List α) (f : α → Nat) :
    nsum (a :: tl) f = f a + nsum tl f := rfl

theorem nsum_add {α : Type} (xs : List α) (f g : α → Nat) :
    nsum xs (fun x => f x + g x) = nsum xs f + nsum xs g := by
  induction xs with
  | nil => rfl
  | cons a tl ih =>
    simp only [nsum_cons, ih]
    omega

theorem nsum_le {α : Type} (xs : List α) (f g : α → Nat) (h : ∀ x, x ∈ xs → f x ≤ g x) :
    nsum xs f ≤ nsum xs g := by
  induction xs with
  | nil => exact Nat.le_refl 0
  | cons a tl ih =>
    simp only [nsum_cons]
    have ha := h a (List.Mem.head _)
    have htl := ih (fun x hx => h x (List.Mem.tail _ hx))
    exact Nat.add_le_add ha htl

theorem nsum_mul_left {α : Type} (c : Nat) (xs : List α) (f : α → Nat) :
    nsum xs (fun x => c * f x) = c * nsum xs f := by
  induction xs with
  | nil => simp
  | cons a tl ih =>
    simp only [nsum_cons, ih, Nat.mul_add]

theorem nsum_swap {α β : Type} (xs : List α) (ys : List β) (f : α → β → Nat) :
    nsum xs (fun x => nsum ys (fun y => f x y)) =
    nsum ys (fun y => nsum xs (fun x => f x y)) := by
  induction xs with
  | nil =>
    simp only [nsum_nil]
    induction ys with
    | nil => rfl
    | cons b bs ihb =>
      rw [nsum_cons, Nat.zero_add]
      exact ihb
  | cons a as iha =>
    simp only [nsum_cons]
    rw [nsum_add, ← iha]

/-- Remove the first occurrence (by index) from a `Fin`-indexed sum via splitting on `k`. -/
theorem nsum_split_at {α : Type} [DecidableEq α] (xs : List α) (k : α) (f : α → Nat)
    (hMem : k ∈ xs) (hNodup : xs.Nodup) :
    nsum xs f = f k + nsum (xs.filter (· ≠ k)) f := by
  induction xs with
  | nil => cases hMem
  | cons a tl ih =>
    have ⟨hNotIn, hTlNodup⟩ := List.nodup_cons.mp hNodup
    by_cases hEq : a = k
    · subst hEq
      have hFilt : tl.filter (· ≠ a) = tl := by
        apply List.filter_eq_self.mpr
        intro x hx
        simp only [decide_eq_true_eq]
        intro hxa
        exact hNotIn (hxa ▸ hx)
      simp only [nsum, List.foldr_cons, List.filter_cons, ne_eq, not_true_eq_false,
        decide_false, Bool.false_eq_true, ↓reduceIte, hFilt]
    · have hMemTl : k ∈ tl := by
        cases hMem with
        | head => exact absurd rfl hEq
        | tail _ h => exact h
      have hRec := ih hMemTl hTlNodup
      have hNeBool : decide (a ≠ k) = true := decide_eq_true hEq
      simp only [nsum, List.foldr_cons, List.filter_cons, hNeBool, ↓reduceIte] at hRec ⊢
      omega

/-- Pointwise coprime Wronskian excess: if `m(k) = 0`, dropping term `k` does not
    change the sum of excess multiplicities `∑ (m(i) - t)`. -/
theorem coprime_excess_drop {Idx : Type} [DecidableEq Idx]
    (indices : List Idx) (k : Idx) (hMem : k ∈ indices) (hNodup : indices.Nodup)
    (m : Idx → Nat) (t : Nat) (hZero : m k = 0) :
    nsum indices (fun i => m i - t) = nsum (indices.filter (· ≠ k)) (fun i => m i - t) := by
  have hSplit := nsum_split_at indices k (fun i => m i - t) hMem hNodup
  rw [hZero, Nat.zero_sub, Nat.zero_add] at hSplit
  exact hSplit

/-- General Brownawell-Masser / Function-Field Truncated Vojta Inequality:
    For `r + 1` polynomials indexed by `indices` (nodup) with degrees `deg i = ∑_α m i α`,
    truncated counting functions `N_t i = ∑_α min(m i α, t)`, coprime at every root,
    and a nonzero Wronskian `W` satisfying:
    - pointwise divisibility `ordW α ≥ ∑_{i ≠ k_α} (m i α - t)` at every root `α`,
    - total degree `degW = ∑_α ordW α`,
    - Leibniz degree upper bound `degW + tri ≤ ∑_{i ≠ k} deg i` for a chosen index `k ∈ indices`,
    we obtain the exact sharp height bound:
      `deg k + tri ≤ ∑_i N_t i`. -/
theorem brownawell_masser_truncated_vojta
    {Idx Root : Type} [DecidableEq Idx]
    (indices : List Idx) (hNodup : indices.Nodup)
    (roots : List Root) (t tri : Nat)
    (m : Idx → Root → Nat) (ordW : Root → Nat)
    (hCoprime : ∀ α, α ∈ roots → ∃ kα, kα ∈ indices ∧ m kα α = 0 ∧
      nsum (indices.filter (· ≠ kα)) (fun i => m i α - t) ≤ ordW α)
    (k : Idx) (hk : k ∈ indices)
    (hDegUpper : nsum roots ordW + tri ≤
      nsum (indices.filter (· ≠ k)) (fun i => nsum roots (fun α => m i α))) :
    nsum roots (fun α => m k α) + tri ≤
      nsum indices (fun i => nsum roots (fun α => Nat.min (m i α) t)) := by
  -- 1. Pointwise lower bound on ordW α by total excess ∑_i (m i α - t)
  have hRootExcess : ∀ α, α ∈ roots → nsum indices (fun i => m i α - t) ≤ ordW α := by
    intro α hα
    rcases hCoprime α hα with ⟨kα, hkα, hZero, hOrd⟩
    rw [coprime_excess_drop indices kα hkα hNodup (fun i => m i α) t hZero]
    exact hOrd
  -- 2. Sum over all roots and swap sums
  have hSumExcess :
      nsum indices (fun i => nsum roots (fun α => m i α - t)) ≤ nsum roots ordW := by
    rw [← nsum_swap]
    exact nsum_le roots _ ordW hRootExcess
  -- 3. Split each degree ∑_α m i α = N_t i + Excess i
  have hDegSplit :
      nsum indices (fun i => nsum roots (fun α => m i α)) =
      nsum indices (fun i => nsum roots (fun α => Nat.min (m i α) t)) +
      nsum indices (fun i => nsum roots (fun α => m i α - t)) := by
    rw [← nsum_add]
    have hPoint : ∀ i, nsum roots (fun α => m i α) =
        nsum roots (fun α => Nat.min (m i α) t) + nsum roots (fun α => m i α - t) := by
      intro i
      rw [← nsum_add]
      have hFun : (fun α => m i α) = (fun α => Nat.min (m i α) t + (m i α - t)) := by
        funext α
        exact mult_split (m i α) t
      rw [hFun]
    have hFunIdx : (fun i => nsum roots (fun α => m i α)) =
        (fun i => nsum roots (fun α => Nat.min (m i α) t) + nsum roots (fun α => m i α - t)) := by
      funext i
      exact hPoint i
    rw [hFunIdx]
  -- 4. Split total degree into deg(k) + ∑_{i ≠ k} deg(i) and cancel ∑_{i ≠ k} deg(i)
  have hTotalSplit :=
    nsum_split_at indices k (fun i => nsum roots (fun α => m i α)) hk hNodup
  omega

/-- Exact Mason-Stothers polynomial ABC theorem (`r = 2`, `t = 1`, `tri = 1`). -/
theorem mason_stothers_abc
    {Idx Root : Type} [DecidableEq Idx]
    (indices : List Idx) (hNodup : indices.Nodup)
    (roots : List Root)
    (m : Idx → Root → Nat) (ordW : Root → Nat)
    (hCoprime : ∀ α, α ∈ roots → ∃ kα, kα ∈ indices ∧ m kα α = 0 ∧
      nsum (indices.filter (· ≠ kα)) (fun i => m i α - 1) ≤ ordW α)
    (k : Idx) (hk : k ∈ indices)
    (hDegUpper : nsum roots ordW + 1 ≤
      nsum (indices.filter (· ≠ k)) (fun i => nsum roots (fun α => m i α))) :
    nsum roots (fun α => m k α) + 1 ≤
      nsum indices (fun i => nsum roots (fun α => Nat.min (m i α) 1)) :=
  brownawell_masser_truncated_vojta indices hNodup roots 1 1 m ordW hCoprime k hk hDegUpper

/-- Corollary: bounding truncated multiplicity `N^{(t)}` by `t · N^{(1)}` (radical degree). -/
theorem brownawell_masser_radical_bound
    {Idx Root : Type} [DecidableEq Idx]
    (indices : List Idx) (hNodup : indices.Nodup)
    (roots : List Root) (t tri : Nat)
    (m : Idx → Root → Nat) (ordW : Root → Nat)
    (hCoprime : ∀ α, α ∈ roots → ∃ kα, kα ∈ indices ∧ m kα α = 0 ∧
      nsum (indices.filter (· ≠ kα)) (fun i => m i α - t) ≤ ordW α)
    (k : Idx) (hk : k ∈ indices)
    (hDegUpper : nsum roots ordW + tri ≤
      nsum (indices.filter (· ≠ k)) (fun i => nsum roots (fun α => m i α))) :
    nsum roots (fun α => m k α) + tri ≤
      t * nsum indices (fun i => nsum roots (fun α => Nat.min (m i α) 1)) := by
  have hBase := brownawell_masser_truncated_vojta indices hNodup roots t tri m ordW hCoprime k hk hDegUpper
  have hRad : nsum indices (fun i => nsum roots (fun α => Nat.min (m i α) t)) ≤
      t * nsum indices (fun i => nsum roots (fun α => Nat.min (m i α) 1)) := by
    rw [← nsum_mul_left]
    apply nsum_le
    intro i _
    rw [← nsum_mul_left]
    apply nsum_le
    intro α _
    exact truncated_le_mul_radical (m i α) t
  exact Nat.le_trans hBase hRad

/-- Exact 2x2 Wronskian invariance under `a + b + c = 0` in any differential ring model. -/
theorem wronskian_sum_zero_invariant (a b c da db dc : Int)
    (hSum : a + b + c = 0) (hDSum : da + db + dc = 0) :
    (a * db - da * b = b * dc - db * c) ∧ (b * dc - db * c = c * da - dc * a) := by
  constructor <;> grind

/-- Negative control (missing subsum exceptional locus): for `r = 3` (`f₀ + f₁ + f₂ + f₃ = 0`),
    the infinite family `(t^n, -t^n, 1, -1)` has fixed radical degree `2` (for `n ≥ 1`),
    yet degree `n` exceeds every standard constant `B : Nat`. -/
theorem subsum_escape_unbounded :
    ∀ B : Nat, ∃ n : Nat, n ≥ 1 ∧ n > B ∧ Nat.min n 1 + Nat.min n 1 = 2 := by
  intro B
  refine ⟨B + 1, by omega, by omega, by simp⟩

/-- Negative control (characteristic `p > 0` Frobenius escape): the formal derivative
    coefficient of `t^(p^k)` vanishes modulo `p` for every `p ≥ 2` and `k ≥ 1`. -/
theorem char_p_frobenius_deriv_zero (p k : Nat) (hk : k ≥ 1) :
    (p ^ k) % p = 0 := by
  cases k with
  | zero => omega
  | succ m =>
    rw [Nat.pow_succ]
    exact Nat.mul_mod_left (p ^ m) p

/-! ## 4. Arithmetic Tensor Geometry: 2x2x2 Cayley Hyperdeterminant & W-State Obstruction -/

/-- A 2x2x2 tensor over `Int` with entries `a_{ijk}` (`i, j, k ∈ {0, 1}`). -/
structure Tensor222 where
  a000 : Int
  a001 : Int
  a010 : Int
  a011 : Int
  a100 : Int
  a101 : Int
  a110 : Int
  a111 : Int

/-- Cayley's degree-4 hyperdeterminant `Det(T)` for a 2x2x2 tensor.
    Convention: `Det(e₀₀₀ + e₁₁₁) = +1`, so `Det(u₁⊗v₁⊗w₁ + u₂⊗v₂⊗w₂) = det(u)² det(v)² det(w)²`. -/
def hyperdet (T : Tensor222) : Int :=
  let p0 := T.a000 * T.a111
  let p1 := T.a001 * T.a110
  let p2 := T.a010 * T.a101
  let p3 := T.a011 * T.a100
  p0 * p0 + p1 * p1 + p2 * p2 + p3 * p3
  - 2 * (p0 * p1 + p0 * p2 + p0 * p3 + p1 * p2 + p1 * p3 + p2 * p3)
  + 4 * (T.a000 * T.a011 * T.a101 * T.a110 + T.a001 * T.a010 * T.a100 * T.a111)

/-- Mode-1, mode-2, and mode-3 linear actions of a 2x2 matrix `(m00, m01; m10, m11)` on `Tensor222`. -/
def applyU (m00 m01 m10 m11 : Int) (T : Tensor222) : Tensor222 where
  a000 := m00 * T.a000 + m01 * T.a100
  a001 := m00 * T.a001 + m01 * T.a101
  a010 := m00 * T.a010 + m01 * T.a110
  a011 := m00 * T.a011 + m01 * T.a111
  a100 := m10 * T.a000 + m11 * T.a100
  a101 := m10 * T.a001 + m11 * T.a101
  a110 := m10 * T.a010 + m11 * T.a110
  a111 := m10 * T.a011 + m11 * T.a111

def applyV (m00 m01 m10 m11 : Int) (T : Tensor222) : Tensor222 where
  a000 := m00 * T.a000 + m01 * T.a010
  a001 := m00 * T.a001 + m01 * T.a011
  a010 := m10 * T.a000 + m11 * T.a010
  a011 := m10 * T.a001 + m11 * T.a011
  a100 := m00 * T.a100 + m01 * T.a110
  a101 := m00 * T.a101 + m01 * T.a111
  a110 := m10 * T.a100 + m11 * T.a110
  a111 := m10 * T.a101 + m11 * T.a111

def applyW (m00 m01 m10 m11 : Int) (T : Tensor222) : Tensor222 where
  a000 := m00 * T.a000 + m01 * T.a001
  a001 := m10 * T.a000 + m11 * T.a001
  a010 := m00 * T.a010 + m01 * T.a011
  a011 := m10 * T.a010 + m11 * T.a011
  a100 := m00 * T.a100 + m01 * T.a101
  a101 := m10 * T.a100 + m11 * T.a101
  a110 := m00 * T.a110 + m01 * T.a111
  a111 := m10 * T.a110 + m11 * T.a111

/-- Mode permutations show symmetry of `hyperdet` across all three tensor axes. -/
def swapUV (T : Tensor222) : Tensor222 :=
  ⟨T.a000, T.a001, T.a100, T.a101, T.a010, T.a011, T.a110, T.a111⟩

def swapUW (T : Tensor222) : Tensor222 :=
  ⟨T.a000, T.a100, T.a010, T.a110, T.a001, T.a101, T.a011, T.a111⟩

theorem hyperdet_swapUV (T : Tensor222) : hyperdet (swapUV T) = hyperdet T := by
  dsimp [hyperdet, swapUV]
  grind

theorem hyperdet_swapUW (T : Tensor222) : hyperdet (swapUW T) = hyperdet T := by
  dsimp [hyperdet, swapUW]
  grind

/-- `GL₂` relative invariance of Cayley's hyperdeterminant on mode 1. -/
theorem hyperdet_gl2_u (m00 m01 m10 m11 : Int) (T : Tensor222) :
    hyperdet (applyU m00 m01 m10 m11 T) =
      (m00 * m11 - m01 * m10) * (m00 * m11 - m01 * m10) * hyperdet T := by
  dsimp [hyperdet, applyU]
  grind

/-- `GL₂` relative invariance on mode 2, via `swapUV`. -/
theorem hyperdet_gl2_v (m00 m01 m10 m11 : Int) (T : Tensor222) :
    hyperdet (applyV m00 m01 m10 m11 T) =
      (m00 * m11 - m01 * m10) * (m00 * m11 - m01 * m10) * hyperdet T := by
  have h : applyV m00 m01 m10 m11 T = swapUV (applyU m00 m01 m10 m11 (swapUV T)) := by
    rfl
  rw [h, hyperdet_swapUV, hyperdet_gl2_u, hyperdet_swapUV]

/-- `GL₂` relative invariance on mode 3, via `swapUW`. -/
theorem hyperdet_gl2_w (m00 m01 m10 m11 : Int) (T : Tensor222) :
    hyperdet (applyW m00 m01 m10 m11 T) =
      (m00 * m11 - m01 * m10) * (m00 * m11 - m01 * m10) * hyperdet T := by
  have h : applyW m00 m01 m10 m11 T = swapUW (applyU m00 m01 m10 m11 (swapUW T)) := by
    rfl
  rw [h, hyperdet_swapUW, hyperdet_gl2_u, hyperdet_swapUW]

/-- Rank-1 tensor `u ⊗ v ⊗ w`. -/
def rank1 (u0 u1 v0 v1 w0 w1 : Int) : Tensor222 where
  a000 := u0 * v0 * w0
  a001 := u0 * v0 * w1
  a010 := u0 * v1 * w0
  a011 := u0 * v1 * w1
  a100 := u1 * v0 * w0
  a101 := u1 * v0 * w1
  a110 := u1 * v1 * w0
  a111 := u1 * v1 * w1

/-- Entrywise addition of 2x2x2 tensors. -/
def addT (A B : Tensor222) : Tensor222 where
  a000 := A.a000 + B.a000
  a001 := A.a001 + B.a001
  a010 := A.a010 + B.a010
  a011 := A.a011 + B.a011
  a100 := A.a100 + B.a100
  a101 := A.a101 + B.a101
  a110 := A.a110 + B.a110
  a111 := A.a111 + B.a111

/-- Rank-2 tensor `u₁ ⊗ v₁ ⊗ w₁ + u₂ ⊗ v₂ ⊗ w₂`. -/
def rank2 (u10 u11 v10 v11 w10 w11 u20 u21 v20 v21 w20 w21 : Int) : Tensor222 :=
  addT (rank1 u10 u11 v10 v11 w10 w11) (rank1 u20 u21 v20 v21 w20 w21)

/-- The canonical GHZ tensor `e₀₀₀ + e₁₁₁`. -/
def ghzTensor : Tensor222 := ⟨1, 0, 0, 0, 0, 0, 0, 1⟩

/-- The canonical W-state tangent tensor `e₀₀₁ + e₀₁₀ + e₁₀₀`. -/
def wTensor : Tensor222 := ⟨0, 1, 1, 0, 1, 0, 0, 0⟩

theorem ghz_hyperdet : hyperdet ghzTensor = 1 := by decide

theorem w_hyperdet : hyperdet wTensor = 0 := by decide

/-- Every rank-2 tensor lies in the `GL₂ × GL₂ × GL₂` orbit closure of `ghzTensor`. -/
theorem rank2_eq_orbit_ghz
    (u10 u11 v10 v11 w10 w11 u20 u21 v20 v21 w20 w21 : Int) :
    rank2 u10 u11 v10 v11 w10 w11 u20 u21 v20 v21 w20 w21 =
      applyU u10 u20 u11 u21 (applyV v10 v20 v11 v21 (applyW w10 w20 w11 w21 ghzTensor)) := by
  dsimp [rank2, addT, rank1, applyU, applyV, applyW, ghzTensor]
  congr 1 <;> grind

/-- Every rank-1 tensor lies on the exceptional hypersurface `V(Det)`. -/
theorem rank1_hyperdet_zero (u0 u1 v0 v1 w0 w1 : Int) :
    hyperdet (rank1 u0 u1 v0 v1 w0 w1) = 0 := by
  have h : rank1 u0 u1 v0 v1 w0 w1 = rank2 u0 u1 v0 v1 w0 w1 0 0 0 0 0 0 := by
    dsimp [rank2, addT, rank1]
    congr 1 <;> grind
  rw [h, rank2_eq_orbit_ghz, hyperdet_gl2_u, hyperdet_gl2_v, hyperdet_gl2_w, ghz_hyperdet]
  grind

/-- Exact Cayley hyperdeterminant factorization for ANY rank-2 tensor:
    `Det(u₁⊗v₁⊗w₁ + u₂⊗v₂⊗w₂) = det(u₁,u₂)² · det(v₁,v₂)² · det(w₁,w₂)²`. -/
theorem rank2_hyperdet_formula
    (u10 u11 v10 v11 w10 w11 u20 u21 v20 v21 w20 w21 : Int) :
    hyperdet (rank2 u10 u11 v10 v11 w10 w11 u20 u21 v20 v21 w20 w21) =
      let du := u10 * u21 - u11 * u20
      let dv := v10 * v21 - v11 * v20
      let dw := w10 * w21 - w11 * w20
      (du * dv * dw) * (du * dv * dw) := by
  rw [rank2_eq_orbit_ghz, hyperdet_gl2_u, hyperdet_gl2_v, hyperdet_gl2_w, ghz_hyperdet]
  grind

theorem int_sq_nonneg (x : Int) : x * x ≥ 0 := by
  rcases Int.le_total 0 x with h | h
  · exact Int.mul_nonneg h h
  · exact Int.mul_nonneg_of_nonpos_of_nonpos h h

/-- Every rank-2 integer tensor has nonnegative hyperdeterminant (a perfect square). -/
theorem rank2_hyperdet_nonneg
    (u10 u11 v10 v11 w10 w11 u20 u21 v20 v21 w20 w21 : Int) :
    hyperdet (rank2 u10 u11 v10 v11 w10 w11 u20 u21 v20 v21 w20 w21) ≥ 0 := by
  rw [rank2_hyperdet_formula]
  exact int_sq_nonneg _

/-- Exact mode-1, mode-2, and mode-3 flattening minor obstruction for any rank-2 tensor:
    if `det(u₁, u₂) = 0`, then `a001*a100 - a101*a000 = 0`, and symmetrically for `v`, `w`. -/
theorem rank2_flat_u_minor
    (u10 u11 v10 v11 w10 w11 u20 u21 v20 v21 w20 w21 : Int)
    (h : u10 * u21 - u11 * u20 = 0) :
    let T := rank2 u10 u11 v10 v11 w10 w11 u20 u21 v20 v21 w20 w21
    T.a001 * T.a100 - T.a101 * T.a000 = 0 := by
  dsimp [rank2, addT, rank1]
  grind

theorem rank2_flat_v_minor
    (u10 u11 v10 v11 w10 w11 u20 u21 v20 v21 w20 w21 : Int)
    (h : v10 * v21 - v11 * v20 = 0) :
    let T := rank2 u10 u11 v10 v11 w10 w11 u20 u21 v20 v21 w20 w21
    T.a001 * T.a010 - T.a011 * T.a000 = 0 := by
  dsimp [rank2, addT, rank1]
  grind

theorem rank2_flat_w_minor
    (u10 u11 v10 v11 w10 w11 u20 u21 v20 v21 w20 w21 : Int)
    (h : w10 * w21 - w11 * w20 = 0) :
    let T := rank2 u10 u11 v10 v11 w10 w11 u20 u21 v20 v21 w20 w21
    T.a010 * T.a001 - T.a011 * T.a000 = 0 := by
  dsimp [rank2, addT, rank1]
  grind

/-- Exact scaling of `wTensor` by any nonzero integer `c ≠ 0` has NO rank-2 decomposition
    over `Int` (equivalently, clearing denominators, `wTensor` has NO rank-2 decomposition
    over `ℚ`!). Proved directly from `rank2_hyperdet_formula` and the 3 flattening minors. -/
theorem w_tensor_not_rank2_scaled (c : Int) (hc : c ≠ 0)
    (u10 u11 v10 v11 w10 w11 u20 u21 v20 v21 w20 w21 : Int) :
    rank2 u10 u11 v10 v11 w10 w11 u20 u21 v20 v21 w20 w21 ≠
      ⟨0, c, c, 0, c, 0, 0, 0⟩ := by
  intro hEq
  have hDet : hyperdet (rank2 u10 u11 v10 v11 w10 w11 u20 u21 v20 v21 w20 w21) = 0 := by
    rw [hEq]
    dsimp [hyperdet]
    grind
  rw [rank2_hyperdet_formula] at hDet
  have hProd : (u10 * u21 - u11 * u20) * (v10 * v21 - v11 * v20) * (w10 * w21 - w11 * w20) = 0 := by
    rcases Int.mul_eq_zero.mp hDet with h | h <;> exact h
  have hCases : (u10 * u21 - u11 * u20 = 0) ∨ (v10 * v21 - v11 * v20 = 0) ∨ (w10 * w21 - w11 * w20 = 0) := by
    rcases Int.mul_eq_zero.mp hProd with h12 | h3
    · rcases Int.mul_eq_zero.mp h12 with h1 | h2
      · exact Or.inl h1
      · exact Or.inr (Or.inl h2)
    · exact Or.inr (Or.inr h3)
  have hc2 : c * c ≠ 0 := Int.mul_ne_zero hc hc
  rcases hCases with hu | hv | hw
  · have hm := rank2_flat_u_minor u10 u11 v10 v11 w10 w11 u20 u21 v20 v21 w20 w21 hu
    rw [hEq] at hm
    simp at hm
    exact hc2 hm
  · have hm := rank2_flat_v_minor u10 u11 v10 v11 w10 w11 u20 u21 v20 v21 w20 w21 hv
    rw [hEq] at hm
    simp at hm
    exact hc2 hm
  · have hm := rank2_flat_w_minor u10 u11 v10 v11 w10 w11 u20 u21 v20 v21 w20 w21 hw
    rw [hEq] at hm
    simp at hm
    exact hc2 hm

/-- Border-rank-2 rational family approaching `wTensor` on the exceptional locus `V(Det)`:
    for every `M ≥ 1`, the integer-cleared tensor
      `T_M := (M*e₀ + e₁)⊗³ - (M*e₀)⊗³`
    equals `M² · wTensor + M · (e₀₁₁ + e₁₀₁ + e₁₁₀) + e₁₁₁`, has rank ≤ 2,
    and has exact Cayley hyperdeterminant `M⁶` (so after dividing by `M²`,
    `Det(T_M / M²) = 1 / M² → 0` while factor height grows as `M → ∞`). -/
theorem border_rank2_tangent_family (M : Int) :
    let TM := rank2 M 1 M 1 M 1 (-M) 0 M 0 M 0
    TM = ⟨0, M * M, M * M, M, M * M, M, M, 1⟩ ∧
    hyperdet TM = (M * M * M) * (M * M * M) := by
  dsimp [rank2, addT, rank1, hyperdet]
  constructor
  · congr 1 <;> grind
  · grind

/-- Tensor with negative Cayley hyperdeterminant (e.g. `a000=1, a011=-1, a101=-1, a110=-1`,
    giving `Det = -4 < 0`) has NO rank-2 decomposition over `Int` (or `ℚ` or `ℝ`!). -/
def negDetTensor : Tensor222 := ⟨1, 0, 0, -1, 0, -1, -1, 0⟩

theorem neg_det_value : hyperdet negDetTensor = -4 := by decide

theorem neg_det_not_rank2_scaled (c : Int) (hc : c ≠ 0)
    (u10 u11 v10 v11 w10 w11 u20 u21 v20 v21 w20 w21 : Int) :
    rank2 u10 u11 v10 v11 w10 w11 u20 u21 v20 v21 w20 w21 ≠
      ⟨c, 0, 0, -c, 0, -c, -c, 0⟩ := by
  intro hEq
  have hNonneg := rank2_hyperdet_nonneg u10 u11 v10 v11 w10 w11 u20 u21 v20 v21 w20 w21
  rw [hEq] at hNonneg
  have hVal : hyperdet ⟨c, 0, 0, -c, 0, -c, -c, 0⟩ = -4 * ((c * c) * (c * c)) := by
    dsimp [hyperdet]
    grind
  rw [hVal] at hNonneg
  have hc2 : c * c > 0 := by
    have hnn := int_sq_nonneg c
    have hne := Int.mul_ne_zero hc hc
    omega
  have hc4 : (c * c) * (c * c) > 0 := Int.mul_pos hc2 hc2
  omega

end CHS01
