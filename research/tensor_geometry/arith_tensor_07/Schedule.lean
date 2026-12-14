import Mathlib.Basic.Real.Basic
import Mathlib.Tactic.NormNum
import Mathlib.Tactic.Linarith
import Mathlib.Tactic.Positivity

set_option autoImplicit false
noncomputable section
namespace AT07

/-- No cutoff on the number of private observations or on the paid prefix length. -/
theorem codeFloor (k : ℕ) : (4 : ℝ) ≤ k + 8/(2:ℝ)^k := by
  rcases k with _ | k
  · norm_num
  rcases k with _ | k
  · norm_num
  rcases k with _ | k
  · norm_num
  rcases k with _ | k
  · norm_num
  have h : (0:ℝ) ≤ 8/(2:ℝ)^(k+1+1+1+1) := by positivity
  push_cast
  linarith [Nat.cast_nonneg (α := ℝ) k]

/-- Parameters from a single surviving path. live counts Alice wire-ticks after
    tick three. dec is the part of the Bob operation charge counted separately. -/
structure Slot where
  r : ℕ
  b : ℕ
  receipt : ℝ
  live : ℝ
  rounds : ℝ
  messages : ℝ
  dec : ℝ
  wanted : ℝ
  oneRound : 1 ≤ rounds
  oneMessage : 1 ≤ messages
  observed : 2*(r:ℝ) ≤ live
  nonnegative : 0 ≤ dec
  optional : wanted ≤ 13

def localBill (p : Slot) : ℝ :=
  24+2+4*(p.receipt-3)+5*p.rounds+4*p.messages+
  2*(p.r:ℝ)+p.live+3*(p.b:ℝ)+p.dec

def debit (p : Slot) : ℝ :=
  94-32/2^p.r-24/2^p.b+p.wanted

theorem discount (p : Slot) :
    debit p ≤ 66+4*(p.r:ℝ)+3*(p.b:ℝ)+p.wanted := by
  unfold debit
  simp only [div_eq_mul_inv] at *
  have hr := codeFloor p.r
  have hb := codeFloor p.b
  simp only [div_eq_mul_inv] at hr hb
  linarith

theorem earlySlot (p : Slot) (wait : 8 ≤ p.receipt) (paid : p.wanted ≤ p.dec) :
    debit p ≤ localBill p + 11 := by
  unfold localBill
  linarith [discount p, p.oneMessage, p.oneRound, p.observed]

theorem lateSlot (p : Slot) (wait : 11 ≤ p.receipt) (paid : p.wanted ≤ p.dec) :
    debit p + 1 ≤ localBill p := by
  unfold localBill
  linarith [discount p, p.oneMessage, p.oneRound, p.observed]

theorem overlapSlot (p : Slot) (wait : 11 ≤ p.receipt)
    (rounds : 2 ≤ p.rounds) (messages : 2 ≤ p.messages)
    (lateWire : 2*(p.r:ℝ)+3 ≤ p.live) :
    debit p ≤ localBill p := by
  unfold localBill
  linarith [discount p, p.optional, p.nonnegative]

theorem preCached (dispatch bob : ℝ)
    (cases : (dispatch = 8 ∧ 23 ≤ bob) ∨ (dispatch = 9 ∧ 19 ≤ bob) ∨
      (10 ≤ dispatch ∧ 20 ≤ bob)) :
    75 ≤ 4*dispatch+20+bob ∧ (10 ≤ dispatch → 80 ≤ 4*dispatch+20+bob) := by
  rcases cases with h | h | h <;> constructor <;> intros <;> linarith

theorem preFresh (dispatch bob : ℝ) (earliest : 11 ≤ dispatch) (cost : 20 ≤ bob) :
    84 ≤ 4*dispatch+20+bob ∧ (12 ≤ dispatch → 88 ≤ 4*dispatch+20+bob) := by
  constructor
  · linarith
  · intro
    linarith

end AT07

#print axioms AT07.codeFloor
#print axioms AT07.discount
#print axioms AT07.earlySlot
#print axioms AT07.lateSlot
#print axioms AT07.overlapSlot
#print axioms AT07.preCached
#print axioms AT07.preFresh
