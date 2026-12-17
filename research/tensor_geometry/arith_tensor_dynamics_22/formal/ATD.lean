import Mathlib.Algebra.Order.Star.Real
import Mathlib.Analysis.Matrix.PosDef
import Mathlib.LinearAlgebra.Matrix.Gershgorin
import Mathlib.LinearAlgebra.Eigenspace.Matrix
import Mathlib.Tactic.Linarith
import Mathlib.Tactic.Abel
import Mathlib.Analysis.Matrix.Order
import Mathlib.Analysis.SpecialFunctions.Trigonometric.Basic

/-!
# Finite trace repair for real symmetric matrices

The negative trace is the sum of the negative parts of the eigenvalues.
The statements below apply to arbitrary real symmetric finite matrices.
They make no assertions about arithmetic sampling or spectral zeros.
-/

open Matrix Unitary
noncomputable section
namespace ATD

variable {ι κ : Type*} [Fintype ι] [DecidableEq ι] [Fintype κ] [DecidableEq κ]
variable {M R : Matrix ι ι ℝ}

/-- The trace of the negative part of a real symmetric matrix. -/
def negTrace (hM : M.IsHermitian) : ℝ :=
  ∑ i, max 0 (-hM.eigenvalues i)

theorem negTrace_nonneg (hM : M.IsHermitian) : 0 ≤ negTrace hM :=
  Finset.sum_nonneg fun _ _ => le_max_left _ _

/-- A feasible repair dominates the negative trace in the original eigenbasis. -/
theorem negTrace_le_repair (hM : M.IsHermitian) (hR : R.PosSemidef)
    (h : (M + R).PosSemidef) : negTrace hM ≤ R.trace := by
  let U : Matrix ι ι ℝ := hM.eigenvectorUnitary
  have hU : U * Uᴴ = 1 := coe_mul_star_self hM.eigenvectorUnitary
  have hD : Uᴴ * M * U = diagonal hM.eigenvalues := by
    have h' := hM.conjStarAlgAut_star_eigenvectorUnitary
    rw [conjStarAlgAut_star_apply] at h'
    exact h'
  have hT : trace (Uᴴ * R * U) = trace R := by
    rw [trace_mul_cycle, hU, one_mul]
  rw [← hT]
  refine Finset.sum_le_sum fun i _ => max_le (hR.conjTranspose_mul_mul_same U).diag_nonneg ?_
  have hdd := (h.conjTranspose_mul_mul_same U).diag_nonneg (i := i)
  rw [Matrix.mul_add, Matrix.add_mul, hD, Matrix.add_apply, diagonal_apply_eq] at hdd
  exact neg_le_iff_add_nonneg.mpr (by rwa [add_comm])

/-- The diagonal negative part, transported back to the original basis, attains the bound. -/
theorem optimal_repair (hM : M.IsHermitian) :
    ∃ R : Matrix ι ι ℝ, R.PosSemidef ∧ (M + R).PosSemidef ∧ trace R = negTrace hM := by
  let U : Matrix ι ι ℝ := hM.eigenvectorUnitary
  let d : ι → ℝ := fun i => max 0 (-hM.eigenvalues i)
  have hU : Uᴴ * U = 1 := coe_star_mul_self hM.eigenvectorUnitary
  have hD : M = U * diagonal hM.eigenvalues * Uᴴ := by
    have h' := hM.spectral_theorem
    rw [conjStarAlgAut_apply] at h'
    exact h'
  have hd : (diagonal d).PosSemidef := posSemidef_diagonal_iff.mpr fun _ => le_max_left _ _
  refine ⟨U * diagonal d * Uᴴ, hd.mul_mul_conjTranspose_same U, ?_, ?_⟩
  · have hp : (diagonal (hM.eigenvalues + d)).PosSemidef := by
      refine posSemidef_diagonal_iff.mpr fun i => ?_
      rw [Pi.add_apply, add_comm]
      exact neg_le_iff_add_nonneg.mp (le_max_right _ _)
    rw [hD, ← Matrix.add_mul, ← Matrix.mul_add, diagonal_add]
    exact hp.mul_mul_conjTranspose_same U
  · rw [trace_mul_cycle, hU, one_mul, trace_diagonal]
    rfl

