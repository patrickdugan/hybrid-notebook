import Layers

set_option autoImplicit false
noncomputable section
open Matrix Finset
open scoped ComplexOrder
namespace AT06

variable {n m r o : Type} [Fintype n] [Fintype m] [Fintype o]

/-- X is a rectangular purification. Its column Gram records the untouched system. -/
theorem gramInstrument [DecidableEq n] (K : o → Matrix m n ℂ)
    (h : ∑ i, (K i)ᴴ * K i = 1) (X : Matrix n r ℂ) :
    ∑ i, (K i * X)ᴴ * (K i * X) = Xᴴ * X := by
  simp only [conjTranspose_mul, Matrix.mul_assoc, ← Matrix.mul_sum]
  simp_rw [← Matrix.mul_assoc (K _)ᴴ]
  rw [← Matrix.sum_mul, h, Matrix.one_mul]

/-- Subsets include private records. Their complement remains positive. -/
theorem gramSubset [Fintype r] [DecidableEq n] (K : o → Matrix m n ℂ)
    (h : ∑ i, (K i)ᴴ * K i = 1) (X : Matrix n r ℂ) (s : Finset o) :
    (Xᴴ * X - ∑ i ∈ s, (K i * X)ᴴ * (K i * X)).PosSemidef := by
  classical
  rw [← gramInstrument K h X, ← sum_sdiff (subset_univ s), add_sub_cancel_right]
  exact Matrix.posSemidef_sum _ (fun i _ => posSemidef_conjTranspose_mul_self _)

omit [Fintype n] in
theorem eraseGram (X : Matrix (o × m) r ℂ) :
    ∑ i : o, (X.submatrix (fun a => (i,a)) id)ᴴ * X.submatrix (fun a => (i,a)) id =
    Xᴴ * X := by
  ext i j
  simp only [Matrix.sum_apply, Matrix.mul_apply, conjTranspose_apply, submatrix_apply, id_eq,
    Fintype.sum_prod_type]

variable [Fintype r]

def pay (A : Matrix n n ℂ) (X : Matrix n r ℂ) : ℝ :=
  (trace (A * (X * Xᴴ))).re

theorem payMono (A D : Matrix n n ℂ) (X : Matrix n r ℂ)
    (h : (A-D).PosSemidef) : pay D X ≤ pay A X := by
  exact (AT05.traceOrder A D X h).1

theorem payPull (H : Matrix m m ℂ) (K : Matrix m n ℂ) (X : Matrix n r ℂ) :
    pay H (K*X) = pay (Kᴴ*H*K) X := by
  unfold pay
  rw [conjTranspose_mul, ← Matrix.mul_assoc (K*X), ← Matrix.mul_assoc,
      trace_mul_comm, ← Matrix.mul_assoc, ← Matrix.mul_assoc]
  simp only [Matrix.mul_assoc]

theorem paySum (A : o → Matrix n n ℂ) (X : Matrix n r ℂ) :
    pay (∑ i, A i) X = ∑ i, pay (A i) X := by
  simp only [pay, Matrix.sum_mul, trace_sum, Complex.re_sum]

theorem payAdd (A B : Matrix n n ℂ) (X : Matrix n r ℂ) :
    pay (A+B) X = pay A X + pay B X := by
  simp only [pay, Matrix.add_mul, trace_add, Complex.add_re]

theorem payMix (A : o → Matrix n n ℂ) (w : o → ℝ) (X : Matrix n r ℂ) :
    pay (∑ i, (w i : ℂ) • A i) X = ∑ i, w i * pay (A i) X := by
  rw [paySum]
  apply sum_congr rfl
  intro i _
  simp [pay, smul_mul_assoc, trace_smul]

/-- One matrix comparison proves the bound for every complex purification. -/
theorem budget (A : o → Matrix m m ℂ) (K : o → Matrix m n ℂ)
    (H C : Matrix n n ℂ) (X : Matrix n r ℂ)
    (h : (H+C-∑ i, (K i)ᴴ * A i * K i).PosSemidef) :
    (∑ i, pay (A i) (K i * X)) - pay C X ≤ pay H X := by
  have h0 := payMono _ _ X h
  rw [paySum, payAdd] at h0
  simp only [payPull]
  exact sub_le_iff_le_add.mpr h0

end AT06

#print axioms AT06.gramInstrument
#print axioms AT06.gramSubset
#print axioms AT06.eraseGram
#print axioms AT06.payMono
#print axioms AT06.payPull
#print axioms AT06.paySum
#print axioms AT06.payAdd
#print axioms AT06.payMix
#print axioms AT06.budget
