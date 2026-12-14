import Mathlib.LinearAlgebra.Vandermonde
import Mathlib.LinearAlgebra.Matrix.NonsingularInverse
import Mathlib.Tactic

/-! Exact labeled-witness moment audit. All multiplicities are represented
as rationals for the linear algebra. Integer counts embed faithfully.
This checks equality of finite labeled multiplicity functions, not the
complexity of constructing or discovering witnesses. -/
open scoped BigOperators Matrix
namespace WitnessMoments
noncomputable section

def moments {n : ℕ} (x f : Fin n → ℚ) (k : Fin n) : ℚ :=
  ∑ i, f i * (x i)^k.val

theorem moments_eq_vecMul {n : ℕ} (x f : Fin n → ℚ) :
    moments x f = Matrix.vecMul f (Matrix.vandermonde x) := by
  funext k
  simp [moments,Matrix.vecMul,dotProduct]

/-- The first n moments recover all signed masses on n known distinct labels. -/
theorem moments_injective {n : ℕ} (x : Fin n → ℚ) (hx : Function.Injective x) :
    Function.Injective (moments x) := by
  have hd : (Matrix.vandermonde x).det ≠ 0 :=
    Matrix.det_vandermonde_ne_zero_iff.mpr hx
  have hu : IsUnit (Matrix.vandermonde x) :=
    (Matrix.isUnit_iff_isUnit_det (Matrix.vandermonde x)).mpr (isUnit_iff_ne_zero.mpr hd)
  have hi : Function.Injective (Matrix.vandermonde x).vecMul :=
    Matrix.vecMul_injective_iff_isUnit.mpr hu
  intro f g h
  rw [moments_eq_vecMul,moments_eq_vecMul] at h
  exact hi h

def signed {n : ℕ} (p m : Fin n → ℚ) : Fin n → ℚ := fun i => p i-m i
def counts {n : ℕ} (p m : Fin n → ℚ) : Fin n → ℚ := fun i => p i+m i

/-- Signed moments alone see only the difference. Count moments provide
the independent sum needed to recover positive and negative multiplicities. -/
theorem complete_signed_ledger {n : ℕ} (x : Fin n → ℚ) (hx : Function.Injective x)
    (p m p' m' : Fin n → ℚ)
    (hs : moments x (signed p m)=moments x (signed p' m'))
    (hc : moments x (counts p m)=moments x (counts p' m')) :
    p=p' ∧ m=m' := by
  have he := moments_injective x hx hs
  have hf := moments_injective x hx hc
  constructor <;> funext i
  · have hh := congrFun he i
    have hh' := congrFun hf i
    change p i-m i=p' i-m' i at hh
    change p i+m i=p' i+m' i at hh'
    linarith
  · have hh := congrFun he i
    have hh' := congrFun hf i
    change p i-m i=p' i-m' i at hh
    change p i+m i=p' i+m' i at hh'
    linarith

theorem symmetric_duplication_invisible {n : ℕ} (x p m a : Fin n → ℚ) :
    moments x (signed (fun i => p i+a i) (fun i => m i+a i)) =
      moments x (signed p m) := by
  have he : signed (fun i => p i+a i) (fun i => m i+a i)=signed p m := by
    funext i
    unfold signed
    ring
  rw [he]

/-- Even n signed moments fail to detect a balanced duplicate at one label. -/
theorem one_label_control :
    let x : Fin 1 → ℚ := fun _ => 0
    let z : Fin 1 → ℚ := fun _ => 0
    let o : Fin 1 → ℚ := fun _ => 1
    moments x (signed z z)=moments x (signed o o) ∧
      moments x (counts z z)≠moments x (counts o o) := by
  dsimp
  constructor
  · funext k
    fin_cases k
    norm_num [moments,signed,Fin.sum_univ_one]
  · intro he
    have hh := congrFun he (0:Fin 1)
    norm_num [moments,counts,Fin.sum_univ_one] at hh

end
end WitnessMoments

#print axioms WitnessMoments.moments
#print axioms WitnessMoments.moments_eq_vecMul
#print axioms WitnessMoments.moments_injective
#print axioms WitnessMoments.signed
#print axioms WitnessMoments.counts
#print axioms WitnessMoments.complete_signed_ledger
#print axioms WitnessMoments.symmetric_duplication_invisible
#print axioms WitnessMoments.one_label_control
