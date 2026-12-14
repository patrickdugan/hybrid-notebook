import Mathlib.Basic.Real.Basic
import Mathlib.Algebra.Order.BigOperators.Ring.Finset
import Mathlib.Data.Fintype.BigOperators
import Mathlib.Tactic.FieldSimp
import Mathlib.Tactic.Ring
import Mathlib.Tactic.Linarith

set_option autoImplicit false
noncomputable section
open Finset
namespace AT05

/-- Coefficients can be checked in groups of equal monomials. -/
theorem grouped {I J : Type} [Fintype I] [DecidableEq J]
    (g : I → J) (W C : I → ℝ) (hw : ∀ i, 0 ≤ W i)
    (same : ∀ i j, g i = g j → W i = W j)
    (checked : ∀ i, 0 ≤ ∑ j ∈ univ with g j = g i, C j) :
    0 ≤ ∑ i, W i * C i := by
  rw [← Finset.sum_fiberwise_of_maps_to
     (t := univ.image g) (g := g) (fun i hi => mem_image_of_mem _ hi)]
  apply sum_nonneg
  intro b hb
  obtain ⟨i, _, rfl⟩ := mem_image.mp hb
  refine le_trans (mul_nonneg (hw i) (checked i)) ?_
  rw [Finset.mul_sum]
  exact le_of_eq (sum_congr rfl fun j hj => by rw [same j i (mem_filter.mp hj).2])

variable {I : Type} [Fintype I]
abbrev Four (J : Type) := J × J × J × J
def avg (u x : I → ℝ) := ∑ i, u i * x i
def prod4 (x y z w : I → ℝ) (q : Four I) :=
  x q.1 * y q.2.1 * z q.2.2.1 * w q.2.2.2

theorem expand4 (u x y z w : I → ℝ) :
    ∑ q, prod4 u u u u q * prod4 x y z w q = avg u x * avg u y * avg u z * avg u w := by
  have h : ∀ q : Four I, prod4 u u u u q * prod4 x y z w q =
      (u q.1*x q.1) * ((u q.2.1*y q.2.1) *
        ((u q.2.2.1*z q.2.2.1) * (u q.2.2.2*w q.2.2.2))) := by
    intro q
    unfold prod4
    ring
  simp only [h, Four, Fintype.sum_prod_type, avg, ← Finset.mul_sum, ← Finset.sum_mul]
  ring

def coeff (a : ℝ) (g x y z p q r : I → ℝ) (h : Four I) :=
  prod4 g x y z h - a*(prod4 p (fun _ => 1) y z h +
    prod4 q x (fun _ => 1) z h + prod4 r x y (fun _ => 1) h)

/-- The homogeneous four-factor test used by the reverse qutrit solver.
    The grouping may be any partition on which the weight is constant. -/
theorem quartic {J : Type} [DecidableEq J] (key : Four I → J) (a : ℝ)
    (u g x y z p q r : I → ℝ) (hu : ∀ i, 0 ≤ u i) (mass : ∑ i, u i = 1)
    (hx : 0 < avg u x) (hy : 0 < avg u y) (hz : 0 < avg u z)
    (same : ∀ i j, key i = key j → prod4 u u u u i = prod4 u u u u j)
    (tested : ∀ i, 0 ≤ ∑ j ∈ univ with key j = key i, coeff a g x y z p q r j) :
    a * (avg u p / avg u x + avg u q / avg u y + avg u r / avg u z) ≤ avg u g := by
  have hn : ∀ i, 0 ≤ prod4 u u u u i := fun _ =>
    mul_nonneg (mul_nonneg (mul_nonneg (hu _) (hu _)) (hu _)) (hu _)
  have h := grouped key _ _ hn same tested
  have he : avg u (fun _ => 1) = 1 := by simpa [avg] using mass
  simp only [coeff, mul_sub, mul_left_comm (prod4 u u u u _) a,
    mul_add, sum_sub_distrib, sum_add_distrib, ← Finset.mul_sum, expand4, he, mul_one] at h
  field_simp
  linarith