/-- Nonnegativity of the trace pairing does not require the factors to commute. -/
theorem psd_pairing (hR : R.PosSemidef) (hM : M.PosSemidef) : 0 ≤ trace (M * R) := by
  let U : Matrix ι ι ℝ := hR.isHermitian.eigenvectorUnitary
  have hD : R = U * diagonal hR.isHermitian.eigenvalues * Uᴴ := by
    have h' := hR.isHermitian.spectral_theorem
    rw [conjStarAlgAut_apply] at h'
    exact h'
  rw [hD, ← Matrix.mul_assoc, ← Matrix.mul_assoc, trace_mul_cycle, ← Matrix.mul_assoc]
  refine Finset.sum_nonneg fun i _ => ?_
  rw [diag_apply, Matrix.mul_diagonal]
  exact mul_nonneg (hM.conjTranspose_mul_mul_same U).diag_nonneg (hR.eigenvalues_nonneg i)

/-- A rectangular reconstruction with squared operator bound c
transfers the entire repair at trace cost at most c times the original cost. -/
theorem contraction (hM : M.IsHermitian) (P : Matrix κ ι ℝ) {c : ℝ}
    (hc : (c • (1 : Matrix ι ι ℝ) - Pᴴ * P).PosSemidef) :
    negTrace (isHermitian_mul_mul_conjTranspose P hM) ≤ c * negTrace hM := by
  obtain ⟨R, hR, h, ht⟩ := optimal_repair hM
  have hPR : (P * M * Pᴴ + P * R * Pᴴ).PosSemidef := by
    rw [← Matrix.add_mul, ← Matrix.mul_add]
    exact h.mul_mul_conjTranspose_same P
  refine (negTrace_le_repair _ (hR.mul_mul_conjTranspose_same P) hPR).trans ?_
  have hp := psd_pairing hR hc
  rw [Matrix.sub_mul, Matrix.smul_mul, one_mul, trace_sub, trace_smul, smul_eq_mul, ht] at hp
  rw [trace_mul_cycle]
  exact sub_nonneg.mp hp

omit [Fintype ι] [DecidableEq ι] in
/-- The two directions (1,1), (1,-1) test every two-index compression. -/
theorem two_index (hR : R.PosSemidef) (i j : ι) :
    2 * |R i j| ≤ R i i + R j j := by
  let e : Fin 2 → ι := ![i,j]
  have hp := (hR.submatrix e).dotProduct_mulVec_nonneg ![1,1]
  have hm := (hR.submatrix e).dotProduct_mulVec_nonneg ![1,-1]
  have hs : R j i = R i j := hR.isHermitian.apply i j
  simp [dotProduct, mulVec, Fin.sum_univ_two, e, hs] at hp hm
  rcases le_total 0 (R i j) with h | h
  · rw [abs_of_nonneg h]
    linarith
  · rw [abs_of_nonpos h]
    linarith

/-- Every sampled off-diagonal lag bounds the repair from below. -/
theorem lag_obstruction (hM : M.IsHermitian) {i j : ι} (hij : i ≠ j) {d : ℝ}
    (hi : M i i = d) (hj : M j j = d) :
    max 0 (|M i j| - d) ≤ negTrace hM := by
  refine max_le (negTrace_nonneg _) ?_
  obtain ⟨R, hR, h, ht⟩ := optimal_repair hM
  have hdiag : R i i + R j j ≤ trace R := by
    rw [← Finset.sum_pair (f := fun k => R k k) hij]
    exact Finset.sum_le_sum_of_subset_of_nonneg (Finset.subset_univ _) fun _ _ _ => hR.diag_nonneg
  have hp := two_index h i j
  simp only [Matrix.add_apply, hi, hj] at hp
  have hm := two_index hR i j
  have ha : |M i j| ≤ |M i j + R i j| + |R i j| := by
    simpa using abs_sub (M i j + R i j) (R i j)
  linarith

