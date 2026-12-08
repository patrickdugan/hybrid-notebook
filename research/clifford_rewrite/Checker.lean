import QuantumDiamond

/-!
CPU-only exact Clifford certificates. Gaussian integer representatives of H and
SX omit nonzero scalar factors. All matrix arithmetic is exact. The projective
certificate cross-multiplies a nonzero pivot and checks its norm ratio, so
after normalization it establishes equality up to a unit-modulus scalar.
-/
namespace SignedClifford
set_option maxRecDepth 100000
set_option maxHeartbeats 0

inductive Letter where
  | i | x | y | z
  deriving DecidableEq, Repr, Inhabited

structure Word where
  negative : Bool
  letters : List Letter
  deriving DecidableEq, Repr, Inhabited

def bx : Letter → Bool
  | .x | .y => true
  | _ => false
def bz : Letter → Bool
  | .z | .y => true
  | _ => false
def fromBits : Bool → Bool → Letter
  | false, false => .i
  | true, false => .x
  | true, true => .y
  | false, true => .z

-- For Hermitian tensor letters I,X,Y,Z (Y = i X Z), the raw
-- CNOT support update must carry this extra parity.
def cxSign (xc zc xt zt : Bool) : Bool :=
  xc && zt && (xt ^^ zc ^^ true)

def cxWord (a b : Letter) : Word :=
  ⟨cxSign (bx a) (bz a) (bx b) (bz b),
    [fromBits (bx a) (bz a ^^ bz b),
     fromBits (bx b ^^ bx a) (bz b)]⟩

open MathCan.Pregeometry.QuantumDiamond
-- Keep the original module's namespace for the imported definitions.


structure SignedSupport where
  support : MathCan.Pregeometry.QuantumDiamond.Support
  negative : Bool
  deriving DecidableEq

def liftSA (p : SignedSupport) : SignedSupport :=
  ⟨MathCan.Pregeometry.QuantumDiamond.cxSA p.support, p.negative ^^
    cxSign p.support.xs p.support.zs p.support.xa p.support.za⟩
def liftSB (p : SignedSupport) : SignedSupport :=
  ⟨MathCan.Pregeometry.QuantumDiamond.cxSB p.support, p.negative ^^
    cxSign p.support.xs p.support.zs p.support.xb p.support.zb⟩
def liftAT (p : SignedSupport) : SignedSupport :=
  ⟨MathCan.Pregeometry.QuantumDiamond.cxAT p.support, p.negative ^^
    cxSign p.support.xa p.support.za p.support.xt p.support.zt⟩
def liftBT (p : SignedSupport) : SignedSupport :=
  ⟨MathCan.Pregeometry.QuantumDiamond.cxBT p.support, p.negative ^^
    cxSign p.support.xb p.support.zb p.support.xt p.support.zt⟩
def signedPullback (p : SignedSupport) : SignedSupport :=
  liftSA (liftSB (liftAT (liftBT p)))

theorem signed_support_bridge (p : SignedSupport) :
    (signedPullback p).support = MathCan.Pregeometry.QuantumDiamond.pullback p.support := rfl

theorem signed_target_pullback (x z neg : Bool) :
    signedPullback ⟨MathCan.Pregeometry.QuantumDiamond.target x z, neg⟩ =
      ⟨⟨false, false, false, x, false, z, z, z⟩, neg⟩ := by
  cases x <;> cases z <;> cases neg <;> decide +kernel

-- Exact Gaussian integer arithmetic. No numerical tolerance.
structure G where
  re : Int
  im : Int
  deriving DecidableEq, Repr, Inhabited
def gz : G := ⟨0,0⟩
def go : G := ⟨1,0⟩
def gi : G := ⟨0,1⟩
def gneg (a : G) : G := ⟨-a.re,-a.im⟩
def gadd (a b : G) : G := ⟨a.re+b.re,a.im+b.im⟩
def gmul (a b : G) : G := ⟨a.re*b.re-a.im*b.im,a.re*b.im+a.im*b.re⟩
def gconj (a : G) : G := ⟨a.re,-a.im⟩
def normSq (a : G) : Int := a.re*a.re+a.im*a.im
def realG (a : Int) : G := ⟨a,0⟩
def signed (negative : Bool) (a : G) : G := if negative then gneg a else a
def gsum (xs : List G) : G := xs.foldl gadd gz

inductive One where
  | h | s | sdg | x | y | z | sx | sxdg
  deriving DecidableEq, Repr, Inhabited
inductive Gate where
  | one (kind : One) (q : Nat)
  | cx (control target : Nat)
  | cz (a b : Nat)
  | swap (a b : Nat)
  deriving DecidableEq, Repr, Inhabited

