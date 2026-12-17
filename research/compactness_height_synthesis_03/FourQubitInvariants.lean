/-
CHS-03: 4-Qubit (2x2x2x2) Entanglement Invariants, Universal Secant-3
Flattening Obstructions, & Farey Rational-Snap Separation (Formal Core)

Mechanizes in pure Lean 4.34.1 (no Mathlib, standard axioms only):
1. Luque-Thibon degree-2 invariant H4(T) on 2x2x2x2 integer tensors:
   - Exact homogeneity H4(c*T) = c^2 * H4(T).
   - Exact GL_2^(x4) relative invariance H4(g1 x g2 x g3 x g4 * T) =
     det(g1)*det(g2)*det(g3)*det(g4) * H4(T) and SL_2^(x4) invariance on all 4 modes.
   - Universal vanishing on all rank-1 tensors, all four 1-vs-3 biseparable
     splits (1|234, 2|134, 3|124, 4|123), and every GL_2^(x4)-orbit of W_4.
   - Properness on GHZ_4 (H4(GHZ_4) = 1), proving no nonzero scaling of GHZ_4
     is rank-1, 1-vs-3 biseparable, or GL_2^(x4)-equivalent to W_4.
   - Exact 4-qubit rank-2 determinant factorization
       H4(T1 + T2) = det(u1,u2)*det(v1,v2)*det(w1,w2)*det(z1,z2)
     proved cleanly via GL_2^(x4) invariance + GHZ_4.
   - Exact 2-vs-2 biseparable formula H4(A_(12) x B_(34)) = 2 * det(A) * det(B).
2. Exact 4x4 flattening determinants L4 = det(T_(12)(34)), M4 = det(T_(13)(24)),
   and N4 = det(T_(14)(23)):
   - Exact row-multilinearity and alternating identities for 4x4 integer matrices.
   - Universal 3-generator row-span vanishing (det4_span3_zero via pigeonhole on 3^4).
   - Universal secant-3 obstruction: EVERY rank-<=3 4-qubit tensor T1 + T2 + T3
     satisfies L4(T) = 0, M4(T) = 0, and N4(T) = 0 identically over Int (hence Q).
   - Exact Luque-Thibon quartic syzygy: L4(T) - M4(T) + N4(T) = 0 for all T.
   - Explicit 4-term {0,1,-1} rank-4 witness T4 with ALL FOUR invariants nonzero
     (H4=-1, L4=-1, M4=1, N4=2), proving rank_Q(T4) = 4 strictly, plus exact
     Bell-pair product fingerprints and rank-4 lower bounds.
3. Exact Farey rational-snap gap bound (|p1*q2 - p2*q1| >= 1 for distinct
   rationals p1/q1 != p2/q2) grounding Regime 2's noise-breakdown threshold.
-/

namespace CHS03

/-! ## 1. 4-Qubit Tensors, GL_2^(x4) Action, and Luque-Thibon Invariant H4 -/

/-- 4-qubit tensor `T ∈ Z^2 ⊗ Z^2 ⊗ Z^2 ⊗ Z^2` in lexicographic bit order. -/
structure Tensor4 where
  a0000 : Int
  a0001 : Int
  a0010 : Int
  a0011 : Int
  a0100 : Int
  a0101 : Int
  a0110 : Int
  a0111 : Int
  a1000 : Int
  a1001 : Int
  a1010 : Int
  a1011 : Int
  a1100 : Int
  a1101 : Int
  a1110 : Int
  a1111 : Int

/-- `2 × 2` integer matrix `[[p, q], [r, s]]`. -/
structure Mat2 where
  p : Int
  q : Int
  r : Int
  s : Int

def det2 (g : Mat2) : Int :=
  g.p * g.s - g.q * g.r

def addT4 (A B : Tensor4) : Tensor4 where
  a0000 := A.a0000 + B.a0000
  a0001 := A.a0001 + B.a0001
  a0010 := A.a0010 + B.a0010
  a0011 := A.a0011 + B.a0011
  a0100 := A.a0100 + B.a0100
  a0101 := A.a0101 + B.a0101
  a0110 := A.a0110 + B.a0110
  a0111 := A.a0111 + B.a0111
  a1000 := A.a1000 + B.a1000
  a1001 := A.a1001 + B.a1001
  a1010 := A.a1010 + B.a1010
  a1011 := A.a1011 + B.a1011
  a1100 := A.a1100 + B.a1100
  a1101 := A.a1101 + B.a1101
  a1110 := A.a1110 + B.a1110
  a1111 := A.a1111 + B.a1111

def scaleT4 (c : Int) (T : Tensor4) : Tensor4 where
  a0000 := c * T.a0000
  a0001 := c * T.a0001
  a0010 := c * T.a0010
  a0011 := c * T.a0011
  a0100 := c * T.a0100
  a0101 := c * T.a0101
  a0110 := c * T.a0110
  a0111 := c * T.a0111
  a1000 := c * T.a1000
  a1001 := c * T.a1001
  a1010 := c * T.a1010
  a1011 := c * T.a1011
  a1100 := c * T.a1100
  a1101 := c * T.a1101
  a1110 := c * T.a1110
  a1111 := c * T.a1111

def actMode1 (g : Mat2) (T : Tensor4) : Tensor4 where
  a0000 := g.p * T.a0000 + g.q * T.a1000
  a0001 := g.p * T.a0001 + g.q * T.a1001
  a0010 := g.p * T.a0010 + g.q * T.a1010
  a0011 := g.p * T.a0011 + g.q * T.a1011
  a0100 := g.p * T.a0100 + g.q * T.a1100
  a0101 := g.p * T.a0101 + g.q * T.a1101
  a0110 := g.p * T.a0110 + g.q * T.a1110
  a0111 := g.p * T.a0111 + g.q * T.a1111
  a1000 := g.r * T.a0000 + g.s * T.a1000
  a1001 := g.r * T.a0001 + g.s * T.a1001
  a1010 := g.r * T.a0010 + g.s * T.a1010
  a1011 := g.r * T.a0011 + g.s * T.a1011
  a1100 := g.r * T.a0100 + g.s * T.a1100
  a1101 := g.r * T.a0101 + g.s * T.a1101
  a1110 := g.r * T.a0110 + g.s * T.a1110
  a1111 := g.r * T.a0111 + g.s * T.a1111

def actMode2 (g : Mat2) (T : Tensor4) : Tensor4 where
  a0000 := g.p * T.a0000 + g.q * T.a0100
  a0001 := g.p * T.a0001 + g.q * T.a0101
  a0010 := g.p * T.a0010 + g.q * T.a0110
  a0011 := g.p * T.a0011 + g.q * T.a0111
  a0100 := g.r * T.a0000 + g.s * T.a0100
  a0101 := g.r * T.a0001 + g.s * T.a0101
  a0110 := g.r * T.a0010 + g.s * T.a0110
  a0111 := g.r * T.a0011 + g.s * T.a0111
  a1000 := g.p * T.a1000 + g.q * T.a1100
  a1001 := g.p * T.a1001 + g.q * T.a1101
  a1010 := g.p * T.a1010 + g.q * T.a1110
  a1011 := g.p * T.a1011 + g.q * T.a1111
  a1100 := g.r * T.a1000 + g.s * T.a1100
  a1101 := g.r * T.a1001 + g.s * T.a1101
  a1110 := g.r * T.a1010 + g.s * T.a1110
  a1111 := g.r * T.a1011 + g.s * T.a1111

