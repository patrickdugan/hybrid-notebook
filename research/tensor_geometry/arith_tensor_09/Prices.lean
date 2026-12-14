import Choi
import Mathlib.Tactic.Abel

set_option autoImplicit false
noncomputable section
open Matrix Finset AT08
open scoped ComplexOrder
namespace AT09

variable {A B O I : Type} [Fintype A] [Fintype B] [Fintype O] [Fintype I]

def pull (K : O → I → Matrix B A ℂ) (H : O → Matrix B B ℂ) :=
  ∑ o, ∑ i, (K o i)ᴴ * H o * K o i

theorem pullScore (K : O → I → Matrix B A ℂ) (H : O → Matrix B B ℂ)
    (X : Matrix A A ℂ) :
    score (pull K H) X = ∑ o, score (H o) (send (K o) X) := by
  simp only [score,pull,send,Matrix.mul_sum,Matrix.sum_mul,trace_sum,Complex.re_sum]
  refine sum_congr rfl (fun o _ => sum_congr rfl (fun i _ => ?_))
  rw [← Matrix.mul_assoc (H o),trace_mul_comm (H o * _)]
  simp only [Matrix.mul_assoc]

theorem pullPSD (K : O → I → Matrix B A ℂ) (H : O → Matrix B B ℂ)
    (h : ∀ o, (H o).PosSemidef) : (pull K H).PosSemidef :=
  Matrix.posSemidef_sum _ fun o _ => Matrix.posSemidef_sum _ fun i _ =>
    (h o).conjTranspose_mul_mul_same (K o i)

theorem scorePos (H X : Matrix A A ℂ) (h : H.PosSemidef) (x : X.PosSemidef) :
    0 ≤ score H X := by
  obtain ⟨F,rfl⟩ := gramPSD X x
  unfold score
  rw [← Matrix.mul_assoc,trace_mul_comm,← Matrix.mul_assoc]
  exact (h.conjTranspose_mul_mul_same F).trace_nonneg.1

theorem scoreSub (H D X : Matrix A A ℂ) :
    score (H-D) X = score H X - score D X := by
  simp [score,Matrix.sub_mul]

theorem scoreScale (H X : Matrix A A ℂ) (a : ℝ) :
    score ((a:ℂ) • H) X = a*score H X := by
  simp [score,Matrix.smul_mul,trace_smul]

variable [DecidableEq A] [DecidableEq B]

/-- All returning branches, including every hidden component. -/
theorem survival (K : I → Matrix B A ℂ) (X : Matrix A A ℂ) (x : X.PosSemidef)
    (q : ℝ) (h : ((q:ℂ) • (1 : Matrix A A ℂ) - ∑ i, (K i)ᴴ * K i).PosSemidef) :
    (trace (send K X)).re ≤ q * (trace X).re := by
  have a := scorePos _ _ h x
  rw [scoreSub,scoreScale] at a
  have b := pullScore (fun _ : Unit => K) (fun _ => 1) X
  simp only [pull,Fintype.sum_unique,Matrix.mul_one] at b
  rw [b] at a
  simpa only [score,Matrix.one_mul] using sub_nonneg.mp a

def inRange {N : Type} [DecidableEq N] (H : Matrix N N ℂ) (b : ℝ) :=
  (H + (b:ℂ) • (1 : Matrix N N ℂ)).PosSemidef ∧ (1-H).PosSemidef

