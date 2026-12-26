/-
HN-SHOR-CERT-01 — Generic Instrument Equality, Exact Sign-Restoration
Counterexamples, Witness Multiplicity, and Multidimensional Resource Accounting

Mechanized in pure standalone Lean 4.34.1 (zero Mathlib dependency, zero sorry,
zero warnings, standard Lean 4 axioms only). All theorems are abstract and
target-agnostic: no cryptographic key-recovery circuit or challenge submission
is constructed.

Sections:
  1. Exact rationals (Q) and Gaussian rationals (QGauss = Q[i])
  2. Abstract positive-definite star fields (PosStarField) & finite sums
  3. General rank-one Choi / instrument equality criterion (discharging
     HN-ASTRA-01-AUDIT-02 over any PosStarField, instantiated for Q and Q[i])
  4. Exact 2D sign-restoration & branch-Gram counterexamples (both normalized
     unit-trace Q[i] instruments and exact integer equiprobable matrices)
  5. Signed witness & transcript multiplicity obstructions
  6. Static support vs live peak width vs discrete spacetime area separation
  7. Toy straight-line adaptive circuit cost model (mirroring ShorECDLP
     CostModel / ExtendedContract / StraightLine) and Q*T invariance lemmas
  8. Fixed-input (D = 1) vs unknown-code (D >= 2) memory-cut obstruction
  9. EvalMath MAM-01/MAM-02 nonidentifiability, 5D Pareto incomparability of
     Naive vs Record @7d85a52, budget48 admissibility flip, and 2-hour verifier
     hard-feasibility boundary
-/

namespace HNSHOR01

/-! ## Section 1. Exact Rationals `Q` and Gaussian Rationals `QGauss` -/

structure QRaw where
  num : Int
  den : Nat
  den_pos : 0 < den

def qRel (a b : QRaw) : Prop :=
  a.num * (b.den : Int) = b.num * (a.den : Int)

private theorem qRel_refl (a : QRaw) : qRel a a := rfl

private theorem qRel_symm {a b : QRaw} (h : qRel a b) : qRel b a := h.symm

private theorem qRel_trans {a b c : QRaw} (hab : qRel a b) (hbc : qRel b c) : qRel a c := by
  unfold qRel at *
  have hbd : (b.den : Int) ≠ 0 := by have := b.den_pos; omega
  have h1 : a.num * (c.den : Int) * (b.den : Int) = c.num * (a.den : Int) * (b.den : Int) := by
    calc
      a.num * (c.den : Int) * (b.den : Int)
          = (a.num * (b.den : Int)) * (c.den : Int) := by grind
      _ = (b.num * (a.den : Int)) * (c.den : Int) := by rw [hab]
      _ = (b.num * (c.den : Int)) * (a.den : Int) := by grind
      _ = (c.num * (b.den : Int)) * (a.den : Int) := by rw [hbc]
      _ = c.num * (a.den : Int) * (b.den : Int) := by grind
  exact Int.eq_of_mul_eq_mul_right hbd h1

instance qSetoid : Setoid QRaw where
  r := qRel
  iseqv := ⟨qRel_refl, qRel_symm, qRel_trans⟩

def Q : Type := Quotient qSetoid

namespace Q

def mk (n : Int) (d : Nat) (hd : 0 < d) : Q :=
  Quotient.mk qSetoid ⟨n, d, hd⟩

def ofInt (n : Int) : Q :=
  mk n 1 (by decide)

def zero : Q := ofInt 0
def one : Q := ofInt 1

def addRaw (a b : QRaw) : QRaw :=
  ⟨a.num * (b.den : Int) + b.num * (a.den : Int), a.den * b.den, Nat.mul_pos a.den_pos b.den_pos⟩

def negRaw (a : QRaw) : QRaw :=
  ⟨-a.num, a.den, a.den_pos⟩

def mulRaw (a b : QRaw) : QRaw :=
  ⟨a.num * b.num, a.den * b.den, Nat.mul_pos a.den_pos b.den_pos⟩

def invRaw (a : QRaw) : QRaw :=
  if h : a.num = 0 then
    ⟨0, 1, by decide⟩
  else if a.num > 0 then
    ⟨(a.den : Int), a.num.natAbs, Int.natAbs_pos.mpr h⟩
  else
    ⟨-(a.den : Int), a.num.natAbs, Int.natAbs_pos.mpr h⟩

def add : Q → Q → Q :=
  Quotient.lift₂ (fun a b => Quotient.mk qSetoid (addRaw a b)) (by
    intro a₁ b₁ a₂ b₂ ha hb
    change qRel a₁ a₂ at ha
    change qRel b₁ b₂ at hb
    apply Quotient.sound
    change qRel (addRaw a₁ b₁) (addRaw a₂ b₂)
    unfold qRel addRaw at *
    simp only [Int.natCast_mul]
    calc
      (a₁.num * (b₁.den : Int) + b₁.num * (a₁.den : Int)) * ((a₂.den : Int) * (b₂.den : Int))
          = (a₁.num * (a₂.den : Int)) * ((b₁.den : Int) * (b₂.den : Int))
            + (b₁.num * (b₂.den : Int)) * ((a₁.den : Int) * (a₂.den : Int)) := by grind
      _ = (a₂.num * (a₁.den : Int)) * ((b₁.den : Int) * (b₂.den : Int))
            + (b₂.num * (b₁.den : Int)) * ((a₁.den : Int) * (a₂.den : Int)) := by rw [ha, hb]
      _ = (a₂.num * (b₂.den : Int) + b₂.num * (a₂.den : Int)) * ((a₁.den : Int) * (b₁.den : Int)) := by grind)

def neg : Q → Q :=
  Quotient.lift (fun a => Quotient.mk qSetoid (negRaw a)) (by
    intro a₁ a₂ ha
    change qRel a₁ a₂ at ha
    apply Quotient.sound
    change qRel (negRaw a₁) (negRaw a₂)
    unfold qRel negRaw at *
    grind)

def sub (x y : Q) : Q := add x (neg y)

def mul : Q → Q → Q :=
  Quotient.lift₂ (fun a b => Quotient.mk qSetoid (mulRaw a b)) (by
    intro a₁ b₁ a₂ b₂ ha hb
    change qRel a₁ a₂ at ha
    change qRel b₁ b₂ at hb
    apply Quotient.sound
    change qRel (mulRaw a₁ b₁) (mulRaw a₂ b₂)
    unfold qRel mulRaw at *
    simp only [Int.natCast_mul]
    calc
      a₁.num * b₁.num * ((a₂.den : Int) * (b₂.den : Int))
          = (a₁.num * (a₂.den : Int)) * (b₁.num * (b₂.den : Int)) := by grind
      _ = (a₂.num * (a₁.den : Int)) * (b₂.num * (b₁.den : Int)) := by rw [ha, hb]
      _ = a₂.num * b₂.num * ((a₁.den : Int) * (b₁.den : Int)) := by grind)

private theorem invRaw_mul_eq {a : QRaw} (h : a.num ≠ 0) :
    (invRaw a).num * a.num = (a.den : Int) * ((invRaw a).den : Int) := by
  unfold invRaw
  by_cases hp : a.num > 0
  · simp only [h, hp, ↓reduceDIte, ↓reduceIte]
    have habs : (a.num.natAbs : Int) = a.num := by omega
    rw [habs]
  · simp only [h, hp, ↓reduceDIte, ↓reduceIte]
    have habs : (a.num.natAbs : Int) = -a.num := by omega
    rw [habs]; grind

def inv : Q → Q :=
  Quotient.lift (fun a => Quotient.mk qSetoid (invRaw a)) (by
    intro a₁ a₂ ha
    change qRel a₁ a₂ at ha
    apply Quotient.sound
    change qRel (invRaw a₁) (invRaw a₂)
    unfold qRel at ha
    by_cases h1 : a₁.num = 0
    · have h2 : a₂.num = 0 := by
        have hd1 : (a₁.den : Int) ≠ 0 := by have := a₁.den_pos; omega
        rw [h1, Int.zero_mul] at ha
        rcases Int.mul_eq_zero.mp ha.symm with h | h
        · exact h
        · exact absurd h hd1
      unfold qRel invRaw
      rw [dite_eq_left_iff.mpr (fun hn => absurd h1 hn),
          dite_eq_left_iff.mpr (fun hn => absurd h2 hn)]
    · have h2 : a₂.num ≠ 0 := by
        intro h2
        have hd2 : (a₂.den : Int) ≠ 0 := by have := a₂.den_pos; omega
        rw [h2, Int.zero_mul] at ha
        rcases Int.mul_eq_zero.mp ha with h | h
        · exact h1 h
        · exact hd2 h
      unfold qRel
      have hm1 := invRaw_mul_eq h1
      have hm2 := invRaw_mul_eq h2
      have hnz : a₁.num * a₂.num ≠ 0 := Int.mul_ne_zero h1 h2
      have hmul : (invRaw a₁).num * ((invRaw a₂).den : Int) * (a₁.num * a₂.num)
          = (invRaw a₂).num * ((invRaw a₁).den : Int) * (a₁.num * a₂.num) := by
        calc
          (invRaw a₁).num * ((invRaw a₂).den : Int) * (a₁.num * a₂.num)
              = ((invRaw a₁).num * a₁.num) * (((invRaw a₂).den : Int) * a₂.num) := by grind
          _ = ((a₁.den : Int) * ((invRaw a₁).den : Int)) * (((invRaw a₂).den : Int) * a₂.num) := by rw [hm1]
          _ = (a₂.num * (a₁.den : Int)) * (((invRaw a₁).den : Int) * ((invRaw a₂).den : Int)) := by grind
          _ = (a₁.num * (a₂.den : Int)) * (((invRaw a₁).den : Int) * ((invRaw a₂).den : Int)) := by rw [← ha]
          _ = ((a₂.den : Int) * ((invRaw a₂).den : Int)) * (((invRaw a₁).den : Int) * a₁.num) := by grind
          _ = ((invRaw a₂).num * a₂.num) * (((invRaw a₁).den : Int) * a₁.num) := by rw [← hm2]
          _ = (invRaw a₂).num * ((invRaw a₁).den : Int) * (a₁.num * a₂.num) := by grind
      exact Int.eq_of_mul_eq_mul_right hnz hmul)

def le : Q → Q → Prop :=
  Quotient.lift₂ (fun a b => a.num * (b.den : Int) ≤ b.num * (a.den : Int)) (by
    intro a₁ b₁ a₂ b₂ ha hb
    change qRel a₁ a₂ at ha
    change qRel b₁ b₂ at hb
    apply propext
    unfold qRel at ha hb
    have hd1 : (0 : Int) < (a₁.den : Int) := by have := a₁.den_pos; omega
    have hd2 : (0 : Int) < (a₂.den : Int) := by have := a₂.den_pos; omega
    have he1 : (0 : Int) < (b₁.den : Int) := by have := b₁.den_pos; omega
    have he2 : (0 : Int) < (b₂.den : Int) := by have := b₂.den_pos; omega
    have hpos12 : (0 : Int) < (a₂.den : Int) * (b₂.den : Int) := Int.mul_pos hd2 he2
    have hpos11 : (0 : Int) < (a₁.den : Int) * (b₁.den : Int) := Int.mul_pos hd1 he1
    have hL : a₁.num * (b₁.den : Int) * ((a₂.den : Int) * (b₂.den : Int))
        = a₂.num * (b₂.den : Int) * ((a₁.den : Int) * (b₁.den : Int)) := by
      calc
        a₁.num * (b₁.den : Int) * ((a₂.den : Int) * (b₂.den : Int))
            = (a₁.num * (a₂.den : Int)) * ((b₁.den : Int) * (b₂.den : Int)) := by grind
        _ = (a₂.num * (a₁.den : Int)) * ((b₁.den : Int) * (b₂.den : Int)) := by rw [ha]
        _ = a₂.num * (b₂.den : Int) * ((a₁.den : Int) * (b₁.den : Int)) := by grind
    have hR : b₁.num * (a₁.den : Int) * ((a₂.den : Int) * (b₂.den : Int))
        = b₂.num * (a₂.den : Int) * ((a₁.den : Int) * (b₁.den : Int)) := by
      calc
        b₁.num * (a₁.den : Int) * ((a₂.den : Int) * (b₂.den : Int))
            = (b₁.num * (b₂.den : Int)) * ((a₁.den : Int) * (a₂.den : Int)) := by grind
        _ = (b₂.num * (b₁.den : Int)) * ((a₁.den : Int) * (a₂.den : Int)) := by rw [hb]
        _ = b₂.num * (a₂.den : Int) * ((a₁.den : Int) * (b₁.den : Int)) := by grind
    constructor
    · intro hle
      have hmul := Int.mul_le_mul_of_nonneg_right hle (Int.le_of_lt hpos12)
      rw [hL, hR] at hmul
      exact Int.le_of_mul_le_mul_right hmul hpos11
    · intro hle
      have hmul := Int.mul_le_mul_of_nonneg_right hle (Int.le_of_lt hpos11)
      rw [← hL, ← hR] at hmul
      exact Int.le_of_mul_le_mul_right hmul hpos12)

instance : Zero Q := ⟨Q.zero⟩
instance : One Q := ⟨Q.one⟩
instance : Add Q := ⟨Q.add⟩
instance : Neg Q := ⟨Q.neg⟩
instance : Sub Q := ⟨Q.sub⟩
instance : Mul Q := ⟨Q.mul⟩
instance : LE Q := ⟨Q.le⟩

theorem add_comm (x y : Q) : x + y = y + x := by
  induction x using Quotient.ind with
  | _ a =>
    induction y using Quotient.ind with
    | _ b =>
      apply Quotient.sound
      change qRel (addRaw a b) (addRaw b a)
      unfold qRel addRaw; simp only [Int.natCast_mul]; grind