def actMode3 (g : Mat2) (T : Tensor4) : Tensor4 where
  a0000 := g.p * T.a0000 + g.q * T.a0010
  a0001 := g.p * T.a0001 + g.q * T.a0011
  a0010 := g.r * T.a0000 + g.s * T.a0010
  a0011 := g.r * T.a0001 + g.s * T.a0011
  a0100 := g.p * T.a0100 + g.q * T.a0110
  a0101 := g.p * T.a0101 + g.q * T.a0111
  a0110 := g.r * T.a0100 + g.s * T.a0110
  a0111 := g.r * T.a0101 + g.s * T.a0111
  a1000 := g.p * T.a1000 + g.q * T.a1010
  a1001 := g.p * T.a1001 + g.q * T.a1011
  a1010 := g.r * T.a1000 + g.s * T.a1010
  a1011 := g.r * T.a1001 + g.s * T.a1011
  a1100 := g.p * T.a1100 + g.q * T.a1110
  a1101 := g.p * T.a1101 + g.q * T.a1111
  a1110 := g.r * T.a1100 + g.s * T.a1110
  a1111 := g.r * T.a1101 + g.s * T.a1111

def actMode4 (g : Mat2) (T : Tensor4) : Tensor4 where
  a0000 := g.p * T.a0000 + g.q * T.a0001
  a0001 := g.r * T.a0000 + g.s * T.a0001
  a0010 := g.p * T.a0010 + g.q * T.a0011
  a0011 := g.r * T.a0010 + g.s * T.a0011
  a0100 := g.p * T.a0100 + g.q * T.a0101
  a0101 := g.r * T.a0100 + g.s * T.a0101
  a0110 := g.p * T.a0110 + g.q * T.a0111
  a0111 := g.r * T.a0110 + g.s * T.a0111
  a1000 := g.p * T.a1000 + g.q * T.a1001
  a1001 := g.r * T.a1000 + g.s * T.a1001
  a1010 := g.p * T.a1010 + g.q * T.a1011
  a1011 := g.r * T.a1010 + g.s * T.a1011
  a1100 := g.p * T.a1100 + g.q * T.a1101
  a1101 := g.r * T.a1100 + g.s * T.a1101
  a1110 := g.p * T.a1110 + g.q * T.a1111
  a1111 := g.r * T.a1110 + g.s * T.a1111

def actLocal4 (g1 g2 g3 g4 : Mat2) (T : Tensor4) : Tensor4 :=
  actMode4 g4 (actMode3 g3 (actMode2 g2 (actMode1 g1 T)))

/-- Elementary rank-1 4-qubit tensor `(u0,u1) ⊗ (v0,v1) ⊗ (w0,w1) ⊗ (z0,z1)`. -/
def rank1T4 (u0 u1 v0 v1 w0 w1 z0 z1 : Int) : Tensor4 where
  a0000 := u0 * v0 * w0 * z0
  a0001 := u0 * v0 * w0 * z1
  a0010 := u0 * v0 * w1 * z0
  a0011 := u0 * v0 * w1 * z1
  a0100 := u0 * v1 * w0 * z0
  a0101 := u0 * v1 * w0 * z1
  a0110 := u0 * v1 * w1 * z0
  a0111 := u0 * v1 * w1 * z1
  a1000 := u1 * v0 * w0 * z0
  a1001 := u1 * v0 * w0 * z1
  a1010 := u1 * v0 * w1 * z0
  a1011 := u1 * v0 * w1 * z1
  a1100 := u1 * v1 * w0 * z0
  a1101 := u1 * v1 * w0 * z1
  a1110 := u1 * v1 * w1 * z0
  a1111 := u1 * v1 * w1 * z1

/-- 1-vs-3 biseparable state on mode 1: `(u0, u1) ⊗ B_(234)`. -/
def bisepMode1 (u0 u1 b000 b001 b010 b011 b100 b101 b110 b111 : Int) : Tensor4 where
  a0000 := u0 * b000; a0001 := u0 * b001; a0010 := u0 * b010; a0011 := u0 * b011
  a0100 := u0 * b100; a0101 := u0 * b101; a0110 := u0 * b110; a0111 := u0 * b111
  a1000 := u1 * b000; a1001 := u1 * b001; a1010 := u1 * b010; a1011 := u1 * b011
  a1100 := u1 * b100; a1101 := u1 * b101; a1110 := u1 * b110; a1111 := u1 * b111

/-- 1-vs-3 biseparable state on mode 2. -/
def bisepMode2 (u0 u1 b000 b001 b010 b011 b100 b101 b110 b111 : Int) : Tensor4 where
  a0000 := u0 * b000; a0001 := u0 * b001; a0010 := u0 * b010; a0011 := u0 * b011
  a0100 := u1 * b000; a0101 := u1 * b001; a0110 := u1 * b010; a0111 := u1 * b011
  a1000 := u0 * b100; a1001 := u0 * b101; a1010 := u0 * b110; a1011 := u0 * b111
  a1100 := u1 * b100; a1101 := u1 * b101; a1110 := u1 * b110; a1111 := u1 * b111

/-- 1-vs-3 biseparable state on mode 3. -/
def bisepMode3 (u0 u1 b000 b001 b010 b011 b100 b101 b110 b111 : Int) : Tensor4 where
  a0000 := u0 * b000; a0001 := u0 * b001; a0010 := u1 * b000; a0011 := u1 * b001
  a0100 := u0 * b010; a0101 := u0 * b011; a0110 := u1 * b010; a0111 := u1 * b011
  a1000 := u0 * b100; a1001 := u0 * b101; a1010 := u1 * b100; a1011 := u1 * b101
  a1100 := u0 * b110; a1101 := u0 * b111; a1110 := u1 * b110; a1111 := u1 * b111

/-- 1-vs-3 biseparable state on mode 4. -/
def bisepMode4 (u0 u1 b000 b001 b010 b011 b100 b101 b110 b111 : Int) : Tensor4 where
  a0000 := u0 * b000; a0001 := u1 * b000; a0010 := u0 * b001; a0011 := u1 * b001
  a0100 := u0 * b010; a0101 := u1 * b010; a0110 := u0 * b011; a0111 := u1 * b011
  a1000 := u0 * b100; a1001 := u1 * b100; a1010 := u0 * b101; a1011 := u1 * b101
  a1100 := u0 * b110; a1101 := u1 * b110; a1110 := u0 * b111; a1111 := u1 * b111

/-- 2-vs-2 biseparable state `A_(12) ⊗ B_(34)`. -/
def bisep12_34 (A B : Mat2) : Tensor4 where
  a0000 := A.p * B.p; a0001 := A.p * B.q; a0010 := A.p * B.r; a0011 := A.p * B.s
  a0100 := A.q * B.p; a0101 := A.q * B.q; a0110 := A.q * B.r; a0111 := A.q * B.s
  a1000 := A.r * B.p; a1001 := A.r * B.q; a1010 := A.r * B.r; a1011 := A.r * B.s
  a1100 := A.s * B.p; a1101 := A.s * B.q; a1110 := A.s * B.r; a1111 := A.s * B.s

/-- Canonical 4-qubit W-state `e0001 + e0010 + e0100 + e1000`. -/
def W4 : Tensor4 where
  a0000 := 0; a0001 := 1; a0010 := 1; a0011 := 0
  a0100 := 1; a0101 := 0; a0110 := 0; a0111 := 0
  a1000 := 1; a1001 := 0; a1010 := 0; a1011 := 0
  a1100 := 0; a1101 := 0; a1110 := 0; a1111 := 0

/-- Canonical 4-qubit GHZ state `e0000 + e1111`. -/
def GHZ4 : Tensor4 where
  a0000 := 1; a0001 := 0; a0010 := 0; a0011 := 0
  a0100 := 0; a0101 := 0; a0110 := 0; a0111 := 0
  a1000 := 0; a1001 := 0; a1010 := 0; a1011 := 0
  a1100 := 0; a1101 := 0; a1110 := 0; a1111 := 1

/-- Bell-pair product states `Bell_(12)⊗Bell_(34)`, `Bell_(13)⊗Bell_(24)`, `Bell_(14)⊗Bell_(23)`. -/
def bell12_34 : Tensor4 where
  a0000 := 1; a0001 := 0; a0010 := 0; a0011 := 1
  a0100 := 0; a0101 := 0; a0110 := 0; a0111 := 0
  a1000 := 0; a1001 := 0; a1010 := 0; a1011 := 0
  a1100 := 1; a1101 := 0; a1110 := 0; a1111 := 1

