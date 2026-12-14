import Instruments
import Private

set_option autoImplicit false
noncomputable section
open Matrix Finset
open scoped ComplexOrder
open scoped Classical
namespace AT07

/-- One round consists of a private Alice bit, a paid Alice word and
    a Bob outcome. The next round may use Bob's public answer. -/
structure AView where
  localBits : Tape
  received : List Tape

structure BView where
  privateBits : Tape
  reports : List Tape

structure Controller (n r : Type) [Fintype n] [DecidableEq n] where
  alice : AView → Bool → Matrix n n ℂ
  complete : ∀ a, ∑ i, (alice a i)ᴴ * alice a i = 1
  report : AView → Bool → Tape
  /-- At a legal appointment the code is fixed by Bob's view. -/
  decoder : BView → Tape → Option (Tape × Tape)
  answer : BView → Tape → Bool → Tape
  right : BView → Tape → Bool → Matrix r r ℂ

variable {n r : Type} [Fintype n] [DecidableEq n] [Fintype r]

/-- product z means the already fixed Bob rows act by congruence on
    Alice's column Gram. The reference identity is included in z. -/
def product (z : Matrix r r ℂ) (X : Matrix n r ℂ) := zᴴ * (Xᴴ * X) * z

def advanceA (a : AView) (i : Bool) (w : Tape) : AView :=
  ⟨i :: a.localBits, w :: a.received⟩
def advanceB (b : BView) (j : Bool) (w : Tape) : BView :=
  ⟨j :: b.privateBits, w :: b.reports⟩

variable (P : Controller n r)

/-- Multiply one Kraus row per Bob outcome, without knowing Alice's
    private record. A missing codeword rejects the entire guessed suffix. -/
def rows : Tape → BView → Tape → Matrix r r ℂ → Matrix r r ℂ
  | [], _, _, z => z
  | j::js, b, s, z =>
    match P.decoder b s with
    | none => 0
    | some (w,t) => rows js (advanceB b j w) t (z * P.right b w j)

/-- Selected CP output for one Bob record. The real Alice word is
    computed from her own record. Its equality with the guessed word
    is tested before feeding the paid answer back to her. -/
def selected : Tape → AView → BView → Tape → Matrix n r ℂ →
    Matrix r r ℂ → Matrix r r ℂ
  | [], _, _, _, X, z => product z X
  | j::js, a, b, s, X, z =>
    match P.decoder b s with
    | none => 0
    | some (w,t) => ∑ i : Bool, if P.report a i = w then
        selected js (advanceA a i (P.answer b w j)) (advanceB b j w)
          t (P.alice a i * X) (z * P.right b w j) else 0

omit [DecidableEq n] in
theorem productPositive (z : Matrix r r ℂ) (X : Matrix n r ℂ) :
    (product z X).PosSemidef :=
  (posSemidef_conjTranspose_mul_self X).conjTranspose_mul_mul_same z

theorem productSplit (a : AView) (z : Matrix r r ℂ) (X : Matrix n r ℂ) :
    ∑ i, product z (P.alice a i * X) = product z X := by
  unfold product
  rw [← Matrix.sum_mul, ← Matrix.mul_sum, AT06.gramInstrument _ (P.complete a)]

theorem selectedPositive (js : Tape) (a : AView) (b : BView) (s : Tape)
    (X : Matrix n r ℂ) (z : Matrix r r ℂ) : (selected P js a b s X z).PosSemidef := by
  induction js generalizing a b s X z with
  | nil => exact productPositive z X
  | cons j js ih =>
    rw [selected]
    cases e : P.decoder b s with
    | none => exact Matrix.PosSemidef.zero
    | some wt =>
      obtain ⟨w,t⟩ := wt
      apply Matrix.posSemidef_sum
      intro i _
      split
      · apply ih
      · exact Matrix.PosSemidef.zero