theorem add_assoc (x y z : Q) : (x + y) + z = x + (y + z) := by
  induction x using Quotient.ind with
  | _ a =>
    induction y using Quotient.ind with
    | _ b =>
      induction z using Quotient.ind with
      | _ c =>
        apply Quotient.sound
        change qRel (addRaw (addRaw a b) c) (addRaw a (addRaw b c))
        unfold qRel addRaw; simp only [Int.natCast_mul]; grind

theorem zero_add (x : Q) : 0 + x = x := by
  induction x using Quotient.ind with
  | _ a =>
    apply Quotient.sound
    change qRel (addRaw ⟨0, 1, by decide⟩ a) a
    unfold qRel addRaw; simp only [Int.natCast_mul]; grind

theorem add_neg_cancel (x : Q) : x + (-x) = 0 := by
  induction x using Quotient.ind with
  | _ a =>
    apply Quotient.sound
    change qRel (addRaw a (negRaw a)) ⟨0, 1, by decide⟩
    unfold qRel addRaw negRaw; simp only [Int.natCast_mul]; grind

theorem mul_comm (x y : Q) : x * y = y * x := by
  induction x using Quotient.ind with
  | _ a =>
    induction y using Quotient.ind with
    | _ b =>
      apply Quotient.sound
      change qRel (mulRaw a b) (mulRaw b a)
      unfold qRel mulRaw; simp only [Int.natCast_mul]; grind

theorem mul_assoc (x y z : Q) : (x * y) * z = x * (y * z) := by
  induction x using Quotient.ind with
  | _ a =>
    induction y using Quotient.ind with
    | _ b =>
      induction z using Quotient.ind with
      | _ c =>
        apply Quotient.sound
        change qRel (mulRaw (mulRaw a b) c) (mulRaw a (mulRaw b c))
        unfold qRel mulRaw; simp only [Int.natCast_mul]; grind

theorem one_mul (x : Q) : 1 * x = x := by
  induction x using Quotient.ind with
  | _ a =>
    apply Quotient.sound
    change qRel (mulRaw ⟨1, 1, by decide⟩ a) a
    unfold qRel mulRaw; simp only [Int.natCast_mul]; grind

theorem left_distrib (x y z : Q) : x * (y + z) = x * y + x * z := by
  induction x using Quotient.ind with
  | _ a =>
    induction y using Quotient.ind with
    | _ b =>
      induction z using Quotient.ind with
      | _ c =>
        apply Quotient.sound
        change qRel (mulRaw a (addRaw b c)) (addRaw (mulRaw a b) (mulRaw a c))
        unfold qRel addRaw mulRaw; simp only [Int.natCast_mul]; grind

theorem mul_inv_cancel (x : Q) (hx : x ≠ 0) : x * inv x = 1 := by
  induction x using Quotient.ind with
  | _ a =>
    have hnum : a.num ≠ 0 := by
      intro h0
      apply hx
      apply Quotient.sound
      change qRel a ⟨0, 1, by decide⟩
      unfold qRel; simp [h0]
    apply Quotient.sound
    change qRel (mulRaw a (invRaw a)) ⟨1, 1, by decide⟩
    unfold qRel mulRaw
    simp only [Int.natCast_mul]
    have hm := invRaw_mul_eq hnum
    grind

theorem one_ne_zero : (1 : Q) ≠ 0 := by
  intro h
  have hrel := Quotient.exact h
  change qRel ⟨1, 1, by decide⟩ ⟨0, 1, by decide⟩ at hrel
  unfold qRel at hrel
  simp at hrel

theorem le_refl (x : Q) : x ≤ x := by
  induction x using Quotient.ind with
  | _ a => exact Int.le_refl _

theorem zero_le_mul_self (x : Q) : (0 : Q) ≤ x * x := by
  induction x using Quotient.ind with
  | _ a =>
    change (0 : Int) * ((a.den * a.den : Nat) : Int) ≤ (a.num * a.num) * (1 : Int)
    have hsq : 0 ≤ a.num * a.num := by
      by_cases hp : 0 ≤ a.num
      · exact Int.mul_nonneg hp hp
      · have hn : 0 ≤ -a.num := by omega
        have hnn := Int.mul_nonneg hn hn
        grind
    omega

theorem mul_self_eq_zero (x : Q) (h : x * x = 0) : x = 0 := by
  induction x using Quotient.ind with
  | _ a =>
    have hrel := Quotient.exact h
    change qRel (mulRaw a a) ⟨0, 1, by decide⟩ at hrel
    unfold qRel mulRaw at hrel
    have ha0 : a.num * a.num = 0 := by simpa using hrel
    have hnum : a.num = 0 := by
      rcases Int.mul_eq_zero.mp ha0 with h | h <;> exact h
    apply Quotient.sound
    change qRel a ⟨0, 1, by decide⟩
    unfold qRel; simp [hnum]

theorem add_nonneg {x y : Q} (hx : 0 ≤ x) (hy : 0 ≤ y) : 0 ≤ x + y := by
  induction x using Quotient.ind with
  | _ a =>
    induction y using Quotient.ind with
    | _ b =>
      change (0 : Int) * (a.den : Int) ≤ a.num * (1 : Int) at hx
      change (0 : Int) * (b.den : Int) ≤ b.num * (1 : Int) at hy
      change (0 : Int) * ((a.den * b.den : Nat) : Int)
        ≤ (a.num * (b.den : Int) + b.num * (a.den : Int)) * (1 : Int)
      have ha' : 0 ≤ a.num := by omega
      have hb' : 0 ≤ b.num := by omega
      have hda : (0 : Int) ≤ (a.den : Int) := Int.natCast_nonneg a.den
      have hdb : (0 : Int) ≤ (b.den : Int) := Int.natCast_nonneg b.den
      have h1 := Int.mul_nonneg ha' hdb
      have h2 := Int.mul_nonneg hb' hda
      omega

theorem add_eq_zero_of_nonneg {x y : Q} (hx : 0 ≤ x) (hy : 0 ≤ y) (hxy : x + y = 0) :
    x = 0 ∧ y = 0 := by
  induction x using Quotient.ind with
  | _ a =>
    induction y using Quotient.ind with
    | _ b =>
      change (0 : Int) * (a.den : Int) ≤ a.num * (1 : Int) at hx
      change (0 : Int) * (b.den : Int) ≤ b.num * (1 : Int) at hy
      have hrel := Quotient.exact hxy
      change qRel (addRaw a b) ⟨0, 1, by decide⟩ at hrel
      unfold qRel addRaw at hrel
      have ha' : 0 ≤ a.num := by omega
      have hb' : 0 ≤ b.num := by omega
      have hda : (0 : Int) < (a.den : Int) := by have := a.den_pos; omega
      have hdb : (0 : Int) < (b.den : Int) := by have := b.den_pos; omega
      have h1 : 0 ≤ a.num * (b.den : Int) := Int.mul_nonneg ha' (Int.le_of_lt hdb)
      have h2 : 0 ≤ b.num * (a.den : Int) := Int.mul_nonneg hb' (Int.le_of_lt hda)
      have hsum : a.num * (b.den : Int) + b.num * (a.den : Int) = 0 := by
        simpa using hrel
      have hz1 : a.num * (b.den : Int) = 0 := by omega
      have hz2 : b.num * (a.den : Int) = 0 := by omega
      have han : a.num = 0 := by
        rcases Int.mul_eq_zero.mp hz1 with h | h
        · exact h
        · omega
      have hbn : b.num = 0 := by
        rcases Int.mul_eq_zero.mp hz2 with h | h
        · exact h
        · omega
      constructor
      · apply Quotient.sound; change qRel a ⟨0, 1, by decide⟩; unfold qRel; simp [han]
      · apply Quotient.sound; change qRel b ⟨0, 1, by decide⟩; unfold qRel; simp [hbn]

theorem mul_zero (x : Q) : x * 0 = 0 := by
  induction x using Quotient.ind with
  | _ a =>
    apply Quotient.sound
    change qRel (mulRaw a ⟨0, 1, by decide⟩) ⟨0, 1, by decide⟩
    unfold qRel mulRaw; simp

theorem zero_mul (x : Q) : 0 * x = 0 := by
  rw [mul_comm, mul_zero]

theorem neg_mul (x y : Q) : (-x) * y = -(x * y) := by
  induction x using Quotient.ind with
  | _ a =>
    induction y using Quotient.ind with
    | _ b =>
      apply Quotient.sound
      change qRel (mulRaw (negRaw a) b) (negRaw (mulRaw a b))
      unfold qRel mulRaw negRaw; simp only [Int.natCast_mul]; grind

theorem mul_neg (x y : Q) : x * (-y) = -(x * y) := by
  rw [mul_comm, neg_mul, mul_comm]

theorem neg_neg (x : Q) : -(-x) = x := by
  induction x using Quotient.ind with
  | _ a =>
    apply Quotient.sound
    change qRel (negRaw (negRaw a)) a
    unfold qRel negRaw; grind

theorem right_distrib (x y z : Q) : (x + y) * z = x * z + y * z := by
  rw [mul_comm, left_distrib, mul_comm z x, mul_comm z y]

theorem add_zero (x : Q) : x + 0 = x := by
  rw [add_comm, zero_add]

theorem mul_one (x : Q) : x * 1 = x := by
  rw [mul_comm, one_mul]

theorem neg_add (x y : Q) : -(x + y) = (-x) + (-y) := by
  induction x using Quotient.ind with
  | _ a =>
    induction y using Quotient.ind with
    | _ b =>
      apply Quotient.sound
      change qRel (negRaw (addRaw a b)) (addRaw (negRaw a) (negRaw b))
      unfold qRel addRaw negRaw; simp only [Int.natCast_mul]; grind

theorem neg_zero : -(0 : Q) = 0 := by
  apply Quotient.sound
  change qRel (negRaw ⟨0, 1, by decide⟩) ⟨0, 1, by decide⟩
  unfold qRel negRaw; simp

end Q

/-- Exact Gaussian rationals `Q[i] = Q × Q`, closed under conjugation, norm-squared,
and field inversion. -/
@[ext]
structure QGauss where
  re : Q
  im : Q

namespace QGauss

def ofQ (r : Q) : QGauss := ⟨r, 0⟩
def zero : QGauss := ⟨0, 0⟩
def one : QGauss := ⟨1, 0⟩

def add (a b : QGauss) : QGauss := ⟨a.re + b.re, a.im + b.im⟩
def neg (a : QGauss) : QGauss := ⟨-a.re, -a.im⟩
def sub (a b : QGauss) : QGauss := add a (neg b)
def mul (a b : QGauss) : QGauss :=
  ⟨a.re * b.re + (-(a.im * b.im)), a.re * b.im + a.im * b.re⟩
def conj (a : QGauss) : QGauss := ⟨a.re, -a.im⟩
def nsq (a : QGauss) : Q := a.re * a.re + a.im * a.im
def inv (a : QGauss) : QGauss :=
  let d := Q.inv (nsq a)
  ⟨a.re * d, (-(a.im)) * d⟩

instance : Zero QGauss := ⟨zero⟩
instance : One QGauss := ⟨one⟩
instance : Add QGauss := ⟨add⟩
instance : Neg QGauss := ⟨neg⟩
instance : Sub QGauss := ⟨sub⟩
instance : Mul QGauss := ⟨mul⟩

theorem nsq_nonneg (a : QGauss) : (0 : Q) ≤ nsq a :=
  Q.add_nonneg (Q.zero_le_mul_self a.re) (Q.zero_le_mul_self a.im)

theorem nsq_eq_zero (a : QGauss) (h : nsq a = 0) : a = 0 := by
  have hboth := Q.add_eq_zero_of_nonneg (Q.zero_le_mul_self a.re) (Q.zero_le_mul_self a.im) h
  exact QGauss.ext (Q.mul_self_eq_zero a.re hboth.1) (Q.mul_self_eq_zero a.im hboth.2)

theorem conj_mul_self (a : QGauss) : conj a * a = ofQ (nsq a) := by
  apply QGauss.ext
  · change a.re * a.re + -((-a.im) * a.im) = a.re * a.re + a.im * a.im
    rw [Q.neg_mul, Q.neg_neg]
  · change a.re * a.im + (-a.im) * a.re = 0
    rw [Q.neg_mul, Q.mul_comm a.im a.re, Q.add_neg_cancel]

theorem mul_inv_cancel (a : QGauss) (ha : a ≠ 0) : a * inv a = 1 := by
  have hnsq : nsq a ≠ 0 := fun h => ha (nsq_eq_zero a h)
  have hdi : nsq a * Q.inv (nsq a) = 1 := Q.mul_inv_cancel (nsq a) hnsq
  apply QGauss.ext
  · change a.re * (a.re * Q.inv (nsq a)) + -(a.im * ((-a.im) * Q.inv (nsq a))) = 1
    rw [Q.neg_mul a.im (Q.inv (nsq a)), Q.mul_neg a.im, Q.neg_neg,
      ← Q.mul_assoc, ← Q.mul_assoc, ← Q.right_distrib]
    exact hdi
  · change a.re * ((-a.im) * Q.inv (nsq a)) + a.im * (a.re * Q.inv (nsq a)) = 0
    rw [Q.neg_mul a.im, Q.mul_neg a.re, ← Q.mul_assoc, ← Q.mul_assoc,
      Q.mul_comm a.im a.re, Q.add_comm, Q.add_neg_cancel]

end QGauss

/-! ## Section 2. Abstract Positive-Definite Star Fields & Finite Sums -/

