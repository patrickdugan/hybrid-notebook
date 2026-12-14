import MemoryFidelity
import MemoryFrontier

/-! Compose the actual linear-map fidelity theorem with the scalar hull.
There are no assumed Gram/rank inequalities in these channel corollaries. -/
open scoped BigOperators
namespace MemoryChannel
noncomputable section

variable {E Y ι H : Type*} [NormedAddCommGroup E] [InnerProductSpace ℂ E]
  [FiniteDimensional ℂ E] [NormedAddCommGroup Y] [InnerProductSpace ℂ Y]
  [FiniteDimensional ℂ Y] [Fintype ι] [Fintype H]

theorem straight_channel_cost (b : OrthonormalBasis ι ℂ E)
    (U : E →ₗᵢ[ℂ] Y) (K : H → E →ₗ[ℂ] Y) (m : H → ℕ)
    (hD : 1 < Fintype.card ι)
    (htp : ∀ i, ∑ h, ‖K h (b i)‖^2 = 1)
    (hf : ∀ h, ∃ (A : E →ₗ[ℂ] EuclideanSpace ℂ (Fin (2^(m h))))
      (B : EuclideanSpace ℂ (Fin (2^(m h))) →ₗ[ℂ] Y), K h = B.comp A)
    (k L : ℕ) (hL0 : 0 < L) (hL : L ≤ k+1)
    (hs : MemoryFrontier.slope k ≤ ((Fintype.card ι : ℝ)-1)/L) :
    max 0 (((Fintype.card ι : ℝ)*MemoryFidelity.fidelity b U K-1) /
      (((Fintype.card ι : ℝ)-1)/L)) ≤ MemoryFrontier.cost (MemoryFidelity.mass b K) m := by
  have hpos : 0 < Fintype.card ι := (by decide : 0 < 1).trans hD
  apply MemoryFrontier.straight_cost _ _ _ _ (MemoryFidelity.mass_nonneg b K)
    (MemoryFidelity.mass_total b K hpos htp)
  · exact MemoryFidelity.fidelity_le_cap b U K m hpos hf
  · exact_mod_cast hD
  · exact hL0
  · exact hL
  · exact hs

theorem split_channel_cost (b : OrthonormalBasis ι ℂ E)
    (U : E →ₗᵢ[ℂ] Y) (K : H → E →ₗ[ℂ] Y) (m : H → ℕ)
    (hD : 0 < Fintype.card ι)
    (htp : ∀ i, ∑ h, ‖K h (b i)‖^2 = 1)
    (hf : ∀ h, ∃ (A : E →ₗ[ℂ] EuclideanSpace ℂ (Fin (2^(m h))))
      (B : EuclideanSpace ℂ (Fin (2^(m h))) →ₗ[ℂ] Y), K h = B.comp A)
    (k : ℕ) (hk : 0 < k) (hpow : (2:ℝ)^k < Fintype.card ι)
    (hs : (Fintype.card ι : ℝ)-(2:ℝ)^k ≤ MemoryFrontier.slope k) :
    max 0 (max
      (((Fintype.card ι : ℝ)*MemoryFidelity.fidelity b U K-1) / MemoryFrontier.slope k)
      ((k:ℝ)+((Fintype.card ι : ℝ)*MemoryFidelity.fidelity b U K-(2:ℝ)^k) /
        ((Fintype.card ι : ℝ)-(2:ℝ)^k))) ≤ MemoryFrontier.cost (MemoryFidelity.mass b K) m :=
  MemoryFrontier.split_cost _ _ _ _ (MemoryFidelity.mass_nonneg b K)
    (MemoryFidelity.mass_total b K hD htp)
    (MemoryFidelity.fidelity_le_cap b U K m hD hf) k hk hpow hs

theorem exact_channel_history (b : OrthonormalBasis ι ℂ E)
    (U : E →ₗᵢ[ℂ] Y) (K : H → E →ₗ[ℂ] Y) (m : H → ℕ)
    (hD : 0 < Fintype.card ι) (htp : ∀ i, ∑ h, ‖K h (b i)‖^2 = 1)
    (hf : ∀ h, ∃ (A : E →ₗ[ℂ] EuclideanSpace ℂ (Fin (2^(m h))))
      (B : EuclideanSpace ℂ (Fin (2^(m h))) →ₗ[ℂ] Y), K h = B.comp A)
    (hF : MemoryFidelity.fidelity b U K = 1)
    (h : H) (hp : 0 < MemoryFidelity.mass b K h) :
    Fintype.card ι ≤ 2^(m h) := by
  have hh := MemoryFidelity.fidelity_le_cap b U K m hD hf
  rw [hF,mul_one] at hh
  have hr := MemoryFrontier.exact_history (Fintype.card ι : ℝ) (MemoryFidelity.mass b K) m
    (MemoryFidelity.mass_nonneg b K) (MemoryFidelity.mass_total b K hD htp) hh h hp
  exact_mod_cast hr

end
end MemoryChannel
#print axioms MemoryChannel.straight_channel_cost
#print axioms MemoryChannel.split_channel_cost
#print axioms MemoryChannel.exact_channel_history
