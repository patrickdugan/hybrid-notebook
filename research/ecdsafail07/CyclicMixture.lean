import CyclicInstrument
import StoppingMemory

/-! Classical mixtures of the actual cyclic-window Kraus instruments.
Weights are square-root-scaled at the amplitude level; trace preservation,
fidelity, probability of each refined branch and cost are derived. -/
open scoped BigOperators InnerProductSpace

namespace CyclicMixture
noncomputable section
open CyclicInstrument

variable {E Y ι : Type*} [NormedAddCommGroup E] [InnerProductSpace ℂ E]
  [NormedAddCommGroup Y] [InnerProductSpace ℂ Y] [Fintype ι]

theorem energy_smul (b : OrthonormalBasis ι ℂ E) (K : E →ₗ[ℂ] Y) (c : ℂ) :
    MemoryFidelity.energy b (c • K) = ‖c‖^2 * MemoryFidelity.energy b K := by
  simp only [MemoryFidelity.energy, LinearMap.smul_apply, norm_smul, mul_pow, Finset.mul_sum]

theorem amplitude_smul (b : OrthonormalBasis ι ℂ E) (U : E →ₗᵢ[ℂ] Y)
    (K : E →ₗ[ℂ] Y) (c : ℂ) :
    MemoryFidelity.amplitude b U (c • K) = c * MemoryFidelity.amplitude b U K := by
  simp only [MemoryFidelity.amplitude, LinearMap.smul_apply, inner_smul_right, Finset.mul_sum]

theorem sqrt_norm_sq (w : ℝ) (hw : 0 ≤ w) : ‖(Real.sqrt w : ℂ)‖^2 = w := by
  rw [Complex.norm_real, Real.norm_eq_abs, abs_of_nonneg (Real.sqrt_nonneg _), Real.sq_sqrt hw]

variable {G J : Type*} [Fintype G] [DecidableEq G] [AddCommGroup G] [Fintype J]

def mixtureK (w : J → ℝ) (S : J → Finset G)
    (U : V G →ₗᵢ[ℂ] Y) (j : J × G) : V G →ₗ[ℂ] Y :=
  (Real.sqrt (w j.1) : ℂ) • targetK (S j.1) U j.2

omit [Fintype J] in
theorem mixture_norm_sq (w : J → ℝ) (hw : ∀ j, 0 ≤ w j)
    (S : J → Finset G) (U : V G →ₗᵢ[ℂ] Y) (j : J × G) (v : V G) :
    ‖mixtureK w S U j v‖^2 = w j.1 * ‖targetK (S j.1) U j.2 v‖^2 := by
  simp only [mixtureK, LinearMap.smul_apply, norm_smul, mul_pow, sqrt_norm_sq _ (hw _)]

theorem mixture_trace_preserving (w : J → ℝ) (hw : ∀ j, 0 ≤ w j)
    (hn : ∑ j, w j = 1) (S : J → Finset G) (hd : ∀ j, 0 < (S j).card)
    (U : V G →ₗᵢ[ℂ] Y) (v : V G) :
    ∑ j : J × G, ‖mixtureK w S U j v‖^2 = ‖v‖^2 := by
  simp only [mixture_norm_sq w hw, Fintype.sum_prod_type]
  simp_rw [← Finset.mul_sum, target_trace_preserving _ (hd _) U v]
  rw [← Finset.sum_mul, hn, one_mul]

omit [Fintype J] in
theorem mixture_mass (w : J → ℝ) (hw : ∀ j, 0 ≤ w j)
    (S : J → Finset G) (hd : ∀ j, 0 < (S j).card)
    (U : V G →ₗᵢ[ℂ] Y) (j : J × G) :
    MemoryFidelity.mass (EuclideanSpace.basisFun G ℂ) (mixtureK w S U) j =
      w j.1 / Fintype.card G := by
  rw [MemoryFidelity.mass, mixtureK, energy_smul, sqrt_norm_sq _ (hw _),
    target_energy _ (hd _) U, mul_one]

omit [Fintype J] in
theorem mixture_amplitude_sq (w : J → ℝ) (hw : ∀ j, 0 ≤ w j)
    (S : J → Finset G) (hd : ∀ j, 0 < (S j).card)
    (U : V G →ₗᵢ[ℂ] Y) (j : J × G) :
    ‖MemoryFidelity.amplitude (EuclideanSpace.basisFun G ℂ) U (mixtureK w S U j)‖^2 =
      w j.1 * (S j.1).card := by
  rw [mixtureK, amplitude_smul, norm_mul, mul_pow, sqrt_norm_sq _ (hw _),
    target_amplitude_sq _ (hd _) U]