/-- A commutative star-field `F` equipped with a positive-definite real-valued
norm-squared `nsq : F → R` embedded faithfully into `F`. Instantiated concretely
for `Q` and `Q[i]` below; captures `R` and `C` axiomatically. -/
structure PosStarField (F R : Type) where
  fZero : F
  fOne : F
  fAdd : F → F → F
  fNeg : F → F
  fMul : F → F → F
  fInv : F → F
  conj : F → F
  rZero : R
  rOne : R
  rAdd : R → R → R
  rMul : R → R → R
  rLe : R → R → Prop
  nsq : F → R
  embed : R → F
  fAdd_comm : ∀ a b, fAdd a b = fAdd b a
  fAdd_assoc : ∀ a b c, fAdd (fAdd a b) c = fAdd a (fAdd b c)
  fZero_add : ∀ a, fAdd fZero a = a
  fAdd_neg : ∀ a, fAdd a (fNeg a) = fZero
  fMul_comm : ∀ a b, fMul a b = fMul b a
  fMul_assoc : ∀ a b c, fMul (fMul a b) c = fMul a (fMul b c)
  fOne_mul : ∀ a, fMul fOne a = a
  fLeft_distrib : ∀ a b c, fMul a (fAdd b c) = fAdd (fMul a b) (fMul a c)
  fMul_inv : ∀ a, a ≠ fZero → fMul a (fInv a) = fOne
  conj_add : ∀ a b, conj (fAdd a b) = fAdd (conj a) (conj b)
  conj_mul : ∀ a b, conj (fMul a b) = fMul (conj a) (conj b)
  conj_conj : ∀ a, conj (conj a) = a
  conj_zero : conj fZero = fZero
  rAdd_comm : ∀ x y, rAdd x y = rAdd y x
  rAdd_assoc : ∀ x y z, rAdd (rAdd x y) z = rAdd x (rAdd y z)
  rZero_add : ∀ x, rAdd rZero x = x
  rMul_comm : ∀ x y, rMul x y = rMul y x
  rLeft_distrib : ∀ x y z, rMul x (rAdd y z) = rAdd (rMul x y) (rMul x z)
  rOne_mul : ∀ x, rMul rOne x = x
  rLe_refl : ∀ x, rLe x x
  rAdd_nonneg : ∀ {x y}, rLe rZero x → rLe rZero y → rLe rZero (rAdd x y)
  rAdd_eq_zero : ∀ {x y}, rLe rZero x → rLe rZero y → rAdd x y = rZero → x = rZero ∧ y = rZero
  nsq_nonneg : ∀ a, rLe rZero (nsq a)
  nsq_eq_zero : ∀ a, nsq a = rZero → a = fZero
  nsq_zero : nsq fZero = rZero
  embed_nsq : ∀ a, embed (nsq a) = fMul (conj a) a
  embed_zero : embed rZero = fZero
  embed_one : embed rOne = fOne
  embed_add : ∀ x y, embed (rAdd x y) = fAdd (embed x) (embed y)
  embed_mul : ∀ x y, embed (rMul x y) = fMul (embed x) (embed y)
  embed_inj : ∀ {x y}, embed x = embed y → x = y

namespace PosStarField

variable {F R : Type} (S : PosStarField F R)

def fSub (a b : F) : F := S.fAdd a (S.fNeg b)

theorem fAdd_zero (a : F) : S.fAdd a S.fZero = a := by
  rw [S.fAdd_comm, S.fZero_add]

theorem fMul_one (a : F) : S.fMul a S.fOne = a := by
  rw [S.fMul_comm, S.fOne_mul]

theorem fRight_distrib (a b c : F) :
    S.fMul (S.fAdd a b) c = S.fAdd (S.fMul a c) (S.fMul b c) := by
  rw [S.fMul_comm, S.fLeft_distrib, S.fMul_comm c a, S.fMul_comm c b]

theorem fMul_zero (a : F) : S.fMul a S.fZero = S.fZero := by
  have h1 : S.fAdd (S.fMul a S.fZero) (S.fMul a S.fZero) = S.fMul a S.fZero := by
    rw [← S.fLeft_distrib, S.fZero_add]
  have h2 := congrArg (fun x => S.fAdd x (S.fNeg (S.fMul a S.fZero))) h1
  rw [S.fAdd_assoc, S.fAdd_neg, S.fAdd_zero] at h2
  exact h2

theorem fZero_mul (a : F) : S.fMul S.fZero a = S.fZero := by
  rw [S.fMul_comm, S.fMul_zero]

theorem fMul_neg (a b : F) : S.fMul a (S.fNeg b) = S.fNeg (S.fMul a b) := by
  have h1 : S.fAdd (S.fMul a b) (S.fMul a (S.fNeg b)) = S.fZero := by
    rw [← S.fLeft_distrib, S.fAdd_neg, S.fMul_zero]
  have h2 := congrArg (fun x => S.fAdd (S.fNeg (S.fMul a b)) x) h1
  rw [← S.fAdd_assoc, S.fAdd_comm (S.fNeg (S.fMul a b)), S.fAdd_neg, S.fZero_add, S.fAdd_zero] at h2
  exact h2

theorem fNeg_mul (a b : F) : S.fMul (S.fNeg a) b = S.fNeg (S.fMul a b) := by
  rw [S.fMul_comm, S.fMul_neg, S.fMul_comm]

theorem fNeg_add (x y : F) : S.fAdd (S.fNeg x) (S.fNeg y) = S.fNeg (S.fAdd x y) := by
  have h1 : S.fAdd (S.fAdd x y) (S.fAdd (S.fNeg x) (S.fNeg y)) = S.fZero := by
    rw [S.fAdd_assoc, ← S.fAdd_assoc y, S.fAdd_comm y (S.fNeg x), S.fAdd_assoc (S.fNeg x),
      S.fAdd_neg, S.fAdd_zero, S.fAdd_neg]
  have h2 := congrArg (fun t => S.fAdd (S.fNeg (S.fAdd x y)) t) h1
  rw [← S.fAdd_assoc, S.fAdd_comm (S.fNeg (S.fAdd x y)), S.fAdd_neg, S.fZero_add, S.fAdd_zero] at h2
  exact h2

theorem fNeg_zero : S.fNeg S.fZero = S.fZero := by
  have h0 := S.fAdd_neg S.fZero
  rw [S.fZero_add] at h0
  exact h0

theorem fSub_eq_zero_iff (a b : F) : S.fSub a b = S.fZero ↔ a = b := by
  unfold fSub
  constructor
  · intro h
    have h1 := congrArg (fun x => S.fAdd x b) h
    rw [S.fAdd_assoc, S.fAdd_comm (S.fNeg b) b, S.fAdd_neg, S.fAdd_zero, S.fZero_add] at h1
    exact h1
  · intro h; rw [h, S.fAdd_neg]

theorem rAdd_zero (x : R) : S.rAdd x S.rZero = x := by
  rw [S.rAdd_comm, S.rZero_add]

theorem fMul_cancel_right {a b c : F} (hc : c ≠ S.fZero) (h : S.fMul a c = S.fMul b c) : a = b := by
  have h1 := congrArg (fun x => S.fMul x (S.fInv c)) h
  rw [S.fMul_assoc, S.fMul_assoc, S.fMul_inv c hc, S.fMul_one, S.fMul_one] at h1
  exact h1

/-- Finite sum over `Fin n` in `F`. -/
def sumF (S : PosStarField F R) : {n : Nat} → (Fin n → F) → F
  | 0, _ => S.fZero
  | n + 1, f => S.fAdd (f ⟨n, Nat.lt_succ_self n⟩) (sumF S (fun i : Fin n => f ⟨i.val, Nat.lt_succ_of_lt i.isLt⟩))

/-- Finite sum over `Fin n` in `R`. -/
def sumR (S : PosStarField F R) : {n : Nat} → (Fin n → R) → R
  | 0, _ => S.rZero
  | n + 1, f => S.rAdd (f ⟨n, Nat.lt_succ_self n⟩) (sumR S (fun i : Fin n => f ⟨i.val, Nat.lt_succ_of_lt i.isLt⟩))

theorem sumF_congr {n : Nat} {f g : Fin n → F} (h : ∀ i, f i = g i) : S.sumF f = S.sumF g := by
  induction n with
  | zero => rfl
  | succ n ih =>
    simp only [sumF]
    rw [h ⟨n, Nat.lt_succ_self n⟩, ih (fun i => h ⟨i.val, Nat.lt_succ_of_lt i.isLt⟩)]

theorem sumR_congr {n : Nat} {f g : Fin n → R} (h : ∀ i, f i = g i) : S.sumR f = S.sumR g := by
  induction n with
  | zero => rfl
  | succ n ih =>
    simp only [sumR]
    rw [h ⟨n, Nat.lt_succ_self n⟩, ih (fun i => h ⟨i.val, Nat.lt_succ_of_lt i.isLt⟩)]

theorem sumF_add {n : Nat} (f g : Fin n → F) :
    S.sumF (fun i => S.fAdd (f i) (g i)) = S.fAdd (S.sumF f) (S.sumF g) := by
  induction n with
  | zero => simp only [sumF, S.fZero_add]
  | succ n ih =>
    simp only [sumF]
    rw [ih, S.fAdd_assoc, S.fAdd_assoc]
    congr 1
    rw [← S.fAdd_assoc, S.fAdd_comm (g ⟨n, _⟩), S.fAdd_assoc]

theorem sumF_neg {n : Nat} (f : Fin n → F) :
    S.sumF (fun i => S.fNeg (f i)) = S.fNeg (S.sumF f) := by
  induction n with
  | zero => exact S.fNeg_zero.symm
  | succ n ih =>
    simp only [sumF]
    rw [ih, S.fNeg_add]

theorem sumF_mul_left {n : Nat} (c : F) (f : Fin n → F) :
    S.sumF (fun i => S.fMul c (f i)) = S.fMul c (S.sumF f) := by
  induction n with
  | zero => simp only [sumF, S.fMul_zero]
  | succ n ih =>
    simp only [sumF]
    rw [ih, S.fLeft_distrib]

theorem sumF_mul_right {n : Nat} (f : Fin n → F) (c : F) :
    S.sumF (fun i => S.fMul (f i) c) = S.fMul (S.sumF f) c := by
  induction n with
  | zero => simp only [sumF, S.fZero_mul]
  | succ n ih =>
    simp only [sumF]
    rw [ih, S.fRight_distrib]

theorem sumF_conj {n : Nat} (f : Fin n → F) :
    S.conj (S.sumF f) = S.sumF (fun i => S.conj (f i)) := by
  induction n with
  | zero => exact S.conj_zero
  | succ n ih =>
    simp only [sumF]
    rw [S.conj_add, ih]

theorem sumF_zero_const (n : Nat) : S.sumF (fun _ : Fin n => S.fZero) = S.fZero := by
  induction n with
  | zero => rfl
  | succ n ih => simp only [sumF, S.fZero_add, ih]

theorem sumR_zero_const (n : Nat) : S.sumR (fun _ : Fin n => S.rZero) = S.rZero := by
  induction n with
  | zero => rfl
  | succ n ih => simp only [sumR, S.rZero_add, ih]

theorem sumF_comm {m n : Nat} (f : Fin m → Fin n → F) :
    S.sumF (fun i => S.sumF (fun j => f i j)) = S.sumF (fun j => S.sumF (fun i => f i j)) := by
  induction m with
  | zero =>
    simp only [sumF]
    exact (S.sumF_zero_const n).symm
  | succ m ih =>
    simp only [sumF]
    rw [ih, ← S.sumF_add]

theorem embed_sumR {n : Nat} (f : Fin n → R) :
    S.embed (S.sumR f) = S.sumF (fun i => S.embed (f i)) := by
  induction n with
  | zero => exact S.embed_zero
  | succ n ih =>
    simp only [sumR, sumF]
    rw [S.embed_add, ih]

theorem sumR_nonneg {n : Nat} (f : Fin n → R) (hf : ∀ i, S.rLe S.rZero (f i)) :
    S.rLe S.rZero (S.sumR f) := by
  induction n with
  | zero => exact S.rLe_refl S.rZero
  | succ n ih =>
    exact S.rAdd_nonneg (hf ⟨n, Nat.lt_succ_self n⟩)
      (ih _ (fun i => hf ⟨i.val, Nat.lt_succ_of_lt i.isLt⟩))

theorem sumR_eq_zero_of_nonneg {n : Nat} (f : Fin n → R)
    (hf : ∀ i, S.rLe S.rZero (f i)) (hsum : S.sumR f = S.rZero) :
    ∀ i, f i = S.rZero := by
  induction n with
  | zero => intro i; exact Fin.elim0 i
  | succ n ih =>
    simp only [sumR] at hsum
    have htail_nn := S.sumR_nonneg (fun i : Fin n => f ⟨i.val, Nat.lt_succ_of_lt i.isLt⟩)
      (fun i => hf ⟨i.val, Nat.lt_succ_of_lt i.isLt⟩)
    have hboth := S.rAdd_eq_zero (hf ⟨n, Nat.lt_succ_self n⟩) htail_nn hsum
    intro i
    by_cases hlast : i.val = n
    · have hi : i = ⟨n, Nat.lt_succ_self n⟩ := Fin.ext hlast
      rw [hi]; exact hboth.1
    · have hlt : i.val < n := Nat.lt_of_le_of_ne (Nat.lt_succ_iff.mp i.isLt) hlast
      exact ih (fun j => f ⟨j.val, Nat.lt_succ_of_lt j.isLt⟩)
        (fun j => hf ⟨j.val, Nat.lt_succ_of_lt j.isLt⟩) hboth.2 ⟨i.val, hlt⟩

/-! ## Section 3. General Rank-One Choi / Instrument Equality Criterion -/

/-- Hermitian inner product `⟪u, v⟫ = ∑_i conj(u_i) * v_i` on `Fin N → F`. -/
def ip {N : Nat} (u v : Fin N → F) : F :=
  S.sumF (fun i => S.fMul (S.conj (u i)) (v i))

/-- Squared Euclidean norm `‖u‖² = ∑_i nsq(u_i)` in `R`. -/
def vecNormSq {N : Nat} (u : Fin N → F) : R :=
  S.sumR (fun i => S.nsq (u i))

