import StoppedChannel
import CyclicMixture

/-! Construct the sharp stopped-time upper frontier in the abstract storage
model. All endpoint work is uncharged; the immediate arm has duration zero.
This module uses a finite mixture of actual Kraus maps, not just a scalar LP. -/
open scoped BigOperators
namespace StoppedAttain
noncomputable section
open MemoryFrontier StoppedChannel

theorem frontier_nonneg (D : ℝ) (k K : ℕ) (L T eps : ℝ) :
    0 ≤ stoppedFrontier D k K L T eps := by
  unfold stoppedFrontier
  split <;> exact le_max_left _ _

/-- Interpolation on an active affine support. Cost is computed in
unnormalized fidelity units D*F. -/
theorem active_chord (D L T eps z a s : ℝ) (lo hi : ℕ) (hs : 0 < s)
    (hlo : cap D lo = a+s*lo) (hhi : cap D hi = a+s*hi)
    (hlt : cap D lo < cap D hi)
    (hzlo : cap D lo ≤ z) (hzhi : z ≤ cap D hi)
    (hzL : z*L = D*L-D*T*eps) :
    ∃ t : ℝ, 0 ≤ t ∧ t ≤ 1 ∧
      (1-t)*cap D lo+t*cap D hi = z ∧
      L*((1-t)*(lo:ℝ)+t*hi) = ((D-a)*L-D*T*eps)/s := by
  let t := (z-cap D lo)/(cap D hi-cap D lo)
  have ht : 0 ≤ t ∧ t ≤ 1 ∧ (1-t)*cap D lo+t*cap D hi=z :=
    mix_interpolation _ _ _ hlt hzlo hzhi
  refine ⟨t,ht.1,ht.2.1,ht.2.2,?_⟩
  have hline : z = a+s*((1-t)*(lo:ℝ)+t*hi) := by
    rw [← ht.2.2,hlo,hhi]
    ring
  apply (eq_div_iff (ne_of_gt hs)).2
  calc
    L*((1-t)*(lo:ℝ)+t*hi)*s = (z-a)*L := by rw [hline]; ring
    _ = (D-a)*L-D*T*eps := by linarith

