import Reset
import Mathlib.Tactic.Ring

set_option autoImplicit false
noncomputable section
open Finset Matrix
namespace AT09

variable {U V M G H S T Z : Type}

structure Rule (U V M G : Type) where
  declare : U → G
  send : U → M
  answer : V → M → G

theorem sameView (p : Rule U V M G) (a a' : U) (b b' : V)
    (hb : b = b') (hm : p.send a = p.send a') :
    p.answer b (p.send a) = p.answer b' (p.send a') := by rw [hm,hb]

theorem localRule [Nonempty G] (view : H → U) (act : H → G)
    (legal : ∀ h k, view h = view k → act h = act k) :
    ∃ f : U → G, ∀ h, f (view h) = act h := by
  classical
  let f := fun u => if e : ∃ h, view h = u then act (Classical.choose e)
                    else Classical.choice (inferInstance : Nonempty G)
  refine ⟨f,fun h => ?_⟩
  have he : ∃ k, view k = view h := ⟨h,rfl⟩
  simp only [f,dite_eq_left he]
  exact legal _ _ (Classical.choose_spec he)

/-- Local recall. No current action sees the partner's input or the latent row.
    A joint continuation may depend on both histories only via the next
    pair of local histories. -/
structure Recall (S T U V G : Type) where
  left : S → U → G
  right : T → V → G
  moreLeft : S → U → S
  moreRight : T → V → T

structure Fresh (Z U V G : Type) where
  law : Z → ℝ
  left : Z → U
  right : Z → V
  win : Z → G → G → ℝ
  again : Z → G → G → ℝ
  pos : ∀ z, 0 ≤ law z
  cont : ∀ z a b, 0 ≤ again z a b

variable [Fintype Z] (g : Fresh Z U V G) (p : Recall S T U V G)

def stage (a : U → G) (b : V → G) (v : Z → ℝ) :=
  ∑ z, g.law z * (g.win z (a (g.left z)) (b (g.right z)) +
    g.again z (a (g.left z)) (b (g.right z)) * v z)

def play : ℕ → S → T → ℝ
  | 0,_,_ => 0
  | n+1,s,t => stage g (p.left s) (p.right t) fun z =>
      play n (p.moreLeft s (g.left z)) (p.moreRight t (g.right z))

theorem recallBound (v : ℝ) (hv : 0 ≤ v)
    (ok : ∀ a b, stage g a b (fun _ => v) ≤ v) (n : ℕ) (s : S) (t : T) :
    play g p n s t ≤ v := by
  induction n generalizing s t with
  | zero => exact hv
  | succ n ih =>
    rw [play]
    apply le_trans _ (ok (p.left s) (p.right t))
    exact sum_le_sum fun z _ => mul_le_mul_of_nonneg_left
      (add_le_add_right (mul_le_mul_of_nonneg_left (ih _ _) (g.cont z _ _)) _) (g.pos z)

theorem retryLimit (v r w : ℝ) (eq : w+r*v = v)
    (u : ℕ → ℝ) (zero : u 0 = 0) (step : ∀ n, u (n+1) = w+r*u n) (n : ℕ) :
    v-u n = r^n*v := by
  induction n with
  | zero => simp [zero]
  | succ n ih =>
    rw [step,pow_succ',mul_assoc,← ih]
    linarith

theorem timedCut (mass : ℕ → ℝ) (q : ℝ) (hq : 0 ≤ q) (start : mass 0 ≤ 1)
    (block : ∀ j, mass (j+1) ≤ q*mass j) (n : ℕ) :
    mass n ≤ q^n := by
  induction n with
  | zero => simpa using start
  | succ n ih =>
    rw [pow_succ']
    exact (block n).trans (mul_le_mul_of_nonneg_left ih hq)

/-- Uniform error is paid at the unique exit of a free interval.
    The key and policy history may change at every public outcome. -/
inductive FreePlan (Z H : Type) where
  | leave (payoff : ℝ)
  | step (child : Z → FreePlan Z H) (next : Z → H) (prob : Z → ℝ)

def amount : FreePlan Z H → ℝ
  | .leave x => x
  | .step p _ w => ∑ z, w z * amount (p z)

def priced (v : H → ℝ) (e : ℝ) : FreePlan Z H → H → Prop
  | .leave x,h => x ≤ v h + e
  | .step p f w,h => (∀ z, 0 ≤ w z) ∧ ∑ z, w z = 1 ∧
      ∑ z, w z * v (f z) ≤ v h ∧ ∀ z, priced v e (p z) (f z)

theorem oncePerExit (v : H → ℝ) (e : ℝ) (plan : FreePlan Z H) (h : H)
    (ok : priced v e plan h) : amount plan ≤ v h + e := by
  induction plan generalizing h with
  | leave x => exact ok
  | step p f w ih =>
    rw [priced] at ok
    obtain ⟨pos,norm,price,valid⟩ := ok
    have a := sum_le_sum (s := univ) (fun z _ =>
      mul_le_mul_of_nonneg_left (ih z _ (valid z)) (pos z))
    rw [amount]
    simp only [mul_add,sum_add_distrib,← Finset.sum_mul,norm,one_mul] at a
    exact a.trans (add_le_add_left price _)

end AT09

#print axioms AT09.sameView
#print axioms AT09.localRule
#print axioms AT09.recallBound
#print axioms AT09.retryLimit
#print axioms AT09.timedCut
#print axioms AT09.oncePerExit
