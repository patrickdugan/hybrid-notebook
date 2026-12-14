import Std

/- Exact integer certificates for the bidirectional full-kernel pumping
   argument in CARRY_FULL_PRIMITIVE.md. No Mathlib or external oracle. -/
namespace CarryPrimitiveCertificate

abbrev V := Fin 4 → Int
abbrev M := Fin 4 → V
abbrev Letter := Fin 4

def choose4 {α : Type} (a b c d : α) (i : Fin 4) : α :=
  if i.val = 0 then a else if i.val = 1 then b else if i.val = 2 then c else d

def choose2 {α : Type} (a b : α) (i : Fin 2) : α :=
  if i.val = 0 then a else b

def vec (a b c d : Int) : V := choose4 a b c d
def mat (a b c d : V) : M := choose4 a b c d

def dot (u v : V) : Int := u 0 * v 0 + u 1 * v 1 + u 2 * v 2 + u 3 * v 3
def mv (A : M) (v : V) : V := fun i => dot (A i) v
def vm (v : V) (A : M) : V := fun i => dot v (fun j => A j i)
def mul (A B : M) : M := fun i => vm (A i) B

def W : M := mat (vec 1 1 1 1) (vec 1 (-1) 1 (-1))
  (vec 1 1 (-1) (-1)) (vec 1 (-1) (-1) 1)

def adder (c d : Fin 2) : M := fun i j =>
  let x := j.val % 2
  let y := j.val / 2
  let s := x + y + c.val
  if s / 2 = d.val ∧ i.val = x + 2 * (s % 2) then 1 else 0

def B (c d : Fin 2) : M := mul (adder c d) W

def value (a : Letter) : Fin 2 → Int :=
  choose4 (choose2 1 0) (choose2 0 1) (choose2 1 1) (choose2 1 (-1)) a

def ell (a : Letter) : Fin 2 → Int :=
  choose4 (choose2 0 1) (choose2 1 0) (choose2 1 (-1)) (choose2 1 1) a

def act (forward : Bool) (A : M) (v : V) : V :=
  if forward then mv A v else vm v A

def all4 (p : Fin 4 → Bool) : Bool := p 0 && (p 1 && (p 2 && p 3))
def all2 (p : Fin 2 → Bool) : Bool := p 0 && p 1

structure LiftData where
  scale : V
  coeff : Fin 4 → Fin 2 → V

structure ProductData where
  scale : Fin 4 → Fin 2 → Int
  coeff : Fin 4 → Fin 2 → V

def liftOK (f : Bool) (S : M) (a : Letter) (T : M) (w : LiftData) : Bool :=
  all4 (fun j => !(w.scale j == 0) &&
    all2 (fun d => all4 (fun i =>
      (act f (B 0 d) (vm (w.coeff j 0) S) i +
       act f (B 1 d) (vm (w.coeff j 1) S) i) ==
       ell a d * w.scale j * T j i)))

def productOK (S : M) (a : Letter) (T : M) (w : ProductData) : Bool :=
  all4 (fun j => all2 (fun c => !(w.scale j c == 0) &&
    all4 (fun i =>
      w.scale j c * (value a 0 * mv (B c 0) (S j) i +
                     value a 1 * mv (B c 1) (S j) i) ==
      vm (w.coeff j c) T i)))

def LiftStep (f : Bool) (S : M) (a : Letter) (T : M) : Prop :=
  ∃ w : LiftData, liftOK f S a T w = true

def ProductStep (S : M) (a : Letter) (T : M) : Prop :=
  ∃ w : ProductData, productOK S a T w = true

inductive Path (step : M → Letter → M → Prop) : M → List Letter → M → Prop where
  | nil (s : M) : Path step s [] s
  | cons {s t u : M} {a : Letter} {w : List Letter} :
      step s a t → Path step t w u → Path step s (a :: w) u

theorem Path.append {step : M → Letter → M → Prop}
    {s t u : M} {v w : List Letter} (a : Path step s v t)
    (b : Path step t w u) : Path step s (v ++ w) u := by
  induction a with
  | nil _ => exact b
  | cons h _ ih => exact Path.cons h (ih b)

def repeatWord (w : List Letter) : Nat → List Letter
  | 0 => []
  | n+1 => w ++ repeatWord w n