/-- At most two live memory levels suffice for the stopped frontier. -/
theorem choose_live_chord (D L T eps : ℝ) (k K : ℕ)
    (hD : 1 < D) (hL : 0 < L) (hT : 0 ≤ T) (heps : 0 ≤ eps)
    (hk : 0 < k) (hK : K=k ∨ K=k+1)
    (hfloor : (2:ℝ)^k ≤ D) (hceil : D ≤ (2:ℝ)^K)
    (hminimal : K=k+1 → (2:ℝ)^k < D) :
    ∃ (lo hi : ℕ) (t : ℝ), 0 ≤ t ∧ t ≤ 1 ∧
      (1-t)*cap D lo+t*cap D hi = max 1 (D-D*T*eps/L) ∧
      L*((1-t)*(lo:ℝ)+t*hi) ≤ stoppedFrontier D k K L T eps := by
  let z := max 1 (D-D*T*eps/L)
  have h0 : cap D 0 = 1 := by simp [cap,min_eq_right hD.le]
  have hkcap : cap D k = (2:ℝ)^k := min_eq_right hfloor
  have hKcap : cap D K = D := min_eq_left hceil
  have hzlo : 1 ≤ z := le_max_left _ _
  have hzhi : z ≤ D := by
    apply max_le hD.le
    exact sub_le_self _ (div_nonneg (mul_nonneg (mul_nonneg (by linarith) hT) heps) hL.le)
  by_cases hz : z = 1
  · refine ⟨0,0,0,by norm_num,by norm_num,?_,?_⟩
    · change (1-0)*cap D 0+0*cap D 0=z
      simp [h0,hz]
    · simpa using frontier_nonneg D k K L T eps
  have hzt : 1 < z := lt_of_le_of_ne hzlo (fun e => hz e.symm)
  have hzEq : z = D-D*T*eps/L := by
    have he : 1 ≤ D-D*T*eps/L := by
      by_contra! hh
      exact hz (max_eq_left hh.le)
    exact max_eq_right he
  have hzL : z*L = D*L-D*T*eps := by
    rw [hzEq,sub_mul,div_mul_cancel₀ _ (ne_of_gt hL)]
  have hKpos : 0 < K := by omega
  have hKr : (0:ℝ) < K := by exact_mod_cast hKpos
  by_cases hs : slope k ≤ (D-1)/K
  · let s := (D-1)/(K:ℝ)
    have hspos : 0 < s := div_pos (by linarith) hKr
    have hmul : s*K = D-1 := by
      dsimp [s]
      exact div_mul_cancel₀ _ (ne_of_gt hKr)
    have hlo : cap D 0 = 1+s*(0:ℕ) := by simp [h0]
    have hhi : cap D K = 1+s*K := by rw [hKcap,hmul]; ring
    obtain ⟨t,ht0,ht1,htz,hta⟩ := active_chord D L T eps z 1 s 0 K hspos
      hlo hhi (by rw [h0,hKcap]; exact hD)
      (by rw [h0]; exact hzlo) (by rw [hKcap]; exact hzhi) hzL
    refine ⟨0,K,t,ht0,ht1,htz,?_⟩
    rw [hta,stoppedFrontier,if_pos hs]
    exact le_max_right _ _
  · have hKsucc : K=k+1 := by
      rcases hK with he|he
      · exfalso
        have hEq : D=(2:ℝ)^k := le_antisymm (by simpa only [he] using hceil) hfloor
        apply hs
        rw [he,hEq,MemoryFrontier.slope]
      · exact he
    have hdelta : 0 < D-(2:ℝ)^k := sub_pos.mpr (hminimal hKsucc)
    have hsk : slope k*k = (2:ℝ)^k-1 := slope_mul k hk
    have hsl : D-(2:ℝ)^k ≤ slope k := by
      have hh := (div_lt_iff₀ hKr).mp (lt_of_not_ge hs)
      rw [hKsucc,Nat.cast_succ] at hh
      nlinarith
    have hspos := hdelta.trans_le hsl
    have hp : (1:ℝ)<2^k := by
      have hkr : (0:ℝ)<k := by exact_mod_cast hk
      nlinarith [mul_pos hspos hkr]
    by_cases hzmid : z ≤ (2:ℝ)^k
    · have hlo : cap D 0 = 1+slope k*(0:ℕ) := by simp [h0]
      have hhi : cap D k = 1+slope k*k := by rw [hkcap,hsk]; ring
      obtain ⟨t,ht0,ht1,htz,hta⟩ := active_chord D L T eps z 1 (slope k) 0 k
        hspos hlo hhi (by rw [h0,hkcap]; exact hp)
        (by rw [h0]; exact hzlo) (by rw [hkcap]; exact hzmid) hzL
      refine ⟨0,k,t,ht0,ht1,htz,?_⟩
      rw [hta,stoppedFrontier,if_neg hs]
      exact (le_max_left _ _).trans (le_max_right _ _)
    · let delta := D-(2:ℝ)^k
      let a := (2:ℝ)^k-delta*k
      have hlo : cap D k = a+delta*k := by rw [hkcap]; dsimp [a]; ring
      have hhi : cap D K = a+delta*K := by
        rw [hKcap,hKsucc,Nat.cast_succ]
        dsimp [a,delta]
        ring
      obtain ⟨t,ht0,ht1,htz,hta⟩ := active_chord D L T eps z a delta k K
        hdelta hlo hhi (by rw [hkcap,hKcap]; exact hminimal hKsucc)
        (by rw [hkcap]; exact le_of_not_ge hzmid) (by rw [hKcap]; exact hzhi) hzL
      refine ⟨k,K,t,ht0,ht1,htz,?_⟩
      rw [hta,stoppedFrontier,if_neg hs]
      have he : D-a = D-(2:ℝ)^k+delta*k := by dsimp [a]; ring
      rw [he]
      exact (le_max_right _ _).trans (le_max_right _ _)

