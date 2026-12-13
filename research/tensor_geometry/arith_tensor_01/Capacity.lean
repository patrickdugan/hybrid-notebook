import Mathlib.LinearAlgebra.Dimension.LinearMap
import Mathlib.Analysis.Normed.Group.InfiniteSum
import Mathlib.Topology.Instances.Real.Lemmas
import Mathlib.Algebra.Order.Archimedean.Basic
import Mathlib.Tactic.Linarith
import Mathlib.Tactic.Positivity
import Mathlib.Topology.Algebra.InfiniteSum.Order
import Mathlib.Data.Finset.Lattice.Fold
import Mathlib.Algebra.GCDMonoid.Finset

/- Scalar occupation energies. The index may enumerate any unbounded
   family of positive moduli, including all prime powers. -/
namespace ArithTensor

open Filter Topology

theorem interface {K X V Y : Type} [Field K]
    [AddCommGroup X] [Module K X] [AddCommGroup V] [Module K V]
    [AddCommGroup Y] [Module K Y]
    (A : X →ₗ[K] V) (P : V →ₗ[K] V) (B : V →ₗ[K] Y) :
    (B.comp (P.comp A)).rank ≤ P.rank :=
  (LinearMap.rank_comp_le_right _ _).trans (LinearMap.rank_comp_le_left _ _)

theorem joint (m k n : ℕ) : (m ∣ n ∧ k ∣ n) ↔ Nat.lcm m k ∣ n :=
  Nat.lcm_dvd_iff.symm

theorem tests (q : ℕ → ℕ) (s : Finset ℕ) (n : ℕ) :
    (∀ i ∈ s, q i ∣ n) ↔ s.lcm q ∣ n :=
  Finset.lcm_dvd_iff.symm

noncomputable def penalty (q : ℕ → ℕ) (w : ℕ → ℝ) (n i : ℕ) : ℝ :=
  if q i ∣ n then 0 else w i

noncomputable def energy (q : ℕ → ℕ) (w : ℕ → ℝ) (n : ℕ) : ℝ :=
  ∑' i, penalty q w n i

variable {q : ℕ → ℕ} {w : ℕ → ℝ}

theorem bounds (q : ℕ → ℕ) (hw : ∀ i, 0 < w i) (n i : ℕ) :
    0 ≤ penalty q w n i ∧ penalty q w n i ≤ w i := by
  unfold penalty
  split <;> simp [(hw i).le]

theorem converges (q : ℕ → ℕ) (hw : ∀ i, 0 < w i) (hs : Summable w) (n : ℕ) :
    Summable (penalty q w n) :=
  Summable.of_nonneg_of_le (fun i => (bounds q hw n i).1)
    (fun i => (bounds q hw n i).2) hs

theorem positive (hu : ∀ n, ∃ i, n < q i) (hw : ∀ i, 0 < w i)
    (hs : Summable w) {n : ℕ} (hn : 0 < n) : 0 < energy q w n := by
  obtain ⟨i, hi⟩ := hu n
  have h : ¬ q i ∣ n := fun h => hi.not_ge (Nat.le_of_dvd hn h)
  apply lt_of_lt_of_le _ ((converges q hw hs n).le_tsum i
    (fun j _ => (bounds q hw n j).1))
  simpa [penalty, h] using hw i

