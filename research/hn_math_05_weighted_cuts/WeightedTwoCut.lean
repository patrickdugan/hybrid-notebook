import WeightedTranscript
import TwoCutAudit

/-! Weighted consistency of two cuts of an abstract serial instrument.
The full public prefix and all private Kraus sums are accounted for.
These statements establish necessary bounds, without any circuit model. -/
open scoped BigOperators InnerProductSpace
namespace WeightedTwoCut
noncomputable section
open TwoCutAudit WeightedTranscript

variable {E M N : Type*}
  [NormedAddCommGroup E] [InnerProductSpace ℂ E]
  [NormedAddCommGroup M] [InnerProductSpace ℂ M]
  [NormedAddCommGroup N] [InnerProductSpace ℂ N]
variable {Z Y I J K ι : Type*}
  [Fintype Z] [Fintype Y] [Fintype I] [Fintype J] [Fintype K] [Fintype ι]

/-- The weighted final overlap is independent of the chosen cut. -/
theorem overlap_same (b : OrthonormalBasis ι ℂ E) (lam : ι → ℝ)
    (A : Z → I → E →ₗ[ℂ] M) (C : Z → Y → J → M →ₗ[ℂ] N)
    (B : Z → Y → K → N →ₗ[ℂ] E) :
    totalOverlap b lam A (earlyDecoder C B) =
      totalOverlap b lam (lateEncoder A C) (lateDecoder B) := by
  simp only [totalOverlap,overlap_sq_sum,earlyDecoder,lateEncoder,lateDecoder,
    Fintype.sum_prod_type,LinearMap.comp_assoc]
  apply Finset.sum_congr rfl
  intro z _
  rw [Finset.sum_comm]

omit [Fintype Z] in
/-- Marginalizing the later public label recovers the earlier label
probability. This is true for any diagonal input weights. -/
theorem prefix_mass (b : OrthonormalBasis ι ℂ E) (lam : ι → ℝ)
    (A : Z → I → E →ₗ[ℂ] M) (C : Z → Y → J → M →ₗ[ℂ] N)
    (hC : ∀ z x, ∑ y, ∑ j, ‖C z y j x‖^2=‖x‖^2) (z : Z) :
    (∑ y, weightedInput b lam (lateEncoder A C (z,y))) =
      weightedInput b lam (A z) := by
  simp only [weightedInput,weightedEnergy,lateEncoder,LinearMap.comp_apply,
    Fintype.sum_prod_type]
  rw [Finset.sum_comm]
  apply Finset.sum_congr rfl
  intro a _
  calc
    (∑ y, ∑ j, ∑ i, lam i*‖C z y j (A z a (b i))‖^2) =
        ∑ y, ∑ i, ∑ j, lam i*‖C z y j (A z a (b i))‖^2 := by
      apply Finset.sum_congr rfl
      intro y _
      rw [Finset.sum_comm]
    _ = ∑ i, ∑ y, ∑ j, lam i*‖C z y j (A z a (b i))‖^2 := by
      rw [Finset.sum_comm]
    _ = _ := by
      simp only [← Finset.mul_sum]
      simp_rw [hC]

variable [FiniteDimensional ℂ E] [FiniteDimensional ℂ M] [FiniteDimensional ℂ N]
variable {κ ν : Type*} [Fintype κ] [Fintype ν]

/-- Probability-sensitive ledger for both cuts of the same channel.
Independent nonnegative thresholds are permitted at the two cuts. -/
theorem two_cut_ledger (b : OrthonormalBasis ι ℂ E) (c : OrthonormalBasis κ ℂ M)
    (e : OrthonormalBasis ν ℂ N)
    (lam : ι → ℝ) (hlam : ∀ i, 0≤lam i)
    (t u : ℝ) (ht : 0≤t) (hu : 0≤u)
    (A : Z → I → E →ₗ[ℂ] M) (C : Z → Y → J → M →ₗ[ℂ] N)
    (B : Z → Y → K → N →ₗ[ℂ] E)
    (hA : ∀ x : E, ∑ z, ∑ i, ‖A z i x‖^2=‖x‖^2)
    (hC : ∀ z x, ∑ y, ∑ j, ‖C z y j x‖^2=‖x‖^2)
    (hB : ∀ z y x, ∑ k, ‖B z y k x‖^2=‖x‖^2) :
    totalOverlap b lam A (earlyDecoder C B) ≤ min
      (∑ z, min (spectralCap lam (Fintype.card κ) t * weightedInput b lam (A z))
        ((spectralCap lam (Fintype.card κ) t)^2))
      (∑ q : Z×Y, min
        (spectralCap lam (Fintype.card ν) u * weightedInput b lam (lateEncoder A C q))
        ((spectralCap lam (Fintype.card ν) u)^2)) := by
  have h₁ := weighted_ledger b c lam hlam t ht A (earlyDecoder C B) hA
    (early_decoder_normalized C B hC hB)
  have h₂ := weighted_ledger b e lam hlam u hu (lateEncoder A C) (lateDecoder B)
    (late_encoder_normalized A C hA hC) (fun q x => hB q.1 q.2 x)
  rw [← overlap_same b lam A C B] at h₂
  exact le_min h₁ h₂

