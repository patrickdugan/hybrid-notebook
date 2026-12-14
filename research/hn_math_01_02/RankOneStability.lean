import Mathlib.Analysis.InnerProductSpace.PiL2
import Mathlib.Analysis.InnerProductSpace.Basic
import Mathlib.Tactic

/-! Generic rank-one stability for finite ensembles in a complex Hilbert
space. The unit coefficient vector is a mathematical normalization, not
a claim of an implementable transformation. -/
open scoped BigOperators InnerProductSpace

namespace RankOneStability
noncomputable section

variable {E : Type*} [NormedAddCommGroup E] [InnerProductSpace ℂ E]

def coeff (u v : E) : ℂ := ⟪u,v⟫_ℂ
def defect (u v : E) : E := v - coeff u v • u

theorem orthogonal_defect (u v : E) (hu : ‖u‖ = 1) :
    ⟪u,defect u v⟫_ℂ = 0 := by
  unfold defect coeff
  rw [inner_sub_right,inner_smul_right,inner_self_eq_norm_sq_to_K,hu]
  simp

/-- The deviation from any prescribed amplitude splits exactly into an
orthogonal defect and a scalar amplitude mismatch. -/
theorem record_error_split (u v : E) (hu : ‖u‖=1) (w : ℂ) :
    ‖v-w•u‖^2 = ‖defect u v‖^2 + ‖coeff u v-w‖^2 := by
  let c := coeff u v
  have he : v-w•u = (c-w)•u + defect u v := by
    unfold defect
    change v-w•u = (c-w)•u+(v-c•u)
    rw [sub_smul]
    abel
  have ho : ⟪(c-w)•u,defect u v⟫_ℂ=0 := by
    rw [inner_smul_left,orthogonal_defect u v hu,mul_zero]
  rw [he]
  have hh := norm_add_sq_eq_norm_sq_add_norm_sq_of_inner_eq_zero
    (𝕜 := ℂ) ((c-w)•u) (defect u v) ho
  simp only [norm_smul,hu,mul_one] at hh
  simpa only [pow_two,add_comm] using hh

variable {H : Type*} [Fintype H]

def mass (v : H → E) : ℝ := ∑ h, ‖v h‖^2
def coefficients (u : E) (v : H → E) : EuclideanSpace ℂ H :=
  WithLp.toLp 2 (fun h => coeff u (v h))
def fidelity (u : E) (v : H → E) : ℝ := ‖coefficients u v‖^2
def error (u : E) (v : H → E) (w : EuclideanSpace ℂ H) : ℝ :=
  ∑ h, ‖v h-w h•u‖^2
def leakage (u : E) (v : H → E) : ℝ := ∑ h, ‖defect u (v h)‖^2

theorem coefficient_energy (u : E) (v : H → E) :
    fidelity u v = ∑ h, ‖coeff u (v h)‖^2 := by
  exact EuclideanSpace.norm_sq_eq (coefficients u v)

theorem mass_split (u : E) (v : H → E) (hu : ‖u‖=1) :
    mass v = leakage u v+fidelity u v := by
  unfold mass leakage
  rw [coefficient_energy,← Finset.sum_add_distrib]
  apply Finset.sum_congr rfl
  intro h _
  simpa only [zero_smul,sub_zero] using record_error_split u (v h) hu 0

theorem ensemble_error_split (u : E) (v : H → E) (hu : ‖u‖=1)
    (w : EuclideanSpace ℂ H) :
    error u v w = leakage u v + ‖coefficients u v-w‖^2 := by
  unfold error leakage
  rw [EuclideanSpace.norm_sq_eq,← Finset.sum_add_distrib]
  apply Finset.sum_congr rfl
  intro h _
  exact record_error_split u (v h) hu (w h)

theorem fidelity_le_mass (u : E) (v : H → E) (hu : ‖u‖=1) :
    fidelity u v ≤ mass v := by
  rw [mass_split u v hu]
  have hn : 0 ≤ leakage u v := Finset.sum_nonneg (fun h _ => sq_nonneg _)
  linarith

/-- Sharp radial distance to the unit sphere, including the zero case.
This generic result does not require any Hilbert structure. -/
theorem radial_lower {W : Type*} [NormedAddCommGroup W]
    (c w : W) (hw : ‖w‖=1) :
    (‖c‖-1)^2 ≤ ‖c-w‖^2 := by
  have h := abs_norm_sub_norm_le c w
  rw [hw] at h
  have hh := pow_le_pow_left₀ (abs_nonneg _) h 2
  rwa [sq_abs] at hh