def bell13_24 : Tensor4 where
  a0000 := 1; a0001 := 0; a0010 := 0; a0011 := 0
  a0100 := 0; a0101 := 1; a0110 := 0; a0111 := 0
  a1000 := 0; a1001 := 0; a1010 := 1; a1011 := 0
  a1100 := 0; a1101 := 0; a1110 := 0; a1111 := 1

def bell14_23 : Tensor4 where
  a0000 := 1; a0001 := 0; a0010 := 0; a0011 := 0
  a0100 := 0; a0101 := 0; a0110 := 1; a0111 := 0
  a1000 := 0; a1001 := 1; a1010 := 0; a1011 := 0
  a1100 := 0; a1101 := 0; a1110 := 0; a1111 := 1

/-- Unique degree-2 Luque-Thibon `SL_2^(⊗4)` invariant `H4(T)`. -/
def H4 (T : Tensor4) : Int :=
  T.a0000 * T.a1111 - T.a0001 * T.a1110 - T.a0010 * T.a1101 + T.a0011 * T.a1100
  - T.a0100 * T.a1011 + T.a0101 * T.a1010 + T.a0110 * T.a1001 - T.a0111 * T.a1000

theorem h4_scale (c : Int) (T : Tensor4) :
    H4 (scaleT4 c T) = c * c * H4 T := by
  dsimp [H4, scaleT4]
  grind

theorem h4_gl2_mode1 (g : Mat2) (T : Tensor4) :
    H4 (actMode1 g T) = det2 g * H4 T := by
  dsimp [H4, actMode1, det2]
  grind

theorem h4_gl2_mode2 (g : Mat2) (T : Tensor4) :
    H4 (actMode2 g T) = det2 g * H4 T := by
  dsimp [H4, actMode2, det2]
  grind

theorem h4_gl2_mode3 (g : Mat2) (T : Tensor4) :
    H4 (actMode3 g T) = det2 g * H4 T := by
  dsimp [H4, actMode3, det2]
  grind

theorem h4_gl2_mode4 (g : Mat2) (T : Tensor4) :
    H4 (actMode4 g T) = det2 g * H4 T := by
  dsimp [H4, actMode4, det2]
  grind

theorem h4_gl2_local4 (g1 g2 g3 g4 : Mat2) (T : Tensor4) :
    H4 (actLocal4 g1 g2 g3 g4 T) = det2 g1 * det2 g2 * det2 g3 * det2 g4 * H4 T := by
  dsimp [actLocal4]
  rw [h4_gl2_mode4, h4_gl2_mode3, h4_gl2_mode2, h4_gl2_mode1]
  grind

theorem h4_sl2_mode1 (g : Mat2) (hg : det2 g = 1) (T : Tensor4) :
    H4 (actMode1 g T) = H4 T := by
  rw [h4_gl2_mode1, hg, Int.one_mul]

theorem h4_sl2_mode2 (g : Mat2) (hg : det2 g = 1) (T : Tensor4) :
    H4 (actMode2 g T) = H4 T := by
  rw [h4_gl2_mode2, hg, Int.one_mul]

theorem h4_sl2_mode3 (g : Mat2) (hg : det2 g = 1) (T : Tensor4) :
    H4 (actMode3 g T) = H4 T := by
  rw [h4_gl2_mode3, hg, Int.one_mul]

theorem h4_sl2_mode4 (g : Mat2) (hg : det2 g = 1) (T : Tensor4) :
    H4 (actMode4 g T) = H4 T := by
  rw [h4_gl2_mode4, hg, Int.one_mul]

theorem h4_sl2_local4 (g1 g2 g3 g4 : Mat2)
    (h1 : det2 g1 = 1) (h2 : det2 g2 = 1) (h3 : det2 g3 = 1) (h4 : det2 g4 = 1)
    (T : Tensor4) :
    H4 (actLocal4 g1 g2 g3 g4 T) = H4 T := by
  rw [h4_gl2_local4, h1, h2, h3, h4]
  grind

theorem h4_rank1_zero (u0 u1 v0 v1 w0 w1 z0 z1 : Int) :
    H4 (rank1T4 u0 u1 v0 v1 w0 w1 z0 z1) = 0 := by
  dsimp [H4, rank1T4]
  grind

theorem h4_bisep_mode1_zero (u0 u1 b000 b001 b010 b011 b100 b101 b110 b111 : Int) :
    H4 (bisepMode1 u0 u1 b000 b001 b010 b011 b100 b101 b110 b111) = 0 := by
  dsimp [H4, bisepMode1]
  grind

theorem h4_bisep_mode2_zero (u0 u1 b000 b001 b010 b011 b100 b101 b110 b111 : Int) :
    H4 (bisepMode2 u0 u1 b000 b001 b010 b011 b100 b101 b110 b111) = 0 := by
  dsimp [H4, bisepMode2]
  grind

theorem h4_bisep_mode3_zero (u0 u1 b000 b001 b010 b011 b100 b101 b110 b111 : Int) :
    H4 (bisepMode3 u0 u1 b000 b001 b010 b011 b100 b101 b110 b111) = 0 := by
  dsimp [H4, bisepMode3]
  grind

theorem h4_bisep_mode4_zero (u0 u1 b000 b001 b010 b011 b100 b101 b110 b111 : Int) :
    H4 (bisepMode4 u0 u1 b000 b001 b010 b011 b100 b101 b110 b111) = 0 := by
  dsimp [H4, bisepMode4]
  grind

theorem h4_w4_zero : H4 W4 = 0 := by
  rfl

theorem h4_gl2_orbit_w4_zero (g1 g2 g3 g4 : Mat2) :
    H4 (actLocal4 g1 g2 g3 g4 W4) = 0 := by
  rw [h4_gl2_local4, h4_w4_zero, Int.mul_zero]

theorem h4_ghz4_one : H4 GHZ4 = 1 := by
  rfl

theorem ghz4_not_rank1_scaled (c : Int) (hc : c ≠ 0)
    (u0 u1 v0 v1 w0 w1 z0 z1 : Int) :
    rank1T4 u0 u1 v0 v1 w0 w1 z0 z1 ≠ scaleT4 c GHZ4 := by
  intro hEq
  have h0 : H4 (scaleT4 c GHZ4) = 0 := by
    rw [← hEq]
    exact h4_rank1_zero u0 u1 v0 v1 w0 w1 z0 z1
  rw [h4_scale, h4_ghz4_one, Int.mul_one] at h0
  rcases Int.mul_eq_zero.mp h0 with h1 | h1 <;> exact hc h1

theorem ghz4_not_bisep_mode1_scaled (c : Int) (hc : c ≠ 0)
    (u0 u1 b000 b001 b010 b011 b100 b101 b110 b111 : Int) :
    bisepMode1 u0 u1 b000 b001 b010 b011 b100 b101 b110 b111 ≠ scaleT4 c GHZ4 := by
  intro hEq
  have h0 : H4 (scaleT4 c GHZ4) = 0 := by
    rw [← hEq]
    exact h4_bisep_mode1_zero u0 u1 b000 b001 b010 b011 b100 b101 b110 b111
  rw [h4_scale, h4_ghz4_one, Int.mul_one] at h0
  rcases Int.mul_eq_zero.mp h0 with h1 | h1 <;> exact hc h1

theorem ghz4_not_in_w4_gl2_orbit (c : Int) (hc : c ≠ 0) (g1 g2 g3 g4 : Mat2) :
    actLocal4 g1 g2 g3 g4 W4 ≠ scaleT4 c GHZ4 := by
  intro hEq
  have h0 : H4 (scaleT4 c GHZ4) = 0 := by
    rw [← hEq]
    exact h4_gl2_orbit_w4_zero g1 g2 g3 g4
  rw [h4_scale, h4_ghz4_one, Int.mul_one] at h0
  rcases Int.mul_eq_zero.mp h0 with h1 | h1 <;> exact hc h1

/-- Exact 4-qubit rank-2 factorization proved cleanly via `GL_2^(⊗4)` invariance + `GHZ_4`:
    `H4(T1 + T2) = det(u1, u2) * det(v1, v2) * det(w1, w2) * det(z1, z2)`. -/
