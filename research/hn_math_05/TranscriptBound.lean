import MemoryFidelity
import Mathlib.LinearAlgebra.Trace

/-! A simultaneous dimension/alphabet obstruction for abstract one-way
finite-dimensional quantum instruments. The classical label z is the
only communicated classical outcome; all other Kraus indices are private.
No shared entanglement, additional quantum side information, or bypass is
represented by these factorization hypotheses. No circuit is constructed. -/
open scoped BigOperators InnerProductSpace
namespace TranscriptBound
noncomputable section

variable {E M : Type*}
  [NormedAddCommGroup E] [InnerProductSpace ℂ E] [FiniteDimensional ℂ E]
  [NormedAddCommGroup M] [InnerProductSpace ℂ M] [FiniteDimensional ℂ M]
variable {ι κ : Type*} [Fintype ι] [Fintype κ]

omit [FiniteDimensional ℂ M] in
/-- Hilbert-Schmidt trace inequality in any finite orthonormal basis. -/
theorem trace_sq_le_energy (c : OrthonormalBasis κ ℂ M) (T : M →ₗ[ℂ] M) :
    ‖LinearMap.trace ℂ M T‖^2 ≤
      (Fintype.card κ : ℝ) * MemoryFidelity.energy c T := by
  rw [LinearMap.trace_eq_sum_inner T c]
  have htri : ‖∑ i, ⟪c i,T (c i)⟫_ℂ‖ ≤ ∑ i, ‖T (c i)‖ := by
    calc
      ‖∑ i, ⟪c i,T (c i)⟫_ℂ‖ ≤ ∑ i, ‖⟪c i,T (c i)⟫_ℂ‖ :=
        norm_sum_le _ _
      _ ≤ _ := by
        apply Finset.sum_le_sum
        intro i _
        simpa only [c.norm_eq_one i,one_mul] using norm_inner_le_norm (c i) (T (c i))
  calc
    ‖∑ i, ⟪c i,T (c i)⟫_ℂ‖^2 ≤ (∑ i, ‖T (c i)‖)^2 :=
      pow_le_pow_left₀ (norm_nonneg _) htri 2
    _ ≤ _ := by
      have h := Finset.sum_mul_sq_le_sq_mul_sq Finset.univ
        (fun _ : κ => (1:ℝ)) (fun i => ‖T (c i)‖)
      simpa [MemoryFidelity.energy] using h

theorem composed_trace_rank (b : OrthonormalBasis ι ℂ E)
    (c : OrthonormalBasis κ ℂ M) (A : E →ₗ[ℂ] M) (B : M →ₗ[ℂ] E) :
    ‖LinearMap.trace ℂ E (B.comp A)‖^2 ≤
      min (Fintype.card ι : ℝ) (Fintype.card κ : ℝ) *
        MemoryFidelity.energy b (B.comp A) := by
  let K := B.comp A
  have hrE : Module.finrank ℂ (LinearMap.range K) ≤ Fintype.card ι :=
    K.finrank_range_le.trans_eq (Module.finrank_eq_card_basis b.toBasis)
  have hrM : Module.finrank ℂ (LinearMap.range K) ≤ Fintype.card κ := by
    have hs : LinearMap.range K ≤ LinearMap.range B := by
      rintro y ⟨x,rfl⟩
      exact ⟨A x,rfl⟩
    exact ((Submodule.finrank_mono hs).trans B.finrank_range_le).trans_eq
      (Module.finrank_eq_card_basis c.toBasis)
  have hr : (Module.finrank ℂ (LinearMap.range K) : ℝ) ≤
      min (Fintype.card ι : ℝ) (Fintype.card κ : ℝ) := by
    apply le_min
    · exact_mod_cast hrE
    · exact_mod_cast hrM
  have ht : MemoryFidelity.amplitude b (LinearIsometry.id : E →ₗᵢ[ℂ] E) K =
      LinearMap.trace ℂ E K := by
    rw [LinearMap.trace_eq_sum_inner K b]
    rfl
  change ‖LinearMap.trace ℂ E K‖^2 ≤ _
  rw [← ht]
  exact (MemoryFidelity.amplitude_sq_le_range b LinearIsometry.id K).trans
    (mul_le_mul_of_nonneg_right hr (MemoryFidelity.energy_nonneg b K))

variable {I J Z : Type*} [Fintype I] [Fintype J]

def overlap (A : I → E →ₗ[ℂ] M) (B : J → M →ₗ[ℂ] E) : ℝ :=
  ∑ a, ∑ j, ‖LinearMap.trace ℂ E ((B j).comp (A a))‖^2

def inputEnergy (b : OrthonormalBasis ι ℂ E) (A : I → E →ₗ[ℂ] M) : ℝ :=
  ∑ a, MemoryFidelity.energy b (A a)