theorem embed_vecNormSq {N : Nat} (u : Fin N → F) :
    S.embed (S.vecNormSq u) = S.ip u u := by
  unfold vecNormSq ip
  rw [S.embed_sumR]
  exact S.sumF_congr (fun i => S.embed_nsq (u i))

theorem vecNormSq_eq_zero_iff {N : Nat} (u : Fin N → F) :
    S.vecNormSq u = S.rZero ↔ ∀ i, u i = S.fZero := by
  constructor
  · intro h i
    have h0 := S.sumR_eq_zero_of_nonneg (fun j => S.nsq (u j)) (fun j => S.nsq_nonneg (u j)) h i
    exact S.nsq_eq_zero (u i) h0
  · intro h
    unfold vecNormSq
    rw [S.sumR_congr (fun i => by rw [h i, S.nsq_zero])]
    exact S.sumR_zero_const N

theorem ip_conj_symm {N : Nat} (u v : Fin N → F) :
    S.conj (S.ip u v) = S.ip v u := by
  unfold ip
  rw [S.sumF_conj]
  apply S.sumF_congr
  intro i
  rw [S.conj_mul, S.conj_conj, S.fMul_comm]

theorem ip_sub_right {N : Nat} (u v w : Fin N → F) :
    S.ip u (fun i => S.fSub (v i) (w i)) = S.fSub (S.ip u v) (S.ip u w) := by
  unfold ip fSub
  rw [S.sumF_congr (fun i => S.fLeft_distrib (S.conj (u i)) (v i) (S.fNeg (w i)))]
  rw [S.sumF_add]
  congr 1
  rw [S.sumF_congr (fun i => S.fMul_neg (S.conj (u i)) (w i))]
  exact S.sumF_neg (fun i => S.fMul (S.conj (u i)) (w i))

theorem ip_smul_right {N : Nat} (c : F) (u v : Fin N → F) :
    S.ip u (fun i => S.fMul c (v i)) = S.fMul c (S.ip u v) := by
  unfold ip
  rw [← S.sumF_mul_left]
  apply S.sumF_congr
  intro i
  rw [S.fMul_comm (S.conj (u i)), S.fMul_assoc, S.fMul_comm (v i)]

/-- Choi matrix entry `(i, j)` of a finite vectorized Kraus family `K : Fin m → Fin N → F`. -/
def choi {m N : Nat} (K : Fin m → Fin N → F) (i j : Fin N) : F :=
  S.sumF (fun h => S.fMul (K h i) (S.conj (K h j)))

/-- Rank-one ideal Choi matrix entry `vec(U)_i * conj(vec(U)_j)`. -/
def rankOneChoi {N : Nat} (U : Fin N → F) (i j : Fin N) : F :=
  S.fMul (U i) (S.conj (U j))

/-- Quadratic form identity: `w* J_K w = ∑_h |⟪w, K_h⟫|²`. -/
theorem choi_quadForm {m N : Nat} (K : Fin m → Fin N → F) (w : Fin N → F) :
    S.sumF (fun i => S.sumF (fun j => S.fMul (S.fMul (S.conj (w i)) (S.choi K i j)) (w j)))
      = S.embed (S.sumR (fun h => S.nsq (S.ip w (K h)))) := by
  unfold choi
  rw [S.embed_sumR]
  have hstep1 :
      S.sumF (fun i => S.sumF (fun j => S.fMul (S.fMul (S.conj (w i))
        (S.sumF (fun h => S.fMul (K h i) (S.conj (K h j))))) (w j)))
      = S.sumF (fun i => S.sumF (fun j => S.sumF (fun h =>
          S.fMul (S.fMul (S.conj (w i)) (K h i)) (S.fMul (S.conj (K h j)) (w j))))) := by
    apply S.sumF_congr; intro i
    apply S.sumF_congr; intro j
    rw [← S.sumF_mul_left, ← S.sumF_mul_right]
    apply S.sumF_congr; intro h
    rw [S.fMul_assoc, S.fMul_assoc, S.fMul_assoc]
  rw [hstep1]
  have hstep2 :
      S.sumF (fun i => S.sumF (fun j => S.sumF (fun h =>
          S.fMul (S.fMul (S.conj (w i)) (K h i)) (S.fMul (S.conj (K h j)) (w j)))))
      = S.sumF (fun h => S.sumF (fun i => S.sumF (fun j =>
          S.fMul (S.fMul (S.conj (w i)) (K h i)) (S.fMul (S.conj (K h j)) (w j))))) := by
    rw [S.sumF_congr (fun i => S.sumF_comm (fun j h =>
      S.fMul (S.fMul (S.conj (w i)) (K h i)) (S.fMul (S.conj (K h j)) (w j))))]
    exact S.sumF_comm (fun i h => S.sumF (fun j =>
      S.fMul (S.fMul (S.conj (w i)) (K h i)) (S.fMul (S.conj (K h j)) (w j))))
  rw [hstep2]
  apply S.sumF_congr; intro h
  rw [S.embed_nsq, S.ip_conj_symm]
  have hL : S.sumF (fun i => S.sumF (fun j =>
      S.fMul (S.fMul (S.conj (w i)) (K h i)) (S.fMul (S.conj (K h j)) (w j))))
      = S.fMul (S.ip w (K h)) (S.ip (K h) w) := by
    rw [S.sumF_congr (fun i => S.sumF_mul_left _ _)]
    rw [S.sumF_mul_right]
    rfl
  rw [hL, S.fMul_comm]

/-- Quadratic form identity for a rank-one Choi matrix: `w* (U U*) w = |⟪w, U⟫|²`. -/
theorem rankOneChoi_quadForm {N : Nat} (U w : Fin N → F) :
    S.sumF (fun i => S.sumF (fun j => S.fMul (S.fMul (S.conj (w i)) (S.rankOneChoi U i j)) (w j)))
      = S.embed (S.nsq (S.ip w U)) := by
  have h1 : S.rankOneChoi U = S.choi (m := 1) (fun _ => U) := by
    funext i j
    simp only [rankOneChoi, choi, sumF, S.fAdd_zero]
  rw [h1, S.choi_quadForm]
  simp only [sumR, S.rAdd_zero]

/-- Orthogonality transfer: if `J_K = U U*` and `w ⊥ U`, then `w ⊥ K_h` for every branch `h`. -/
theorem choi_eq_rankOne_orth {m N : Nat} (K : Fin m → Fin N → F) (U w : Fin N → F)
    (hchoi : ∀ i j, S.choi K i j = S.rankOneChoi U i j)
    (horth : S.ip w U = S.fZero) :
    ∀ h, S.ip w (K h) = S.fZero := by
  have hq : S.embed (S.sumR (fun h => S.nsq (S.ip w (K h)))) = S.embed S.rZero := by
    rw [← S.choi_quadForm K w]
    rw [S.sumF_congr (fun i => S.sumF_congr (fun j => by rw [hchoi i j]))]
    rw [S.rankOneChoi_quadForm U w, horth, S.nsq_zero]
  have hsum : S.sumR (fun h => S.nsq (S.ip w (K h))) = S.rZero := S.embed_inj hq
  intro h
  have h0 := S.sumR_eq_zero_of_nonneg (fun h' => S.nsq (S.ip w (K h')))
    (fun h' => S.nsq_nonneg (S.ip w (K h'))) hsum h
  exact S.nsq_eq_zero _ h0

/-- **Main Theorem (HN-ASTRA-01 Rank-One Instrument Equality Criterion):**
For any nonzero vectorized target operator `U` (e.g., any `d`-dimensional isometry
with `d ≥ 1`) and any finite Kraus family `K_h`, entrywise Choi equality
`∑_h vec(K_h) vec(K_h)* = vec(U) vec(U)*` holds **if and only if** every branch
is an input-independent scalar multiple `K_h = c_h • U` with `∑_h |c_h|² = 1`. -/
theorem rankOne_choi_iff_collinear {m N : Nat} (K : Fin m → Fin N → F) (U : Fin N → F)
    (hU : S.vecNormSq U ≠ S.rZero) :
    (∀ i j, S.choi K i j = S.rankOneChoi U i j) ↔
      ∃ c : Fin m → F,
        (∀ h i, K h i = S.fMul (c h) (U i)) ∧
        S.sumR (fun h => S.nsq (c h)) = S.rOne := by
  constructor
  · intro hchoi
    have hUemb : S.embed (S.vecNormSq U) ≠ S.fZero := by
      intro h0
      rw [← S.embed_zero] at h0
      exact hU (S.embed_inj h0)
    let c : Fin m → F := fun h => S.fMul (S.ip U (K h)) (S.fInv (S.embed (S.vecNormSq U)))
    have hcol : ∀ h i, K h i = S.fMul (c h) (U i) := by
      intro h
      let w : Fin N → F := fun i => S.fSub (K h i) (S.fMul (c h) (U i))
      have hUw : S.ip U w = S.fZero := by
        change S.ip U (fun i => S.fSub (K h i) (S.fMul (c h) (U i))) = S.fZero
        rw [S.ip_sub_right, S.ip_smul_right, ← S.embed_vecNormSq]
        unfold c
        rw [S.fMul_assoc, S.fMul_comm (S.fInv _), S.fMul_inv _ hUemb, S.fMul_one]
        exact (S.fSub_eq_zero_iff _ _).mpr rfl
      have hwU : S.ip w U = S.fZero := by
        rw [← S.ip_conj_symm, hUw, S.conj_zero]
      have hwK : S.ip w (K h) = S.fZero := S.choi_eq_rankOne_orth K U w hchoi hwU h
      have hww : S.ip w w = S.fZero := by
        change S.ip w (fun i => S.fSub (K h i) (S.fMul (c h) (U i))) = S.fZero
        rw [S.ip_sub_right, S.ip_smul_right, hwK, hwU, S.fMul_zero]
        exact (S.fSub_eq_zero_iff _ _).mpr rfl
      have hwn : S.vecNormSq w = S.rZero := by
        apply S.embed_inj
        rw [S.embed_vecNormSq, hww, S.embed_zero]
      have hw0 := (S.vecNormSq_eq_zero_iff w).mp hwn
      intro i
      exact (S.fSub_eq_zero_iff (K h i) (S.fMul (c h) (U i))).mp (hw0 i)
    refine ⟨c, hcol, ?_⟩
    have htrace : S.sumF (fun i => S.choi K i i) = S.sumF (fun i => S.rankOneChoi U i i) :=
      S.sumF_congr (fun i => hchoi i i)
    have hLHS : S.sumF (fun i => S.choi K i i)
        = S.embed (S.rMul (S.sumR (fun h => S.nsq (c h))) (S.vecNormSq U)) := by
      unfold choi
      rw [S.sumF_comm, S.embed_mul, S.embed_sumR, S.embed_vecNormSq]
      rw [← S.sumF_mul_right]
      apply S.sumF_congr; intro h
      rw [S.embed_nsq]
      unfold ip
      rw [← S.sumF_mul_left]
      apply S.sumF_congr; intro i
      rw [hcol h i, S.conj_mul]
      have hre : ∀ a b : F, S.fMul (S.fMul a b) (S.fMul (S.conj a) (S.conj b))
          = S.fMul (S.fMul (S.conj a) a) (S.fMul (S.conj b) b) := by
        intro a b
        rw [S.fMul_assoc, S.fMul_comm b, S.fMul_assoc, S.fMul_comm (S.conj b) b,
          ← S.fMul_assoc a, S.fMul_comm a (S.conj a)]
      exact hre (c h) (U i)
    have hRHS : S.sumF (fun i => S.rankOneChoi U i i) = S.embed (S.rMul S.rOne (S.vecNormSq U)) := by
      rw [S.rOne_mul, S.embed_vecNormSq]
      unfold rankOneChoi ip
      apply S.sumF_congr; intro i
      exact S.fMul_comm (U i) (S.conj (U i))
    rw [hLHS, hRHS] at htrace
    have hmul := S.embed_inj htrace
    have hmulE : S.fMul (S.embed (S.sumR (fun h => S.nsq (c h)))) (S.embed (S.vecNormSq U))
        = S.fMul (S.embed S.rOne) (S.embed (S.vecNormSq U)) := by
      rw [← S.embed_mul, ← S.embed_mul, hmul]
    exact S.embed_inj (S.fMul_cancel_right hUemb hmulE)
  · rintro ⟨c, hcol, hnorm⟩ i j
    unfold choi rankOneChoi
    have h1 : S.sumF (fun h => S.fMul (K h i) (S.conj (K h j)))
        = S.sumF (fun h => S.fMul (S.fMul (S.conj (c h)) (c h)) (S.fMul (U i) (S.conj (U j)))) := by
      apply S.sumF_congr; intro h
      rw [hcol h i, hcol h j, S.conj_mul]
      rw [S.fMul_assoc, S.fMul_comm (U i), S.fMul_assoc, S.fMul_comm (U i)]
      rw [← S.fMul_assoc (c h), S.fMul_comm (c h) (S.conj (c h)), S.fMul_assoc]
    rw [h1, S.sumF_mul_right]
    have h2 : S.sumF (fun h => S.fMul (S.conj (c h)) (c h)) = S.fOne := by
      rw [S.sumF_congr (fun h => (S.embed_nsq (c h)).symm), ← S.embed_sumR, hnorm, S.embed_one]
    rw [h2, S.fOne_mul]

end PosStarField

