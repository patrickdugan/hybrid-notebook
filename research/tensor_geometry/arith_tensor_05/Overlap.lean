import Layers
import Stopping

set_option autoImplicit false
open Finset Matrix
open scoped ComplexOrder
namespace AT05

/-- The terminal coefficients may have arbitrary phases. -/
theorem complexOverlap {ι : Type} [Fintype ι] (p x : ι → ℂ) (d : ι → ℝ)
    (hd : ∀ i, 0 < d i) (h : ∑ i, ‖p i‖ ^ 2 / d i ≤ 1) :
    ‖∑ i, p i * x i‖ ^ 2 ≤ ∑ i, d i * ‖x i‖ ^ 2 := by
  have h1 : ‖∑ i, p i * x i‖ ≤ ∑ i, ‖p i‖ * ‖x i‖ := by
    simpa only [norm_mul] using norm_sum_le univ (fun i => p i * x i)
  exact le_trans (pow_le_pow_left₀ (norm_nonneg _) h1 2)
    (Stop.weighted univ (fun i => ‖p i‖) (fun i => ‖x i‖) d (fun i _ => hd i) h)

/-- Variational Ky Fan monotonicity on the actual set of isometries. -/
theorem kyFanOrder {n m : Type} [Fintype n] [Fintype m] [DecidableEq m]
    (A D : Matrix n n ℂ) (h : (A-D).PosSemidef)
    (a d : ℝ)
    (ha : IsLUB {z | ∃ B : Matrix n m ℂ, Bᴴ * B = 1 ∧ (trace (A*(B*Bᴴ))).re = z} a)
    (hd : IsLUB {z | ∃ B : Matrix n m ℂ, Bᴴ * B = 1 ∧ (trace (D*(B*Bᴴ))).re = z} d) :
    d ≤ a := by
  apply hd.2
  rintro _ ⟨B,hb,rfl⟩
  exact le_trans (Complex.le_def.mp (traceOrder A D B h)).1 (ha.1 ⟨B,hb,rfl⟩)

/-- The Schur complement argument in scalar form, allowing a zero diagonal. -/
theorem quadratic (t b z x y : ℝ) (ht : 0 ≤ t) (hb : 0 ≤ b) (h : z^2 ≤ t*b) :
    0 ≤ t*x^2 + 2*z*x*y + b*y^2 := by
  rcases ht.eq_or_lt with h0 | hp
  · have hz : z = 0 := by nlinarith
    rw [← h0,hz]
    simpa using mul_nonneg hb (sq_nonneg y)
  apply nonneg_of_mul_nonneg_right _ hp
  nlinarith only [sq_nonneg (t*x+z*y), mul_nonneg (sub_nonneg.mpr h) (sq_nonneg y)]

end AT05
#print axioms AT05.complexOverlap
#print axioms AT05.kyFanOrder
#print axioms AT05.quadratic
