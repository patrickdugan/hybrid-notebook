import History
import Separation

set_option autoImplicit false
open Finset Set
namespace AT05
variable {ι : Type} [Fintype ι] [DecidableEq ι]

/-- U contains the capped attainable vectors. The cost coordinate is shifted
    by the capped infimum. The other coordinates are signed violations.
    Encode the full competitor only after finding the capped price.
    The encoding must realize the pruned history as a capped vector. -/
theorem cappedPrice (U : Set (ι → ℝ)) (c : ι) (conv : Convex ℝ U)
    (lower : ∀ x ∈ U, (∀ i, i ≠ c → x i ≤ 0) → 0 ≤ x c)
    (s x₀ : ι → ℝ) (hx₀ : x₀ ∈ U) (hs : s c = 0)
    (slack : ∀ i, i ≠ c → x₀ i ≤ -s i) (strict : ∀ i, i ≠ c → 0 < s i)
    (C M L : ℝ) (hcost : x₀ c = C - M) (hl : L ≤ M)
    (A d : ℝ) (ha : 0 < A) (hd : 0 ≤ d) (hu : d ≤ A) (k : ℕ)
    (x : ι → ℝ) (feas : ∀ i, i ≠ c → x i ≤ 0)
    (encode : ∀ w : ι → ℝ, w c = 1 → (∀ i, 0 ≤ w i) → ∑ i, w i*s i ≤ C-L →
      ∃ (t : History A d) (b : ℝ), score t = b - ∑ i, w i*x i ∧
        ∃ z ∈ U, score (cut t k) = b - ∑ i, w i*z i) :
    -x c ≤ Stop.gap A d k := by
  obtain ⟨w,hc,hn,h⟩ := slater U c conv lower x₀ hx₀ (fun i hi =>
    lt_of_le_of_lt (slack i hi) (neg_neg_of_pos (strict i hi)))
  have bound := commonBound s w x₀ c C M L hn hc hcost slack hs (h x₀ (subset_closure hx₀)) hl
  obtain ⟨t,b,ht,z,hz,ht'⟩ := encode w hc hn bound
  have p := (truncate ha hd hu t k).2
  rw [ht,ht'] at p
  have hp : ∑ i, w i*x i ≤ ∑ i : ι, if i = c then x c else 0 := by
    apply sum_le_sum
    intro i _
    by_cases hi : i = c
    · simp [hi,hc]
    · simpa [hi] using mul_nonpos_of_nonneg_of_nonpos (hn i) (feas i hi)
  simp at hp
  linarith only [p,hp,h z (subset_closure hz)]

/-- A nonnegative consumption with a zero ceiling eliminates all cheap
    positive-consumption successes from a finite mixture. -/
theorem zeroCeiling {n : Type} [Fintype n] (p q : n → ℝ) (cost : ℝ)
    (hp : ∀ i, 0 ≤ p i) (hq : ∀ i, 0 < q i)
    (budget : ∑ i, p i*q i ≤ 0) (success : 1/2 ≤ cost + ∑ i, p i) :
    1/2 ≤ cost := by
  have he : ∀ i, p i = 0 := by
    intro i
    have h : p i*q i ≤ 0 :=
      le_trans (single_le_sum (f := fun j => p j*q j)
        (fun j _ => mul_nonneg (hp j) (hq j).le) (mem_univ i)) budget
    exact le_antisymm (le_of_mul_le_mul_right (by simpa using h) (hq i)) (hp i)
  simpa [he] using success

/-- Cheap actions with q=1/n force every dual lower bound to be nonpositive. -/
theorem noSupport (a t B : ℝ) (ha : 0 ≤ a)
    (cheap : ∀ n : ℕ, 0 < n → B ≤ -a/2+t/(n : ℝ)) : B ≤ 0 := by
  by_contra! hb
  obtain ⟨n,hn⟩ := exists_nat_gt (max (t/B) 0)
  have hp : (0 : ℝ) < n := lt_of_le_of_lt (le_max_right _ _) hn
  have ht : t/B < n := lt_of_le_of_lt (le_max_left _ _) hn
  have h := cheap n (by exact_mod_cast hp)
  have : t/(n : ℝ) < B := (div_lt_iff₀ hp).mpr (by linarith [(div_lt_iff₀ hb).mp ht])
  linarith

theorem perfectLimit (n : ℝ) (hn : 0 < n) :
    (1/n)*n = 1 ∧ 1-1/n < 1 := by
  exact ⟨div_mul_cancel₀ _ hn.ne', sub_lt_self _ (one_div_pos.mpr hn)⟩

end AT05
#print axioms AT05.cappedPrice
#print axioms AT05.zeroCeiling
#print axioms AT05.noSupport
#print axioms AT05.perfectLimit