/-- Arbitrary barycentric coordinates in the parent triangle lie in a child.
    The first three cases correspond to the corners, the last to the centre. -/
theorem children (a b c : ℝ) (ha : 0 ≤ a) (hb : 0 ≤ b) (hc : 0 ≤ c) (hs : a+b+c=1) :
    ∃ x y z : ℝ, 0 ≤ x ∧ 0 ≤ y ∧ 0 ≤ z ∧ x+y+z=1 ∧
      ((a=x+y/2+z/2 ∧ b=y/2 ∧ c=z/2) ∨ (a=x/2 ∧ b=x/2+y+z/2 ∧ c=z/2) ∨
       (a=x/2 ∧ b=y/2 ∧ c=x/2+y/2+z) ∨ (a=x/2+z/2 ∧ b=x/2+y/2 ∧ c=y/2+z/2)) := by
  by_cases h : 1/2 ≤ a
  · refine ⟨2*a-1,2*b,2*c,?_,?_,?_,?_,Or.inl ⟨?_,?_,?_⟩⟩ <;> linarith
  by_cases h' : 1/2 ≤ b
  · refine ⟨2*a,2*b-1,2*c,?_,?_,?_,?_,Or.inr (Or.inl ⟨?_,?_,?_⟩)⟩ <;> linarith
  by_cases h'' : 1/2 ≤ c
  · refine ⟨2*a,2*b,2*c-1,?_,?_,?_,?_,Or.inr (Or.inr (Or.inl ⟨?_,?_,?_⟩))⟩ <;> linarith
  refine ⟨1-2*c,1-2*a,1-2*b,?_,?_,?_,?_,Or.inr (Or.inr (Or.inr ⟨?_,?_,?_⟩))⟩ <;> linarith

theorem seedTriangle (x y z : ℝ) (hx : y ≤ x) (hy : z ≤ y) (hz : 0 ≤ z)
    (hs : x+y+z=1) : ∃ a b c : ℝ, 0 ≤ a ∧ 0 ≤ b ∧ 0 ≤ c ∧ a+b+c=1 ∧
      a+b/2+c/3=x ∧ b/2+c/3=y ∧ c/3=z := by
  refine ⟨x-y,2*(y-z),3*z,?_,?_,?_,?_,?_,?_,?_⟩ <;> linarith

/-- The actual grouping is by multiplicities in a length-four multiset. -/
def group4 (q : Four I) : Multiset I :=
  [q.1, q.2.1, q.2.2.1, q.2.2.2]

omit [Fintype I] in
theorem equalWeights (u : I → ℝ) (q r : Four I) (h : group4 q = group4 r) :
    prod4 u u u u q = prod4 u u u u r := by
  have eq := congrArg (fun s => (Multiset.map u s).prod) h
  simpa [group4, prod4, mul_assoc] using eq

/-- Schur test for an arbitrary overlap smaller than its extremal value. -/
theorem determinant (a g e u v p z : ℝ)
    (bound : 0 ≤ a+g-v) (top : 0 ≤ a+e*(1-p)-p*u-(1-p)*v)
    (endpoint : g^2*p*(1-p) ≤ (a+g*(1-p)-u)*(a+g*p+e-v))
    (hz : 0 ≤ z) (hz' : z ≤ p*(1-p)) :
    (v-u-e)^2 * z * (p*(1-p)) ≤
      (a+e*(1-p)-p*u-(1-p)*v)*((a+g-v)*p*(1-p)+(e*p+(v-u)*(1-p))*z) := by
  have h := mul_nonneg (sub_nonneg.mpr endpoint) hz
  have j := mul_nonneg (mul_nonneg top bound) (sub_nonneg.mpr hz')
  linarith only [h,j]

end AT05
#print axioms AT05.equalWeights
#print axioms AT05.determinant
#print axioms AT05.grouped
#print axioms AT05.expand4
#print axioms AT05.quartic
#print axioms AT05.children
#print axioms AT05.seedTriangle
