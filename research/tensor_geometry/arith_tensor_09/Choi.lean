import Rect
import Mathlib.Analysis.Matrix.Order

set_option autoImplicit false
noncomputable section
open Matrix Finset AT08
open scoped ComplexOrder Kronecker MatrixOrder
namespace AT09

variable {A B N : Type} [Fintype A] [Fintype B] [Fintype N]

theorem gramPSD (J : Matrix N N ℂ) (h : J.PosSemidef) :
    ∃ F : Matrix N N ℂ, F * Fᴴ = J := by
  classical
  refine ⟨CFC.sqrt J, ?_⟩
  have hm : (CFC.sqrt J)ᴴ = CFC.sqrt J := (CFC.sqrt_nonneg J).posSemidef.1
  rw [hm, ← sq, CFC.sq_sqrt J h.nonneg]

def unpack (F : Matrix (A × B) (A × B) ℂ) (l : A × B) : Matrix B A ℂ :=
  Matrix.of fun b i => F (i,b) l

def decode (J : Matrix (A × B) (A × B) ℂ) (X : Matrix A A ℂ) : Matrix B B ℂ :=
  Matrix.of fun b c => ∑ i, ∑ j, X i j * J (i,b) (j,c)

omit [Fintype B] in
theorem onUnit [DecidableEq A] (J : Matrix (A × B) (A × B) ℂ)
    (i j : A) (b c : B) :
    decode J (Matrix.single i j 1) b c = J (i,b) (j,c) := by
  simp [decode,Matrix.single_apply,ite_mul,ite_and]

theorem decodedGram (F : Matrix (A × B) (A × B) ℂ) (X : Matrix A A ℂ) :
    send (unpack F) X = decode (F * Fᴴ) X := by
  ext b c
  simp only [send,unpack,decode,Matrix.sum_apply,Matrix.mul_apply,
    Matrix.conjTranspose_apply,of_apply,Finset.sum_mul,Finset.mul_sum]
  rw [Finset.sum_comm]
  conv_rhs => rw [Finset.sum_comm]
  apply sum_congr rfl
  intro j _
  rw [Finset.sum_comm]
  apply sum_congr rfl
  intro i _
  apply sum_congr rfl
  intro l _
  ring

theorem gramTrace (F : Matrix (A × B) (A × B) ℂ) :
    ∑ l, (unpack F l)ᴴ * unpack F l = (marginal (F * Fᴴ))ᵀ := by
  ext i j
  simp only [Matrix.sum_apply,unpack,marginal,Matrix.transpose_apply,Matrix.mul_apply,
    Matrix.conjTranspose_apply,of_apply]
  rw [Finset.sum_comm]
  exact sum_congr rfl (fun b _ => sum_congr rfl (fun l _ => mul_comm _ _))

theorem krausOfChoi [DecidableEq A] (J : Matrix (A × B) (A × B) ℂ)
    (pos : J.PosSemidef) (tp : marginal J = 1) :
    ∃ K : A × B → Matrix B A ℂ, (∑ l, (K l)ᴴ * K l = 1) ∧
      ∀ X, send K X = decode J X := by
  obtain ⟨F,rfl⟩ := gramPSD J pos
  exact ⟨unpack F, by rw [gramTrace,tp,transpose_one], decodedGram F⟩

omit [Fintype A] in
theorem residualTrace [DecidableEq A] (J : Matrix (A × B) (A × B) ℂ)
    (tp : marginal J = 1) (H : Matrix B B ℂ) :
    marginal (J - (1 : Matrix A A ℂ) ⊗ₖ H) = (1-trace H) • (1 : Matrix A A ℂ) := by
  ext i j
  have h := congrArg (fun x : Matrix A A ℂ => x i j) tp
  simp only [marginal,of_apply] at h
  simp only [marginal,of_apply,Matrix.sub_apply,Matrix.kroneckerMap_apply,
    sum_sub_distrib,h,Matrix.smul_apply,smul_eq_mul,Matrix.trace,Matrix.diag_apply]
  rw [sub_mul,one_mul,mul_comm (∑ x, H x x),Finset.mul_sum]

theorem residualZero (J : Matrix (A × B) (A × B) ℂ) (pos : J.PosSemidef)
    (gone : marginal J = 0) : J = 0 := by
  apply pos.trace_eq_zero_iff.mp
  have h := congrArg Matrix.trace gone
  simpa [Matrix.trace,marginal,Fintype.sum_prod_type] using h

theorem scaledKraus [DecidableEq A] (R : Matrix (A × B) (A × B) ℂ)
    (pos : R.PosSemidef) (q : ℝ) (hq : 0 < q)
    (mass : marginal R = (q:ℂ) • (1 : Matrix A A ℂ)) :
    ∃ K : A × B → Matrix B A ℂ, (∑ l, (K l)ᴴ * K l = 1) ∧
      ∀ X, (q:ℂ) • send K X = decode R X := by
  have nz : (q:ℂ) ≠ 0 := Complex.ofReal_ne_zero.mpr hq.ne'
  have hp : ((q:ℂ)⁻¹ • R).PosSemidef :=
    pos.smul (inv_nonneg.mpr (Complex.zero_le_real.mpr hq.le))
  have ht : marginal ((q:ℂ)⁻¹ • R) = 1 := by
    rw [show marginal ((q:ℂ)⁻¹ • R) = (q:ℂ)⁻¹ • marginal R from by
      ext i j; simp [marginal,Finset.mul_sum],mass,inv_smul_smul₀ nz]
  obtain ⟨K,tp,rep⟩ := krausOfChoi _ hp ht
  refine ⟨K,tp,fun X => ?_⟩
  rw [rep]
  ext b c
  simp only [decode,Matrix.smul_apply,of_apply,smul_eq_mul,Finset.mul_sum]
  exact sum_congr rfl fun i _ => sum_congr rfl fun j _ => by
    rw [mul_left_comm, mul_inv_cancel_left₀ nz]

omit [Fintype B] in
theorem resetPart [DecidableEq A] (J : Matrix (A × B) (A × B) ℂ)
    (H : Matrix B B ℂ) (X : Matrix A A ℂ) :
    decode J X = trace X • H + decode (J - (1 : Matrix A A ℂ) ⊗ₖ H) X := by
  ext b c
  simp [decode,Matrix.kroneckerMap_apply,Matrix.one_apply,Matrix.trace,mul_sub,
    sum_sub_distrib,Finset.sum_mul,mul_ite,ite_mul]

end AT09

#print axioms AT09.gramPSD
#print axioms AT09.onUnit
#print axioms AT09.decodedGram
#print axioms AT09.gramTrace
#print axioms AT09.krausOfChoi
#print axioms AT09.residualTrace
#print axioms AT09.residualZero
#print axioms AT09.scaledKraus
#print axioms AT09.resetPart