theorem h4_rank2_det_product
    (u0 u1 v0 v1 w0 w1 z0 z1 u0' u1' v0' v1' w0' w1' z0' z1' : Int) :
    H4 (addT4 (rank1T4 u0 u1 v0 v1 w0 w1 z0 z1) (rank1T4 u0' u1' v0' v1' w0' w1' z0' z1')) =
      (u0 * u1' - u1 * u0') * (v0 * v1' - v1 * v0') *
      (w0 * w1' - w1 * w0') * (z0 * z1' - z1 * z0') := by
  let g1 : Mat2 := ⟨u0, u0', u1, u1'⟩
  let g2 : Mat2 := ⟨v0, v0', v1, v1'⟩
  let g3 : Mat2 := ⟨w0, w0', w1, w1'⟩
  let g4 : Mat2 := ⟨z0, z0', z1, z1'⟩
  have hAct :
      actLocal4 g1 g2 g3 g4 GHZ4 =
        addT4 (rank1T4 u0 u1 v0 v1 w0 w1 z0 z1) (rank1T4 u0' u1' v0' v1' w0' w1' z0' z1') := by
    dsimp [actLocal4, actMode4, actMode3, actMode2, actMode1, GHZ4, addT4, rank1T4, g1, g2, g3, g4]
    congr 1 <;> grind
  rw [← hAct, h4_gl2_local4, h4_ghz4_one, Int.mul_one]
  dsimp [det2, g1, g2, g3, g4]
  grind

theorem h4_bisep12_34_formula (A B : Mat2) :
    H4 (bisep12_34 A B) = 2 * det2 A * det2 B := by
  dsimp [H4, bisep12_34, det2]
  grind

/-! ## 2. Exact 4x4 Flattening Determinants (L4, M4, N4), Syzygy & Secant-3 Obstructions -/

/-- Row vector in `Z^4`. -/
structure Vec4 where
  x0 : Int
  x1 : Int
  x2 : Int
  x3 : Int

def addV4 (u v : Vec4) : Vec4 where
  x0 := u.x0 + v.x0
  x1 := u.x1 + v.x1
  x2 := u.x2 + v.x2
  x3 := u.x3 + v.x3

def scaleV4 (c : Int) (u : Vec4) : Vec4 where
  x0 := c * u.x0
  x1 := c * u.x1
  x2 := c * u.x2
  x3 := c * u.x3

/-- `4 × 4` integer matrix stored by its 4 rows. -/
structure Mat4 where
  r0 : Vec4
  r1 : Vec4
  r2 : Vec4
  r3 : Vec4

def det3 (a00 a01 a02 a10 a11 a12 a20 a21 a22 : Int) : Int :=
  a00 * (a11 * a22 - a12 * a21)
  - a01 * (a10 * a22 - a12 * a20)
  + a02 * (a10 * a21 - a11 * a20)

def det4 (M : Mat4) : Int :=
  M.r0.x0 * det3 M.r1.x1 M.r1.x2 M.r1.x3 M.r2.x1 M.r2.x2 M.r2.x3 M.r3.x1 M.r3.x2 M.r3.x3
  - M.r0.x1 * det3 M.r1.x0 M.r1.x2 M.r1.x3 M.r2.x0 M.r2.x2 M.r2.x3 M.r3.x0 M.r3.x2 M.r3.x3
  + M.r0.x2 * det3 M.r1.x0 M.r1.x1 M.r1.x3 M.r2.x0 M.r2.x1 M.r2.x3 M.r3.x0 M.r3.x1 M.r3.x3
  - M.r0.x3 * det3 M.r1.x0 M.r1.x1 M.r1.x2 M.r2.x0 M.r2.x1 M.r2.x2 M.r3.x0 M.r3.x1 M.r3.x2

theorem det4_row0_add (u v r1 r2 r3 : Vec4) :
    det4 ⟨addV4 u v, r1, r2, r3⟩ = det4 ⟨u, r1, r2, r3⟩ + det4 ⟨v, r1, r2, r3⟩ := by
  dsimp [det4, det3, addV4]; grind

theorem det4_row1_add (r0 u v r2 r3 : Vec4) :
    det4 ⟨r0, addV4 u v, r2, r3⟩ = det4 ⟨r0, u, r2, r3⟩ + det4 ⟨r0, v, r2, r3⟩ := by
  dsimp [det4, det3, addV4]; grind

theorem det4_row2_add (r0 r1 u v r3 : Vec4) :
    det4 ⟨r0, r1, addV4 u v, r3⟩ = det4 ⟨r0, r1, u, r3⟩ + det4 ⟨r0, r1, v, r3⟩ := by
  dsimp [det4, det3, addV4]; grind

theorem det4_row3_add (r0 r1 r2 u v : Vec4) :
    det4 ⟨r0, r1, r2, addV4 u v⟩ = det4 ⟨r0, r1, r2, u⟩ + det4 ⟨r0, r1, r2, v⟩ := by
  dsimp [det4, det3, addV4]; grind

theorem det4_row0_scale (c : Int) (r0 r1 r2 r3 : Vec4) :
    det4 ⟨scaleV4 c r0, r1, r2, r3⟩ = c * det4 ⟨r0, r1, r2, r3⟩ := by
  dsimp [det4, det3, scaleV4]; grind

theorem det4_row1_scale (c : Int) (r0 r1 r2 r3 : Vec4) :
    det4 ⟨r0, scaleV4 c r1, r2, r3⟩ = c * det4 ⟨r0, r1, r2, r3⟩ := by
  dsimp [det4, det3, scaleV4]; grind

theorem det4_row2_scale (c : Int) (r0 r1 r2 r3 : Vec4) :
    det4 ⟨r0, r1, scaleV4 c r2, r3⟩ = c * det4 ⟨r0, r1, r2, r3⟩ := by
  dsimp [det4, det3, scaleV4]; grind

theorem det4_row3_scale (c : Int) (r0 r1 r2 r3 : Vec4) :
    det4 ⟨r0, r1, r2, scaleV4 c r3⟩ = c * det4 ⟨r0, r1, r2, r3⟩ := by
  dsimp [det4, det3, scaleV4]; grind

theorem det4_same_rows_01 (u r2 r3 : Vec4) : det4 ⟨u, u, r2, r3⟩ = 0 := by
  dsimp [det4, det3]; grind

theorem det4_same_rows_02 (u r1 r3 : Vec4) : det4 ⟨u, r1, u, r3⟩ = 0 := by
  dsimp [det4, det3]; grind

theorem det4_same_rows_03 (u r1 r2 : Vec4) : det4 ⟨u, r1, r2, u⟩ = 0 := by
  dsimp [det4, det3]; grind

theorem det4_same_rows_12 (r0 u r3 : Vec4) : det4 ⟨r0, u, u, r3⟩ = 0 := by
  dsimp [det4, det3]; grind

theorem det4_same_rows_13 (r0 u r2 : Vec4) : det4 ⟨r0, u, r2, u⟩ = 0 := by
  dsimp [det4, det3]; grind

theorem det4_same_rows_23 (r0 r1 u : Vec4) : det4 ⟨r0, r1, u, u⟩ = 0 := by
  dsimp [det4, det3]; grind

private theorem det4_of_dup_row (r0 r1 r2 r3 : Vec4)
    (h : r0 = r1 ∨ r0 = r2 ∨ r0 = r3 ∨ r1 = r2 ∨ r1 = r3 ∨ r2 = r3) :
    det4 ⟨r0, r1, r2, r3⟩ = 0 := by
  rcases h with rfl | rfl | rfl | rfl | rfl | rfl
  · exact det4_same_rows_01 _ _ _
  · exact det4_same_rows_02 _ _ _
  · exact det4_same_rows_03 _ _ _
  · exact det4_same_rows_12 _ _ _
  · exact det4_same_rows_13 _ _ _
  · exact det4_same_rows_23 _ _ _