theorem productDomination (js : Tape) (a : AView) (b : BView) (s : Tape)
    (X : Matrix n r ℂ) (z : Matrix r r ℂ) :
    (product (rows P js b s z) X - selected P js a b s X z).PosSemidef := by
  induction js generalizing a b s X z with
  | nil =>
    rw [rows, selected, sub_self]
    exact Matrix.PosSemidef.zero
  | cons j js ih =>
    rw [rows, selected]
    cases e : P.decoder b s with
    | none =>
      simp only [sub_zero]
      exact productPositive 0 X
    | some wt =>
      obtain ⟨w,t⟩ := wt
      dsimp only
      rw [← productSplit P a, ← Finset.sum_sub_distrib]
      apply Matrix.posSemidef_sum
      intro i _
      split
      · apply ih
      · rw [sub_zero]
        apply productPositive

/-- Actual chronological word for fixed private histories. Only the
    answer, never Bob's private bit, enters Alice's next view. -/
def sent : Tape → Tape → AView → BView → Tape
  | i::xs, j::js, a, b =>
    let w := P.report a i
    w ++ sent xs js (advanceA a i (P.answer b w j)) (advanceB b j w)
  | _, _, _, _ => []

def agrees : Tape → Tape → AView → BView → Tape → Prop
  | i::xs, j::js, a, b, s =>
    let w := P.report a i
    ∃ t, P.decoder b s = some (w,t) ∧
      agrees xs js (advanceA a i (P.answer b w j)) (advanceB b j w) t
  | _, _, _, _, _ => True

/-- The prefix interface need only hold for reachable histories. -/
def Legal : Tape → Tape → AView → BView → Prop
  | i::xs, j::js, a, b =>
    let w := P.report a i
    (∀ s t, P.decoder b s = some (w,t) ↔ s = w ++ t) ∧
      Legal xs js (advanceA a i (P.answer b w j)) (advanceB b j w)
  | _, _, _, _ => True

omit [Fintype r] in
theorem actualPrefix (xs js : Tape) (a : AView) (b : BView) (s : Tape)
    (h : Legal P xs js a b) :
    agrees P xs js a b s ↔ ∃ t, s = sent P xs js a b ++ t := by
  induction xs generalizing js a b s with
  | nil => simp [sent, agrees]
  | cons i xs ih =>
    cases js with
    | nil => simp [sent, agrees]
    | cons j js =>
      simp only [Legal] at h
      simp only [agrees, sent, h.1, ih _ _ _ _ h.2, List.append_assoc]
      constructor
      · rintro ⟨t, rfl, u, rfl⟩
        exact ⟨u, rfl⟩
      · rintro ⟨u, rfl⟩
        exact ⟨_, rfl, u, rfl⟩

theorem prefixPay (p s : Tape) (q : ℝ) :
    keep p s q = if (∃ t, s = p ++ t) then q else 0 := by
  classical
  induction p generalizing s with
  | nil => simp [keep]
  | cons i p ih =>
    cases s with
    | nil => simp [keep]
    | cons j s =>
      by_cases e : i = j
      · subst j; simp [keep, ih]
      · simp [keep, e, Ne.symm e]

omit [Fintype r] in
/-- The input is an actual finite ensemble indexed by separate local
    histories. No independence between their quantum outcomes is assumed. -/
theorem privateMass {ι : Type} [Fintype ι] (axs bs : ι → Tape)
    (a : AView) (b : BView) (q : ι → ℝ) (N : ℕ) (C : ℝ)
    (ok : ∀ i, Legal P (axs i) (bs i) a b)
    (fits : ∀ i, (sent P (axs i) (bs i) a b).length ≤ N)
    (cap : ∀ s : Tape, s.length = N →
      ∑ i, (if agrees P (axs i) (bs i) a b s then q i else 0) ≤ C) :
    ∑ i, q i / 2^(sent P (axs i) (bs i) a b).length ≤ C := by
  classical
  apply guessedMass _ _ _ _ fits
  intro s hs
  convert cap s hs using 1
  apply Finset.sum_congr rfl
  intro i _
  rw [prefixPay, actualPrefix P _ _ _ _ _ (ok i)]

end AT07

#print axioms AT07.productPositive
#print axioms AT07.productSplit
#print axioms AT07.selectedPositive
#print axioms AT07.productDomination
#print axioms AT07.actualPrefix
#print axioms AT07.prefixPay
#print axioms AT07.privateMass
