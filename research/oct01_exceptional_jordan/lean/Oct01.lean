import Mathlib.Tactic

namespace OCT01

/-- The unscaled operational trace witness vanishes in any associative
ring with an additive, cyclic real-valued trace. The proof uses only the
two possible cyclic words in the expanded product. -/
theorem associative_trace_null {R : Type*} [Ring R]
    (tr : R → ℝ)
    (hadd : ∀ a b : R, tr (a+b) = tr a + tr b)
    (hsub : ∀ a b : R, tr (a-b) = tr a - tr b)
    (hcyc : ∀ a b : R, tr (a*b) = tr (b*a))
    (A B C : R) :
    tr (C * (B * (A * (C * (A*B + B*A) * C) * A) * B -
             A * (B * (C * (A*B + B*A) * C) * B) * A)) = 0 := by
  let x := C*B*A
  let y := C*A*B
  have hleft :
      C * (B * (A * (C * (A*B + B*A) * C) * A) * B) =
        x*(y*y) + (x*x)*y := by
    dsimp [x,y]
    noncomm_ring
  have hright :
      C * (A * (B * (C * (A*B + B*A) * C) * B) * A) =
        (y*y)*x + y*(x*x) := by
    dsimp [x,y]
    noncomm_ring
  rw [mul_sub, hsub, hleft, hright, hadd, hadd, hcyc x (y*y), hcyc (x*x) y]
  ring

end OCT01

#print axioms OCT01.associative_trace_null