/-- Helper: choosing each of 4 rows from a 3-element set `{q1, q2, q3}` forces a duplicate row
    (pigeonhole principle), so the `4 × 4` determinant vanishes identically. -/
theorem det4_pick3_zero (q1 q2 q3 r0 r1 r2 r3 : Vec4)
    (h0 : r0 = q1 ∨ r0 = q2 ∨ r0 = q3)
    (h1 : r1 = q1 ∨ r1 = q2 ∨ r1 = q3)
    (h2 : r2 = q1 ∨ r2 = q2 ∨ r2 = q3)
    (h3 : r3 = q1 ∨ r3 = q2 ∨ r3 = q3) :
    det4 ⟨r0, r1, r2, r3⟩ = 0 := by
  apply det4_of_dup_row
  rcases h0 with rfl | rfl | rfl <;>
  rcases h1 with rfl | rfl | rfl <;>
  rcases h2 with rfl | rfl | rfl <;>
  rcases h3 with rfl | rfl | rfl <;>
  simp

def linComb3 (a b c : Int) (q1 q2 q3 : Vec4) : Vec4 :=
  addV4 (addV4 (scaleV4 a q1) (scaleV4 b q2)) (scaleV4 c q3)

private theorem det4_row0_linComb3 (a b c : Int) (q1 q2 q3 r1 r2 r3 : Vec4) :
    det4 ⟨linComb3 a b c q1 q2 q3, r1, r2, r3⟩ =
      a * det4 ⟨q1, r1, r2, r3⟩ + b * det4 ⟨q2, r1, r2, r3⟩ + c * det4 ⟨q3, r1, r2, r3⟩ := by
  dsimp only [linComb3]
  rw [det4_row0_add, det4_row0_add, det4_row0_scale, det4_row0_scale, det4_row0_scale]

private theorem det4_row1_linComb3 (a b c : Int) (q1 q2 q3 r0 r2 r3 : Vec4) :
    det4 ⟨r0, linComb3 a b c q1 q2 q3, r2, r3⟩ =
      a * det4 ⟨r0, q1, r2, r3⟩ + b * det4 ⟨r0, q2, r2, r3⟩ + c * det4 ⟨r0, q3, r2, r3⟩ := by
  dsimp only [linComb3]
  rw [det4_row1_add, det4_row1_add, det4_row1_scale, det4_row1_scale, det4_row1_scale]

private theorem det4_row2_linComb3 (a b c : Int) (q1 q2 q3 r0 r1 r3 : Vec4) :
    det4 ⟨r0, r1, linComb3 a b c q1 q2 q3, r3⟩ =
      a * det4 ⟨r0, r1, q1, r3⟩ + b * det4 ⟨r0, r1, q2, r3⟩ + c * det4 ⟨r0, r1, q3, r3⟩ := by
  dsimp only [linComb3]
  rw [det4_row2_add, det4_row2_add, det4_row2_scale, det4_row2_scale, det4_row2_scale]

private theorem det4_row3_linComb3 (a b c : Int) (q1 q2 q3 r0 r1 r2 : Vec4) :
    det4 ⟨r0, r1, r2, linComb3 a b c q1 q2 q3⟩ =
      a * det4 ⟨r0, r1, r2, q1⟩ + b * det4 ⟨r0, r1, r2, q2⟩ + c * det4 ⟨r0, r1, r2, q3⟩ := by
  dsimp only [linComb3]
  rw [det4_row3_add, det4_row3_add, det4_row3_scale, det4_row3_scale, det4_row3_scale]

private theorem det4_expand_r3 (q1 q2 q3 r0 r1 r2 : Vec4) (a3 b3 c3 : Int)
    (h0 : r0 = q1 ∨ r0 = q2 ∨ r0 = q3)
    (h1 : r1 = q1 ∨ r1 = q2 ∨ r1 = q3)
    (h2 : r2 = q1 ∨ r2 = q2 ∨ r2 = q3) :
    det4 ⟨r0, r1, r2, linComb3 a3 b3 c3 q1 q2 q3⟩ = 0 := by
  rw [det4_row3_linComb3]
  rw [det4_pick3_zero q1 q2 q3 r0 r1 r2 q1 h0 h1 h2 (Or.inl rfl)]
  rw [det4_pick3_zero q1 q2 q3 r0 r1 r2 q2 h0 h1 h2 (Or.inr (Or.inl rfl))]
  rw [det4_pick3_zero q1 q2 q3 r0 r1 r2 q3 h0 h1 h2 (Or.inr (Or.inr rfl))]
  grind

private theorem det4_expand_r23 (q1 q2 q3 r0 r1 : Vec4) (a2 b2 c2 a3 b3 c3 : Int)
    (h0 : r0 = q1 ∨ r0 = q2 ∨ r0 = q3)
    (h1 : r1 = q1 ∨ r1 = q2 ∨ r1 = q3) :
    det4 ⟨r0, r1, linComb3 a2 b2 c2 q1 q2 q3, linComb3 a3 b3 c3 q1 q2 q3⟩ = 0 := by
  rw [det4_row2_linComb3]
  rw [det4_expand_r3 q1 q2 q3 r0 r1 q1 a3 b3 c3 h0 h1 (Or.inl rfl)]
  rw [det4_expand_r3 q1 q2 q3 r0 r1 q2 a3 b3 c3 h0 h1 (Or.inr (Or.inl rfl))]
  rw [det4_expand_r3 q1 q2 q3 r0 r1 q3 a3 b3 c3 h0 h1 (Or.inr (Or.inr rfl))]
  grind

private theorem det4_expand_r123 (q1 q2 q3 r0 : Vec4)
    (a1 b1 c1 a2 b2 c2 a3 b3 c3 : Int)
    (h0 : r0 = q1 ∨ r0 = q2 ∨ r0 = q3) :
    det4 ⟨r0, linComb3 a1 b1 c1 q1 q2 q3,
          linComb3 a2 b2 c2 q1 q2 q3, linComb3 a3 b3 c3 q1 q2 q3⟩ = 0 := by
  rw [det4_row1_linComb3]
  rw [det4_expand_r23 q1 q2 q3 r0 q1 a2 b2 c2 a3 b3 c3 h0 (Or.inl rfl)]
  rw [det4_expand_r23 q1 q2 q3 r0 q2 a2 b2 c2 a3 b3 c3 h0 (Or.inr (Or.inl rfl))]
  rw [det4_expand_r23 q1 q2 q3 r0 q3 a2 b2 c2 a3 b3 c3 h0 (Or.inr (Or.inr rfl))]
  grind

/-- Universal rank-≤3 `4 × 4` determinant vanishing theorem:
    any `4 × 4` integer matrix whose 4 rows lie in the linear span of 3 vectors
    `q1, q2, q3 ∈ Z^4` has `det4 = 0`. -/
theorem det4_span3_zero (q1 q2 q3 : Vec4)
    (a0 b0 c0 a1 b1 c1 a2 b2 c2 a3 b3 c3 : Int) :
    det4 ⟨linComb3 a0 b0 c0 q1 q2 q3,
          linComb3 a1 b1 c1 q1 q2 q3,
          linComb3 a2 b2 c2 q1 q2 q3,
          linComb3 a3 b3 c3 q1 q2 q3⟩ = 0 := by
  rw [det4_row0_linComb3]
  rw [det4_expand_r123 q1 q2 q3 q1 a1 b1 c1 a2 b2 c2 a3 b3 c3 (Or.inl rfl)]
  rw [det4_expand_r123 q1 q2 q3 q2 a1 b1 c1 a2 b2 c2 a3 b3 c3 (Or.inr (Or.inl rfl))]
  rw [det4_expand_r123 q1 q2 q3 q3 a1 b1 c1 a2 b2 c2 a3 b3 c3 (Or.inr (Or.inr rfl))]
  grind

/-- Three canonical `4 × 4` flattenings of a 4-qubit tensor `T`:
    `(12)|(34)`, `(13)|(24)`, and `(14)|(23)`. -/
