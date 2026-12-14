import Mathlib.LinearAlgebra.Matrix.PosDef
import Mathlib.Analysis.Complex.Basic
import Mathlib.Tactic.Abel

set_option autoImplicit false

/- AT-05. All matrix inequalities are expressed as positive semidefinite differences. -/
open Matrix
open scoped ComplexOrder
namespace AT05
variable {n m ι : Type} [Fintype n] [Fintype m] [DecidableEq m]

/-- A threshold in an ordered output basis kills the specified earlier inputs.
    Q may depend on the message label. -/
theorem pullback (K : Matrix m n ℂ) (P : Matrix m m ℂ) (Q : Matrix n n ℂ)
    (hp : Pᴴ = P) (hi : P * P = P) (hk : P * K = P * K * Q) :
    (Qᴴ * (Kᴴ * K) * Q - Kᴴ * P * K).PosSemidef := by
  have h : (1 - P).PosSemidef := by
    have ht := posSemidef_conjTranspose_mul_self (1 - P)
    simpa only [conjTranspose_sub, conjTranspose_one, hp, sub_mul, one_mul,
      mul_sub, mul_one, hi, sub_self, sub_zero] using ht
  have he : (K*Q)ᴴ * P * (K*Q) = Kᴴ * P * K := by
    have gram : ∀ T : Matrix m n ℂ, (P*T)ᴴ * (P*T) = Tᴴ * P * T := by
      intro T
      rw [conjTranspose_mul, hp, ← Matrix.mul_assoc, Matrix.mul_assoc Tᴴ P P, hi]
    rw [← gram, ← gram K, ← Matrix.mul_assoc P K Q, ← hk]
  have h1 := h.conjTranspose_mul_mul_same (K*Q)
  rw [Matrix.mul_sub, Matrix.mul_one, Matrix.sub_mul, he, conjTranspose_mul] at h1
  simpa only [Matrix.mul_assoc] using h1

/-- The reverse send can use a different projected prefix on each message level. -/
theorem reverseFlag (s : Finset ι) (K : ι → Matrix m n ℂ) (P : Matrix m m ℂ)
    (Q : ι → Matrix n n ℂ) (hp : Pᴴ = P) (hi : P * P = P)
    (hk : ∀ j ∈ s, P * K j = P * K j * Q j) :
    ((∑ j ∈ s, (Q j)ᴴ * ((K j)ᴴ * K j) * Q j) -
      ∑ j ∈ s, (K j)ᴴ * P * K j).PosSemidef := by
  rw [← Finset.sum_sub_distrib]
  exact Matrix.posSemidef_sum s (fun j hj => pullback (K j) P (Q j) hp hi (hk j hj))

variable [DecidableEq n]

/-- Transport of one complementary projection through a complete Bob split. -/
theorem localFlag (s : Finset ι) (K : ι → Matrix m n ℂ) (P : ι → Matrix m m ℂ)
    (Q : Matrix n n ℂ) (hq : Qᴴ = Q) (hqq : Q * Q = Q)
    (hc : ∑ j ∈ s, (K j)ᴴ * K j = 1)
    (hp : ∀ j ∈ s, (P j)ᴴ = P j) (hi : ∀ j ∈ s, P j * P j = P j)
    (hk : ∀ j ∈ s, P j * K j = P j * K j * Q) :
    (Q - ∑ j ∈ s, (K j)ᴴ * P j * K j).PosSemidef := by
  have h := Matrix.posSemidef_sum s (fun j hj =>
    pullback (K j) (P j) Q (hp j hj) (hi j hj) (hk j hj))
  rwa [Finset.sum_sub_distrib, ← Matrix.sum_mul, ← Matrix.mul_sum, hc,
    mul_one, hq, hqq] at h

