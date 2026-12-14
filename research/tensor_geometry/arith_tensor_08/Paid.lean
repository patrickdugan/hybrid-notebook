import Pruning
import Mathlib.Tactic.Linarith

set_option autoImplicit false
noncomputable section
open AT07
open Finset hiding val
namespace AT08

variable {A T O S : Type} [Fintype O] (G : Law A T O S)

def within : Plan A T O → ℕ → Prop
  | .exit _, _ => True
  | .act a p, k => (G.paid a = true → 0 < k) ∧
      ∀ i, within (p i) (if G.paid a then k-1 else k)

theorem backup (a : A) (p : O → Plan A T O) (s : S) :
    val G (.act a p) s = avg G a s (fun i => val G (p i) (G.next a s i)) - G.cost a s := by
  simp only [val, reward, spent, avg, mul_sub,sum_sub_distrib]
  ring

theorem averageAffine (a : A) (s : S) (x y : O → ℝ) (t : ℝ)
    (h : ∀ i, x i ≤ (1-t)*y i+t) :
    avg G a s x ≤ (1-t)*avg G a s y + t := by
  have k := sum_le_sum (s := univ) (fun i _ =>
    mul_le_mul_of_nonneg_left (h i) (G.pos a s i))
  simp only [mul_add, mul_left_comm (G.prob a s _) (1-t), sum_add_distrib,
    ← mul_sum, ← sum_mul, G.norm, one_mul] at k
  exact k

/-- A retained paid action, with a legal optional abort after averaging. -/
theorem payStep (t d c v w : ℝ) (ht : 0 ≤ t) (hd : 0 ≤ d)
    (hc : d ≤ c) (h : v ≤ (1-t)*w+t) (small : t ≤ 1) :
    v-c ≤ (1-t*(1-d))*max 0 (w-c) + t*(1-d) := by
  have a := mul_le_mul_of_nonneg_left (le_max_right (0:ℝ) (w-c)) (sub_nonneg.mpr small)
  have b := mul_nonneg (mul_nonneg ht hd) (le_max_left (0:ℝ) (w-c))
  have e := mul_le_mul_of_nonneg_left hc ht
  linarith

theorem capped (small : G.d ≤ 1) (p : Plan A T O) (s : S) (k : ℕ) :
    ∃ q : Plan A T O, within G q k ∧ 0 ≤ val G q s ∧
        val G p s ≤ (1-(1-G.d)^(k+1))*val G q s + (1-G.d)^(k+1) := by
  have pos : 0 ≤ 1-G.d := sub_nonneg.mpr small
  induction p generalizing k s with
  | exit t =>
    refine ⟨.exit t, trivial, ?_, ?_⟩
    · simpa only [val,reward,spent,sub_zero] using G.lo t s
    · simp only [val,reward,spent,sub_zero]
      have := mul_nonneg (pow_nonneg pos (k+1)) (sub_nonneg.mpr (G.hi t s))
      linarith
  | act a p ih =>
    by_cases cut : G.paid a = true ∧ k = 0
    · obtain ⟨paid,rfl⟩ := cut
      refine ⟨.exit G.abort,trivial,?_,?_⟩
      · simp [val,reward,spent,G.zero]
      · have h := avgLe G a s (fun i => val G (p i) (G.next a s i)) 1 (by
          intro i
          obtain ⟨_,up,lo⟩ := rewardBounds G (p i) (G.next a s i)
          exact (sub_le_self _ lo).trans up)
        rw [backup]
        have c := (G.fee a paid s).1
        have z : val G (.exit G.abort) s = 0 := by simp [val,reward,spent,G.zero]
        rw [z,mul_zero,zero_add,pow_one]
        exact sub_le_sub h c
    let j := if G.paid a then k-1 else k
    choose q hq lo cmp using fun i => ih i (G.next a s i) j
    have valid : within G (.act a q) k := by
      rw [within]
      exact ⟨fun paid => Nat.pos_of_ne_zero fun z => cut ⟨paid,z⟩,hq⟩
    obtain ⟨r,hr,eq⟩ : ∃ r : Plan A T O, within G r k ∧
        val G r s = max 0 (val G (.act a q) s) := by
      by_cases h : 0 ≤ val G (.act a q) s
      · exact ⟨_,valid,(max_eq_right h).symm⟩
      · refine ⟨.exit G.abort,trivial,?_⟩
        rw [max_eq_left (le_of_not_ge h)]
        simp [val,reward,spent,G.zero]
    refine ⟨r,hr,by rw [eq]; exact le_max_left _ _,?_⟩
    have h := averageAffine G a s _ _ _ cmp
    rw [eq,backup,backup]
    cases e : G.paid a with
    | false =>
      have l := leAvg G a s _ 0 lo
      rw [G.free a e s,sub_zero,sub_zero,max_eq_right l]
      simpa [j,e] using h
    | true =>
      have z : k = j+1 := by
        simp only [j,e,↓reduceIte]
        have nz : k ≠ 0 := fun eq => cut ⟨e,eq⟩
        omega
      have r := payStep _ _ _ _ _ (pow_nonneg pos (j+1)) G.gap.le (G.fee _ e s).1
        h (pow_le_one₀ pos (sub_le_self _ G.gap.le))
      rw [show k+1 = (j+1)+1 by omega,pow_succ]
      exact r

theorem sharpCut (small : G.d ≤ 1) (p : Plan A T O) (s : S) (k : ℕ) :
    ∃ q : Plan A T O, within G q k ∧ val G p s - val G q s ≤ (1-G.d)^(k+1) := by
  obtain ⟨q,ok,pos,h⟩ := capped G small p s k
  refine ⟨q,ok,?_⟩
  have := mul_nonneg (pow_nonneg (sub_nonneg.mpr small) (k+1)) pos
  linarith

end AT08

#print axioms AT08.backup
#print axioms AT08.averageAffine
#print axioms AT08.payStep
#print axioms AT08.capped
#print axioms AT08.sharpCut
