import Lean

/-!
CBS-20 local mathematical core. All numerical labels below are integers
after a COMMON POSITIVE scale has cleared the denominators of a local
comparison. This file does not extract a Lean model from the JavaScript
checker. In particular the finite-graph/terminal bridge is an explicit
premise of the induction theorems, rather than an asserted implementation
correctness result. See FORMAL.md for the theorem boundary.
-/

namespace CBS20

/-! ## Exact finite expectations and canonical expression rewrites -/

def wsum {S : Type} : List (Int × S) → (S → Int) → Int
  | [], _ => 0
  | (w, s) :: xs, f => w * f s + wsum xs f

theorem wsum_congr {S : Type} (xs : List (Int × S)) (f g : S → Int)
    (h : ∀ a ∈ xs, f a.2 = g a.2) : wsum xs f = wsum xs g := by
  induction xs with
  | nil => rfl
  | cons a xs ih =>
    have ha := h a (by simp)
    have ht := ih (fun b hb => h b (by simp [hb]))
    simp only [wsum, ha, ht]

theorem wsum_mono {S : Type} (xs : List (Int × S)) (f g : S → Int)
    (h : ∀ a ∈ xs, 0 ≤ a.1 ∧ f a.2 ≤ g a.2) :
    wsum xs f ≤ wsum xs g := by
  induction xs with
  | nil => simp [wsum]
  | cons a xs ih =>
    have ha := h a (by simp)
    have ht := ih (fun b hb => h b (by simp [hb]))
    have hm := Int.mul_le_mul_of_nonneg_left ha.2 ha.1
    change a.1 * f a.2 + wsum xs f ≤ a.1 * g a.2 + wsum xs g
    omega

/-- Equal weighted totals of pointwise ordered labels force equality
on every positive-mass edge. Every listed edge has positive weight. -/
theorem wsum_eq_support {S : Type} (xs : List (Int × S)) (f g : S → Int)
    (pos : ∀ a ∈ xs, 0 < a.1)
    (ord : ∀ a ∈ xs, f a.2 ≤ g a.2)
    (eq : wsum xs f = wsum xs g) :
    ∀ a ∈ xs, f a.2 = g a.2 := by
  induction xs with
  | nil => simp
  | cons a xs ih =>
    have hp := pos a (by simp)
    have ho := ord a (by simp)
    have pTail : ∀ b ∈ xs, 0 < b.1 := fun b hb => pos b (by simp [hb])
    have oTail : ∀ b ∈ xs, f b.2 ≤ g b.2 := fun b hb => ord b (by simp [hb])
    have ht := wsum_mono xs f g (fun b hb => ⟨by have := pTail b hb; omega, oTail b hb⟩)
    have he : a.1 * f a.2 + wsum xs f = a.1 * g a.2 + wsum xs g := eq
    have ha : f a.2 = g a.2 := by
      by_cases hh : f a.2 = g a.2
      · exact hh
      · have hl : f a.2 < g a.2 := by omega
        have hm := Int.mul_lt_mul_of_pos_left hl hp
        omega
    have et : wsum xs f = wsum xs g := by rw [ha] at he; omega
    intro b hb
    rcases List.mem_cons.mp hb with rfl | hb
    · exact ha
    · exact ih pTail oTail et b hb

theorem wsum_permute {S : Type} (xs ys : List (Int × S)) (f : S → Int)
    (h : xs.Perm ys) : wsum xs f = wsum ys f := by
  induction h with
  | nil => rfl
  | cons a _ ih => simp only [wsum]; rw [ih]
  | swap a b xs => simp only [wsum]; omega
  | trans _ _ ih₁ ih₂ => exact ih₁.trans ih₂

/-- Aggregating equal labels is an exact local rewrite. -/
theorem wsum_merge {S : Type} (x : S) (a b : Int)
    (xs : List (Int × S)) (f : S → Int) :
    wsum ((a, x) :: (b, x) :: xs) f =
      wsum ((a + b, x) :: xs) f := by
  simp only [wsum, Int.add_mul]
  omega

theorem wsum_scale {S : Type} (xs : List (Int × S)) (f : S → Int) (k : Int) :
    wsum (xs.map (fun a => (k * a.1, a.2))) f = k * wsum xs f := by
  induction xs with
  | nil => simp [wsum]
  | cons a xs ih =>
    simp only [List.map_cons, wsum, ih, Int.mul_add, Int.mul_assoc]

