import Checker
namespace SignedClifford

/-!
Small local certificates can be carried through an identical context.
These are explicit scalar homogeneity lemmas; the concrete embedding into
complex tensor products and the normalized unitary interpretation are the
usual matrix-algebra argument, not a formalization of all Qiskit semantics.
-/
theorem homogeneous_context {S A B : Type} (scaleA : S → A → A)
    (scaleB : S → B → B) (F : A → B)
    (linear : ∀ k a, F (scaleA k a) = scaleB k (F a))
    (a b : A) (alpha beta : S) (h : scaleA beta a = scaleA alpha b) :
    scaleB beta (F a) = scaleB alpha (F b) := by
  calc
    scaleB beta (F a) = F (scaleA beta a) := (linear beta a).symm
    _ = F (scaleA alpha b) := congrArg F h
    _ = scaleB alpha (F b) := linear alpha b

-- The entrywise tensor extension, including arbitrary wire reindexing,
-- is multiplication by the corresponding spectator entry.
theorem tensor_entry_context {S : Type} (mul : S → S → S)
    (assoc : ∀ a b c, mul (mul a b) c = mul a (mul b c))
    (a b alpha beta spectator : S) (h : mul beta a = mul alpha b) :
    mul beta (mul a spectator) = mul alpha (mul b spectator) := by
  rw [← assoc, h, assoc]

def sumEntries {S : Type} (zero : S) (add : S → S → S) : List S → S
  | [] => zero
  | a :: rest => add a (sumEntries zero add rest)

-- Matrix multiplication on either side is a finite sum of entrywise
-- products. These laws prove that such a fixed context is homogeneous.
theorem scalar_sum_entries {S : Type} (zero : S) (add mul : S → S → S)
    (mul_zero : ∀ k, mul k zero = zero)
    (distrib : ∀ k a b, mul k (add a b) = add (mul k a) (mul k b))
    (k : S) (xs : List S) :
    mul k (sumEntries zero add xs) = sumEntries zero add (xs.map (mul k)) := by
  induction xs with
  | nil => exact mul_zero k
  | cons a rest ih =>
    simp only [sumEntries, List.map_cons, distrib, ih]

theorem fixed_right_product_context {S : Type} (zero : S) (add mul : S → S → S)
    (mul_zero : ∀ k, mul k zero = zero)
    (distrib : ∀ k a b, mul k (add a b) = add (mul k a) (mul k b))
    (assoc : ∀ a b c, mul (mul a b) c = mul a (mul b c))
    (alpha beta : S) (a b context : Nat → S) (indices : List Nat)
    (h : ∀ i, mul beta (a i) = mul alpha (b i)) :
    mul beta (sumEntries zero add (indices.map (fun i => mul (a i) (context i)))) =
      mul alpha (sumEntries zero add (indices.map (fun i => mul (b i) (context i)))) := by
  rw [scalar_sum_entries zero add mul mul_zero distrib,
      scalar_sum_entries zero add mul mul_zero distrib]
  congr 1
  simp only [List.map_map, Function.comp_def]
  apply List.map_congr_left
  intro i hi
  exact tensor_entry_context mul assoc (a i) (b i) alpha beta (context i) (h i)

#print axioms homogeneous_context
#print axioms tensor_entry_context
#print axioms scalar_sum_entries
#print axioms fixed_right_product_context
end SignedClifford
