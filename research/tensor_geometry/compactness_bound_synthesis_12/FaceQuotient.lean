import Lean

namespace CBS12

/-- Nonnegative lexicographic gaps. A strictly positive primary
component permits an arbitrary secondary component. -/
def LexNonneg (d p : Int) : Prop := 0 < d ∨ (d = 0 ∧ 0 ≤ p)

theorem lex_add (a b c d : Int)
    (ha : LexNonneg a b) (hc : LexNonneg c d) :
    LexNonneg (a+c) (b+d) := by
  unfold LexNonneg at *
  rcases ha with ha | ⟨ha,hb⟩ <;> rcases hc with hc | ⟨hc,hd⟩ <;> omega

/-- Two lex-nonnegative gaps with zero sum are both zero. -/
theorem lex_zero (a b c d : Int)
    (ha : LexNonneg a b) (hc : LexNonneg c d)
    (h1 : a+c=0) (h2 : b+d=0) :
    a=0 ∧ b=0 ∧ c=0 ∧ d=0 := by
  unfold LexNonneg at *
  rcases ha with ha | ⟨ha,hb⟩ <;> rcases hc with hc | ⟨hc,hd⟩ <;> omega

/-- Positive integer probability mass preserves the lex order.
Common probability denominators can be cleared. -/
theorem lex_scale (w a b : Int) (hw : 0 < w)
    (h : LexNonneg a b) : LexNonneg (w*a) (w*b) := by
  rcases h with h | ⟨ha,hb⟩
  · exact Or.inl (Int.mul_pos hw h)
  · right
    constructor
    · simp [ha]
    · exact Int.mul_nonneg (by omega) hb

theorem merged_mass (a b x : Int) :
    a*x+b*x=(a+b)*x := by
  rw [Int.add_mul]

/-- A positive residual in the secondary coordinate is enough to
separate two representatives on an exactly supported scalar face. -/
theorem secondary_split (p q : Int) (h : p < q) : p ≠ q := by
  omega

/-- For the registered raw Bell-diagonal distribution (13,1,1,1)/16,
bit-parity recurrence accepts mass 200/256 and retains perfect label
mass 170/256. The conditional fidelity is 17/20. -/
theorem recurrence_control :
    (13+1 : Nat)^2+(1+1)^2=200 ∧
    (13 : Nat)^2+1^2=170 ∧
    170*20=17*200 ∧
    200*32=25*256 := by
  decide

/-- Exact model thresholds, using denominator-cleared fidelity fractions. -/
theorem quality_separation :
    (43 : Nat)*25 < 17*64 ∧
    17*81920 ≤ 56201*25 ∧
    3561143*25 < 17*5242880 := by
  decide

#print axioms lex_add
#print axioms lex_zero
#print axioms lex_scale
#print axioms merged_mass
#print axioms secondary_split
#print axioms recurrence_control
#print axioms quality_separation

end CBS12
