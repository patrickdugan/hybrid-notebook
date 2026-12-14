import Mathlib.Analysis.InnerProductSpace.PiL2
import Mathlib.Analysis.InnerProductSpace.Trace
import Mathlib.Analysis.InnerProductSpace.Adjoint
import Mathlib.Algebra.Order.BigOperators.Ring.Finset
import Mathlib.LinearAlgebra.Dimension.StrongRankCondition
import Mathlib.Tactic

/-! Generic finite-dimensional memory/fidelity bound. The operators below
are actual complex-linear maps. No cryptographic operation is instantiated.
The memory factorization and the diagonal trace-preservation consequence
are explicit interface hypotheses. -/

open scoped BigOperators InnerProductSpace
open Finset

namespace MemoryFidelity
noncomputable section

variable {E Y : Type*} [NormedAddCommGroup E] [InnerProductSpace ℂ E]
  [FiniteDimensional ℂ E] [NormedAddCommGroup Y] [InnerProductSpace ℂ Y]
  [FiniteDimensional ℂ Y]
variable {ι : Type*} [Fintype ι]

def energy (b : OrthonormalBasis ι ℂ E) (K : E →ₗ[ℂ] Y) : ℝ :=
  ∑ i, ‖K (b i)‖^2

def amplitude (b : OrthonormalBasis ι ℂ E) (U : E →ₗᵢ[ℂ] Y)
    (K : E →ₗ[ℂ] Y) : ℂ :=
  ∑ i, ⟪U (b i), K (b i)⟫_ℂ

omit [FiniteDimensional ℂ E] [FiniteDimensional ℂ Y] in
theorem energy_nonneg (b : OrthonormalBasis ι ℂ E) (K : E →ₗ[ℂ] Y) :
    0 ≤ energy b K := Finset.sum_nonneg (fun _ _ => sq_nonneg _)

/-- The overlap really is the trace against the ideal isometry. -/
theorem amplitude_eq_trace (b : OrthonormalBasis ι ℂ E) (U : E →ₗᵢ[ℂ] Y)
    (K : E →ₗ[ℂ] Y) :
    amplitude b U K = LinearMap.trace ℂ E ((LinearMap.adjoint U.toLinearMap).comp K) := by
  rw [LinearMap.trace_eq_sum_inner _ b]
  unfold amplitude
  apply Finset.sum_congr rfl
  intro i _
  exact (LinearMap.adjoint_inner_right U.toLinearMap (b i) (K (b i))).symm