/-- Cross-multiplied equality of an expression and its common-factor
normalization, with positive denominators. No integer division is used. -/
theorem expression_scale_exact {S : Type} (xs : List (Int × S))
    (f : S → Int) (den k : Int) (hd : 0 < den) (hk : 0 < k) :
    0 < k * den ∧
    wsum (xs.map (fun a => (k * a.1, a.2))) f * den =
      wsum xs f * (k * den) := by
  refine ⟨Int.mul_pos hk hd, ?_⟩
  rw [wsum_scale]
  ac_rfl

/-! ## Cache soundness, including capacity fallback -/

def CacheSound {Key Value : Type} (eval : Key → Value)
    (cache : Key → Option Value) : Prop :=
  ∀ key value, cache key = some value → value = eval key

def memoEval {Key Value : Type} (eval : Key → Value)
    (cache : Key → Option Value) (key : Key) : Value :=
  match cache key with
  | some value => value
  | none => eval key

theorem memo_exact {Key Value : Type} (eval : Key → Value)
    (cache : Key → Option Value) (sound : CacheSound eval cache) (key : Key) :
    memoEval eval cache key = eval key := by
  cases h : cache key with
  | none => simp [memoEval, h]
  | some value => simpa [memoEval, h] using sound key value h

def remember {Key Value : Type} [DecidableEq Key] (eval : Key → Value)
    (cache : Key → Option Value) (key : Key) : Key → Option Value :=
  fun k => if k = key then some (eval key) else cache k

theorem remember_sound {Key Value : Type} [DecidableEq Key]
    (eval : Key → Value) (cache : Key → Option Value)
    (sound : CacheSound eval cache) (key : Key) :
    CacheSound eval (remember eval cache key) := by
  intro k value h
  by_cases hk : k = key
  · subst k
    simpa [remember] using h.symm
  · exact sound k value (by simpa [remember, hk] using h)

def boundedRemember {Key Value : Type} [DecidableEq Key]
    (room : Bool) (eval : Key → Value) (cache : Key → Option Value) (key : Key) :=
  if room then remember eval cache key else cache

theorem bounded_remember_sound {Key Value : Type} [DecidableEq Key]
    (room : Bool) (eval : Key → Value) (cache : Key → Option Value)
    (sound : CacheSound eval cache) (key : Key) :
    CacheSound eval (boundedRemember room eval cache key) := by
  cases room with
  | false => exact sound
  | true => exact remember_sound eval cache sound key

theorem capacity_independent_result {Key Value : Type} [DecidableEq Key]
    (room : Bool) (eval : Key → Value) (cache : Key → Option Value)
    (sound : CacheSound eval cache) (insert query : Key) :
    memoEval eval (boundedRemember room eval cache insert) query = eval query :=
  memo_exact eval _ (bounded_remember_sound room eval cache sound insert) query

/-! ## Scalar faces, equality on support, and lexicographic endpoints -/

structure Face where
  d : Int
  lo : Int
  hi : Int

def FaceRefines (a b : Face) : Prop :=
  a.d ≤ b.d ∧ (a.d = b.d → a.lo ≤ b.lo ∧ b.hi ≤ a.hi)

def FaceOK (actions : List Face) (f : Face) : Prop :=
  (∀ a ∈ actions, f.d ≤ a.d ∧
    (f.d = a.d → f.lo ≤ a.lo ∧ a.hi ≤ f.hi)) ∧
  (∃ a ∈ actions, f.d = a.d ∧ f.lo = a.lo) ∧
  (∃ a ∈ actions, f.d = a.d ∧ f.hi = a.hi)

theorem face_refines_refl (f : Face) : FaceRefines f f := by
  unfold FaceRefines
  omega

theorem face_refines_antisymm (a b : Face)
    (hab : FaceRefines a b) (hba : FaceRefines b a) : a = b := by
  have hd : a.d = b.d := by have := hab.1; have := hba.1; omega
  have hx := hab.2 hd
  have hy := hba.2 hd.symm
  have hl : a.lo = b.lo := by omega
  have hh : a.hi = b.hi := by omega
  cases a
  cases b
  simp_all

def faceSum {S : Type} (fee : Int) (xs : List (Int × S)) (labels : S → Face) : Face :=
  ⟨fee + wsum xs (fun s => (labels s).d),
    wsum xs (fun s => (labels s).lo), wsum xs (fun s => (labels s).hi)⟩

