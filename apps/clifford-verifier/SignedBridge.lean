import Std
import QuantumDiamond

/-! Signed Weyl semantics and independent exact matrix certificate.
The generator order is X_0..X_(n-1), Z_0..Z_(n-1).
All phases refer to pullback U† P U. -/
namespace HybridClifford

set_option maxRecDepth 100000
set_option maxHeartbeats 0

inductive Gate where
  | h (q : Nat)
  | s (q : Nat)
  | sdg (q : Nat)
  | x (q : Nat)
  | y (q : Nat)
  | z (q : Nat)
  | cx (c t : Nat)
  deriving DecidableEq, Repr

structure Pauli where
  x : Nat
  z : Nat
  k : Nat
  deriving DecidableEq, Repr

def b (m q : Nat) : Nat := if m.testBit q then 1 else 0
def flipMask (m q : Nat) (on : Bool) : Nat :=
  if on then Nat.xor m (2^q) else m

def step (g : Gate) (p : Pauli) : Pauli :=
  match g with
  | .h q =>
    let x := p.x.testBit q
    let z := p.z.testBit q
    ⟨flipMask p.x q (x ^^ z), flipMask p.z q (x ^^ z),
      (p.k + 2 * b p.x q * b p.z q) % 4⟩
  | .s q => ⟨p.x, flipMask p.z q (p.x.testBit q), (p.k + 3*b p.x q)%4⟩
  | .sdg q => ⟨p.x, flipMask p.z q (p.x.testBit q), (p.k + b p.x q)%4⟩
  | .x q => ⟨p.x,p.z,(p.k + 2*b p.z q)%4⟩
  | .z q => ⟨p.x,p.z,(p.k + 2*b p.x q)%4⟩
  | .y q => ⟨p.x,p.z,(p.k + 2*(if p.x.testBit q ^^ p.z.testBit q then 1 else 0))%4⟩
  | .cx c t => ⟨flipMask p.x t (p.x.testBit c),flipMask p.z c (p.z.testBit t),p.k⟩

def pullback (gs : List Gate) (p : Pauli) : Pauli := gs.foldr step p

def generators (n : Nat) : List Pauli :=
  (List.range n).map (fun q => ⟨2^q,0,0⟩) ++
  (List.range n).map (fun q => ⟨0,2^q,0⟩)

def signature (n : Nat) (gs : List Gate) : List Pauli :=
  (generators n).map (pullback gs)

abbrev QSupport := MathCan.Pregeometry.QuantumDiamond.Support

def packSupport (p : QSupport) : Pauli :=
  ⟨(if p.xs then 1 else 0)+(if p.xa then 2 else 0)+(if p.xb then 4 else 0)+(if p.xt then 8 else 0),
    (if p.zs then 1 else 0)+(if p.za then 2 else 0)+(if p.zb then 4 else 0)+(if p.zt then 8 else 0),0⟩

def unpackSupport (p : Pauli) : QSupport :=
  ⟨p.x.testBit 0,p.x.testBit 1,p.x.testBit 2,p.x.testBit 3,
    p.z.testBit 0,p.z.testBit 1,p.z.testBit 2,p.z.testBit 3⟩

def diamond : List Gate := [.cx 0 1,.cx 0 2,.cx 1 3,.cx 2 3]

/-- The exact unsigned projection agrees with the pinned MathCan diamond
on its complete eight-bit support domain. -/
theorem diamond_support_bridge (p : QSupport) :
    unpackSupport (pullback diamond (packSupport p)) =
      MathCan.Pregeometry.QuantumDiamond.pullback p := by
  cases p with
  | mk xs xa xb xt zs za zb zt =>
    cases xs <;> cases xa <;> cases xb <;> cases xt <;>
      cases zs <;> cases za <;> cases zb <;> cases zt <;> decide +kernel

theorem cx_weyl_phase (c t : Nat) (p : Pauli) :
    (step (.cx c t) p).k = p.k := rfl

-- Gaussian integers. An H primitive omits the positive 1/sqrt(2)
-- factor; squared normalization is tracked separately.
abbrev GI := Int × Int
def gzero : GI := (0,0)
def gone : GI := (1,0)
def gadd (a b : GI) : GI := (a.1+b.1,a.2+b.2)
def gneg (a : GI) : GI := (-a.1,-a.2)
def gmul (a b : GI) : GI := (a.1*b.1-a.2*b.2,a.1*b.2+a.2*b.1)
def gconj (a : GI) : GI := (a.1,-a.2)
def gnorm (a : GI) : Int := a.1*a.1+a.2*a.2
def ipow (k : Nat) : GI :=
  match k%4 with
  | 0 => (1,0)
  | 1 => (0,1)
  | 2 => (-1,0)
  | _ => (0,-1)