def flat12_34 (T : Tensor4) : Mat4 where
  r0 := ⟨T.a0000, T.a0001, T.a0010, T.a0011⟩
  r1 := ⟨T.a0100, T.a0101, T.a0110, T.a0111⟩
  r2 := ⟨T.a1000, T.a1001, T.a1010, T.a1011⟩
  r3 := ⟨T.a1100, T.a1101, T.a1110, T.a1111⟩

def flat13_24 (T : Tensor4) : Mat4 where
  r0 := ⟨T.a0000, T.a0001, T.a0100, T.a0101⟩
  r1 := ⟨T.a0010, T.a0011, T.a0110, T.a0111⟩
  r2 := ⟨T.a1000, T.a1001, T.a1100, T.a1101⟩
  r3 := ⟨T.a1010, T.a1011, T.a1110, T.a1111⟩

def flat14_23 (T : Tensor4) : Mat4 where
  r0 := ⟨T.a0000, T.a0010, T.a0100, T.a0110⟩
  r1 := ⟨T.a0001, T.a0011, T.a0101, T.a0111⟩
  r2 := ⟨T.a1000, T.a1010, T.a1100, T.a1110⟩
  r3 := ⟨T.a1001, T.a1011, T.a1101, T.a1111⟩

/-- Luque-Thibon quartic flattening invariants `L4`, `M4`, `N4`. -/
def L4 (T : Tensor4) : Int := det4 (flat12_34 T)
def M4 (T : Tensor4) : Int := det4 (flat13_24 T)
def N4 (T : Tensor4) : Int := det4 (flat14_23 T)

theorem l4_scale (c : Int) (T : Tensor4) :
    L4 (scaleT4 c T) = (c * c) * (c * c) * L4 T := by
  dsimp [L4, flat12_34, scaleT4]
  have h0 := det4_row0_scale c ⟨T.a0000, T.a0001, T.a0010, T.a0011⟩
    ⟨c * T.a0100, c * T.a0101, c * T.a0110, c * T.a0111⟩
    ⟨c * T.a1000, c * T.a1001, c * T.a1010, c * T.a1011⟩
    ⟨c * T.a1100, c * T.a1101, c * T.a1110, c * T.a1111⟩
  have h1 := det4_row1_scale c ⟨T.a0000, T.a0001, T.a0010, T.a0011⟩
    ⟨T.a0100, T.a0101, T.a0110, T.a0111⟩
    ⟨c * T.a1000, c * T.a1001, c * T.a1010, c * T.a1011⟩
    ⟨c * T.a1100, c * T.a1101, c * T.a1110, c * T.a1111⟩
  have h2 := det4_row2_scale c ⟨T.a0000, T.a0001, T.a0010, T.a0011⟩
    ⟨T.a0100, T.a0101, T.a0110, T.a0111⟩
    ⟨T.a1000, T.a1001, T.a1010, T.a1011⟩
    ⟨c * T.a1100, c * T.a1101, c * T.a1110, c * T.a1111⟩
  have h3 := det4_row3_scale c ⟨T.a0000, T.a0001, T.a0010, T.a0011⟩
    ⟨T.a0100, T.a0101, T.a0110, T.a0111⟩
    ⟨T.a1000, T.a1001, T.a1010, T.a1011⟩
    ⟨T.a1100, T.a1101, T.a1110, T.a1111⟩
  dsimp [scaleV4] at h0 h1 h2 h3
  rw [h0, h1, h2, h3]
  grind

theorem m4_scale (c : Int) (T : Tensor4) :
    M4 (scaleT4 c T) = (c * c) * (c * c) * M4 T := by
  dsimp [M4, flat13_24, scaleT4]
  have h0 := det4_row0_scale c ⟨T.a0000, T.a0001, T.a0100, T.a0101⟩
    ⟨c * T.a0010, c * T.a0011, c * T.a0110, c * T.a0111⟩
    ⟨c * T.a1000, c * T.a1001, c * T.a1100, c * T.a1101⟩
    ⟨c * T.a1010, c * T.a1011, c * T.a1110, c * T.a1111⟩
  have h1 := det4_row1_scale c ⟨T.a0000, T.a0001, T.a0100, T.a0101⟩
    ⟨T.a0010, T.a0011, T.a0110, T.a0111⟩
    ⟨c * T.a1000, c * T.a1001, c * T.a1100, c * T.a1101⟩
    ⟨c * T.a1010, c * T.a1011, c * T.a1110, c * T.a1111⟩
  have h2 := det4_row2_scale c ⟨T.a0000, T.a0001, T.a0100, T.a0101⟩
    ⟨T.a0010, T.a0011, T.a0110, T.a0111⟩
    ⟨T.a1000, T.a1001, T.a1100, T.a1101⟩
    ⟨c * T.a1010, c * T.a1011, c * T.a1110, c * T.a1111⟩
  have h3 := det4_row3_scale c ⟨T.a0000, T.a0001, T.a0100, T.a0101⟩
    ⟨T.a0010, T.a0011, T.a0110, T.a0111⟩
    ⟨T.a1000, T.a1001, T.a1100, T.a1101⟩
    ⟨T.a1010, T.a1011, T.a1110, T.a1111⟩
  dsimp [scaleV4] at h0 h1 h2 h3
  rw [h0, h1, h2, h3]
  grind

theorem n4_scale (c : Int) (T : Tensor4) :
    N4 (scaleT4 c T) = (c * c) * (c * c) * N4 T := by
  dsimp [N4, flat14_23, scaleT4]
  have h0 := det4_row0_scale c ⟨T.a0000, T.a0010, T.a0100, T.a0110⟩
    ⟨c * T.a0001, c * T.a0011, c * T.a0101, c * T.a0111⟩
    ⟨c * T.a1000, c * T.a1010, c * T.a1100, c * T.a1110⟩
    ⟨c * T.a1001, c * T.a1011, c * T.a1101, c * T.a1111⟩
  have h1 := det4_row1_scale c ⟨T.a0000, T.a0010, T.a0100, T.a0110⟩
    ⟨T.a0001, T.a0011, T.a0101, T.a0111⟩
    ⟨c * T.a1000, c * T.a1010, c * T.a1100, c * T.a1110⟩
    ⟨c * T.a1001, c * T.a1011, c * T.a1101, c * T.a1111⟩
  have h2 := det4_row2_scale c ⟨T.a0000, T.a0010, T.a0100, T.a0110⟩
    ⟨T.a0001, T.a0011, T.a0101, T.a0111⟩
    ⟨T.a1000, T.a1010, T.a1100, T.a1110⟩
    ⟨c * T.a1001, c * T.a1011, c * T.a1101, c * T.a1111⟩
  have h3 := det4_row3_scale c ⟨T.a0000, T.a0010, T.a0100, T.a0110⟩
    ⟨T.a0001, T.a0011, T.a0101, T.a0111⟩
    ⟨T.a1000, T.a1010, T.a1100, T.a1110⟩
    ⟨T.a1001, T.a1011, T.a1101, T.a1111⟩
  dsimp [scaleV4] at h0 h1 h2 h3
  rw [h0, h1, h2, h3]
  grind

/-- Exact Luque-Thibon quartic syzygy across all 4-qubit tensors:
    `L4(T) - M4(T) + N4(T) = 0`. -/
theorem l4_m4_n4_syzygy (T : Tensor4) :
    L4 T - M4 T + N4 T = 0 := by
  dsimp [L4, M4, N4, flat12_34, flat13_24, flat14_23, det4, det3]
  grind

/-- General rank-≤3 4-qubit tensor `T1 + T2 + T3`. -/
def rank3T4
    (u10 u11 v10 v11 w10 w11 z10 z11
     u20 u21 v20 v21 w20 w21 z20 z21
     u30 u31 v30 v31 w30 w31 z30 z31 : Int) : Tensor4 :=
  addT4
    (addT4 (rank1T4 u10 u11 v10 v11 w10 w11 z10 z11)
           (rank1T4 u20 u21 v20 v21 w20 w21 z20 z21))
    (rank1T4 u30 u31 v30 v31 w30 w31 z30 z31)