theorem Path.repeat {step : M → Letter → M → Prop} {s : M}
    {w : List Letter} (h : Path step s w s) (n : Nat) :
    Path step s (repeatWord w n) s := by
  induction n with
  | zero => exact Path.nil s
  | succ n ih => exact Path.append h ih

set_option maxRecDepth 4096
set_option maxHeartbeats 0

theorem step0 : LiftStep true (mat (vec 1 0 0 0) (vec 0 1 0 0) (vec 0 0 1 0) (vec 0 0 0 1)) 1 (mat (vec 1 0 0 0) (vec 0 0 1 0) (vec 0 0 0 1) (vec 0 0 0 0)) := by
  exact ⟨{ scale := (vec 4 4 4 1), coeff := (choose4 (choose2 (vec 1 1 1 1) (vec 0 0 0 0)) (choose2 (vec 1 1 (-1) (-1)) (vec 0 0 0 0)) (choose2 (vec 1 (-1) 1 (-1)) (vec 0 0 0 0)) (choose2 (vec 0 0 0 0) (vec 0 0 0 0))) }, by decide⟩

theorem step1 : LiftStep true (mat (vec 1 0 0 0) (vec 0 0 1 0) (vec 0 0 0 1) (vec 0 0 0 0)) 1 (mat (vec 1 0 0 1) (vec 0 0 1 1) (vec 0 0 0 0) (vec 0 0 0 0)) := by
  exact ⟨{ scale := (vec 2 2 1 1), coeff := (choose4 (choose2 (vec 1 1 0 0) (vec 0 0 0 0)) (choose2 (vec 1 0 (-1) 0) (vec 0 0 0 0)) (choose2 (vec 0 0 0 0) (vec 0 0 0 0)) (choose2 (vec 0 0 0 0) (vec 0 0 0 0))) }, by decide⟩

theorem step2 : LiftStep true (mat (vec 1 0 0 1) (vec 0 0 1 1) (vec 0 0 0 0) (vec 0 0 0 0)) 0 (mat (vec 1 0 0 1) (vec 0 1 0 (-1)) (vec 0 0 0 0) (vec 0 0 0 0)) := by
  exact ⟨{ scale := (vec 2 2 1 1), coeff := (choose4 (choose2 (vec 0 0 0 0) (vec 1 (-1) 0 0)) (choose2 (vec 1 (-1) 0 0) (vec (-1) 0 0 0)) (choose2 (vec 0 0 0 0) (vec 0 0 0 0)) (choose2 (vec 0 0 0 0) (vec 0 0 0 0))) }, by decide⟩

theorem step3 : LiftStep true (mat (vec 1 0 0 1) (vec 0 1 0 (-1)) (vec 0 0 0 0) (vec 0 0 0 0)) 0 (mat (vec 1 0 0 (-1)) (vec 0 1 0 1) (vec 0 0 0 0) (vec 0 0 0 0)) := by
  exact ⟨{ scale := (vec 2 2 1 1), coeff := (choose4 (choose2 (vec 0 0 0 0) (vec 0 1 0 0)) (choose2 (vec 0 (-1) 0 0) (vec 1 0 0 0)) (choose2 (vec 0 0 0 0) (vec 0 0 0 0)) (choose2 (vec 0 0 0 0) (vec 0 0 0 0))) }, by decide⟩

theorem step4 : LiftStep true (mat (vec 1 0 0 (-1)) (vec 0 1 0 1) (vec 0 0 0 0) (vec 0 0 0 0)) 1 (mat (vec 1 0 0 (-1)) (vec 0 0 1 1) (vec 0 0 0 0) (vec 0 0 0 0)) := by
  exact ⟨{ scale := (vec 2 2 1 1), coeff := (choose4 (choose2 (vec 0 1 0 0) (vec 0 0 0 0)) (choose2 (vec 1 0 0 0) (vec 0 0 0 0)) (choose2 (vec 0 0 0 0) (vec 0 0 0 0)) (choose2 (vec 0 0 0 0) (vec 0 0 0 0))) }, by decide⟩

