import Prices

set_option autoImplicit false
noncomputable section
open Matrix Finset AT08
open scoped ComplexOrder
namespace AT09

/-- A fixed program. Pad hidden alternatives with zero rows. Each child
    depends on the visible result alone. The score includes failed work. -/
inductive Program (N O I : Type) where
  | terminal (H : Matrix N N ℂ)
  | act (K : O → I → Matrix N N ℂ) (D : Matrix N N ℂ) (next : O → Program N O I)

variable {N O I : Type} [Fintype N] [Fintype O] [Fintype I] [DecidableEq N]

def bounded : Program N O I → ℝ → Prop
  | .terminal H,b => inRange H b
  | .act K D p,b => (∑ o, ∑ i, (K o i)ᴴ * K o i = 1) ∧ D.PosSemidef ∧
      ∃ a c : ℝ, b = a+c ∧ ((c:ℂ) • (1 : Matrix N N ℂ) - D).PosSemidef ∧
        ∀ o, bounded (p o) a

def value : Program N O I → Matrix N N ℂ → ℝ
  | .terminal H,X => score H X
  | .act K D p,X => (∑ o, value (p o) (send (K o) X)) - score D X

def price : Program N O I → Matrix N N ℂ
  | .terminal H => H
  | .act K D p => pull K (fun o => price (p o)) - D

omit [DecidableEq N] in
theorem representProgram (p : Program N O I) (X : Matrix N N ℂ) :
    value p X = score (price p) X := by
  induction p generalizing X with
  | terminal H => rfl
  | act K D p ih =>
    rw [value,price,scoreSub,pullScore]
    simp_rw [ih]

theorem programRange (p : Program N O I) (b : ℝ) (ok : bounded p b) :
    inRange (price p) b := by
  induction p generalizing b with
  | terminal H => exact ok
  | act K D p ih =>
    rw [bounded] at ok
    obtain ⟨tp,cost,a,c,rfl,cap,children⟩ := ok
    exact paidRange K _ tp D a c (fun o => ih o _ (children o)) cost cap

theorem wholeProgram (p : Program N O I) (b e : ℝ) (hb : 0 ≤ b)
    (ok : bounded p b) (X Y : Matrix N N ℂ) (mass : trace X = trace Y)
    (test : tested X Y e) : value p X - value p Y ≤ (1+b)*e := by
  rw [representProgram,representProgram]
  exact rangeTest _ _ _ _ _ hb (programRange p b ok) mass test

omit [Fintype N] in
theorem stopRange (H : Matrix N N ℂ) (b : ℝ) (hb : 0 ≤ b) (h : effect H) :
    inRange H b :=
  ⟨h.1.add (Matrix.PosSemidef.one.smul (Complex.zero_le_real.mpr hb)),h.2⟩

theorem feeFloor (D X : Matrix N N ℂ) (d : ℝ) (x : X.PosSemidef)
    (floor : (D - (d:ℂ) • (1 : Matrix N N ℂ)).PosSemidef) :
    d*(trace X).re ≤ score D X := by
  have h := scorePos _ _ floor x
  rw [scoreSub,scoreScale] at h
  simpa only [score,Matrix.one_mul] using sub_nonneg.mp h

theorem abortPayment (p : Program N O I) (X D : Matrix N N ℂ)
    (x : X.PosSemidef) (b : ℝ) (ok : bounded p b) (floor : (D - 1).PosSemidef) :
    value p X - score D X ≤ 0 := by
  have h := scorePos _ X (programRange p b ok).2 x
  have f := scorePos _ X floor x
  rw [scoreSub] at h f
  rw [representProgram]
  linarith

end AT09

#print axioms AT09.representProgram
#print axioms AT09.programRange
#print axioms AT09.wholeProgram
#print axioms AT09.stopRange
#print axioms AT09.feeFloor
#print axioms AT09.abortPayment