/-- A cheaper matching action preserves the full scalar face order.
The tie conclusion is derived from nonnegative scalar gaps on support. -/
theorem coupled_face_refines {S : Type} (xs : List (Int × S))
    (a b : S → Face) (feeGood feeBad : Int)
    (pos : ∀ x ∈ xs, 0 < x.1)
    (ord : ∀ x ∈ xs, FaceRefines (a x.2) (b x.2))
    (fees : feeGood ≤ feeBad) :
    FaceRefines (faceSum feeGood xs a) (faceSum feeBad xs b) := by
  have scalar := wsum_mono xs (fun s => (a s).d) (fun s => (b s).d)
    (fun x hx => ⟨by have := pos x hx; omega, (ord x hx).1⟩)
  unfold FaceRefines
  simp only [faceSum]
  refine ⟨by omega, ?_⟩
  intro tie
  have sums : wsum xs (fun s => (a s).d) = wsum xs (fun s => (b s).d) := by omega
  have support := wsum_eq_support xs (fun s => (a s).d) (fun s => (b s).d)
    pos (fun x hx => (ord x hx).1) sums
  have low := wsum_mono xs (fun s => (a s).lo) (fun s => (b s).lo)
    (fun x hx => ⟨by have := pos x hx; omega, ((ord x hx).2 (support x hx)).1⟩)
  have high := wsum_mono xs (fun s => (b s).hi) (fun s => (a s).hi)
    (fun x hx => ⟨by have := pos x hx; omega, ((ord x hx).2 (support x hx)).2⟩)
  exact ⟨low, high⟩

/-- Action matching induces the scalar optimum and BOTH tie inequalities. -/
theorem face_bellman_simulation (as bs : List Face) (f g : Face)
    (hf : FaceOK as f) (hg : FaceOK bs g)
    (hmatching : ∀ b ∈ bs, ∃ a ∈ as, FaceRefines a b) : FaceRefines f g := by
  rcases hg.2.1 with ⟨bl, hbl, hdbl, hlbl⟩
  rcases hg.2.2 with ⟨br, hbr, hdbr, hhbr⟩
  rcases hmatching bl hbl with ⟨al, hal, hml⟩
  rcases hmatching br hbr with ⟨ar, har, hmr⟩
  have hfl := hf.1 al hal
  have hfr := hf.1 ar har
  have hdl := hml.1
  have hdr := hmr.1
  refine ⟨by omega, ?_⟩
  intro tie
  have el : al.d = bl.d := by omega
  have er : ar.d = br.d := by omega
  have lf := (hfl.2 (by omega)).1
  have lm := (hml.2 el).1
  have rf := (hfr.2 (by omega)).2
  have rm := (hmr.2 er).2
  exact ⟨by omega, by omega⟩

theorem face_unique (as : List Face) (a b : Face)
    (ha : FaceOK as a) (hb : FaceOK as b) : a = b :=
  face_refines_antisymm a b
    (face_bellman_simulation as as a b ha hb (fun x hx => ⟨x, hx, face_refines_refl x⟩))
    (face_bellman_simulation as as b a hb ha (fun x hx => ⟨x, hx, face_refines_refl x⟩))

/-- A matched concrete action attains the low endpoint whenever its
representative action attains that same global endpoint. -/
theorem matched_low_attains (as : List Face) (f a b : Face)
    (valid : FaceOK as f) (mem : a ∈ as) (hmatch : FaceRefines a b)
    (score : f.d = b.d) (low : f.lo = b.lo) :
    f.d = a.d ∧ f.lo = a.lo := by
  have ha := valid.1 a mem
  have hm := hmatch.1
  have hd : f.d = a.d := by omega
  have hx := (ha.2 hd).1
  have hy := (hmatch.2 (by omega)).1
  exact ⟨hd, by omega⟩

theorem matched_high_attains (as : List Face) (f a b : Face)
    (valid : FaceOK as f) (mem : a ∈ as) (hmatch : FaceRefines a b)
    (score : f.d = b.d) (high : f.hi = b.hi) :
    f.d = a.d ∧ f.hi = a.hi := by
  have ha := valid.1 a mem
  have hm := hmatch.1
  have hd : f.d = a.d := by omega
  have hx := (ha.2 hd).2
  have hy := (hmatch.2 (by omega)).2
  exact ⟨hd, by omega⟩

structure Reach where
  p : Int
  cost : Int

def ReachRefines (a b : Reach) : Prop :=
  b.p ≤ a.p ∧ (a.p = b.p → a.cost ≤ b.cost)

def MaxOK (actions : List Reach) (m : Reach) : Prop :=
  (∀ a ∈ actions, a.p ≤ m.p ∧ (m.p = a.p → m.cost ≤ a.cost)) ∧
  (∃ a ∈ actions, m.p = a.p ∧ m.cost = a.cost)

