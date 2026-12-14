import Operators
import Mathlib.Analysis.InnerProductSpace.GramSchmidtOrtho
import Mathlib.Tactic.Linarith

set_option autoImplicit false
noncomputable section
open Matrix Finset InnerProductSpace
open scoped ComplexOrder
namespace AT05
variable {n m l : Type} [Fintype n] [Fintype m] [Fintype l] [DecidableEq n]
    [DecidableEq m]

omit [Fintype n] [Fintype l] [DecidableEq n] [DecidableEq m] in
/-- Zero and dependent columns are permitted. Use zero padding in the codomain. -/
theorem flags [LinearOrder m] [LocallyFiniteOrderBot m] {E : Type}
    [NormedAddCommGroup E] [InnerProductSpace ℂ E] [FiniteDimensional ℂ E]
    (dim : Module.finrank ℂ E = Fintype.card m)
    (slot : l × n ≃ m) (f : l → n → E) :
    ∃ B : OrthonormalBasis m ℂ E, ∀ a j k, slot (a,j) < k → B.repr (f a j) k = 0 := by
  let F := fun k => Function.uncurry f (slot.symm k)
  refine ⟨gramSchmidtOrthonormalBasis dim F, fun a j k hk => ?_⟩
  simpa only [F, Equiv.symm_apply_apply, Function.uncurry_apply_pair] using
    gramSchmidtOrthonormalBasis_inv_triangular' dim F hk

def mask (f : n → ℝ) (t : ℝ) : Matrix n n ℂ :=
  diagonal fun i => if t ≤ f i then 1 else 0

omit [Fintype n] in
theorem maskH (f : n → ℝ) (t : ℝ) : (mask f t)ᴴ = mask f t := by
  ext i j
  by_cases hij : i = j
  · subst j; simp [mask, apply_ite star]
  · simp [mask, hij, Ne.symm hij]

theorem maskI (f : n → ℝ) (t : ℝ) : mask f t * mask f t = mask f t := by
  ext i j
  unfold mask
  rw [diagonal_mul]
  by_cases hij : i = j
  · subst j; simp only [diagonal_apply_eq]; split <;> simp
  · simp [hij]

/-- An ordered output and a possibly *larger* input price cap. -/
theorem threshold [LinearOrder m] (K : Matrix m n ℂ) (slot : n → m)
    (tri : ∀ j k, slot j < k → K k j = 0) (u : m → ℝ) (v : n → ℝ)
    (hu : Monotone u) (hv : ∀ j, u (slot j) ≤ v j) (t : ℝ) :
    mask u t * K = mask u t * K * mask v t := by
  ext k j
  unfold mask
  rw [mul_diagonal, diagonal_mul]
  by_cases ht : t ≤ v j
  · simp [ht]
  by_cases hk : t ≤ u k
  · have h : slot j < k := lt_of_not_ge fun h => ht (hk.trans ((hu h).trans (hv j)))
    simp [tri j k h]
  · simp [hk]

variable {r : Type} [Fintype r]
def price (t c : r → ℝ) (v : ℝ) := ∑ i, if t i ≤ v then (c i : ℂ) else 0

/-- Sum threshold compressions before inserting a particular spectrum. -/
theorem layers (G : Matrix n n ℂ) (v : n → ℝ) (t c : r → ℝ) (j k : n) :
    (∑ i, (c i : ℂ) • (mask v (t i) * G * mask v (t i))) j k =
      price t c (min (v j) (v k)) * G j k := by
  rw [Matrix.sum_apply, price, Finset.sum_mul]
  apply Finset.sum_congr rfl
  intro i _
  simp only [Matrix.smul_apply, smul_eq_mul, mask, mul_diagonal, diagonal_mul, le_min_iff]
  by_cases hj : t i ≤ v j <;> by_cases hk : t i ≤ v k <;> simp [hj, hk]

