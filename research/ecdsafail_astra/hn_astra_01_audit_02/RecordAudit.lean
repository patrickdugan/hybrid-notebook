import Mathlib.Data.Complex.BigOperators
import Mathlib.Tactic

/-! Generic finite-dimensional certificate audit.
A positive sum of complex outer products can equal a nonzero rank-one
outer product only when every summand lies on the same line.
The theorem is about abstract arrays and contains no circuit construction. -/
open scoped BigOperators

namespace RecordAudit
noncomputable section

variable {X H : Type*}

def outer (u : X → ℂ) (i j : X) : ℂ := u i * star (u j)

def choi [Fintype H] (v : H → X → ℂ) (i j : X) : ℂ :=
  ∑ h, outer (v h) i j

def residual (u v : X → ℂ) (a i : X) : ℂ :=
  u a * v i - u i * v a

/-- Exact defect identity before any rank-one assumption. Each residual
is a two-coordinate minor against the reference vector. -/
theorem residual_sum [Fintype H] (u : X → ℂ) (v : H → X → ℂ) (a i : X) :
    ((∑ h, Complex.normSq (residual u (v h) a i) : ℝ) : ℂ) =
      (u a * star (u a))*choi v i i -
      (u a * star (u i))*choi v i a -
      (u i * star (u a))*choi v a i +
      (u i * star (u i))*choi v a a := by
  classical
  rw [Complex.ofReal_sum]
  calc
    (∑ h, (Complex.normSq (residual u (v h) a i) : ℂ)) =
      ∑ h, residual u (v h) a i * star (residual u (v h) a i) := by
        apply Finset.sum_congr rfl
        intro h _
        rw [Complex.star_def,Complex.mul_conj]
    _ = ∑ h,
      ((u a * star (u a))*outer (v h) i i -
      (u a * star (u i))*outer (v h) i a -
      (u i * star (u a))*outer (v h) a i +
      (u i * star (u i))*outer (v h) a a) := by
        apply Finset.sum_congr rfl
        intro h _
        simp only [residual,outer,star_sub,star_mul]
        ring
    _ = _ := by
      simp only [choi, Finset.sum_add_distrib, Finset.sum_sub_distrib, ← Finset.mul_sum]

theorem residual_vanishes [Fintype H] (u : X → ℂ) (v : H → X → ℂ)
    (he : choi v = outer u) (a i : X) (h : H) :
    residual u (v h) a i = 0 := by
  classical
  have hs : ((∑ k, Complex.normSq (residual u (v k) a i) : ℝ) : ℂ) = 0 := by
    rw [residual_sum,he]
    simp only [outer]
    ring
  have hz : (∑ k, Complex.normSq (residual u (v k) a i)) = 0 := by
    apply Complex.ofReal_injective
    simpa only [Complex.ofReal_zero] using hs
  have hl : Complex.normSq (residual u (v h) a i) ≤
      ∑ k, Complex.normSq (residual u (v k) a i) :=
    Finset.single_le_sum (fun k _ => Complex.normSq_nonneg (residual u (v k) a i))
      (Finset.mem_univ h)
  rw [hz] at hl
  exact Complex.normSq_eq_zero.mp (le_antisymm hl (Complex.normSq_nonneg _))

theorem branch_collinear [Fintype H] (u : X → ℂ) (v : H → X → ℂ)
    (a : X) (ha : u a ≠ 0) (he : choi v = outer u) (h : H) (i : X) :
    v h i = (v h a / u a)*u i := by
  have hr : u a * v h i = u i * v h a :=
    sub_eq_zero.mp (residual_vanishes u v he a i h)
  rw [div_mul_eq_mul_div]
  apply (eq_div_iff ha).2
  calc
    v h i * u a = u a * v h i := mul_comm _ _
    _ = u i * v h a := hr
    _ = v h a * u i := mul_comm _ _

/-- Conversely, scaled copies produce exactly a scalar multiple of the
reference outer product. No positivity hypothesis on the coefficients. -/
theorem choi_scaled [Fintype H] (u : X → ℂ) (v : H → X → ℂ) (c : H → ℂ)
    (hv : ∀ h i, v h i = c h * u i) :
    choi v = fun i j => ((∑ h, Complex.normSq (c h) : ℝ) : ℂ)*outer u i j := by
  funext i j
  unfold choi
  calc
    (∑ h, outer (v h) i j) = ∑ h, (Complex.normSq (c h) : ℂ)*outer u i j := by
      apply Finset.sum_congr rfl
      intro h _
      unfold outer
      have hc : (Complex.normSq (c h) : ℂ) = c h * star (c h) := by
        rw [Complex.star_def,Complex.mul_conj]
      rw [hv h i,hv h j,star_mul,hc]
      ring
    _ = _ := by rw [Complex.ofReal_sum,Finset.sum_mul]

theorem normalized_coefficients [Fintype H] (u : X → ℂ) (v : H → X → ℂ)
    (a : X) (ha : u a ≠ 0) (c : H → ℂ)
    (hv : ∀ h i, v h i = c h*u i) (he : choi v = outer u) :
    ∑ h, Complex.normSq (c h) = 1 := by
  have hh := congrFun (congrFun ((choi_scaled u v c hv).symm.trans he) a) a
  have hn : outer u a a ≠ 0 := by
    unfold outer
    apply mul_ne_zero ha
    intro hz
    apply ha
    simpa using congrArg (star : ℂ → ℂ) hz
  apply Complex.ofReal_injective
  rw [Complex.ofReal_one]
  apply mul_right_cancel₀ hn
  simpa only [one_mul] using hh