theorem step5 : LiftStep true (mat (vec 1 0 0 (-1)) (vec 0 0 1 1) (vec 0 0 0 0) (vec 0 0 0 0)) 1 (mat (vec 1 0 0 1) (vec 0 0 1 1) (vec 0 0 0 0) (vec 0 0 0 0)) := by
  exact ⟨{ scale := (vec 2 2 1 1), coeff := (choose4 (choose2 (vec 1 1 0 0) (vec 0 0 0 0)) (choose2 (vec 1 0 0 0) (vec 0 0 0 0)) (choose2 (vec 0 0 0 0) (vec 0 0 0 0)) (choose2 (vec 0 0 0 0) (vec 0 0 0 0))) }, by decide⟩

theorem step6 : LiftStep true (mat (vec 1 0 0 (-1)) (vec 0 1 0 1) (vec 0 0 0 0) (vec 0 0 0 0)) 0 (mat (vec 1 1 0 0) (vec 0 0 0 0) (vec 0 0 0 0) (vec 0 0 0 0)) := by
  exact ⟨{ scale := (vec 2 1 1 1), coeff := (choose4 (choose2 (vec 0 0 0 0) (vec 1 0 0 0)) (choose2 (vec 0 0 0 0) (vec 0 0 0 0)) (choose2 (vec 0 0 0 0) (vec 0 0 0 0)) (choose2 (vec 0 0 0 0) (vec 0 0 0 0))) }, by decide⟩

theorem step7 : LiftStep false (mat (vec 1 0 0 0) (vec 0 1 0 0) (vec 0 0 1 0) (vec 0 0 0 1)) 0 (mat (vec 1 0 0 (-1)) (vec 0 1 0 (-1)) (vec 0 0 1 (-1)) (vec 0 0 0 0)) := by
  exact ⟨{ scale := (vec 2 2 2 1), coeff := (choose4 (choose2 (vec 0 0 0 0) (vec 1 1 0 0)) (choose2 (vec 0 (-1) 0 0) (vec 1 0 0 0)) (choose2 (vec 0 (-1) 0 0) (vec 0 1 0 0)) (choose2 (vec 0 0 0 0) (vec 0 0 0 0))) }, by decide⟩

theorem step8 : LiftStep false (mat (vec 1 0 0 (-1)) (vec 0 1 0 (-1)) (vec 0 0 1 (-1)) (vec 0 0 0 0)) 0 (mat (vec 0 1 0 (-1)) (vec 0 0 1 (-1)) (vec 0 0 0 0) (vec 0 0 0 0)) := by
  exact ⟨{ scale := (vec 2 2 1 1), coeff := (choose4 (choose2 (vec 0 0 0 0) (vec 1 0 0 0)) (choose2 (vec 0 0 0 0) (vec 0 1 0 0)) (choose2 (vec 0 0 0 0) (vec 0 0 0 0)) (choose2 (vec 0 0 0 0) (vec 0 0 0 0))) }, by decide⟩

theorem step9 : LiftStep false (mat (vec 0 1 0 (-1)) (vec 0 0 1 (-1)) (vec 0 0 0 0) (vec 0 0 0 0)) 1 (mat (vec 0 1 0 1) (vec 0 0 1 1) (vec 0 0 0 0) (vec 0 0 0 0)) := by
  exact ⟨{ scale := (vec 2 2 1 1), coeff := (choose4 (choose2 (vec 1 0 0 0) (vec 0 1 0 0)) (choose2 (vec 1 (-1) 0 0) (vec 0 1 0 0)) (choose2 (vec 0 0 0 0) (vec 0 0 0 0)) (choose2 (vec 0 0 0 0) (vec 0 0 0 0))) }, by decide⟩

theorem step10 : LiftStep false (mat (vec 0 1 0 1) (vec 0 0 1 1) (vec 0 0 0 0) (vec 0 0 0 0)) 1 (mat (vec 1 0 0 (-1)) (vec 0 1 0 1) (vec 0 0 0 0) (vec 0 0 0 0)) := by
  exact ⟨{ scale := (vec 2 2 1 1), coeff := (choose4 (choose2 (vec 0 1 0 0) (vec 0 0 0 0)) (choose2 (vec (-1) 0 0 0) (vec 0 1 0 0)) (choose2 (vec 0 0 0 0) (vec 0 0 0 0)) (choose2 (vec 0 0 0 0) (vec 0 0 0 0))) }, by decide⟩