/-- Projection/Bessel proof of the rank/trace inequality. This avoids
assuming a singular-value decomposition or the desired rank inequality. -/
theorem amplitude_sq_le_range (b : OrthonormalBasis ι ℂ E)
    (U : E →ₗᵢ[ℂ] Y) (K : E →ₗ[ℂ] Y) :
    ‖amplitude b U K‖^2 ≤
      (Module.finrank ℂ (LinearMap.range K) : ℝ) * energy b K := by
  classical
  let W := LinearMap.range K
  let w := stdOrthonormalBasis ℂ W
  let v : ι → Y := fun i => U (b i)
  let z : ι → W := fun i => ⟨K (b i), ⟨b i, rfl⟩⟩
  have hv : Orthonormal ℂ v := b.orthonormal.comp_linearIsometry U
  have hp : (∑ i, ‖W.orthogonalProjection (v i)‖^2) ≤
      (Module.finrank ℂ W : ℝ) := by
    calc
      (∑ i, ‖W.orthogonalProjection (v i)‖^2) =
          ∑ i, ∑ j, ‖⟪(w j : Y), v i⟫_ℂ‖^2 := by
        apply Finset.sum_congr rfl
        intro i _
        rw [← w.sum_sq_norm_inner_right (W.orthogonalProjection (v i))]
        apply Finset.sum_congr rfl
        intro j _
        rw [Submodule.inner_orthogonalProjection_eq_of_mem_left]
      _ = ∑ j, ∑ i, ‖⟪v i, (w j : Y)⟫_ℂ‖^2 := by
        rw [Finset.sum_comm]
        apply Finset.sum_congr rfl
        intro j _
        apply Finset.sum_congr rfl
        intro i _
        rw [norm_inner_symm (𝕜 := ℂ) (w j : Y) (v i)]
      _ ≤ ∑ j : Fin (Module.finrank ℂ W), (1 : ℝ) := by
        apply Finset.sum_le_sum
        intro j _
        have hj := hv.sum_inner_products_le (w j : Y) (s := Finset.univ)
        have hw : ‖(w j : Y)‖ = 1 := w.norm_eq_one j
        rw [hw, one_pow] at hj
        exact hj
      _ = _ := by simp
  have htri : ‖amplitude b U K‖ ≤
      ∑ i, ‖W.orthogonalProjection (v i)‖ * ‖K (b i)‖ := by
    unfold amplitude
    calc
      ‖∑ i, ⟪U (b i), K (b i)⟫_ℂ‖ ≤
          ∑ i, ‖⟪U (b i), K (b i)⟫_ℂ‖ := norm_sum_le _ _
      _ ≤ _ := by
        apply Finset.sum_le_sum
        intro i _
        have he : ⟪W.orthogonalProjection (v i), z i⟫_ℂ =
            ⟪U (b i), K (b i)⟫_ℂ :=
          Submodule.inner_orthogonalProjection_eq_of_mem_right (z i) (v i)
        rw [← he]
        exact norm_inner_le_norm _ _
  calc
    ‖amplitude b U K‖^2 ≤
        (∑ i, ‖W.orthogonalProjection (v i)‖ * ‖K (b i)‖)^2 := by
      exact pow_le_pow_left₀ (norm_nonneg _) htri 2
    _ ≤ (∑ i, ‖W.orthogonalProjection (v i)‖^2) * energy b K := by
      exact Finset.sum_mul_sq_le_sq_mul_sq Finset.univ _ _
    _ ≤ _ := mul_le_mul_of_nonneg_right hp (energy_nonneg b K)

def cap (D : ℝ) (m : ℕ) : ℝ := min D ((2 : ℝ)^m)

/-- Each arbitrary complex-linear factorization limits range dimension.
The memory space can be any finite Hilbert space of the prescribed dimension. -/
theorem amplitude_sq_le_cap (b : OrthonormalBasis ι ℂ E)
    (U : E →ₗᵢ[ℂ] Y) (K : E →ₗ[ℂ] Y) (m : ℕ)
    (A : E →ₗ[ℂ] EuclideanSpace ℂ (Fin (2^m)))
    (B : EuclideanSpace ℂ (Fin (2^m)) →ₗ[ℂ] Y)
    (hf : K = B.comp A) :
    ‖amplitude b U K‖^2 ≤ cap (Fintype.card ι) m * energy b K := by
  have hrD : Module.finrank ℂ (LinearMap.range K) ≤ Fintype.card ι :=
    K.finrank_range_le.trans_eq (Module.finrank_eq_card_basis b.toBasis)
  have hsub : LinearMap.range K ≤ LinearMap.range B := by
    rw [hf]
    rintro y ⟨x, rfl⟩
    exact ⟨A x,rfl⟩
  have hrM : Module.finrank ℂ (LinearMap.range K) ≤ 2^m := by
    have h := (Submodule.finrank_mono hsub).trans B.finrank_range_le
    simpa only [finrank_euclideanSpace_fin] using h
  have hreal : (Module.finrank ℂ (LinearMap.range K) : ℝ) ≤
      cap (Fintype.card ι) m := by
    apply le_min
    · exact_mod_cast hrD
    · exact_mod_cast hrM
  exact (amplitude_sq_le_range b U K).trans
    (mul_le_mul_of_nonneg_right hreal (energy_nonneg b K))

variable {H : Type*} [Fintype H]

def mass (b : OrthonormalBasis ι ℂ E) (K : H → E →ₗ[ℂ] Y) (h : H) : ℝ :=
  energy b (K h) / Fintype.card ι