/-- Rank-one Choi criterion, in both directions, with actual complex
coefficients and the exact normalization. -/
theorem rank_one_iff [Fintype H] (u : X → ℂ) (v : H → X → ℂ)
    (a : X) (ha : u a ≠ 0) :
    choi v = outer u ↔
      ∃ c : H → ℂ, (∀ h i, v h i = c h*u i) ∧ ∑ h, Complex.normSq (c h) = 1 := by
  constructor
  · intro he
    let c (h : H) := v h a / u a
    have hv : ∀ h i, v h i = c h*u i := branch_collinear u v a ha he
    exact ⟨c,hv,normalized_coefficients u v a ha c hv he⟩
  · rintro ⟨c,hv,hn⟩
    rw [choi_scaled u v c hv,hn,Complex.ofReal_one]
    funext i j
    exact one_mul _

/-- The zero-reference case is fully separate: positivity forces all
vectors to vanish, and no coefficient normalization is required. -/
theorem choi_zero_iff [Fintype H] (v : H → X → ℂ) :
    choi v = (fun _ _ => 0) ↔ ∀ h i, v h i = 0 := by
  classical
  constructor
  · intro he h i
    have hs := congrFun (congrFun he i) i
    change (∑ k, outer (v k) i i) = 0 at hs
    simp only [outer,Complex.star_def,Complex.mul_conj] at hs
    have hz : (∑ k, Complex.normSq (v k i)) = 0 := by
      apply Complex.ofReal_injective
      rw [Complex.ofReal_sum,Complex.ofReal_zero]
      exact hs
    have hl : Complex.normSq (v h i) ≤ ∑ k, Complex.normSq (v k i) :=
      Finset.single_le_sum (fun k _ => Complex.normSq_nonneg (v k i)) (Finset.mem_univ h)
    rw [hz] at hl
    exact Complex.normSq_eq_zero.mp (le_antisymm hl (Complex.normSq_nonneg _))
  · intro hv
    funext i j
    simp [choi,outer,hv]

/-- A phase-sensitive record anchor determines the scalar uniquely.
The weights here are given amplitudes, not Born probabilities. -/
theorem record_anchor_iff [Fintype H] (u : X → ℂ) (v : H → X → ℂ)
    (a : X) (ha : u a ≠ 0) (he : choi v = outer u) (w : H → ℂ) :
    (∀ h i, v h i = w h*u i) ↔ (∀ h, v h a = w h*u a) := by
  constructor
  · intro hv h
    exact hv h a
  · intro hv h i
    have hc : v h a / u a = w h := by
      apply (div_eq_iff ha).2
      exact hv h
    rw [branch_collinear u v a ha he,hc]

/-! Exact two-by-two controls. Pair Choi is unnormalized: equal weights
are represented by comparing it with twice the reference outer product. -/
abbrev Index := Fin 2 × Fin 2

def idVec (p : Index) : ℂ := if p.1=p.2 then 1 else 0
def zVec (p : Index) : ℂ :=
  if p.1=p.2 then (if p.1=0 then 1 else -1) else 0

def gram (v : Index → ℂ) (i j : Fin 2) : ℂ :=
  ∑ k : Fin 2, star (v (k,i))*v (k,j)

def pairChoi (v w : Index → ℂ) (i j : Index) : ℂ :=
  outer v i j + outer w i j

theorem relative_labels (i : Index) :
    Complex.normSq (zVec i) = Complex.normSq (idVec i) := by
  rcases i with ⟨i,j⟩
  fin_cases i <;> fin_cases j <;> norm_num [idVec,zVec,Complex.normSq_apply]

theorem relative_gram : gram zVec = gram idVec := by
  funext i j
  fin_cases i <;> fin_cases j <;>
    norm_num [gram,idVec,zVec,Fin.sum_univ_two]

theorem relative_not_channel :
    pairChoi idVec zVec ≠ (fun i j => (2:ℂ)*outer idVec i j) := by
  intro he
  have h := congrFun (congrFun he ((0:Fin 2),(0:Fin 2))) ((1:Fin 2),(1:Fin 2))
  norm_num [pairChoi,outer,idVec,zVec] at h

theorem global_gram : gram (fun i => -idVec i) = gram idVec := by
  funext i j
  simp [gram]

theorem global_same_channel :
    pairChoi idVec (fun i => -idVec i) = (fun i j => (2:ℂ)*outer idVec i j) := by
  funext i j
  simp only [pairChoi,outer,star_neg,neg_mul_neg]
  ring

theorem global_not_strict : (fun i => -idVec i) ≠ idVec := by
  intro he
  have h := congrFun he ((0:Fin 2),(0:Fin 2))
  norm_num [idVec] at h

end
end RecordAudit

#print axioms RecordAudit.outer
#print axioms RecordAudit.choi
#print axioms RecordAudit.residual
#print axioms RecordAudit.residual_sum
#print axioms RecordAudit.residual_vanishes
#print axioms RecordAudit.branch_collinear
#print axioms RecordAudit.choi_scaled
#print axioms RecordAudit.normalized_coefficients
#print axioms RecordAudit.rank_one_iff
#print axioms RecordAudit.choi_zero_iff
#print axioms RecordAudit.record_anchor_iff
#print axioms RecordAudit.idVec
#print axioms RecordAudit.zVec
#print axioms RecordAudit.gram
#print axioms RecordAudit.pairChoi
#print axioms RecordAudit.relative_labels
#print axioms RecordAudit.relative_gram
#print axioms RecordAudit.relative_not_channel
#print axioms RecordAudit.global_gram
#print axioms RecordAudit.global_same_channel
#print axioms RecordAudit.global_not_strict