theorem step11 : LiftStep false (mat (vec 1 0 0 (-1)) (vec 0 1 0 1) (vec 0 0 0 0) (vec 0 0 0 0)) 0 (mat (vec 1 0 0 (-1)) (vec 0 1 0 (-1)) (vec 0 0 0 0) (vec 0 0 0 0)) := by
  exact ⟨{ scale := (vec 2 2 1 1), coeff := (choose4 (choose2 (vec 0 0 0 0) (vec 1 1 0 0)) (choose2 (vec 0 0 0 0) (vec 1 0 0 0)) (choose2 (vec 0 0 0 0) (vec 0 0 0 0)) (choose2 (vec 0 0 0 0) (vec 0 0 0 0))) }, by decide⟩

theorem step12 : LiftStep false (mat (vec 1 0 0 (-1)) (vec 0 1 0 (-1)) (vec 0 0 0 0) (vec 0 0 0 0)) 0 (mat (vec 0 1 0 (-1)) (vec 0 0 1 (-1)) (vec 0 0 0 0) (vec 0 0 0 0)) := by
  exact ⟨{ scale := (vec 2 2 1 1), coeff := (choose4 (choose2 (vec 0 0 0 0) (vec 1 0 0 0)) (choose2 (vec 0 0 0 0) (vec 0 1 0 0)) (choose2 (vec 0 0 0 0) (vec 0 0 0 0)) (choose2 (vec 0 0 0 0) (vec 0 0 0 0))) }, by decide⟩

theorem step13 : LiftStep false (mat (vec 1 0 0 (-1)) (vec 0 1 0 1) (vec 0 0 0 0) (vec 0 0 0 0)) 1 (mat (vec 0 1 0 1) (vec 0 0 0 0) (vec 0 0 0 0) (vec 0 0 0 0)) := by
  exact ⟨{ scale := (vec 2 1 1 1), coeff := (choose4 (choose2 (vec 1 0 0 0) (vec 0 0 0 0)) (choose2 (vec 0 0 0 0) (vec 0 0 0 0)) (choose2 (vec 0 0 0 0) (vec 0 0 0 0)) (choose2 (vec 0 0 0 0) (vec 0 0 0 0))) }, by decide⟩

theorem step14 : ProductStep (mat (vec 1 0 0 0) (vec 0 1 0 0) (vec 0 0 1 0) (vec 0 0 0 1)) 0 (mat (vec 1 0 0 0) (vec 0 0 1 0) (vec 0 0 0 1) (vec 0 0 0 0)) := by
  exact ⟨{ scale := (choose4 (choose2 1 1) (choose2 1 1) (choose2 1 1) (choose2 1 1)), coeff := (choose4 (choose2 (vec 1 1 1 0) (vec 0 1 0 0)) (choose2 (vec 1 1 (-1) 0) (vec 0 1 0 0)) (choose2 (vec 1 (-1) 1 0) (vec 0 1 0 0)) (choose2 (vec 1 (-1) (-1) 0) (vec 0 1 0 0))) }, by decide⟩

theorem step15 : ProductStep (mat (vec 1 0 0 0) (vec 0 0 1 0) (vec 0 0 0 1) (vec 0 0 0 0)) 2 (mat (vec 1 0 0 1) (vec 0 1 0 (-1)) (vec 0 0 1 1) (vec 0 0 0 0)) := by
  exact ⟨{ scale := (choose4 (choose2 1 1) (choose2 1 1) (choose2 1 1) (choose2 1 1)), coeff := (choose4 (choose2 (vec 1 1 1 0) (vec 1 1 1 0)) (choose2 (vec 1 (-1) (-1) 0) (vec (-1) 1 1 0)) (choose2 (vec 1 1 (-1) 0) (vec (-1) (-1) 1 0)) (choose2 (vec 0 0 0 0) (vec 0 0 0 0))) }, by decide⟩

theorem step16 : ProductStep (mat (vec 1 0 0 1) (vec 0 1 0 (-1)) (vec 0 0 1 1) (vec 0 0 0 0)) 0 (mat (vec 1 0 0 0) (vec 0 0 1 0) (vec 0 0 0 0) (vec 0 0 0 0)) := by
  exact ⟨{ scale := (choose4 (choose2 1 1) (choose2 1 1) (choose2 1 1) (choose2 1 1)), coeff := (choose4 (choose2 (vec 2 0 0 0) (vec 0 2 0 0)) (choose2 (vec 0 2 0 0) (vec 0 0 0 0)) (choose2 (vec 2 (-2) 0 0) (vec 0 2 0 0)) (choose2 (vec 0 0 0 0) (vec 0 0 0 0))) }, by decide⟩

