import Reset
import Mathlib.Tactic.Ring

set_option autoImplicit false
noncomputable section
open Matrix Finset AT08
open scoped Kronecker
namespace AT09

variable {E A I : Type} [Fintype E] [Fintype A] [Fintype I]
variable [DecidableEq E] [DecidableEq A]

def lifted (E : Type) [DecidableEq E] (K : I → Matrix A A ℂ) (i : I) :=
  (1 : Matrix E E ℂ) ⊗ₖ K i

theorem jointComplete (K : I → Matrix A A ℂ) (tp : ∑ i, (K i)ᴴ * K i = 1) :
    ∑ i, (lifted E K i)ᴴ * lifted E K i = 1 := by
  simp only [lifted, conjTranspose_kronecker, conjTranspose_one,
    ← mul_kronecker_mul, Matrix.one_mul]
  have h : ((1 : Matrix E E ℂ) ⊗ₖ (1 : Matrix A A ℂ)) = 1 := by rw [one_kronecker_one]
  rw [← h]
  ext ⟨a,b⟩ ⟨c,d⟩
  simp only [Matrix.sum_apply, Matrix.kroneckerMap_apply, ← Finset.mul_sum]
  rw [← Matrix.sum_apply, tp]

def slice (X : Matrix (E × A) (E × A) ℂ) (a b : E) :=
  X.submatrix (fun i => (a,i)) (fun j => (b,j))

omit [DecidableEq A] in
theorem sliceAction (K : Matrix A A ℂ) (X : Matrix (E × A) (E × A) ℂ) (a b : E) :
    slice (((1 : Matrix E E ℂ) ⊗ₖ K) * X * ((1 : Matrix E E ℂ) ⊗ₖ K)ᴴ) a b =
      K * slice X a b * Kᴴ := by
  ext i j
  simp [slice, Matrix.mul_apply, Fintype.sum_prod_type, Matrix.kroneckerMap_apply,
    Matrix.one_apply, ite_mul, apply_ite (starRingEnd ℂ), mul_ite]

theorem preserve (K : I → Matrix A A ℂ) (tp : ∑ i, (K i)ᴴ * K i = 1)
    (X : Matrix (E × A) (E × A) ℂ) :
    marginal (ensemble (lifted E K) X) = marginal X := by
  ext a b
  change trace (slice (ensemble (lifted E K) X) a b) = trace (slice X a b)
  have expand : slice (ensemble (lifted E K) X) a b =
      ∑ i, K i * slice X a b * (K i)ᴴ := by
    simp_rw [← sliceAction]
    ext u v
    simp only [slice, ensemble, lifted, submatrix_apply, Matrix.sum_apply]
  have rotate (i : I) : trace (K i * slice X a b * (K i)ᴴ) =
      trace (((K i)ᴴ * K i) * slice X a b) := by
    rw [trace_mul_comm, Matrix.mul_assoc]
  rw [expand, trace_sum]
  simp_rw [rotate]
  rw [← trace_sum, ← Matrix.sum_mul, tp, Matrix.one_mul]

theorem liftedReset (K : I → Matrix A A ℂ) (tp : ∑ i, (K i)ᴴ * K i = 1)
    (D : Matrix A A ℂ) (t : ℝ) (ht : t ≤ 1)
    (X Y : Matrix (E × A) (E × A) ℂ) (same : marginal X = marginal Y)
    (u : ℝ) (testedXY : tested X Y u) :
    tested (resetMix (lifted E K) D t X) (resetMix (lifted E K) D t Y) ((1-t)*u) :=
  completeReset _ (jointComplete K tp) D t ht X Y same u testedXY

theorem mixPreserve (K : I → Matrix A A ℂ) (tp : ∑ i, (K i)ᴴ * K i = 1)
    (D : Matrix A A ℂ) (norm : trace D = 1) (t : ℝ)
    (X : Matrix (E × A) (E × A) ℂ) :
    marginal (resetMix (lifted E K) D t X) = marginal X := by
  ext a b
  have h := congrArg (fun M : Matrix E E ℂ => M a b) (preserve K tp X)
  have d : ∑ i, D i i = 1 := norm
  change ∑ i, (ensemble (lifted E K) X) (a,i) (b,i) = marginal X a b at h
  change ∑ i, (resetMix (lifted E K) D t X) (a,i) (b,i) = marginal X a b
  simp only [resetMix, Matrix.add_apply, Matrix.smul_apply, smul_eq_mul,
    Matrix.kroneckerMap_apply, sum_add_distrib, ← Finset.mul_sum, d, h,
    Complex.ofReal_sub, Complex.ofReal_one]
  ring

theorem repeatedReset (K : I → Matrix A A ℂ) (tp : ∑ i, (K i)ᴴ * K i = 1)
    (D : Matrix A A ℂ) (norm : trace D = 1) (t : ℝ) (ht : t ≤ 1)
    (X Y : ℕ → Matrix (E × A) (E × A) ℂ)
    (hx : ∀ i, X (i+1) = resetMix (lifted E K) D t (X i))
    (hy : ∀ i, Y (i+1) = resetMix (lifted E K) D t (Y i))
    (same : marginal (X 0) = marginal (Y 0))
    (u : ℝ) (initial : tested (X 0) (Y 0) u) (n : ℕ) :
    marginal (X n) = marginal (Y n) ∧ tested (X n) (Y n) ((1-t)^n*u) := by
  induction n with
  | zero => rw [pow_zero,one_mul]; exact ⟨same,initial⟩
  | succ n ih =>
    rw [hx,hy,pow_succ',mul_assoc]
    exact ⟨by rw [mixPreserve K tp D norm, mixPreserve K tp D norm, ih.1],
      liftedReset K tp D t ht _ _ ih.1 _ ih.2⟩

end AT09

#print axioms AT09.jointComplete
#print axioms AT09.sliceAction
#print axioms AT09.preserve
#print axioms AT09.liftedReset
#print axioms AT09.mixPreserve
#print axioms AT09.repeatedReset