theorem reach_refines_refl (a : Reach) : ReachRefines a a := by
  unfold ReachRefines
  omega

theorem reach_refines_antisymm (a b : Reach)
    (hab : ReachRefines a b) (hba : ReachRefines b a) : a = b := by
  have hp : a.p = b.p := by have := hab.1; have := hba.1; omega
  have hx := hab.2 hp
  have hy := hba.2 hp.symm
  have hc : a.cost = b.cost := by omega
  cases a
  cases b
  simp_all

def reachSum {S : Type} (fee : Int) (xs : List (Int × S)) (labels : S → Reach) : Reach :=
  ⟨wsum xs (fun s => (labels s).p), fee + wsum xs (fun s => (labels s).cost)⟩

theorem coupled_reach_refines {S : Type} (xs : List (Int × S))
    (a b : S → Reach) (feeGood feeBad : Int)
    (pos : ∀ x ∈ xs, 0 < x.1)
    (ord : ∀ x ∈ xs, ReachRefines (a x.2) (b x.2))
    (fees : feeGood ≤ feeBad) :
    ReachRefines (reachSum feeGood xs a) (reachSum feeBad xs b) := by
  have prob := wsum_mono xs (fun s => (b s).p) (fun s => (a s).p)
    (fun x hx => ⟨by have := pos x hx; omega, (ord x hx).1⟩)
  unfold ReachRefines
  simp only [reachSum]
  refine ⟨prob, ?_⟩
  intro tie
  have support := wsum_eq_support xs (fun s => (b s).p) (fun s => (a s).p)
    pos (fun x hx => (ord x hx).1) tie.symm
  have cost := wsum_mono xs (fun s => (a s).cost) (fun s => (b s).cost)
    (fun x hx => ⟨by have := pos x hx; omega, (ord x hx).2 (support x hx).symm⟩)
  omega

theorem reach_bellman_simulation (as bs : List Reach) (f g : Reach)
    (hf : MaxOK as f) (hg : MaxOK bs g)
    (hmatching : ∀ b ∈ bs, ∃ a ∈ as, ReachRefines a b) : ReachRefines f g := by
  rcases hg.2 with ⟨b, hb, hbp, hbc⟩
  rcases hmatching b hb with ⟨a, ha, hm⟩
  have hf := hf.1 a ha
  have hp := hm.1
  refine ⟨by omega, ?_⟩
  intro tie
  have hc := hf.2 (by omega)
  have hmc := hm.2 (by omega)
  omega

theorem max_unique (as : List Reach) (a b : Reach)
    (ha : MaxOK as a) (hb : MaxOK as b) : a = b :=
  reach_refines_antisymm a b
    (reach_bellman_simulation as as a b ha hb (fun x hx => ⟨x, hx, reach_refines_refl x⟩))
    (reach_bellman_simulation as as b a hb ha (fun x hx => ⟨x, hx, reach_refines_refl x⟩))

theorem matched_max_attains (as : List Reach) (f a b : Reach)
    (valid : MaxOK as f) (mem : a ∈ as) (hmatch : ReachRefines a b)
    (prob : f.p = b.p) (cost : f.cost = b.cost) :
    f.p = a.p ∧ f.cost = a.cost := by
  have ha := valid.1 a mem
  have hm := hmatch.1
  have hp : f.p = a.p := by omega
  have hx := ha.2 hp
  have hy := hmatch.2 (by omega)
  exact ⟨hp, by omega⟩

/-! ## Finite coupling witnesses and Bellman induction -/

/-- A scaled action is the numerator of a common-denominator local
Bellman update. For an ordinary finite rational MDP, choose one positive
common transition denominator D, scale layer h by D^h, and scale the
fee in the update to h+1 by D^(h+1). Terminal is represented by a zero-fee
self-loop of weight D. The algebra below also applies to arbitrary
integer weighted kernels with the stated coupling witnesses. -/
structure ScaledAction (S : Type) where
  fee : Int
  out : List (Int × S)

/-- Exact marginals are stated as equality of finite linear functionals.
They are local distribution identities for every integer test function,
not assumptions about a Bellman optimum or an entire horizon. -/
def Couples {S : Type} (R : S → S → Prop)
    (left right : List (Int × S)) : Prop :=
  ∃ edges : List (Int × (S × S)),
    (∀ x ∈ edges, 0 < x.1) ∧
    (∀ x ∈ edges, R x.2.1 x.2.2) ∧
    (∀ f : S → Int, wsum left f = wsum edges (fun p => f p.1)) ∧
    (∀ f : S → Int, wsum right f = wsum edges (fun p => f p.2))

