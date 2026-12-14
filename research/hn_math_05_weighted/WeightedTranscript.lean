import TranscriptBound
import Mathlib.Analysis.InnerProductSpace.Projection.Basic

/-! A threshold proof of the weighted information-preservation bound.
The spectrum is represented by nonnegative real weights in a supplied
orthonormal basis. All objects are abstract finite Hilbert-space maps. -/
open scoped BigOperators InnerProductSpace
namespace WeightedTranscript
noncomputable section

variable {ι : Type*} [Fintype ι]

def spectralCap (lam : ι → ℝ) (d : ℕ) (t : ℝ) : ℝ :=
  t*d + ∑ i, max (lam i-t) 0

theorem cap_nonneg (lam : ι → ℝ) (d : ℕ) (t : ℝ) (ht : 0 ≤ t) :
    0 ≤ spectralCap lam d t := by
  unfold spectralCap
  exact add_nonneg (mul_nonneg ht (by positivity))
    (Finset.sum_nonneg (fun i _ => le_max_right _ _))

/-- Elementary fractional spectral budget: each coordinate has capacity
one and the total allocation is at most d. -/
theorem spectral_budget (lam f : ι → ℝ) (d : ℕ) (t : ℝ) (ht : 0 ≤ t)
    (hf0 : ∀ i, 0 ≤ f i) (hf1 : ∀ i, f i ≤ 1)
    (hs : ∑ i, f i ≤ d) :
    ∑ i, lam i*f i ≤ spectralCap lam d t := by
  have hp (i : ι) : lam i*f i ≤ t*f i+max (lam i-t) 0 := by
    by_cases h : lam i≤t
    · rw [max_eq_right (sub_nonpos.mpr h),add_zero]
      exact mul_le_mul_of_nonneg_right h (hf0 i)
    · have hz : 0 ≤ lam i-t := sub_nonneg.mpr (le_of_not_ge h)
      rw [max_eq_left hz]
      have hh := mul_nonneg hz (sub_nonneg.mpr (hf1 i))
      nlinarith
  calc
    (∑ i, lam i*f i) ≤ ∑ i, t*f i+max (lam i-t) 0 :=
      Finset.sum_le_sum (fun i _ => hp i)
    _ = t*(∑ i, f i)+∑ i, max (lam i-t) 0 := by
      rw [Finset.sum_add_distrib,Finset.mul_sum]
    _ ≤ spectralCap lam d t := by
      unfold spectralCap
      have h := mul_le_mul_of_nonneg_left hs ht
      linarith

/-- A top-set threshold certificate identifies the exact leading mass.
When d exceeds the number of labels, take the whole set and t=0. -/
theorem top_set_certificate [DecidableEq ι] (lam : ι → ℝ) (S : Finset ι)
    (d : ℕ) (t : ℝ)
    (hhi : ∀ i ∈ S, t ≤ lam i) (hlo : ∀ i ∉ S, lam i ≤ t)
    (hc : t*(d:ℝ)=t*(S.card:ℝ)) :
    spectralCap lam d t = ∑ i ∈ S, lam i := by
  have he : (∑ i, max (lam i-t) 0) = ∑ i ∈ S, (lam i-t) := by
    calc
      (∑ i, max (lam i-t) 0) = ∑ i, if i∈S then lam i-t else 0 := by
        apply Finset.sum_congr rfl
        intro i _
        by_cases h : i∈S
        · simp [h,max_eq_left (sub_nonneg.mpr (hhi i h))]
        · simp [h,max_eq_right (sub_nonpos.mpr (hlo i h))]
      _ = _ := Finset.sum_ite_mem_eq S _
  unfold spectralCap
  rw [he,Finset.sum_sub_distrib,Finset.sum_const,nsmul_eq_mul,hc]
  ring

theorem weighted_cs (lam f g : ι → ℝ) (hlam : ∀ i, 0 ≤ lam i) :
    (∑ i, lam i*f i*g i)^2 ≤
      (∑ i, lam i*(f i)^2)*(∑ i, lam i*(g i)^2) := by
  have h := Finset.sum_mul_sq_le_sq_mul_sq Finset.univ
    (fun i => Real.sqrt (lam i)*f i) (fun i => Real.sqrt (lam i)*g i)
  have he (i : ι) : (Real.sqrt (lam i)*f i)*(Real.sqrt (lam i)*g i)=lam i*f i*g i := by
    calc
      _ = (Real.sqrt (lam i))^2*f i*g i := by ring
      _ = _ := by rw [Real.sq_sqrt (hlam i)]
  simp_rw [he,mul_pow,Real.sq_sqrt (hlam _)] at h
  exact h

