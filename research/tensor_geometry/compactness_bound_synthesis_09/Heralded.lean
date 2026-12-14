import Lean

namespace CBS09

inductive Reach {V : Type} (edge : V → V → Prop) (t : V) : V → Prop where
  | done : Reach edge t t
  | step {u v : V} : edge u v → Reach edge t v → Reach edge t u

/-- A discarded set closed under the current safe support graph,
and excluding the target, has no safe path to the target. -/
theorem closed_no_target {V : Type} (edge : V → V → Prop)
    (t : V) (bad : V → Prop)
    (ht : ¬ bad t)
    (closed : ∀ {u v : V}, bad u → edge u v → bad v)
    {s : V} (path : Reach edge t s) : ¬ bad s := by
  induction path with
  | done => exact ht
  | step he hp ih =>
    intro hb
    exact ih (closed hb he)

def prefixSum (f : Nat → Int) : Nat → Int
  | 0 => 0
  | n+1 => prefixSum f n + f n

/-- Exact stopped-prefix reward accounting after a common scaling.
The conditional expectation equations are a separate hypothesis. -/
theorem reward_prefix (reward remaining : Nat → Int)
    (h : ∀ k, remaining k = reward k + remaining (k+1)) (n : Nat) :
    prefixSum reward n + remaining n = remaining 0 := by
  induction n with
  | zero => simp [prefixSum]
  | succ n ih =>
    have hn := h n
    simp only [prefixSum]
    omega

theorem reward_sandwich (reward remaining : Nat → Int)
    (h : ∀ k, remaining k = reward k + remaining (k+1))
    (n : Nat) (B : Int) (hz : 0 ≤ remaining n) (hb : remaining n ≤ B) :
    prefixSum reward n ≤ remaining 0 ∧ remaining 0 ≤ prefixSum reward n + B := by
  have he := reward_prefix reward remaining h n
  omega

/-- Denominator-cleared form of iterated block survival. -/
theorem block_scaled (surv : Nat → Nat) (a : Nat)
    (h : ∀ k, surv (k+1) ≤ a * surv k) (n : Nat) :
    surv n ≤ a^n * surv 0 := by
  induction n with
  | zero => simp
  | succ n ih =>
    calc
      surv (n+1) ≤ a * surv n := h n
      _ ≤ a * (a^n * surv 0) := Nat.mul_le_mul_left a ih
      _ = a^(n+1) * surv 0 := by
        rw [Nat.pow_succ]
        ac_rfl

/-- For p=1/8 and q=7/8, multiply the time/area lines by 399*d.
The parallel policy wins exactly when eta=n/d is at most 4/41
(for positive d and nonnegative n). -/
theorem asymmetric_crossover (n d : Int) :
    3599*d + 14396*n ≤ 4047*d + 9804*n ↔ 41*n ≤ 4*d := by
  omega

/-- For p=q=1/2 the parallel policy dominates the serial policy
for all nonnegative time and area prices, after clearing denominator 3. -/
theorem balanced_parallel (n d : Nat) :
    11*d + 44*n ≤ 15*d + 48*n := by
  omega

#print axioms closed_no_target
#print axioms reward_prefix
#print axioms reward_sandwich
#print axioms block_scaled
#print axioms asymmetric_crossover
#print axioms balanced_parallel

end CBS09