/-- Universal secant-3 obstruction: `L4 = det(T_(12)(34))` vanishes identically
    on EVERY rank-≤3 4-qubit tensor over `Int` (hence over `Q`). -/
theorem l4_rank3_zero
    (u10 u11 v10 v11 w10 w11 z10 z11
     u20 u21 v20 v21 w20 w21 z20 z21
     u30 u31 v30 v31 w30 w31 z30 z31 : Int) :
    L4 (rank3T4 u10 u11 v10 v11 w10 w11 z10 z11
                u20 u21 v20 v21 w20 w21 z20 z21
                u30 u31 v30 v31 w30 w31 z30 z31) = 0 := by
  let q1 : Vec4 := ⟨w10 * z10, w10 * z11, w11 * z10, w11 * z11⟩
  let q2 : Vec4 := ⟨w20 * z20, w20 * z21, w21 * z20, w21 * z21⟩
  let q3 : Vec4 := ⟨w30 * z30, w30 * z31, w31 * z30, w31 * z31⟩
  have hFlat :
      flat12_34 (rank3T4 u10 u11 v10 v11 w10 w11 z10 z11
                         u20 u21 v20 v21 w20 w21 z20 z21
                         u30 u31 v30 v31 w30 w31 z30 z31) =
        ⟨linComb3 (u10 * v10) (u20 * v20) (u30 * v30) q1 q2 q3,
         linComb3 (u10 * v11) (u20 * v21) (u30 * v31) q1 q2 q3,
         linComb3 (u11 * v10) (u21 * v20) (u31 * v30) q1 q2 q3,
         linComb3 (u11 * v11) (u21 * v21) (u31 * v31) q1 q2 q3⟩ := by
    dsimp [flat12_34, rank3T4, addT4, rank1T4, linComb3, addV4, scaleV4, q1, q2, q3]
    congr 1 <;> congr 1 <;> grind
  dsimp [L4]
  rw [hFlat]
  exact det4_span3_zero q1 q2 q3
    (u10 * v10) (u20 * v20) (u30 * v30)
    (u10 * v11) (u20 * v21) (u30 * v31)
    (u11 * v10) (u21 * v20) (u31 * v30)
    (u11 * v11) (u21 * v21) (u31 * v31)

/-- Universal secant-3 obstruction: `M4 = det(T_(13)(24))` vanishes identically
    on EVERY rank-≤3 4-qubit tensor over `Int` (hence over `Q`). -/
theorem m4_rank3_zero
    (u10 u11 v10 v11 w10 w11 z10 z11
     u20 u21 v20 v21 w20 w21 z20 z21
     u30 u31 v30 v31 w30 w31 z30 z31 : Int) :
    M4 (rank3T4 u10 u11 v10 v11 w10 w11 z10 z11
                u20 u21 v20 v21 w20 w21 z20 z21
                u30 u31 v30 v31 w30 w31 z30 z31) = 0 := by
  let q1 : Vec4 := ⟨v10 * z10, v10 * z11, v11 * z10, v11 * z11⟩
  let q2 : Vec4 := ⟨v20 * z20, v20 * z21, v21 * z20, v21 * z21⟩
  let q3 : Vec4 := ⟨v30 * z30, v30 * z31, v31 * z30, v31 * z31⟩
  have hFlat :
      flat13_24 (rank3T4 u10 u11 v10 v11 w10 w11 z10 z11
                         u20 u21 v20 v21 w20 w21 z20 z21
                         u30 u31 v30 v31 w30 w31 z30 z31) =
        ⟨linComb3 (u10 * w10) (u20 * w20) (u30 * w30) q1 q2 q3,
         linComb3 (u10 * w11) (u20 * w21) (u30 * w31) q1 q2 q3,
         linComb3 (u11 * w10) (u21 * w20) (u31 * w30) q1 q2 q3,
         linComb3 (u11 * w11) (u21 * w21) (u31 * w31) q1 q2 q3⟩ := by
    dsimp [flat13_24, rank3T4, addT4, rank1T4, linComb3, addV4, scaleV4, q1, q2, q3]
    congr 1 <;> congr 1 <;> grind
  dsimp [M4]
  rw [hFlat]
  exact det4_span3_zero q1 q2 q3
    (u10 * w10) (u20 * w20) (u30 * w30)
    (u10 * w11) (u20 * w21) (u30 * w31)
    (u11 * w10) (u21 * w20) (u31 * w30)
    (u11 * w11) (u21 * w21) (u31 * w31)

/-- Universal secant-3 obstruction: `N4 = det(T_(14)(23))` vanishes identically
    on EVERY rank-≤3 4-qubit tensor (immediate from `l4_rank3_zero`, `m4_rank3_zero`,
    and the exact syzygy `L4 - M4 + N4 = 0`). -/
theorem n4_rank3_zero
    (u10 u11 v10 v11 w10 w11 z10 z11
     u20 u21 v20 v21 w20 w21 z20 z21
     u30 u31 v30 v31 w30 w31 z30 z31 : Int) :
    N4 (rank3T4 u10 u11 v10 v11 w10 w11 z10 z11
                u20 u21 v20 v21 w20 w21 z20 z21
                u30 u31 v30 v31 w30 w31 z30 z31) = 0 := by
  have hL := l4_rank3_zero u10 u11 v10 v11 w10 w11 z10 z11
    u20 u21 v20 v21 w20 w21 z20 z21 u30 u31 v30 v31 w30 w31 z30 z31
  have hM := m4_rank3_zero u10 u11 v10 v11 w10 w11 z10 z11
    u20 u21 v20 v21 w20 w21 z20 z21 u30 u31 v30 v31 w30 w31 z30 z31
  have hS := l4_m4_n4_syzygy (rank3T4 u10 u11 v10 v11 w10 w11 z10 z11
    u20 u21 v20 v21 w20 w21 z20 z21 u30 u31 v30 v31 w30 w31 z30 z31)
  omega

/-- Explicit 4-term `{0, 1, -1}` rank-4 4-qubit witness `T4` with all four invariants
    simultaneously nonzero (`H4 = -1, L4 = -1, M4 = 1, N4 = 2`). -/
def witnessT4 : Tensor4 where
  a0000 := 2;  a0001 := 0;  a0010 := 0;  a0011 := 1
  a0100 := -1; a0101 := -1; a0110 := 0;  a0111 := 0
  a1000 := 0;  a1001 := 0;  a1010 := -1; a1011 := 0
  a1100 := 0;  a1101 := 1;  a1110 := 0;  a1111 := -1

theorem witnessT4_is_rank4 :
    witnessT4 =
      addT4
        (addT4
          (addT4 (rank1T4 1 0 1 0 1 (-1) 1 (-1))
                 (rank1T4 0 1 0 1 1 (-1) 0 1))
          (rank1T4 1 (-1) 1 0 0 1 1 0))
        (rank1T4 1 0 1 (-1) 1 0 1 1) := by
  rfl

theorem witnessT4_invariants :
    H4 witnessT4 = -1 ∧ L4 witnessT4 = -1 ∧ M4 witnessT4 = 1 ∧ N4 witnessT4 = 2 := by
  decide

theorem w4_and_ghz4_quartics_zero :
    L4 W4 = 0 ∧ M4 W4 = 0 ∧ N4 W4 = 0 ∧
    L4 GHZ4 = 0 ∧ M4 GHZ4 = 0 ∧ N4 GHZ4 = 0 := by
  decide

theorem bell_products_invariants :
    (H4 bell12_34 = 2 ∧ L4 bell12_34 = 0 ∧ M4 bell12_34 = 1 ∧ N4 bell12_34 = 1) ∧
    (H4 bell13_24 = 2 ∧ L4 bell13_24 = 1 ∧ M4 bell13_24 = 0 ∧ N4 bell13_24 = -1) ∧
    (H4 bell14_23 = 2 ∧ L4 bell14_23 = -1 ∧ M4 bell14_23 = -1 ∧ N4 bell14_23 = 0) := by
  decide