/-- All hidden Kraus indices are summed. The cap is per transmitted label,
regardless of the cardinalities of its private index sets. -/
theorem one_label_cap (c : OrthonormalBasis κ ℂ M)
    (A : I → E →ₗ[ℂ] M) (B : J → M →ₗ[ℂ] E)
    (hA : ∀ x : E, ∑ a, ‖A a x‖^2 ≤ ‖x‖^2)
    (hB : ∀ y : M, ∑ j, ‖B j y‖^2 = ‖y‖^2) :
    overlap A B ≤ (Fintype.card κ : ℝ)^2 := by
  unfold overlap
  calc
    (∑ a, ∑ j, ‖LinearMap.trace ℂ E ((B j).comp (A a))‖^2) ≤
        ∑ a, ∑ j, (Fintype.card κ : ℝ)*MemoryFidelity.energy c ((A a).comp (B j)) := by
      apply Finset.sum_le_sum
      intro a _
      apply Finset.sum_le_sum
      intro j _
      rw [LinearMap.trace_comp_comm' (A a) (B j)]
      exact trace_sq_le_energy c _
    _ = (Fintype.card κ : ℝ) * (∑ a, ∑ j, ∑ i, ‖A a (B j (c i))‖^2) := by
      simp only [MemoryFidelity.energy,LinearMap.comp_apply,Finset.mul_sum]
    _ ≤ (Fintype.card κ : ℝ)*(∑ j, ∑ i, ‖B j (c i)‖^2) := by
      apply mul_le_mul_of_nonneg_left _ (by positivity)
      rw [Finset.sum_comm]
      apply Finset.sum_le_sum
      intro j _
      rw [Finset.sum_comm]
      exact Finset.sum_le_sum (fun i _ => hA (B j (c i)))
    _ = (Fintype.card κ : ℝ)^2 := by
      rw [Finset.sum_comm]
      simp_rw [hB,c.norm_eq_one,one_pow]
      simp [pow_two]

/-- A probability-sensitive bound from the same actual factorizations. -/
theorem one_label_rank_cap (b : OrthonormalBasis ι ℂ E)
    (c : OrthonormalBasis κ ℂ M)
    (A : I → E →ₗ[ℂ] M) (B : J → M →ₗ[ℂ] E)
    (hB : ∀ y : M, ∑ j, ‖B j y‖^2 = ‖y‖^2) :
    overlap A B ≤ min (Fintype.card ι : ℝ) (Fintype.card κ : ℝ) * inputEnergy b A := by
  unfold overlap inputEnergy
  calc
    (∑ a, ∑ j, ‖LinearMap.trace ℂ E ((B j).comp (A a))‖^2) ≤
        ∑ a, ∑ j, min (Fintype.card ι : ℝ) (Fintype.card κ : ℝ) *
          MemoryFidelity.energy b ((B j).comp (A a)) := by
      exact Finset.sum_le_sum (fun a _ =>
        Finset.sum_le_sum (fun j _ => composed_trace_rank b c (A a) (B j)))
    _ = _ := by
      simp only [← Finset.mul_sum,MemoryFidelity.energy,LinearMap.comp_apply]
      congr 1
      apply Finset.sum_congr rfl
      intro a _
      rw [Finset.sum_comm]
      simp_rw [hB]

variable [Fintype Z]

def numerator (A : Z → I → E →ₗ[ℂ] M) (B : Z → J → M →ₗ[ℂ] E) : ℝ :=
  ∑ z, overlap (A z) (B z)

def fidelity (_b : OrthonormalBasis ι ℂ E)
    (A : Z → I → E →ₗ[ℂ] M) (B : Z → J → M →ₗ[ℂ] E) : ℝ :=
  numerator A B / (Fintype.card ι : ℝ)^2

omit [FiniteDimensional ℂ E] [FiniteDimensional ℂ M] in
theorem input_energy_total (b : OrthonormalBasis ι ℂ E)
    (A : Z → I → E →ₗ[ℂ] M)
    (hA : ∀ x : E, ∑ z, ∑ a, ‖A z a x‖^2 = ‖x‖^2) :
    ∑ z, inputEnergy b (A z) = Fintype.card ι := by
  unfold inputEnergy MemoryFidelity.energy
  have he : (∑ z, ∑ a, ∑ i, ‖A z a (b i)‖^2) =
      ∑ i, ∑ z, ∑ a, ‖A z a (b i)‖^2 := by
    calc
      (∑ z, ∑ a, ∑ i, ‖A z a (b i)‖^2) =
          ∑ z, ∑ i, ∑ a, ‖A z a (b i)‖^2 := by
        apply Finset.sum_congr rfl
        intro z _
        rw [Finset.sum_comm]
      _ = _ := by rw [Finset.sum_comm]
  rw [he]
  simp_rw [hA,b.norm_eq_one,one_pow]
  simp

/-- The per-message sum of minima is a stronger ledger than either
separate aggregate cap. It holds without counting hidden outcomes. -/
theorem joint_numerator_ledger (b : OrthonormalBasis ι ℂ E)
    (c : OrthonormalBasis κ ℂ M)
    (A : Z → I → E →ₗ[ℂ] M) (B : Z → J → M →ₗ[ℂ] E)
    (hA : ∀ x : E, ∑ z, ∑ a, ‖A z a x‖^2 = ‖x‖^2)
    (hB : ∀ z y, ∑ j, ‖B z j y‖^2 = ‖y‖^2) :
    numerator A B ≤ ∑ z, min
      (min (Fintype.card ι : ℝ) (Fintype.card κ : ℝ) * inputEnergy b (A z))
      ((Fintype.card κ : ℝ)^2) := by
  classical
  apply Finset.sum_le_sum
  intro z _
  apply le_min
  · exact one_label_rank_cap b c (A z) (B z) (hB z)
  · apply one_label_cap c (A z) (B z) _ (hB z)
    intro x
    have h : (∑ a, ‖A z a x‖^2) ≤ ∑ k, ∑ a, ‖A k a x‖^2 :=
      Finset.single_le_sum
        (fun k _ => show 0 ≤ ∑ a, ‖A k a x‖^2 from
          Finset.sum_nonneg (fun a _ => sq_nonneg _))
        (Finset.mem_univ z)
    rw [hA x] at h
    exact h

theorem joint_numerator_cap (b : OrthonormalBasis ι ℂ E)
    (c : OrthonormalBasis κ ℂ M)
    (A : Z → I → E →ₗ[ℂ] M) (B : Z → J → M→ₗ[ℂ] E)
    (hA : ∀ x : E, ∑ z, ∑ a, ‖A z a x‖^2 = ‖x‖^2)
    (hB : ∀ z y, ∑ j, ‖B z j y‖^2 = ‖y‖^2) :
    numerator A B ≤ min
      (min (Fintype.card ι : ℝ) (Fintype.card κ : ℝ)*(Fintype.card ι : ℝ))
      ((Fintype.card Z : ℝ)*(Fintype.card κ : ℝ)^2) := by
  have h := joint_numerator_ledger b c A B hA hB
  apply le_min
  · apply h.trans
    calc
      _ ≤ ∑ z, min (Fintype.card ι : ℝ) (Fintype.card κ : ℝ)*inputEnergy b (A z) :=
        Finset.sum_le_sum (fun z _ => min_le_left _ _)
      _ = _ := by rw [← Finset.mul_sum,input_energy_total b A hA]
  · apply h.trans
    calc
      _ ≤ ∑ _z : Z, (Fintype.card κ : ℝ)^2 :=
        Finset.sum_le_sum (fun z _ => min_le_right _ _)
      _ = _ := by simp

/-- Joint upper bound on the normalized Choi overlap of an arbitrary
finite one-way instrument against the identity reference. -/
theorem fidelity_bound (b : OrthonormalBasis ι ℂ E) (c : OrthonormalBasis κ ℂ M)
    (A : Z → I → E →ₗ[ℂ] M) (B : Z → J → M →ₗ[ℂ] E)
    (hD : 0 < Fintype.card ι)
    (hA : ∀ x : E, ∑ z, ∑ a, ‖A z a x‖^2 = ‖x‖^2)
    (hB : ∀ z y, ∑ j, ‖B z j y‖^2 = ‖y‖^2) :
    fidelity b A B ≤ min (min 1 ((Fintype.card κ : ℝ)/Fintype.card ι))
      ((Fintype.card Z : ℝ)*((Fintype.card κ : ℝ)/Fintype.card ι)^2) := by
  have hD' : 0 < (Fintype.card ι : ℝ) := by exact_mod_cast hD
  have hD2 : 0 < (Fintype.card ι : ℝ)^2 := by positivity
  have h := joint_numerator_cap b c A B hA hB
  have hr := (le_min_iff.mp h).1
  have hz := (le_min_iff.mp h).2
  unfold fidelity
  apply le_min
  · apply le_min
    · apply (div_le_iff₀ hD2).2
      rw [one_mul]
      exact hr.trans (by
        rw [pow_two]
        exact mul_le_mul_of_nonneg_right (min_le_left _ _) hD'.le)
    · apply (div_le_iff₀ hD2).2
      have he : ((Fintype.card κ : ℝ)/Fintype.card ι)*(Fintype.card ι : ℝ)^2 =
          (Fintype.card κ : ℝ)*Fintype.card ι := by field_simp
      rw [he]
      exact hr.trans (mul_le_mul_of_nonneg_right (min_le_right _ _) hD'.le)
  · apply (div_le_iff₀ hD2).2
    have he : ((Fintype.card Z : ℝ)*((Fintype.card κ : ℝ)/Fintype.card ι)^2)*
        (Fintype.card ι : ℝ)^2 = (Fintype.card Z : ℝ)*(Fintype.card κ : ℝ)^2 := by
      field_simp
    rw [he]
    exact hz

end
end TranscriptBound

#print axioms TranscriptBound.trace_sq_le_energy
#print axioms TranscriptBound.composed_trace_rank
#print axioms TranscriptBound.overlap
#print axioms TranscriptBound.inputEnergy
#print axioms TranscriptBound.one_label_cap
#print axioms TranscriptBound.one_label_rank_cap
#print axioms TranscriptBound.numerator
#print axioms TranscriptBound.fidelity
#print axioms TranscriptBound.input_energy_total
#print axioms TranscriptBound.joint_numerator_ledger
#print axioms TranscriptBound.joint_numerator_cap
#print axioms TranscriptBound.fidelity_bound