theorem step17 : ProductStep (mat (vec 1 0 0 0) (vec 0 0 1 0) (vec 0 0 0 0) (vec 0 0 0 0)) 2 (mat (vec 1 0 0 1) (vec 0 1 1 0) (vec 0 0 0 0) (vec 0 0 0 0)) := by
  exact ⟨{ scale := (choose4 (choose2 1 1) (choose2 1 1) (choose2 1 1) (choose2 1 1)), coeff := (choose4 (choose2 (vec 1 1 0 0) (vec 1 1 0 0)) (choose2 (vec 1 (-1) 0 0) (vec (-1) 1 0 0)) (choose2 (vec 0 0 0 0) (vec 0 0 0 0)) (choose2 (vec 0 0 0 0) (vec 0 0 0 0))) }, by decide⟩

theorem step18 : ProductStep (mat (vec 1 0 0 1) (vec 0 1 1 0) (vec 0 0 0 0) (vec 0 0 0 0)) 1 (mat (vec 0 1 0 0) (vec 0 0 0 1) (vec 0 0 0 0) (vec 0 0 0 0)) := by
  exact ⟨{ scale := (choose4 (choose2 1 1) (choose2 1 1) (choose2 1 1) (choose2 1 1)), coeff := (choose4 (choose2 (vec 2 0 0 0) (vec 0 2 0 0)) (choose2 (vec (-2) 0 0 0) (vec 0 (-2) 0 0)) (choose2 (vec 0 0 0 0) (vec 0 0 0 0)) (choose2 (vec 0 0 0 0) (vec 0 0 0 0))) }, by decide⟩

theorem step19 : ProductStep (mat (vec 0 1 0 0) (vec 0 0 0 1) (vec 0 0 0 0) (vec 0 0 0 0)) 3 (mat (vec 1 0 0 (-1)) (vec 0 1 1 0) (vec 0 0 0 0) (vec 0 0 0 0)) := by
  exact ⟨{ scale := (choose4 (choose2 1 1) (choose2 1 1) (choose2 1 1) (choose2 1 1)), coeff := (choose4 (choose2 (vec 1 1 0 0) (vec (-1) 1 0 0)) (choose2 (vec 1 (-1) 0 0) (vec 1 1 0 0)) (choose2 (vec 0 0 0 0) (vec 0 0 0 0)) (choose2 (vec 0 0 0 0) (vec 0 0 0 0))) }, by decide⟩

theorem step20 : ProductStep (mat (vec 1 0 0 (-1)) (vec 0 1 1 0) (vec 0 0 0 0) (vec 0 0 0 0)) 3 (mat (vec 1 1 0 0) (vec 0 0 1 1) (vec 0 0 0 0) (vec 0 0 0 0)) := by
  exact ⟨{ scale := (choose4 (choose2 1 1) (choose2 1 1) (choose2 1 1) (choose2 1 1)), coeff := (choose4 (choose2 (vec 0 2 0 0) (vec (-2) 0 0 0)) (choose2 (vec 2 0 0 0) (vec 0 2 0 0)) (choose2 (vec 0 0 0 0) (vec 0 0 0 0)) (choose2 (vec 0 0 0 0) (vec 0 0 0 0))) }, by decide⟩

theorem step21 : ProductStep (mat (vec 1 1 0 0) (vec 0 0 1 1) (vec 0 0 0 0) (vec 0 0 0 0)) 1 (mat (vec 1 0 0 0) (vec 0 0 0 0) (vec 0 0 0 0) (vec 0 0 0 0)) := by
  exact ⟨{ scale := (choose4 (choose2 1 1) (choose2 1 1) (choose2 1 1) (choose2 1 1)), coeff := (choose4 (choose2 (vec 0 0 0 0) (vec 2 0 0 0)) (choose2 (vec 0 0 0 0) (vec (-2) 0 0 0)) (choose2 (vec 0 0 0 0) (vec 0 0 0 0)) (choose2 (vec 0 0 0 0) (vec 0 0 0 0))) }, by decide⟩