theorem two_cut_bound (b : OrthonormalBasis ι ℂ E) (c : OrthonormalBasis κ ℂ M)
    (e : OrthonormalBasis ν ℂ N)
    (lam : ι → ℝ) (hlam : ∀ i, 0≤lam i) (hn : ∑ i, lam i=1)
    (t u : ℝ) (ht : 0≤t) (hu : 0≤u)
    (A : Z → I → E →ₗ[ℂ] M) (C : Z → Y → J → M →ₗ[ℂ] N)
    (B : Z → Y → K → N →ₗ[ℂ] E)
    (hA : ∀ x : E, ∑ z, ∑ i, ‖A z i x‖^2=‖x‖^2)
    (hC : ∀ z x, ∑ y, ∑ j, ‖C z y j x‖^2=‖x‖^2)
    (hB : ∀ z y x, ∑ k, ‖B z y k x‖^2=‖x‖^2) :
    totalOverlap b lam A (earlyDecoder C B) ≤ min
      (min (spectralCap lam (Fintype.card κ) t)
        ((Fintype.card Z:ℝ)*(spectralCap lam (Fintype.card κ) t)^2))
      (min (spectralCap lam (Fintype.card ν) u)
        ((Fintype.card (Z×Y):ℝ)*(spectralCap lam (Fintype.card ν) u)^2)) := by
  have h₁ := weighted_bound b c lam hlam hn t ht A (earlyDecoder C B) hA
    (early_decoder_normalized C B hC hB)
  have h₂ := weighted_bound b e lam hlam hn u hu (lateEncoder A C) (lateDecoder B)
    (late_encoder_normalized A C hA hC) (fun q x => hB q.1 q.2 x)
  rw [← overlap_same b lam A C B] at h₂
  exact le_min h₁ h₂

/-- Explicit top-set certificates specialize both independent threshold
bounds to the respective leading spectral masses. -/
theorem two_cut_top_bound [DecidableEq ι]
    (b : OrthonormalBasis ι ℂ E) (c : OrthonormalBasis κ ℂ M)
    (e : OrthonormalBasis ν ℂ N)
    (lam : ι → ℝ) (hlam : ∀ i, 0≤lam i) (hn : ∑ i, lam i=1)
    (S T : Finset ι) (t u : ℝ) (ht : 0≤t) (hu : 0≤u)
    (hs1 : ∀ i∈S, t≤lam i) (hs2 : ∀ i∉S, lam i≤t)
    (hs3 : t*(Fintype.card κ:ℝ)=t*(S.card:ℝ))
    (ht1 : ∀ i∈T, u≤lam i) (ht2 : ∀ i∉T, lam i≤u)
    (ht3 : u*(Fintype.card ν:ℝ)=u*(T.card:ℝ))
    (A : Z → I → E →ₗ[ℂ] M) (C : Z → Y → J → M →ₗ[ℂ] N)
    (B : Z → Y → K → N →ₗ[ℂ] E)
    (hA : ∀ x : E, ∑ z, ∑ i, ‖A z i x‖^2=‖x‖^2)
    (hC : ∀ z x, ∑ y, ∑ j, ‖C z y j x‖^2=‖x‖^2)
    (hB : ∀ z y x, ∑ k, ‖B z y k x‖^2=‖x‖^2) :
    totalOverlap b lam A (earlyDecoder C B) ≤ min
      (min (∑ i∈S, lam i) ((Fintype.card Z:ℝ)*(∑ i∈S, lam i)^2))
      (min (∑ i∈T, lam i) ((Fintype.card (Z×Y):ℝ)*(∑ i∈T, lam i)^2)) := by
  have h := two_cut_bound b c e lam hlam hn t u ht hu A C B hA hC hB
  rw [top_set_certificate lam S (Fintype.card κ) t hs1 hs2 hs3,
      top_set_certificate lam T (Fintype.card ν) u ht1 ht2 ht3] at h
  exact h

end
end WeightedTwoCut

#print axioms WeightedTwoCut.overlap_same
#print axioms WeightedTwoCut.prefix_mass
#print axioms WeightedTwoCut.two_cut_ledger
#print axioms WeightedTwoCut.two_cut_bound
#print axioms WeightedTwoCut.two_cut_top_bound
