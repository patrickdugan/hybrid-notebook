import Histories
import Mathlib.LinearAlgebra.Matrix.Kronecker

set_option autoImplicit false
noncomputable section
open Matrix Finset
open scoped ComplexOrder Kronecker
namespace AT07

variable {n r b : Type} [Fintype n] [Fintype r] [Fintype b]

/-- A Bob record acts on his half alone, including on a subnormalized input. -/
theorem productRecord [DecidableEq r] (X : Matrix n (r × b) ℂ)
    (sigma : Matrix r r ℂ) (rho W : Matrix b b ℂ) (prod : Xᴴ * X = sigma ⊗ₖ rho) :
    product ((1 : Matrix r r ℂ) ⊗ₖ W) X = sigma ⊗ₖ (Wᴴ * rho * W) := by
  rw [product, prod, conjTranspose_kronecker, conjTranspose_one,
    ← mul_kronecker_mul, ← mul_kronecker_mul, Matrix.one_mul, Matrix.mul_one]

def amount (z : Matrix r r ℂ) (X : Matrix n r ℂ) := (trace (product z X)).re

theorem amountNonneg (z : Matrix r r ℂ) (X : Matrix n r ℂ) :
    0 ≤ amount z X := (Complex.nonneg_iff.mp (productPositive z X).trace_nonneg).1

theorem bobSplit [DecidableEq r] (z : Matrix r r ℂ) (X : Matrix n r ℂ)
    (K : Bool → Matrix r r ℂ) (ok : ∑ i, K i * (K i)ᴴ = 1) :
    ∑ i, amount (z*K i) X = amount z X := by
  have e : ∀ i, product (z*K i) X = (K i)ᴴ * product z X * K i := by
    intro i
    simp only [product, conjTranspose_mul, Matrix.mul_assoc]
  have h : ∀ i, trace (product (z*K i) X) = trace ((K i * (K i)ᴴ) * product z X) := by
    intro i
    rw [e, trace_mul_comm, Matrix.mul_assoc]
  simp only [amount, h, ← Complex.re_sum, ← trace_sum, ← Matrix.sum_mul, ok, Matrix.one_mul]

/-- Unweighted sum over private Bob bits of a fixed length, padding unused
    slots with a deterministic outcome and a zero Kraus row. -/
def overBits : ℕ → (Tape → ℝ) → ℝ
  | 0, f => f []
  | k+1, f => ∑ j : Bool, overBits k (fun t => f (j::t))

theorem emptyRows (k : ℕ) : overBits k (fun _ => 0) = 0 := by
  induction k with
  | zero => rfl
  | succ k ih => simp [overBits, ih]

variable [DecidableEq n] [DecidableEq r] (P : Controller n r)

/-- On a fixed tape legal Bob branches exhaust the mass. Missing or
    impossible prefixes can only decrease it. -/
theorem bobMass (ok : ∀ h w, ∑ i, P.right h w i * (P.right h w i)ᴴ = 1)
    (k : ℕ) (view : BView) (s : Tape) (z : Matrix r r ℂ) (X : Matrix n r ℂ) :
    overBits k (fun js => amount (rows P js view s z) X) ≤ amount z X := by
  induction k generalizing view s z with
  | zero => exact le_rfl
  | succ k ih =>
    rw [overBits]
    cases e : P.decoder view s with
    | none =>
      simp only [rows, e, amount, product, conjTranspose_zero, Matrix.zero_mul,
        trace_zero, Complex.zero_re, emptyRows, Finset.sum_const_zero]
      exact amountNonneg z X
    | some wt =>
      obtain ⟨w,t⟩ := wt
      refine le_trans ?_ (bobSplit z X _ (ok view w)).le
      apply sum_le_sum
      intro i _
      simp only [rows, e]
      exact ih _ _ _

end AT07

#print axioms AT07.productRecord
#print axioms AT07.amountNonneg
#print axioms AT07.bobSplit
#print axioms AT07.emptyRows
#print axioms AT07.bobMass