/-- For caps v(j)+b+e(a), the off-diagonal old prices cancel by completeness. -/
theorem cancellation (G : l → Matrix n n ℂ) (hc : ∑ a, G a = 1)
    (v : n → ℝ) (b : ℝ) (e : l → ℝ) (t c : r → ℝ)
    (hp : ∀ a j, price t c (v j + b + e a) = ↑(v j + b + e a)) :
    (∑ a, ∑ i, (c i : ℂ) •
       (mask (fun j => v j+b+e a) (t i) * G a * mask (fun j => v j+b+e a) (t i))) =
      diagonal (fun j => ((v j+b : ℝ) : ℂ)) + ∑ a, (e a : ℂ) • G a := by
  ext j k
  rw [Matrix.sum_apply, Matrix.add_apply, Matrix.sum_apply]
  have he : ∑ a, G a j k = (1 : Matrix n n ℂ) j k := by rw [← Matrix.sum_apply,hc]
  have h : ∀ a, price t c (min (v j+b+e a) (v k+b+e a)) =
      ((min (v j) (v k)+b : ℝ) : ℂ) + ↑(e a) := by
    intro a
    rcases le_total (v j) (v k) with h|h
    · rw [min_eq_left h, min_eq_left (by linarith),hp,Complex.ofReal_add]
    · rw [min_eq_right h, min_eq_right (by linarith),hp,Complex.ofReal_add]
  simp_rw [layers, h, add_mul, Matrix.smul_apply, smul_eq_mul]
  rw [Finset.sum_add_distrib, ← Finset.mul_sum, he]
  rw [Matrix.one_apply]
  by_cases hj : j = k <;> simp [hj]

omit [DecidableEq n] [DecidableEq m] in
/-- Positive blocks represented as B B*. B need not be square or invertible. -/
theorem traceOrder (A D : Matrix n n ℂ) (B : Matrix n m ℂ)
    (h : (A-D).PosSemidef) :
    trace (D*(B*Bᴴ)) ≤ trace (A*(B*Bᴴ)) := by
  have hh := (h.conjTranspose_mul_mul_same B).trace_nonneg
  rw [← trace_mul_cycle (A-D) B Bᴴ, Matrix.mul_assoc, sub_mul, trace_sub] at hh
  exact sub_nonneg.mp hh

omit [Fintype m] in
/-- Threshold sums also recover the output price. -/
theorem restore (u : m → ℝ) (t c : r → ℝ) (h : ∀ i, price t c (u i) = ↑(u i)) :
    ∑ i, (c i : ℂ) • mask u (t i) = diagonal (fun j => (u j : ℂ)) := by
  ext j k
  simp only [Matrix.sum_apply, Matrix.smul_apply, smul_eq_mul, mask, diagonal_apply]
  by_cases hj : j = k
  · subst k
    simpa [price, mul_ite] using h j
  · simp [hj]

/-- Local and reverse pricing with a common new output basis or separate
    output bases (one per local Kraus operator). -/
theorem reverseStep [LinearOrder m] (K : l → Matrix m n ℂ)
    (slot : l → n → m) (tri : ∀ a j k, slot a j < k → K a k j = 0)
    (u : m → ℝ) (v : n → ℝ) (b : ℝ) (e : l → ℝ)
    (hu : Monotone u) (hv : ∀ a j, u (slot a j) ≤ v j+b+e a)
    (hc : ∑ a, (K a)ᴴ * K a = 1) (t c : r → ℝ) (hn : ∀ i, 0 ≤ c i)
    (hout : ∀ k, price t c (u k) = ↑(u k))
    (hin : ∀ a j, price t c (v j + b + e a) = ↑(v j + b + e a)) :
    (diagonal (fun j => ((v j+b : ℝ) : ℂ)) + ∑ a, (e a : ℂ) • ((K a)ᴴ * K a) -
     ∑ a, (K a)ᴴ * diagonal (fun k => (u k : ℂ)) * K a).PosSemidef := by
  rw [← cancellation _ hc v b e t c hin, ← restore u t c hout, ← Finset.sum_sub_distrib]
  apply Matrix.posSemidef_sum
  intro a _
  rw [Matrix.mul_sum, Matrix.sum_mul]
  simp_rw [Matrix.mul_smul, Matrix.smul_mul]
  rw [← Finset.sum_sub_distrib]
  apply Matrix.posSemidef_sum
  intro i _
  rw [← smul_sub]
  have h := pullback (K a) (mask u (t i)) _ (maskH _ _) (maskI _ _)
    (threshold (K a) (slot a) (tri a) u (fun j => v j+b+e a) hu (hv a) (t i))
  rw [maskH] at h
  exact h.smul (Complex.zero_le_real.mpr (hn i))

