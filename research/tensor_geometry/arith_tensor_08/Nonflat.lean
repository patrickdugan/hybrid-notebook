import BellRun

set_option autoImplicit false
noncomputable section
open Matrix Finset AT07
open scoped ComplexOrder Kronecker Classical
namespace AT08
variable {n b : Type} [Fintype n] [DecidableEq n] [Fintype b] [DecidableEq b]
variable (P : Controller n (b × b))

/-- Move a reference filter to the right of every actual Bob record.
    The filtered score is an evaluation, never a controller action. -/
theorem commuteRef (W K : Matrix b b ℂ) :
    (W ⊗ₖ (1 : Matrix b b ℂ)) * ((1 : Matrix b b ℂ) ⊗ₖ K) =
      ((1 : Matrix b b ℂ) ⊗ₖ K) * (W ⊗ₖ (1 : Matrix b b ℂ)) := by
  simp only [← mul_kronecker_mul, Matrix.one_mul, Matrix.mul_one]

omit [DecidableEq n] in
theorem testFilter (X : Matrix n (b × b) ℂ) (W K : Matrix b b ℂ) :
    product ((1 : Matrix b b ℂ) ⊗ₖ K) (X * (W ⊗ₖ (1 : Matrix b b ℂ))) =
    (W ⊗ₖ (1 : Matrix b b ℂ))ᴴ * product ((1 : Matrix b b ℂ) ⊗ₖ K) X *
      (W ⊗ₖ (1 : Matrix b b ℂ)) := by
  let A := W ⊗ₖ (1 : Matrix b b ℂ)
  let B := (1 : Matrix b b ℂ) ⊗ₖ K
  have h : A * B = B * A := commuteRef W K
  have g : Bᴴ * Aᴴ = Aᴴ * Bᴴ := by rw [← conjTranspose_mul,h,conjTranspose_mul]
  change product B (X*A) = Aᴴ * product B X * A
  simp only [product, conjTranspose_mul,Matrix.mul_assoc]
  rw [h, ← Matrix.mul_assoc Bᴴ Aᴴ,g,Matrix.mul_assoc]

/-- Domination by a flat simulator suffices. X can have a non-product
    Gram matrix or a singular, nonuniform weighted reference. -/
theorem dominatedTape (ok : ∀ h w, ∑ i, P.right h w i * (P.right h w i)ᴴ = 1)
    (locality : ∀ h w j, ∃ K : Matrix b b ℂ,
      P.right h w j = (1 : Matrix b b ℂ) ⊗ₖ K)
    (X Z : Matrix n (b × b) ℂ) (rho : Matrix b b ℂ)
    (flat : Zᴴ*Z = (1 : Matrix b b ℂ) ⊗ₖ rho)
    (dom : (Zᴴ*Z-Xᴴ*X).PosSemidef)
    (a : AView) (h : BView) (s : Tape) (k : ℕ) :
    (Fintype.card b:ℝ) * overBits k (fun js => bell (selected P js a h s X 1)) ≤
      amount 1 Z := by
  rw [← overMul]
  refine le_trans ?_ (bobMass P ok k h s 1 Z)
  apply overMono
  intro js _
  have bound := bellMono _ _ (productDomination P js a h s X 1)
  let B := rows P js h s 1
  have mono : bell (product B X) ≤ bell (product B Z) := by
    apply bellMono
    simpa only [product,Matrix.mul_sub,Matrix.sub_mul] using dom.conjTranspose_mul_mul_same B
  obtain ⟨K,hK⟩ := bobRows P locality js h s 1
  rw [one_kronecker_one] at hK
  refine (mul_le_mul_of_nonneg_left (bound.trans mono) (Nat.cast_nonneg _)).trans ?_
  unfold B
  rw [amount, hK, productRecord Z _ _ _ flat, bellFlat]

/-- Apply to the physical amplitude X₀ multiplied by a target filter.
    N bounds the transcript, k is the padded private depth. -/
theorem nonflatHistory (ok : ∀ h w, ∑ i, P.right h w i * (P.right h w i)ᴴ = 1)
    (locality : ∀ h w j, ∃ K : Matrix b b ℂ,
      P.right h w j = (1 : Matrix b b ℂ) ⊗ₖ K)
    (X Z : Matrix n (b × b) ℂ) (rho : Matrix b b ℂ)
    (flat : Zᴴ*Z = (1 : Matrix b b ℂ) ⊗ₖ rho)
    (dom : (Zᴴ*Z-Xᴴ*X).PosSemidef)
    (a : AView) (h : BView) (N k : ℕ)
    (legal : ∀ xs js : Tape, xs.length = k → js.length = k → Legal P xs js a h)
    (size : ∀ xs js : Tape, xs.length = k → js.length = k → (sent P xs js a h).length ≤ N) :
    (Fintype.card b:ℝ)*overBits k (fun js => overBits k (fun xs =>
      actual P xs js a h X 1 / 2^(sent P xs js a h).length)) ≤ amount 1 Z := by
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
      amount 1 Z := by
    apply meanBound
    intro s _
    rw [overCong k _ (fun js => bell (selected P js a h s X 1)) (agree s)]
    exact dominatedTape P ok locality X Z rho flat dom a h s k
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

end AT08

#print axioms AT08.commuteRef
#print axioms AT08.testFilter
#print axioms AT08.dominatedTape
#print axioms AT08.nonflatHistory