def ActionMatch {S : Type} (R : S → S → Prop)
    (a b : ScaledAction S) : Prop := a.fee ≤ b.fee ∧ Couples R a.out b.out

def evalFace {S : Type} (labels : S → Face) (a : ScaledAction S) : Face :=
  faceSum a.fee a.out labels

def evalReach {S : Type} (labels : S → Reach) (a : ScaledAction S) : Reach :=
  reachSum a.fee a.out labels

def faceRows {S : Type} (as : List (ScaledAction S)) (labels : S → Face) : List Face :=
  as.map (evalFace labels)

def reachRows {S : Type} (as : List (ScaledAction S)) (labels : S → Reach) : List Reach :=
  as.map (evalReach labels)

theorem coupling_mass_equal {S : Type} (R : S → S → Prop)
    (left right : List (Int × S)) (h : Couples R left right) :
    wsum left (fun _ => 1) = wsum right (fun _ => 1) := by
  rcases h with ⟨edges, _, _, hl, hr⟩
  exact (hl (fun _ => 1)).trans (hr (fun _ => 1)).symm

theorem matched_face_action {S : Type} (R : S → S → Prop)
    (labels : S → Face) (a b : ScaledAction S) (hm : ActionMatch R a b)
    (ordered : ∀ u v, R u v → FaceRefines (labels u) (labels v)) :
    FaceRefines (evalFace labels a) (evalFace labels b) := by
  rcases hm with ⟨fees, edges, pos, rel, left, right⟩
  have h := coupled_face_refines edges (fun p => labels p.1) (fun p => labels p.2)
    a.fee b.fee pos (fun x hx => ordered _ _ (rel x hx)) fees
  have hl : evalFace labels a = faceSum a.fee edges (fun p => labels p.1) := by
    dsimp [evalFace, faceSum]
    rw [left (fun s => (labels s).d), left (fun s => (labels s).lo), left (fun s => (labels s).hi)]
  have hr : evalFace labels b = faceSum b.fee edges (fun p => labels p.2) := by
    dsimp [evalFace, faceSum]
    rw [right (fun s => (labels s).d), right (fun s => (labels s).lo), right (fun s => (labels s).hi)]
  rw [← hl, ← hr] at h
  exact h

theorem matched_reach_action {S : Type} (R : S → S → Prop)
    (labels : S → Reach) (a b : ScaledAction S) (hm : ActionMatch R a b)
    (ordered : ∀ u v, R u v → ReachRefines (labels u) (labels v)) :
    ReachRefines (evalReach labels a) (evalReach labels b) := by
  rcases hm with ⟨fees, edges, pos, rel, left, right⟩
  have h := coupled_reach_refines edges (fun p => labels p.1) (fun p => labels p.2)
    a.fee b.fee pos (fun x hx => ordered _ _ (rel x hx)) fees
  have hl : evalReach labels a = reachSum a.fee edges (fun p => labels p.1) := by
    dsimp [evalReach, reachSum]
    rw [left (fun s => (labels s).p), left (fun s => (labels s).cost)]
  have hr : evalReach labels b = reachSum b.fee edges (fun p => labels p.2) := by
    dsimp [evalReach, reachSum]
    rw [right (fun s => (labels s).p), right (fun s => (labels s).cost)]
  rw [← hl, ← hr] at h
  exact h

theorem terminal_face_boundary (value price unit : Int)
    (positive : 0 < value) (nonnegative : 0 ≤ price) :
    FaceRefines ⟨-price, unit, unit⟩ ⟨value, 0, 0⟩ := by
  unfold FaceRefines
  simp only
  omega

theorem continuation_face_boundary (a b : Int) (ordered : a ≤ b) :
    FaceRefines ⟨a, 0, 0⟩ ⟨b, 0, 0⟩ := by
  unfold FaceRefines
  simp only
  omega

theorem terminal_reach_boundary (value unit : Int) (positive : 0 < unit) :
    ReachRefines ⟨unit, 0⟩ ⟨0, value⟩ := by
  unfold ReachRefines
  simp only
  omega

theorem continuation_reach_boundary (a b : Int) (ordered : a ≤ b) :
    ReachRefines ⟨0, a⟩ ⟨0, b⟩ := by
  unfold ReachRefines
  simp only
  omega

