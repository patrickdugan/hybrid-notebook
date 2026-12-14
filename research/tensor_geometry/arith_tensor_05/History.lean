import Stopping

set_option autoImplicit false
noncomputable section
namespace AT05

/-- Conditional classical histories. Split a finite dephased observation
    into binary choices, charging its action before the split. -/
inductive History (A d : ℝ) where
  | abort
  | finish (r : ℝ) (lo : 0 ≤ r) (hi : r ≤ A)
  | coin (p : ℝ) (lo : 0 ≤ p) (hi : p ≤ 1) (x y : History A d)
  | localOp (c : ℝ) (hn : 0 ≤ c) (x : History A d)
  | send (c : ℝ) (hn : d ≤ c) (x : History A d)

variable {A d : ℝ}

def score : History A d → ℝ
  | .abort => 0
  | .finish r _ _ => r
  | .coin p _ _ x y => p*score x+(1-p)*score y
  | .localOp c _ x => score x-c
  | .send c _ x => score x-c

def depth : History A d → ℕ
  | .abort | .finish .. => 0
  | .coin _ _ _ x y => max (depth x) (depth y)
  | .localOp _ _ x => depth x
  | .send _ _ x => depth x+1

def keep (x : History A d) : History A d :=
  if score x < 0 then .abort else x

def cut : History A d → ℕ → History A d
  | .abort, _ => .abort
  | .finish r l h, _ => .finish r l h
  | .coin p l h x y, k => .coin p l h (cut x k) (cut y k)
  | .localOp c h x, k => keep (.localOp c h (cut x k))
  | .send .., 0 => .abort
  | .send c h x, k+1 => keep (.send c h (cut x k))

theorem keepScore (x : History A d) : score (keep x) = max 0 (score x) := by
  unfold keep
  split
  · next h => exact (max_eq_left h.le).symm
  · next h => exact (max_eq_right (le_of_not_gt h)).symm

theorem keepDepth (x : History A d) : depth (keep x) ≤ depth x := by
  unfold keep
  split <;> simp [depth]

theorem cutDepth (x : History A d) (k : ℕ) : depth (cut x k) ≤ k := by
  induction x generalizing k with
  | abort | finish => simp [cut,depth]
  | coin _ _ _ _ _ ih il => simp [cut,depth,ih,il]
  | localOp _ _ _ ih =>
    rw [cut]
    exact (keepDepth _).trans (ih k)
  | send _ _ _ ih =>
    cases k with
    | zero => simp [cut,depth]
    | succ k =>
      rw [cut]
      exact (keepDepth _).trans (Nat.succ_le_succ (ih k))

theorem historyPair (ha : 0 < A) (hd : 0 ≤ d) (hu : d ≤ A)
    (x : History A d) (k : ℕ) : Stop.Pair A d k (score x) (score (cut x k)) := by
  induction x generalizing k with
  | abort => exact .leaf _ _ le_rfl ha.le
  | finish r l h => exact .leaf _ _ l h
  | coin p l h _ _ ih il => exact .mix p l h (ih k) (il k)
  | localOp c h _ ih =>
    rw [cut,keepScore]
    exact .free c h (ih k)
  | send c h _ ih =>
    cases k with
    | zero => exact .cut _ c (Stop.pairBound ha hd hu (ih 0)).1 h
    | succ k =>
      rw [cut,keepScore]
      exact .paid c h (ih k)

theorem truncate (ha : 0 < A) (hd : 0 ≤ d) (hu : d ≤ A)
    (x : History A d) (k : ℕ) :
    depth (cut x k) ≤ k ∧ score x - score (cut x k) ≤ Stop.gap A d k :=
  ⟨cutDepth _ _, (Stop.pairBound ha hd hu (historyPair ha hd hu x k)).2.2.1⟩

/-- The constrained bridge, with the closure under the specific pruning
    transformation made explicit on the admissible class. -/
theorem historyTransfer (ha : 0 < A) (hd : 0 ≤ d) (hu : d ≤ A)
    (U : Set (History A d)) (k : ℕ) (closed : ∀ x ∈ U, cut x k ∈ U)
    (M Mk b V Vk : ℝ) (support : Mk = b-Vk) (weak : b-V ≤ M)
    (full : ∀ z : ℝ, (∀ x ∈ U, score x ≤ z) → V ≤ z)
    (capped : ∀ y ∈ U, depth y ≤ k → score y ≤ Vk) : Mk-M ≤ Stop.gap A d k := by
  have h : V ≤ Vk + Stop.gap A d k := by
    apply full
    intro x hx
    have p := truncate ha hd hu x k
    linarith [capped _ (closed x hx) p.1, p.2]
  linarith

end AT05
#print axioms AT05.keepScore
#print axioms AT05.keepDepth
#print axioms AT05.cutDepth
#print axioms AT05.historyPair
#print axioms AT05.truncate
#print axioms AT05.historyTransfer
