import Std

namespace TGB19

-- Denominator-cleared weighted branch cost: p good, q failed,
-- common prefix a, extra cost z only on success.
theorem prefixLedger (p q a z : Nat) :
    p * (a + z) + q * a = (p + q) * a + p * z := by
  simp only [Nat.mul_add, Nat.add_mul]
  ac_rfl

-- Integer version of min(delta,t*(1-delta)) <= t/(1+t).
-- delta=x/(x+y), t=n/d; multiply by d*(x+y)*(n+d).
theorem balancedWitness (n d x y : Nat) :
    (n+d) * min (d*x) (n*y) <= n*d*(x+y) := by
  calc
    (n+d) * min (d*x) (n*y) =
        n * min (d*x) (n*y) + d * min (d*x) (n*y) := by
          simp only [Nat.add_mul]
    _ <= n*(d*x) + d*(n*y) :=
      Nat.add_le_add (Nat.mul_le_mul_left n (Nat.min_le_left _ _))
        (Nat.mul_le_mul_left d (Nat.min_le_right _ _))
    _ = n*d*(x+y) := by
      simp only [Nat.mul_add]
      ac_rfl

#print axioms prefixLedger
#print axioms balancedWitness
end TGB19