section Displacement

/-- Subtract the forward shift of a matrix in both indices. -/
def disp (Z A : Matrix ι ι ℝ) := A - Z * A * Zᵀ

omit [DecidableEq ι] in
/-- Subtracting a Gram column advances its generator through the shift.
The discrepancy E remains unchanged. -/
theorem peel (Z A E : Matrix ι ι ℝ) (u v : ι → ℝ)
    (h : disp Z A = vecMulVec u u - vecMulVec v v + E) :
    disp Z (A - vecMulVec u u) =
      vecMulVec (Z *ᵥ u) (Z *ᵥ u) - vecMulVec v v + E := by
  have hd : disp Z (A - vecMulVec u u) =
      disp Z A - vecMulVec u u + vecMulVec (Z *ᵥ u) (Z *ᵥ u) := by
    unfold disp
    rw [Matrix.mul_sub, Matrix.sub_mul, mul_vecMulVec, vecMulVec_mul, vecMul_transpose]
    abel
  rw [hd, h]
  abel

omit [Fintype ι] [DecidableEq ι] in
/-- Rotation identity including the scaling defect of an approximate hyperbolic pair. -/
theorem rotate (a b : ℝ) (w v : ι → ℝ) :
    let x := a • w - b • v
    let y := a • v - b • w
    vecMulVec x x - vecMulVec y y = (a^2 - b^2) • (vecMulVec w w - vecMulVec v v) := by
  dsimp only
  ext i j
  simp only [Matrix.sub_apply, vecMulVec_apply, Pi.sub_apply, Pi.smul_apply, smul_eq_mul,
    Matrix.smul_apply]
  ring

variable {n : ℕ}

/-- The first subdiagonal shift, with zero first row. -/
def shift (n : ℕ) : Matrix (Fin n) (Fin n) ℝ :=
  Matrix.of fun i j => if i.val = j.val + 1 then 1 else 0

theorem shift_advance (A : Matrix (Fin (n+1)) (Fin (n+1)) ℝ) (i j : Fin n) :
    (shift (n+1) * A * (shift (n+1))ᵀ) i.succ j.succ = A i.castSucc j.castSucc := by
  have h (i : Fin n) (k : Fin (n+1)) :
      shift _ i.succ k = if i.castSucc = k then 1 else 0 := by
    simp [shift, Fin.ext_iff]
  simp [Matrix.mul_apply, h]

theorem shift_first (A : Matrix (Fin (n+1)) (Fin (n+1)) ℝ) (j : Fin (n+1)) :
    (shift (n+1) * A * (shift (n+1))ᵀ) 0 j = 0 ∧ (shift (n+1) * A * (shift (n+1))ᵀ) j 0 = 0 := by
  simp [Matrix.mul_apply, shift]

/-- A uniform displacement error accumulates at most one copy per row. -/
theorem telescope (A : Matrix (Fin n) (Fin n) ℝ) {ε : ℝ} (hε : 0 ≤ ε)
    (h : ∀ i j, |disp (shift n) A i j| ≤ ε) (i j : Fin n) :
    |A i j| ≤ (n : ℝ) * ε := by
  cases n with
  | zero => exact Fin.elim0 i
  | succ n =>
    have step : ∀ k l, |A k l| ≤ ((k.val : ℝ) + 1) * ε := by
      intro k
      induction k using Fin.induction with
      | zero =>
        intro l
        simpa [disp, (shift_first A l).1] using h 0 l
      | succ k ih =>
        intro l
        cases l using Fin.cases with
        | zero =>
          have hb : |A k.succ 0| ≤ ε := by simpa [disp, (shift_first A k.succ).2] using h k.succ 0
          exact hb.trans (le_mul_of_one_le_left hε (le_add_of_nonneg_left (Nat.cast_nonneg _)))
        | succ l =>
          have hs := h k.succ l.succ
          rw [disp, Matrix.sub_apply, shift_advance] at hs
          have hprev := ih l.castSucc
          have htri := abs_add_le (A k.succ l.succ - A k.castSucc l.castSucc) (A k.castSucc l.castSucc)
          rw [sub_add_cancel] at htri
          simp only [Fin.val_castSucc, Fin.val_succ, Nat.cast_add, Nat.cast_one] at *
          linarith
    refine (step i j).trans (mul_le_mul_of_nonneg_right ?_ hε)
    exact_mod_cast i.isLt