def validGate (n : Nat) : Gate → Bool
  | .one _ q => decide (q < n)
  | .cx a b | .cz a b | .swap a b => decide (a < n ∧ b < n ∧ a ≠ b)
def validCircuit (n : Nat) (gs : List Gate) : Bool :=
  decide (0 < n ∧ n ≤ 4 ∧ gs.length ≤ 64) && gs.all (validGate n)

def oneEntry (g : One) (r c : Bool) : G :=
  match g with
  | .h => signed (r && c) go
  | .s => if r == c then if c then gi else go else gz
  | .sdg => if r == c then if c then gneg gi else go else gz
  | .x => if r == c then gz else go
  | .y => if r == c then gz else signed c gi
  | .z => if r == c then signed c go else gz
  | .sx => if r == c then go else gneg gi
  | .sxdg => if r == c then go else gi

def letterEntry (p : Letter) (r c : Bool) : G :=
  match p with
  | .i => if r == c then go else gz
  | .x => oneEntry .x r c
  | .y => oneEntry .y r c
  | .z => oneEntry .z r c

def bit (x q : Nat) : Bool := x.testBit q
def eraseBit (x q : Nat) : Nat := if bit x q then x - 2^q else x
def flipBit (x q : Nat) : Nat := if bit x q then x - 2^q else x + 2^q

def gateEntry (g : Gate) (r c : Nat) : G :=
  match g with
  | .one kind q =>
    if eraseBit r q = eraseBit c q then oneEntry kind (bit r q) (bit c q) else gz
  | .cx a b =>
    if r = (if bit c a then flipBit c b else c) then go else gz
  | .cz a b =>
    if r = c then signed (bit c a && bit c b) go else gz
  | .swap a b =>
    if r = (if bit c a == bit c b then c else flipBit (flipBit c a) b)
    then go else gz

abbrev Mat := Array (Array G)
def entry (a : Mat) (r c : Nat) : G := (a[r]!)[c]!
def matrix (n : Nat) (f : Nat → Nat → G) : Mat :=
  (List.range (2^n)).toArray.map (fun r =>
    (List.range (2^n)).toArray.map (fun c => f r c))
def ident (n : Nat) : Mat := matrix n (fun r c => if r = c then go else gz)
def scaleMat (n : Nat) (k : G) (a : Mat) : Mat :=
  matrix n (fun r c => gmul k (entry a r c))
def mmul (n : Nat) (a b : Mat) : Mat :=
  matrix n (fun r c => gsum ((List.range (2^n)).map
    (fun k => gmul (entry a r k) (entry b k c))))
def dagger (n : Nat) (a : Mat) : Mat :=
  matrix n (fun r c => gconj (entry a c r))
def gateMat (n : Nat) (g : Gate) : Mat := matrix n (gateEntry g)
def circuitMat (n : Nat) (gs : List Gate) : Mat :=
  gs.foldl (fun a g => mmul n (gateMat n g) a) (ident n)
def factor (g : Gate) : Int :=
  match g with
  | .one .h _ | .one .sx _ | .one .sxdg _ => 2
  | _ => 1
def circuitFactor (gs : List Gate) : Int :=
  gs.foldl (fun a g => a * factor g) 1

def wordMat (n : Nat) (p : Word) : Mat :=
  matrix n (fun r c => signed p.negative
    ((List.range n).foldl (fun a q =>
      gmul a (letterEntry (p.letters[q]!) (bit r q) (bit c q))) go))

-- P U = U Q is the exact intertwining relation for Q = U† P U after
-- normalization. Gaussian integer representatives avoid sqrt(2) arithmetic.
def imageOK (n : Nat) (u : Mat) (p q : Word) : Bool :=
  decide (p.letters.length = n ∧ q.letters.length = n) &&
  decide (mmul n (wordMat n p) u = mmul n u (wordMat n q))

theorem cx_signed_matrix (a b : Letter) :
    imageOK 2 (gateMat 2 (.cx 0 1)) ⟨false,[a,b]⟩ (cxWord a b) = true := by
  cases a <;> cases b <;> decide +kernel

theorem cx_negative_y_pair :
    cxWord .x .z = ⟨true,[.y,.y]⟩ := by decide +kernel

-- Independently check every signed generator, in order X0,Z0,X1,Z1,...
def generator (n k : Nat) : Word :=
  ⟨false, (List.range n).map (fun q =>
    if q = k / 2 then if k % 2 = 0 then .x else .z else .i)⟩
def imagesOK (n : Nat) (gs : List Gate) (rows : List Word) : Bool :=
  validCircuit n gs && decide (rows.length = 2*n) &&
    (let u := circuitMat n gs
     (List.range (2*n)).all (fun k => imageOK n u (generator n k) rows[k]!))

