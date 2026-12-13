import Holonomy

/- A junction assignment can name both ends of many overlapping cycles.
   Feasible assignments must have a finite-cost realization of every piece.
   All other restrictions are internal to the cost relations. -/
namespace Geometry
open Holonomy

variable {B : Type} {G : Type}

structure Piece (B : Type) where
  possible : B → Nat → Prop
  price : B → Nat
  exact (b : B) : Minimum (possible b) (price b)

-- An unrestricted weighted arm, with arbitrary boundary coordinate maps.
def arm (M : MetricGroup G) (e : Cycle G) (s t : B → G) : Piece B where
  possible b := Path M e.es (s b) (t b)
  price b := e.a * M.len (transfer M (s b) (t b) (hol M e.es))
  exact _ := ⟨concentrate M _ _ _ _ e.hit, fun _ p => lower M p e.small⟩

inductive Built (b : B) : List (Piece B) → Nat → Prop
  | nil : Built b [] 0
  | cons {p ps c d} : p.possible b c → Built b ps d →
      Built b (p :: ps) (c + d)

def value (b : B) (ps : List (Piece B)) := (ps.map (fun p => p.price b)).sum

theorem boundary (b : B) (ps : List (Piece B)) :
    Minimum (Built b ps) (value b ps) := by
  induction ps with
  | nil => exact ⟨Built.nil, fun n _ => Nat.zero_le n⟩
  | cons p ps ih =>
    rw [show value b (p::ps) = p.price b + value b ps by simp [value]]
    refine ⟨Built.cons (p.exact b).1 ih.1, ?_⟩
    intro n hn
    cases hn with
    | cons hp ht => exact Nat.add_le_add ((p.exact b).2 _ hp) (ih.2 _ ht)

theorem junction (ps : List (Piece B)) (b : B)
    (cert : ∀ a, value b ps ≤ value a ps) :
    Minimum (fun n => ∃ a, Built a ps n) (value b ps) := by
  refine ⟨⟨b,(boundary b ps).1⟩, ?_⟩
  rintro n ⟨a,h⟩
  exact Nat.le_trans (cert a) ((boundary a ps).2 n h)

-- Three arms sharing two endpoints, each arm used in two cycles.
theorem halfPacking (a b c ab ac bc : Nat)
    (h : ab ≤ a+b) (i : ac ≤ a+c) (j : bc ≤ b+c) :
    (ab+ac+bc+1)/2 ≤ a+b+c := by omega

-- Direct route. Five prices are gates, extra CX charge, live time,
-- elapsed time, and message distance. The same difference holds on detours.
theorem sevenWins (g e v t d : Nat) :
    7*g+4*e+39*v+24*t+3*d ≤ 9*g+2*e+29*v+19*t+3*d ↔
      2*e+10*v+5*t ≤ 2*g := by omega

theorem detourWins (g e v t d : Nat) :
    9*g+2*e+27*v+18*t+4*d ≤ 9*g+2*e+29*v+19*t+3*d ↔
      d ≤ 2*v+t := by omega

#print axioms arm
#print axioms junction
#print axioms halfPacking
#print axioms sevenWins
#print axioms detourWins

-- Conditional on the independently replayed adder ledgers. g and e price
-- logical work and logical CX, r prices extra adjacent CX, v,t price time.
theorem adderWins (g e r v t : Nat) :
    1481*g + 730*e + 8092*r + 20538560*v + 1026928*t ≤
    1337*g + 586*e + 9544*r + 23573120*v + 1178656*t ↔
    144*(g+e) ≤ 1452*r + 3034560*v + 151728*t := by omega

-- Delete each vertex. The lower bounds on the n smaller graphs sum to at
-- least n*b and each nonnegative residual edge is counted n-2 times.
theorem deleteRound (n b total target : Nat) (_hn : 2 < n)
    (cover : n*b ≤ (n-2)*total) (gap : (n-2)*(target-1) < n*b) :
    target ≤ total := by
  apply Nat.le_of_not_gt
  intro h
  have bad := Nat.mul_le_mul_left (n-2) (show total ≤ target-1 by omega)
  omega

#print axioms adderWins
#print axioms deleteRound
end Geometry