/-- Concrete `PosStarField` for exact rationals `Q`. -/
def posStarFieldQ : PosStarField Q Q where
  fZero := 0
  fOne := 1
  fAdd := (· + ·)
  fNeg := (-·)
  fMul := (· * ·)
  fInv := Q.inv
  conj := id
  rZero := 0
  rOne := 1
  rAdd := (· + ·)
  rMul := (· * ·)
  rLe := (· ≤ ·)
  nsq := fun a => a * a
  embed := id
  fAdd_comm := Q.add_comm
  fAdd_assoc := Q.add_assoc
  fZero_add := Q.zero_add
  fAdd_neg := Q.add_neg_cancel
  fMul_comm := Q.mul_comm
  fMul_assoc := Q.mul_assoc
  fOne_mul := Q.one_mul
  fLeft_distrib := Q.left_distrib
  fMul_inv := Q.mul_inv_cancel
  conj_add := fun _ _ => rfl
  conj_mul := fun _ _ => rfl
  conj_conj := fun _ => rfl
  conj_zero := rfl
  rAdd_comm := Q.add_comm
  rAdd_assoc := Q.add_assoc
  rZero_add := Q.zero_add
  rMul_comm := Q.mul_comm
  rLeft_distrib := Q.left_distrib
  rOne_mul := Q.one_mul
  rLe_refl := Q.le_refl
  rAdd_nonneg := Q.add_nonneg
  rAdd_eq_zero := Q.add_eq_zero_of_nonneg
  nsq_nonneg := Q.zero_le_mul_self
  nsq_eq_zero := Q.mul_self_eq_zero
  nsq_zero := Q.mul_zero 0
  embed_nsq := fun _ => rfl
  embed_zero := rfl
  embed_one := rfl
  embed_add := fun _ _ => rfl
  embed_mul := fun _ _ => rfl
  embed_inj := fun h => h

/-- Concrete `PosStarField` for exact Gaussian rationals `Q[i]`. -/
def posStarFieldQGauss : PosStarField QGauss Q where
  fZero := 0
  fOne := 1
  fAdd := (· + ·)
  fNeg := (-·)
  fMul := (· * ·)
  fInv := QGauss.inv
  conj := QGauss.conj
  rZero := 0
  rOne := 1
  rAdd := (· + ·)
  rMul := (· * ·)
  rLe := (· ≤ ·)
  nsq := QGauss.nsq
  embed := QGauss.ofQ
  fAdd_comm := fun a b => QGauss.ext (Q.add_comm _ _) (Q.add_comm _ _)
  fAdd_assoc := fun a b c => QGauss.ext (Q.add_assoc _ _ _) (Q.add_assoc _ _ _)
  fZero_add := fun a => QGauss.ext (Q.zero_add _) (Q.zero_add _)
  fAdd_neg := fun a => QGauss.ext (Q.add_neg_cancel _) (Q.add_neg_cancel _)
  fMul_comm := fun a b => by
    apply QGauss.ext
    · change a.re * b.re + -(a.im * b.im) = b.re * a.re + -(b.im * a.im)
      rw [Q.mul_comm a.re b.re, Q.mul_comm a.im b.im]
    · change a.re * b.im + a.im * b.re = b.re * a.im + b.im * a.re
      rw [Q.add_comm, Q.mul_comm a.im b.re, Q.mul_comm a.re b.im]
  fMul_assoc := fun a b c => by
    apply QGauss.ext
    · change (a.re * b.re + -(a.im * b.im)) * c.re + -((a.re * b.im + a.im * b.re) * c.im)
        = a.re * (b.re * c.re + -(b.im * c.im)) + -(a.im * (b.re * c.im + b.im * c.re))
      rw [Q.right_distrib, Q.right_distrib, Q.left_distrib, Q.left_distrib,
        Q.neg_add, Q.neg_add, Q.neg_mul, Q.mul_neg,
        Q.mul_assoc, Q.mul_assoc, Q.mul_assoc, Q.mul_assoc]
      rw [Q.add_assoc, Q.add_assoc]
      congr 1
      rw [← Q.add_assoc, Q.add_comm (-(a.im * (b.im * c.re))), Q.add_assoc,
        Q.add_comm (-(a.im * (b.im * c.re)))]
    · change (a.re * b.re + -(a.im * b.im)) * c.im + (a.re * b.im + a.im * b.re) * c.re
        = a.re * (b.re * c.im + b.im * c.re) + a.im * (b.re * c.re + -(b.im * c.im))
      rw [Q.right_distrib, Q.right_distrib, Q.left_distrib, Q.left_distrib,
        Q.neg_mul, Q.mul_neg,
        Q.mul_assoc, Q.mul_assoc, Q.mul_assoc, Q.mul_assoc]
      rw [Q.add_assoc, Q.add_assoc]
      congr 1
      rw [Q.add_comm (-(a.im * (b.im * c.im))), Q.add_assoc,
        Q.add_comm (a.im * (b.re * c.re)) (-(a.im * (b.im * c.im)))]
  fOne_mul := fun a => by
    apply QGauss.ext
    · change 1 * a.re + -(0 * a.im) = a.re
      rw [Q.one_mul, Q.zero_mul, Q.neg_zero, Q.add_zero]
    · change 1 * a.im + 0 * a.re = a.im
      rw [Q.one_mul, Q.zero_mul, Q.add_zero]
  fLeft_distrib := fun a b c => by
    apply QGauss.ext
    · change a.re * (b.re + c.re) + -(a.im * (b.im + c.im))
        = (a.re * b.re + -(a.im * b.im)) + (a.re * c.re + -(a.im * c.im))
      rw [Q.left_distrib, Q.left_distrib, Q.neg_add, Q.add_assoc, Q.add_assoc]
      congr 1
      rw [← Q.add_assoc, Q.add_comm (a.re * c.re), Q.add_assoc]
    · change a.re * (b.im + c.im) + a.im * (b.re + c.re)
        = (a.re * b.im + a.im * b.re) + (a.re * c.im + a.im * c.re)
      rw [Q.left_distrib, Q.left_distrib, Q.add_assoc, Q.add_assoc]
      congr 1
      rw [← Q.add_assoc, Q.add_comm (a.re * c.im), Q.add_assoc]
  fMul_inv := QGauss.mul_inv_cancel
  conj_add := fun a b => QGauss.ext rfl (Q.neg_add a.im b.im)
  conj_mul := fun a b => by
    apply QGauss.ext
    · change a.re * b.re + -(a.im * b.im) = a.re * b.re + -((-a.im) * (-b.im))
      rw [Q.neg_mul, Q.mul_neg, Q.neg_neg]
    · change -(a.re * b.im + a.im * b.re) = a.re * (-b.im) + (-a.im) * b.re
      rw [Q.neg_add, Q.mul_neg, Q.neg_mul]
  conj_conj := fun a => QGauss.ext rfl (Q.neg_neg a.im)
  conj_zero := QGauss.ext rfl Q.neg_zero
  rAdd_comm := Q.add_comm
  rAdd_assoc := Q.add_assoc
  rZero_add := Q.zero_add
  rMul_comm := Q.mul_comm
  rLeft_distrib := Q.left_distrib
  rOne_mul := Q.one_mul
  rLe_refl := Q.le_refl
  rAdd_nonneg := Q.add_nonneg
  rAdd_eq_zero := Q.add_eq_zero_of_nonneg
  nsq_nonneg := QGauss.nsq_nonneg
  nsq_eq_zero := QGauss.nsq_eq_zero
  nsq_zero := by
    change (0 : Q) * 0 + 0 * 0 = 0
    rw [Q.mul_zero, Q.add_zero]
  embed_nsq := fun a => (QGauss.conj_mul_self a).symm
  embed_zero := rfl
  embed_one := rfl
  embed_add := fun x y => QGauss.ext rfl (Q.zero_add 0).symm
  embed_mul := fun x y => by
    apply QGauss.ext
    · change x * y = x * y + -((0 : Q) * 0)
      rw [Q.mul_zero, Q.neg_zero, Q.add_zero]
    · change (0 : Q) = x * 0 + 0 * y
      rw [Q.mul_zero, Q.zero_mul, Q.add_zero]
  embed_inj := fun h => congrArg QGauss.re h

/-- Any `d × d` (`d ≥ 1`) operator whose first column has unit norm (`‖U e_0‖² = 1`,
in particular every isometry `U* U = I_d`) has nonzero vectorized squared norm `‖vec U‖² ≠ 0`,
discharging the nondegeneracy premise of `rankOne_choi_iff_collinear`. -/
theorem PosStarField.isometry_vecNormSq_ne_zero {F R : Type} (S : PosStarField F R)
    (h10 : S.rOne ≠ S.rZero) {d : Nat} (hd : 0 < d) (U : Fin d → Fin d → F)
    (hcol0 : S.sumR (fun i : Fin d => S.nsq (U i ⟨0, hd⟩)) = S.rOne) :
    S.vecNormSq (fun idx : Fin (d * d) => U ⟨idx.val / d, Nat.div_lt_of_lt_mul idx.isLt⟩
      ⟨idx.val % d, Nat.mod_lt idx.val hd⟩) ≠ S.rZero := by
  intro hzero
  have hall := (S.vecNormSq_eq_zero_iff _).mp hzero
  have hcolZero : ∀ i : Fin d, U i ⟨0, hd⟩ = S.fZero := by
    intro i
    have hlt : i.val * d < d * d := Nat.mul_lt_mul_of_pos_right i.isLt hd
    have hEntry := hall ⟨i.val * d, hlt⟩
    have hdiv : i.val * d / d = i.val := Nat.mul_div_cancel i.val hd
    have hmod : i.val * d % d = 0 := Nat.mul_mod_left i.val d
    have hi : (⟨i.val * d / d, Nat.div_lt_of_lt_mul hlt⟩ : Fin d) = i := Fin.ext hdiv
    have hj : (⟨i.val * d % d, Nat.mod_lt (i.val * d) hd⟩ : Fin d) = ⟨0, hd⟩ := Fin.ext hmod
    simpa only [hi, hj] using hEntry
  have hsum0 : S.sumR (fun i : Fin d => S.nsq (U i ⟨0, hd⟩)) = S.rZero := by
    rw [S.sumR_congr (fun i => by rw [hcolZero i, S.nsq_zero])]
    exact S.sumR_zero_const d
  rw [hsum0] at hcol0
  exact h10 hcol0.symm

/-- Specialization of the rank-one criterion to `Q[i]`, matching complex finite instruments. -/
theorem rankOne_choi_iff_collinear_QGauss {m N : Nat}
    (K : Fin m → Fin N → QGauss) (U : Fin N → QGauss)
    (hU : posStarFieldQGauss.vecNormSq U ≠ (0 : Q)) :
    (∀ i j, posStarFieldQGauss.choi K i j = posStarFieldQGauss.rankOneChoi U i j) ↔
      ∃ c : Fin m → QGauss,
        (∀ h i, K h i = c h * U i) ∧
        posStarFieldQGauss.sumR (fun h => QGauss.nsq (c h)) = (1 : Q) :=
  posStarFieldQGauss.rankOne_choi_iff_collinear K U hU

/-- Specialization of the rank-one criterion to exact rationals `Q`. -/
theorem rankOne_choi_iff_collinear_Q {m N : Nat}
    (K : Fin m → Fin N → Q) (U : Fin N → Q)
    (hU : posStarFieldQ.vecNormSq U ≠ (0 : Q)) :
    (∀ i j, posStarFieldQ.choi K i j = posStarFieldQ.rankOneChoi U i j) ↔
      ∃ c : Fin m → Q,
        (∀ h i, K h i = c h * U i) ∧
        posStarFieldQ.sumR (fun h => c h * c h) = (1 : Q) :=
  posStarFieldQ.rankOne_choi_iff_collinear K U hU

/-- Rank-one criterion specialized to any `d × d` (`d ≥ 1`) isometry over `Q[i]`. -/
theorem rankOne_choi_isometry_QGauss {m d : Nat} (hd : 0 < d)
    (K : Fin m → Fin (d * d) → QGauss) (U : Fin d → Fin d → QGauss)
    (hcol0 : posStarFieldQGauss.sumR (fun i : Fin d => QGauss.nsq (U i ⟨0, hd⟩)) = (1 : Q)) :
    let vecU : Fin (d * d) → QGauss := fun idx =>
      U ⟨idx.val / d, Nat.div_lt_of_lt_mul idx.isLt⟩ ⟨idx.val % d, Nat.mod_lt idx.val hd⟩
    (∀ i j, posStarFieldQGauss.choi K i j = posStarFieldQGauss.rankOneChoi vecU i j) ↔
      ∃ c : Fin m → QGauss,
        (∀ h i, K h i = c h * vecU i) ∧
        posStarFieldQGauss.sumR (fun h => QGauss.nsq (c h)) = (1 : Q) :=
  rankOne_choi_iff_collinear_QGauss K _
    (posStarFieldQGauss.isometry_vecNormSq_ne_zero Q.one_ne_zero hd U hcol0)

/-! ## Section 4. Exact 2D Sign-Restoration & Branch-Gram Counterexamples -/

/-- Exact rational constants `3/5` and `4/5` satisfying `(3/5)^2 + (4/5)^2 = 1`. -/
def q3_5 : Q := Q.mk 3 5 (by decide)
def q4_5 : Q := Q.mk 4 5 (by decide)
def q9_25 : Q := Q.mk 9 25 (by decide)
def q16_25 : Q := Q.mk 16 25 (by decide)

theorem pyth_3_4_5 : q3_5 * q3_5 + q4_5 * q4_5 = (1 : Q) := by
  apply Quotient.sound
  change qRel (Q.addRaw (Q.mulRaw ⟨3, 5, by decide⟩ ⟨3, 5, by decide⟩)
    (Q.mulRaw ⟨4, 5, by decide⟩ ⟨4, 5, by decide⟩)) ⟨1, 1, by decide⟩
  unfold qRel Q.addRaw Q.mulRaw; decide

/-- Vectorized `2×2` identity matrix `[1, 0, 0, 1]` over `Q[i]`. -/
def vecId2 : Fin 4 → QGauss
  | ⟨0, _⟩ => 1
  | ⟨1, _⟩ => 0
  | ⟨2, _⟩ => 0
  | ⟨3, _⟩ => 1

/-- Vectorized `2×2` Pauli-Z matrix `[1, 0, 0, -1]` over `Q[i]`. -/
def vecZ2 : Fin 4 → QGauss
  | ⟨0, _⟩ => 1
  | ⟨1, _⟩ => 0
  | ⟨2, _⟩ => 0
  | ⟨3, _⟩ => -1