variable {E M : Type*}
  [NormedAddCommGroup E] [InnerProductSpace ℂ E]
  [NormedAddCommGroup M] [InnerProductSpace ℂ M]

def weightedEnergy (b : OrthonormalBasis ι ℂ E) (lam : ι → ℝ)
    (K : E →ₗ[ℂ] M) : ℝ := ∑ i, lam i*‖K (b i)‖^2

def weightedAmplitude (b : OrthonormalBasis ι ℂ E) (lam : ι → ℝ)
    (K : E →ₗ[ℂ] E) : ℂ := ∑ i, (lam i:ℂ)*⟪b i,K (b i)⟫_ℂ

theorem weighted_energy_nonneg (b : OrthonormalBasis ι ℂ E) (lam : ι → ℝ)
    (K : E →ₗ[ℂ] M) (hlam : ∀ i, 0 ≤ lam i) :
    0 ≤ weightedEnergy b lam K :=
  Finset.sum_nonneg (fun i _ => mul_nonneg (hlam i) (sq_nonneg _))

/-- Projection proof of the weighted per-branch rank bound. -/
theorem weighted_rank [FiniteDimensional ℂ E]
    (b : OrthonormalBasis ι ℂ E) (lam : ι → ℝ) (hlam : ∀ i, 0 ≤ lam i)
    (K : E →ₗ[ℂ] E) (d : ℕ) (t : ℝ) (ht : 0≤t)
    (hr : Module.finrank ℂ (LinearMap.range K)≤d) :
    ‖weightedAmplitude b lam K‖^2 ≤ spectralCap lam d t * weightedEnergy b lam K := by
  classical
  let W := LinearMap.range K
  let w := stdOrthonormalBasis ℂ W
  let f : ι → ℝ := fun i => ‖W.orthogonalProjection (b i)‖
  let g : ι → ℝ := fun i => ‖K (b i)‖
  have hsum : (∑ i, (f i)^2) ≤ (d:ℝ) := by
    calc
      (∑ i, (f i)^2) = ∑ i, ∑ j, ‖⟪(w j : E), b i⟫_ℂ‖^2 := by
        apply Finset.sum_congr rfl
        intro i _
        change ‖W.orthogonalProjection (b i)‖^2 = _
        rw [← w.sum_sq_norm_inner_right (W.orthogonalProjection (b i))]
        apply Finset.sum_congr rfl
        intro j _
        rw [Submodule.inner_orthogonalProjection_eq_of_mem_left]
      _ = ∑ j, ∑ i, ‖⟪b i,(w j:E)⟫_ℂ‖^2 := by
        rw [Finset.sum_comm]
        apply Finset.sum_congr rfl
        intro j _
        apply Finset.sum_congr rfl
        intro i _
        rw [norm_inner_symm (𝕜 := ℂ)]
      _ = (Module.finrank ℂ W : ℝ) := by
        simp_rw [b.sum_sq_norm_inner_right]
        have h (j : Fin (Module.finrank ℂ W)) : ‖(w j:E)‖=1 := w.norm_eq_one j
        simp [h]
      _ ≤ d := by exact_mod_cast hr
  have hunit (i : ι) : f i ≤ 1 := by
    dsimp [f]
    exact (W.norm_orthogonalProjection_apply_le (b i)).trans_eq (b.norm_eq_one i)
  have hcap := spectral_budget lam (fun i => (f i)^2) d t ht
    (fun i => sq_nonneg _) (fun i => by
      have hn : 0 ≤ f i := norm_nonneg _
      nlinarith [hunit i, mul_nonneg hn (sub_nonneg.mpr (hunit i))]) hsum
  have htri : ‖weightedAmplitude b lam K‖ ≤ ∑ i, lam i*f i*g i := by
    unfold weightedAmplitude
    apply (norm_sum_le _ _).trans
    apply Finset.sum_le_sum
    intro i _
    let z : W := ⟨K (b i),⟨b i,rfl⟩⟩
    have he : ⟪W.orthogonalProjection (b i), z⟫_ℂ = ⟪b i,K (b i)⟫_ℂ :=
      Submodule.inner_orthogonalProjection_eq_of_mem_right z (b i)
    rw [norm_mul,Complex.norm_real,Real.norm_eq_abs,abs_of_nonneg (hlam i),← he]
    rw [mul_assoc]
    exact mul_le_mul_of_nonneg_left (norm_inner_le_norm _ _) (hlam i)
  calc
    ‖weightedAmplitude b lam K‖^2 ≤ (∑ i, lam i*f i*g i)^2 :=
      pow_le_pow_left₀ (norm_nonneg _) htri 2
    _ ≤ (∑ i, lam i*(f i)^2)*(∑ i, lam i*(g i)^2) := weighted_cs lam f g hlam
    _ ≤ _ := mul_le_mul_of_nonneg_right hcap (weighted_energy_nonneg b lam K hlam)

