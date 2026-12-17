/-
CHS-02: Automatic Vanishing-Ideal & Secant-Invariant Discovery (Formal Core)

Mechanizes in pure Lean 4.34.1 (no Mathlib, standard axioms only):
1. Exact rational/integer Macaulay kernel interpolation soundness, ambient
   properness certification, active CEGIS counterexample falsification of
   undersampled false loci, subspace & product-join closure, and the modular
   full-rank certificate theorem (rank_Fp(M) = cols => ker_Z(M) = {0}).
2. Binary cubic discriminant Delta: exact Waring rank-2 factorization
   Delta(k1*l1^3 + k2*l2^3) = -27 * (k1*k2*det(l1,l2)^3)^2 <= 0, vanishing on
   tangent forms l1^2*l2, Waring rank-2 impossibility for x^2*y (on V(Delta))
   and x^3 - x*y^2 (Delta > 0) over Int/Q, border-rank-2 height divergence, and
   exact bridge 27 * Det(T_sym) = -Delta to CHS-01's Cayley hyperdeterminant.
3. Strassen's 3x3x3 secant commutator obstruction: exact 3x3 matrix adjugate
   identities over Int, universal vanishing of
     C(T) = A1 * adj(A0) * A2 - A2 * adj(A0) * A1 = 0
   for EVERY rank-<=3 3x3x3 tensor (without assuming det(A0) != 0!), homogeneity
   of degree 4, and an explicit rank-4 witness T4 whose all 3 flattenings have
   rank 3 (det = 1 minors) yet C(c*T4) != 0 for all c != 0 (rank_Q(T4) = 4).
4. Function-field Vojta linear-dependence-to-Wronskian vanishing theorem and
   Aronhold's 25-term degree-4 invariant S on the Hesse pencil of ternary cubics.
-/

namespace CHS02

/-! ## 1. Macaulay Kernel Interpolation, Active CEGIS Refinement & Modular Rank Soundness -/

/-- Exact integer dot product of a coefficient vector and a monomial feature vector. -/
def dotProd : List Int → List Int → Int
  | [], _ => 0
  | _, [] => 0
  | a :: as, b :: bs => a * b + dotProd as bs

/-- Every coordinate of a coefficient vector is zero. -/
def AllZero (g : List Int) : Prop :=
  ∀ c, c ∈ g → c = 0

/-- Polynomial evaluation `g(x) = ⟨g, feats(x)⟩` on an abstract monomial feature map. -/
def evalPoly {X : Type} (feats : X → List Int) (g : List Int) (x : X) : Int :=
  dotProd g (feats x)

/-- Membership in the vanishing-ideal kernel of the evaluation matrix `M(W)`. -/
def InKernel {X : Type} (feats : X → List Int) (W : List X) (g : List Int) : Prop :=
  ∀ w, w ∈ W → evalPoly feats g w = 0

theorem dotProd_allZero_left (g v : List Int) (h : AllZero g) : dotProd g v = 0 := by
  induction g generalizing v with
  | nil => rfl
  | cons a as ih =>
    cases v with
    | nil => rfl
    | cons b bs =>
      have ha : a = 0 := h a (List.Mem.head _)
      have has : AllZero as := fun c hc => h c (List.Mem.tail _ hc)
      simp only [dotProd, ha, Int.zero_mul, Int.zero_add]
      exact ih bs has

theorem dotProd_scale_left (c : Int) (g v : List Int) :
    dotProd (g.map (fun x => c * x)) v = c * dotProd g v := by
  induction g generalizing v with
  | nil =>
    cases v <;> simp [dotProd]
  | cons a as ih =>
    cases v with
    | nil => simp [dotProd]
    | cons b bs =>
      simp only [List.map_cons, dotProd, ih bs]
      grind

theorem dotProd_add_left (g₁ g₂ v : List Int) (hLen : g₁.length = g₂.length) :
    dotProd (List.zipWith (· + ·) g₁ g₂) v = dotProd g₁ v + dotProd g₂ v := by
  induction g₁ generalizing g₂ v with
  | nil =>
    cases g₂ with
    | nil => cases v <;> simp [dotProd]
    | cons _ _ => simp at hLen
  | cons a as ih =>
    cases g₂ with
    | nil => simp at hLen
    | cons b bs =>
      have hSub : as.length = bs.length := by simpa using hLen
      cases v with
      | nil => simp [dotProd]
      | cons x xs =>
        simp only [List.zipWith_cons_cons, dotProd, ih bs xs hSub]
        grind

/-- Soundness of kernel interpolation: any `g ∈ ker(M(W))` vanishes on every witness `w ∈ W`. -/
theorem kernel_sound_on_witnesses {X : Type} (feats : X → List Int)
    (W : List X) (g : List Int) (hKer : InKernel feats W g) :
    ∀ w, w ∈ W → evalPoly feats g w = 0 :=
  hKer

/-- Properness certification: if `g ∈ ker(M(W))` and `g(p) ≠ 0` at an ambient point `p`,
    then `g` is a genuinely nonzero polynomial (`¬ AllZero g`) defining a proper
    hypersurface `V(g)` containing all witnesses `W`. -/
theorem kernel_proper_of_ambient_witness {X : Type} (feats : X → List Int)
    (W : List X) (g : List Int) (p : X)
    (hKer : InKernel feats W g) (hAmb : evalPoly feats g p ≠ 0) :
    (∀ w, w ∈ W → evalPoly feats g w = 0) ∧ ¬ AllZero g ∧ evalPoly feats g p ≠ 0 := by
  refine ⟨hKer, ?_, hAmb⟩
  intro hZero
  exact hAmb (dotProd_allZero_left g (feats p) hZero)

/-- Monotonicity of witness addition: adding a new escaping witness shrinks the kernel. -/
theorem kernel_monotone_witness_add {X : Type} (feats : X → List Int)
    (W : List X) (w_new : X) (g : List Int)
    (hKer : InKernel feats (w_new :: W) g) :
    InKernel feats W g := by
  intro w hw
  exact hKer w (List.Mem.tail _ hw)

/-- Active CEGIS undersampling soundness: any spurious polynomial `g ∈ ker(M(W))`
    falsified by a new escaping counterexample `w_new` (`g(w_new) ≠ 0`) is strictly
    eliminated from `ker(M(w_new :: W))`. -/
