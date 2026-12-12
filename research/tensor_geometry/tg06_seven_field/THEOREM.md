# Seven live field temporaries for complete projective addition

Baseline: [TGB-05 at 7cae584b44bef43aa03a1a01e037468ec7ac9532](https://github.com/patrickdugan/hybrid-notebook/tree/7cae584b44bef43aa03a1a01e037468ec7ac9532/research/tensor_geometry/tg05_clean_mac).
The arithmetic kernels and the original point equations remain those of
TGB-04/TGB-05. [seven_field.py](seven_field.py) changes the public schedule
of temporary allocation, erasure and recomputation.

## Contract and assumptions

Let p >= 5 be an odd prime with n = bitlength(p) >= 3. Coordinates use distinct
little-endian n-wire registers containing canonical residues in [0,p).
Let L and R denote two input triples, and let F(L,R) be the exact triple
produced by the frozen CFS implementation of the RCB polynomial formulas.
For a nonempty ordered subset C of the coordinates X,Y,Z, the new circuit
implements

\[
|L,R,0^{|C|n},0^s\rangle
\longmapsto
|L,R,F_C(L,R),0^s\rangle,
\qquad s\le 12n+3.
\]

This equality concerns the actual coordinate residues. It holds for all
canonical input triples. To interpret the output as an elliptic-curve sum,
assume valid projective representatives and the completeness hypotheses of
the inherited RCB formula. The declared fixtures use nonsingular short
Weierstrass curves of full odd prime order. Their identity point and all
nonzero projective gauges belong to the point-domain checks.

The point target starts at zero. Its explicit inverse takes the computed
target back to zero with the same two input triples present. The XOR field
kernels accept arbitrary binary targets; modular translations require
canonical accumulators. The schedule below maintains those contracts.

The native gates are X, CX and CCX on distinct wires. Their composition on
a fixed physical wire pool is a permutation on every binary state. The
arithmetic and zero-workspace guarantees apply on the canonical-input,
fresh-target subspace and extend there by linearity. Allocation decisions
depend only on the public action list. A release denotes a wire already
proved zero; it introduces no measurement, reset or postselection. Outputs
are never borrowed as temporary workspace.

## Values carried by the CFS registers

Write the public curve coefficients as alpha and beta, and perform the
following equalities in F_p:

\[
\begin{aligned}
A&=X_1X_2, & B&=Y_1Y_2, & C_0&=Z_1Z_2,\\
D&=X_1Y_2+Y_1X_2, & E&=X_1Z_2+Z_1X_2,
& F&=Y_1Z_2+Z_1Y_2,\\
U&=\alpha E+3\beta C_0, & H&=3A+\alpha C_0,
& J&=A-\alpha C_0,\\
K&=3\beta E+\alpha J.
\end{aligned}
\]

The original schedule places A,B,C_0,D,E,F in t0,t7,t1,t2,t3,t4.
It then forms t5 = B-U and t6 = B+U. The output updates evaluate

\[
\begin{aligned}
X_3&=(B-U)D-FK,\\
Y_3&=(B-U)(B+U)+HK,\\
Z_3&=F(B+U)+DH.
\end{aligned}
\]

These are the unchanged frozen equations. No requested output is an operand
of an update to a temporary or an input coordinate. Each output's updates
depend only on preserved inputs and temporary values.

## Four zero-state boundaries

The construction retains the original forward updates and inserts the
following actions at checked anchors in that list.

### Retire A after E is formed

The original cross-XZ calculation has completed

\[
E=(X_1+Z_1)(X_2+Z_2)-A-C_0.
\]

Its temporarily translated input coordinates have already been restored.
Repeating the XOR product X1*X2 into t0 therefore gives A XOR A = 0.
The allocator releases t0. All uses of A in D and E have occurred; its
next required use is the later calculation of 3A.

The cross-YZ calculation of F uses B and C_0, so it proceeds while A is
absent. The original early output products also use no A.

### Release the original t5 and B

After the early output products, the unchanged arithmetic performs

\[
(B-U)+(B+U)-2B=0
\]

in t5. The canonical zero encoding permits its release. Repeating the
original product Y1*Y2 clears the original t7 = B, whose register is also
released. The input coordinates are restored at this boundary.

Now allocate a fresh t0 and compute X1*X2 into it. A is available again
before its next original use. The schedule then allocates t7 and applies
the original XOR scaling to obtain 3 beta E.

### Retire E before the late t5 allocation

Once t7 contains 3 beta E, the remaining forward output calculations use E
through that retained value. They have no further direct read of t3.
The following sequence clears t3:

1. Translate t3 by A and then by C_0.
2. Translate X1 by Z1 and X2 by Z2.
3. XOR the product of these translated X registers into t3.
4. Reverse the translation of X2 and then of X1.

Immediately before the XOR call, both its target and its product equal

\[
E+A+C_0=(X_1+Z_1)(X_2+Z_2)\pmod p.
\]

Every translation produces the canonical residue, and the XOR multiplier
returns that same canonical encoding. Thus the target becomes the all-zero
bit string. The input coordinates return to their original values, and t3
can be released. The original next write allocates t5 and computes 3A.

The remaining original translations form H,J,K and complete the requested
outputs. All original operations have encountered the same operand values
as in the frozen schedule. This proves exact equality of the forward
coordinate results.

## Seven-field lifetime bound

The construction uses eight names because t0,t3,t5,t7 have separate
lifetimes. The following table lists the largest live sets at the relevant
boundaries. Field arithmetic scratch is accounted for separately below.

| Boundary | Live temporary values | Fields |
|---|---|---:|
| D and E complete, before erasing A | A,B,C_0,D,E | 5 |
| F complete, with A absent | B,C_0,D,E,F | 5 |
| Early output products | B,C_0,D,E,F,B-U,B+U | 7 |
| Early t5 and B released | C_0,D,E,F,B+U | 5 |
| A restored and new t7 written | A,C_0,D,E,F,B+U,3 beta E | 7 |
| E released | A,C_0,D,F,B+U,3 beta E | 6 |
| Late t5 allocated and final outputs evaluated | J,C_0,D,F,H,B+U,K | 7 |

The initial computations never exceed the corresponding sets above. Each
arithmetic update obtains and returns its own clean scratch before the next
action. `audit_actions` checks allocation/read/free dependencies, the peak
of seven fields and the empty temporary set at exit. Its structural result
is complemented by the zero-state identities proved here and by the native
allocator's checks on released wires.

## Cleanup and the full inverse

`seven_schedule` appends the reverse of every non-output action. In this
reversal, allocation becomes release, release becomes allocation of a clean
register, an XOR operation is unchanged, and a modular translation changes
sign. Outputs do not influence these actions, so their computed values can
remain present during this cleanup.

In particular, the late t5 is erased before E is reconstructed. The inverse
of the E-retirement sequence recovers E with A and C_0 available. The new
t7 is then erased, followed by the recomputed A. This makes room to restore
the earlier B and t5. Farther back, the early A retirement reverses before
the original computations of E and D need A for their cleanup.

Reversing the lifetime sequence visits the same sets of temporary names in
reverse order. It therefore obeys the same seven-field bound. Every release
is the inverse boundary of a fresh allocation whose initial value was zero.
The source coordinates and every temporary return to their entry states.

`seven_add(inverse=True)` reverses the complete forward-plus-cleanup action
list, including the output updates. It erases precisely the computed fresh
target and restores all workspace. The output subsets use the same proof:
discarding unrequested output updates changes no operand of the retained
updates or cleanup. Full XYZ checkpoints remain necessary wherever the
outer point path subsequently reads all three coordinates. Its terminal
phase boundary requests only Y,Z.

## Charged arithmetic and public-point selection

The [TGB-05 arithmetic theorem](../tg05_clean_mac/THEOREM.md) bounds every
field operation used here by 5n+3 clean bits beyond its ports for n >= 3.
The inserted XOR products have disjoint multiplicands, and the inserted
translations use disjoint source and accumulator registers. Each argument
is canonical at its call boundary. All quotient decisions, carries,
constant buffers and control helpers are included in the field bound.
Together with seven live temporary fields this proves the 12n+3 workspace
bound for `seven_add` beyond its two input points and requested outputs.

`rcb_step` preserves its scalar control and selects either the identity or
a nonidentity public affine point. Selected X,Y require 2n fresh bits.
Selected Z uses n-1 fresh high zeros and the existing scalar control as its
low bit. Z2 is read-only at the field-update level, including the inserted
retirement of E. Each native field operation restores its source wires
before returning. Consequently the scalar control is preserved, including
when a source is borrowed by an arithmetic kernel internally.

The additional live allocation beyond the source, requested target and
already charged scalar wire is therefore

\[
Q_{\mathrm{step,extra}}
\le (3n-1)+7n+(5n+3)=15n+2.
\]

With all three output coordinates, the corresponding local total is at
most 21n+3 wires; with only Y,Z it is at most 20n+3. Other live checkpoints
and scalar wires must be added by the outer scheduler.

The identity-public-point branch allocates a separate zero Z register and
has bound 15n+3 beyond the same external ports. This branch is supported
but absent from the public doubling chains of the declared odd prime-order
fixtures. Their nonzero P and Q remain nonzero under multiplication by
powers of two. The first path checkpoint is prepared directly by public
X/CX selection and has zero additional point-arithmetic scratch; it never
calls `seven_add`.

The implementation rejects n < 3. TGB-05's separate p=3 MAC fallback uses
14 scratch bits and supplies no extension of the seven-field point bound
to n=2.

## Exact added work and complexity

Relative to the TGB-05 CFS schedule, one complete forward point call adds
three XOR multiplications and six direct modular translations before its
cleanup. Their inverses occur once each during cleanup. The complete call
thus adds exactly six XOR multiplications and twelve direct additions.
The same increment applies to its inverse and to the YZ terminal variant.
Allocation and release introduce no native gates.

Let M(p) be the native gate histogram of the frozen XOR multiplier, and
let A(p) be that of the TGB-05 direct modular adder. The exact histogram
increment is

\[
\Delta G(p)=6M(p)+12A(p).
\]

In particular, M_CCX = 96n^2+56n and A_CCX = 20(n+1), so

\[
\Delta G_{\mathrm{CCX}}
=576n^2+576n+240.
\]

At p=11 this is 11,760 CCX per point call. No coefficient-dependent
scaling calls are added. The inserted action list has constant length,
uses polynomial public compilation and retains O(n^2) native work per
point macro. The [existing polynomial outer checkpoint schedule](../tg04_qpeak/SCHEDULING_PROOFS.md)
consequently retains its O(n log n) arithmetic space and O(n^(2+log2(3))) gate bounds.
The construction changes the point-macro coefficient in that space ledger.

## Order-17 corollary and native verification

For the recorded p=11,q=17,Q=3P path, the largest checkpoint contribution
is 48 wires and the two scalar registers contribute ten. The step bound
becomes 15*4+2 = 62, giving the complete arithmetic peak bound

\[
Q_{\rm peak}\le10+48+62=120.
\]

The unchanged product and split readouts require 93 and 89 wires on that
recorded apex. Its 32 total toggles comprise four direct first-checkpoint
selections and 28 point calls. The product-phase CCX count is

\[
1{,}260{,}680+28\cdot11{,}760=1{,}589{,}960.
\]

The representative native replay confirms 120 live logical wires and
1,589,960 CCX for product phase, and 120 wires and 1,597,006 CCX for split
phase, over all 1,024 padded scalar pairs. It checks the same phase/output
hashes as the frozen baselines, preserved scalar inputs and zero scratch.
Complete fixture coverage and reproduction status belong in the study
receipts. Any optimum reported by the path search is restricted to its declared macros,
checkpoint transitions and readout choices. The Fourier stages retain the
baseline's separate finite-width certificate; their native rotation
synthesis is outside the arithmetic counts.