theorem paidRange (K : O → I → Matrix B A ℂ) (H : O → Matrix B B ℂ)
    (tp : ∑ o, ∑ i, (K o i)ᴴ * K o i = 1)
    (D : Matrix A A ℂ) (b c : ℝ) (child : ∀ o, inRange (H o) b)
    (cost : D.PosSemidef) (cap : ((c:ℂ) • (1 : Matrix A A ℂ) - D).PosSemidef) :
    inRange (pull K H - D) (b+c) := by
  have lo := pullPSD K (fun o => H o + (b:ℂ) • (1 : Matrix B B ℂ))
    (fun o => (child o).1)
  have hi := pullPSD K (fun o => 1 - H o) (fun o => (child o).2)
  simp only [pull,Matrix.mul_add,Matrix.add_mul,Matrix.mul_smul,Matrix.smul_mul,
    Matrix.mul_one,sum_add_distrib,← Finset.smul_sum,tp] at lo
  simp only [pull,Matrix.mul_sub,Matrix.sub_mul,Matrix.mul_one,sum_sub_distrib,tp] at hi
  constructor
  · rw [Complex.ofReal_add,add_smul,
        show pull K H - D + ((b:ℂ) • (1 : Matrix A A ℂ) + (c:ℂ) • (1 : Matrix A A ℂ))
          = pull K H + (b:ℂ) • (1 : Matrix A A ℂ) + ((c:ℂ) • (1 : Matrix A A ℂ) - D) by abel]
    exact lo.add cap
  · rw [sub_sub_eq_add_sub,add_sub_right_comm]
    exact hi.add cost

theorem rangeTest (H X Y : Matrix A A ℂ) (b e : ℝ) (hb : 0 ≤ b)
    (range : inRange H b) (mass : trace X = trace Y) (test : tested X Y e) :
    score H X - score H Y ≤ (1+b)*e := by
  let L := H + (b:ℂ) • (1 : Matrix A A ℂ)
  have hpos : 0 < 1 + b := by linarith
  have hne : ((1+b:ℝ):ℂ) ≠ 0 := Complex.ofReal_ne_zero.mpr hpos.ne'
  have inv : 0 ≤ ((1+b:ℝ):ℂ)⁻¹ := inv_nonneg.mpr (Complex.zero_le_real.mpr hpos.le)
  have diff : ((1+b:ℝ):ℂ) • (1 : Matrix A A ℂ) - L = 1-H := by
    simp [L,add_smul]
  have ok : effect (((1+b:ℝ):ℂ)⁻¹ • L) := by
    refine ⟨range.1.smul inv,?_⟩
    have hr := range.2.smul inv
    rwa [← diff,smul_sub,inv_smul_smul₀ hne] at hr
  have r := mul_le_mul_of_nonneg_left (test _ ok) hpos.le
  rw [mul_sub,← scoreScale,← scoreScale,smul_inv_smul₀ hne] at r
  simpa only [L,score,Matrix.add_mul,Matrix.smul_mul,Matrix.one_mul,
    trace_add,trace_smul,mass,Complex.add_re,add_sub_add_right_eq_sub] using r

/-- The compared policy is fixed across inputs, including the decoder
    on branches with zero proxy mass. No normalization of a child occurs. -/
theorem hybrid (K : O → I → Matrix B A ℂ) (H : O → Matrix B B ℂ)
    (tp : ∑ o, ∑ i, (K o i)ᴴ * K o i = 1)
    (D : Matrix A A ℂ) (b c e : ℝ) (child : ∀ o, inRange (H o) b)
    (cost : D.PosSemidef) (cap : ((c:ℂ) • (1 : Matrix A A ℂ) - D).PosSemidef)
    (nonneg : 0 ≤ b+c) (X Y : Matrix A A ℂ)
    (mass : trace X = trace Y) (test : tested X Y e) :
    (∑ o, score (H o) (send (K o) X)) - score D X -
      ((∑ o, score (H o) (send (K o) Y)) - score D Y) ≤ (1+(b+c))*e := by
  have h := rangeTest _ X Y _ e nonneg (paidRange K H tp D b c child cost cap) mass test
  rwa [scoreSub,scoreSub,pullScore,pullScore] at h

end AT09

#print axioms AT09.pullScore
#print axioms AT09.pullPSD
#print axioms AT09.scorePos
#print axioms AT09.scoreSub
#print axioms AT09.scoreScale
#print axioms AT09.survival
#print axioms AT09.paidRange
#print axioms AT09.rangeTest
#print axioms AT09.hybrid