/-- 2-branch normalized `Q[i]` instrument `K_0 = (3/5) I, K_1 = (4/5) Z` (dephasing). -/
def instIZ : Fin 2 → Fin 4 → QGauss
  | ⟨0, _⟩, i => QGauss.ofQ q3_5 * vecId2 i
  | ⟨1, _⟩, i => QGauss.ofQ q4_5 * vecZ2 i

/-- 2-branch normalized `Q[i]` instrument `K_0 = (3/5) I, K_1 = -(4/5) I` (sign-flipped global phase). -/
def instInegI : Fin 2 → Fin 4 → QGauss
  | ⟨0, _⟩, i => QGauss.ofQ q3_5 * vecId2 i
  | ⟨1, _⟩, i => -(QGauss.ofQ q4_5) * vecId2 i

/-- 2-branch normalized `Q[i]` instrument `K_0 = (3/5) I, K_1 = (4/5)i · I` (complex global phase). -/
def instIiI : Fin 2 → Fin 4 → QGauss
  | ⟨0, _⟩, i => QGauss.ofQ q3_5 * vecId2 i
  | ⟨1, _⟩, i => ⟨0, q4_5⟩ * vecId2 i

/-- Entry `(a, b)` of the branch Gram matrix `K* K` for a vectorized `2×2` matrix `v`. -/
def gram2 (v : Fin 4 → QGauss) (a b : Fin 2) : QGauss :=
  QGauss.conj (v ⟨a.val, by omega⟩) * v ⟨b.val, by omega⟩ +
    QGauss.conj (v ⟨2 + a.val, by omega⟩) * v ⟨2 + b.val, by omega⟩

private theorem q_sound_raw {a b : QRaw} (h : qRel a b) :
    Quotient.mk qSetoid a = Quotient.mk qSetoid b :=
  Quotient.sound h

theorem vecId2_normSq_ne_zero : posStarFieldQGauss.vecNormSq vecId2 ≠ (0 : Q) := by
  intro h
  have h1 : posStarFieldQGauss.vecNormSq vecId2 = Q.mk 2 1 (by decide) :=
    q_sound_raw (by simp only [qRel, Q.addRaw, Q.mulRaw]; decide)
  rw [h1] at h
  have hrel : qRel ⟨2, 1, by decide⟩ ⟨0, 1, by decide⟩ := Quotient.exact h
  unfold qRel at hrel
  revert hrel
  decide

/-- Counterexample 1a (`instIZ`): both branches satisfy exact branch-Gram proportionality
`K_0* K_0 = (9/25) I` and `K_1* K_1 = (16/25) I`, AND trace preservation `K_0* K_0 + K_1* K_1 = I`. -/
theorem counterexample_IZ_gram_and_tp :
    (∀ a b, gram2 (instIZ 0) a b = if a = b then QGauss.ofQ q9_25 else 0) ∧
    (∀ a b, gram2 (instIZ 1) a b = if a = b then QGauss.ofQ q16_25 else 0) ∧
    (∀ a b, gram2 (instIZ 0) a b + gram2 (instIZ 1) a b = if a = b then 1 else 0) := by
  have h1 : ∀ a b : Fin 2, gram2 (instIZ 0) a b = if a = b then QGauss.ofQ q9_25 else 0 := by
    intro a b
    match a, b with
    | ⟨0, _⟩, ⟨0, _⟩ => exact QGauss.ext (q_sound_raw (by simp only [qRel, Q.addRaw, Q.mulRaw, Q.negRaw]; decide)) (q_sound_raw (by simp only [qRel, Q.addRaw, Q.mulRaw, Q.negRaw]; decide))
    | ⟨0, _⟩, ⟨1, _⟩ => exact QGauss.ext (q_sound_raw (by simp only [qRel, Q.addRaw, Q.mulRaw, Q.negRaw]; decide)) (q_sound_raw (by simp only [qRel, Q.addRaw, Q.mulRaw, Q.negRaw]; decide))
    | ⟨1, _⟩, ⟨0, _⟩ => exact QGauss.ext (q_sound_raw (by simp only [qRel, Q.addRaw, Q.mulRaw, Q.negRaw]; decide)) (q_sound_raw (by simp only [qRel, Q.addRaw, Q.mulRaw, Q.negRaw]; decide))
    | ⟨1, _⟩, ⟨1, _⟩ => exact QGauss.ext (q_sound_raw (by simp only [qRel, Q.addRaw, Q.mulRaw, Q.negRaw]; decide)) (q_sound_raw (by simp only [qRel, Q.addRaw, Q.mulRaw, Q.negRaw]; decide))
  have h2 : ∀ a b : Fin 2, gram2 (instIZ 1) a b = if a = b then QGauss.ofQ q16_25 else 0 := by
    intro a b
    match a, b with
    | ⟨0, _⟩, ⟨0, _⟩ => exact QGauss.ext (q_sound_raw (by simp only [qRel, Q.addRaw, Q.mulRaw, Q.negRaw]; decide)) (q_sound_raw (by simp only [qRel, Q.addRaw, Q.mulRaw, Q.negRaw]; decide))
    | ⟨0, _⟩, ⟨1, _⟩ => exact QGauss.ext (q_sound_raw (by simp only [qRel, Q.addRaw, Q.mulRaw, Q.negRaw]; decide)) (q_sound_raw (by simp only [qRel, Q.addRaw, Q.mulRaw, Q.negRaw]; decide))
    | ⟨1, _⟩, ⟨0, _⟩ => exact QGauss.ext (q_sound_raw (by simp only [qRel, Q.addRaw, Q.mulRaw, Q.negRaw]; decide)) (q_sound_raw (by simp only [qRel, Q.addRaw, Q.mulRaw, Q.negRaw]; decide))
    | ⟨1, _⟩, ⟨1, _⟩ => exact QGauss.ext (q_sound_raw (by simp only [qRel, Q.addRaw, Q.mulRaw, Q.negRaw]; decide)) (q_sound_raw (by simp only [qRel, Q.addRaw, Q.mulRaw, Q.negRaw]; decide))
  refine ⟨h1, h2, ?_⟩
  intro a b
  rw [h1 a b, h2 a b]
  match a, b with
  | ⟨0, _⟩, ⟨0, _⟩ => exact QGauss.ext (q_sound_raw (by simp only [qRel, Q.addRaw]; decide)) (q_sound_raw (by simp only [qRel, Q.addRaw]; decide))
  | ⟨0, _⟩, ⟨1, _⟩ => exact QGauss.ext (q_sound_raw (by simp only [qRel, Q.addRaw]; decide)) (q_sound_raw (by simp only [qRel, Q.addRaw]; decide))
  | ⟨1, _⟩, ⟨0, _⟩ => exact QGauss.ext (q_sound_raw (by simp only [qRel, Q.addRaw]; decide)) (q_sound_raw (by simp only [qRel, Q.addRaw]; decide))
  | ⟨1, _⟩, ⟨1, _⟩ => exact QGauss.ext (q_sound_raw (by simp only [qRel, Q.addRaw]; decide)) (q_sound_raw (by simp only [qRel, Q.addRaw]; decide))

/-- Counterexample 1b (`instIZ`): despite passing exact branch Gram, trace preservation,
and basis-label preservation, `instIZ` **FAILS** rank-one Choi / channel equality (and therefore
fails `CoherentlyImplementsOn` via `rankOne_choi_iff_collinear`). -/
theorem counterexample_IZ_fails_channel_eq :
    ¬ (∀ i j, posStarFieldQGauss.choi instIZ i j = posStarFieldQGauss.rankOneChoi vecId2 i j) := by
  intro h
  have h03 := h ⟨0, by decide⟩ ⟨3, by decide⟩
  have hre := congrArg QGauss.re h03
  have hrel : qRel _ _ := Quotient.exact hre
  simp only [qRel, Q.addRaw, Q.mulRaw, Q.negRaw] at hrel
  revert hrel
  decide

/-- Counterexample 2 (`instInegI`): passes exact rank-one Choi / channel equality AND
collinear coherence (`CoherentlyImplementsOn`), yet violates strict positive sign restoration
on branch 1 (`c_1 = -4/5 < 0`). -/
theorem counterexample_InegI_channel_eq_not_strict :
    (∀ i j, posStarFieldQGauss.choi instInegI i j = posStarFieldQGauss.rankOneChoi vecId2 i j) ∧
    (∃ c : Fin 2 → QGauss,
      (∀ h i, instInegI h i = c h * vecId2 i) ∧
      posStarFieldQGauss.sumR (fun h => QGauss.nsq (c h)) = (1 : Q)) ∧
    ¬ ((0 : Q) ≤ (instInegI 1 0).re) := by
  let c : Fin 2 → QGauss := fun
    | ⟨0, _⟩ => QGauss.ofQ q3_5
    | ⟨1, _⟩ => -(QGauss.ofQ q4_5)
  have hcol : ∀ h i, instInegI h i = c h * vecId2 i := by
    intro h i
    match h with
    | ⟨0, _⟩ => rfl
    | ⟨1, _⟩ => rfl
  have hnorm : posStarFieldQGauss.sumR (fun h => QGauss.nsq (c h)) = (1 : Q) :=
    q_sound_raw (by simp only [qRel, Q.addRaw, Q.mulRaw, Q.negRaw]; decide)
  have hchoi : ∀ i j, posStarFieldQGauss.choi instInegI i j = posStarFieldQGauss.rankOneChoi vecId2 i j :=
    (rankOne_choi_iff_collinear_QGauss instInegI vecId2 vecId2_normSq_ne_zero).mpr ⟨c, hcol, hnorm⟩
  refine ⟨hchoi, ⟨c, hcol, hnorm⟩, ?_⟩
  intro hpos
  change (0 : Int) * _ ≤ _ at hpos
  simp only [Q.addRaw, Q.mulRaw, Q.negRaw] at hpos
  revert hpos
  decide

/-- Counterexample 3 (`instIiI`): passes exact rank-one Choi / channel equality with
complex phase `c_1 = (4/5)i`, proving `CoherentlyImplementsOn` permits non-real phases
strictly outside real signed-basis restoration. -/
theorem counterexample_IiI_channel_eq_complex_phase :
    (∀ i j, posStarFieldQGauss.choi instIiI i j = posStarFieldQGauss.rankOneChoi vecId2 i j) ∧
    (instIiI 1 0).im ≠ (0 : Q) := by
  let c : Fin 2 → QGauss := fun
    | ⟨0, _⟩ => QGauss.ofQ q3_5
    | ⟨1, _⟩ => ⟨0, q4_5⟩
  have hcol : ∀ h i, instIiI h i = c h * vecId2 i := by
    intro h i
    match h with
    | ⟨0, _⟩ => rfl
    | ⟨1, _⟩ => rfl
  have hnorm : posStarFieldQGauss.sumR (fun h => QGauss.nsq (c h)) = (1 : Q) :=
    q_sound_raw (by simp only [qRel, Q.addRaw, Q.mulRaw]; decide)
  have hchoi : ∀ i j, posStarFieldQGauss.choi instIiI i j = posStarFieldQGauss.rankOneChoi vecId2 i j :=
    (rankOne_choi_iff_collinear_QGauss instIiI vecId2 vecId2_normSq_ne_zero).mpr ⟨c, hcol, hnorm⟩
  refine ⟨hchoi, ?_⟩
  intro h0
  have hrel : qRel _ _ := Quotient.exact h0
  simp only [qRel, Q.addRaw, Q.mulRaw] at hrel
  revert hrel
  decide

/-- Exact integer equiprobable 2-branch Choi predicate (`K_0 K_0^T + K_1 K_1^T = 2 · I⊗I`),
matching `HN-ASTRA-01/audit.mjs` verbatim with zero denominators. -/
def intEquiprobableChoiId2 (a b : Fin 4 → Int) : Prop :=
  ∀ i j : Fin 4,
    a i * a j + b i * b j = 2 * ((if i.val = 0 ∨ i.val = 3 then 1 else 0) *
      (if j.val = 0 ∨ j.val = 3 then 1 else 0))

def intId2 : Fin 4 → Int := fun i => if i.val = 0 ∨ i.val = 3 then 1 else 0
def intZ2 : Fin 4 → Int := fun i => if i.val = 0 then 1 else if i.val = 3 then -1 else 0
def intNegId2 : Fin 4 → Int := fun i => -intId2 i

theorem int_equiprobable_counterexamples :
    ¬ intEquiprobableChoiId2 intId2 intZ2 ∧
    intEquiprobableChoiId2 intId2 intNegId2 ∧
    intNegId2 ≠ intId2 := by
  refine ⟨?_, ?_, ?_⟩
  · intro h
    have h03 := h ⟨0, by decide⟩ ⟨3, by decide⟩
    simp [intId2, intZ2] at h03
  · intro i j
    simp only [intId2, intNegId2]
    grind
  · intro h
    have h0 := congrFun h ⟨0, by decide⟩
    simp [intId2, intNegId2] at h0

/-! ## Section 5. Signed Witness & Transcript Multiplicity Obstructions -/

def signedSum : List Int → Int
  | [] => 0
  | x :: xs => x + signedSum xs

def dupList : List Int → List Int
  | [] => []
  | x :: xs => x :: x :: dupList xs

theorem signedSum_dup (w : List Int) : signedSum (dupList w) = 2 * signedSum w := by
  induction w with
  | nil => rfl
  | cons x xs ih =>
    simp only [dupList, signedSum, ih]
    omega

theorem length_dup (w : List Int) : (dupList w).length = 2 * w.length := by
  induction w with
  | nil => rfl
  | cons x xs ih =>
    simp only [dupList, List.length_cons, ih]
    omega

theorem signedSum_zero_hides_dup (w : List Int) (h : signedSum w = 0) :
    signedSum (dupList w) = signedSum w := by
  rw [signedSum_dup, h]; omega

