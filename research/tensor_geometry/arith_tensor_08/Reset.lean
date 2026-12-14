import Mathlib.LinearAlgebra.Matrix.PosDef
import Mathlib.LinearAlgebra.Matrix.Kronecker
import Mathlib.Analysis.Complex.Basic
import Mathlib.Tactic.Linarith

set_option autoImplicit false
noncomputable section
open Matrix Finset
open scoped ComplexOrder Kronecker
namespace AT08
variable {N I E A : Type} [Fintype N] [Fintype I]

def score (H X : Matrix N N ℂ) := (trace (H*X)).re
def ensemble (K : I → Matrix N N ℂ) (X : Matrix N N ℂ) :=
  ∑ i, K i * X * (K i)ᴴ
def dual (K : I → Matrix N N ℂ) (H : Matrix N N ℂ) :=
  ∑ i, (K i)ᴴ * H * K i

theorem channelDual (K : I → Matrix N N ℂ) (H X : Matrix N N ℂ) :
    score H (ensemble K X) = score (dual K H) X := by
  simp only [score,ensemble,dual,Matrix.mul_sum,Matrix.sum_mul,trace_sum]
  apply congrArg Complex.re
  apply sum_congr rfl
  intro i _
  rw [← Matrix.mul_assoc H, trace_mul_comm]
  simp only [Matrix.mul_assoc]

variable [DecidableEq N]
def effect (H : Matrix N N ℂ) := H.PosSemidef ∧ (1-H).PosSemidef
def tested (X Y : Matrix N N ℂ) (u : ℝ) :=
  ∀ H, effect H → score H X - score H Y ≤ u

theorem dualEffect (K : I → Matrix N N ℂ) (tp : ∑ i, (K i)ᴴ * K i = 1)
    (H : Matrix N N ℂ) (ok : effect H) : effect (dual K H) := by
  have pos (D : Matrix N N ℂ) (h : D.PosSemidef) : (dual K D).PosSemidef :=
    Matrix.posSemidef_sum _ (fun i _ => h.conjTranspose_mul_mul_same (K i))
  refine ⟨pos H ok.1,?_⟩
  simpa only [dual, Matrix.mul_sub, Matrix.sub_mul, Matrix.mul_one, sum_sub_distrib,tp]
    using pos (1-H) ok.2

theorem residualBound (K : I → Matrix N N ℂ) (tp : ∑ i, (K i)ᴴ * K i = 1)
    (X Y : Matrix N N ℂ) (u : ℝ) (h : tested X Y u) :
    tested (ensemble K X) (ensemble K Y) u := by
  intro H hh
  rw [channelDual,channelDual]
  exact h _ (dualEffect K tp H hh)

omit [DecidableEq N] in
theorem mixScore (H X Y : Matrix N N ℂ) (t : ℝ) :
    score H ((t:ℂ) • X + ((1-t:ℝ):ℂ) • Y) =
      t*score H X+(1-t)*score H Y := by
  simp [score,Matrix.mul_add,Matrix.mul_smul,trace_smul]

variable [Fintype E] [Fintype A] [DecidableEq E] [DecidableEq A]

def marginal (X : Matrix (E × A) (E × A) ℂ) : Matrix E E ℂ :=
  Matrix.of fun i j => ∑ a, X (i,a) (j,a)

def resetMix (K : I → Matrix (E × A) (E × A) ℂ) (D : Matrix A A ℂ)
    (t : ℝ) (X : Matrix (E × A) (E × A) ℂ) :=
  (t:ℂ) • (marginal X ⊗ₖ D) + ((1-t:ℝ):ℂ) • ensemble K X

/-- The joint residual is trace preserving. The test is allowed to see
    the full reference, even though the physical controller cannot. -/
theorem completeReset (K : I → Matrix (E × A) (E × A) ℂ)
    (tp : ∑ i, (K i)ᴴ * K i = 1) (D : Matrix A A ℂ) (t : ℝ) (ht : t ≤ 1)
    (X Y : Matrix (E × A) (E × A) ℂ) (same : marginal X = marginal Y)
    (u : ℝ) (h : tested X Y u) :
    tested (resetMix K D t X) (resetMix K D t Y) ((1-t)*u) := by
  intro H hh
  unfold resetMix
  rw [mixScore,mixScore,same,add_sub_add_left_eq_sub,← mul_sub]
  exact mul_le_mul_of_nonneg_left (residualBound K tp X Y u h H hh) (sub_nonneg.mpr ht)

end AT08

#print axioms AT08.channelDual
#print axioms AT08.dualEffect
#print axioms AT08.residualBound
#print axioms AT08.mixScore
#print axioms AT08.completeReset
