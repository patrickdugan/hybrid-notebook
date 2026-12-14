import Private
import Debit
import Mathlib.LinearAlgebra.Matrix.Rank
import Mathlib.Analysis.Complex.Basic

set_option autoImplicit false
noncomputable section
open Matrix Finset
namespace AT07

/-- Project a computational word onto the sides already seen. A local
    distinguishing coordinate is renamed by the changed word containing it. -/
def visible (m u : Bool) (b : Bool × Bool) :=
  (if m then some b.1 else none, if u then some b.2 else none)

def cross (u b : Bool) := if u then (!b,b) else (b,!b)

theorem crossInj (u : Bool) : Function.Injective (cross u) := by
  intro b d h
  cases u
  · exact (Prod.mk.inj h).1
  · exact (Prod.mk.inj h).2

/-- If just one side is read, no earlier discrepancy can be used to
    remove the crossed prefix. Reading both rules out every changed row. -/
theorem firstSide (m u b : Bool) (seen : m = true ∨ u = true) :
    (visible m u (cross u b) = visible m u (b,b) ↔ m = false ∨ u = false) ∧
    (∀ c : Bool, visible true true (cross u b) ≠ visible true true (c,c)) ∧
    (∀ c : Bool, visible m u (b,b) = visible m u (c,c) → b = c) := by
  cases m <;> cases u <;> cases b <;> simp_all [visible,cross]

/-- After a single side has been read, the first disagreement is
    incompatible with either changed input. The same holds for a final trace. -/
theorem fixedBit (b u : Bool) (row : Bool × Bool)
    (h : visible true true row = visible true true (cross u b)) :
    row.1 = !(row.2) := by
  cases u <;> simp [visible, cross] at h <;> simp [h.1, h.2]

/-- A fixed high message bit leaves at most the two low-bit slices.
    The forbidden 11 slice can be set to zero. -/
def slices {n m : Type} (a : Bool → n → ℂ) (b : Bool → m → ℂ) : Matrix n m ℂ :=
  Matrix.of fun i j => ∑ t, a t i * b t j

theorem twoSlices {n m : Type} [Fintype n] [Fintype m]
    (a : Bool → n → ℂ) (b : Bool → m → ℂ) :
    (slices a b).rank ≤ 2 := by
  let A : Matrix n Bool ℂ := Matrix.of fun i t => a t i
  let B : Matrix Bool m ℂ := Matrix.of b
  have e : slices a b = A * B := rfl
  rw [e]
  simpa using ((rank_mul_le_left A B).trans A.rank_le_card_width)

theorem cannotRestore {n m i j : Type} [Fintype n] [Fintype m] [Fintype i] [Fintype j]
    (X : Matrix n m ℂ) (L : Matrix i n ℂ) (R : Matrix m j ℂ)
    (loss : X.rank ≤ 2) : (L * X * R).rank ≤ 2 :=
  (rank_mul_le_left _ _).trans ((rank_mul_le_right _ _).trans loss)

/-- Good and crossed branches are continued on the same residual register.
    At a mismatch the actual plan can change completely. The left subtree
    is a virtual disjoint refinement of the crossed output only. -/
inductive Refinement : ℝ → Type
  | skip (m : ℝ) (h : 0 ≤ m) : Refinement m
  | leaf (m tail : ℝ) (h : tail/20 ≤ m) : Refinement m
  | read {m l r : ℝ} (split : m = l+r) (a : Refinement l) (b : Refinement r) :
      Refinement m

def Refinement.weight {m : ℝ} : Refinement m → ℝ
  | .skip _ _ => 0
  | .leaf _ t _ => t
  | .read _ a b => a.weight + b.weight

theorem crossedTree {m : ℝ} (t : Refinement m) : FirstHit m (t.weight/20) := by
  induction t with
  | skip m h => simpa [Refinement.weight] using FirstHit.absent m h
  | leaf m z h => exact FirstHit.hit _ _ h
  | read split a b ha hb =>
    rw [Refinement.weight, add_div, split]
    exact FirstHit.split _ _ _ _ ha hb

theorem leafCharge (tau tail removed mass : ℝ) (lo : 1/20 ≤ tau) (ht : 0 ≤ tail)
    (deletion : tail ≤ removed) (gram : tau * removed ≤ mass) :
    tail/20 ≤ mass := by
  linarith only [gram, mul_le_mul_of_nonneg_right lo (ht.trans deletion), deletion]

theorem crossedDebit (m D q : ℝ) (tree : Refinement m) (hd : 0 ≤ D)
    (pay : 6/100*m ≤ D) (tail : 64/1000*q-8*D ≤ tree.weight) : q ≤ 5334*D := by
  have h := firstHitBound _ _ (crossedTree tree)
  apply AT06.crossed q m D hd pay
  linarith

end AT07

#print axioms AT07.crossInj
#print axioms AT07.firstSide
#print axioms AT07.fixedBit
#print axioms AT07.twoSlices
#print axioms AT07.cannotRestore
#print axioms AT07.crossedTree
#print axioms AT07.leafCharge
#print axioms AT07.crossedDebit