/-- Three arms: immediate exact output, and two live levels held for T. -/
theorem three_arm_moments (D T r t : ℝ) (K lo hi : ℕ)
    (hr0 : 0 ≤ r) (hr1 : r ≤ 1) (ht0 : 0 ≤ t) (ht1 : t ≤ 1)
    (hT : 0 ≤ T) (hcap : cap D K = D) :
    ∃ (w : Fin 3 → ℝ) (m : Fin 3 → ℕ) (tau : Fin 3 → ℝ),
      (∀ i, 0 ≤ w i) ∧ (∑ i,w i)=1 ∧
      (∀ i, 0 ≤ tau i ∧ tau i ≤ T) ∧
      (∑ i,w i*tau i)=r*T ∧
      (∑ i,w i*cap D (m i))=(1-r)*D+r*((1-t)*cap D lo+t*cap D hi) ∧
      (∑ i,w i*tau i*(m i:ℝ))=r*T*((1-t)*(lo:ℝ)+t*hi) := by
  let w : Fin 3 → ℝ := ![1-r,r*(1-t),r*t]
  let m : Fin 3 → ℕ := ![K,lo,hi]
  let tau : Fin 3 → ℝ := ![0,T,T]
  refine ⟨w,m,tau,?_,?_,?_,?_,?_,?_⟩
  · intro i
    fin_cases i
    · exact sub_nonneg.mpr hr1
    · exact mul_nonneg hr0 (sub_nonneg.mpr ht1)
    · exact mul_nonneg hr0 ht0
  · simp [w,Fin.sum_univ_succ]
    ring
  · intro i
    fin_cases i <;> simp [tau,hT]
  · simp [w,tau,Fin.sum_univ_succ]
    ring
  · simp [w,m,Fin.sum_univ_succ,hcap]
    ring
  · simp [w,m,tau,Fin.sum_univ_succ]
    ring