theorem step22 : ProductStep (mat (vec 1 0 0 0) (vec 0 0 0 0) (vec 0 0 0 0) (vec 0 0 0 0)) 2 (mat (vec 1 1 1 1) (vec 0 0 0 0) (vec 0 0 0 0) (vec 0 0 0 0)) := by
  exact ⟨{ scale := (choose4 (choose2 1 1) (choose2 1 1) (choose2 1 1) (choose2 1 1)), coeff := (choose4 (choose2 (vec 1 0 0 0) (vec 1 0 0 0)) (choose2 (vec 0 0 0 0) (vec 0 0 0 0)) (choose2 (vec 0 0 0 0) (vec 0 0 0 0)) (choose2 (vec 0 0 0 0) (vec 0 0 0 0))) }, by decide⟩

theorem step23 : ProductStep (mat (vec 1 1 1 1) (vec 0 0 0 0) (vec 0 0 0 0) (vec 0 0 0 0)) 0 (mat (vec 1 0 0 0) (vec 0 0 1 0) (vec 0 0 0 0) (vec 0 0 0 0)) := by
  exact ⟨{ scale := (choose4 (choose2 1 1) (choose2 1 1) (choose2 1 1) (choose2 1 1)), coeff := (choose4 (choose2 (vec 4 0 0 0) (vec 0 4 0 0)) (choose2 (vec 0 0 0 0) (vec 0 0 0 0)) (choose2 (vec 0 0 0 0) (vec 0 0 0 0)) (choose2 (vec 0 0 0 0) (vec 0 0 0 0))) }, by decide⟩

theorem step24 : ProductStep (mat (vec 1 0 0 0) (vec 0 0 1 0) (vec 0 0 0 0) (vec 0 0 0 0)) 3 (mat (vec 1 0 0 1) (vec 0 1 (-1) 0) (vec 0 0 0 0) (vec 0 0 0 0)) := by
  exact ⟨{ scale := (choose4 (choose2 1 1) (choose2 1 1) (choose2 1 1) (choose2 1 1)), coeff := (choose4 (choose2 (vec 1 (-1) 0 0) (vec (-1) (-1) 0 0)) (choose2 (vec 1 1 0 0) (vec 1 (-1) 0 0)) (choose2 (vec 0 0 0 0) (vec 0 0 0 0)) (choose2 (vec 0 0 0 0) (vec 0 0 0 0))) }, by decide⟩

theorem step25 : ProductStep (mat (vec 1 0 0 1) (vec 0 1 (-1) 0) (vec 0 0 0 0) (vec 0 0 0 0)) 3 (mat (vec 1 (-1) 0 0) (vec 0 0 1 (-1)) (vec 0 0 0 0) (vec 0 0 0 0)) := by
  exact ⟨{ scale := (choose4 (choose2 1 1) (choose2 1 1) (choose2 1 1) (choose2 1 1)), coeff := (choose4 (choose2 (vec 2 0 0 0) (vec 0 2 0 0)) (choose2 (vec 0 2 0 0) (vec (-2) 0 0 0)) (choose2 (vec 0 0 0 0) (vec 0 0 0 0)) (choose2 (vec 0 0 0 0) (vec 0 0 0 0))) }, by decide⟩

theorem step26 : ProductStep (mat (vec 1 (-1) 0 0) (vec 0 0 1 (-1)) (vec 0 0 0 0) (vec 0 0 0 0)) 1 (mat (vec 0 1 0 0) (vec 0 0 0 1) (vec 0 0 0 0) (vec 0 0 0 0)) := by
  exact ⟨{ scale := (choose4 (choose2 1 1) (choose2 1 1) (choose2 1 1) (choose2 1 1)), coeff := (choose4 (choose2 (vec 2 0 0 0) (vec 2 2 0 0)) (choose2 (vec (-2) 0 0 0) (vec 2 (-2) 0 0)) (choose2 (vec 0 0 0 0) (vec 0 0 0 0)) (choose2 (vec 0 0 0 0) (vec 0 0 0 0))) }, by decide⟩

theorem step27 : ProductStep (mat (vec 1 1 1 1) (vec 0 0 0 0) (vec 0 0 0 0) (vec 0 0 0 0)) 1 (mat (vec 0 0 0 0) (vec 0 0 0 0) (vec 0 0 0 0) (vec 0 0 0 0)) := by
  exact ⟨{ scale := (choose4 (choose2 1 1) (choose2 1 1) (choose2 1 1) (choose2 1 1)), coeff := (choose4 (choose2 (vec 0 0 0 0) (vec 0 0 0 0)) (choose2 (vec 0 0 0 0) (vec 0 0 0 0)) (choose2 (vec 0 0 0 0) (vec 0 0 0 0)) (choose2 (vec 0 0 0 0) (vec 0 0 0 0))) }, by decide⟩

