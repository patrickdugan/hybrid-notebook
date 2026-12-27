import RecordAudit
import Mathlib.Tactic

/-! Generic tensor-product certificate identities and a counterexample
to inferring joint equality from marginal equality alone. -/
open scoped BigOperators
namespace TensorCertificate
noncomputable section
open RecordAudit

variable {X Y H J : Type*}

def tensor (u : X → ℂ) (v : Y → ℂ) (p : X × Y) : ℂ :=
  u p.1 * v p.2

theorem tensor_outer (u : X → ℂ) (v : Y → ℂ) (p q : X × Y) :
    outer (tensor u v) p q =
      outer u p.1 q.1 * outer v p.2 q.2 := by
  simp only [outer,tensor,star_mul]
  ring

/-- Independent records give the exact tensor product of Choi arrays. -/
theorem independent_choi [Fintype H] [Fintype J]
    (f : H → X → ℂ) (g : J → Y → ℂ) (p q : X × Y) :
    choi (fun h : H × J => tensor (f h.1) (g h.2)) p q =
      choi f p.1 q.1 * choi g p.2 q.2 := by
  simp only [choi,Fintype.sum_prod_type,tensor_outer,← Finset.mul_sum,← Finset.sum_mul]

theorem independent_target [Fintype H] [Fintype J]
    (u : X → ℂ) (v : Y → ℂ) (f : H → X → ℂ) (g : J → Y → ℂ)
    (hf : choi f=outer u) (hg : choi g=outer v) :
    choi (fun h : H × J => tensor (f h.1) (g h.2)) = outer (tensor u v) := by
  funext p q
  rw [independent_choi,hf,hg,tensor_outer]

/-- Strict record amplitudes multiply under independent tensor composition. -/
theorem strict_tensor (u : X → ℂ) (v : Y → ℂ)
    (f : H → X → ℂ) (g : J → Y → ℂ) (c : H → ℂ) (d : J → ℂ)
    (hf : ∀ h i, f h i=c h*u i) (hg : ∀ j i, g j i=d j*v i)
    (h : H × J) (p : X × Y) :
    tensor (f h.1) (g h.2) p = (c h.1*d h.2)*tensor u v p := by
  simp only [tensor,hf,hg]
  ring

/-- Nonzero simple tensors identify the factors up to one reciprocal
nonzero scalar. This is an algebraic equality statement. -/
theorem tensor_eq_scalar (u p : X → ℂ) (v q : Y → ℂ)
    (a : X) (b : Y) (ha : u a≠0) (hb : v b≠0) :
    tensor p q=tensor u v ↔
      ∃ c : ℂ, c≠0 ∧ (∀ i, p i=c*u i) ∧ (∀ j, c*q j=v j) := by
  constructor
  · intro he
    have hprod : p a*q b=u a*v b := congrFun he (a,b)
    have hp : p a≠0 := by
      intro hz
      rw [hz,zero_mul] at hprod
      exact mul_ne_zero ha hb hprod.symm
    have hq : q b≠0 := by
      intro hz
      rw [hz,mul_zero] at hprod
      exact mul_ne_zero ha hb hprod.symm
    let c := p a/u a
    have hc : c≠0 := div_ne_zero hp ha
    have hqall (j : Y) : c*q j=v j := by
      have h : p a*q j=u a*v j := congrFun he (a,j)
      dsimp [c]
      rw [div_mul_eq_mul_div]
      apply (div_eq_iff ha).2
      rw [h,mul_comm]
    refine ⟨c,hc,?_,hqall⟩
    intro i
    apply mul_right_cancel₀ hq
    calc
      p i*q b=u i*v b := congrFun he (i,b)
      _=(c*u i)*q b := by rw [← hqall b]; ring
  · rintro ⟨c,hc,hp,hq⟩
    funext z
    change p z.1*q z.2=u z.1*v z.2
    rw [hp,← hq z.2]
    ring

/-- A single matched nonzero coordinate fixes the scalar ambiguity. -/
theorem tensor_anchor (u p : X → ℂ) (v q : Y → ℂ)
    (a : X) (b : Y) (ha : u a≠0) (hb : v b≠0)
    (he : tensor p q=tensor u v) (hp : p a=u a) :
    p=u ∧ q=v := by
  obtain ⟨c,hc,hpall,hqall⟩ := (tensor_eq_scalar u p v q a b ha hb).mp he
  have hh : c*u a=1*u a := by rw [← hpall a,hp,one_mul]
  have hc1 : c=1 := mul_right_cancel₀ ha hh
  constructor
  · funext i
    rw [hpall,hc1,one_mul]
  · funext j
    have h := hqall j
    rwa [hc1,one_mul] at h

/-! Exact finite counterexample: identical marginal arrays with different
joint arrays. Both pairings have equal record weights, suppressed here
because both numerators have the same normalization. -/

def phase (h i : Fin 2) : ℂ := if h=1 ∧ i=1 then -1 else 1
def flip (h : Fin 2) : Fin 2 := if h=0 then 1 else 0
def correlated (h : Fin 2) : Fin 2 × Fin 2 → ℂ := tensor (phase h) (phase h)
def anticorrelated (h : Fin 2) : Fin 2 × Fin 2 → ℂ := tensor (phase h) (phase (flip h))

theorem same_marginal : choi phase=choi (fun h => phase (flip h)) := by
  funext i j
  fin_cases i <;> fin_cases j <;>
    norm_num [choi,outer,phase,flip,Fin.sum_univ_two]

theorem different_joint : choi correlated≠choi anticorrelated := by
  intro he
  have h := congrFun (congrFun he ((0:Fin 2),(0:Fin 2))) ((1:Fin 2),(1:Fin 2))
  norm_num [choi,outer,correlated,anticorrelated,tensor,phase,flip,Fin.sum_univ_two] at h

end
end TensorCertificate

#print axioms TensorCertificate.tensor
#print axioms TensorCertificate.tensor_outer
#print axioms TensorCertificate.independent_choi
#print axioms TensorCertificate.independent_target
#print axioms TensorCertificate.strict_tensor
#print axioms TensorCertificate.tensor_eq_scalar
#print axioms TensorCertificate.tensor_anchor
#print axioms TensorCertificate.phase
#print axioms TensorCertificate.flip
#print axioms TensorCertificate.correlated
#print axioms TensorCertificate.anticorrelated
#print axioms TensorCertificate.same_marginal
#print axioms TensorCertificate.different_joint