/-- Bellman simulation at every finite horizon, derived from the finite
couplings above. Both face extrema are part of the inductive invariant. -/
theorem coupled_face_simulation {S : Type} (R : S → S → Prop)
    (actions : Nat → S → List (ScaledAction S)) (labels : Nat → S → Face)
    (initial : ∀ u v, R u v → FaceRefines (labels 0 u) (labels 0 v))
    (cover : ∀ h u v, R u v → ∀ b ∈ actions h v,
      ∃ a ∈ actions h u, ActionMatch R a b)
    (valid : ∀ h u, FaceOK (faceRows (actions h u) (labels h)) (labels (h+1) u)) :
    ∀ h u v, R u v → FaceRefines (labels h u) (labels h v) := by
  intro h
  induction h with
  | zero => exact initial
  | succ h ih =>
    intro u v huv
    apply face_bellman_simulation _ _ _ _ (valid h u) (valid h v)
    intro fb hfb
    rcases List.mem_map.mp hfb with ⟨b, hb, rfl⟩
    rcases cover h u v huv b hb with ⟨a, ha, hm⟩
    exact ⟨evalFace (labels h) a, List.mem_map.mpr ⟨a, ha, rfl⟩,
      matched_face_action R (labels h) a b hm ih⟩

theorem coupled_reach_simulation {S : Type} (R : S → S → Prop)
    (actions : Nat → S → List (ScaledAction S)) (labels : Nat → S → Reach)
    (initial : ∀ u v, R u v → ReachRefines (labels 0 u) (labels 0 v))
    (cover : ∀ h u v, R u v → ∀ b ∈ actions h v,
      ∃ a ∈ actions h u, ActionMatch R a b)
    (valid : ∀ h u, MaxOK (reachRows (actions h u) (labels h)) (labels (h+1) u)) :
    ∀ h u v, R u v → ReachRefines (labels h u) (labels h v) := by
  intro h
  induction h with
  | zero => exact initial
  | succ h ih =>
    intro u v huv
    apply reach_bellman_simulation _ _ _ _ (valid h u) (valid h v)
    intro fb hfb
    rcases List.mem_map.mp hfb with ⟨b, hb, rfl⟩
    rcases cover h u v huv b hb with ⟨a, ha, hm⟩
    exact ⟨evalReach (labels h) a, List.mem_map.mpr ⟨a, ha, rfl⟩,
      matched_reach_action R (labels h) a b hm ih⟩

/-! ## Explicit representative push-forward and mutual-star quotient -/

def pushAction {S Q : Type} (project : S → Q) (a : ScaledAction S) : ScaledAction Q :=
  ⟨a.fee, a.out.map (fun x => (x.1, project x.2))⟩

theorem wsum_pushforward {S Q : Type} (xs : List (Int × S))
    (project : S → Q) (f : Q → Int) :
    wsum (xs.map (fun x => (x.1, project x.2))) f = wsum xs (fun s => f (project s)) := by
  induction xs with
  | nil => rfl
  | cons x xs ih => simp only [List.map_cons, wsum, ih]

theorem face_action_push {S Q : Type} (project : S → Q)
    (f : S → Face) (g : Q → Face) (a : ScaledAction S)
    (equal : ∀ s, f s = g (project s)) :
    evalFace f a = evalFace g (pushAction project a) := by
  have he : f = fun s => g (project s) := funext equal
  rw [he]
  simp only [evalFace, faceSum, pushAction, wsum_pushforward]

theorem reach_action_push {S Q : Type} (project : S → Q)
    (f : S → Reach) (g : Q → Reach) (a : ScaledAction S)
    (equal : ∀ s, f s = g (project s)) :
    evalReach f a = evalReach g (pushAction project a) := by
  have he : f = fun s => g (project s) := funext equal
  rw [he]
  simp only [evalReach, reachSum, pushAction, wsum_pushforward]

theorem face_rows_push {S Q : Type} (project : S → Q)
    (f : S → Face) (g : Q → Face) (as : List (ScaledAction S))
    (equal : ∀ s, f s = g (project s)) :
    faceRows as f = faceRows (as.map (pushAction project)) g := by
  induction as with
  | nil => rfl
  | cons a as ih =>
    change evalFace f a :: faceRows as f =
      evalFace g (pushAction project a) :: faceRows (as.map (pushAction project)) g
    rw [face_action_push project f g a equal, ih]

