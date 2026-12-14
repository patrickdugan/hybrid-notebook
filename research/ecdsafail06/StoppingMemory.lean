import Mathlib.MeasureTheory.Integral.Bochner.Basic
import Mathlib.MeasureTheory.Function.L1Space.Integrable
import Mathlib.Tactic

/-! Stopping-time transfer of affine memory/fidelity supports.
Finite refined histories; continuous within-history integration is also
covered under explicit finite-measure and integrability hypotheses. The
no-bypass rank/fidelity premise is supplied as a pointwise support bound. -/

open scoped BigOperators
open MeasureTheory

namespace StoppingMemory
noncomputable section

variable {H : Type*} [Fintype H]

def mean (p x : H → ℝ) : ℝ := ∑ h, p h * x h

theorem mean_mono (p : H → ℝ) (hp : ∀ h, 0 ≤ p h)
    (x y : H → ℝ) (hxy : ∀ h, x h ≤ y h) : mean p x ≤ mean p y := by
  exact Finset.sum_le_sum (fun h _ => mul_le_mul_of_nonneg_left (hxy h) (hp h))

theorem mean_sub (p x y : H → ℝ) :
    mean p (fun h => x h - y h) = mean p x - mean p y := by
  simp only [mean, mul_sub, Finset.sum_sub_distrib]

theorem mean_const_mul (p x : H → ℝ) (c : ℝ) :
    mean p (fun h => c * x h) = c * mean p x := by
  unfold mean
  rw [Finset.mul_sum]
  apply Finset.sum_congr rfl
  intro h _
  ring

theorem mean_one (p : H → ℝ) (hn : ∑ h, p h = 1) :
    mean p (fun _ => 1) = 1 := by
  simpa only [mean, mul_one] using hn

theorem deficit_bound (p f : H → ℝ) (eps : ℝ)
    (hn : ∑ h, p h = 1) (hF : 1-eps ≤ mean p f) :
    mean p (fun h => 1-f h) ≤ eps := by
  rw [mean_sub, mean_one p hn]
  linarith

/-- Transfer one affine cap support from live cuts to mean area.
No independence of history, duration, or fidelity is assumed. -/
theorem stopped_affine_bound (p f tau area : H → ℝ)
    (D T eps a s : ℝ) (hD : 0 ≤ D) (hT : 0 ≤ T)
    (hp : ∀ h, 0 ≤ p h) (hn : ∑ h, p h = 1)
    (hf : ∀ h, f h ≤ 1) (ht : ∀ h, tau h ≤ T)
    (hF : 1-eps ≤ mean p f)
    (hcut : ∀ h, (D*f h-a)*tau h ≤ s*area h) :
    (D-a)*mean p tau-D*T*eps ≤ s*mean p area := by
  have hpoint : ∀ h, (D-a)*tau h-D*T*(1-f h) ≤ s*area h := by
    intro h
    have hz := mul_nonneg hD
      (mul_nonneg (sub_nonneg.mpr (ht h)) (sub_nonneg.mpr (hf h)))
    have hc := hcut h
    nlinarith
  have h := mean_mono p hp _ _ hpoint
  rw [mean_sub, mean_const_mul, mean_const_mul, mean_const_mul] at h
  have hdef := deficit_bound p f eps hn hF
  have hloss := mul_le_mul_of_nonneg_left hdef (mul_nonneg hD hT)
  linarith

/-- Dividing a positive support slope gives a nonnegative lower bound. -/
theorem stopped_cost_bound (p f tau area : H → ℝ)
    (D T eps a s : ℝ) (hD : 0 ≤ D) (hT : 0 ≤ T) (hs : 0 < s)
    (hp : ∀ h, 0 ≤ p h) (hn : ∑ h, p h = 1)
    (hf : ∀ h, f h ≤ 1) (ht : ∀ h, tau h ≤ T)
    (ha : ∀ h, 0 ≤ area h) (hF : 1-eps ≤ mean p f)
    (hcut : ∀ h, (D*f h-a)*tau h ≤ s*area h) :
    max 0 (((D-a)*mean p tau-D*T*eps)/s) ≤ mean p area := by
  apply max_le
  · exact Finset.sum_nonneg (fun h _ => mul_nonneg (hp h) (ha h))
  · apply (div_le_iff₀ hs).2
    have h := stopped_affine_bound p f tau area D T eps a s hD hT hp hn hf ht hF hcut
    linarith [mul_comm s (mean p area)]