def fidelity (b : OrthonormalBasis ι ℂ E) (U : E →ₗᵢ[ℂ] Y)
    (K : H → E →ₗ[ℂ] Y) : ℝ :=
  (∑ h, ‖amplitude b U (K h)‖^2) / (Fintype.card ι : ℝ)^2

omit [FiniteDimensional ℂ E] [FiniteDimensional ℂ Y] [Fintype H] in
theorem mass_nonneg (b : OrthonormalBasis ι ℂ E) (K : H → E →ₗ[ℂ] Y) (h : H) :
    0 ≤ mass b K h := div_nonneg (energy_nonneg b _) (by positivity)

/-- Trace-preservation on basis inputs is sufficient for this normalization.
Full channel trace-preservation implies the stated hypothesis. -/
omit [FiniteDimensional ℂ E] [FiniteDimensional ℂ Y] in
theorem mass_total (b : OrthonormalBasis ι ℂ E) (K : H → E →ₗ[ℂ] Y)
    (hD : 0 < Fintype.card ι) (htp : ∀ i, ∑ h, ‖K h (b i)‖^2 = 1) :
    ∑ h, mass b K h = 1 := by
  unfold mass energy
  rw [← Finset.sum_div, Finset.sum_comm]
  simp_rw [htp]
  simp [Nat.ne_of_gt hD]

/-- Unnormalized form of F <= E[min(1, 2^m / D)]. The hypotheses require
actual per-history maps through the counted memory, with no quantum bypass. -/
theorem fidelity_le_cap (b : OrthonormalBasis ι ℂ E) (U : E →ₗᵢ[ℂ] Y)
    (K : H → E →ₗ[ℂ] Y) (m : H → ℕ) (hD : 0 < Fintype.card ι)
    (hf : ∀ h, ∃ (A : E →ₗ[ℂ] EuclideanSpace ℂ (Fin (2^(m h))))
      (B : EuclideanSpace ℂ (Fin (2^(m h))) →ₗ[ℂ] Y), K h = B.comp A) :
    (Fintype.card ι : ℝ) * fidelity b U K ≤
      ∑ h, mass b K h * cap (Fintype.card ι) (m h) := by
  have hD' : 0 < (Fintype.card ι : ℝ) := by exact_mod_cast hD
  have hsum : (∑ h, ‖amplitude b U (K h)‖^2) ≤
      ∑ h, cap (Fintype.card ι) (m h) * energy b (K h) := by
    apply Finset.sum_le_sum
    intro h _
    obtain ⟨A,B,hAB⟩ := hf h
    exact amplitude_sq_le_cap b U (K h) (m h) A B hAB
  unfold fidelity mass
  calc
    (Fintype.card ι : ℝ) * ((∑ h, ‖amplitude b U (K h)‖^2) /
        (Fintype.card ι : ℝ)^2) =
        (∑ h, ‖amplitude b U (K h)‖^2) / (Fintype.card ι : ℝ) := by
          field_simp
    _ ≤ (∑ h, cap (Fintype.card ι) (m h) * energy b (K h)) /
        (Fintype.card ι : ℝ) := div_le_div_of_nonneg_right hsum hD'.le
    _ = _ := by
      rw [Finset.sum_div]
      apply Finset.sum_congr rfl
      intro h _
      ring

end
end MemoryFidelity

#print axioms MemoryFidelity.energy
#print axioms MemoryFidelity.amplitude
#print axioms MemoryFidelity.energy_nonneg
#print axioms MemoryFidelity.amplitude_eq_trace
#print axioms MemoryFidelity.amplitude_sq_le_range
#print axioms MemoryFidelity.cap
#print axioms MemoryFidelity.amplitude_sq_le_cap
#print axioms MemoryFidelity.mass
#print axioms MemoryFidelity.fidelity
#print axioms MemoryFidelity.mass_nonneg
#print axioms MemoryFidelity.mass_total
#print axioms MemoryFidelity.fidelity_le_cap