theorem fstart : Path (LiftStep true) (mat (vec 1 0 0 0) (vec 0 1 0 0) (vec 0 0 1 0) (vec 0 0 0 1)) [1, 1, 0, 0] (mat (vec 1 0 0 (-1)) (vec 0 1 0 1) (vec 0 0 0 0) (vec 0 0 0 0)) :=
  (Path.cons step0 (Path.cons step1 (Path.cons step2 (Path.cons step3 (Path.nil (mat (vec 1 0 0 (-1)) (vec 0 1 0 1) (vec 0 0 0 0) (vec 0 0 0 0)))))))

theorem floop : Path (LiftStep true) (mat (vec 1 0 0 (-1)) (vec 0 1 0 1) (vec 0 0 0 0) (vec 0 0 0 0)) [1, 1, 0, 0] (mat (vec 1 0 0 (-1)) (vec 0 1 0 1) (vec 0 0 0 0) (vec 0 0 0 0)) :=
  (Path.cons step4 (Path.cons step5 (Path.cons step2 (Path.cons step3 (Path.nil (mat (vec 1 0 0 (-1)) (vec 0 1 0 1) (vec 0 0 0 0) (vec 0 0 0 0)))))))

theorem fend : Path (LiftStep true) (mat (vec 1 0 0 (-1)) (vec 0 1 0 1) (vec 0 0 0 0) (vec 0 0 0 0)) [0] (mat (vec 1 1 0 0) (vec 0 0 0 0) (vec 0 0 0 0) (vec 0 0 0 0)) :=
  (Path.cons step6 (Path.nil (mat (vec 1 1 0 0) (vec 0 0 0 0) (vec 0 0 0 0) (vec 0 0 0 0))))

theorem rstart : Path (LiftStep false) (mat (vec 1 0 0 0) (vec 0 1 0 0) (vec 0 0 1 0) (vec 0 0 0 1)) [0, 0, 1, 1] (mat (vec 1 0 0 (-1)) (vec 0 1 0 1) (vec 0 0 0 0) (vec 0 0 0 0)) :=
  (Path.cons step7 (Path.cons step8 (Path.cons step9 (Path.cons step10 (Path.nil (mat (vec 1 0 0 (-1)) (vec 0 1 0 1) (vec 0 0 0 0) (vec 0 0 0 0)))))))

theorem rloop : Path (LiftStep false) (mat (vec 1 0 0 (-1)) (vec 0 1 0 1) (vec 0 0 0 0) (vec 0 0 0 0)) [0, 0, 1, 1] (mat (vec 1 0 0 (-1)) (vec 0 1 0 1) (vec 0 0 0 0) (vec 0 0 0 0)) :=
  (Path.cons step11 (Path.cons step12 (Path.cons step9 (Path.cons step10 (Path.nil (mat (vec 1 0 0 (-1)) (vec 0 1 0 1) (vec 0 0 0 0) (vec 0 0 0 0)))))))

theorem rend : Path (LiftStep false) (mat (vec 1 0 0 (-1)) (vec 0 1 0 1) (vec 0 0 0 0) (vec 0 0 0 0)) [0, 0, 1, 1, 1] (mat (vec 0 1 0 1) (vec 0 0 0 0) (vec 0 0 0 0) (vec 0 0 0 0)) :=
  (Path.cons step11 (Path.cons step12 (Path.cons step9 (Path.cons step10 (Path.cons step13 (Path.nil (mat (vec 0 1 0 1) (vec 0 0 0 0) (vec 0 0 0 0) (vec 0 0 0 0))))))))

theorem nstart : Path ProductStep (mat (vec 1 0 0 0) (vec 0 1 0 0) (vec 0 0 1 0) (vec 0 0 0 1)) [0, 2, 0, 2, 1] (mat (vec 0 1 0 0) (vec 0 0 0 1) (vec 0 0 0 0) (vec 0 0 0 0)) :=
  (Path.cons step14 (Path.cons step15 (Path.cons step16 (Path.cons step17 (Path.cons step18 (Path.nil (mat (vec 0 1 0 0) (vec 0 0 0 1) (vec 0 0 0 0) (vec 0 0 0 0))))))))

