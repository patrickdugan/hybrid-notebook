import BellRun

set_option autoImplicit false
noncomputable section
open Matrix Finset
open scoped ComplexOrder Kronecker Classical
namespace AT07
variable {n b : Type} [Fintype n] [DecidableEq n] [Fintype b] [DecidableEq b]
variable (P : Controller n (b × b))

/-- Full fixed-tape comparison starting from the product at the arrival cut. -/
theorem fixedTapeBell (ok : ∀ h w, ∑ i, P.right h w i * (P.right h w i)ᴴ = 1)
    (locality : ∀ h w j, ∃ K : Matrix b b ℂ,
      P.right h w j = (1 : Matrix b b ℂ) ⊗ₖ K)
    (X : Matrix n (b × b) ℂ) (rho : Matrix b b ℂ)
    (prod : Xᴴ*X = (1 : Matrix b b ℂ) ⊗ₖ rho)
    (a : AView) (h : BView) (s : Tape) (k : ℕ) :
    (Fintype.card b:ℝ) * overBits k (fun js => bell (selected P js a h s X 1)) ≤
      amount 1 X := by
  rw [← overMul]
  refine le_trans ?_ (bobMass P ok k h s 1 X)
  apply overMono
  intro js _
  have bound := bellMono _ _ (productDomination P js a h s X 1)
  obtain ⟨K,hK⟩ := bobRows P locality js h s 1
  rw [one_kronecker_one] at hK
  refine (mul_le_mul_of_nonneg_left bound (Nat.cast_nonneg _)).trans ?_
  rw [amount, hK, productRecord X _ _ _ prod, bellFlat]

/-- With a d-dimensional flat reference the normalized Bell overlap of
    actual paths discounted by their own transmission lengths is at most
    input mass divided by d². Here bell is d times normalized overlap. -/
theorem weightedBell (ok : ∀ h w, ∑ i, P.right h w i * (P.right h w i)ᴴ = 1)
    (locality : ∀ h w j, ∃ K : Matrix b b ℂ,
      P.right h w j = (1 : Matrix b b ℂ) ⊗ₖ K)
    (X : Matrix n (b × b) ℂ) (rho : Matrix b b ℂ)
    (prod : Xᴴ*X = (1 : Matrix b b ℂ) ⊗ₖ rho)
    (a : AView) (h : BView) (N k : ℕ)
    (legal : ∀ xs js : Tape, xs.length = k → js.length = k → Legal P xs js a h)
    (size : ∀ xs js : Tape, xs.length = k → js.length = k → (sent P xs js a h).length ≤ N) :
    (Fintype.card b:ℝ)*overBits k (fun js => overBits k (fun xs =>
      actual P xs js a h X 1 / 2^(sent P xs js a h).length)) ≤ amount 1 X := by
  let f := fun (js xs s : Tape) =>
    keep (sent P xs js a h) s (actual P xs js a h X 1)
  have agree : ∀ s js : Tape, js.length = k →
      overBits k (fun xs => f js xs s) = bell (selected P js a h s X 1) := by
    intro s js hj
    rw [realLeaves, hj]
    apply overCong
    intro xs hx
    unfold f
    rw [prefixPay, actualPrefix P _ _ _ _ _ (legal xs js hx hj)]
  let F := fun (js s : Tape) => overBits k (fun xs => f js xs s)
  have avg : mean N (fun s => (Fintype.card b:ℝ) * overBits k (fun js => F js s)) ≤
      amount 1 X := by
    apply meanBound
    intro s _
    rw [overCong k _ (fun js => bell (selected P js a h s X 1)) (agree s)]
    exact fixedTapeBell P ok locality X rho prod a h s k
  have mult : ∀ (l : ℕ) (c : ℝ) (g : Tape → ℝ),
      mean l (fun s => c*g s) = c * mean l g := by
    intro l c g
    induction l generalizing g with
    | zero => rfl
    | succ l ih => rw [mean, mean, ih (fun s => g (false::s)), ih (fun s => g (true::s))]; ring
  rw [mult N _ (fun s => overBits k (fun js => F js s)), overMean N k F] at avg
  refine le_trans (le_of_eq ?_) avg
  apply congrArg (fun x : ℝ => (Fintype.card b:ℝ)*x)
  apply overCong
  intro js hj
  unfold F
  rw [overMean N k (f js)]
  apply overCong
  intro xs hx
  exact (cylinder _ N _ (size xs js hx hj)).symm

end AT07

#print axioms AT07.fixedTapeBell
#print axioms AT07.weightedBell