private theorem int_pow4_eq_zero (c : Int) (h : (c * c) * (c * c) = 0) : c = 0 := by
  rcases Int.mul_eq_zero.mp h with h2 | h2
  · rcases Int.mul_eq_zero.mp h2 with hc | hc <;> exact hc
  · rcases Int.mul_eq_zero.mp h2 with hc | hc <;> exact hc

/-- Exact rank-4 lower bound over `Int` and `Q`: no nonzero integer scaling of `witnessT4`
    can be written as a sum of `≤ 3` rank-1 tensors (hence `rank_Q(witnessT4) = 4` strictly). -/
theorem witnessT4_not_rank3_scaled (c : Int) (hc : c ≠ 0)
    (u10 u11 v10 v11 w10 w11 z10 z11
     u20 u21 v20 v21 w20 w21 z20 z21
     u30 u31 v30 v31 w30 w31 z30 z31 : Int) :
    rank3T4 u10 u11 v10 v11 w10 w11 z10 z11
            u20 u21 v20 v21 w20 w21 z20 z21
            u30 u31 v30 v31 w30 w31 z30 z31 ≠ scaleT4 c witnessT4 := by
  intro hEq
  have h0 : L4 (scaleT4 c witnessT4) = 0 := by
    rw [← hEq]
    exact l4_rank3_zero u10 u11 v10 v11 w10 w11 z10 z11
      u20 u21 v20 v21 w20 w21 z20 z21 u30 u31 v30 v31 w30 w31 z30 z31
  rw [l4_scale, witnessT4_invariants.2.1] at h0
  have h4 : (c * c) * (c * c) = 0 := by omega
  exact hc (int_pow4_eq_zero c h4)

/-- Exact rank-4 lower bound for `Bell_(12) ⊗ Bell_(34)` (via `M4 = 1 ≠ 0` even though `L4 = 0`). -/
theorem bell12_34_not_rank3_scaled (c : Int) (hc : c ≠ 0)
    (u10 u11 v10 v11 w10 w11 z10 z11
     u20 u21 v20 v21 w20 w21 z20 z21
     u30 u31 v30 v31 w30 w31 z30 z31 : Int) :
    rank3T4 u10 u11 v10 v11 w10 w11 z10 z11
            u20 u21 v20 v21 w20 w21 z20 z21
            u30 u31 v30 v31 w30 w31 z30 z31 ≠ scaleT4 c bell12_34 := by
  intro hEq
  have h0 : M4 (scaleT4 c bell12_34) = 0 := by
    rw [← hEq]
    exact m4_rank3_zero u10 u11 v10 v11 w10 w11 z10 z11
      u20 u21 v20 v21 w20 w21 z20 z21 u30 u31 v30 v31 w30 w31 z30 z31
  rw [m4_scale, bell_products_invariants.1.2.2.1] at h0
  have h4 : (c * c) * (c * c) = 0 := by omega
  exact hc (int_pow4_eq_zero c h4)

/-! ## 3. Farey Denominator Separation Bound (Grounding Regime 2 Rational-Snap Limits) -/

/-- Exact Farey numerator gap: any two distinct rationals `p1/q1 ≠ p2/q2` with positive
    denominators satisfy `|p1*q2 - p2*q1| ≥ 1`, hence `|p1/q1 - p2/q2| ≥ 1/(q1*q2)`. -/
theorem farey_distinct_gap (p1 q1 p2 q2 : Int)
    (hNe : p1 * q2 ≠ p2 * q1) :
    (p1 * q2 - p2 * q1).natAbs ≥ 1 := by
  have hDiff : p1 * q2 - p2 * q1 ≠ 0 := by omega
  have hNat : (p1 * q2 - p2 * q1).natAbs ≠ 0 := fun h0 => hDiff (Int.natAbs_eq_zero.mp h0)
  omega

/-- Unique bounded-denominator snapping soundness: if an integer-scaled observation `x / D`
    approximates `p1 / q1` strictly within the Farey half-gap `1 / (2 * q1 * Q)` (expressed
    cross-multiplied over `Int` as `2 * Q * |x * q1 - p1 * D| < D`), then NO distinct
    rational `p2 / q2` with `1 ≤ q2 ≤ Q` can lie as close to `x / D` as `p1 / q1`. -/
theorem farey_unique_snap_within_half_gap (x D p1 q1 p2 q2 Q : Int)
    (hD : D > 0) (hq1 : q1 > 0) (hq2 : q2 > 0) (hQ : q2 ≤ Q)
    (hNe : p1 * q2 ≠ p2 * q1)
    (hClose1 : 2 * Q * (x * q1 - p1 * D).natAbs < D) :
    (x * q1 - p1 * D).natAbs * q2 < (x * q2 - p2 * D).natAbs * q1 := by
  have hGap : (p1 * q2 - p2 * q1).natAbs ≥ 1 := farey_distinct_gap p1 q1 p2 q2 hNe
  have hId :
      (p1 * q2 - p2 * q1) * D =
        (x * q2 - p2 * D) * q1 - (x * q1 - p1 * D) * q2 := by
    grind
  have hDpos : (D : Int) ≥ 1 := by omega
  have hq2le : (q2 : Int) ≤ Q := hQ
  have hAbs1 : (x * q1 - p1 * D).natAbs ≤ (x * q1 - p1 * D).natAbs := Nat.le_refl _
  have hProd : 2 * q2 * ((x * q1 - p1 * D).natAbs : Int) ≤ 2 * Q * ((x * q1 - p1 * D).natAbs : Int) := by
    have hNonneg : (0 : Int) ≤ ((x * q1 - p1 * D).natAbs : Int) := Int.natCast_nonneg _
    have h2 : 2 * q2 ≤ 2 * Q := by omega
    exact Int.mul_le_mul_of_nonneg_right h2 hNonneg
  have hLtD : 2 * q2 * ((x * q1 - p1 * D).natAbs : Int) < D := by omega
  have hTri :
      ((p1 * q2 - p2 * q1).natAbs : Int) * D ≤
        ((x * q2 - p2 * D).natAbs : Int) * q1 + ((x * q1 - p1 * D).natAbs : Int) * q2 := by
    have hAbsEq : (((p1 * q2 - p2 * q1) * D).natAbs : Int) = ((p1 * q2 - p2 * q1).natAbs : Int) * D := by
      rw [Int.natAbs_mul]
      have hDn : (D.natAbs : Int) = D := Int.natAbs_of_nonneg (by omega)
      push_cast
      rw [hDn]
    have h1 : (((x * q2 - p2 * D) * q1).natAbs : Int) = ((x * q2 - p2 * D).natAbs : Int) * q1 := by
      rw [Int.natAbs_mul]
      have hq1n : (q1.natAbs : Int) = q1 := Int.natAbs_of_nonneg (by omega)
      push_cast
      rw [hq1n]
    have h2 : (((x * q1 - p1 * D) * q2).natAbs : Int) = ((x * q1 - p1 * D).natAbs : Int) * q2 := by
      rw [Int.natAbs_mul]
      have hq2n : (q2.natAbs : Int) = q2 := Int.natAbs_of_nonneg (by omega)
      push_cast
      rw [hq2n]
    have hSub : ∀ a b : Int, ((a - b).natAbs : Int) ≤ (a.natAbs : Int) + (b.natAbs : Int) := by
      intro a b; omega
    have hT := hSub ((x * q2 - p2 * D) * q1) ((x * q1 - p1 * D) * q2)
    rw [← hId, hAbsEq, h1, h2] at hT
    exact hT
  have hGeD : D ≤ ((p1 * q2 - p2 * q1).natAbs : Int) * D := by
    have h1 : (1 : Int) ≤ ((p1 * q2 - p2 * q1).natAbs : Int) := by omega
    have hM := Int.mul_le_mul_of_nonneg_right h1 (by omega : (0 : Int) ≤ D)
    simpa using hM
  have hComm :
      2 * q2 * ((x * q1 - p1 * D).natAbs : Int) =
        2 * (((x * q1 - p1 * D).natAbs : Int) * q2) := by
    grind
  omega

end CHS03