end Displacement

/-- A diagonal allowance of n b makes a symmetric b-bounded matrix PSD. -/
theorem entry_shift (hM : M.IsHermitian) {b : ℝ} (he : ∀ i j, |M i j| ≤ b) :
    (M + ((Fintype.card ι : ℝ) * b) • (1 : Matrix ι ι ℝ)).PosSemidef := by
  let c := (Fintype.card ι : ℝ) * b
  let Q := M + c • (1 : Matrix ι ι ℝ)
  have hQ : Q.IsHermitian := hM.add (PosSemidef.one.isHermitian.smul (by rfl))
  refine hQ.posSemidef_iff_eigenvalues_nonneg.mpr fun i => ?_
  have hspec : Module.End.HasEigenvalue (Matrix.toLin' Q) (hQ.eigenvalues i) := by
    rw [Module.End.hasEigenvalue_iff_mem_spectrum, Matrix.spectrum_toLin']
    exact hQ.eigenvalues_mem_spectrum_real i
  obtain ⟨k,hk⟩ := eigenvalue_mem_ball hspec
  rw [mem_closedBall_iff_norm', Real.norm_eq_abs] at hk
  have hrow : ∑ j, ‖M k j‖ ≤ c := by
    simpa [c] using Finset.sum_le_sum
      (s := Finset.univ) (f := fun j => ‖M k j‖) (g := fun _ => b)
      (fun j _ => by simpa only [Real.norm_eq_abs] using he k j)
  have hoff : ∑ j ∈ Finset.univ.erase k, ‖Q k j‖ = ∑ j ∈ Finset.univ.erase k, ‖M k j‖ := by
    refine Finset.sum_congr rfl fun j hj => ?_
    simp [Q, (Finset.mem_erase.mp hj).1.symm]
  rw [hoff, Finset.sum_erase_eq_sub (Finset.mem_univ k), Real.norm_eq_abs] at hk
  have hdiag : Q k k = M k k + c := by simp [Q]
  have hle := (le_abs_self _).trans hk
  rw [hdiag] at hle
  change 0 ≤ hQ.eigenvalues i
  linarith [neg_le_abs (M k k)]

/-- Final step of a Gram certificate. A residual displacement error ε allows a
diagonal shift n² ε on the original matrix. -/
theorem displacement_repair {n : ℕ} {A G : Matrix (Fin n) (Fin n) ℝ}
    (hA : A.IsHermitian) (hG : G.PosSemidef) {ε : ℝ} (hε : 0 ≤ ε)
    (h : ∀ i j, |disp (shift n) (A - G) i j| ≤ ε) :
    (A + ((n : ℝ) * (n * ε)) • (1 : Matrix (Fin n) (Fin n) ℝ)).PosSemidef := by
  have hp := entry_shift (hA.sub hG.isHermitian) (telescope (A-G) hε h)
  have hh := hG.add hp
  rwa [Fintype.card_fin, ← add_assoc, add_sub_cancel] at hh

/-- A uniform entry bound gives a polynomial loss, adequate for a growth exponent. -/
theorem entry_upper (hM : M.IsHermitian) {b : ℝ} (hb : 0 ≤ b)
    (he : ∀ i j, |M i j| ≤ b) :
    negTrace hM ≤ (Fintype.card ι : ℝ) * (Fintype.card ι * b) := by
  have hr := (PosSemidef.one (n := ι) (R := ℝ)).smul (mul_nonneg (Nat.cast_nonneg (Fintype.card ι)) hb)
  refine (negTrace_le_repair hM hr (entry_shift hM he)).trans ?_
  rw [trace_smul, trace_one, smul_eq_mul, mul_comm]

section GramChain

variable {n : ℕ}

def generators (u v : Fin n → ℝ) := vecMulVec u u - vecMulVec v v


/-- The bound N is imposed on the rounded outputs x' and y'. -/
theorem rounded_product {x y x' y' u N : ℝ} (hu : 0 ≤ u) (hN : 0 ≤ N)
    (hx : |x - x'| ≤ u) (hy : |y - y'| ≤ u) (hx' : |x'| ≤ N) (hy' : |y'| ≤ N) :
    |x*y - x'*y'| ≤ u * (2*N + u) := by
  have hyy : |y| ≤ N + u := by
    have h := (abs_add_le (y - y') y').trans (add_le_add hy hy')
    rwa [sub_add_cancel, add_comm u] at h
  rw [show x*y - x'*y' = (x - x')*y + x'*(y - y') by ring]
  refine (abs_add_le _ _).trans ?_
  rw [abs_mul, abs_mul]
  have h1 := mul_le_mul hx hyy (abs_nonneg _) hu
  have h2 := mul_le_mul hx' hy (abs_nonneg _) hN
  linarith

/-- A hyperbolic rotation with scaling defect at most r and coordinate error at
most u gives the following local error in the difference of Gram matrices. -/
theorem rounded_rotation {a b r u M N : ℝ} (hr : |a^2 - b^2 - 1| ≤ r)
    (hu : 0 ≤ u) (hM : 0 ≤ M) (hN : 0 ≤ N)
    {w v x y : Fin n → ℝ} (hw : ∀ i, |w i| ≤ M) (hv : ∀ i, |v i| ≤ M)
    (hx : ∀ i, |x i| ≤ N) (hy : ∀ i, |y i| ≤ N)
    (ex : ∀ i, |a*w i - b*v i - x i| ≤ u)
    (ey : ∀ i, |a*v i - b*w i - y i| ≤ u) (i j : Fin n) :
    |(generators w v - generators x y) i j| ≤ 2*r*M^2 + 2*u*(2*N + u) := by
  let s := a • w - b • v
  let t := a • v - b • w
  have hrot : generators s t = (a^2 - b^2) • generators w v := rotate a b w v
  have hscale : |(generators w v - generators s t) i j| ≤ 2*r*M^2 := by
    have hG : |generators w v i j| ≤ 2*M^2 := by
      rw [generators, Matrix.sub_apply, vecMulVec_apply, vecMulVec_apply]
      refine (abs_sub _ _).trans ?_
      rw [abs_mul, abs_mul]
      linarith [mul_le_mul (hw i) (hw j) (abs_nonneg _) hM,
        mul_le_mul (hv i) (hv j) (abs_nonneg _) hM]
    rw [hrot, Matrix.sub_apply, Matrix.smul_apply, smul_eq_mul,
      show generators w v i j - (a^2 - b^2)*generators w v i j =
        -(a^2 - b^2 - 1)*generators w v i j by ring,
      abs_mul, abs_neg]
    have hr0 := (abs_nonneg _).trans hr
    linarith [mul_le_mul hr hG (abs_nonneg _) hr0]
  have hround : |(generators s t - generators x y) i j| ≤ 2*u*(2*N + u) := by
    have h1 : |s i * s j - x i * x j| ≤ u * (2*N + u) :=
      rounded_product hu hN (ex i) (ex j) (hx i) (hx j)
    have h2 : |t i * t j - y i * y j| ≤ u * (2*N + u) :=
      rounded_product hu hN (ey i) (ey j) (hy i) (hy j)
    simp only [generators, Matrix.sub_apply, vecMulVec_apply]
    rw [show s i * s j - t i * t j - (x i * x j - y i * y j) =
      (s i * s j - x i * x j) - (t i * t j - y i * y j) by ring]
    exact (abs_sub _ _).trans (by linarith)
  have h := (abs_add_le _ _).trans (add_le_add hscale hround)
  rwa [← Matrix.add_apply, sub_add_sub_cancel] at h

def gramPrefix (u : ℕ → Fin n → ℝ) (m : ℕ) := ∑ t ∈ Finset.range m, vecMulVec (u t) (u t)

/-- An a posteriori test for a whole chain of approximate generator rotations.
Initial, per-step, and terminal errors are all entrywise and in displacement space.
The vectors may be rounded arbitrarily, provided the stated inequalities hold. -/
theorem gram_chain {A : Matrix (Fin n) (Fin n) ℝ} (hA : A.IsHermitian)
    (u v : ℕ → Fin n → ℝ) (m : ℕ) (e : ℕ → ℝ) {b c : ℝ}
    (hb : 0 ≤ b) (hc : 0 ≤ c) (he : ∀ t, 0 ≤ e t)
    (hstart : ∀ i j, |(disp (shift n) A - generators (u 0) (v 0)) i j| ≤ b)
    (hstep : ∀ t < m, ∀ i j, |(generators (shift n *ᵥ u t) (v t) -
      generators (u (t+1)) (v (t+1))) i j| ≤ e t)
    (hend : ∀ i j, |generators (u m) (v m) i j| ≤ c) :
    (A + ((n : ℝ) * (n * (b + (∑ t ∈ Finset.range m, e t) + c))) •
      (1 : Matrix (Fin n) (Fin n) ℝ)).PosSemidef := by
  let E (t : ℕ) := disp (shift n) (A - gramPrefix u t) - generators (u t) (v t)
  have hacc (t : ℕ) (ht : t ≤ m) (i j : Fin n) : |E t i j| ≤ b + ∑ k ∈ Finset.range t, e k := by
    induction t with
    | zero => simpa [E, gramPrefix] using hstart i j
    | succ t ih =>
      have hp : disp (shift n) (A - gramPrefix u t) =
          vecMulVec (u t) (u t) - vecMulVec (v t) (v t) + E t := by
        unfold E generators
        abel
      have hrec : E (t+1) = E t + (generators (shift n *ᵥ u t) (v t) -
          generators (u (t+1)) (v (t+1))) := by
        have hpr : gramPrefix u (t+1) = gramPrefix u t + vecMulVec (u t) (u t) :=
          Finset.sum_range_succ _ _
        unfold E
        rw [hpr, ← sub_sub, peel _ _ _ _ _ hp]
        unfold E generators
        abel
      rw [hrec, Matrix.add_apply, Finset.sum_range_succ, ← add_assoc]
      exact (abs_add_le _ _).trans
        (add_le_add (ih (Nat.le_of_succ_le ht)) (hstep t ht i j))
  have hG : (gramPrefix u m).PosSemidef := by
    refine posSemidef_sum _ fun k _ => ?_
    simpa using posSemidef_vecMulVec_self_star (u k)
  refine displacement_repair hA hG (add_nonneg (add_nonneg hb
    (Finset.sum_nonneg (fun k _ => he k))) hc) fun i j => ?_
  have ht := (abs_add_le (E m i j) (generators (u m) (v m) i j)).trans
    (add_le_add (hacc m le_rfl i j) (hend i j))
  simpa [E] using ht

end GramChain

section Fourier

omit [DecidableEq ι] in
/-- A cosine difference kernel is a real rank-at-most-two Gram matrix. -/
theorem cosine_gram (θ : ι → ℝ) :
    (Matrix.of fun i j => Real.cos (θ i - θ j)).PosSemidef := by
  have hcos := posSemidef_vecMulVec_self_star (fun i => Real.cos (θ i))
  have hsin := posSemidef_vecMulVec_self_star (fun i => Real.sin (θ i))
  convert hcos.add hsin using 1
  ext i j
  simp [Real.cos_sub, vecMulVec_apply]

variable {α : Type*} {Y : α → Matrix ι ι ℝ} {a : α → ℝ}

omit [Fintype ι] [DecidableEq ι] in
theorem psd_series {f : α → Matrix ι ι ℝ} {S : Matrix ι ι ℝ}
    (hs : HasSum f S) (hp : ∀ k, (f k).PosSemidef) : S.PosSemidef := by
  apply Matrix.posSemidef_is_closed.mem_of_tendsto hs
  exact Filter.Eventually.of_forall fun s => posSemidef_sum s (fun k _ => hp k)

omit [Fintype ι] [DecidableEq ι] in
theorem series_control (hy : ∀ k, (Y k).PosSemidef) (hd : ∀ k i, Y k i i = 1)
    (ha : Summable fun k => |a k|) :
    Summable fun k => |a k| • Y k := by
  apply Pi.summable.mpr
  intro i
  apply Pi.summable.mpr
  intro j
  refine Summable.of_norm_bounded ha fun k => ?_
  have hm := two_index (hy k) i j
  rw [hd, hd] at hm
  change ‖|a k| * Y k i j‖ ≤ |a k|
  rw [Real.norm_eq_abs, abs_mul, abs_abs]
  exact mul_le_of_le_one_right (abs_nonneg _) (by linarith)

/-- The nonnegative background H costs nothing. The signed series costs
only its absolute coefficient mass, multiplied by the number of nodes. -/
theorem correlated_tail {C H B : Matrix ι ι ℝ} {r : ℝ} (hr : 0 ≤ r)
    (hc : (C + r • (1 : Matrix ι ι ℝ)).PosSemidef) (hh : H.PosSemidef)
    (hy : ∀ k, (Y k).PosSemidef) (hd : ∀ k i, Y k i i = 1)
    (ha : Summable fun k => |a k|) (hs : HasSum (fun k => a k • Y k) B)
    (hM : M.IsHermitian) (hm : M = C + H + B) :
    negTrace hM ≤ Fintype.card ι * (r + ∑' k, |a k|) := by
  let E := ∑' k, |a k| • Y k
  have he : HasSum (fun k => |a k| • Y k) E := (series_control hy hd ha).hasSum
  have hE := psd_series he (fun k => (hy k).smul (abs_nonneg _))
  have hBE : (B + E).PosSemidef := by
    refine psd_series (hs.add he) fun k => ?_
    rw [← add_smul]
    exact (hy k).smul (by linarith [neg_le_abs (a k)])
  have hR := ((PosSemidef.one (n := ι) (R := ℝ)).smul hr).add hE
  have hsum : (M + (r • (1 : Matrix ι ι ℝ) + E)).PosSemidef := by
    rw [hm, show C + H + B + (r • (1 : Matrix ι ι ℝ) + E) =
      C + r • (1 : Matrix ι ι ℝ) + H + (B + E) by abel]
    exact (hc.add hh).add hBE
  have hdiag (i : ι) : E i i = ∑' k, |a k| := by
    have hentry : HasSum (fun k => |a k| * Y k i i) (E i i) :=
      Pi.hasSum.mp (Pi.hasSum.mp he i) i
    simpa [hd] using hentry.tsum_eq.symm
  refine (negTrace_le_repair hM hR hsum).trans ?_
  rw [trace_add, trace_smul, trace_one, smul_eq_mul, mul_comm r, mul_add]
  simp [trace, hdiag]

end Fourier
end ATD
