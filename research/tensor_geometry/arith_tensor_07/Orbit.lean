import Mathlib.Data.Fintype.EquivFin
import Mathlib.Topology.MetricSpace.Pseudo.Basic
import Mathlib.Data.Finset.Lattice.Fold
import Mathlib.Basic.Real.Basic
import Mathlib.Tactic.Linarith
import Mathlib.Tactic.Ring

set_option autoImplicit false
namespace AT07

/-- Equality in the disk support bound pins a nonconstant plane to one point. -/
theorem pinPeak {x y a b r : ℝ} (unit : x^2+y^2=1) (radius : a^2+b^2=r^2)
    (hit : a*x+b*y=r) : a = r*x ∧ b = r*y := by
  have e : (a-r*x)^2+(b-r*y)^2=0 := by
    nlinarith only [radius, congrArg (fun z => r^2*z) unit,
      congrArg (fun z => 2*r*z) hit]
  constructor
  · nlinarith [sq_nonneg (b-r*y)]
  · nlinarith [sq_nonneg (a-r*x)]

/-- Follow a maximum backwards around a free loop. A finite collection of
    nonconstant planes cannot carry this peak along an injective orbit. -/
theorem obstruction {ι : Type} [Finite ι]
    (p : ℕ → ℝ × ℝ) (distinct : Function.Injective p)
    (unit : ∀ n, (p n).1^2+(p n).2^2=1)
    (a b c r : ι → ℝ) (radius : ∀ i, (a i)^2+(b i)^2=(r i)^2)
    (M : ℝ) (ceiling : ∀ i, c i+r i ≤ M)
    (bound : ∀ i n, a i*(p n).1+b i*(p n).2 ≤ r i)
    (base : ∃ i, M ≤ c i+a i*(p 0).1+b i*(p 0).2)
    (inv : ∀ n i, ∃ j, c i+a i*(p n).1+b i*(p n).2 ≤
                         c j+a j*(p (n+1)).1+b j*(p (n+1)).2) :
    ∃ i, M ≤ c i := by
  have reaches : ∀ n, ∃ i, M ≤ c i+a i*(p n).1+b i*(p n).2 := by
    intro n
    induction n with
    | zero => exact base
    | succ n ih =>
      obtain ⟨i,hi⟩ := ih
      obtain ⟨j,hj⟩ := inv n i
      exact ⟨j, hi.trans hj⟩
  choose f h using reaches
  have he : ∀ n, a (f n)*(p n).1 + b (f n)*(p n).2 = r (f n) := by
    intro n
    linarith only [bound (f n) n, ceiling (f n), h n]
  have pin := fun n => pinPeak (unit n) (radius (f n)) (he n)
  by_contra no
  have hn : ∀ n, r (f n) ≠ 0 := by
    intro n hz
    exact no ⟨f n, by linarith only [h n, he n, hz]⟩
  have inj : Function.Injective f := by
    intro m n eq
    have pm := pin m
    rw [eq] at pm
    exact distinct (Prod.ext (mul_left_cancel₀ (hn n) (pm.1.symm.trans (pin n).1))
      (mul_left_cancel₀ (hn n) (pm.2.symm.trans (pin n).2)))
  have : Finite ℕ := Finite.of_injective f inj
  exact not_finite ℕ

/-- Uniform convergence from finite pointwise domination nets, with no cost
    or progress hypothesis on the number of local steps. -/
theorem netTransfer {S : Type} (V : S → ℝ) (L : ℕ → S → ℝ)
    (mono : ∀ s, Monotone (fun n => L n s))
    (nets : ∀ ε : ℝ, 0 < ε → ∃ N : ℕ, ∀ s, ∃ k ≤ N, V s ≤ L k s + ε) :
    ∀ ε : ℝ, 0 < ε → ∃ N : ℕ, ∀ n ≥ N, ∀ s, V s - L n s ≤ ε := by
  intro ε pos
  obtain ⟨N,h⟩ := nets ε pos
  refine ⟨N, fun n hn s => ?_⟩
  obtain ⟨k,hk,hv⟩ := h s
  have hkn : L k s ≤ L n s := mono s (hk.trans hn)
  linarith

/-- The near-optimal set may depend on the accuracy. Only that set of finite
    policies needs a totally bounded effect metric, not a common free-step cap. -/
theorem compactTransfer {S P : Type} [PseudoMetricSpace P]
    (V : S → ℝ) (L : ℕ → S → ℝ) (value : P → S → ℝ) (depth : P → ℕ)
    (mono : ∀ s, Monotone (fun n => L n s))
    (valid : ∀ p s, value p s ≤ L (depth p) s)
    (lip : ∀ p q s, value p s ≤ value q s + dist p q)
    (approx : ∀ ε : ℝ, 0 < ε → ∃ K : Set P, TotallyBounded K ∧
      ∀ s, ∃ p ∈ K, V s ≤ value p s + ε) :
    ∀ ε : ℝ, 0 < ε → ∃ N : ℕ, ∀ n ≥ N, ∀ s, V s - L n s ≤ ε := by
  classical
  apply netTransfer V L mono
  intro ε h
  obtain ⟨K, hK, ha⟩ := approx (ε/2) (half_pos h)
  obtain ⟨t, _, ht, cover⟩ := Metric.finite_approx_of_totallyBounded hK _ (half_pos h)
  refine ⟨ht.toFinset.sup depth, fun s => ?_⟩
  obtain ⟨p,hp,hval⟩ := ha s
  obtain ⟨q,hq⟩ := Set.mem_iUnion.mp (cover hp)
  obtain ⟨mem,hd⟩ := Set.mem_iUnion.mp hq
  have hd' : dist p q < ε/2 := Metric.mem_ball.mp hd
  refine ⟨depth q, Finset.le_sup (f := depth) (ht.mem_toFinset.mpr mem), ?_⟩
  linarith only [hd', hval, lip p q s, valid q s]

/-- On a near-optimal tree a uniform toll per paid edge controls the mass
    removed by the paid-depth cut even with free transitions in between. -/
theorem paidCut (mass cost d k : ℝ) (lo : 0 < d*k)
    (charges : mass*(d*k) ≤ cost) (score : cost ≤ 1) : mass ≤ 1/(d*k) :=
  (le_div_iff₀ lo).mpr (charges.trans score)

end AT07

#print axioms AT07.pinPeak
#print axioms AT07.obstruction
#print axioms AT07.netTransfer
#print axioms AT07.compactTransfer
#print axioms AT07.paidCut