def unitaryOK (n : Nat) (gs : List Gate) : Bool :=
  let a := circuitMat n gs
  let s := circuitFactor gs
  decide (0 < s) &&
    decide (mmul n (dagger n a) a = scaleMat n (realG s) (ident n))

-- This exact proposition is the normalized complex global-phase relation
-- in cross-multiplied form: alpha= A[r,c], beta=B[r,c],
-- beta*A=alpha*B and |alpha|²*sB=|beta|²*sA.
-- The latter checks the unit modulus of (alpha/beta)*sqrt(sB/sA).
def GlobalPhaseCert (n : Nat) (as bs : List Gate) (r c : Nat) : Prop :=
  let a := circuitMat n as
  let b := circuitMat n bs
  let alpha := entry a r c
  let beta := entry b r c
  validCircuit n as = true ∧ validCircuit n bs = true ∧
    unitaryOK n as = true ∧ unitaryOK n bs = true ∧
    r < 2^n ∧ c < 2^n ∧ alpha ≠ gz ∧ beta ≠ gz ∧
    scaleMat n beta a = scaleMat n alpha b ∧
    normSq alpha * circuitFactor bs = normSq beta * circuitFactor as

instance (n : Nat) (as bs : List Gate) (r c : Nat) :
    Decidable (GlobalPhaseCert n as bs r c) := by
  unfold GlobalPhaseCert
  infer_instance

def SignedEquivalence (n : Nat) (as bs : List Gate) (rows : List Word) (r c : Nat) : Prop :=
  imagesOK n as rows = true ∧ imagesOK n bs rows = true ∧ GlobalPhaseCert n as bs r c

instance (n : Nat) (as bs : List Gate) (rows : List Word) (r c : Nat) :
    Decidable (SignedEquivalence n as bs rows r c) := by
  unfold SignedEquivalence
  infer_instance

theorem accepted_global_phase (n : Nat) (as bs : List Gate) (rows : List Word) (r c : Nat)
    (h : SignedEquivalence n as bs rows r c) : GlobalPhaseCert n as bs r c :=
  h.2.2

-- Product of positive Pauli eigenstates: X -> (1,1), Y -> (1,i),
-- Z -> (1,0). Integer representatives are intentionally unnormalized.
def eigenAmp (p : Letter) (b : Bool) : G :=
  if !b then go else match p with
  | .x => go
  | .y => gi
  | _ => gz
def inputVec (n : Nat) (axes : List Letter) : Array G :=
  (List.range (2^n)).toArray.map (fun r => (List.range n).foldl
    (fun a q => gmul a (eigenAmp axes[q]! (bit r q))) go)
def mv (n : Nat) (a : Mat) (v : Array G) : Array G :=
  (List.range (2^n)).toArray.map (fun r => gsum
    ((List.range (2^n)).map (fun c => gmul (entry a r c) v[c]!)))
def expectationOK (n : Nat) (gs : List Gate) (axes : List Letter) (k : Nat)
    (value : Int) : Bool :=
  let v := mv n (circuitMat n gs) (inputVec n axes)
  let w := mv n (wordMat n (generator n k)) v
  let den := ((List.range (2^n)).map (fun i => normSq v[i]!)).foldl (· + ·) 0
  let num := gsum ((List.range (2^n)).map (fun i => gmul (gconj v[i]!) w[i]!))
  decide (axes.length = n ∧ k < 2*n ∧ 0 < den) &&
    axes.all (fun x => decide (x ≠ Letter.i)) &&
    decide (num = realG (value * den))

def DistinguishingCert (n : Nat) (as bs : List Gate) (ra rb : List Word)
    (axes : List Letter) (k : Nat) (a b : Int) : Prop :=
  imagesOK n as ra = true ∧ imagesOK n bs rb = true ∧
    unitaryOK n as = true ∧ unitaryOK n bs = true ∧
    k < 2*n ∧ ra[k]! ≠ rb[k]! ∧ a ≠ b ∧
    expectationOK n as axes k a = true ∧ expectationOK n bs axes k b = true

instance (n : Nat) (as bs : List Gate) (ra rb : List Word) (axes : List Letter)
    (k : Nat) (a b : Int) : Decidable (DistinguishingCert n as bs ra rb axes k a b) := by
  unfold DistinguishingCert
  infer_instance

theorem dropped_z_plus_witness :
    DistinguishingCert 1 [.one .z 0] []
      [⟨true,[.x]⟩,⟨false,[.z]⟩] [⟨false,[.x]⟩,⟨false,[.z]⟩]
      [.x] 0 (-1) 1 := by decide +kernel

#print axioms signed_support_bridge
#print axioms signed_target_pullback
#print axioms cx_signed_matrix
#print axioms cx_negative_y_pair
#print axioms accepted_global_phase
#print axioms dropped_z_plus_witness
end SignedClifford
