import Pruning
import Mathlib.Topology.Order.Compact
import Mathlib.Topology.Instances.Real.Lemmas
import Mathlib.Topology.MetricSpace.Pseudo.Pi
import Mathlib.Topology.MetricSpace.Isometry

set_option autoImplicit false
noncomputable section
namespace AT07

variable {A T O S : Type} [Fintype O]
variable (G : Law A T O S)

/-- Supremum over finite strategies with no horizon bound. -/
def optimum (s : S) := sSup (Set.range fun p => val G p s)

def horizon (m : ℕ) (s : S) :=
  sSup ((fun p => val G p s) '' {p : Plan A T O | p.depth ≤ m})

theorem scoresBounded (s : S) (t : Set (Plan A T O)) :
    BddAbove ((fun p => val G p s) '' t) := by
  refine ⟨1, ?_⟩
  rintro _ ⟨p,_,rfl⟩
  exact (sub_le_self _ (rewardBounds G p s).2.2).trans (rewardBounds G p s).2.1

theorem horizonLower (m : ℕ) (s : S) : horizon G m s ≤ optimum G s := by
  have h : BddAbove (Set.range fun p => val G p s) := by
    simpa using scoresBounded G s Set.univ
  apply csSup_le
  · exact ⟨_, .exit G.abort, Nat.zero_le m, rfl⟩
  · rintro _ ⟨p,_,rfl⟩
    exact le_csSup h (Set.mem_range_self p)

theorem nearPlan (s : S) (x : ℝ) (hx : 0 < x) :
    ∃ p, 0 ≤ val G p s ∧ optimum G s ≤ val G p s + x := by
  have h : (Set.range fun p => val G p s).Nonempty :=
    ⟨_, Set.mem_range_self (.exit G.abort)⟩
  have t : optimum G s - x < optimum G s := by linarith
  obtain ⟨_,⟨p,rfl⟩,hp⟩ := exists_lt_of_lt_csSup h t
  by_cases hv : 0 ≤ val G p s
  · exact ⟨p,hv,by linarith⟩
  · have z : val G (.exit G.abort) s = 0 := by simp [val,reward,spent,G.zero]
    exact ⟨.exit G.abort, z.ge, by linarith⟩

theorem cutApprox (ε : ℝ) (he : 0 < ε) :
    ∃ k : ℕ, ∀ s, ∃ p, optimum G s ≤ val G (prune G p k) s + ε := by
  have x := half_pos he
  obtain ⟨k,hk⟩ := exists_nat_gt (1 / (G.d*(ε/2)))
  have dk := (div_lt_iff₀ (mul_pos G.gap x)).mp hk
  refine ⟨k, fun s => ?_⟩
  obtain ⟨p,hp,hv⟩ := nearPlan G s _ x
  refine ⟨p, ?_⟩
  have cost := (rewardBounds G p s).2.1
  have b := (pruneBills G p s k).1
  have h := pruneLoss G p s k
  unfold val at hp hv ⊢
  have small : reward G p s - reward G (prune G p k) s ≤ ε/2 := by
    apply le_of_mul_le_mul_left _ (mul_pos (show 0 < (k:ℝ)+1 by positivity) G.gap)
    linarith only [dk,h,cost,hp,mul_pos G.gap x]
  linarith only [b,hv,small]

/-- A finite list of normalized tests determines score effects, with
    distortion at most D. No paid or free action count enters the hypothesis. -/
theorem uniformFree {m : ℕ} (tests : Fin m → S) (D : ℝ) (dpos : 0 ≤ D)
    (tomography : ∀ p q s, val G p s ≤ val G q s +
      dist (fun i => D * val G p (tests i)) (fun i => D * val G q (tests i))) :
    ∀ ε : ℝ, 0 < ε → ∃ N : ℕ, ∀ l ≥ N, ∀ s,
      optimum G s - horizon G l s ≤ ε := by
  let f : Plan A T O → Fin m → ℝ := fun p i => D * val G p (tests i)
  let _ : PseudoMetricSpace (Plan A T O) := PseudoMetricSpace.induced f inferInstance
  have iso : Isometry f := PseudoMetricSpace.isometry_induced f
  refine compactTransfer (optimum G) (horizon G) (val G) Plan.depth ?_ ?_ tomography ?_
  · intro s i j hij
    apply csSup_le
    · exact ⟨_, .exit G.abort, Nat.zero_le i, rfl⟩
    · rintro _ ⟨p,hp,rfl⟩
      apply le_csSup (scoresBounded G s _)
      exact ⟨p, Nat.le_trans hp hij, rfl⟩
  · intro p s
    exact le_csSup (scoresBounded G s _) ⟨p, Nat.le_refl _, rfl⟩
  · intro ε he
    obtain ⟨k,hk⟩ := cutApprox G ε he
    refine ⟨Set.range (fun p => prune G p k), ?_, fun s => ?_⟩
    · apply (totallyBounded_image_iff iso.isUniformInducing).mp
      let box : Set (Fin m → ℝ) := Set.Icc (fun _ => D * (-((k:ℝ)*G.C))) (fun _ => D*1)
      have hc : IsCompact box := isCompact_Icc
      apply hc.totallyBounded.subset
      rintro _ ⟨_, ⟨p,rfl⟩, rfl⟩
      constructor
      · intro i
        apply mul_le_mul_of_nonneg_left _ dpos
        unfold val
        linarith only [(pruneBills G p (tests i) k).2,
          (rewardBounds G (prune G p k) (tests i)).1]
      · intro i
        apply mul_le_mul_of_nonneg_left _ dpos
        exact (sub_le_self _ (rewardBounds G _ _).2.2).trans (rewardBounds G _ _).2.1
    · obtain ⟨p,hp⟩ := hk s
      exact ⟨_, Set.mem_range_self p, hp⟩

end AT07

#print axioms AT07.scoresBounded
#print axioms AT07.horizonLower
#print axioms AT07.nearPlan
#print axioms AT07.cutApprox
#print axioms AT07.uniformFree