abbrev Vec := List GI
def amp (v : Vec) (i : Nat) : GI := v.getD i gzero

def gateApply (n : Nat) (g : Gate) (v : Vec) : Vec :=
  (List.range (2^n)).map fun i =>
    match g with
    | .h q =>
      let here := amp v i
      let other := amp v (Nat.xor i (2^q))
      if i.testBit q then gadd other (gneg here) else gadd here other
    | .s q => if i.testBit q then gmul (0,1) (amp v i) else amp v i
    | .sdg q => if i.testBit q then gmul (0,-1) (amp v i) else amp v i
    | .x q => amp v (Nat.xor i (2^q))
    | .z q => if i.testBit q then gneg (amp v i) else amp v i
    | .y q => gmul (if i.testBit q then (0,1) else (0,-1)) (amp v (Nat.xor i (2^q)))
    | .cx c t => amp v (if i.testBit c then Nat.xor i (2^t) else i)

def basis (n j : Nat) : Vec := (List.range (2^n)).map (fun i => if i=j then gone else gzero)
def state (n : Nat) (gs : List Gate) (j : Nat) : Vec := gs.foldl (fun v g => gateApply n g v) (basis n j)
def matrix (n : Nat) (gs : List Gate) : List Vec := (List.range (2^n)).map (state n gs)
def scale (gs : List Gate) : Int :=
  2 ^ (gs.filter (fun g => match g with | .h _ => true | _ => false)).length

def dotParity (n z j : Nat) : Nat :=
  ((List.range n).foldl (fun s q => s + b z q * b j q) 0)%2

def pauliApply (n : Nat) (p : Pauli) (v : Vec) : Vec :=
  (List.range (2^n)).map fun i =>
    let j := Nat.xor i p.x
    gmul (ipow (p.k+2*dotParity n p.z j)) (amp v j)

def col (m : List Vec) (j : Nat) : Vec := m.getD j []
def entry (m : List Vec) (j i : Nat) : GI := amp (col m j) i

/-- Independently check P U e_j = U P' e_j on every computational column.
No unsigned equivalence test is used for certification. -/
def checkImages (n : Nat) (gs : List Gate) (images : List Pauli) : Bool :=
  let m := matrix n gs
  images.length == 2*n &&
    ((generators n).zip images).all (fun (g,p) =>
      (List.range (2^n)).all (fun j =>
        pauliApply n g (col m j) ==
          (col m (Nat.xor j p.x)).map
            (gmul (ipow (p.k+2*dotParity n p.z j)))))

/-- A concrete phase witness for the normalized matrices A/sqrt(sA)
and B/sqrt(sB). Nonzero pivots p,q, cross products A*q=B*p,
and |p|²*sB=|q|²*sA establish equality up to a unit scalar.
The finite checker uses Gaussian-integer equalities only. -/
def globalPhaseCheck (n : Nat) (a b : List Gate) (j i : Nat) : Bool :=
  let A := matrix n a
  let B := matrix n b
  let p := entry A j i
  let q := entry B j i
  decide (j < 2^n ∧ i < 2^n ∧ 0 < gnorm p ∧ 0 < gnorm q) &&
  gnorm p * scale b == gnorm q * scale a &&
  (List.range (2^n)).all (fun k =>
    (List.range (2^n)).all (fun l =>
      gmul (entry A k l) q == gmul (entry B k l) p))

def expectNum (n : Nat) (gs : List Gate) (p : Pauli) : GI :=
  let v := state n gs 0
  let w := pauliApply n p v
  (v.zip w).foldl (fun s (a,b) => gadd s (gmul (gconj a) b)) gzero

def witnessCheck (n : Nat) (a b prep : List Gate) (p : Pauli) (u v : Int) : Bool :=
  decide (u ≠ v) &&
  expectNum n (prep++a) p == (u*scale (prep++a),0) &&
  expectNum n (prep++b) p == (v*scale (prep++b),0)

/-- Generator equality implies that the relative transformation commutes
with each tested operator. This part is independent of matrix dimension. -/
theorem relative_commutes {α : Type} (u ui v vi p : α → α)
    (hu : ∀ x, u (ui x) = x) (hv : ∀ x, v (vi x) = x)
    (h : ∀ x, ui (p (u x)) = vi (p (v x))) :
    ∀ x, p (u (vi x)) = u (vi (p x)) := by
  intro x
  have h' := congrArg u (h (vi x))
  simpa only [hu,hv] using h'