def coordinateScale (μ : ι → ℝ) : EuclideanSpace ℂ ι →ₗ[ℂ] EuclideanSpace ℂ ι where
  toFun x := WithLp.toLp 2 (fun i => (μ i:ℂ)*x i)
  map_add' x y := by
    ext i
    change (μ i:ℂ)*(x i+y i)=(μ i:ℂ)*x i+(μ i:ℂ)*y i
    ring
  map_smul' a x := by
    ext i
    change (μ i:ℂ)*(a*x i)=a*((μ i:ℂ)*x i)
    ring

@[simp] theorem coordinateScale_apply (μ : ι → ℝ) (x : EuclideanSpace ℂ ι) (i : ι) :
    coordinateScale μ x i = (μ i:ℂ)*x i := rfl

def diagonal (b : OrthonormalBasis ι ℂ E) (μ : ι → ℝ) : E →ₗ[ℂ] E :=
  b.repr.symm.toLinearEquiv.toLinearMap.comp
    ((coordinateScale μ).comp b.repr.toLinearEquiv.toLinearMap)

theorem diagonal_basis (b : OrthonormalBasis ι ℂ E) (μ : ι → ℝ) (i : ι) :
    diagonal b μ (b i) = (μ i:ℂ) • b i := by
  classical
  apply b.repr.injective
  change b.repr (b.repr.symm (coordinateScale μ (b.repr (b i)))) = _
  rw [b.repr.apply_symm_apply,map_smul,b.repr_self]
  ext j
  by_cases h : j=i <;> simp [EuclideanSpace.single_apply,h,mul_comm]

theorem diagonal_norm_sq_le (b : OrthonormalBasis ι ℂ E) (μ : ι → ℝ)
    (t : ℝ) (ht : 0≤t) (hμ0 : ∀ i, 0≤μ i) (hμ1 : ∀ i, μ i≤t) (x : E) :
    ‖diagonal b μ x‖^2 ≤ t^2*‖x‖^2 := by
  change ‖b.repr.symm (coordinateScale μ (b.repr x))‖^2 ≤ _
  rw [b.repr.symm.norm_map,EuclideanSpace.norm_sq_eq,← b.repr.norm_map x,
    EuclideanSpace.norm_sq_eq,Finset.mul_sum]
  apply Finset.sum_le_sum
  intro i _
  rw [coordinateScale_apply,norm_mul,Complex.norm_real,Real.norm_eq_abs,
    abs_of_nonneg (hμ0 i),mul_pow]
  exact mul_le_mul_of_nonneg_right (pow_le_pow_left₀ (hμ0 i) (hμ1 i) 2) (sq_nonneg _)

theorem weighted_trace (b : OrthonormalBasis ι ℂ E) (μ : ι → ℝ)
    (K : E →ₗ[ℂ] E) :
    weightedAmplitude b μ K = LinearMap.trace ℂ E (K.comp (diagonal b μ)) := by
  rw [LinearMap.trace_eq_sum_inner _ b]
  unfold weightedAmplitude
  apply Finset.sum_congr rfl
  intro i _
  rw [LinearMap.comp_apply,diagonal_basis,map_smul,inner_smul_right]