theorem false_locus_eliminated_by_counterexample {X : Type} (feats : X → List Int)
    (W : List X) (w_new : X) (g : List Int)
    (hFalsify : evalPoly feats g w_new ≠ 0) :
    ¬ InKernel feats (w_new :: W) g := by
  intro hKer
  exact hFalsify (hKer w_new (List.Mem.head _))

/-- Scalar-multiple closure of the vanishing-ideal kernel. -/
theorem kernel_scale_closed {X : Type} (feats : X → List Int)
    (W : List X) (c : Int) (g : List Int) (hKer : InKernel feats W g) :
    InKernel feats W (g.map (fun x => c * x)) := by
  intro w hw
  have h0 : dotProd g (feats w) = 0 := hKer w hw
  dsimp [evalPoly]
  rw [dotProd_scale_left, h0]
  simp

/-- Additive closure of the vanishing-ideal kernel. -/
theorem kernel_add_closed {X : Type} (feats : X → List Int)
    (W : List X) (g₁ g₂ : List Int) (hLen : g₁.length = g₂.length)
    (h1 : InKernel feats W g₁) (h2 : InKernel feats W g₂) :
    InKernel feats W (List.zipWith (· + ·) g₁ g₂) := by
  intro w hw
  have h01 : dotProd g₁ (feats w) = 0 := h1 w hw
  have h02 : dotProd g₂ (feats w) = 0 := h2 w hw
  dsimp [evalPoly]
  rw [dotProd_add_left g₁ g₂ (feats w) hLen, h01, h02]
  rfl

/-- Proper product join of two discovered hypersurfaces `V(g₁)` and `V(g₂)` over `Int`:
    `g₁ · g₂` vanishes on `W₁ ++ W₂` and remains nonzero at any common ambient witness `p`. -/
theorem discovered_product_join_proper {X : Type} (feats : X → List Int)
    (W₁ W₂ : List X) (g₁ g₂ : List Int) (p : X)
    (h1 : InKernel feats W₁ g₁) (h2 : InKernel feats W₂ g₂)
    (hp1 : evalPoly feats g₁ p ≠ 0) (hp2 : evalPoly feats g₂ p ≠ 0) :
    (∀ w, w ∈ W₁ ++ W₂ → evalPoly feats g₁ w * evalPoly feats g₂ w = 0) ∧
    (evalPoly feats g₁ p * evalPoly feats g₂ p ≠ 0) := by
  constructor
  · intro w hw
    rcases List.mem_append.mp hw with hw1 | hw2
    · rw [h1 w hw1, Int.zero_mul]
    · rw [h2 w hw2, Int.mul_zero]
  · exact Int.mul_ne_zero hp1 hp2

/-- Maximum absolute value of an integer vector (well-founded measure for `p`-adic descent). -/
def maxAbs : List Int → Nat
  | [] => 0
  | a :: as => max a.natAbs (maxAbs as)

private theorem maxAbs_zero_iff (v : List Int) : maxAbs v = 0 → AllZero v := by
  induction v with
  | nil =>
    intro _ c hc
    cases hc
  | cons a as ih =>
    intro h c hc
    simp only [maxAbs] at h
    have ha : a.natAbs = 0 := by omega
    have has : maxAbs as = 0 := by omega
    cases hc with
    | head => exact Int.natAbs_eq_zero.mp ha
    | tail _ hmem => exact ih has c hmem

private theorem map_mul_ediv_eq (v : List Int) (p : Int) (hDiv : ∀ c, c ∈ v → c % p = 0) :
    (v.map (fun c => c / p)).map (fun x => p * x) = v := by
  induction v with
  | nil => rfl
  | cons a as ih =>
    have ha : a % p = 0 := hDiv a (List.Mem.head _)
    have has : ∀ c, c ∈ as → c % p = 0 := fun c hc => hDiv c (List.Mem.tail _ hc)
    simp only [List.map_cons]
    congr 1
    · have hEq := Int.mul_ediv_add_emod a p
      rw [ha, Int.add_zero] at hEq
      exact hEq
    · exact ih has

private theorem natAbs_ediv_lt (a p : Int) (hp : p ≥ 2) (hMod : a % p = 0) (ha : a ≠ 0) :
    (a / p).natAbs < a.natAbs := by
  have hEq : p * (a / p) = a := by
    have h := Int.mul_ediv_add_emod a p
    rw [hMod, Int.add_zero] at h
    exact h
  have hAbs : a.natAbs = p.natAbs * (a / p).natAbs := by
    have h1 : (p * (a / p)).natAbs = p.natAbs * (a / p).natAbs := Int.natAbs_mul p (a / p)
    rw [hEq] at h1
    exact h1
  have hp2 : p.natAbs ≥ 2 := by omega
  have hqPos : (a / p).natAbs ≥ 1 := by
    apply Classical.byContradiction
    intro h0
    have hq0 : a / p = 0 := Int.natAbs_eq_zero.mp (by omega)
    rw [hq0, Int.mul_zero] at hEq
    exact ha hEq.symm
  have hMul : 2 * (a / p).natAbs ≤ p.natAbs * (a / p).natAbs :=
    Nat.mul_le_mul_right (a / p).natAbs hp2
  omega

private theorem maxAbs_ediv_zero (v : List Int) (p : Int) (hZ : AllZero v) :
    maxAbs (v.map (fun c => c / p)) = 0 := by
  induction v with
  | nil => rfl
  | cons b bs ihb =>
    have hb : b = 0 := hZ b (List.Mem.head _)
    have hbs : AllZero bs := fun c hc => hZ c (List.Mem.tail _ hc)
    simp only [List.map_cons, maxAbs, hb, Int.zero_ediv, Int.natAbs_zero, ihb hbs]
    rfl

