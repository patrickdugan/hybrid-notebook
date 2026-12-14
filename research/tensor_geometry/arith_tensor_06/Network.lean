import Instruments

set_option autoImplicit false
noncomputable section
open Finset Matrix
open scoped ComplexOrder
namespace AT06

variable {s a n o h j r : Type} [Fintype n] [Fintype h] [Fintype o] [Fintype r]

/-- A single successor per observed outcome, even when its hidden Kraus rank is large. -/
def expand (K : h → Matrix n n ℂ) (X : Matrix n r ℂ) : Matrix n (h × r) ℂ :=
  Matrix.of fun i z => (K z.1 * X) i z.2

theorem densitySplit (K : h → Matrix n n ℂ) (X : Matrix n r ℂ) :
    expand K X * (expand K X)ᴴ = ∑ i, K i * X * (K i * X)ᴴ := by
  ext i j
  simp only [Matrix.mul_apply, Matrix.sum_apply, conjTranspose_apply,
    Fintype.sum_prod_type, expand, Matrix.of_apply]

theorem hiddenPull (A : Matrix n n ℂ) (K : h → Matrix n n ℂ) (X : Matrix n r ℂ) :
    pay A (expand K X) = pay (∑ i, (K i)ᴴ * A * K i) X := by
  rw [paySum]
  simp_rw [← payPull A _ X]
  simp only [pay, densitySplit, Matrix.mul_sum, trace_sum, Complex.re_sum]

structure Menu (s a n o h : Type) where
  stop : s → Matrix n n ℂ → Prop
  allowed : s → a → Prop
  toll : s → a → Matrix n n ℂ
  kraus : s → a → o → h → Matrix n n ℂ
  next : s → a → o → s

variable (G : Menu s a n o h)

def pull (u : s) (b : a) (A : o → Matrix n n ℂ) : Matrix n n ℂ :=
  ∑ i, ∑ k, (G.kraus u b i k)ᴴ * A i * G.kraus u b i k

theorem stepPay (u : s) (b : a) (A : o → Matrix n n ℂ) (X : Matrix n r ℂ) :
    pay (pull G u b A) X = ∑ i, pay (A i) (expand (G.kraus u b i) X) := by
  simp only [pull, paySum, hiddenPull]

/-- Arbitrary finite history-dependent policies, including revisiting a state. -/
inductive Run : (r : Type) → [Fintype r] → s → Matrix n r ℂ → ℝ → Prop
  | stop {r : Type} [Fintype r] (u : s) (X : Matrix n r ℂ) (A : Matrix n n ℂ)
      (allowed : G.stop u A) : Run r u X (pay A X)
  | step {r : Type} [Fintype r] (u : s) (X : Matrix n r ℂ) (b : a) (z : o → ℝ)
      (allowed : G.allowed u b)
      (child : ∀ i, Run (h × r) (G.next u b i) (expand (G.kraus u b i) X) (z i)) :
      Run r u X ((∑ i, z i) - pay (G.toll u b) X)

variable [Fintype j] [Nonempty j]

def mix (H : j → Matrix n n ℂ) (w : j → ℝ) : Matrix n n ℂ :=
  ∑ i, (w i : ℂ) • H i

def covers (H : j → Matrix n n ℂ) (D : Matrix n n ℂ) : Prop :=
  ∃ w : j → ℝ, (∀ i, 0 ≤ w i) ∧ ∑ i, w i = 1 ∧ (mix H w - D).PosSemidef

theorem choosePlane (H : j → Matrix n n ℂ) (D : Matrix n n ℂ) (X : Matrix n r ℂ)
    (hc : covers H D) : ∃ i, pay D X ≤ pay (H i) X := by
  obtain ⟨w,hw,hs,hp⟩ := hc
  obtain ⟨k,_,hk⟩ := exists_max_image univ (fun i => pay (H i) X) univ_nonempty
  refine ⟨k, (payMono _ _ X hp).trans ?_⟩
  rw [mix, payMix]
  calc
    _ ≤ ∑ i, w i * pay (H k) X :=
      sum_le_sum fun i hi => mul_le_mul_of_nonneg_left (hk i hi) (hw i)
    _ = _ := by rw [← sum_mul, hs, one_mul]

/-- A graph-wide operator certificate bounds the total score of each actual tree. -/
theorem network (H : s → j → Matrix n n ℂ)
    (term : ∀ u D, G.stop u D → covers (H u) D)
    (edge : ∀ u b, G.allowed u b → ∀ choice : o → j,
      covers (H u) (pull G u b (fun i => H (G.next u b i) (choice i)) - G.toll u b))
    (u : s) (X : Matrix n r ℂ) (z : ℝ) (tree : Run G r u X z) :
    ∃ i, z ≤ pay (H u i) X := by
  induction tree with
  | stop u X A ok => exact choosePlane _ _ X (term u A ok)
  | step u X b z ok child ih =>
    choose c hc using ih
    obtain ⟨i,hi⟩ := choosePlane _ _ X (edge u b ok c)
    have hs := sum_le_sum (s := univ) (fun l _ => hc l)
    have he : ∀ A B, pay (A-B) X = pay A X - pay B X := by
      intro A B
      simp only [pay, Matrix.sub_mul, trace_sub, Complex.sub_re]
    rw [he, stepPay] at hi
    exact ⟨i, (sub_le_sub hs (le_refl _)).trans hi⟩

end AT06

#print axioms AT06.densitySplit
#print axioms AT06.hiddenPull
#print axioms AT06.stepPay
#print axioms AT06.choosePlane
#print axioms AT06.network