variable {I J : Type*} [Fintype I] [Fintype J]

def overlapVector (b : OrthonormalBasis ι ℂ E) (lam : ι → ℝ)
    (A : I → E →ₗ[ℂ] M) (B : J → M →ₗ[ℂ] E) : EuclideanSpace ℂ (I×J) :=
  WithLp.toLp 2 (fun h => weightedAmplitude b lam ((B h.2).comp (A h.1)))

def weightedOverlap (b : OrthonormalBasis ι ℂ E) (lam : ι → ℝ)
    (A : I → E →ₗ[ℂ] M) (B : J → M →ₗ[ℂ] E) : ℝ :=
  ‖overlapVector b lam A B‖^2

theorem overlap_sq_sum (b : OrthonormalBasis ι ℂ E) (lam : ι → ℝ)
    (A : I → E →ₗ[ℂ] M) (B : J → M →ₗ[ℂ] E) :
    weightedOverlap b lam A B =
      ∑ a, ∑ j, ‖weightedAmplitude b lam ((B j).comp (A a))‖^2 := by
  rw [weightedOverlap,EuclideanSpace.norm_sq_eq,Fintype.sum_prod_type]
  rfl

def basisVector (b : OrthonormalBasis ι ℂ E) (A : I → E →ₗ[ℂ] M)
    (B : J → M →ₗ[ℂ] E) (i : ι) : EuclideanSpace ℂ (I×J) :=
  WithLp.toLp 2 (fun h => ⟪b i,B h.2 (A h.1 (b i))⟫_ℂ)

theorem overlap_vector_sum (b : OrthonormalBasis ι ℂ E) (lam : ι → ℝ)
    (A : I → E →ₗ[ℂ] M) (B : J → M →ₗ[ℂ] E) :
    overlapVector b lam A B = ∑ i, (lam i:ℂ) • basisVector b A B i := by
  ext h
  change (∑ i, (lam i:ℂ)*⟪b i,B h.2 (A h.1 (b i))⟫_ℂ) = _
  simp [basisVector]

theorem basis_vector_norm_le (b : OrthonormalBasis ι ℂ E)
    (A : I → E →ₗ[ℂ] M) (B : J → M →ₗ[ℂ] E)
    (hA : ∀ x : E, ∑ a, ‖A a x‖^2≤‖x‖^2)
    (hB : ∀ y : M, ∑ j, ‖B j y‖^2=‖y‖^2) (i : ι) :
    ‖basisVector b A B i‖ ≤ 1 := by
  have hh : ‖basisVector b A B i‖^2 ≤ 1 := by
    rw [EuclideanSpace.norm_sq_eq,Fintype.sum_prod_type]
    calc
      (∑ a, ∑ j, ‖basisVector b A B i (a,j)‖^2) ≤
          ∑ a, ∑ j, ‖B j (A a (b i))‖^2 := by
        apply Finset.sum_le_sum
        intro a _
        apply Finset.sum_le_sum
        intro j _
        apply pow_le_pow_left₀ (norm_nonneg _)
        simpa only [basisVector,WithLp.toLp_apply,b.norm_eq_one,one_mul] using
          norm_inner_le_norm (b i) (B j (A a (b i)))
      _ = ∑ a, ‖A a (b i)‖^2 := by simp_rw [hB]
      _ ≤ 1 := by simpa only [b.norm_eq_one,one_pow] using hA (b i)
  nlinarith [norm_nonneg (basisVector b A B i)]

theorem overlap_add (b : OrthonormalBasis ι ℂ E) (lam μ : ι → ℝ)
    (A : I → E →ₗ[ℂ] M) (B : J → M →ₗ[ℂ] E) :
    overlapVector b (fun i => lam i+μ i) A B =
      overlapVector b lam A B + overlapVector b μ A B := by
  simp only [overlap_vector_sum,Complex.ofReal_add,add_smul,Finset.sum_add_distrib]

variable {κ : Type*} [Fintype κ]

