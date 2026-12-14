import Network
import Histories

set_option autoImplicit false
noncomputable section
open Matrix Finset AT06
open scoped ComplexOrder
namespace AT07

variable {n s a o h r : Type} [Fintype n] [Fintype o] [Fintype h] [Fintype r]
variable (G : Menu s a n o h)

theorem payMinus (A B : Matrix n n ℂ) (X : Matrix n r ℂ) :
    pay (A-B) X = pay A X - pay B X := by
  simp only [pay, Matrix.sub_mul, trace_sub, Complex.sub_re]

/-- Construct a single matrix implementing this finite strategy on all
    purifications, including different inputs and zero-probability children. -/
theorem effectOfRun (u : s) (X : Matrix n r ℂ) (z : ℝ) (tree : Run G r u X z) :
    ∃ H : Matrix n n ℂ, z = pay H X ∧
      ∀ (m : Type) [Fintype m] (Y : Matrix n m ℂ), Run G m u Y (pay H Y) := by
  induction tree with
  | stop u X A ok =>
    exact ⟨A, rfl, fun _ _ Y => Run.stop u Y A ok⟩
  | step u X b z ok child ih =>
    choose A hA hY using ih
    refine ⟨pull G u b A - G.toll u b, ?_, ?_⟩
    · rw [payMinus, stepPay]
      exact congrArg (fun t => t - pay (G.toll u b) X) (sum_congr rfl fun i _ => hA i)
    · intro m _ Y
      rw [payMinus, stepPay]
      apply Run.step _ _ _ _ ok
      intro i
      apply hY

/-- No finite or countable cardinality assumption on the witness index.
    Any parent choice may depend on all *visible* child choices. -/
theorem supportBound {ι : Type} (H : s → ι → Matrix n n ℂ)
    (exit : ∀ u A, G.stop u A → ∃ i, (H u i - A).PosSemidef)
    (step : ∀ u b, G.allowed u b → ∀ c : o → ι, ∃ i,
      (H u i - (pull G u b (fun l => H (G.next u b l) (c l)) - G.toll u b)).PosSemidef)
    (u : s) (X : Matrix n r ℂ) (z : ℝ) (tree : Run G r u X z) :
    ∃ i, z ≤ pay (H u i) X := by
  induction tree with
  | stop u X A ok =>
    obtain ⟨i,hi⟩ := exit u A ok
    exact ⟨i,payMono _ _ _ hi⟩
  | step u X b z ok child ih =>
    choose c hc using ih
    obtain ⟨i,hi⟩ := step u b ok c
    have t := payMono _ _ X hi
    rw [payMinus, stepPay] at t
    exact ⟨i,(sub_le_sub (sum_le_sum fun l _ => hc l) le_rfl).trans t⟩

variable {k : Type} [Fintype k]

/-- Orient a fixed-record inequality by one common transported test.
    Different hidden Bob rows may use different tests. -/
theorem sameFrame (Z T : k → Matrix r r ℂ) (F : Matrix r r ℂ)
    (agree : ∀ i, T i = F) :
    ∑ i, (trace (T i * Z i)).re = (trace (F * ∑ i, Z i)).re := by
  simp only [agree, Matrix.mul_sum, trace_sum, Complex.re_sum]

/-- A transport step with triangular rows in their respective frames.
    Zero padding makes every frame the same size. -/
theorem transport [LinearOrder n]
    (K : k → Matrix n n ℂ) (v : n → ℝ) (t : ℝ)
    (mono : Monotone v) (upper : ∀ i j l, j < l → K i l j = 0)
    (norm : ∑ i, (K i)ᴴ * K i = 1) :
    (AT05.mask v t - ∑ i, (K i)ᴴ * AT05.mask v t * K i).PosSemidef := by
  apply AT05.localFlag univ K (fun _ => AT05.mask v t) (AT05.mask v t)
    (AT05.maskH v t) (AT05.maskI v t) norm
  · exact fun _ _ => AT05.maskH v t
  · exact fun _ _ => AT05.maskI v t
  · intro i _
    exact AT05.threshold (K i) id (upper i) v v mono (fun _ => le_rfl) t

end AT07

#print axioms AT07.payMinus
#print axioms AT07.effectOfRun
#print axioms AT07.supportBound
#print axioms AT07.sameFrame
#print axioms AT07.transport
