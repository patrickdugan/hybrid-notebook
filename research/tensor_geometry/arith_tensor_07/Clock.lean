import Schedule
import Debit
import Mathlib.Data.Fintype.Card
import Mathlib.Data.Fintype.Prod
import Mathlib.Data.Fintype.Sum
import Mathlib.Tactic.NormNum

set_option autoImplicit false
namespace AT07

/-- A concrete set of occupied wire ticks after tick three. Observation i
    occupies [atTick i, atTick i + 2). A wire may occur repeatedly. -/
structure Reads (n : ℕ) where
  cells : Finset (ℕ × ℕ)
  wire : Fin n → ℕ
  atTick : Fin n → ℕ
  start : ∀ i, 3 ≤ atTick i
  live : ∀ i (k : Fin 2), (wire i, atTick i+k.val) ∈ cells
  separate : ∀ i j, wire i = wire j → i ≠ j →
    atTick i + 2 ≤ atTick j ∨ atTick j + 2 ≤ atTick i

variable {n : ℕ}

def Reads.mapCell (R : Reads n) (p : Fin n × Fin 2) : ↥R.cells :=
  ⟨(R.wire p.1, R.atTick p.1+p.2.val), R.live _ _⟩

theorem Reads.inj (R : Reads n) : Function.Injective R.mapCell := by
  rintro ⟨i,k⟩ ⟨j,l⟩ eq
  have a := congrArg Subtype.val eq
  change (R.wire i, R.atTick i + k.val) = (R.wire j, R.atTick j + l.val) at a
  obtain ⟨w,t⟩ := Prod.mk.inj a
  by_cases h : i = j
  · subst j
    exact Prod.ext rfl (Fin.ext (Nat.add_left_cancel t))
  · have d := R.separate i j w h
    omega

theorem Reads.cover (R : Reads n) : 2*n ≤ R.cells.card := by
  have h := Fintype.card_le_of_injective R.mapCell R.inj
  simpa [Nat.mul_comm] using h

/-- One late bit with a live preceding three-tick segment. If a previous
    read on this wire finished later, this segment would double count. -/
structure Late (R : Reads n) where
  i : Fin n
  late : 6 ≤ R.atTick i
  occupied : ∀ k : Fin 3, (R.wire i, R.atTick i-3+k.val) ∈ R.cells
  gap : ∀ j, R.wire j = R.wire i → R.atTick j < R.atTick i →
    R.atTick j + 5 ≤ R.atTick i

theorem Reads.lateCover (R : Reads n) (L : Late R) : 2*n+3 ≤ R.cells.card := by
  let f : Fin 3 → ↥R.cells :=
    fun k => ⟨(R.wire L.i, R.atTick L.i-3+k.val), L.occupied k⟩
  have fi : Function.Injective f := by
    intro k l h
    exact Fin.ext (Nat.add_left_cancel (Prod.mk.inj (congrArg Subtype.val h)).2)
  have dis : ∀ p k, R.mapCell p ≠ f k := by
    rintro ⟨j,l⟩ k eq
    have a := congrArg Subtype.val eq
    change (R.wire j, R.atTick j+l.val) = (R.wire L.i, R.atTick L.i-3+k.val) at a
    obtain ⟨w,t⟩ := Prod.mk.inj a
    have h := L.late
    have h' := L.gap j w (by omega)
    omega
  have inj : Function.Injective (Sum.elim R.mapCell f) := by
    rintro (p|p) (q|q) e
    · exact congrArg Sum.inl (R.inj e)
    · exact (dis p q e).elim
    · exact (dis q p e.symm).elim
    · exact congrArg Sum.inr (fi e)
  simpa [Nat.mul_comm] using Fintype.card_le_of_injective _ inj

/-- A paid report has to wait for a complete read, then spend three ticks. -/
structure Window (R : Reads n) where
  last : Fin n
  latest : ∀ j, R.atTick j ≤ R.atTick last
  launch : ℕ
  causal : R.atTick last + 2 ≤ launch
  rounds : ℕ
  messages : ℕ
  bits : ℕ
  one : 1 ≤ rounds
  report : 1 ≤ messages
  operation : Bool

