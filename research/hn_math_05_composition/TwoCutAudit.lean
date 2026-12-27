import TranscriptBound

/-! Abstract serial instruments: normalization and regrouping at two cuts.
Public labels are explicit; no hidden state or extra communication path is
represented. These are resource obstructions and consistency checks for
generic complex linear maps, not a circuit construction. -/
open scoped BigOperators InnerProductSpace
namespace TwoCutAudit
noncomputable section

variable {E M N : Type*}
  [NormedAddCommGroup E] [InnerProductSpace ℂ E]
  [NormedAddCommGroup M] [InnerProductSpace ℂ M]
  [NormedAddCommGroup N] [InnerProductSpace ℂ N]
variable {Z Y I J K : Type*}

def earlyDecoder (C : Z → Y → J → M →ₗ[ℂ] N)
    (B : Z → Y → K → N →ₗ[ℂ] E) (z : Z) (h : Y × (J × K)) :
    M →ₗ[ℂ] E := (B z h.1 h.2.2).comp (C z h.1 h.2.1)

def lateEncoder (A : Z → I → E →ₗ[ℂ] M)
    (C : Z → Y → J → M →ₗ[ℂ] N) (q : Z × Y) (h : I × J) :
    E →ₗ[ℂ] N := (C q.1 q.2 h.2).comp (A q.1 h.1)

def lateDecoder (B : Z → Y → K → N →ₗ[ℂ] E) (q : Z × Y) (k : K) :
    N →ₗ[ℂ] E := B q.1 q.2 k

variable [Fintype Y] [Fintype J] [Fintype K]

/-- The entire continuation after the first public label has normalized
Kraus maps. Later public labels can be summed as local indices of that
continuation because they have not yet crossed the first cut. -/
theorem early_decoder_normalized
    (C : Z → Y → J → M →ₗ[ℂ] N) (B : Z → Y → K → N →ₗ[ℂ] E)
    (hC : ∀ z x, ∑ y, ∑ j, ‖C z y j x‖^2=‖x‖^2)
    (hB : ∀ z y x, ∑ k, ‖B z y k x‖^2=‖x‖^2) (z : Z) (x : M) :
    ∑ h, ‖earlyDecoder C B z h x‖^2=‖x‖^2 := by
  simp only [earlyDecoder,LinearMap.comp_apply,Fintype.sum_prod_type]
  simp_rw [hB]
  exact hC z x

variable [Fintype Z] [Fintype I]

/-- At the second cut the full public prefix (z,y) is carried. Earlier
private records stay summed; the intermediate instrument depends on z,
not on an uncommunicated private record. -/
theorem late_encoder_normalized
    (A : Z → I → E →ₗ[ℂ] M) (C : Z → Y → J → M →ₗ[ℂ] N)
    (hA : ∀ x : E, ∑ z, ∑ i, ‖A z i x‖^2=‖x‖^2)
    (hC : ∀ z x, ∑ y, ∑ j, ‖C z y j x‖^2=‖x‖^2) (x : E) :
    ∑ q, ∑ h, ‖lateEncoder A C q h x‖^2=‖x‖^2 := by
  simp only [lateEncoder,LinearMap.comp_apply,Fintype.sum_prod_type]
  calc
    (∑ z, ∑ y, ∑ i, ∑ j, ‖C z y j (A z i x)‖^2) =
        ∑ z, ∑ i, ∑ y, ∑ j, ‖C z y j (A z i x)‖^2 := by
      apply Finset.sum_congr rfl
      intro z _
      rw [Finset.sum_comm]
    _ = _ := by
      simp_rw [hC]
      exact hA x

/-- Both cuts describe precisely the same final overlap numerator.
This is a finite sum regrouping of the same composed linear maps. -/
theorem numerator_same
    (A : Z → I → E →ₗ[ℂ] M) (C : Z → Y → J → M →ₗ[ℂ] N)
    (B : Z → Y → K → N →ₗ[ℂ] E) :
    TranscriptBound.numerator A (earlyDecoder C B) =
      TranscriptBound.numerator (lateEncoder A C) (lateDecoder B) := by
  simp only [TranscriptBound.numerator,TranscriptBound.overlap,earlyDecoder,
    lateEncoder,lateDecoder,Fintype.sum_prod_type,LinearMap.comp_assoc]
  apply Finset.sum_congr rfl
  intro z _
  rw [Finset.sum_comm]

variable {ι : Type*} [Fintype ι]

theorem fidelity_same (b : OrthonormalBasis ι ℂ E)
    (A : Z → I → E →ₗ[ℂ] M) (C : Z → Y → J → M →ₗ[ℂ] N)
    (B : Z → Y → K → N →ₗ[ℂ] E) :
    TranscriptBound.fidelity b A (earlyDecoder C B) =
      TranscriptBound.fidelity b (lateEncoder A C) (lateDecoder B) := by
  unfold TranscriptBound.fidelity
  rw [numerator_same]

def cutCap (D d z : ℝ) : ℝ := min (min 1 (d/D)) (z*(d/D)^2)

/-- One final channel, two necessary upper bounds. The second label
alphabet is the full public prefix, not just the last new symbol.
No claim of multiplying local channel fidelities is made. -/
theorem two_cut_bound [FiniteDimensional ℂ E] [FiniteDimensional ℂ M]
    [FiniteDimensional ℂ N] {κ ν : Type*} [Fintype κ] [Fintype ν]
    (b : OrthonormalBasis ι ℂ E) (c : OrthonormalBasis κ ℂ M)
    (e : OrthonormalBasis ν ℂ N)
    (A : Z → I → E →ₗ[ℂ] M) (C : Z → Y → J → M →ₗ[ℂ] N)
    (B : Z → Y → K → N →ₗ[ℂ] E) (hD : 0<Fintype.card ι)
    (hA : ∀ x : E, ∑ z, ∑ i, ‖A z i x‖^2=‖x‖^2)
    (hC : ∀ z x, ∑ y, ∑ j, ‖C z y j x‖^2=‖x‖^2)
    (hB : ∀ z y x, ∑ k, ‖B z y k x‖^2=‖x‖^2) :
    TranscriptBound.fidelity b A (earlyDecoder C B) ≤ min
      (cutCap (Fintype.card ι) (Fintype.card κ) (Fintype.card Z))
      (cutCap (Fintype.card ι) (Fintype.card ν) (Fintype.card (Z×Y))) := by
  have h₁ := TranscriptBound.fidelity_bound b c A (earlyDecoder C B)
    hD hA (early_decoder_normalized C B hC hB)
  have h₂ := TranscriptBound.fidelity_bound b e
    (lateEncoder A C) (lateDecoder B) hD
    (late_encoder_normalized A C hA hC) (fun q x => hB q.1 q.2 x)
  rw [← fidelity_same b A C B] at h₂
  exact le_min h₁ h₂

end
end TwoCutAudit

#print axioms TwoCutAudit.earlyDecoder
#print axioms TwoCutAudit.lateEncoder
#print axioms TwoCutAudit.lateDecoder
#print axioms TwoCutAudit.early_decoder_normalized
#print axioms TwoCutAudit.late_encoder_normalized
#print axioms TwoCutAudit.numerator_same
#print axioms TwoCutAudit.fidelity_same
#print axioms TwoCutAudit.cutCap
#print axioms TwoCutAudit.two_cut_bound
