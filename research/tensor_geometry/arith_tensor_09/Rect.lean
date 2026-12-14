import Lift

set_option autoImplicit false
noncomputable section
open Matrix Finset AT08
open scoped Kronecker ComplexOrder
namespace AT09

variable {E A B I O : Type} [Fintype E] [Fintype A] [Fintype B] [Fintype I]
  [Fintype O] [DecidableEq E] [DecidableEq A]

def extend (E : Type) [DecidableEq E] (K : Matrix B A ℂ) :=
  (1 : Matrix E E ℂ) ⊗ₖ K

def send (K : I → Matrix B A ℂ) (X : Matrix A A ℂ) : Matrix B B ℂ :=
  ∑ i, K i * X * (K i)ᴴ

def joint (K : I → Matrix B A ℂ) (X : Matrix (E × A) (E × A) ℂ) :=
  send (fun i => extend E (K i)) X

omit [Fintype A] in
theorem rectangularGram (K : I → Matrix B A ℂ) (tp : ∑ i, (K i)ᴴ * K i = 1) :
    ∑ i, (extend E (K i))ᴴ * extend E (K i) = 1 := by
  simp only [extend,conjTranspose_kronecker,conjTranspose_one,
    ← mul_kronecker_mul,Matrix.one_mul]
  have h : ((1 : Matrix E E ℂ) ⊗ₖ (1 : Matrix A A ℂ)) = 1 := by rw [one_kronecker_one]
  rw [← h]
  ext ⟨a,b⟩ ⟨c,d⟩
  simp only [Matrix.sum_apply,Matrix.kroneckerMap_apply,← Finset.mul_sum]
  rw [← Matrix.sum_apply,tp]

omit [DecidableEq A] [Fintype B] in
theorem rectSlice (K : Matrix B A ℂ) (X : Matrix (E × A) (E × A) ℂ) (a b : E) :
    slice (extend E K * X * (extend E K)ᴴ) a b =
      K * slice X a b * Kᴴ := by
  ext i j
  simp [extend,slice,Matrix.mul_apply,Fintype.sum_prod_type,Matrix.kroneckerMap_apply,
    Matrix.one_apply,ite_mul,apply_ite (starRingEnd ℂ),mul_ite]

omit [DecidableEq A] [Fintype B] in
theorem jointSlice (K : I → Matrix B A ℂ) (X : Matrix (E × A) (E × A) ℂ) (a b : E) :
    slice (joint K X) a b = send K (slice X a b) := by
  unfold send
  simp_rw [← rectSlice]
  ext i j
  simp only [joint,send,slice,submatrix_apply,Matrix.sum_apply]

theorem traceSend (K : I → Matrix B A ℂ) (tp : ∑ i, (K i)ᴴ * K i = 1)
    (X : Matrix A A ℂ) : trace (send K X) = trace X := by
  have rotate (i : I) : trace (K i * X * (K i)ᴴ) = trace (((K i)ᴴ * K i) * X) := by
    rw [trace_mul_comm,Matrix.mul_assoc]
  rw [send,trace_sum]
  simp_rw [rotate]
  rw [← trace_sum, ← Matrix.sum_mul,tp,Matrix.one_mul]

theorem rectPreserve (K : I → Matrix B A ℂ) (tp : ∑ i, (K i)ᴴ * K i = 1)
    (X : Matrix (E × A) (E × A) ℂ) : marginal (joint K X) = marginal X := by
  ext a b
  change trace (slice (joint K X) a b) = trace (slice X a b)
  rw [jointSlice,traceSend K tp]

/-- The outer index is visible to the prescribed observer. Hidden Kraus
    indices are summed within each observation before taking the marginal. -/
theorem allOutcomes (K : O → I → Matrix B A ℂ)
    (tp : ∑ o, ∑ i, (K o i)ᴴ * K o i = 1) (X : Matrix (E × A) (E × A) ℂ) :
    ∑ o, marginal (joint (K o) X) = marginal X := by
  let L : O × I → Matrix B A ℂ := fun p => K p.1 p.2
  have gram : ∑ p, (L p)ᴴ * L p = 1 := by rw [Fintype.sum_prod_type]; exact tp
  refine Eq.trans ?_ (rectPreserve L gram X)
  ext a b
  simp only [Matrix.sum_apply,marginal,of_apply,joint,send,L,Fintype.sum_prod_type]
  rw [Finset.sum_comm]

/-- Steering is already possible with a single projected branch. -/
theorem steered :
    let X : Matrix (Bool × Bool) (Bool × Bool) ℂ :=
      Matrix.of fun i j => if i.1 = i.2 ∧ j.1 = j.2 then 1/2 else 0
    let P : Matrix Bool Bool ℂ :=
      Matrix.of fun i j => if i = false ∧ j = false then 1 else 0
    marginal (joint (fun _ : Unit => P) X) (true) (true) ≠
      (1/2 : ℂ) * marginal X true true := by
  simp [marginal,joint,send,extend,Matrix.kroneckerMap_apply,Matrix.mul_apply,
    Fintype.sum_prod_type,Matrix.one_apply]

end AT09

#print axioms AT09.rectangularGram
#print axioms AT09.rectSlice
#print axioms AT09.jointSlice
#print axioms AT09.traceSend
#print axioms AT09.rectPreserve
#print axioms AT09.allOutcomes
#print axioms AT09.steered