theorem vacuum (hu : ∀ n, ∃ i, n < q i) (hw : ∀ i, 0 < w i)
    (hs : Summable w) (n : ℕ) : energy q w n = 0 ↔ n = 0 := by
  constructor
  · exact fun h => Classical.byContradiction fun h' =>
      (positive hu hw hs (Nat.pos_of_ne_zero h')).ne' h
  · rintro rfl
    simp [energy, penalty]

theorem multiples (hq : ∀ i, 0 < q i) (hw : ∀ i, 0 < w i)
    (hs : Summable w) {ε : ℝ} (he : 0 < ε) :
    ∃ D : ℕ, 0 < D ∧ ∀ n : ℕ, D ∣ n → energy q w n < ε := by
  have hlim : Tendsto (fun s : Finset ℕ => ∑ i ∈ s, w i) atTop (𝓝 (∑' i, w i)) :=
    hs.hasSum
  obtain ⟨s, hclose⟩ := (Metric.tendsto_nhds.mp hlim ε he).exists
  rw [Real.dist_eq, abs_lt] at hclose
  refine ⟨s.lcm q, Nat.pos_of_ne_zero (Finset.lcm_ne_zero_iff.mpr
    (fun i _ => (hq i).ne')), ?_⟩
  intro n hn
  have hc := converges q hw hs n
  have hsaved : (∑ i ∈ s, w i) ≤ ∑' i, (w i - penalty q w n i) := by
    calc
      _ = ∑ i ∈ s, (w i - penalty q w n i) := by
        refine Finset.sum_congr rfl ?_
        intro i hi
        simp [penalty, (tests q s n).mpr hn i hi]
      _ ≤ _ := (hs.sub hc).sum_le_tsum s
        (fun i _ => sub_nonneg.mpr (bounds q hw n i).2)
  rw [hs.tsum_sub hc] at hsaved
  unfold energy
  linarith [hclose.1]

theorem lowInfinite (hq : ∀ i, 0 < q i) (hu : ∀ n, ∃ i, n < q i)
    (hw : ∀ i, 0 < w i) (hs : Summable w) {ε : ℝ} (he : 0 < ε) :
    {n : ℕ | 0 < energy q w n ∧ energy q w n < ε}.Infinite := by
  obtain ⟨D, hD, hd⟩ := multiples hq hw hs he
  apply Set.infinite_of_forall_exists_gt
  intro a
  have h : a < D * (a+1) := by
    exact lt_of_lt_of_le (Nat.lt_succ_self a) (Nat.le_mul_of_pos_left _ hD)
  exact ⟨D * (a+1), ⟨positive hu hw hs (lt_of_le_of_lt (Nat.zero_le _) h),
    hd _ (dvd_mul_right _ _)⟩, h⟩

theorem regularized (q : ℕ → ℕ) (hw : ∀ i, 0 < w i) {c : ℝ} (hc : 0 < c)
    (E : ℝ) : {n : ℕ | energy q w n + c * n ≤ E}.Finite := by
  obtain ⟨M, hM⟩ := exists_nat_gt (E/c)
  refine (Set.finite_Iic M).subset ?_
  intro n hn
  have h0 : 0 ≤ energy q w n := tsum_nonneg (fun i => (bounds q hw n i).1)
  change energy q w n + c * n ≤ E at hn
  have h1 : (n : ℝ) ≤ E/c := (le_div_iff₀ hc).mpr (by rw [mul_comm]; linarith)
  change n ≤ M
  exact_mod_cast (h1.trans hM.le : (n : ℝ) ≤ M)

theorem finiteStates {α : Type} (N : α → ℕ)
    (hf : ∀ n, {x | N x = n}.Finite)
    (q : ℕ → ℕ) (hw : ∀ i, 0 < w i) {c : ℝ} (hc : 0 < c) (E : ℝ) :
    {x | energy q w (N x) + c * N x ≤ E}.Finite := by
  refine ((regularized q hw hc E).biUnion (fun n _ => hf n)).subset ?_
  intro x hx
  exact Set.mem_biUnion hx rfl

/-- t is the joint mass of acceptance and the high tail in each sector.
    With t bounded by the original probabilities this gives the conditional
    bound for any positive acceptance p. -/
theorem conditioned (r t : ℕ → ℝ) (hr : ∀ n, 0 ≤ r n) (ht : ∀ n, 0 ≤ t n)
    (htr : ∀ n, t n ≤ r n) (hs : Summable t) (hm : Summable (fun n => n * r n))
    {K p : ℝ} (hk : 0 < K) (hp : 0 < p)
    (support : ∀ n, t n ≠ 0 → K ≤ n) :
    (∑' n, t n) / p ≤ (∑' n, n * r n) / (p * K) := by
  have h : ∀ n : ℕ, K * t n ≤ n * r n := by
    intro n
    by_cases h0 : t n = 0
    · rw [h0, mul_zero]
      exact mul_nonneg (Nat.cast_nonneg _) (hr n)
    · exact mul_le_mul (support n h0) (htr n) (ht n) (Nat.cast_nonneg _)
  have hsum := (hs.mul_left K).tsum_le_tsum h hm
  rw [tsum_mul_left] at hsum
  rw [mul_comm p K, ← div_div, div_le_div_iff_of_pos_right hp]
  exact (le_div_iff₀ hk).mpr (by rw [mul_comm]; exact hsum)

theorem countWords (d M : ℕ) (hd : 0 < d) :
    ((Finset.range (M+1)).filter (fun n => d ∣ n)).card = M / d + 1 := by
  have h : (Finset.range (M+1)).filter (fun n => d ∣ n) =
      (Finset.range (M/d+1)).image (fun j => j*d) := by
    ext n
    simp only [Finset.mem_filter, Finset.mem_range, Finset.mem_image, Nat.lt_succ_iff]
    constructor
    · rintro ⟨hn, j, rfl⟩
      exact ⟨j, (Nat.le_div_iff_mul_le hd).mpr (by rwa [Nat.mul_comm]), Nat.mul_comm _ _⟩
    · rintro ⟨j, hj, rfl⟩
      exact ⟨(Nat.le_div_iff_mul_le hd).mp hj, dvd_mul_left _ _⟩
  rw [h, Finset.card_image_of_injective _ (fun _ _ he => Nat.eq_of_mul_eq_mul_right hd he),
    Finset.card_range]

theorem transfer {ι : Type} (s : Finset ι) (p f cap err : ι → ℝ)
    (hp : ∀ i ∈ s, 0 ≤ p i)
    (h : ∀ i ∈ s, f i ≤ cap i + err i)
    {γ ε : ℝ} (hg : 0 < γ)
    (reject : γ * (1 - ∑ i ∈ s, p i * f i) ≤ ε) :
    1 - ε / γ - ∑ i ∈ s, p i * err i ≤ ∑ i ∈ s, p i * cap i := by
  have hh := Finset.sum_le_sum (s := s) (fun i hi =>
    mul_le_mul_of_nonneg_left (h i hi) (hp i hi))
  simp only [mul_add, Finset.sum_add_distrib] at hh
  have hr : 1 - ∑ i ∈ s, p i * f i ≤ ε / γ :=
    (le_div_iff₀ hg).mpr (by rw [mul_comm]; exact reject)
  linarith

/-- Coordinate algebra in the oriented left-invariant orthonormal frame.
    u,v are cos and sin, b denotes cB. Geometric curl and time
    derivative identities are supplied by the differential calculation. -/
theorem maxwell (A u v : ℝ) (h : u^2 + v^2 = 1) :
    (A*u)^2 + (A*v)^2 = A^2 ∧
    (A*v)^2 + (-A*u)^2 = A^2 ∧
    (A*u)*(A*v) + (A*v)*(-A*u) = 0 ∧
    (A*u)*(-A*u) - (A*v)*(A*v) = -A^2 := by
  have hs := congrArg (fun z => A^2*z) h
  change A^2 * (u^2 + v^2) = A^2 * 1 at hs
  refine ⟨?_, ?_, ?_, ?_⟩ <;> linarith

/-- Squared residual grows by at most the tail on the true trajectory.
    Orthogonality is supplied as a Pythagorean identity. -/
theorem projectionStep {V : Type} [NormedAddCommGroup V] (P : V →+ V)
    (orth : ∀ x y : V, ‖(x - P x) + P y‖^2 = ‖x - P x‖^2 + ‖P y‖^2)
    (x y : V) :
    ‖x - P y‖^2 ≤ ‖x - y‖^2 + ‖x - P x‖^2 := by
  have h := orth (x-y) (x-y)
  rw [sub_add_cancel] at h
  have h' := orth x (x-y)
  rw [map_sub, sub_add_sub_cancel, ← map_sub] at h'
  linarith [sq_nonneg ‖(x-y)-P (x-y)‖]

theorem accumulate (e q : ℕ → ℝ) (start : e 0 = 0)
    (step : ∀ k, e (k+1) ≤ e k + q k) (n : ℕ) :
    e n ≤ ∑ j ∈ Finset.range n, q j := by
  induction n with
  | zero => simp [start]
  | succ n ih =>
    rw [Finset.sum_range_succ]
    exact (step n).trans (add_le_add_left ih _)

end ArithTensor

open ArithTensor
#print axioms ArithTensor.interface
#print axioms joint
#print axioms tests
#print axioms bounds
#print axioms converges
#print axioms positive
#print axioms vacuum
#print axioms multiples
#print axioms lowInfinite
#print axioms regularized
#print axioms finiteStates
#print axioms conditioned
#print axioms countWords
#print axioms transfer
#print axioms maxwell
#print axioms projectionStep
#print axioms ArithTensor.accumulate