private theorem maxAbs_ediv_lt (v : List Int) (p : Int) (hp : p ≥ 2)
    (hDiv : ∀ c, c ∈ v → c % p = 0) (hPos : maxAbs v > 0) :
    maxAbs (v.map (fun c => c / p)) < maxAbs v := by
  induction v with
  | nil => simp [maxAbs] at hPos
  | cons a as ih =>
    have haMod : a % p = 0 := hDiv a (List.Mem.head _)
    have hasMod : ∀ c, c ∈ as → c % p = 0 := fun c hc => hDiv c (List.Mem.tail _ hc)
    simp only [List.map_cons, maxAbs] at hPos ⊢
    by_cases ha0 : a = 0
    · subst ha0
      have hasPos : maxAbs as > 0 := by simp at hPos; exact hPos
      have hRec := ih hasMod hasPos
      simp only [Int.zero_ediv, Int.natAbs_zero]
      omega
    · have haLt : (a / p).natAbs < a.natAbs := natAbs_ediv_lt a p hp haMod ha0
      by_cases has0 : maxAbs as = 0
      · have hMapZero : maxAbs (as.map (fun c => c / p)) = 0 :=
          maxAbs_ediv_zero as p (maxAbs_zero_iff as has0)
        omega
      · have hRec := ih hasMod (by omega)
        omega

/-- Modular full-rank certificate soundness (exact `p`-adic descent):
    if an integer evaluation matrix `M` has trivial right kernel modulo an integer
    `p ≥ 2` (i.e. `M·v ≡ 0 (mod p) → v ≡ 0 (mod p)`), then `M` has trivial integer
    (and hence trivial rational) right kernel: `M·v = 0 → AllZero v`. -/