theorem radial_attain {W : Type*} [NormedAddCommGroup W] [NormedSpace ℝ W]
    (c w0 : W) (hw0 : ‖w0‖=1) :
    ∃ w : W, ‖w‖=1 ∧ ‖c-w‖^2=(‖c‖-1)^2 := by
  by_cases hc : c=0
  · refine ⟨w0,hw0,?_⟩
    simp [hc,hw0]
  · let r : ℝ := ‖c‖⁻¹
    have hp : 0 < ‖c‖ := norm_pos_iff.mpr hc
    have hr : 0 ≤ r := inv_nonneg.mpr hp.le
    have hrc : r*‖c‖=1 := inv_mul_cancel₀ (ne_of_gt hp)
    refine ⟨r•c,?_,?_⟩
    · rw [norm_smul,Real.norm_eq_abs,abs_of_nonneg hr,hrc]
    · have he : c-r•c=(1-r)•c := by rw [sub_smul,one_smul]
      rw [he,norm_smul,Real.norm_eq_abs]
      have hh : |1-r| * ‖c‖ = |‖c‖-1| := by
        calc
          |1-r| * ‖c‖ = |(1-r)*‖c‖| := by rw [abs_mul,abs_of_nonneg hp.le]
          _ = _ := by rw [sub_mul,one_mul,hrc]
      rw [hh,sq_abs]

/-- Best approximation by a normalized ensemble of copies of the reference.
Every reference and ensemble here has unit total squared norm. -/
theorem normalized_error_lower (u : E) (v : H → E)
    (hu : ‖u‖=1) (hv : mass v=1)
    (w : EuclideanSpace ℂ H) (hw : ‖w‖=1) :
    2-2*Real.sqrt (fidelity u v) ≤ error u v w := by
  have hl := mass_split u v hu
  rw [hv] at hl
  have hr := radial_lower (coefficients u v) w hw
  have hs : Real.sqrt (fidelity u v)=‖coefficients u v‖ := by
    rw [fidelity,Real.sqrt_sq (norm_nonneg _)]
  rw [hs,ensemble_error_split u v hu]
  unfold fidelity at hl
  nlinarith

theorem normalized_error_attain (u : E) (v : H → E)
    (hu : ‖u‖=1) (hv : mass v=1) (w0 : EuclideanSpace ℂ H) (hw0 : ‖w0‖=1) :
    ∃ w : EuclideanSpace ℂ H, ‖w‖=1 ∧
      error u v w=2-2*Real.sqrt (fidelity u v) := by
  obtain ⟨w,hw,he⟩ := radial_attain (coefficients u v) w0 hw0
  refine ⟨w,hw,?_⟩
  have hl := mass_split u v hu
  rw [hv] at hl
  have hs : Real.sqrt (fidelity u v)=‖coefficients u v‖ := by
    rw [fidelity,Real.sqrt_sq (norm_nonneg _)]
  rw [hs,ensemble_error_split u v hu,he]
  unfold fidelity at hl
  nlinarith

/-- At fixed branch phases, the extra error is exactly the mismatch
between the supplied amplitudes and the projected coefficients. -/
theorem fixed_record_error (u : E) (v : H → E) (hu : ‖u‖=1)
    (hv : mass v=1) (w : EuclideanSpace ℂ H) :
    error u v w=1-fidelity u v+‖coefficients u v-w‖^2 := by
  have h := mass_split u v hu
  rw [hv] at h
  rw [ensemble_error_split u v hu]
  linarith

end
end RankOneStability

#print axioms RankOneStability.coeff
#print axioms RankOneStability.defect
#print axioms RankOneStability.orthogonal_defect
#print axioms RankOneStability.record_error_split
#print axioms RankOneStability.mass
#print axioms RankOneStability.coefficients
#print axioms RankOneStability.fidelity
#print axioms RankOneStability.error
#print axioms RankOneStability.leakage
#print axioms RankOneStability.coefficient_energy
#print axioms RankOneStability.mass_split
#print axioms RankOneStability.ensemble_error_split
#print axioms RankOneStability.fidelity_le_mass
#print axioms RankOneStability.radial_lower
#print axioms RankOneStability.radial_attain
#print axioms RankOneStability.normalized_error_lower
#print axioms RankOneStability.normalized_error_attain
#print axioms RankOneStability.fixed_record_error