omit [DecidableEq n] in
/-- Product readout for a forward step, with arbitrary nonnegative diagonal. -/
theorem forwardStep (x : l → n → ℝ) (w : l → n → ℝ) (v : n → ℝ)
    (b : ℝ) (e : l → ℝ) (hx : ∀ a j, 0 ≤ x a j)
    (hw : ∀ a j, w a j ≤ v j + b + e a) :
    ∑ a, ∑ j, w a j * x a j ≤
      (∑ j, v j * ∑ a, x a j) + ∑ a, (b + e a) * ∑ j, x a j := by
  calc
    _ ≤ ∑ a, ∑ j, (v j + (b + e a)) * x a j := by
      exact sum_le_sum fun a _ => sum_le_sum fun j _ =>
        mul_le_mul_of_nonneg_right (by simpa only [add_assoc] using hw a j) (hx a j)
    _ = _ := by
      simp_rw [add_mul, Finset.sum_add_distrib, Finset.mul_sum]
      rw [Finset.sum_comm (f := fun a j => v j * x a j)]

/-- The recursion pays each node's actual charge once, weighted by reach.
    The children can have unrelated arities and there is no global depth parameter. -/
inductive Run (S : Type) (value : S → ℝ) (reward : S → ℝ) (step : S → ℝ → List S → Prop) :
    S → ℝ → Prop
  | leaf (x : S) : Run S value reward step x (reward x)
  | node (x : S) (c : ℝ) (xs : List S) (f : S → ℝ)
      (gate : step x c xs) (branches : ∀ y ∈ xs, Run S value reward step y (f y)) :
      Run S value reward step x ((xs.map f).sum - c)

theorem telescope {S : Type} (V F : S → ℝ) (step : S → ℝ → List S → Prop)
    (terminal : ∀ x, F x ≤ V x)
    (localBound : ∀ x c xs, step x c xs → (xs.map V).sum ≤ V x + c)
    (x : S) (z : ℝ) (tree : Run S V F step x z) : z ≤ V x := by
  induction tree with
  | leaf x => exact terminal x
  | node x c xs f h hh ih =>
    apply sub_le_iff_le_add.mpr
    refine le_trans ?_ (localBound x c xs h)
    clear h hh
    induction xs with
    | nil => simp
    | cons y ys hy =>
      simp only [List.map_cons, List.sum_cons]
      exact add_le_add (ih y (by simp)) (hy fun k hk => ih k (List.mem_cons_of_mem _ hk))

