import Prices
import Bridge

set_option autoImplicit false
noncomputable section
open Matrix Finset AT08
open scoped ComplexOrder Kronecker
namespace AT09

variable {A E : Type} [Fintype A] [Fintype E] [DecidableEq A] [DecidableEq E]

theorem unitTest (X Y : Matrix A A ℂ) (x : X.PosSemidef) (y : Y.PosSemidef)
    (norm : trace X = 1) : tested X Y 1 := by
  intro H ok
  have f := scorePos _ X ok.2 x
  rw [scoreSub,show score 1 X = 1 by simp [score,norm]] at f
  linarith [scorePos H Y ok.1 y]

/-- Each public token may have its own Choi matrix, reset subdensity
    and weight. The same token sequence is compared on both inputs. -/
theorem suffixTest
    (J : ℕ → Matrix (A × A) (A × A) ℂ) (H : ℕ → Matrix A A ℂ)
    (q : ℕ → ℝ) (k : ℝ) (hk : 0 ≤ k)
    (tp : ∀ i, marginal (J i) = 1) (pos : ∀ i, (J i).PosSemidef)
    (minor : ∀ i, (J i - (1 : Matrix A A ℂ) ⊗ₖ H i).PosSemidef)
    (weight : ∀ i, 1 - trace (H i) = (q i:ℂ))
    (floor : ∀ i, 0 ≤ q i) (cap : ∀ i, q i ≤ k)
    (X Y : ℕ → Matrix (E × A) (E × A) ℂ)
    (hx : ∀ i, X (i+1) = onBlocks (J i) (X i))
    (hy : ∀ i, Y (i+1) = onBlocks (J i) (Y i))
    (x : (X 0).PosSemidef) (y : (Y 0).PosSemidef)
    (norm : trace (X 0) = 1) (same : marginal (X 0) = marginal (Y 0))
    (n : ℕ) : marginal (X n) = marginal (Y n) ∧ tested (X n) (Y n) (k^n) := by
  induction n with
  | zero => rw [pow_zero]; exact ⟨same,unitTest _ _ x y norm⟩
  | succ n ih =>
    rw [hx,hy,pow_succ']
    constructor
    · obtain ⟨K,complete,rep⟩ := krausOfChoi _ (pos n) (tp n)
      rw [represented _ K rep,represented _ K rep,rectPreserve K complete,
        rectPreserve K complete,ih.1]
    · intro T ok
      exact (fromMinorant _ (tp n) (H n) (minor n) _ _ (floor n) (weight n)
        _ _ ih.1 ih.2 T ok).trans (mul_le_mul_of_nonneg_right (cap n) (pow_nonneg hk n))

theorem accumulate (C e s : ℝ) (L : ℕ → ℝ)
    (base : L 0 ≤ e + s)
    (step : ∀ j, L (j+1) ≤ L j + (1+((j:ℝ)+1)*C)*e + s)
    (j : ℕ) : L j ≤ ((j:ℝ)+1)*((1+j*C/2)*e + s) := by
  induction j with
  | zero => simpa using base
  | succ j ih =>
    rw [Nat.cast_succ]
    linarith [step j]

theorem twoSided (upper lower proxy tail error wait : ℝ)
    (hi : upper ≤ proxy + error + tail)
    (lo : proxy - lower ≤ error + wait) :
    upper - lower ≤ tail + 2*error + wait := by linarith

end AT09

#print axioms AT09.unitTest
#print axioms AT09.suffixTest
#print axioms AT09.accumulate
#print axioms AT09.twoSided