/-- Reusable reverse link. Transport the zero-level image and charge excited mass. -/
theorem reverseTail (s : Finset ι) (G : Matrix m n ℂ) (K : ι → Matrix m n ℂ)
    (P : Matrix m m ℂ) (Q : Matrix n n ℂ)
    (hp : Pᴴ = P) (hi : P * P = P) (hq : Qᴴ = Q) (hj : Q * Q = Q)
    (hk : P * G = P * G * Q)
    (hc : Gᴴ * G + (∑ j ∈ s, (K j)ᴴ * K j) = 1) :
    (Q + (∑ j ∈ s, (K j)ᴴ * K j) -
      (Gᴴ * P * G + ∑ j ∈ s, (K j)ᴴ * P * K j)).PosSemidef := by
  have he := Matrix.posSemidef_sum s (fun j _ => posSemidef_conjTranspose_mul_self (K j))
  have ht := he.conjTranspose_mul_mul_same Q
  rw [show (∑ j ∈ s, (K j)ᴴ * K j) = 1 - Gᴴ * G by
    rw [← hc, add_sub_cancel_left], mul_sub, mul_one, sub_mul, hq, hj] at ht
  have h0 := pullback G P Q hp hi hk
  rw [hq] at h0
  have h1 := ht.add h0
  rw [sub_add_sub_cancel] at h1
  have h2 := reverseFlag s K P (fun _ => 1) hp hi
    (fun j _ => (Matrix.mul_one (P * K j)).symm)
  simp only [conjTranspose_one, one_mul, mul_one] at h2
  have h := h1.add h2
  rwa [sub_add_sub_comm] at h

omit [Fintype n] [DecidableEq n] in
/-- Nonnegative sums of threshold comparisons, with a final budget inequality. -/
theorem combine (s : Finset ι) (A B : ι → Matrix n n ℂ) (w : ι → ℂ)
    (U : Matrix n n ℂ) (hw : ∀ i ∈ s, 0 ≤ w i)
    (h : ∀ i ∈ s, (A i - B i).PosSemidef)
    (hu : (U - ∑ i ∈ s, w i • A i).PosSemidef) :
    (U - ∑ i ∈ s, w i • B i).PosSemidef := by
  have hh := Matrix.posSemidef_sum s (fun i hi => (h i hi).smul (hw i hi))
  simp only [smul_sub, Finset.sum_sub_distrib] at hh
  have hsum := hu.add hh
  rwa [sub_add_sub_cancel] at hsum

/-- Matrix square completion, with X an inverse of A. -/
theorem inverseTangent (A X Y : Matrix n n ℂ) (ha : A.PosSemidef)
    (hx : Xᴴ = X) (hy : Yᴴ = Y) (hl : X*A = 1) (hr : A*X = 1) :
    (X - Y - Y + Y*A*Y).PosSemidef := by
  have h := ha.conjTranspose_mul_mul_same (X-Y)
  rw [conjTranspose_sub, hx, hy, sub_mul, hl, sub_mul, one_mul,
      mul_sub, Matrix.mul_assoc Y A X, hr, mul_one] at h
  rw [show X - Y - Y + Y*A*Y = X - Y - (Y - Y*A*Y) by abel]
  exact h

/-- Inverse midpoint inequality with doubled weights. Y inverts (A+B)/2. -/
theorem midpoint (A B X Z Y : Matrix n n ℂ) (ha : A.PosSemidef) (hb : B.PosSemidef)
    (hx : Xᴴ = X) (hz : Zᴴ = Z) (hy : Yᴴ = Y)
    (hl : X*A = 1) (hr : A*X = 1) (jl : Z*B = 1) (jr : B*Z = 1)
    (hm : Y*(A+B) = 1+1) :
    (X+Z-(Y+Y)).PosSemidef := by
  have h := (inverseTangent A X Y ha hx hy hl hr).add (inverseTangent B Z Y hb hz hy jl jr)
  have e : Y*A*Y + Y*B*Y = Y+Y := by
    rw [← add_mul, ← mul_add, hm, add_mul, one_mul]
  rw [show X - Y - Y + Y*A*Y + (Z - Y - Y + Y*B*Y) =
    X+Z-(Y+Y)-(Y+Y)+(Y*A*Y+Y*B*Y) by abel, e, sub_add_cancel] at h
  exact h

end AT05

#print axioms AT05.pullback
#print axioms AT05.reverseFlag
#print axioms AT05.localFlag
#print axioms AT05.reverseTail
#print axioms AT05.combine
#print axioms AT05.inverseTangent
#print axioms AT05.midpoint