/-- Any finite set of nonnegative real prices has such a threshold expansion. -/
theorem finitePrices (s : Finset ℝ) (hs : ∀ x ∈ s, 0 ≤ x) :
    ∃ (q : ℕ) (t c : Fin q → ℝ), (∀ i, 0 ≤ c i) ∧ ∀ x ∈ s, price t c x = ↑x ∧ ∀ z, x ≤ z → (∀ b ∈ s, b ≤ x) → price t c z = ↑x := by
  induction s using Finset.induction_on_max with
  | empty => exact ⟨0, Fin.elim0, Fin.elim0, fun i => Fin.elim0 i, by simp⟩
  | @insert a s h ih =>
    obtain ⟨q,t,c,hc,hp⟩ := ih (fun x hx => hs x (mem_insert_of_mem hx))
    by_cases he : s.Nonempty
    · let y := s.max' he
      have hy : y ∈ s := max'_mem _ _
      have ha : y < a := h y hy
      refine ⟨q+1,Fin.cons a t,Fin.cons (a-y) c,?_,?_⟩
      · intro i
        cases i using Fin.cases with
        | zero => simpa using sub_nonneg.mpr ha.le
        | succ j => simpa using hc j
      · intro x hx
        have step : ∀ z, price (Fin.cons a t) (Fin.cons (a-y) c) z =
            (if a ≤ z then ((a-y : ℝ) : ℂ) else 0) + price t c z := by
          intro z
          simp only [price, Fin.sum_univ_succ, Fin.cons_zero, Fin.cons_succ]
        rw [step]
        rcases mem_insert.mp hx with rfl | hx
        · have big : ∀ z, x ≤ z → price t c z = ↑y :=
            fun z hz => (hp y hy).2 z (ha.le.trans hz) (fun b hb => le_max' _ _ hb)
          constructor
          · rw [ite_eq_left le_rfl,big _ le_rfl,Complex.ofReal_sub,sub_add_cancel]
          · intro z hz _
            rw [step,ite_eq_left hz,big _ hz,Complex.ofReal_sub,sub_add_cancel]
        · rw [ite_eq_right (h x hx).not_ge,zero_add]
          exact ⟨(hp x hx).1, fun _ _ hm => False.elim ((h x hx).not_ge (hm a (mem_insert_self _ _)))⟩
    · simp [not_nonempty_iff_eq_empty.mp he] at hs ⊢
      exact ⟨1,fun _ => a,fun _ => a,by simp [hs],by simp [price]; intro z hz hza; exact False.elim (hza.not_ge hz)⟩

/-- Eliminate the auxiliary expansion hypotheses. For local splits use
    zero fees, zero energy and the old order independently in each output. -/
theorem cappedStep [LinearOrder m] (K : l → Matrix m n ℂ)
    (slot : l → n → m) (tri : ∀ a j k, slot a j < k → K a k j = 0)
    (u : m → ℝ) (v : n → ℝ) (b : ℝ) (e : l → ℝ)
    (hu : Monotone u) (hn : ∀ k, 0 ≤ u k)
    (hv : ∀ a j, u (slot a j) ≤ v j+b+e a)
    (hc : ∑ a, (K a)ᴴ * K a = 1) :
    (diagonal (fun j => ((v j+b : ℝ) : ℂ)) + ∑ a, (e a : ℂ) • ((K a)ᴴ * K a) -
     ∑ a, (K a)ᴴ * diagonal (fun k => (u k : ℂ)) * K a).PosSemidef := by
  let S := univ.image u ∪ univ.image (fun p : l × n => v p.2 + b + e p.1)
  have hs : ∀ x ∈ S, 0 ≤ x := by
    intro x hx
    rcases mem_union.mp hx with hx|hx
    · obtain ⟨k,_,rfl⟩ := mem_image.mp hx
      exact hn k
    · obtain ⟨⟨a,j⟩,_,rfl⟩ := mem_image.mp hx
      exact le_trans (hn _) (hv a j)
  obtain ⟨q,t,c,hc',hp⟩ := finitePrices S hs
  exact reverseStep K slot tri u v b e hu hv hc t c hc'
    (fun k => (hp _ (mem_union_left _ (mem_image_of_mem _ (mem_univ k)))).1)
    (fun a j => (hp _ (mem_union_right _ (mem_image_of_mem _ (mem_univ (a,j))))).1)

end AT05
#print axioms AT05.cappedStep
#print axioms AT05.finitePrices
#print axioms AT05.restore
#print axioms AT05.reverseStep
#print axioms AT05.forwardStep
#print axioms AT05.telescope
#print axioms AT05.flags
#print axioms AT05.maskH
#print axioms AT05.maskI
#print axioms AT05.threshold
#print axioms AT05.layers
#print axioms AT05.cancellation
#print axioms AT05.traceOrder