theorem mod_full_rank_implies_int_kernel_zero (M : List (List Int)) (p : Int) (hp : p ≥ 2)
    (hModFullRank : ∀ v : List Int,
      (∀ row, row ∈ M → dotProd v row % p = 0) → (∀ c, c ∈ v → c % p = 0))
    (v : List Int) (hZero : ∀ row, row ∈ M → dotProd v row = 0) :
    AllZero v := by
  suffices h : ∀ n : Nat, ∀ u : List Int, maxAbs u = n →
      (∀ row, row ∈ M → dotProd u row = 0) → AllZero u from
    h (maxAbs v) v rfl hZero
  intro n
  refine Nat.strongRecOn n ?_
  intro n ih u huLen huZero
  by_cases hn : n = 0
  · exact maxAbs_zero_iff u (huLen.trans hn)
  · have hDiv : ∀ c, c ∈ u → c % p = 0 := by
      apply hModFullRank u
      intro row hrow
      rw [huZero row hrow]
      simp
    let u' := u.map (fun c => c / p)
    have hScale : u'.map (fun x => p * x) = u := map_mul_ediv_eq u p hDiv
    have hu'Zero : ∀ row, row ∈ M → dotProd u' row = 0 := by
      intro row hrow
      have h0 := huZero row hrow
      rw [← hScale, dotProd_scale_left] at h0
      have hpNe : p ≠ 0 := by omega
      rcases Int.mul_eq_zero.mp h0 with hp0 | hd0
      · exact absurd hp0 hpNe
      · exact hd0
    have hLt : maxAbs u' < n := by
      rw [← huLen]
      exact maxAbs_ediv_lt u p hp hDiv (by omega)
    have hAllZ' : AllZero u' := ih (maxAbs u') hLt u' rfl hu'Zero
    intro c hc
    have hc' : c / p = 0 := hAllZ' (c / p) (List.mem_map.mpr ⟨c, hc, rfl⟩)
    have hcMod : c % p = 0 := hDiv c hc
    have hEq := Int.mul_ediv_add_emod c p
    rw [hc', hcMod] at hEq
    omega

/-! ## 2. Binary Cubic Discriminant, Symmetric 2x2x2 Bridge & Waring Rank Obstructions -/

/-- Binary cubic form `a*x^3 + b*x^2*y + c*x*y^2 + d*y^3` over `Int`. -/
structure BinaryCubic where
  a : Int
  b : Int
  c : Int
  d : Int

/-- Classical degree-4 binary cubic discriminant `Delta(a, b, c, d)`. -/
def binCubicDisc (f : BinaryCubic) : Int :=
  f.b * f.b * f.c * f.c
  - 4 * f.a * f.c * f.c * f.c
  - 4 * f.b * f.b * f.b * f.d
  - 27 * f.a * f.a * f.d * f.d
  + 18 * f.a * f.b * f.c * f.d

/-- Waring rank-1 binary cubic `k * (u*x + v*y)^3`. -/
def waring1 (k u v : Int) : BinaryCubic where
  a := k * u * u * u
  b := 3 * k * u * u * v
  c := 3 * k * u * v * v
  d := k * v * v * v

/-- Entrywise addition of binary cubic forms. -/
def addBC (f g : BinaryCubic) : BinaryCubic where
  a := f.a + g.a
  b := f.b + g.b
  c := f.c + g.c
  d := f.d + g.d

/-- Waring rank-2 binary cubic `k1*(u1*x + v1*y)^3 + k2*(u2*x + v2*y)^3`. -/
def waring2 (k1 u1 v1 k2 u2 v2 : Int) : BinaryCubic :=
  addBC (waring1 k1 u1 v1) (waring1 k2 u2 v2)

/-- Tangent binary cubic `(p*x + q*y)^2 * (r*x + s*y)` lying on `V(Delta)`. -/
def tangentCubic (p q r s : Int) : BinaryCubic where
  a := p * p * r
  b := p * p * s + 2 * p * q * r
  c := 2 * p * q * s + q * q * r
  d := q * q * s

theorem int_sq_nonneg (x : Int) : x * x ≥ 0 := by
  rcases Int.le_total 0 x with h | h
  · exact Int.mul_nonneg h h
  · exact Int.mul_nonneg_of_nonpos_of_nonpos h h

theorem binCubicDisc_scale (k : Int) (f : BinaryCubic) :
    binCubicDisc ⟨k * f.a, k * f.b, k * f.c, k * f.d⟩ =
      (k * k) * (k * k) * binCubicDisc f := by
  dsimp [binCubicDisc]
  grind

/-- Every Waring rank-1 cube lies on the discriminant hypersurface `V(Delta)`. -/
theorem binary_cubic_waring1_disc_zero (k u v : Int) :
    binCubicDisc (waring1 k u v) = 0 := by
  dsimp [binCubicDisc, waring1]
  grind

/-- Every tangent binary cubic `(p*x + q*y)^2*(r*x + s*y)` lies on `V(Delta)`. -/
theorem binary_cubic_tangent_disc_zero (p q r s : Int) :
    binCubicDisc (tangentCubic p q r s) = 0 := by
  dsimp [binCubicDisc, tangentCubic]
  grind

/-- Exact Waring rank-2 discriminant factorization:
    `Delta(k1*(u1*x + v1*y)^3 + k2*(u2*x + v2*y)^3) = -27 * k1^2 * k2^2 * (u1*v2 - v1*u2)^6`. -/
theorem binary_cubic_waring2_disc (k1 u1 v1 k2 u2 v2 : Int) :
    binCubicDisc (waring2 k1 u1 v1 k2 u2 v2) =
      let det := u1 * v2 - v1 * u2
      let w := k1 * k2 * det * det * det
      (-27) * (w * w) := by
  dsimp [binCubicDisc, waring2, addBC, waring1]
  grind

/-- Every Waring rank-2 binary cubic over `Int` (hence over `Q` or `R`) has `Delta ≤ 0`. -/
theorem binary_cubic_waring2_disc_nonpos (k1 u1 v1 k2 u2 v2 : Int) :
    binCubicDisc (waring2 k1 u1 v1 k2 u2 v2) ≤ 0 := by
  rw [binary_cubic_waring2_disc]
  dsimp
  have hsq := int_sq_nonneg (k1 * k2 * (u1 * v2 - v1 * u2) * (u1 * v2 - v1 * u2) * (u1 * v2 - v1 * u2))
  omega

/-- Degenerate Waring rank-2 forms (`k1 = 0`, `k2 = 0`, or collinear forms) collapse to
    rank 1 and annihilate the catalecticant minor `b^2 - 3*a*c`. -/
theorem binary_cubic_catalecticant_zero_of_deg (k1 u1 v1 k2 u2 v2 : Int)
    (hDeg : k1 = 0 ∨ k2 = 0 ∨ u1 * v2 - v1 * u2 = 0) :
    let f := waring2 k1 u1 v1 k2 u2 v2
    f.b * f.b - 3 * f.a * f.c = 0 := by
  dsimp [waring2, addBC, waring1]
  rcases hDeg with hk1 | hk2 | hdet
  · subst hk1; grind
  · subst hk2; grind
  · grind

/-- Exact Waring rank-2 impossibility of the tangent form `c * x^2*y` on `V(Delta)`
    for every nonzero integer `c ≠ 0` (clearing denominators, `x^2*y` has Waring rank > 2 over `Q`). -/
theorem binary_cubic_x2y_not_waring2_scaled (c : Int) (hc : c ≠ 0)
    (k1 u1 v1 k2 u2 v2 : Int) :
    waring2 k1 u1 v1 k2 u2 v2 ≠ ⟨0, c, 0, 0⟩ := by
  intro hEq
  have hDisc : binCubicDisc (waring2 k1 u1 v1 k2 u2 v2) = 0 := by
    rw [hEq]
    dsimp [binCubicDisc]
    grind
  rw [binary_cubic_waring2_disc] at hDisc
  have hwSq : let w := k1 * k2 * (u1 * v2 - v1 * u2) * (u1 * v2 - v1 * u2) * (u1 * v2 - v1 * u2)
      w * w = 0 := by
    dsimp at hDisc ⊢
    omega
  have hw : k1 * k2 * (u1 * v2 - v1 * u2) * (u1 * v2 - v1 * u2) * (u1 * v2 - v1 * u2) = 0 := by
    rcases Int.mul_eq_zero.mp hwSq with h | h <;> exact h
  have hDeg : k1 = 0 ∨ k2 = 0 ∨ u1 * v2 - v1 * u2 = 0 := by
    rcases Int.mul_eq_zero.mp hw with h1 | hd
    · rcases Int.mul_eq_zero.mp h1 with h2 | hd
      · rcases Int.mul_eq_zero.mp h2 with h3 | hd
        · rcases Int.mul_eq_zero.mp h3 with hk1 | hk2
          · exact Or.inl hk1
          · exact Or.inr (Or.inl hk2)
        · exact Or.inr (Or.inr hd)
      · exact Or.inr (Or.inr hd)
    · exact Or.inr (Or.inr hd)
  have hCat := binary_cubic_catalecticant_zero_of_deg k1 u1 v1 k2 u2 v2 hDeg
  rw [hEq] at hCat
  dsimp at hCat
  have hc2 : c * c ≠ 0 := Int.mul_ne_zero hc hc
  have hZero : c * c = 0 := by omega
  exact hc2 hZero

/-- Positive-discriminant obstruction: `c * (x^3 - x*y^2)` has `Delta = 4*c^4 > 0`
    and therefore admits NO Waring rank-2 decomposition over `Int` (or `Q` or `R`). -/
theorem binary_cubic_pos_disc_not_waring2_scaled (c : Int) (hc : c ≠ 0)
    (k1 u1 v1 k2 u2 v2 : Int) :
    waring2 k1 u1 v1 k2 u2 v2 ≠ ⟨c, 0, -c, 0⟩ := by
  intro hEq
  have hNonpos := binary_cubic_waring2_disc_nonpos k1 u1 v1 k2 u2 v2
  rw [hEq] at hNonpos
  have hVal : binCubicDisc ⟨c, 0, -c, 0⟩ = 4 * ((c * c) * (c * c)) := by
    dsimp [binCubicDisc]
    grind
  rw [hVal] at hNonpos
  have hc2 : c * c > 0 := by
    have hnn := int_sq_nonneg c
    have hne := Int.mul_ne_zero hc hc
    omega
  have hc4 : (c * c) * (c * c) > 0 := Int.mul_pos hc2 hc2
  omega

/-- Explicit border-Waring-rank-2 rational family `(M*x + y)^3 - (M*x)^3` approaching
    `3*x^2*y ∈ V(Delta)` with `Delta = -27*M^6` and diverging factor height as `M → ∞`. -/
theorem binary_cubic_border_waring2_family (M : Int) :
    waring2 1 M 1 (-1) M 0 = ⟨0, 3 * M * M, 3 * M, 1⟩ ∧
    binCubicDisc (waring2 1 M 1 (-1) M 0) = -27 * ((M * M * M) * (M * M * M)) := by
  dsimp [waring2, addBC, waring1, binCubicDisc]
  constructor
  · congr 1 <;> grind
  · grind

/-- Cayley's 2x2x2 hyperdeterminant restricted to a symmetric tensor
    `a000 = t0, a001 = a010 = a100 = t1, a011 = a101 = a110 = t2, a111 = t3`. -/
def symHyperdet (t0 t1 t2 t3 : Int) : Int :=
  let p0 := t0 * t3
  let p1 := t1 * t2
  p0 * p0 + 3 * p1 * p1
  - 2 * (3 * p0 * p1 + 3 * p1 * p1)
  + 4 * (t0 * t2 * t2 * t2 + t1 * t1 * t1 * t3)

/-- Exact algebraic bridge between CHS-01's Cayley hyperdeterminant and the binary
    cubic discriminant: `27 * Det(T_sym(t0, t1, t2, t3)) = -Delta(t0, 3*t1, 3*t2, t3)`. -/
theorem symmetric_hyperdet_eq_binary_cubic_disc (t0 t1 t2 t3 : Int) :
    27 * symHyperdet t0 t1 t2 t3 = - binCubicDisc ⟨t0, 3 * t1, 3 * t2, t3⟩ := by
  dsimp [symHyperdet, binCubicDisc]
  grind

/-! ## 3. Strassen's 3x3x3 Secant Commutator Obstruction & Rank-4 Witness -/

/-- 3x3 integer matrix. -/
structure Mat3 where
  m00 : Int
  m01 : Int
  m02 : Int
  m10 : Int
  m11 : Int
  m12 : Int
  m20 : Int
  m21 : Int
  m22 : Int

def Mat3.zero : Mat3 := ⟨0, 0, 0, 0, 0, 0, 0, 0, 0⟩
def Mat3.id : Mat3 := ⟨1, 0, 0, 0, 1, 0, 0, 0, 1⟩
def Mat3.diag (d0 d1 d2 : Int) : Mat3 := ⟨d0, 0, 0, 0, d1, 0, 0, 0, d2⟩

def Mat3.add (A B : Mat3) : Mat3 where
  m00 := A.m00 + B.m00; m01 := A.m01 + B.m01; m02 := A.m02 + B.m02
  m10 := A.m10 + B.m10; m11 := A.m11 + B.m11; m12 := A.m12 + B.m12
  m20 := A.m20 + B.m20; m21 := A.m21 + B.m21; m22 := A.m22 + B.m22

def Mat3.sub (A B : Mat3) : Mat3 where
  m00 := A.m00 - B.m00; m01 := A.m01 - B.m01; m02 := A.m02 - B.m02
  m10 := A.m10 - B.m10; m11 := A.m11 - B.m11; m12 := A.m12 - B.m12
  m20 := A.m20 - B.m20; m21 := A.m21 - B.m21; m22 := A.m22 - B.m22

def Mat3.scale (s : Int) (A : Mat3) : Mat3 where
  m00 := s * A.m00; m01 := s * A.m01; m02 := s * A.m02
  m10 := s * A.m10; m11 := s * A.m11; m12 := s * A.m12
  m20 := s * A.m20; m21 := s * A.m21; m22 := s * A.m22

def Mat3.mul (A B : Mat3) : Mat3 where
  m00 := A.m00 * B.m00 + A.m01 * B.m10 + A.m02 * B.m20
  m01 := A.m00 * B.m01 + A.m01 * B.m11 + A.m02 * B.m21
  m02 := A.m00 * B.m02 + A.m01 * B.m12 + A.m02 * B.m22
  m10 := A.m10 * B.m00 + A.m11 * B.m10 + A.m12 * B.m20
  m11 := A.m10 * B.m01 + A.m11 * B.m11 + A.m12 * B.m21
  m12 := A.m10 * B.m02 + A.m11 * B.m12 + A.m12 * B.m22
  m20 := A.m20 * B.m00 + A.m21 * B.m10 + A.m22 * B.m20
  m21 := A.m20 * B.m01 + A.m21 * B.m11 + A.m22 * B.m21
  m22 := A.m20 * B.m02 + A.m21 * B.m12 + A.m22 * B.m22

def Mat3.det (A : Mat3) : Int :=
  A.m00 * (A.m11 * A.m22 - A.m12 * A.m21)
  - A.m01 * (A.m10 * A.m22 - A.m12 * A.m20)
  + A.m02 * (A.m10 * A.m21 - A.m11 * A.m20)

def Mat3.adj (A : Mat3) : Mat3 where
  m00 :=  (A.m11 * A.m22 - A.m12 * A.m21)
  m01 := -(A.m01 * A.m22 - A.m02 * A.m21)
  m02 :=  (A.m01 * A.m12 - A.m02 * A.m11)
  m10 := -(A.m10 * A.m22 - A.m12 * A.m20)
  m11 :=  (A.m00 * A.m22 - A.m02 * A.m20)
  m12 := -(A.m00 * A.m12 - A.m02 * A.m10)
  m20 :=  (A.m10 * A.m21 - A.m11 * A.m20)
  m21 := -(A.m00 * A.m21 - A.m01 * A.m20)
  m22 :=  (A.m00 * A.m11 - A.m01 * A.m10)

theorem mat3_sub_self (A : Mat3) : A.sub A = Mat3.zero := by
  cases A; dsimp [Mat3.sub, Mat3.zero]; congr 1 <;> grind

theorem mat3_mul_assoc (A B C : Mat3) : (A.mul B).mul C = A.mul (B.mul C) := by
  cases A; cases B; cases C; dsimp [Mat3.mul]; congr 1 <;> grind

theorem mat3_mul_id (A : Mat3) : A.mul Mat3.id = A := by
  cases A; dsimp [Mat3.mul, Mat3.id]; congr 1 <;> grind

theorem mat3_id_mul (A : Mat3) : Mat3.id.mul A = A := by
  cases A; dsimp [Mat3.mul, Mat3.id]; congr 1 <;> grind

theorem mat3_mul_scale (s : Int) (A B : Mat3) :
    A.mul (Mat3.scale s B) = Mat3.scale s (A.mul B) := by
  cases A; cases B; dsimp [Mat3.mul, Mat3.scale]; congr 1 <;> grind

theorem mat3_scale_mul (s : Int) (A B : Mat3) :
    (Mat3.scale s A).mul B = Mat3.scale s (A.mul B) := by
  cases A; cases B; dsimp [Mat3.mul, Mat3.scale]; congr 1 <;> grind

theorem mat3_scale_sub (s : Int) (A B : Mat3) :
    (Mat3.scale s A).sub (Mat3.scale s B) = Mat3.scale s (A.sub B) := by
  cases A; cases B; dsimp [Mat3.sub, Mat3.scale]; congr 1 <;> grind

theorem mat3_scale_mul_scale (s t : Int) (A : Mat3) :
    Mat3.scale s (Mat3.scale t A) = Mat3.scale (s * t) A := by
  cases A; dsimp [Mat3.scale]; congr 1 <;> grind

theorem mat3_mul_adj (A : Mat3) : A.mul A.adj = Mat3.scale A.det Mat3.id := by
  cases A; dsimp [Mat3.mul, Mat3.adj, Mat3.det, Mat3.scale, Mat3.id]; congr 1 <;> grind

theorem mat3_adj_mul_self (A : Mat3) : A.adj.mul A = Mat3.scale A.det Mat3.id := by
  cases A; dsimp [Mat3.mul, Mat3.adj, Mat3.det, Mat3.scale, Mat3.id]; congr 1 <;> grind

theorem mat3_adj_mul (A B : Mat3) : (A.mul B).adj = B.adj.mul A.adj := by
  cases A; cases B; dsimp [Mat3.mul, Mat3.adj]; congr 1 <;> grind

theorem mat3_adj_diag (d0 d1 d2 : Int) :
    (Mat3.diag d0 d1 d2).adj = Mat3.diag (d1 * d2) (d0 * d2) (d0 * d1) := by
  dsimp [Mat3.diag, Mat3.adj]; congr 1 <;> grind

theorem mat3_diag_comm (a0 a1 a2 b0 b1 b2 : Int) :
    (Mat3.diag a0 a1 a2).mul (Mat3.diag b0 b1 b2) =
    (Mat3.diag b0 b1 b2).mul (Mat3.diag a0 a1 a2) := by
  dsimp [Mat3.diag, Mat3.mul]; congr 1 <;> grind

theorem mat3_adj_scale (c : Int) (A : Mat3) :
    (Mat3.scale c A).adj = Mat3.scale (c * c) A.adj := by
  cases A; dsimp [Mat3.scale, Mat3.adj]; congr 1 <;> grind

/-- A 3x3x3 tensor over `Int` given by its three 3x3 slices `A0, A1, A2`. -/
structure Tensor333 where
  A0 : Mat3
  A1 : Mat3
  A2 : Mat3

def Tensor333.scale (c : Int) (T : Tensor333) : Tensor333 :=
  ⟨Mat3.scale c T.A0, Mat3.scale c T.A1, Mat3.scale c T.A2⟩

def Tensor333.add (T S : Tensor333) : Tensor333 :=
  ⟨T.A0.add S.A0, T.A1.add S.A1, T.A2.add S.A2⟩

/-- Rank-1 3x3x3 tensor `u ⊗ v ⊗ w` represented as three slices `w_k * (u * v^T)`. -/
def rank1Mat3 (u0 u1 u2 v0 v1 v2 : Int) : Mat3 where
  m00 := u0 * v0; m01 := u0 * v1; m02 := u0 * v2
  m10 := u1 * v0; m11 := u1 * v1; m12 := u1 * v2
  m20 := u2 * v0; m21 := u2 * v1; m22 := u2 * v2

def rank1Tensor333 (u0 u1 u2 v0 v1 v2 w0 w1 w2 : Int) : Tensor333 :=
  let M := rank1Mat3 u0 u1 u2 v0 v1 v2
  ⟨Mat3.scale w0 M, Mat3.scale w1 M, Mat3.scale w2 M⟩

/-- General rank-<=3 3x3x3 tensor `∑_{m=0}^2 u_m ⊗ v_m ⊗ w_m` in matrix slice form
    `A_k = U * diag(w_{k,0}, w_{k,1}, w_{k,2}) * V`. -/
def rank3Tensor333 (U V : Mat3)
    (w00 w01 w02 w10 w11 w12 w20 w21 w22 : Int) : Tensor333 where
  A0 := (U.mul (Mat3.diag w00 w01 w02)).mul V
  A1 := (U.mul (Mat3.diag w10 w11 w12)).mul V
  A2 := (U.mul (Mat3.diag w20 w21 w22)).mul V

/-- Strassen's homogeneous degree-4 commutator matrix polynomial on 3x3x3 tensors:
    `C(T) = A1 * adj(A0) * A2 - A2 * adj(A0) * A1`. -/
def strassenComm (T : Tensor333) : Mat3 :=
  ((T.A1.mul T.A0.adj).mul T.A2).sub ((T.A2.mul T.A0.adj).mul T.A1)

private theorem strassen_term_simplify (U V : Mat3) (D0 D1 D2 : Mat3) :
    (((U.mul D1).mul V).mul (((U.mul D0).mul V).adj)).mul ((U.mul D2).mul V) =
    Mat3.scale (V.det * U.det) (U.mul (((D1.mul D0.adj).mul D2).mul V)) := by
  rw [mat3_adj_mul, mat3_adj_mul]
  -- ((U*D1)*V) * (V.adj * (D0.adj * U.adj)) * ((U*D2)*V)
  calc
    (((U.mul D1).mul V).mul (V.adj.mul (D0.adj.mul U.adj))).mul ((U.mul D2).mul V)
      = ((U.mul D1).mul ((V.mul V.adj).mul (D0.adj.mul U.adj))).mul ((U.mul D2).mul V) := by
          simp only [mat3_mul_assoc]
    _ = ((U.mul D1).mul ((Mat3.scale V.det Mat3.id).mul (D0.adj.mul U.adj))).mul ((U.mul D2).mul V) := by
          rw [mat3_mul_adj]
    _ = ((U.mul D1).mul (Mat3.scale V.det (D0.adj.mul U.adj))).mul ((U.mul D2).mul V) := by
          rw [mat3_scale_mul, mat3_id_mul]
    _ = Mat3.scale V.det (((U.mul D1).mul (D0.adj.mul U.adj)).mul ((U.mul D2).mul V)) := by
          rw [mat3_mul_scale, mat3_scale_mul]
    _ = Mat3.scale V.det (U.mul (D1.mul (D0.adj.mul ((U.adj.mul U).mul (D2.mul V))))) := by
          simp only [mat3_mul_assoc]
    _ = Mat3.scale V.det (U.mul (D1.mul (D0.adj.mul ((Mat3.scale U.det Mat3.id).mul (D2.mul V))))) := by
          rw [mat3_adj_mul_self]
    _ = Mat3.scale V.det (U.mul (D1.mul (D0.adj.mul (Mat3.scale U.det (D2.mul V))))) := by
          rw [mat3_scale_mul, mat3_id_mul]
    _ = Mat3.scale (V.det * U.det) (U.mul (((D1.mul D0.adj).mul D2).mul V)) := by
          simp only [mat3_mul_scale, mat3_scale_mul_scale, mat3_mul_assoc]

/-- Universal Strassen secant obstruction for ALL rank-<=3 3x3x3 tensors over `Int`
    (valid identically even when `det(A0) = 0`!):
      `A1 * adj(A0) * A2 - A2 * adj(A0) * A1 = 0`. -/
theorem strassen_rank3_commutator_zero (U V : Mat3)
    (w00 w01 w02 w10 w11 w12 w20 w21 w22 : Int) :
    strassenComm (rank3Tensor333 U V w00 w01 w02 w10 w11 w12 w20 w21 w22) = Mat3.zero := by
  dsimp [strassenComm, rank3Tensor333]
  rw [strassen_term_simplify, strassen_term_simplify]
  have hDiag :
      ((Mat3.diag w10 w11 w12).mul (Mat3.diag w00 w01 w02).adj).mul (Mat3.diag w20 w21 w22) =
      ((Mat3.diag w20 w21 w22).mul (Mat3.diag w00 w01 w02).adj).mul (Mat3.diag w10 w11 w12) := by
    rw [mat3_adj_diag]
    dsimp [Mat3.diag, Mat3.mul]
    congr 1 <;> grind
  rw [hDiag, mat3_sub_self]

/-- Degree-4 homogeneity of Strassen's commutator map `C(c * T) = c^4 * C(T)`. -/
theorem strassen_comm_homog4 (c : Int) (T : Tensor333) :
    strassenComm (T.scale c) = Mat3.scale ((c * c) * (c * c)) (strassenComm T) := by
  dsimp [strassenComm, Tensor333.scale]
  rw [mat3_adj_scale]
  simp only [mat3_scale_mul, mat3_mul_scale, mat3_scale_mul_scale, mat3_scale_sub]
  have hc : c * (c * c) * c = (c * c) * (c * c) := by grind
  have hc' : c * (c * (c * c)) = (c * c) * (c * c) := by grind
  -- Align scalar expressions
  rw [show c * ((c * c) * c) = (c * c) * (c * c) by grind]

/-- Concrete 3x3x3 rank-4 witness tensor `T4` with `A0 = I3` and all three 3x9 flattenings of rank 3. -/
def strassenWitnessT4 : Tensor333 where
  A0 := ⟨1, 0, 0, 0, 1, 0, 0, 0, 1⟩
  A1 := ⟨0, 1, 1, 0, 2, 1, 0, 0, 0⟩
  A2 := ⟨0, 1, 1, 0, 1, 1, 0, 0, 1⟩

/-- `strassenWitnessT4` is an exact sum of 4 rank-1 tensors (`rank(T4) ≤ 4`). -/
theorem strassen_rank4_witness_is_rank4 :
    strassenWitnessT4 =
      (rank3Tensor333 Mat3.id Mat3.id 1 1 1 0 1 0 0 0 1).add
        (rank1Tensor333 1 1 0 0 1 1 0 1 1) :=
  rfl

/-- Strassen's commutator matrix is strictly nonzero at entry `(0, 2)` on `strassenWitnessT4`. -/
theorem strassen_rank4_witness_comm_nonzero :
    (strassenComm strassenWitnessT4).m02 = 1 := by
  decide

/-- Exact rank > 3 obstruction over `Int` and `Q`: NO nonzero integer scaling `c * T4`
    has a rank-<=3 decomposition (certifying `rank_Q(T4) = 4` exactly!). -/
theorem strassen_rank4_witness_not_rank3_scaled (c : Int) (hc : c ≠ 0)
    (U V : Mat3) (w00 w01 w02 w10 w11 w12 w20 w21 w22 : Int) :
    rank3Tensor333 U V w00 w01 w02 w10 w11 w12 w20 w21 w22 ≠
      strassenWitnessT4.scale c := by
  intro hEq
  have hComm : strassenComm (strassenWitnessT4.scale c) = Mat3.zero := by
    rw [← hEq]
    exact strassen_rank3_commutator_zero U V w00 w01 w02 w10 w11 w12 w20 w21 w22
  rw [strassen_comm_homog4] at hComm
  have hEntry : (Mat3.scale ((c * c) * (c * c)) (strassenComm strassenWitnessT4)).m02 = 0 := by
    rw [hComm]; rfl
  dsimp [Mat3.scale] at hEntry
  rw [strassen_rank4_witness_comm_nonzero, Int.mul_one] at hEntry
  have hc2 : c * c ≠ 0 := Int.mul_ne_zero hc hc
  have hc4 : (c * c) * (c * c) ≠ 0 := Int.mul_ne_zero hc2 hc2
  exact hc4 hEntry

/-- All three 3x9 flattenings of `strassenWitnessT4` have a 3x3 minor of determinant `+1 ≠ 0`,
    proving every flattening has full rank 3 (so flattening minors cannot detect `rank > 3`). -/
theorem strassen_rank4_witness_full_flattening_ranks :
    let flat1Minor : Mat3 := strassenWitnessT4.A0
    let flat2Minor : Mat3 := strassenWitnessT4.A0
    let flat3Minor : Mat3 := ⟨
      strassenWitnessT4.A0.m00, strassenWitnessT4.A0.m01, strassenWitnessT4.A0.m22,
      strassenWitnessT4.A1.m00, strassenWitnessT4.A1.m01, strassenWitnessT4.A1.m22,
      strassenWitnessT4.A2.m00, strassenWitnessT4.A2.m01, strassenWitnessT4.A2.m22⟩
    flat1Minor.det = 1 ∧ flat2Minor.det = 1 ∧ flat3Minor.det = 1 := by
  decide

/-! ## 4. Vojta Linear-Dependence-to-Wronskian & Aronhold Hesse-Pencil Formal Core -/

/-- Exact 3x3 Wronskian determinant of `(f0, f1, f2)` with first and second derivatives. -/
def wronskian3 (f0 f1 f2 df0 df1 df2 ddf0 ddf1 ddf2 : Int) : Int :=
  (Mat3.mk f0 df0 ddf0 f1 df1 ddf1 f2 df2 ddf2).det

/-- Any discovered nontrivial constant-coefficient linear dependence `c0*f0 + c1*f1 + c2*f2 = 0`
    (preserved under differentiation, with `c0 ≠ 0`) forces the 3x3 Wronskian to vanish! -/
theorem linear_dep_forces_wronskian3_zero (c0 c1 c2 f0 f1 f2 df0 df1 df2 ddf0 ddf1 ddf2 : Int)
    (hc0 : c0 ≠ 0)
    (h0 : c0 * f0 + c1 * f1 + c2 * f2 = 0)
    (h1 : c0 * df0 + c1 * df1 + c2 * df2 = 0)
    (h2 : c0 * ddf0 + c1 * ddf1 + c2 * ddf2 = 0) :
    wronskian3 f0 f1 f2 df0 df1 df2 ddf0 ddf1 ddf2 = 0 := by
  have hMul : c0 * wronskian3 f0 f1 f2 df0 df1 df2 ddf0 ddf1 ddf2 = 0 := by
    dsimp [wronskian3, Mat3.det]
    grind
  rcases Int.mul_eq_zero.mp hMul with hc | hw
  · exact absurd hc hc0
  · exact hw

/-- Special case: a discovered pair subsum `f0 + f1 = 0` annihilates the 3x3 Wronskian. -/
theorem pair_subsum_forces_wronskian3_zero (f0 f1 f2 df0 df1 df2 ddf0 ddf1 ddf2 : Int)
    (h0 : f0 + f1 = 0) (h1 : df0 + df1 = 0) (h2 : ddf0 + ddf1 = 0) :
    wronskian3 f0 f1 f2 df0 df1 df2 ddf0 ddf1 ddf2 = 0 := by
  exact linear_dep_forces_wronskian3_zero 1 1 0 f0 f1 f2 df0 df1 df2 ddf0 ddf1 ddf2
    (by decide) (by grind) (by grind) (by grind)

/-- Ternary cubic form `∑ c_{ijk} x^i y^j z^k` (10 coefficients). -/
structure TernaryCubic where
  c300 : Int
  c210 : Int
  c201 : Int
  c120 : Int
  c111 : Int
  c102 : Int
  c030 : Int
  c021 : Int
  c012 : Int
  c003 : Int

/-- Aronhold's classical 25-term degree-4 invariant `S` defining the secant hypersurface
    `σ_3(v_3(P^2))` of ternary cubics of border Waring rank ≤ 3 (primitive `Int` form). -/
def aronholdS (f : TernaryCubic) : Int :=
  144 * f.c300 * f.c120 * f.c021 * f.c003
  - 48 * f.c300 * f.c120 * f.c012 * f.c012
  - 216 * f.c300 * f.c111 * f.c030 * f.c003
  + 24 * f.c300 * f.c111 * f.c021 * f.c012
  + 144 * f.c300 * f.c102 * f.c030 * f.c012
  - 48 * f.c300 * f.c102 * f.c021 * f.c021
  - 48 * f.c210 * f.c210 * f.c021 * f.c003
  + 16 * f.c210 * f.c210 * f.c012 * f.c012
  + 144 * f.c210 * f.c201 * f.c030 * f.c003
  - 16 * f.c210 * f.c201 * f.c021 * f.c012
  + 24 * f.c210 * f.c120 * f.c111 * f.c003
  - 16 * f.c210 * f.c120 * f.c102 * f.c012
  - 8 * f.c210 * f.c111 * f.c111 * f.c012
  + 24 * f.c210 * f.c111 * f.c102 * f.c021
  - 48 * f.c210 * f.c102 * f.c102 * f.c030
  - 48 * f.c201 * f.c201 * f.c030 * f.c012
  + 16 * f.c201 * f.c201 * f.c021 * f.c021
  - 48 * f.c201 * f.c120 * f.c120 * f.c003
  + 24 * f.c201 * f.c120 * f.c111 * f.c012
  - 16 * f.c201 * f.c120 * f.c102 * f.c021
  - 8 * f.c201 * f.c111 * f.c111 * f.c021
  + 24 * f.c201 * f.c111 * f.c102 * f.c030
  + 16 * f.c120 * f.c120 * f.c102 * f.c102
  - 8 * f.c120 * f.c111 * f.c111 * f.c102
  + f.c111 * f.c111 * f.c111 * f.c111

/-- Hesse pencil `x^3 + y^3 + z^3 + 6*m*x*y*z`. -/
def hesseCubic (m : Int) : TernaryCubic :=
  ⟨1, 0, 0, 0, 6 * m, 0, 1, 0, 0, 1⟩

/-- Exact evaluation of Aronhold's degree-4 invariant on the entire Hesse pencil:
    `S(x^3 + y^3 + z^3 + 6*m*x*y*z) = 1296 * (m^4 - m)`. -/
theorem aronhold_hesse_pencil_formula (m : Int) :
    aronholdS (hesseCubic m) = 1296 * (m * m * m * m - m) := by
  dsimp [aronholdS, hesseCubic]
  grind

/-- Properness and separation of `V(S)`: Fermat cubic (`m = 0`) and equianharmonic Hesse
    fiber (`m = 1`) vanish (`S = 0`), while `m = 2` gives `S = 18144 ≠ 0`. -/
theorem aronhold_fermat_zero_and_hesse_proper :
    aronholdS (hesseCubic 0) = 0 ∧
    aronholdS (hesseCubic 1) = 0 ∧
    aronholdS (hesseCubic 2) = 18144 ∧
    aronholdS (hesseCubic 2) ≠ 0 := by
  decide

end CHS02