theorem mixture_fidelity (w : J → ℝ) (hw : ∀ j, 0 ≤ w j)
    (S : J → Finset G) (hd : ∀ j, 0 < (S j).card) (hD : 0 < Fintype.card G)
    (U : V G →ₗᵢ[ℂ] Y) :
    MemoryFidelity.fidelity (EuclideanSpace.basisFun G ℂ) U (mixtureK w S U) =
      ∑ j, w j * ((S j).card / (Fintype.card G : ℝ)) := by
  have hD' : (0:ℝ) < Fintype.card G := by exact_mod_cast hD
  unfold MemoryFidelity.fidelity
  simp only [mixture_amplitude_sq w hw S hd U, Fintype.sum_prod_type, Finset.sum_const,
    Finset.card_univ, nsmul_eq_mul]
  rw [Finset.sum_div]
  apply Finset.sum_congr rfl
  intro j _
  field_simp

theorem mixture_cost (w : J → ℝ) (hw : ∀ j, 0 ≤ w j)
    (S : J → Finset G) (hd : ∀ j, 0 < (S j).card) (hD : 0 < Fintype.card G)
    (U : V G →ₗᵢ[ℂ] Y) (c : J → ℝ) :
    StoppingMemory.mean (MemoryFidelity.mass (EuclideanSpace.basisFun G ℂ) (mixtureK w S U))
      (fun j => c j.1) = ∑ j, w j*c j := by
  have hD' : (0:ℝ) < Fintype.card G := by exact_mod_cast hD
  unfold StoppingMemory.mean
  simp only [mixture_mass w hw S hd U, Fintype.sum_prod_type, Finset.sum_const,
    Finset.card_univ, nsmul_eq_mul]
  apply Finset.sum_congr rfl
  intro j _
  field_simp

omit [Fintype J] in
theorem mixture_factor (w : J → ℝ) (S : J → Finset G)
    (U : V G →ₗᵢ[ℂ] Y) (m : J → ℕ)
    (hN : ∀ j, (S j).card ≤ 2^(m j)) (j : J × G) :
    ∃ (A : V G →ₗ[ℂ] V (Fin (2^(m j.1))))
      (B : V (Fin (2^(m j.1))) →ₗ[ℂ] Y), mixtureK w S U j = B.comp A := by
  obtain ⟨A,B,hAB⟩ := target_factor (S j.1) U (m j.1) (hN _) j.2
  refine ⟨A,(Real.sqrt (w j.1) : ℂ) • B,?_⟩
  rw [mixtureK,hAB]
  rfl

/-- A finite classical mixture attains exactly the weighted capacity and
all weighted arm costs, with an actual trace-preserving quantum channel. -/
theorem cap_mixture_attain (D : ℕ) [NeZero D] (w : J → ℝ)
    (hw : ∀ j, 0 ≤ w j) (hn : ∑ j, w j = 1) (m : J → ℕ)
    (U : V (ZMod D) →ₗᵢ[ℂ] Y) :
    ∃ K : J × ZMod D → V (ZMod D) →ₗ[ℂ] Y,
      (∀ v, ∑ j, ‖K j v‖^2 = ‖v‖^2) ∧
      (∀ j, ∃ (A : V (ZMod D) →ₗ[ℂ] V (Fin (2^(m j.1))))
        (B : V (Fin (2^(m j.1))) →ₗ[ℂ] Y), K j = B.comp A) ∧
      (MemoryFidelity.fidelity (EuclideanSpace.basisFun (ZMod D) ℂ) U K =
        ∑ j, w j * (((min D (2^(m j)) : ℕ) : ℝ)/D)) ∧
      (∀ c : J → ℝ, StoppingMemory.mean
        (MemoryFidelity.mass (EuclideanSpace.basisFun (ZMod D) ℂ) K)
        (fun j => c j.1) = ∑ j, w j*c j) := by
  let S (j : J) := cyclicWindow D (min D (2^(m j))) (min_le_left _ _)
  have hc (j : J) : (S j).card = min D (2^(m j)) := cyclicWindow_card _ _ _
  have hd (j : J) : 0 < (S j).card := by
    rw [hc]
    exact lt_min (Nat.pos_of_ne_zero (NeZero.ne D)) (by positivity)
  have hD : 0 < Fintype.card (ZMod D) := by
    rw [ZMod.card]
    exact Nat.pos_of_ne_zero (NeZero.ne D)
  refine ⟨mixtureK w S U,mixture_trace_preserving w hw hn S hd U, ?_, ?_, ?_⟩
  · intro j
    exact mixture_factor w S U m (fun a => (hc a).le.trans (min_le_right _ _)) j
  · rw [mixture_fidelity w hw S hd hD U]
    simp only [hc,ZMod.card]
  · intro c
    exact mixture_cost w hw S hd hD U c

end
end CyclicMixture

#print axioms CyclicMixture.energy_smul
#print axioms CyclicMixture.amplitude_smul
#print axioms CyclicMixture.sqrt_norm_sq
#print axioms CyclicMixture.mixtureK
#print axioms CyclicMixture.mixture_norm_sq
#print axioms CyclicMixture.mixture_trace_preserving
#print axioms CyclicMixture.mixture_mass
#print axioms CyclicMixture.mixture_amplitude_sq
#print axioms CyclicMixture.mixture_fidelity
#print axioms CyclicMixture.mixture_cost
#print axioms CyclicMixture.mixture_factor
#print axioms CyclicMixture.cap_mixture_attain
