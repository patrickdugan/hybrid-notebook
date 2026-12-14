import MemoryFidelity
import MemoryFrontier
import StoppingMemory

/-! Compose the verified operator-rank, integer support and continuous
stopping-time theorems, with actual Kraus branch masses and fidelities.
All cuts must obey the explicit no-bypass factorization. -/
open scoped BigOperators
open MeasureTheory

namespace StoppedChannel
noncomputable section

variable {E Y ι : Type*} [NormedAddCommGroup E] [InnerProductSpace ℂ E]
  [FiniteDimensional ℂ E] [NormedAddCommGroup Y] [InnerProductSpace ℂ Y] [Fintype ι]

def branchF (b : OrthonormalBasis ι ℂ E) (U : E →ₗᵢ[ℂ] Y)
    (K : E →ₗ[ℂ] Y) : ℝ :=
  ‖MemoryFidelity.amplitude b U K‖^2 /
    ((Fintype.card ι : ℝ)*MemoryFidelity.energy b K)

omit [FiniteDimensional ℂ E] in
/-- The per-history fidelity cap holds even if the branch has zero mass. -/
theorem branchF_le_support (b : OrthonormalBasis ι ℂ E) (U : E →ₗᵢ[ℂ] Y)
    (K : E →ₗ[ℂ] Y) (hD : 0 < Fintype.card ι) (c : ℝ) (hc : 0 ≤ c)
    (h : ‖MemoryFidelity.amplitude b U K‖^2 ≤ c*MemoryFidelity.energy b K) :
    (Fintype.card ι : ℝ)*branchF b U K ≤ c := by
  have hD' : 0 < (Fintype.card ι : ℝ) := by exact_mod_cast hD
  by_cases he : MemoryFidelity.energy b K = 0
  · simpa [branchF, he] using hc
  · have he' : 0 < MemoryFidelity.energy b K :=
      lt_of_le_of_ne (MemoryFidelity.energy_nonneg b K) (fun hz => he hz.symm)
    unfold branchF
    calc
      (Fintype.card ι : ℝ) *
          (‖MemoryFidelity.amplitude b U K‖^2 /
            ((Fintype.card ι : ℝ)*MemoryFidelity.energy b K)) =
          ‖MemoryFidelity.amplitude b U K‖^2 / MemoryFidelity.energy b K := by
        field_simp
      _ ≤ c := (div_le_iff₀ he').2 h

theorem amplitude_sq_le_dimension (b : OrthonormalBasis ι ℂ E)
    (U : E →ₗᵢ[ℂ] Y) (K : E →ₗ[ℂ] Y) :
    ‖MemoryFidelity.amplitude b U K‖^2 ≤
      (Fintype.card ι : ℝ)*MemoryFidelity.energy b K := by
  have hr : Module.finrank ℂ (LinearMap.range K) ≤ Fintype.card ι :=
    K.finrank_range_le.trans_eq (Module.finrank_eq_card_basis b.toBasis)
  have hr' : (Module.finrank ℂ (LinearMap.range K) : ℝ) ≤ Fintype.card ι := by
    exact_mod_cast hr
  exact (MemoryFidelity.amplitude_sq_le_range b U K).trans
    (mul_le_mul_of_nonneg_right hr' (MemoryFidelity.energy_nonneg b K))

theorem branchF_le_one (b : OrthonormalBasis ι ℂ E) (U : E →ₗᵢ[ℂ] Y)
    (K : E →ₗ[ℂ] Y) (hD : 0 < Fintype.card ι) : branchF b U K ≤ 1 := by
  have hD' : 0 < (Fintype.card ι : ℝ) := by exact_mod_cast hD
  have h := branchF_le_support b U K hD (Fintype.card ι) hD'.le
    (amplitude_sq_le_dimension b U K)
  by_contra! hn
  have hh := mul_lt_mul_of_pos_left hn hD'
  rw [mul_one] at hh
  exact (not_lt_of_ge h) hh

theorem branchF_le_cap (b : OrthonormalBasis ι ℂ E) (U : E →ₗᵢ[ℂ] Y)
    (K : E →ₗ[ℂ] Y) (hD : 0 < Fintype.card ι) (m : ℕ)
    (hf : ∃ (A : E →ₗ[ℂ] EuclideanSpace ℂ (Fin (2^m)))
      (B : EuclideanSpace ℂ (Fin (2^m)) →ₗ[ℂ] Y), K = B.comp A) :
    (Fintype.card ι : ℝ)*branchF b U K ≤ MemoryFrontier.cap (Fintype.card ι) m := by
  obtain ⟨A,B,hAB⟩ := hf
  apply branchF_le_support b U K hD _ (by unfold MemoryFrontier.cap; positivity)
  exact MemoryFidelity.amplitude_sq_le_cap b U K m A B hAB

variable {H : Type*} [Fintype H]

omit [Fintype H] in
theorem mass_mul_branchF (b : OrthonormalBasis ι ℂ E) (U : E →ₗᵢ[ℂ] Y)
    (K : H → E →ₗ[ℂ] Y) (hD : 0 < Fintype.card ι) (h : H) :
    MemoryFidelity.mass b K h * branchF b U (K h) =
      ‖MemoryFidelity.amplitude b U (K h)‖^2 / (Fintype.card ι : ℝ)^2 := by
  have hD' : 0 < (Fintype.card ι : ℝ) := by exact_mod_cast hD
  by_cases he : MemoryFidelity.energy b (K h) = 0
  · have hz : ‖MemoryFidelity.amplitude b U (K h)‖^2 = 0 := by
      apply le_antisymm
      · simpa only [he,mul_zero] using amplitude_sq_le_dimension b U (K h)
      · exact sq_nonneg _
    simp [MemoryFidelity.mass,branchF,he,hz]
  · unfold MemoryFidelity.mass branchF
    field_simp

theorem mean_branchF (b : OrthonormalBasis ι ℂ E) (U : E →ₗᵢ[ℂ] Y)
    (K : H → E →ₗ[ℂ] Y) (hD : 0 < Fintype.card ι) :
    StoppingMemory.mean (MemoryFidelity.mass b K) (fun h => branchF b U (K h)) =
      MemoryFidelity.fidelity b U K := by
  unfold StoppingMemory.mean MemoryFidelity.fidelity
  simp_rw [mass_mul_branchF b U K hD]
  rw [Finset.sum_div]

/-- Generic affine support, directly for the actual channel and integrated
memory costs. No assumed classical distribution or fidelity surrogate. -/
theorem channel_stopped_support {I : Type*} [MeasurableSpace I]
    (mu : H → Measure I) [∀ h, IsFiniteMeasure (mu h)]
    (b : OrthonormalBasis ι ℂ E) (U : E →ₗᵢ[ℂ] Y)
    (K : H → E →ₗ[ℂ] Y) (m : H → I → ℕ)
    (T eps a s : ℝ) (hD : 0 < Fintype.card ι) (hT : 0 ≤ T) (hs : 0 < s)
    (htp : ∀ i, ∑ h, ‖K h (b i)‖^2 = 1)
    (ht : ∀ h, (mu h).real Set.univ ≤ T)
    (hm : ∀ h, Integrable (fun t => (m h t : ℝ)) (mu h))
    (hF : 1-eps ≤ MemoryFidelity.fidelity b U K)
    (hf : ∀ h, ∀ᵐ t ∂mu h,
      ∃ (A : E →ₗ[ℂ] EuclideanSpace ℂ (Fin (2^(m h t))))
        (B : EuclideanSpace ℂ (Fin (2^(m h t))) →ₗ[ℂ] Y), K h = B.comp A)
    (hsupport : ∀ j : ℕ, MemoryFrontier.cap (Fintype.card ι) j ≤ a+s*j) :
    max 0 ((((Fintype.card ι : ℝ)-a)*
      StoppingMemory.mean (MemoryFidelity.mass b K) (fun h => (mu h).real Set.univ)
        -(Fintype.card ι : ℝ)*T*eps)/s) ≤
      StoppingMemory.mean (MemoryFidelity.mass b K)
        (fun h => ∫ t, (m h t : ℝ) ∂mu h) := by
  have hD' : 0 < (Fintype.card ι : ℝ) := by exact_mod_cast hD
  apply StoppingMemory.integral_stopped_cost mu (MemoryFidelity.mass b K)
    (fun h => branchF b U (K h)) (fun h t => (m h t : ℝ))
    (Fintype.card ι) T eps a s hD'.le hT hs
    (MemoryFidelity.mass_nonneg b K) (MemoryFidelity.mass_total b K hD htp)
    (fun h => branchF_le_one b U (K h) hD) ht hm
  · intro h
    exact Filter.Eventually.of_forall (fun t => by positivity)
  · rw [mean_branchF b U K hD]
    exact hF
  · intro h
    filter_upwards [hf h] with t ht'
    exact (branchF_le_cap b U (K h) hD (m h t) ht').trans (hsupport (m h t))

/-- Closed-form stopped lower bound, written without dividing by mean
duration (so the zero-duration case is also well-defined). -/
def stoppedFrontier (D : ℝ) (k K : ℕ) (L T eps : ℝ) : ℝ :=
  if MemoryFrontier.slope k ≤ (D-1)/K then
    max 0 (((D-1)*L-D*T*eps)/((D-1)/K))
  else
    let delta := D-(2:ℝ)^k
    max 0 (max (((D-1)*L-D*T*eps)/MemoryFrontier.slope k)
      (((D-(2:ℝ)^k+delta*k)*L-D*T*eps)/delta))

/-- Exact lower envelope from both possible integer-qubit hulls, with
finite refined histories and continuous live-time measures. The supplied
floor and ceiling integers are the usual binary-log bounds. -/
theorem channel_stopped_frontier {I : Type*} [MeasurableSpace I]
    (mu : H → Measure I) [∀ h, IsFiniteMeasure (mu h)]
    (b : OrthonormalBasis ι ℂ E) (U : E →ₗᵢ[ℂ] Y)
    (C : H → E →ₗ[ℂ] Y) (m : H → I → ℕ)
    (T eps : ℝ) (hD : 1 < Fintype.card ι) (hT : 0 ≤ T)
    (htp : ∀ i, ∑ h, ‖C h (b i)‖^2 = 1)
    (ht : ∀ h, (mu h).real Set.univ ≤ T)
    (hm : ∀ h, Integrable (fun t => (m h t : ℝ)) (mu h))
    (hF : 1-eps ≤ MemoryFidelity.fidelity b U C)
    (hf : ∀ h, ∀ᵐ t ∂mu h,
      ∃ (A : E →ₗ[ℂ] EuclideanSpace ℂ (Fin (2^(m h t))))
        (B : EuclideanSpace ℂ (Fin (2^(m h t)) ) →ₗ[ℂ] Y), C h = B.comp A)
    (k K : ℕ) (hk : 0 < k) (hK : K=k ∨ K=k+1)
    (hfloor : (2:ℝ)^k ≤ Fintype.card ι)
    (hceil : (Fintype.card ι : ℝ) ≤ 2^K)
    (hminimal : K=k+1 → (2:ℝ)^k < Fintype.card ι) :
    stoppedFrontier (Fintype.card ι) k K
      (StoppingMemory.mean (MemoryFidelity.mass b C) (fun h => (mu h).real Set.univ)) T eps ≤
      StoppingMemory.mean (MemoryFidelity.mass b C)
        (fun h => ∫ t, (m h t : ℝ) ∂mu h) := by
  let D : ℝ := Fintype.card ι
  let L := StoppingMemory.mean (MemoryFidelity.mass b C) (fun h => (mu h).real Set.univ)
  let A := StoppingMemory.mean (MemoryFidelity.mass b C)
    (fun h => ∫ t, (m h t : ℝ) ∂mu h)
  change stoppedFrontier D k K L T eps ≤ A
  have hD' : 1 < D := by
    dsimp [D]
    exact_mod_cast hD
  have hD0 : 0 < Fintype.card ι := by omega
  have hK0 : 0 < K := by omega
  have hK1 : K ≤ k+1 := by omega
  have hKr : (0:ℝ) < K := by exact_mod_cast hK0
  by_cases hs : MemoryFrontier.slope k ≤ (D-1)/K
  · rw [stoppedFrontier, if_pos hs]
    have hpos : 0 < (D-1)/(K:ℝ) := div_pos (by linarith) hKr
    exact channel_stopped_support mu b U C m T eps 1 ((D-1)/K)
      hD0 hT hpos htp ht hm hF hf
      (MemoryFrontier.straight_support D k K hD'.le hK0 hK1 hs)
  · rw [stoppedFrontier, if_neg hs]
    have hKsucc : K=k+1 := by
      rcases hK with he | he
      · exfalso
        have hEq : D = (2:ℝ)^k := by
          apply le_antisymm
          · simpa only [he] using hceil
          · exact hfloor
        apply hs
        rw [he,hEq,MemoryFrontier.slope]
      · exact he
    have hd : (2:ℝ)^k < D := hminimal hKsucc
    have hdelta : 0 < D-(2:ℝ)^k := sub_pos.mpr hd
    have hsl : D-(2:ℝ)^k ≤ MemoryFrontier.slope k := by
      have hh := (div_lt_iff₀ hKr).mp (lt_of_not_ge hs)
      rw [hKsucc,Nat.cast_succ] at hh
      have hmul := MemoryFrontier.slope_mul k hk
      nlinarith
    have hpos := hdelta.trans_le hsl
    have hl := channel_stopped_support mu b U C m T eps 1 (MemoryFrontier.slope k)
      hD0 hT hpos htp ht hm hF hf (MemoryFrontier.split_support_left D k hk hsl)
    let a := (2:ℝ)^k-(D-(2:ℝ)^k)*k
    have hr := channel_stopped_support mu b U C m T eps a (D-(2:ℝ)^k)
      hD0 hT hdelta htp ht hm hF hf (by
        intro j
        have hh := MemoryFrontier.split_support_right D k hk hd.le hsl j
        dsimp [a]
        linarith)
    dsimp only
    apply max_le
    · exact (le_max_left _ _).trans hl
    · apply max_le
      · exact (le_max_right _ _).trans hl
      · have he : D-(2:ℝ)^k+(D-(2:ℝ)^k)*k = D-a := by dsimp [a]; ring
        rw [he]
        exact (le_max_right _ _).trans hr

end
end StoppedChannel

#print axioms StoppedChannel.branchF
#print axioms StoppedChannel.branchF_le_support
#print axioms StoppedChannel.amplitude_sq_le_dimension
#print axioms StoppedChannel.branchF_le_one
#print axioms StoppedChannel.branchF_le_cap
#print axioms StoppedChannel.mass_mul_branchF
#print axioms StoppedChannel.mean_branchF
#print axioms StoppedChannel.channel_stopped_support
#print axioms StoppedChannel.stoppedFrontier
#print axioms StoppedChannel.channel_stopped_frontier
