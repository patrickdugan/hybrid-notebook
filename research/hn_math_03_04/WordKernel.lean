import Mathlib.LinearAlgebra.FiniteDimensional.Lemmas
import Mathlib.Algebra.Module.Submodule.Map
import Mathlib.Tactic

/-! Abstract common kernels of finite-length words of linear maps.
The generator index can be arbitrary, and no arithmetic circuit,
resource estimator, or application-specific map is used. -/
namespace WordKernel
noncomputable section

variable {R V S : Type*} [Field R] [AddCommGroup V] [Module R V]

def step (A : S → V →ₗ[R] V) (K : Submodule R V) : Submodule R V :=
  ⨅ i, K.comap (A i)

@[simp] theorem mem_step (A : S → V →ₗ[R] V) (K : Submodule R V) (x : V) :
    x ∈ step A K ↔ ∀ i, A i x ∈ K := by
  rw [step,Submodule.mem_iInf]
  rfl

theorem step_mono (A : S → V →ₗ[R] V) : Monotone (step A) := by
  intro K L h x hx
  rw [mem_step] at hx ⊢
  intro i
  exact h (hx i)

def nulls (A : S → V →ₗ[R] V) : ℕ → Submodule R V
  | 0 => ⊥
  | n+1 => step A (nulls A n)

theorem next_mono (A : S → V →ₗ[R] V) (n : ℕ) :
    nulls A n ≤ nulls A (n+1) := by
  induction n with
  | zero => exact bot_le
  | succ n ih => exact step_mono A ih

theorem nulls_mono (A : S → V →ₗ[R] V) : Monotone (nulls A) :=
  monotone_nat_of_le_succ (next_mono A)

def act (A : S → V →ₗ[R] V) : List S → V → V
  | [],x => x
  | i::w,x => act A w (A i x)

/-- The recursively defined submodule is precisely the joint kernel of
all words of the indicated length. -/
theorem mem_nulls_iff (A : S → V →ₗ[R] V) (n : ℕ) (x : V) :
    x ∈ nulls A n ↔ ∀ w : List S, w.length=n → act A w x=0 := by
  induction n generalizing x with
  | zero =>
    constructor
    · intro hx w hw
      cases w with
      | nil => simpa only [nulls,Submodule.mem_bot] using hx
      | cons i w => simp at hw
    · intro h
      simpa only [nulls,Submodule.mem_bot,act] using h [] rfl
  | succ n ih =>
    change x ∈ step A (nulls A n) ↔ _
    rw [mem_step]
    constructor
    · intro h w hw
      cases w with
      | nil => simp at hw
      | cons i w =>
        have hl : w.length=n := by simpa using hw
        exact (ih (A i x)).mp (h i) w hl
    · intro h i
      apply (ih (A i x)).mpr
      intro w hw
      exact h (i::w) (by simp [hw])

/-- A plateau in the chain is permanent. -/
theorem plateau (A : S → V →ₗ[R] V) (n t : ℕ)
    (h : nulls A n = nulls A (n+1)) :
    nulls A (n+t)=nulls A n := by
  induction t with
  | zero => rfl
  | succ t ih =>
    change step A (nulls A (n+t))=nulls A n
    rw [ih]
    exact h.symm

theorem zero_persists (A : S → V →ₗ[R] V) (h : nulls A 1=⊥) (n : ℕ) :
    nulls A n=⊥ := by
  have he : nulls A 0=nulls A (0+1) := h.symm
  simpa only [Nat.zero_add,nulls] using plateau A 0 n he

variable [FiniteDimensional R V]

/-- Strict growth at depth n implies strict growth at every earlier
depth, so the next subspace has dimension at least n+1. -/
theorem dimension_of_strict (A : S → V →ₗ[R] V) (n : ℕ)
    (h : nulls A n < nulls A (n+1)) :
    n+1 ≤ Module.finrank R (nulls A (n+1)) := by
  induction n with
  | zero =>
    have hd := Submodule.finrank_lt_finrank_of_lt h
    omega
  | succ n ih =>
    have hp : nulls A n < nulls A (n+1) := by
      apply lt_of_le_of_ne (next_mono A n)
      intro he
      exact (ne_of_lt h) (congrArg (step A) he)
    have hd := ih hp
    have hd' := Submodule.finrank_lt_finrank_of_lt h
    omega

/-- Stabilization by the ambient dimension, with no finiteness
assumption on the generator index. -/
theorem stabilized (A : S → V →ₗ[R] V) :
    nulls A (Module.finrank R V)=nulls A (Module.finrank R V+1) := by
  by_contra h
  have hs := lt_of_le_of_ne (next_mono A (Module.finrank R V)) h
  have hd := dimension_of_strict A (Module.finrank R V) hs
  have hu := Submodule.finrank_le (nulls A (Module.finrank R V+1))
  omega

theorem stable_contains (A : S → V →ₗ[R] V) (n : ℕ) :
    nulls A n ≤ nulls A (Module.finrank R V) := by
  let d := Module.finrank R V
  change nulls A n ≤ nulls A d
  by_cases h : n ≤ d
  · exact nulls_mono A h
  · have he : n=d+(n-d) := by omega
    calc
      nulls A n = nulls A (d+(n-d)) := congrArg (nulls A) he
      _ = nulls A d := plateau A d (n-d) (stabilized A)
      _ ≤ nulls A d := le_rfl

/-- The stable sector is invariant and its quotient has no joint kernel:
membership is equivalent to membership of all first images. -/
theorem stable_mem_iff (A : S → V →ₗ[R] V) (x : V) :
    x ∈ nulls A (Module.finrank R V) ↔
      ∀ i, A i x ∈ nulls A (Module.finrank R V) := by
  calc
    x ∈ nulls A (Module.finrank R V) ↔
        x ∈ nulls A (Module.finrank R V+1) := by rw [stabilized A]
    _ ↔ _ := mem_step A _ x

end
end WordKernel

#print axioms WordKernel.step
#print axioms WordKernel.mem_step
#print axioms WordKernel.step_mono
#print axioms WordKernel.nulls
#print axioms WordKernel.next_mono
#print axioms WordKernel.nulls_mono
#print axioms WordKernel.act
#print axioms WordKernel.mem_nulls_iff
#print axioms WordKernel.plateau
#print axioms WordKernel.zero_persists
#print axioms WordKernel.dimension_of_strict
#print axioms WordKernel.stabilized
#print axioms WordKernel.stable_contains
#print axioms WordKernel.stable_mem_iff