theorem witness_symm_and_asymm_duplication :
    signedSum [1, -1] = 0 ∧
    signedSum (dupList [1, -1]) = 0 ∧
    (dupList [1, -1]).length ≠ ([1, -1] : List Int).length ∧
    signedSum [1, 1, -1] = 1 := by
  decide

/-! ## Section 6. Static Support vs Live Peak Width vs Discrete Area -/

structure Interval where
  lo : Nat
  hi : Nat

def liveAt (ivs : List Interval) (t : Nat) : Nat :=
  (ivs.filter (fun iv => decide (iv.lo ≤ t ∧ t ≤ iv.hi))).length

def peakLive (ivs : List Interval) (steps : Nat) : Nat :=
  (List.range steps).foldl (fun acc t => max acc (liveAt ivs t)) 0

def areaLive (ivs : List Interval) (steps : Nat) : Nat :=
  (List.range steps).foldl (fun acc t => acc + liveAt ivs t) 0

def coversUses (ivs : List Interval) : Prop :=
  ∀ (t : Nat) (h : t < ivs.length), (ivs[t]'h).lo ≤ t ∧ t ≤ (ivs[t]'h).hi

def dedupNat : List Nat → List Nat
  | [] => []
  | x :: xs => if x ∈ xs then dedupNat xs else x :: dedupNat xs

/-- Static wire support depends only on the trace labels and reserved labels,
never on the live-interval schedule. -/
def staticSupport (trace reserved : List Nat) (_ivs : List Interval) : Nat :=
  (dedupNat (trace ++ reserved)).length

theorem staticSupport_invariant_of_intervals (trace reserved : List Nat) (ivs₁ ivs₂ : List Interval) :
    staticSupport trace reserved ivs₁ = staticSupport trace reserved ivs₂ := rfl

/-- Exact 3-slot toy trace `[0, 1, 2]` with 2 reserved labels `[3, 4]`:
two valid covering schedules have identical static support `5` and trace length `3`,
while temporary live peak jumps `1 → 3` and temporary discrete area jumps `3 → 9`. -/
theorem interval_peak_and_area_separated :
    let trace := [0, 1, 2]
    let reserved := [3, 4]
    let tight : List Interval := [⟨0, 0⟩, ⟨1, 1⟩, ⟨2, 2⟩]
    let full : List Interval := [⟨0, 2⟩, ⟨0, 2⟩, ⟨0, 2⟩]
    coversUses tight ∧
    coversUses full ∧
    staticSupport trace reserved tight = 5 ∧
    staticSupport trace reserved full = 5 ∧
    peakLive tight 3 = 1 ∧
    peakLive full 3 = 3 ∧
    areaLive tight 3 = 3 ∧
    areaLive full 3 = 9 := by
  refine ⟨?_, ?_, by decide, by decide, by decide, by decide, by decide, by decide⟩
  · intro t ht
    match t with
    | 0 => simp
    | 1 => simp
    | 2 => simp
    | n + 3 => simp at ht; omega
  · intro t ht
    match t with
    | 0 => simp
    | 1 => simp
    | 2 => simp
    | n + 3 => simp at ht; omega

/-! ## Section 7. Toy Straight-Line Adaptive Cost Model & `Q×T` Invariance -/

inductive ToyGate where
  | X (t : Nat)
  | H (t : Nat)
  | CX (c t : Nat)
  | CCX (a b t : Nat)
  | P (k t : Nat)
  deriving DecidableEq

inductive ToyProg where
  | done
  | gate (g : ToyGate) (next : ToyProg)
  | measureReset (w : Nat) (next : ToyProg)

def toyGateWires : ToyGate → List Nat
  | .X t => [t]
  | .H t => [t]
  | .CX c t => [c, t]
  | .CCX a b t => [a, b, t]
  | .P _ t => [t]

def toyWires : ToyProg → List Nat
  | .done => []
  | .gate g next => toyGateWires g ++ toyWires next
  | .measureReset w next => w :: toyWires next

def toyStaticQubits (p : ToyProg) : Nat := (dedupNat (toyWires p)).length

def toyTCost : ToyGate → Nat
  | .CCX _ _ _ => 7
  | .P _ _ => 1
  | _ => 0

def toyTModel : ToyProg → Nat
  | .done => 0
  | .gate g next => toyTCost g + toyTModel next
  | .measureReset _ next => toyTModel next

def toyToffoliCount : ToyProg → Nat
  | .done => 0
  | .gate (.CCX _ _ _) next => 1 + toyToffoliCount next
  | .gate _ next => toyToffoliCount next
  | .measureReset _ next => toyToffoliCount next

def toyNonCliffordCount : ToyProg → Nat
  | .done => 0
  | .gate (.CCX _ _ _) next => 1 + toyNonCliffordCount next
  | .gate (.P k _) next => (if 3 ≤ k then 1 else 0) + toyNonCliffordCount next
  | .gate _ next => toyNonCliffordCount next
  | .measureReset _ next => toyNonCliffordCount next

def toyGateSlots : ToyProg → Nat
  | .done => 0
  | .gate _ next => 1 + toyGateSlots next
  | .measureReset _ next => toyGateSlots next

def toyMeasurements : ToyProg → Nat
  | .done => 0
  | .gate _ next => toyMeasurements next
  | .measureReset _ next => 1 + toyMeasurements next

def toyQT (p : ToyProg) : Nat := toyStaticQubits p * toyTModel p

/-- Synthesis-aware T-count charging `synthHighK` T-gates for every non-Clifford dyadic
rotation `P k` with `k ≥ 4`, while keeping `CCX = 7` and `P k (k ≤ 3) = 1`. -/
def toySynthesisTCost (synthHighK : Nat) : ToyProg → Nat
  | .done => 0
  | .gate (.CCX _ _ _) next => 7 + toySynthesisTCost synthHighK next
  | .gate (.P k _) next => (if 4 ≤ k then synthHighK else 1) + toySynthesisTCost synthHighK next
  | .gate _ next => toySynthesisTCost synthHighK next
  | .measureReset _ next => toySynthesisTCost synthHighK next

/-- Mirrors `ShorECDLP.Challenge.toffoliCount_mul_seven_le`. -/
theorem toy_toffoli_mul_seven_le_tModel (p : ToyProg) :
    7 * toyToffoliCount p ≤ toyTModel p := by
  induction p with
  | done => exact Nat.le_refl 0
  | gate g next ih =>
    cases g <;> simp only [toyToffoliCount, toyTModel, toyTCost] <;> omega
  | measureReset _ next ih => exact ih

/-- Mirrors `ShorECDLP.Challenge.nonCliffordCount_le_allGateCount`. -/
theorem toy_nonClifford_le_gateSlots (p : ToyProg) :
    toyNonCliffordCount p ≤ toyGateSlots p := by
  induction p with
  | done => exact Nat.le_refl 0
  | gate g next ih =>
    cases g with
    | P k t =>
      simp only [toyNonCliffordCount, toyGateSlots]
      split <;> omega
    | _ =>
      simp only [toyNonCliffordCount, toyGateSlots]
      omega
  | measureReset _ next ih => exact ih

def repeatMeasureZero : Nat → ToyProg → ToyProg
  | 0, rest => rest
  | n + 1, rest => .measureReset 0 (repeatMeasureZero n rest)

def repeatHadamardZero : Nat → ToyProg → ToyProg
  | 0, rest => rest
  | n + 1, rest => .gate (.H 0) (repeatHadamardZero n rest)

def repeatPhaseZero (k : Nat) : Nat → ToyProg → ToyProg
  | 0, rest => rest
  | n + 1, rest => .gate (.P k 0) (repeatPhaseZero k n rest)

def baseToffoliToy : ToyProg := .gate (.CCX 0 1 2) .done

private theorem mem_toyWires_repeatMeasureZero (n : Nat) (p : ToyProg) (h : 0 ∈ toyWires p) :
    0 ∈ toyWires (repeatMeasureZero n p) := by
  induction n with
  | zero => exact h
  | succ n _ => exact List.mem_cons_self

private theorem mem_toyWires_repeatHadamardZero (n : Nat) (p : ToyProg) (h : 0 ∈ toyWires p) :
    0 ∈ toyWires (repeatHadamardZero n p) := by
  induction n with
  | zero => exact h
  | succ n _ => exact List.mem_cons_self

private theorem mem_toyWires_repeatPhaseZero (k n : Nat) (p : ToyProg) (h : 0 ∈ toyWires p) :
    0 ∈ toyWires (repeatPhaseZero k n p) := by
  induction n with
  | zero => exact h
  | succ n _ => exact List.mem_cons_self

private theorem dedup_repeatMeasureZero (n : Nat) (p : ToyProg) (h : 0 ∈ toyWires p) :
    dedupNat (toyWires (repeatMeasureZero n p)) = dedupNat (toyWires p) := by
  induction n with
  | zero => rfl
  | succ n ih =>
    simp only [repeatMeasureZero, toyWires, dedupNat]
    rw [ite_eq_left_iff.mpr (fun hn => absurd (mem_toyWires_repeatMeasureZero n p h) hn), ih]

private theorem dedup_repeatHadamardZero (n : Nat) (p : ToyProg) (h : 0 ∈ toyWires p) :
    dedupNat (toyWires (repeatHadamardZero n p)) = dedupNat (toyWires p) := by
  induction n with
  | zero => rfl
  | succ n ih =>
    simp only [repeatHadamardZero, toyWires, toyGateWires, List.singleton_append, dedupNat]
    rw [ite_eq_left_iff.mpr (fun hn => absurd (mem_toyWires_repeatHadamardZero n p h) hn), ih]

private theorem dedup_repeatPhaseZero (k n : Nat) (p : ToyProg) (h : 0 ∈ toyWires p) :
    dedupNat (toyWires (repeatPhaseZero k n p)) = dedupNat (toyWires p) := by
  induction n with
  | zero => rfl
  | succ n ih =>
    simp only [repeatPhaseZero, toyWires, toyGateWires, List.singleton_append, dedupNat]
    rw [ite_eq_left_iff.mpr (fun hn => absurd (mem_toyWires_repeatPhaseZero k n p h) hn), ih]

private theorem tModel_repeatMeasureZero (n : Nat) (p : ToyProg) :
    toyTModel (repeatMeasureZero n p) = toyTModel p := by
  induction n with
  | zero => rfl
  | succ n ih => exact ih

private theorem tModel_repeatHadamardZero (n : Nat) (p : ToyProg) :
    toyTModel (repeatHadamardZero n p) = toyTModel p := by
  induction n with
  | zero => rfl
  | succ n ih => simp only [repeatHadamardZero, toyTModel, toyTCost, Nat.zero_add, ih]

private theorem tModel_repeatPhaseZero (k n : Nat) (p : ToyProg) :
    toyTModel (repeatPhaseZero k n p) = n + toyTModel p := by
  induction n with
  | zero => simp [repeatPhaseZero]
  | succ n ih =>
    simp only [repeatPhaseZero, toyTModel, toyTCost, ih]
    omega

private theorem meas_repeatMeasureZero (n : Nat) (p : ToyProg) :
    toyMeasurements (repeatMeasureZero n p) = n + toyMeasurements p := by
  induction n with
  | zero => simp [repeatMeasureZero]
  | succ n ih =>
    simp only [repeatMeasureZero, toyMeasurements, ih]
    omega

private theorem meas_repeatHadamardZero (n : Nat) (p : ToyProg) :
    toyMeasurements (repeatHadamardZero n p) = toyMeasurements p := by
  induction n with
  | zero => rfl
  | succ n ih => exact ih

private theorem slots_repeatMeasureZero (n : Nat) (p : ToyProg) :
    toyGateSlots (repeatMeasureZero n p) = toyGateSlots p := by
  induction n with
  | zero => rfl
  | succ n ih => exact ih

private theorem slots_repeatHadamardZero (n : Nat) (p : ToyProg) :
    toyGateSlots (repeatHadamardZero n p) = n + toyGateSlots p := by
  induction n with
  | zero => simp [repeatHadamardZero]
  | succ n ih =>
    simp only [repeatHadamardZero, toyGateSlots, ih]
    omega

private theorem synth_repeatPhaseZero_low (S n : Nat) (p : ToyProg) :
    toySynthesisTCost S (repeatPhaseZero 3 n p) = n + toySynthesisTCost S p := by
  induction n with
  | zero => simp [repeatPhaseZero]
  | succ n ih =>
    simp only [repeatPhaseZero, toySynthesisTCost, ih]
    have h43 : ¬ (4 ≤ 3) := by decide
    rw [ite_eq_right_iff.mpr (fun h => absurd h h43)]
    omega

private theorem synth_repeatPhaseZero_high (S k n : Nat) (hk : 4 ≤ k) (p : ToyProg) :
    toySynthesisTCost S (repeatPhaseZero k n p) = n * S + toySynthesisTCost S p := by
  induction n with
  | zero => simp [repeatPhaseZero]
  | succ n ih =>
    simp only [repeatPhaseZero, toySynthesisTCost,
      ite_eq_left_iff.mpr (fun hn => absurd hk hn), ih, Nat.succ_mul]
    omega

