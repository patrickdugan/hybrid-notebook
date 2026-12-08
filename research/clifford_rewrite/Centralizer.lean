import Checker

/-!
The algebraic bridge independent of circuit width: computational-basis
matrix-entry consequences of commuting with every X and Z force a scalar
matrix. The hypotheses are exactly the diagonal X-invariance and off-diagonal
Z-sign equations. The concrete certificate also checks the full exact
matrix proportionality and normalized pivot modulus.
-/
namespace SignedClifford
set_option maxHeartbeats 0

def flipAt : Nat → List Bool → List Bool
  | _, [] => []
  | 0, b :: bs => (!b) :: bs
  | i+1, b :: bs => b :: flipAt i bs

def getBit : Nat → List Bool → Bool
  | _, [] => false
  | 0, b :: _ => b
  | i+1, _ :: bs => getBit i bs

theorem unequal_bit (a b : List Bool) (hl : a.length = b.length)
    (hne : a ≠ b) : ∃ i, i < a.length ∧ getBit i a ≠ getBit i b := by
  induction a generalizing b with
  | nil =>
    cases b <;> simp_all
  | cons x xs ih =>
    cases b with
    | nil => simp at hl
    | cons y ys =>
      by_cases he : x = y
      · subst y
        have ht : xs.length = ys.length := by simpa using hl
        have hn : xs ≠ ys := by
          intro e
          apply hne
          rw [e]
        obtain ⟨i, hi, hd⟩ := ih ys ht hn
        refine ⟨i+1, ?_, ?_⟩
        · simp only [List.length_cons]
          omega
        · exact hd
      · exact ⟨0, by simp, he⟩

theorem flip_invariant_constant {α : Type} (n : Nat) (f : List Bool → α)
    (h : ∀ a i, a.length = n → i < n → f (flipAt i a) = f a)
    (a b : List Bool) (ha : a.length = n) (hb : b.length = n) :
    f a = f b := by
  induction n generalizing f a b with
  | zero =>
    have ea : a = [] := by simpa using ha
    have eb : b = [] := by simpa using hb
    rw [ea, eb]
  | succ n ih =>
    cases a with
    | nil => simp at ha
    | cons x xs =>
      cases b with
      | nil => simp at hb
      | cons y ys =>
        have hx : xs.length = n := by simpa using ha
        have hy : ys.length = n := by simpa using hb
        have ht : ∀ z i, z.length = n → i < n →
            (fun v => f (x :: v)) (flipAt i z) = (fun v => f (x :: v)) z := by
          intro z i hz hi
          have hs : (x :: z).length = n+1 := by simp [hz]
          have hi' : i+1 < n+1 := by omega
          exact h (x :: z) (i+1) hs hi'
        have e : f (x :: xs) = f (x :: ys) :=
          ih (fun v => f (x :: v)) ht xs ys hx hy
        calc
          f (x :: xs) = f (x :: ys) := e
          _ = f (y :: ys) := by
            cases x <;> cases y
            · rfl
            · exact (h (false :: ys) 0 (by simp [hy]) (by omega)).symm
            · exact (h (true :: ys) 0 (by simp [hy]) (by omega)).symm
            · rfl

-- If W is a matrix over a scalar system where -w=w implies w=0
-- (in particular C), the two entry equations force W=lambda I.
theorem commuting_generators_scalar {α : Type} (zero : α) (neg : α → α)
    (neg_fixed : ∀ a, neg a = a → a = zero)
    (n : Nat) (W : List Bool → List Bool → α)
    (hx : ∀ a i, a.length = n → i < n →
      W (flipAt i a) (flipAt i a) = W a a)
    (hz : ∀ a b i, a.length = n → b.length = n → i < n →
      getBit i a ≠ getBit i b → neg (W a b) = W a b) :
    ∃ scalar : α, ∀ a b, a.length = n → b.length = n →
      W a b = if a = b then scalar else zero := by
  let ref := List.replicate n false
  refine ⟨W ref ref, ?_⟩
  intro a b ha hb
  by_cases he : a = b
  · subst b
    rw [if_pos rfl]
    exact flip_invariant_constant n (fun v => W v v) hx a ref ha (by simp [ref])
  · have hl : a.length = b.length := ha.trans hb.symm
    obtain ⟨i, hi, hd⟩ := unequal_bit a b hl he
    have hi' : i < n := by omega
    have z : W a b = zero := neg_fixed (W a b) (hz a b i ha hb hi' hd)
    simp [he, z]

-- This is the missing sign-sensitive local bridge for both input signs.
theorem cx_signed_matrix_both (a b : Letter) (neg : Bool) :
    imageOK 2 (gateMat 2 (.cx 0 1)) ⟨neg,[a,b]⟩
      ⟨neg ^^ (cxWord a b).negative, (cxWord a b).letters⟩ = true := by
  cases a <;> cases b <;> cases neg <;> decide +kernel

theorem dropped_z_unsigned_image_rejected :
    imagesOK 1 [.one .z 0] [⟨false,[.x]⟩,⟨false,[.z]⟩] = false := by
  decide +kernel

theorem wrong_dropped_z_expectation_rejected :
    expectationOK 1 [.one .z 0] [.x] 0 1 = false := by decide +kernel

#print axioms unequal_bit
#print axioms flip_invariant_constant
#print axioms commuting_generators_scalar
#print axioms cx_signed_matrix_both
#print axioms dropped_z_unsigned_image_rejected
#print axioms wrong_dropped_z_expectation_rejected
end SignedClifford