theorem scalar_stopped_attain (D L T eps : ℝ) (k K : ℕ)
    (hD : 1 < D) (hL0 : 0 ≤ L) (hLT : L ≤ T) (heps : 0 ≤ eps)
    (hk : 0 < k) (hK : K=k ∨ K=k+1)
    (hfloor : (2:ℝ)^k ≤ D) (hceil : D ≤ (2:ℝ)^K)
    (hminimal : K=k+1 → (2:ℝ)^k < D) :
    ∃ (w : Fin 3 → ℝ) (m : Fin 3 → ℕ) (tau : Fin 3 → ℝ),
      (∀ i, 0 ≤ w i) ∧ (∑ i,w i)=1 ∧
      (∀ i, 0 ≤ tau i ∧ tau i ≤ T) ∧
      (∑ i,w i*tau i)=L ∧
      D*(1-eps) ≤ ∑ i,w i*cap D (m i) ∧
      (∑ i,w i*tau i*(m i:ℝ)) ≤ stoppedFrontier D k K L T eps := by
  have hT := hL0.trans hLT
  have hcap : cap D K = D := min_eq_left hceil
  by_cases hL : L=0
  · obtain ⟨w,m,tau,hw,hn,ht,htime,hfid,harea⟩ :=
      three_arm_moments D T 0 0 K 0 0 (by norm_num) (by norm_num)
        (by norm_num) (by norm_num) hT hcap
    refine ⟨w,m,tau,hw,hn,ht,?_,?_,?_⟩
    · simpa [hL] using htime
    · rw [hfid]
      simp only [sub_zero,one_mul,zero_mul,add_zero]
      nlinarith [mul_nonneg (by linarith : 0 ≤ D) heps]
    · rw [harea]
      simp only [zero_mul]
      exact frontier_nonneg D k K L T eps
  have hL' : 0 < L := lt_of_le_of_ne hL0 (fun e => hL e.symm)
  have hT' : 0 < T := hL'.trans_le hLT
  let r := L/T
  have hr0 : 0 ≤ r := div_nonneg hL0 hT
  have hr1 : r ≤ 1 := (div_le_one hT').2 hLT
  have hrt : r*T=L := div_mul_cancel₀ _ (ne_of_gt hT')
  obtain ⟨lo,hi,t,ht0,ht1,htz,hta⟩ :=
    choose_live_chord D L T eps k K hD hL' hT heps hk hK hfloor hceil hminimal
  obtain ⟨w,m,tau,hw,hn,ht,htime,hfid,harea⟩ :=
    three_arm_moments D T r t K lo hi hr0 hr1 ht0 ht1 hT hcap
  refine ⟨w,m,tau,hw,hn,ht,htime.trans hrt,?_,?_⟩
  · rw [hfid,htz]
    have hh : (1-r)*D+r*(D-D*T*eps/L)=D*(1-eps) := by
      dsimp [r]
      field_simp
      ; ring
    rw [← hh]
    have hh' := mul_le_mul_of_nonneg_left
      (le_max_right (1:ℝ) (D-D*T*eps/L)) hr0
    linarith
  · rw [harea,hrt]
    exact hta

/-- Actual Kraus witnesses for the sharp abstract stopped-time upper bound.
The returned history-dependent memory and duration are arm-constant;
each history factors through its stated memory at every live cut. -/
theorem quantum_stopped_attain (D : ℕ) [NeZero D] {Y : Type*}
    [NormedAddCommGroup Y] [InnerProductSpace ℂ Y]
    (U : CyclicInstrument.V (ZMod D) →ₗᵢ[ℂ] Y)
    (L T eps : ℝ) (k K : ℕ) (hD : 1 < D) (hL0 : 0 ≤ L)
    (hLT : L ≤ T) (heps : 0 ≤ eps)
    (hk : 0 < k) (hK : K=k ∨ K=k+1)
    (hfloor : (2:ℝ)^k ≤ D) (hceil : (D:ℝ) ≤ (2:ℝ)^K)
    (hminimal : K=k+1 → (2:ℝ)^k < D) :
    ∃ (C : Fin 3 × ZMod D → CyclicInstrument.V (ZMod D) →ₗ[ℂ] Y)
      (m : Fin 3 → ℕ) (tau : Fin 3 → ℝ),
      (∀ v, ∑ j, ‖C j v‖^2 = ‖v‖^2) ∧
      (∀ j, ∃ (A : CyclicInstrument.V (ZMod D) →ₗ[ℂ] CyclicInstrument.V (Fin (2^(m j.1))))
        (B : CyclicInstrument.V (Fin (2^(m j.1))) →ₗ[ℂ] Y), C j = B.comp A) ∧
      (∀ i, 0 ≤ tau i ∧ tau i ≤ T) ∧
      StoppingMemory.mean (MemoryFidelity.mass (EuclideanSpace.basisFun (ZMod D) ℂ) C)
        (fun j => tau j.1) = L ∧
      1-eps ≤ MemoryFidelity.fidelity (EuclideanSpace.basisFun (ZMod D) ℂ) U C ∧
      StoppingMemory.mean (MemoryFidelity.mass (EuclideanSpace.basisFun (ZMod D) ℂ) C)
        (fun j => tau j.1*(m j.1:ℝ)) ≤ stoppedFrontier D k K L T eps := by
  have hDr : (1:ℝ)<D := by exact_mod_cast hD
  obtain ⟨w,m,tau,hw,hn,ht,htime,hfid,harea⟩ :=
    scalar_stopped_attain D L T eps k K hDr hL0 hLT heps hk hK hfloor hceil hminimal
  obtain ⟨C,hTP,hfac,hF,hcost⟩ := CyclicMixture.cap_mixture_attain D w hw hn m U
  refine ⟨C,m,tau,hTP,hfac,ht,?_,?_,?_⟩
  · rw [hcost tau]
    exact htime
  · rw [hF]
    simp only [Nat.cast_min,Nat.cast_pow,Nat.cast_ofNat] 
    have hD0 : (0:ℝ)<D := by linarith
    have hh : (∑ j : Fin 3, (D:ℝ)*(w j*(min (D:ℝ) ((2:ℝ)^(m j))/(D:ℝ)))) =
        ∑ j : Fin 3, w j*cap D (m j) := by
      apply Finset.sum_congr rfl
      intro j _
      unfold cap
      field_simp
    by_contra! hn
    have hlt := mul_lt_mul_of_pos_left hn hD0
    rw [Finset.mul_sum,hh] at hlt
    exact (not_lt_of_ge hfid) hlt
  · rw [hcost (fun j => tau j*(m j:ℝ))]
    simpa only [mul_assoc] using harea

end
end StoppedAttain

#print axioms StoppedAttain.frontier_nonneg
#print axioms StoppedAttain.active_chord
#print axioms StoppedAttain.choose_live_chord
#print axioms StoppedAttain.three_arm_moments
#print axioms StoppedAttain.scalar_stopped_attain
#print axioms StoppedAttain.quantum_stopped_attain