theorem reach_rows_push {S Q : Type} (project : S → Q)
    (f : S → Reach) (g : Q → Reach) (as : List (ScaledAction S))
    (equal : ∀ s, f s = g (project s)) :
    reachRows as f = reachRows (as.map (pushAction project)) g := by
  induction as with
  | nil => rfl
  | cons a as ih =>
    change evalReach f a :: reachRows as f =
      evalReach g (pushAction project a) :: reachRows (as.map (pushAction project)) g
    rw [reach_action_push project f g a equal, ih]

def quotientActions {S Q : Type} (project : S → Q) (representative : Q → S)
    (actions : Nat → S → List (ScaledAction S)) (h : Nat) (q : Q) : List (ScaledAction Q) :=
  (actions h (representative q)).map (pushAction project)

/-- The partition requires only explicit two-way pairs to a class
representative. Transitivity or arbitrary pairwise equivalence is unused.
The global Bellman equality is proved, not assumed as a step premise. -/
theorem mutual_star_face_quotient {S Q : Type} (R : S → S → Prop)
    (project : S → Q) (representative : Q → S)
    (retraction : ∀ q, project (representative q) = q)
    (star : ∀ s, R s (representative (project s)) ∧ R (representative (project s)) s)
    (actions : Nat → S → List (ScaledAction S))
    (labels : Nat → S → Face) (quotient : Nat → Q → Face)
    (initialOrder : ∀ u v, R u v → FaceRefines (labels 0 u) (labels 0 v))
    (initialEqual : ∀ s, labels 0 s = quotient 0 (project s))
    (cover : ∀ h u v, R u v → ∀ b ∈ actions h v,
      ∃ a ∈ actions h u, ActionMatch R a b)
    (valid : ∀ h s, FaceOK (faceRows (actions h s) (labels h)) (labels (h+1) s))
    (qvalid : ∀ h q, FaceOK
      (faceRows (quotientActions project representative actions h q) (quotient h))
      (quotient (h+1) q)) :
    (∀ h s, labels h s = quotient h (project s)) ∧
    (∀ h q, labels h (representative q) = quotient h q) := by
  have sim := coupled_face_simulation R actions labels initialOrder cover valid
  have equal : ∀ h s, labels h s = quotient h (project s) := by
    intro h
    induction h with
    | zero => exact initialEqual
    | succ h ih =>
      intro s
      have member := face_refines_antisymm _ _
        (sim (h+1) _ _ (star s).1) (sim (h+1) _ _ (star s).2)
      have vr := valid h (representative (project s))
      rw [face_rows_push project (labels h) (quotient h)
        (actions h (representative (project s))) ih] at vr
      have representativeEqual := face_unique _ _ _ vr (qvalid h (project s))
      exact member.trans representativeEqual
  refine ⟨equal, ?_⟩
  intro h q
  simpa only [retraction q] using equal h (representative q)

theorem mutual_star_reach_quotient {S Q : Type} (R : S → S → Prop)
    (project : S → Q) (representative : Q → S)
    (retraction : ∀ q, project (representative q) = q)
    (star : ∀ s, R s (representative (project s)) ∧ R (representative (project s)) s)
    (actions : Nat → S → List (ScaledAction S))
    (labels : Nat → S → Reach) (quotient : Nat → Q → Reach)
    (initialOrder : ∀ u v, R u v → ReachRefines (labels 0 u) (labels 0 v))
    (initialEqual : ∀ s, labels 0 s = quotient 0 (project s))
    (cover : ∀ h u v, R u v → ∀ b ∈ actions h v,
      ∃ a ∈ actions h u, ActionMatch R a b)
    (valid : ∀ h s, MaxOK (reachRows (actions h s) (labels h)) (labels (h+1) s))
    (qvalid : ∀ h q, MaxOK
      (reachRows (quotientActions project representative actions h q) (quotient h))
      (quotient (h+1) q)) :
    (∀ h s, labels h s = quotient h (project s)) ∧
    (∀ h q, labels h (representative q) = quotient h q) := by
  have sim := coupled_reach_simulation R actions labels initialOrder cover valid
  have equal : ∀ h s, labels h s = quotient h (project s) := by
    intro h
    induction h with
    | zero => exact initialEqual
    | succ h ih =>
      intro s
      have member := reach_refines_antisymm _ _
        (sim (h+1) _ _ (star s).1) (sim (h+1) _ _ (star s).2)
      have vr := valid h (representative (project s))
      rw [reach_rows_push project (labels h) (quotient h)
        (actions h (representative (project s))) ih] at vr
      have representativeEqual := max_unique _ _ _ vr (qvalid h (project s))
      exact member.trans representativeEqual
  refine ⟨equal, ?_⟩
  intro h q
  simpa only [retraction q] using equal h (representative q)