/-- **Unbounded unpriced-axis inflation at fixed `Q×T`:**
For arbitrary `mExtra` measurements and `cExtra` Clifford gates, there exist two
toy programs with **identical** `Q`, `T`, and `Q×T`, while measurements increase by
`mExtra` and gate slots increase by `cExtra`. -/
theorem qt_invariant_under_unpriced_inflation (mExtra cExtra : Nat) :
    ∃ p₁ p₂ : ToyProg,
      toyStaticQubits p₁ = toyStaticQubits p₂ ∧
      toyTModel p₁ = toyTModel p₂ ∧
      toyQT p₁ = toyQT p₂ ∧
      toyMeasurements p₂ = toyMeasurements p₁ + mExtra ∧
      toyGateSlots p₂ = toyGateSlots p₁ + cExtra := by
  let p₁ := baseToffoliToy
  let p₂ := repeatMeasureZero mExtra (repeatHadamardZero cExtra baseToffoliToy)
  have h0 : 0 ∈ toyWires baseToffoliToy := by decide
  have h0H : 0 ∈ toyWires (repeatHadamardZero cExtra baseToffoliToy) :=
    mem_toyWires_repeatHadamardZero cExtra baseToffoliToy h0
  have hq : toyStaticQubits p₁ = toyStaticQubits p₂ := by
    unfold toyStaticQubits p₁ p₂
    rw [dedup_repeatMeasureZero mExtra _ h0H, dedup_repeatHadamardZero cExtra _ h0]
  have ht : toyTModel p₁ = toyTModel p₂ := by
    unfold p₁ p₂
    rw [tModel_repeatMeasureZero, tModel_repeatHadamardZero]
  refine ⟨p₁, p₂, hq, ht, by unfold toyQT; rw [hq, ht], ?_, ?_⟩
  · unfold p₁ p₂
    rw [meas_repeatMeasureZero, meas_repeatHadamardZero]
    omega
  · unfold p₁ p₂
    rw [slots_repeatMeasureZero, slots_repeatHadamardZero]
    omega

/-- **Rotation-synthesis blindness of `tModel`:**
Two toy programs with `n` phase gates at `k = 3` (Clifford+T native `T` gate) vs
`k ≥ 4` (high-precision dyadic rotation requiring `S` synthesized T-gates each)
have **identical** `Q`, `T`, and `Q×T`, yet differ by `n * (S - 1)` in synthesized
T-count. -/
theorem qt_blind_to_rotation_synthesis (n k S : Nat) (hk : 4 ≤ k) (hS : 1 ≤ S) :
    ∃ p₁ p₂ : ToyProg,
      toyStaticQubits p₁ = toyStaticQubits p₂ ∧
      toyTModel p₁ = toyTModel p₂ ∧
      toyQT p₁ = toyQT p₂ ∧
      toySynthesisTCost S p₂ = toySynthesisTCost S p₁ + n * (S - 1) := by
  let p₁ := repeatPhaseZero 3 n baseToffoliToy
  let p₂ := repeatPhaseZero k n baseToffoliToy
  have h0 : 0 ∈ toyWires baseToffoliToy := by decide
  have hq : toyStaticQubits p₁ = toyStaticQubits p₂ := by
    unfold toyStaticQubits p₁ p₂
    rw [dedup_repeatPhaseZero 3 n _ h0, dedup_repeatPhaseZero k n _ h0]
  have ht : toyTModel p₁ = toyTModel p₂ := by
    unfold p₁ p₂
    rw [tModel_repeatPhaseZero, tModel_repeatPhaseZero]
  refine ⟨p₁, p₂, hq, ht, by unfold toyQT; rw [hq, ht], ?_⟩
  unfold p₁ p₂
  rw [synth_repeatPhaseZero_high S k n hk, synth_repeatPhaseZero_low]
  have hmul : n * S = n + n * (S - 1) := by
    calc
      n * S = n * (1 + (S - 1)) := by congr 1; omega
      _ = n * 1 + n * (S - 1) := Nat.mul_add n 1 (S - 1)
      _ = n + n * (S - 1) := by rw [Nat.mul_one]
  omega

/-! ## Section 8. Fixed-Input (`D = 1`) vs Unknown-Code (`D ≥ 2`) Memory-Cut Obstruction -/

/-- Numerator of ECDSAFAIL-04's one-cut capacity cap `f_D(m) = min(1, 2^m / D)`. -/
def capNumerator (D m : Nat) : Nat := min D (2 ^ m)

/-- At `D = 1` (single fixed initial ket `|0⟩`, as in top-level `ShorECDLP.Challenge.Certificate`),
`m = 0` retained quantum qubits already saturates 100% capacity, collapsing ECDSAFAIL-04/06's
memory lower bound to the vacuous `m ≥ 0`. -/
theorem cap_one_vacuous (m : Nat) : capNumerator 1 m = 1 := by
  unfold capNumerator
  have h1 : 1 ≤ 2 ^ m := Nat.one_le_two_pow
  omega

theorem cap_two_requires_one_qubit :
    capNumerator 2 0 = 1 ∧ capNumerator 2 0 < 2 ∧ capNumerator 2 1 = 2 := by
  decide

/-- Direct linear-algebraic separation between `D = 1` and `D = 2`:
(1) The `D = 1` identity map factors trivially through `0` qubits (`Fin (2^0) = Fin 1`);
(2) The `D = 2` identity matrix CANNOT factor through `0` qubits (`Fin 1`) over `Int` (hence `Q`/`C`). -/
theorem fixed_input_zero_memory_cut_achieves_one :
    (∃ (A : Fin 1 → Fin 1 → Int) (B : Fin 1 → Fin 1 → Int),
      ∀ i j : Fin 1, B i 0 * A 0 j = if i = j then 1 else 0) ∧
    ¬ (∃ (A : Fin 1 → Fin 2 → Int) (B : Fin 2 → Fin 1 → Int),
      ∀ i j : Fin 2, B i 0 * A 0 j = if i = j then 1 else 0) := by
  constructor
  · refine ⟨fun _ _ => 1, fun _ _ => 1, ?_⟩
    intro i j
    match i, j with
    | ⟨0, _⟩, ⟨0, _⟩ => simp
  · rintro ⟨A, B, h⟩
    have h00 : B ⟨0, by decide⟩ 0 * A 0 ⟨0, by decide⟩ = 1 := by
      simpa using h ⟨0, by decide⟩ ⟨0, by decide⟩
    have h11 : B ⟨1, by decide⟩ 0 * A 0 ⟨1, by decide⟩ = 1 := by
      simpa using h ⟨1, by decide⟩ ⟨1, by decide⟩
    have h01 : B ⟨0, by decide⟩ 0 * A 0 ⟨1, by decide⟩ = 0 := by
      have hne : (⟨0, by decide⟩ : Fin 2) ≠ ⟨1, by decide⟩ := by decide
      simpa [hne] using h ⟨0, by decide⟩ ⟨1, by decide⟩
    have h10 : B ⟨1, by decide⟩ 0 * A 0 ⟨0, by decide⟩ = 0 := by
      have hne : (⟨1, by decide⟩ : Fin 2) ≠ ⟨0, by decide⟩ := by decide
      simpa [hne] using h ⟨1, by decide⟩ ⟨0, by decide⟩
    have hprod : (B ⟨0, by decide⟩ 0 * A 0 ⟨0, by decide⟩) * (B ⟨1, by decide⟩ 0 * A 0 ⟨1, by decide⟩)
        = (B ⟨0, by decide⟩ 0 * A 0 ⟨1, by decide⟩) * (B ⟨1, by decide⟩ 0 * A 0 ⟨0, by decide⟩) := by grind
    rw [h00, h11, h01, h10] at hprod
    omega

/-! ## Section 9. EvalMath MAM-01/MAM-02 Multidimensional Assurance & ShorECDLP Frontier -/

/-- Certified 5-axis ShorECDLP resource vector (all coordinates oriented lower-is-better). -/
structure CertVec where
  qubits : Nat
  tModel : Nat
  measurements : Nat
  candidateChecks : Nat
  coefficientRows : Nat

/-- Extended candidate profile including verifier hard-feasibility telemetry. -/
structure FullProfile where
  cert : CertVec
  verifierSeconds : Nat
  verifierRamMiB : Nat

def qtScore (v : CertVec) : Nat := v.qubits * v.tModel

/-- Exact Pareto dominance (lower-is-better on all 5 certified resource axes). -/
def paretoDominates5 (x y : CertVec) : Prop :=
  x.qubits ≤ y.qubits ∧
  x.tModel ≤ y.tModel ∧
  x.measurements ≤ y.measurements ∧
  x.candidateChecks ≤ y.candidateChecks ∧
  x.coefficientRows ≤ y.coefficientRows ∧
  (x.qubits < y.qubits ∨
   x.tModel < y.tModel ∨
   x.measurements < y.measurements ∨
   x.candidateChecks < y.candidateChecks ∨
   x.coefficientRows < y.coefficientRows)

/-- **MAM-01 Nonidentifiability Theorem:**
If two profiles agree on `(qubits, tModel)`, NO function of `(qubits, tModel)` alone
(including `Q×T`) can distinguish their measurements, candidate checks, coefficient rows,
verifier wall time, or verifier RAM. -/
theorem scalar_projection_nonidentifiable {α : Type} (f : Nat × Nat → α)
    (x y : FullProfile)
    (hQ : x.cert.qubits = y.cert.qubits)
    (hT : x.cert.tModel = y.cert.tModel) :
    f (x.cert.qubits, x.cert.tModel) = f (y.cert.qubits, y.cert.tModel) := by
  rw [hQ, hT]

/-- Exact frozen Naive baseline vector (`NumericCertificate.lean` / Yukon `baselineMetrics`). -/
def naiveVec : CertVec where
  qubits := 206624
  tModel := 8918039383771648
  measurements := 5385536
  candidateChecks := 26
  coefficientRows := 512

/-- Exact frozen Record entrant vector (`@7d85a52`, submission `a6675ce5-7d54-4cb9-8a6f-0383e1c33054`). -/
def recordVec : CertVec where
  qubits := 1323
  tModel := 137608573
  measurements := 7900000000
  candidateChecks := 31525197391593528
  coefficientRows := 983040

/-- Exact `ShorECDLP.Challenge.Contract` policy constants (`budget48`, `budget55`). -/
def budget48 : Nat := 2 ^ 48
def budget55 : Nat := 56 * (2 ^ 49 + 2)

/-- Exact arithmetic check of the published Yukon `Q×T` scores for Naive and Record `@7d85a52`. -/
theorem published_qt_scores_exact :
    qtScore naiveVec = 1842680969632432996352 ∧
    qtScore recordVec = 182056142079 := by
  decide

/-- **5D Pareto Incomparability of Certified Naive vs Record `@7d85a52`:**
Although Record reduces `Q×T` by `> 10^10×`, neither entry Pareto-dominates the other on
the 5-axis certified resource vector `(qubits, tModel, measurements, candidateChecks, coefficientRows)`. -/
theorem naive_record_pareto_incomparable :
    ¬ paretoDominates5 naiveVec recordVec ∧
    ¬ paretoDominates5 recordVec naiveVec := by
  constructor
  · intro h
    have hq := h.1
    simp [naiveVec, recordVec] at hq
  · intro h
    have hm := h.2.2.1
    simp [naiveVec, recordVec] at hm

/-- **Hard-Floor Admissibility Flip (`budget55` vs `budget48`):**
Under `officialLimits` (`budget55`), both `naiveVec` and `recordVec` pass `candidateChecks`;
under `Contract.lean`'s named `budget48 = 2^48`, `naiveVec` remains admissible while
`recordVec` is inadmissible (`31,525,197,391,593,528 > 281,474,976,710,656`). -/
theorem budget48_flips_admissibility :
    naiveVec.candidateChecks ≤ budget55 ∧
    recordVec.candidateChecks ≤ budget55 ∧
    naiveVec.candidateChecks ≤ budget48 ∧
    ¬ (recordVec.candidateChecks ≤ budget48) := by
  decide

/-- Parametric admissibility under a declared classical candidate-check cap `candCap`
(holding all other `officialLimits` fixed, which both `naiveVec` and `recordVec` satisfy). -/
def candidateAdmissible (candCap : Nat) (v : CertVec) : Prop :=
  v.candidateChecks ≤ candCap

/-- **Budget-Dependent Ordering Reversal (Concrete EvalMath Anti-Goodharting Theorem):**
Changing a single independently capped resource (`candidateChecks` from `budget55` to
`Contract.lean`'s `budget48 = 2^48`, with `Q×T` and all other coordinates unchanged)
reverses the accepted ordering between certified `Naive` and certified `Record @7d85a52`:
under `budget55` both are admissible and `Record` wins strictly on `Q×T`; under `budget48`
only `Naive` remains admissible while `Record` is rejected. -/
theorem budget_dependent_winner_reversal :
    (candidateAdmissible budget55 naiveVec ∧
     candidateAdmissible budget55 recordVec ∧
     qtScore recordVec < qtScore naiveVec) ∧
    (candidateAdmissible budget48 naiveVec ∧
     ¬ candidateAdmissible budget48 recordVec) := by
  unfold candidateAdmissible
  decide

/-- MAM-01 hard-feasibility gate incorporating the 2-hour (`7,200 s`) CI timeout
and a runner RAM cap `maxRamMiB`. -/
def verifierFeasible (maxRamMiB : Nat) (p : FullProfile) : Prop :=
  p.verifierSeconds ≤ 7200 ∧ p.verifierRamMiB ≤ maxRamMiB

/-- **Hard-Feasibility Separation of the 2-Hour Verifier Ceiling:**
A lower `Q×T` score does NOT imply admission when the verifier wall-clock ceiling
(`7,200 s`) or RAM cap is exceeded; feasibility and `Q×T` are non-compensatory. -/
theorem verifier_ceiling_blocks_lower_qt (maxRamMiB : Nat) (hRam : 1024 ≤ maxRamMiB) :
    ∃ pAdmitted pRejected : FullProfile,
      qtScore pRejected.cert < qtScore pAdmitted.cert ∧
      verifierFeasible maxRamMiB pAdmitted ∧
      ¬ verifierFeasible maxRamMiB pRejected := by
  let pAdmitted : FullProfile := ⟨recordVec, 3600, 1024⟩
  let pRejected : FullProfile :=
    ⟨{ recordVec with tModel := recordVec.tModel - 1 }, 7201, 1024⟩
  refine ⟨pAdmitted, pRejected, ?_, ?_, ?_⟩
  · decide
  · exact ⟨by decide, hRam⟩
  · intro h
    have ht : 7201 ≤ 7200 := h.1
    omega

end HNSHOR01