omit [Fintype H] in
/-- Arbitrary finite time partitions with a separate partition per history. -/
theorem finite_live_cut {I : Type*} [Fintype I]
    (dt m : H → I → ℝ) (f : H → ℝ) (D a s : ℝ)
    (hdt : ∀ h t, 0 ≤ dt h t)
    (hlocal : ∀ h t, 0 < dt h t → D*f h ≤ a+s*m h t) (h : H) :
    (D*f h-a)*(∑ t, dt h t) ≤ s*(∑ t, dt h t*m h t) := by
  rw [Finset.mul_sum, Finset.mul_sum]
  apply Finset.sum_le_sum
  intro t _
  by_cases ht : dt h t = 0
  · simp [ht]
  · have hp := lt_of_le_of_ne (hdt h t) (fun e => ht e.symm)
    have hh : D*f h-a ≤ s*m h t := by linarith [hlocal h t hp]
    have hmul := mul_le_mul_of_nonneg_right hh (hdt h t)
    calc
      (D*f h-a)*dt h t ≤ (s*m h t)*dt h t := hmul
      _ = s*(dt h t*m h t) := by ring

/-- One history, arbitrary finite measure on its live interval. Using the
restricted live-time measure avoids charging time after stopping. -/
theorem integral_live_cut {I : Type*} [MeasurableSpace I]
    (mu : Measure I) [IsFiniteMeasure mu] (m : I → ℝ)
    (hm : Integrable m mu) (D f a s : ℝ)
    (hlocal : ∀ᵐ t ∂mu, D*f ≤ a+s*m t) :
    (D*f-a)*mu.real Set.univ ≤ s*(∫ t, m t ∂mu) := by
  have hc : Integrable (fun _ : I => D*f-a) mu := integrable_const _
  have hs : Integrable (fun t => s*m t) mu := hm.const_mul s
  have hle : (fun _ : I => D*f-a) ≤ᵐ[mu] (fun t => s*m t) := by
    filter_upwards [hlocal] with t ht
    linarith
  have h := integral_mono_ae hc hs hle
  rw [integral_const, integral_const_mul] at h
  simpa only [smul_eq_mul, mul_comm (mu.real Set.univ) (D*f-a)] using h

/-- Continuous-time bound: finite refined histories, each with its own
finite live-time measure. The measure masses are durations. -/
theorem integral_stopped_cost {I : Type*} [MeasurableSpace I]
    (mu : H → Measure I) [∀ h, IsFiniteMeasure (mu h)]
    (p f : H → ℝ) (m : H → I → ℝ) (D T eps a s : ℝ)
    (hD : 0 ≤ D) (hT : 0 ≤ T) (hs : 0 < s)
    (hp : ∀ h, 0 ≤ p h) (hn : ∑ h, p h = 1)
    (hf : ∀ h, f h ≤ 1) (ht : ∀ h, (mu h).real Set.univ ≤ T)
    (hm : ∀ h, Integrable (m h) (mu h))
    (hm0 : ∀ h, 0 ≤ᵐ[mu h] m h)
    (hF : 1-eps ≤ mean p f)
    (hlocal : ∀ h, ∀ᵐ t ∂mu h, D*f h ≤ a+s*m h t) :
    max 0 (((D-a)*mean p (fun h => (mu h).real Set.univ)-D*T*eps)/s) ≤
      mean p (fun h => ∫ t, m h t ∂mu h) := by
  apply stopped_cost_bound p f _ _ D T eps a s hD hT hs hp hn hf ht
  · intro h
    exact integral_nonneg_of_ae (hm0 h)
  · exact hF
  · intro h
    exact integral_live_cut (mu h) (m h) (hm h) D (f h) a s (hlocal h)

/-- Exact fidelity needs no bounded-duration hypothesis: if every
positive-mass branch has a per-history exact memory floor, it sums. -/
theorem exact_time_floor (p tau area : H → ℝ) (k : ℝ)
    (hp : ∀ h, 0 ≤ p h)
    (hfloor : ∀ h, 0 < p h → k*tau h ≤ area h) :
    k*mean p tau ≤ mean p area := by
  rw [← mean_const_mul]
  unfold mean
  apply Finset.sum_le_sum
  intro h _
  by_cases hz : p h = 0
  · simp [hz]
  · exact mul_le_mul_of_nonneg_left
      (hfloor h (lt_of_le_of_ne (hp h) (fun e => hz e.symm))) (hp h)

end
end StoppingMemory

#print axioms StoppingMemory.mean
#print axioms StoppingMemory.mean_mono
#print axioms StoppingMemory.mean_sub
#print axioms StoppingMemory.mean_const_mul
#print axioms StoppingMemory.mean_one
#print axioms StoppingMemory.deficit_bound
#print axioms StoppingMemory.stopped_affine_bound
#print axioms StoppingMemory.stopped_cost_bound
#print axioms StoppingMemory.finite_live_cut
#print axioms StoppingMemory.integral_live_cut
#print axioms StoppingMemory.integral_stopped_cost
#print axioms StoppingMemory.exact_time_floor