theorem nloop : Path ProductStep (mat (vec 0 1 0 0) (vec 0 0 0 1) (vec 0 0 0 0) (vec 0 0 0 0)) [3, 3, 1, 2, 0, 3, 3, 1] (mat (vec 0 1 0 0) (vec 0 0 0 1) (vec 0 0 0 0) (vec 0 0 0 0)) :=
  (Path.cons step19 (Path.cons step20 (Path.cons step21 (Path.cons step22 (Path.cons step23 (Path.cons step24 (Path.cons step25 (Path.cons step26 (Path.nil (mat (vec 0 1 0 0) (vec 0 0 0 1) (vec 0 0 0 0) (vec 0 0 0 0)))))))))))

theorem nend : Path ProductStep (mat (vec 0 1 0 0) (vec 0 0 0 1) (vec 0 0 0 0) (vec 0 0 0 0)) [3, 3, 1, 2, 1] (mat (vec 0 0 0 0) (vec 0 0 0 0) (vec 0 0 0 0) (vec 0 0 0 0)) :=
  (Path.cons step19 (Path.cons step20 (Path.cons step21 (Path.cons step22 (Path.cons step27 (Path.nil (mat (vec 0 0 0 0) (vec 0 0 0 0) (vec 0 0 0 0) (vec 0 0 0 0))))))))

theorem forwardPumped (j : Nat) : Path (LiftStep true) (mat (vec 1 0 0 0) (vec 0 1 0 0) (vec 0 0 1 0) (vec 0 0 0 1)) ([1, 1, 0, 0] ++ repeatWord [1, 1, 0, 0] j ++ [0]) (mat (vec 1 1 0 0) (vec 0 0 0 0) (vec 0 0 0 0) (vec 0 0 0 0)) := by
  exact Path.append (Path.append fstart (Path.repeat floop j)) fend

theorem backwardPumped (j : Nat) : Path (LiftStep false) (mat (vec 1 0 0 0) (vec 0 1 0 0) (vec 0 0 1 0) (vec 0 0 0 1)) ([0, 0, 1, 1] ++ repeatWord [0, 0, 1, 1] j ++ [0, 0, 1, 1, 1]) (mat (vec 0 1 0 1) (vec 0 0 0 0) (vec 0 0 0 0) (vec 0 0 0 0)) := by
  exact Path.append (Path.append rstart (Path.repeat rloop j)) rend

theorem nullPumped (j : Nat) : Path ProductStep (mat (vec 1 0 0 0) (vec 0 1 0 0) (vec 0 0 1 0) (vec 0 0 0 1)) ([0, 2, 0, 2, 1] ++ repeatWord [3, 3, 1, 2, 0, 3, 3, 1] j ++ [3, 3, 1, 2, 1]) (mat (vec 0 0 0 0) (vec 0 0 0 0) (vec 0 0 0 0) (vec 0 0 0 0)) := by
  exact Path.append (Path.append nstart (Path.repeat nloop j)) nend

def pairLetter (a b : Letter) : Int :=
  ell a 0 * value b 0 + ell a 1 * value b 1

def pairBlock (m w : List Letter) : Int :=
  (List.zipWith pairLetter m w).foldl (fun a b => a*b) 1

theorem prefixPair : pairBlock [1,1,1,0,0] [0,2,0,2,1] = 1 := by decide
theorem loopPair : pairBlock [1,1,0,0,1,1,0,0] [3,3,1,2,0,3,3,1] = -1 := by decide
theorem suffixPair : pairBlock [1,1,0,0,0] [3,3,1,2,1] = 1 := by decide

def pairPower : Nat → Int
  | 0 => 1
  | n+1 => -pairPower n

theorem pairPower_ne_zero (n : Nat) : pairPower n ≠ 0 := by
  induction n with
  | zero => decide
  | succ n ih => simpa [pairPower] using ih

#print axioms forwardPumped
#print axioms backwardPumped
#print axioms nullPumped
#print axioms prefixPair
#print axioms loopPair
#print axioms suffixPair
#print axioms pairPower_ne_zero
end CarryPrimitiveCertificate