/-! ## Concrete state-dependent action lifts and finite witness replay -/

def liftPolicy {S Q A B : Type} (project : S → Q) (lift : S → B → A)
    (policy : Nat → Q → B) : Nat → S → A :=
  fun h s => lift s (policy h (project s))

/-- Composition retains the concrete state in the first action lift. -/
theorem policy_lift_composes {S M Q A B C : Type}
    (first : S → M) (second : M → Q)
    (liftFirst : S → B → A) (liftSecond : M → C → B) (policy : Nat → Q → C) :
    liftPolicy first liftFirst (liftPolicy second liftSecond policy) =
      liftPolicy (fun s => second (first s))
        (fun s c => liftFirst s (liftSecond (first s) c)) policy := rfl

theorem composed_action_valid {S M Q A B C : Type}
    (first : S → M) (second : M → Q)
    (liftFirst : S → B → A) (liftSecond : M → C → B)
    (okS : S → A → Prop) (okM : M → B → Prop) (okQ : Q → C → Prop)
    (hFirst : ∀ s b, okM (first s) b → okS s (liftFirst s b))
    (hSecond : ∀ m c, okQ (second m) c → okM m (liftSecond m c))
    (s : S) (c : C) (h : okQ (second (first s)) c) :
    okS s (liftFirst s (liftSecond (first s) c)) :=
  hFirst s _ (hSecond (first s) c h)

def finiteReplay {S A V : Type} (step : (S → V) → (S → A) → S → V)
    (boundary : S → V) (policy : Nat → S → A) : Nat → S → V
  | 0 => boundary
  | h+1 => step (finiteReplay step boundary policy h) (policy (h+1))

/-- Local attaining witnesses evaluate to their checked table at every
finite horizon. The original continuation is the explicit h=0 boundary. -/
theorem finite_witness_replay {S A V : Type}
    (step : (S → V) → (S → A) → S → V) (boundary : S → V)
    (policy : Nat → S → A) (table : Nat → S → V)
    (base : table 0 = boundary)
    (attains : ∀ h, step (table h) (policy (h+1)) = table (h+1)) :
    ∀ h, finiteReplay step boundary policy h = table h := by
  intro h
  induction h with
  | zero => exact base.symm
  | succ h ih =>
    simp only [finiteReplay, ih]
    exact attains h

end CBS20

#print axioms CBS20.wsum_congr
#print axioms CBS20.wsum_mono
#print axioms CBS20.wsum_eq_support
#print axioms CBS20.wsum_permute
#print axioms CBS20.wsum_merge
#print axioms CBS20.wsum_scale
#print axioms CBS20.expression_scale_exact
#print axioms CBS20.memo_exact
#print axioms CBS20.remember_sound
#print axioms CBS20.bounded_remember_sound
#print axioms CBS20.capacity_independent_result
#print axioms CBS20.face_refines_refl
#print axioms CBS20.face_refines_antisymm
#print axioms CBS20.coupled_face_refines
#print axioms CBS20.face_bellman_simulation
#print axioms CBS20.face_unique
#print axioms CBS20.matched_low_attains
#print axioms CBS20.matched_high_attains
#print axioms CBS20.reach_refines_refl
#print axioms CBS20.reach_refines_antisymm
#print axioms CBS20.coupled_reach_refines
#print axioms CBS20.reach_bellman_simulation
#print axioms CBS20.max_unique
#print axioms CBS20.matched_max_attains
#print axioms CBS20.coupling_mass_equal
#print axioms CBS20.matched_face_action
#print axioms CBS20.matched_reach_action
#print axioms CBS20.terminal_face_boundary
#print axioms CBS20.continuation_face_boundary
#print axioms CBS20.terminal_reach_boundary
#print axioms CBS20.continuation_reach_boundary
#print axioms CBS20.coupled_face_simulation
#print axioms CBS20.coupled_reach_simulation
#print axioms CBS20.wsum_pushforward
#print axioms CBS20.face_action_push
#print axioms CBS20.reach_action_push
#print axioms CBS20.face_rows_push
#print axioms CBS20.reach_rows_push
#print axioms CBS20.mutual_star_face_quotient
#print axioms CBS20.mutual_star_reach_quotient
#print axioms CBS20.policy_lift_composes
#print axioms CBS20.composed_action_valid
#print axioms CBS20.finite_witness_replay