/-- A scaled contraction of one label suffices for the cyclic trace proof. -/
theorem scaled_trace_cap [FiniteDimensional ℂ E] [FiniteDimensional ℂ M]
    (c : OrthonormalBasis κ ℂ M) (A : I → E →ₗ[ℂ] M) (B : J → M →ₗ[ℂ] E)
    (t : ℝ) (hA : ∀ x : E, ∑ a, ‖A a x‖^2 ≤ t^2*‖x‖^2)
    (hB : ∀ y : M, ∑ j, ‖B j y‖^2 = ‖y‖^2) :
    TranscriptBound.overlap A B ≤ (t*(Fintype.card κ : ℝ))^2 := by
  unfold TranscriptBound.overlap
  calc
    (∑ a, ∑ j, ‖LinearMap.trace ℂ E ((B j).comp (A a))‖^2) ≤
        ∑ a, ∑ j, (Fintype.card κ : ℝ)*MemoryFidelity.energy c ((A a).comp (B j)) := by
      apply Finset.sum_le_sum
      intro a _
      apply Finset.sum_le_sum
      intro j _
      rw [LinearMap.trace_comp_comm' (A a) (B j)]
      exact TranscriptBound.trace_sq_le_energy c _
    _ = (Fintype.card κ : ℝ) * (∑ j, ∑ i, ∑ a, ‖A a (B j (c i))‖^2) := by
      simp only [MemoryFidelity.energy,LinearMap.comp_apply,← Finset.mul_sum]
      congr 1
      rw [Finset.sum_comm]
      apply Finset.sum_congr rfl
      intro j _
      rw [Finset.sum_comm]
    _ ≤ (Fintype.card κ : ℝ)*(∑ j, ∑ i, t^2*‖B j (c i)‖^2) := by
      exact mul_le_mul_of_nonneg_left
        (Finset.sum_le_sum (fun j _ => Finset.sum_le_sum (fun i _ => hA (B j (c i)))))
        (by positivity)
    _ = _ := by
      simp only [← Finset.mul_sum]
      rw [Finset.sum_comm (f := fun j i => ‖B j (c i)‖^2)]
      simp_rw [hB,c.norm_eq_one,one_pow]
      simp <;> ring

theorem clipped_norm_bound [FiniteDimensional ℂ E] [FiniteDimensional ℂ M]
    (b : OrthonormalBasis ι ℂ E) (c : OrthonormalBasis κ ℂ M)
    (A : I → E →ₗ[ℂ] M) (B : J → M →ₗ[ℂ] E)
    (t : ℝ) (ht : 0≤t) (μ : ι → ℝ)
    (hμ0 : ∀ i, 0≤μ i) (hμ1 : ∀ i, μ i≤t)
    (hA : ∀ x : E, ∑ a, ‖A a x‖^2≤‖x‖^2)
    (hB : ∀ y : M, ∑ j, ‖B j y‖^2=‖y‖^2) :
    ‖overlapVector b μ A B‖ ≤ t*(Fintype.card κ : ℝ) := by
  let A' (a : I) := (A a).comp (diagonal b μ)
  have hA' (x : E) : ∑ a, ‖A' a x‖^2≤t^2*‖x‖^2 :=
    (hA (diagonal b μ x)).trans (diagonal_norm_sq_le b μ t ht hμ0 hμ1 x)
  have he : ‖overlapVector b μ A B‖^2=TranscriptBound.overlap A' B := by
    change weightedOverlap b μ A B = TranscriptBound.overlap A' B
    rw [overlap_sq_sum]
    unfold TranscriptBound.overlap
    simp only [weighted_trace,LinearMap.comp_assoc,A']
  have h := (scaled_trace_cap c A' B t hA' hB)
  rw [← he] at h
  have hn : 0≤t*(Fintype.card κ : ℝ) := by positivity
  nlinarith [norm_nonneg (overlapVector b μ A B)]

/-- Weighted alphabet bound, proved by clipping and a coordinate tail,
without an additional Schatten-norm axiom or decomposition theorem. -/
theorem weighted_label_cap [FiniteDimensional ℂ E] [FiniteDimensional ℂ M]
    (b : OrthonormalBasis ι ℂ E) (c : OrthonormalBasis κ ℂ M)
    (lam : ι → ℝ) (hlam : ∀ i, 0≤lam i) (t : ℝ) (ht : 0≤t)
    (A : I → E →ₗ[ℂ] M) (B : J → M →ₗ[ℂ] E)
    (hA : ∀ x : E, ∑ a, ‖A a x‖^2≤‖x‖^2)
    (hB : ∀ y : M, ∑ j, ‖B j y‖^2=‖y‖^2) :
    weightedOverlap b lam A B ≤ (spectralCap lam (Fintype.card κ) t)^2 := by
  let μ (i : ι) := min (lam i) t
  let ν (i : ι) := max (lam i-t) 0
  have hsplit : lam=(fun i => μ i+ν i) := by
    funext i
    dsimp [μ,ν]
    by_cases h : lam i≤t
    · rw [min_eq_left h,max_eq_right (sub_nonpos.mpr h),add_zero]
    · rw [min_eq_right (le_of_not_ge h),max_eq_left (sub_nonneg.mpr (le_of_not_ge h))]
      ring
  have hm := clipped_norm_bound b c A B t ht μ
    (fun i => le_min (hlam i) ht) (fun i => min_le_right _ _) hA hB
  have hn : ‖overlapVector b ν A B‖ ≤ ∑ i, ν i := by
    rw [overlap_vector_sum]
    apply (norm_sum_le _ _).trans
    apply Finset.sum_le_sum
    intro i _
    rw [norm_smul,Complex.norm_real,Real.norm_eq_abs,abs_of_nonneg (le_max_right _ _)]
    simpa only [mul_one] using mul_le_mul_of_nonneg_left
      (basis_vector_norm_le b A B hA hB i) (show 0≤ν i from le_max_right _ _)
  have hh : ‖overlapVector b lam A B‖ ≤ spectralCap lam (Fintype.card κ) t := by
    calc
      _ = ‖overlapVector b μ A B + overlapVector b ν A B‖ := by
        conv_lhs => rw [hsplit,overlap_add]
      _ ≤ ‖overlapVector b μ A B‖+‖overlapVector b ν A B‖ := norm_add_le _ _
      _ ≤ _ := add_le_add hm hn
  exact pow_le_pow_left₀ (norm_nonneg _) hh 2

def weightedInput (b : OrthonormalBasis ι ℂ E) (lam : ι → ℝ)
    (A : I → E →ₗ[ℂ] M) : ℝ :=
  ∑ a, weightedEnergy b lam (A a)

theorem weighted_decoder_energy (b : OrthonormalBasis ι ℂ E) (lam : ι → ℝ)
    (A : E →ₗ[ℂ] M) (B : J → M →ₗ[ℂ] E)
    (hB : ∀ y : M, ∑ j, ‖B j y‖^2=‖y‖^2) :
    ∑ j, weightedEnergy b lam ((B j).comp A) = weightedEnergy b lam A := by
  unfold weightedEnergy
  simp only [LinearMap.comp_apply]
  rw [Finset.sum_comm]
  apply Finset.sum_congr rfl
  intro i _
  rw [← Finset.mul_sum,hB]

theorem weighted_label_rank [FiniteDimensional ℂ E] [FiniteDimensional ℂ M]
    (b : OrthonormalBasis ι ℂ E) (c : OrthonormalBasis κ ℂ M)
    (lam : ι → ℝ) (hlam : ∀ i, 0≤lam i) (t : ℝ) (ht : 0≤t)
    (A : I → E →ₗ[ℂ] M) (B : J → M →ₗ[ℂ] E)
    (hB : ∀ y : M, ∑ j, ‖B j y‖^2=‖y‖^2) :
    weightedOverlap b lam A B ≤ spectralCap lam (Fintype.card κ) t * weightedInput b lam A := by
  rw [overlap_sq_sum]
  unfold weightedInput
  calc
    (∑ a, ∑ j, ‖weightedAmplitude b lam ((B j).comp (A a))‖^2) ≤
      ∑ a, ∑ j, spectralCap lam (Fintype.card κ) t * weightedEnergy b lam ((B j).comp (A a)) := by
        apply Finset.sum_le_sum
        intro a _
        apply Finset.sum_le_sum
        intro j _
        apply weighted_rank b lam hlam _ _ t ht
        have hs : LinearMap.range ((B j).comp (A a)) ≤ LinearMap.range (B j) := by
          rintro y ⟨x,rfl⟩
          exact ⟨A a x,rfl⟩
        exact ((Submodule.finrank_mono hs).trans (B j).finrank_range_le).trans_eq
          (Module.finrank_eq_card_basis c.toBasis)
    _ = _ := by
      simp only [← Finset.mul_sum]
      congr 1
      apply Finset.sum_congr rfl
      intro a _
      exact weighted_decoder_energy b lam (A a) B hB

variable {Z : Type*} [Fintype Z]

def totalOverlap (b : OrthonormalBasis ι ℂ E) (lam : ι → ℝ)
    (A : Z → I → E →ₗ[ℂ] M) (B : Z → J → M →ₗ[ℂ] E) : ℝ :=
  ∑ z, weightedOverlap b lam (A z) (B z)

theorem weighted_input_total (b : OrthonormalBasis ι ℂ E) (lam : ι → ℝ)
    (A : Z → I → E →ₗ[ℂ] M)
    (hA : ∀ x : E, ∑ z, ∑ a, ‖A z a x‖^2=‖x‖^2) :
    ∑ z, weightedInput b lam (A z) = ∑ i, lam i := by
  unfold weightedInput weightedEnergy
  have he : (∑ z, ∑ a, ∑ i, lam i*‖A z a (b i)‖^2) =
      ∑ i, ∑ z, ∑ a, lam i*‖A z a (b i)‖^2 := by
    calc
      (∑ z, ∑ a, ∑ i, lam i*‖A z a (b i)‖^2) =
          ∑ z, ∑ i, ∑ a, lam i*‖A z a (b i)‖^2 := by
        apply Finset.sum_congr rfl
        intro z _
        rw [Finset.sum_comm]
      _ = _ := by rw [Finset.sum_comm]
  rw [he]
  simp only [← Finset.mul_sum]
  simp_rw [hA,b.norm_eq_one,one_pow,mul_one]

theorem weighted_ledger [FiniteDimensional ℂ E] [FiniteDimensional ℂ M]
    (b : OrthonormalBasis ι ℂ E) (c : OrthonormalBasis κ ℂ M)
    (lam : ι → ℝ) (hlam : ∀ i, 0≤lam i) (t : ℝ) (ht : 0≤t)
    (A : Z → I → E →ₗ[ℂ] M) (B : Z → J → M →ₗ[ℂ] E)
    (hA : ∀ x : E, ∑ z, ∑ a, ‖A z a x‖^2=‖x‖^2)
    (hB : ∀ z y, ∑ j, ‖B z j y‖^2=‖y‖^2) :
    totalOverlap b lam A B ≤ ∑ z, min
      (spectralCap lam (Fintype.card κ) t * weightedInput b lam (A z))
      ((spectralCap lam (Fintype.card κ) t)^2) := by
  classical
  apply Finset.sum_le_sum
  intro z _
  apply le_min
  · exact weighted_label_rank b c lam hlam t ht (A z) (B z) (hB z)
  · apply weighted_label_cap b c lam hlam t ht (A z) (B z) _ (hB z)
    intro x
    have h : (∑ a, ‖A z a x‖^2) ≤ ∑ k, ∑ a, ‖A k a x‖^2 :=
      Finset.single_le_sum
        (fun k _ => show 0 ≤ ∑ a, ‖A k a x‖^2 from
          Finset.sum_nonneg (fun a _ => sq_nonneg _))
        (Finset.mem_univ z)
    rw [hA x] at h
    exact h

/-- A normalized spectrum gives the two aggregate necessary bounds
for any nonnegative threshold. A top-set certificate makes L exact. -/
theorem weighted_bound [FiniteDimensional ℂ E] [FiniteDimensional ℂ M]
    (b : OrthonormalBasis ι ℂ E) (c : OrthonormalBasis κ ℂ M)
    (lam : ι → ℝ) (hlam : ∀ i, 0≤lam i) (hn : ∑ i, lam i=1) (t : ℝ) (ht : 0≤t)
    (A : Z → I → E →ₗ[ℂ] M) (B : Z → J → M →ₗ[ℂ] E)
    (hA : ∀ x : E, ∑ z, ∑ a, ‖A z a x‖^2=‖x‖^2)
    (hB : ∀ z y, ∑ j, ‖B z j y‖^2=‖y‖^2) :
    totalOverlap b lam A B ≤ min (spectralCap lam (Fintype.card κ) t)
      ((Fintype.card Z:ℝ)*(spectralCap lam (Fintype.card κ) t)^2) := by
  have h := weighted_ledger b c lam hlam t ht A B hA hB
  apply le_min
  · apply h.trans
    calc
      _ ≤ ∑ z, spectralCap lam (Fintype.card κ) t * weightedInput b lam (A z) :=
        Finset.sum_le_sum (fun z _ => min_le_left _ _)
      _ = _ := by rw [← Finset.mul_sum,weighted_input_total b lam A hA,hn,mul_one]
  · apply h.trans
    calc
      _ ≤ ∑ _z : Z, (spectralCap lam (Fintype.card κ) t)^2 :=
        Finset.sum_le_sum (fun z _ => min_le_right _ _)
      _ = _ := by simp

/-- The leading spectral mass is the bound when the supplied top set and
threshold satisfy the explicit finite certificate. -/
theorem top_set_bound [DecidableEq ι] [FiniteDimensional ℂ E] [FiniteDimensional ℂ M]
    (b : OrthonormalBasis ι ℂ E) (c : OrthonormalBasis κ ℂ M)
    (lam : ι → ℝ) (hlam : ∀ i, 0≤lam i) (hn : ∑ i, lam i=1)
    (S : Finset ι) (t : ℝ) (ht : 0≤t)
    (hhi : ∀ i ∈ S, t≤lam i) (hlo : ∀ i ∉ S, lam i≤t)
    (hc : t*(Fintype.card κ:ℝ)=t*(S.card:ℝ))
    (A : Z → I → E →ₗ[ℂ] M) (B : Z → J → M →ₗ[ℂ] E)
    (hA : ∀ x : E, ∑ z, ∑ a, ‖A z a x‖^2=‖x‖^2)
    (hB : ∀ z y, ∑ j, ‖B z j y‖^2=‖y‖^2) :
    totalOverlap b lam A B ≤ min (∑ i ∈ S, lam i)
      ((Fintype.card Z:ℝ)*(∑ i ∈ S, lam i)^2) := by
  have h := weighted_bound b c lam hlam hn t ht A B hA hB
  rw [top_set_certificate lam S (Fintype.card κ) t hhi hlo hc] at h
  exact h

end
end WeightedTranscript

#print axioms WeightedTranscript.spectralCap
#print axioms WeightedTranscript.cap_nonneg
#print axioms WeightedTranscript.spectral_budget
#print axioms WeightedTranscript.top_set_certificate
#print axioms WeightedTranscript.weighted_cs
#print axioms WeightedTranscript.weightedEnergy
#print axioms WeightedTranscript.weightedAmplitude
#print axioms WeightedTranscript.weighted_energy_nonneg
#print axioms WeightedTranscript.weighted_rank
#print axioms WeightedTranscript.coordinateScale
#print axioms WeightedTranscript.coordinateScale_apply
#print axioms WeightedTranscript.diagonal
#print axioms WeightedTranscript.diagonal_basis
#print axioms WeightedTranscript.diagonal_norm_sq_le
#print axioms WeightedTranscript.weighted_trace
#print axioms WeightedTranscript.overlapVector
#print axioms WeightedTranscript.weightedOverlap
#print axioms WeightedTranscript.overlap_sq_sum
#print axioms WeightedTranscript.basisVector
#print axioms WeightedTranscript.overlap_vector_sum
#print axioms WeightedTranscript.basis_vector_norm_le
#print axioms WeightedTranscript.overlap_add
#print axioms WeightedTranscript.scaled_trace_cap
#print axioms WeightedTranscript.clipped_norm_bound
#print axioms WeightedTranscript.weighted_label_cap

#print axioms WeightedTranscript.weightedInput
#print axioms WeightedTranscript.weighted_decoder_energy
#print axioms WeightedTranscript.weighted_label_rank
#print axioms WeightedTranscript.totalOverlap
#print axioms WeightedTranscript.weighted_input_total
#print axioms WeightedTranscript.weighted_ledger
#print axioms WeightedTranscript.weighted_bound
#print axioms WeightedTranscript.top_set_bound
