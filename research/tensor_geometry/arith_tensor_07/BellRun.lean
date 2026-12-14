import Receiver

set_option autoImplicit false
noncomputable section
open Matrix Finset
open scoped ComplexOrder Kronecker Classical
namespace AT07

theorem overMono (k : ℕ) (f g : Tape → ℝ) (h : ∀ t, t.length = k → f t ≤ g t) :
    overBits k f ≤ overBits k g := by
  induction k generalizing f g with
  | zero => exact h [] rfl
  | succ k ih =>
    rw [overBits, overBits]
    apply sum_le_sum
    intro j _
    exact ih _ _ (fun t ht => h _ (by simp [ht]))

theorem overCong (k : ℕ) (f g : Tape → ℝ) (h : ∀ t, t.length = k → f t = g t) :
    overBits k f = overBits k g :=
  le_antisymm (overMono k f g fun t ht => (h t ht).le)
    (overMono k g f fun t ht => (h t ht).ge)

theorem overMean (N k : ℕ) (f : Tape → Tape → ℝ) :
    mean N (fun s => overBits k (fun t => f t s)) =
      overBits k (fun t => mean N (f t)) := by
  induction k generalizing f with
  | zero => rfl
  | succ k ih =>
    simp only [overBits]
    rw [meanSum N (fun j s => overBits k fun t => f (j::t) s)]
    exact sum_congr rfl fun j _ => ih (fun t => f (j::t))

theorem overMul (k : ℕ) (a : ℝ) (f : Tape → ℝ) :
    overBits k (fun t => a*f t) = a*overBits k f := by
  induction k generalizing f with
  | zero => rfl
  | succ k ih =>
    simp only [overBits, ih (fun t => f (_::t)), Finset.mul_sum]

variable {n b : Type} [Fintype n] [DecidableEq n] [Fintype b] [DecidableEq b]

/-- Pairing with the unnormalized maximally entangled vector. -/
def bell (Y : Matrix (b × b) (b × b) ℂ) :=
  ∑ i, ∑ j, (Y (i,i) (j,j)).re

theorem bellMono (Y D : Matrix (b × b) (b × b) ℂ)
    (h : (D-Y).PosSemidef) : bell Y ≤ bell D := by
  let v : b × b → ℂ := fun ij => if ij.1 = ij.2 then 1 else 0
  have t := (Complex.nonneg_iff.mp (h.dotProduct_mulVec_nonneg v)).1
  simp [v, dotProduct, Matrix.mulVec, Fintype.sum_prod_type,
    ite_mul, mul_ite, Complex.re_sum, Finset.sum_sub_distrib] at t
  exact t

omit [DecidableEq b] in
theorem bellSum (Y : Bool → Matrix (b × b) (b × b) ℂ) :
    bell (∑ i, Y i) = ∑ i, bell (Y i) := by
  simp only [Fintype.sum_bool, bell, Matrix.add_apply, Complex.add_re,
    Finset.sum_add_distrib]

theorem bellFlat (D : Matrix b b ℂ) :
    (Fintype.card b:ℝ)*bell ((1 : Matrix b b ℂ) ⊗ₖ D) =
    (trace ((1 : Matrix b b ℂ) ⊗ₖ D)).re := by
  simp [bell, Matrix.kroneckerMap_apply, one_apply, ite_mul, apply_ite Complex.re,
    Matrix.trace, Complex.re_sum, Fintype.sum_prod_type]

variable (P : Controller n (b × b))

/-- Actual path. No tape is used. Alice's and Bob's bits choose their own
    rows. Only the paid word and answer enter the opposite views. -/
def actual : Tape → Tape → AView → BView → Matrix n (b × b) ℂ →
    Matrix (b × b) (b × b) ℂ → ℝ
  | i::xs, j::js, a, h, X, z =>
    let w := P.report a i
    actual xs js (advanceA a i (P.answer h w j)) (advanceB h j w)
      (P.alice a i * X) (z * P.right h w j)
  | _, _, _, _, X, z => bell (product z X)

omit [DecidableEq b] in
/-- Decompose a simulated subinstrument into precisely the agreeing real leaves. -/
theorem realLeaves (js : Tape) (a : AView) (h : BView) (s : Tape)
    (X : Matrix n (b × b) ℂ) (z : Matrix (b × b) (b × b) ℂ) :
    bell (selected P js a h s X z) = overBits js.length (fun xs =>
      if agrees P xs js a h s then actual P xs js a h X z else 0) := by
  induction js generalizing a h s X z with
  | nil => simp [overBits, agrees, selected, actual]
  | cons j js ih =>
    rw [List.length_cons, overBits, selected]
    cases e : P.decoder h s with
    | none => simp [agrees, e, bell, emptyRows]
    | some wt =>
      obtain ⟨w,t⟩ := wt
      dsimp only
      rw [bellSum]
      apply sum_congr rfl
      intro i _
      by_cases ok : P.report a i = w
      · simp only [ok, ite_true, agrees, e, Option.some.injEq, Prod.mk.injEq,
          true_and, exists_eq_left', actual]
        rw [ih]
      · simp [ok, Ne.symm ok, agrees, e, bell, emptyRows]

theorem bobRows (locality : ∀ h w j, ∃ K : Matrix b b ℂ,
      P.right h w j = (1 : Matrix b b ℂ) ⊗ₖ K)
    (js : Tape) (h : BView) (s : Tape) (W : Matrix b b ℂ) :
    ∃ K : Matrix b b ℂ, rows P js h s ((1 : Matrix b b ℂ) ⊗ₖ W) =
        (1 : Matrix b b ℂ) ⊗ₖ K := by
  induction js generalizing h s W with
  | nil => exact ⟨W,rfl⟩
  | cons j js ih =>
    rw [rows]
    cases e : P.decoder h s with
    | none => exact ⟨0,by simp⟩
    | some wt =>
      obtain ⟨w,t⟩ := wt
      obtain ⟨K,hK⟩ := locality h w j
      dsimp only
      rw [hK, ← mul_kronecker_mul, Matrix.one_mul]
      apply ih

end AT07

#print axioms AT07.overMono
#print axioms AT07.overCong
#print axioms AT07.overMean
#print axioms AT07.overMul
#print axioms AT07.bellMono
#print axioms AT07.bellSum
#print axioms AT07.bellFlat
#print axioms AT07.realLeaves
#print axioms AT07.bobRows