def buildSlot {R : Reads n} (w : Window R) (separate : Bool) : Slot where
  r := n
  b := w.bits
  receipt := w.launch + (3:ℝ)
  live := R.cells.card
  rounds := w.rounds
  messages := w.messages
  dec := if separate && w.operation then 13 else 0
  wanted := if w.operation then 13 else 0
  oneRound := by exact_mod_cast w.one
  oneMessage := by exact_mod_cast w.report
  observed := by exact_mod_cast R.cover
  nonnegative := by split <;> norm_num
  optional := by split <;> norm_num

theorem windowDebit {R : Reads n} (w : Window R) (sep : Bool)
    (both : sep = false → 2 ≤ w.rounds ∧ 2 ≤ w.messages ∧
      ∃ L : Late R, L.i = w.last) :
    debit (buildSlot w sep) ≤ localBill (buildSlot w sep) +
      (if R.atTick w.last < 6 then 11 else 0) := by
  have a := R.start w.last
  have b := w.causal
  cases sep with
  | true =>
    have paid : (buildSlot w true).wanted ≤ (buildSlot w true).dec := by
      simp [buildSlot]
    split
    · apply earlySlot _ _ paid
      simp only [buildSlot]
      exact_mod_cast (show 8 ≤ w.launch+3 by omega)
    · rw [add_zero]
      have h : 11 ≤ (buildSlot w true).receipt := by
        simp only [buildSlot]
        exact_mod_cast (show 11 ≤ w.launch+3 by omega)
      linarith only [lateSlot _ h paid]
  | false =>
    obtain ⟨h1,h2,L,hl⟩ := both rfl
    have hl' := L.late
    rw [hl] at hl'
    rw [ite_eq_right (by omega), add_zero]
    apply overlapSlot <;> simp only [buildSlot]
    · exact_mod_cast (show 11 ≤ w.launch+3 by omega)
    · exact_mod_cast h1
    · exact_mod_cast h2
    · exact_mod_cast R.lateCover L

/-- Earliest cached layer, at least two stock inputs. Four nonconstant
    outputs. Charge one gate if there are any fresh outputs. -/
theorem stockEight (survive consume gates live : ℕ)
    (stock : 2 ≤ survive+consume) (limit : survive ≤ 4)
    (useGate : survive < 4 → 1 ≤ gates)
    (ticks : 8*survive+6*consume+3*(4-survive) ≤ live) :
    23 ≤ live+gates := by omega

theorem lastLayer (l survive gates live : ℕ) (wait : 9 ≤ l)
    (cases : (survive = 0 ∧ 18 ≤ live ∧ 2 ≤ gates) ∨
      (survive = 1 ∧ l+9 ≤ live ∧ 1 ≤ gates) ∨ (2 ≤ survive ∧ 2*l+6 ≤ live)) :
    19 ≤ live+gates ∧ (10 ≤ l → 20 ≤ live+gates) := by omega

/-- Readiness is tested on the prefix before receiving the report. -/
theorem dispatchClass (l spent : ℕ) (start : 8 ≤ l)
    (at8 : l = 8 → 23 ≤ spent)
    (cut : l = 9 → ∃ before, 6 ≤ before ∧ before+4*(8-(l-3)) ≤ spent) :
    spent < 14 → 10 ≤ l := by
  intro no
  by_cases h : l = 9
  · obtain ⟨b,hb,hb'⟩ := cut h
    omega
  · omega

/-- Exposing the prefix before Alice's outcome preserves the mixture cost. -/
theorem tariff (a f f' c c' B B' w : ℝ) (p : a*f-c ≤ B) (q : a*f'-c' ≤ B')
    (lo : 0 ≤ w) (hi : w ≤ 1) (pos : 0 ≤ a)
    (target : 9/10 ≤ w*f+(1-w)*f') :
    9/10*a-max B B' ≤ w*c+(1-w)*c' := by
  have h := AT06.commonSlope a c f c' f' B B' (max B B') w p q
    (le_max_left _ _) (le_max_right _ _) lo hi
  linarith only [h, mul_le_mul_of_nonneg_left target pos]

end AT07

#print axioms AT07.Reads.inj
#print axioms AT07.Reads.cover
#print axioms AT07.Reads.lateCover
#print axioms AT07.windowDebit
#print axioms AT07.stockEight
#print axioms AT07.lastLayer
#print axioms AT07.dispatchClass
#print axioms AT07.tariff