/-- Entrywise commutation with a Z generator forces coefficients
between opposite eigenspaces to vanish, over either integer component. -/
theorem opposite_Z_entry_zero (a : Int) (h : a = -a) : a=0 := by omega

def toggle : Nat → List Bool → List Bool
  | _, [] => []
  | 0, x::xs => (!x)::xs
  | k+1, x::xs => x::toggle k xs

def coord : Nat → List Bool → Bool
  | _, [] => false
  | 0, x::_ => x
  | k+1, _::xs => coord k xs

theorem coord_ext (a b : List Bool) (hl : a.length=b.length)
    (h : ∀ q, q<a.length → coord q a = coord q b) : a=b := by
  induction a generalizing b with
  | nil => cases b <;> simp_all
  | cons x xs ih =>
    cases b with
    | nil => simp at hl
    | cons y ys =>
      have hxy : x=y := by simpa [coord] using h 0 (by simp)
      have hlen : xs.length=ys.length := by simpa using hl
      have ht : xs=ys := by
        apply ih ys hlen
        intro q hq
        simpa [coord] using h (q+1) (by simpa using Nat.succ_lt_succ hq)
      simp [hxy,ht]

/-- A coefficient function invariant under all single-bit flips is constant
on the n-dimensional computational hypercube. -/
theorem cube_constant {α : Type} (n : Nat) (f : List Bool → α)
    (h : ∀ a q, a.length=n → q<n → f (toggle q a)=f a)
    (a b : List Bool) (ha : a.length=n) (hb : b.length=n) : f a=f b := by
  induction n generalizing f a b with
  | zero => cases a <;> cases b <;> simp_all
  | succ n ih =>
    cases a with
    | nil => simp at ha
    | cons x xs =>
      cases b with
      | nil => simp at hb
      | cons y ys =>
        have hxs : xs.length=n := by simpa using ha
        have hys : ys.length=n := by simpa using hb
        have ht : f (x::xs)=f (x::ys) := by
          apply ih (fun z => f (x::z)) _ xs ys hxs hys
          intro z q hz hq
          have hz' : (x::z).length=n+1 := by simp [hz]
          simpa [toggle] using h (x::z) (q+1) hz' (Nat.succ_lt_succ hq)
        have hh : f (x::ys)=f (y::ys) := by
          cases x <;> cases y
          · rfl
          · have h0 := h (false::ys) 0 (by simp [hys]) (by omega)
            simpa [toggle] using h0.symm
          · have h0 := h (false::ys) 0 (by simp [hys]) (by omega)
            simpa [toggle] using h0
          · rfl
        exact ht.trans hh

/-- Explicit signed-generator commutant bridge, for each real or imaginary
integer matrix component. X commutation gives simultaneous bit-flip
invariance. Z commutation gives the opposite-eigenspace sign equation.
Together these force a scalar diagonal matrix on the full basis. -/
theorem scalar_commutant (n : Nat) (W : List Bool → List Bool → Int)
    (hx : ∀ a b q, a.length=n → b.length=n → q<n →
      W (toggle q a) (toggle q b)=W a b)
    (hz : ∀ a b q, a.length=n → b.length=n → q<n →
      coord q a ≠ coord q b → W a b = -W a b)
    (base : List Bool) (hbase : base.length=n)
    (a b : List Bool) (ha : a.length=n) (hb : b.length=n) :
    W a b = if a=b then W base base else 0 := by
  by_cases he : a=b
  · subst b
    rw [if_pos rfl]
    apply cube_constant n (fun x => W x x) _ a base ha hbase
    intro x q hlen hq
    exact hx x x q hlen hlen hq
  · rw [if_neg he]
    have ex : ∃ q, q<n ∧ coord q a ≠ coord q b := by
      classical
      by_cases hExists : ∃ q, q<n ∧ coord q a ≠ coord q b
      · exact hExists
      · apply False.elim
        apply he
        apply coord_ext a b (ha.trans hb.symm)
        intro q hq
        by_cases hEq : coord q a = coord q b
        · exact hEq
        · exact False.elim (hExists ⟨q,by omega,hEq⟩)
    obtain ⟨q,hq,hd⟩ := ex
    exact opposite_Z_entry_zero _ (hz a b q ha hb hq hd)

#print axioms diamond_support_bridge
#print axioms cx_weyl_phase
#print axioms relative_commutes
#print axioms scalar_commutant

end HybridClifford
