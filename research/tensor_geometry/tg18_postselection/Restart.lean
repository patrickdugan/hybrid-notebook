import Std

namespace TGB18

-- For p successes and q failures per p+q equally weighted outcomes.
-- tailSum d q n = d^(n-1) + q*d^(n-2) + ... + q^(n-1).
def tailSum (d q : Nat) : Nat → Nat
  | 0 => 0
  | n+1 => d^n + q * tailSum d q n

-- Multiplying the expected number of attempts by success probability gives
-- the probability of delivery under a finite cap, after clearing denominators.
theorem finiteRestart (p q n : Nat) :
    p * tailSum (p+q) q n + q^n = (p+q)^n := by
  induction n with
  | zero => simp [tailSum]
  | succ n ih =>
    calc
      p * tailSum (p+q) q (n+1) + q^(n+1) =
          p * (p+q)^n + q * (p * tailSum (p+q) q n + q^n) := by
        simp only [tailSum, Nat.pow_succ, Nat.mul_add]
        ac_rfl
      _ = (p+q)^(n+1) := by
        simp only [ih, Nat.pow_succ, Nat.mul_add]
        ac_rfl

#print axioms finiteRestart
end TGB18
