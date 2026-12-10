# Public projective phase and the complete arithmetic contract

## Scope

The implementation uses a short Weierstrass curve over a prime field
`F_p`, with `p > 3` and `p = 3 mod 4`. The tested curves have full prime
order `q`. Public points satisfy `Q = dP`, with `1 <= d < q`.
Field size is `n = ceil(log2(p))`; each scalar register has
`n_s = ceil(log2(q))` binary wires.

The point algorithm takes the public curve, P and Q. It constructs two
public doubling chains, `2^j P` and `2^j Q`, for `0 <= j < n_s`.
This requires O(n_s) classical point operations. Circuit construction
does not enumerate the subgroup, use the secret scalar d, or build a
Boolean truth table. The test harness enumerates tiny groups to compare
the circuit with an independent affine group law.

The arithmetic DAG records field operations and dependencies. A reversible
implementation must separately charge the sources, targets and clean
scratch of every operation. The peak-width receipts belong to the complete
scheduler and native arithmetic substrate. Node count alone supplies no
peak-qubit certificate.

## 1. A gauge-invariant public phase

Use homogeneous projective coordinates

\[
x=X/Z,\qquad y=Y/Z.
\]

For a finite subgroup point, Z and Y are nonzero. The latter follows from
odd subgroup order: a finite point with y=0 equals its inverse and has
order two. Write chi for the quadratic character modulo p. Since

\[
YZ=yZ^2,
\]

we obtain

\[
\chi(YZ)=\chi(y).
\tag{1}
\]

A projective rescaling `(X,Y,Z) -> (lambda X, lambda Y, lambda Z)` multiplies
YZ by `lambda^2`, which leaves (1) unchanged. At infinity, represented by
`(0,lambda,0)` with nonzero lambda, set the phase to +1. This yields the
total public predicate

\[
\phi(X,Y,Z)=
\begin{cases}
-1,&(YZ)^{(p-1)/2}=p-1\pmod p,\\
+1,&\text{otherwise}.
\end{cases}
\tag{2}
\]

Euler criterion realizes the predicate using multiplication and a public
constant exponent. The zero value at infinity takes the +1 branch directly.
Computing affine coordinates or a modular inverse is unnecessary for (2).
The same product identity applies to Jacobian coordinates, where
`y=Y/Z^3` and `YZ=y Z^4`.

The relation `chi(YZ)=chi(Y)chi(Z)` also permits two sequential Euler
computations with a shared scratch allocation. Under the extension
`chi_tilde(0)=+1`, the Y factor must be enabled only when `Z != 0`:

\[
\phi(X,Y,Z)=
\bigl(\widetilde\chi(Y)\bigr)^{[Z\ne0]}
\widetilde\chi(Z).
\tag{3}
\]

The guard handles arbitrary projective gauges at infinity. For example,
over F_7, `(0,3,0)` represents infinity and chi(3)=-1. Unguarded separate
phases would assign -1 to that representation. The product construction
and guarded split construction both assign +1. Tests retain this case.

## 2. Balance and Fourier recovery

Since `p = 3 mod 4`, `chi(-1)=-1`. Each nonidentity point pairs with its
inverse and their phases have opposite signs. The identity contributes +1,
so the subgroup contains `(q+1)/2` positive phases and `(q-1)/2` negative
phases. Consequently,

\[
\frac1q\sum_{R\in\langle P\rangle}\phi(R)=\frac1q.
\tag{4}
\]

Prepare the uniform superposition over `a,b in Z_q`, apply
`phi(aP+bQ)` as phase and use negative-sign Fourier transforms. Writing
`Q=dP` and replacing `a` by `u-db` shows that the sum over b vanishes
unless `t=ds`. At the zero Fourier pair, equation (4) gives amplitude 1/q.
Every nonzero s on the relation recovers `d=t/s mod q`. Thus

\[
\Pr(\text{verified ratio recovery})=1-q^{-2}.
\tag{5}
\]

The replay checks all 38 nonzero key fixtures on the full prime-order
curves `(p,q)=(7,11),(7,13),(11,17)`. The respective exact recovery
probabilities are `120/121`, `168/169` and `288/289`.

This balance proof uses the congruence condition on p. The builder rejects
Legendre-phase construction under `p = 1 mod 4` rather than applying (5)
outside its assumptions.

## 3. Complete point arithmetic from public doubles

The point layer uses the Renes--Costello--Batina complete addition formulas
for prime-order short Weierstrass curves. The exact 40-assignment program
is the EFD `add-2015-rcb` schedule in homogeneous projective coordinates.
Each assignment becomes a fresh field node in the DAG; safe public
constant folding removes redundant operations.

For a scalar bit c and a fixed public affine addend `(u,v)`, the input
point to the addition formula is

\[
(cu,\;1+c(v-1),\;c).
\tag{6}
\]

It represents infinity when c=0 and the public point when c=1. Formula (6)
requires only the scalar wire and public coefficients. RCB addition then
handles identity inputs, doubling and inverse pairs through the same
arithmetic program. The original point remains a source of the reversible
XOR step macro, so cleanup can restore every temporary register.

The complete arithmetic path has 2 n_s controlled public additions.
The builder exposes each step's boundaries and its three output
coordinates. The global scheduler may compute, retain, remove and
recompute point checkpoints, charging all reversible operations.

The first scalar step admits a direct specialization. Starting with a clean
three-field checkpoint, X/CX gates controlled by the first scalar bit write
the three coordinates in (6). They can initialize and later clear the
checkpoint without allocating a permanent representation of the identity.
This changes only the representative supplied to later complete additions.
Their group outputs remain equal, and equations (1), (2) and (7) ensure
that phase and canonical output are unchanged. The scalar control remains
live through uncomputation. A complete schedule may therefore charge only
the 2 n_s scalar wires as fixed input storage, then allocate the first
3n-bit point checkpoint through this direct step. The unit test compares
both first-step choices through all readouts.

Sources:

- Renes, Costello and Batina, *Complete addition formulas for prime order
  elliptic curves*, EUROCRYPT 2016 camera-ready version,
  [ePrint 2015/1060](https://eprint.iacr.org/2015/1060).
- Bernstein and Lange's Explicit-Formulas Database,
  [homogeneous projective `add-2015-rcb`](https://www.hyperelliptic.org/EFD/g1p/auto-shortw-projective.html#addition-add-2015-rcb).

## 4. The full-output comparator must use a canonical point label

RCB coordinates can carry a scale that depends on the path taken through
the scalar bits. Equal group points can therefore produce unequal raw
triples. A full-output hidden-subgroup oracle must remove that path
information from the retained label.

One comparator computes `z_inv = Z^(p-2)` and retains the affine pair
`(X z_inv, Y z_inv)`. At infinity this pair is `(0,0)`. An odd-order
subgroup excludes the finite point `(0,0)`, so that sentinel is unambiguous.
This comparator has 2n retained output bits.

The tighter comparator retains n+1 bits:

\[
\operatorname{enc}(R)=
\begin{cases}
(p,0),&R=O,\\
(x,[\chi(y)=-1]),&R=(x,y).
\end{cases}
\tag{7}
\]

The field modulus p fits in the n-bit output and differs from every finite
x coordinate. For a fixed x, the two nonzero y roots are negatives, with
opposite Legendre symbols. Thus (7) is injective on the odd subgroup.
Its readout DAG computes affine x and Euler(YZ). The epilogue extracts
the sign bit and replaces x by p when Z=0. All temporary fields are then
uncomputed while the n+1 output bits remain live.

A negative control records what happens when raw RCB triples are retained.
For d=3 the verified ratio recoveries are approximately 0.3231, 0.3281 and
0.2439 on q=11,13,17. The corresponding canonical full-output probabilities
are 10/11, 12/13 and 16/17. This test detects the path-dependent gauge.

## 5. A finite width certificate for preparation and Fourier transforms

The arithmetic oracle operates on binary scalar registers. Equation (5)
uses the q-dimensional Fourier transform and a uniform state on the first
q basis labels. The following finite construction charges their width.

Set `m=ceil(log2(q))` and `D=2^m`. Embed the transform as

\[
U_q=F_q\oplus I_{D-q}
\]

on the existing m wires. Complex Givens elimination factors U_q into at
most `q(q-1)/2` two-level rotations and q diagonal basis phases. Each
two-level rotation acts on a pair of computational basis states. A Gray
path of Hamming length h maps that pair to one differing in a single bit;
the rotation can be applied as a pattern-controlled one-qubit gate and
the path undone. This uses `2h-1` pattern-controlled gates, with at most
m-1 controls, on the same m wires.

Barenco et al. give exact decompositions of these controlled one-qubit
operations into one-qubit U(2) gates and CX with zero workspace. This
provides an ancilla-free width certificate in that ideal gate model.
The q diagonal basis phases have the same controlled-gate form.

Uniform preparation uses q-1 two-level rotations on basis pairs `(0,j)`.
Before step j the amplitude at label zero is `sqrt((q-j+1)/q)`. Applying
a real rotation with sine `1/sqrt(q-j+1)` leaves amplitude `1/sqrt(q)`
at label j, and continues with the required amplitude at zero. Padding
states retain zero amplitude.

`fourier_width_certificate(q)` constructs these matrices, checks the QR
reconstruction and verifies uniform preparation numerically. It records
the two-level counts and the Gray-path operation counts. The other scalar
register stays live, so both preparation and Fourier stages use the same
2m input wires. Any retained point-output wires remain part of that stage's
allocation. The arithmetic scheduler can compare its peak with
`2m + retained_output_bits` to obtain a finite whole-algorithm width bound.

The certificate does not emit native rotation circuits. Dense QR takes
classical work exponential in m, and its gate count is also exponential.
This construction closes the finite-width accounting on the toy instances.
A polynomial-size arbitrary-modulus Fourier implementation requires a
separate resource analysis. Approximation of rotations into a finite
fault-tolerant gate set must also charge its precision and gate budget.

Source: Barenco et al., *Elementary gates for quantum computation*,
[quant-ph/9503016](https://arxiv.org/abs/quant-ph/9503016), especially the
workspace discussion in Section 2 and the controlled-gate constructions.
The version-pinned PDF hash and exact claim scope appear in
[PHASE_SOURCE_PINS.json](PHASE_SOURCE_PINS.json).

## 6. Relationship to published low-space arithmetic

Chevignard, Fouque and Schrottenloher's EUROCRYPT 2026 construction uses
projective coordinates obtained through residue arithmetic and a Legendre
symbol to avoid modular inversion. It gives an established comparison
target for the present complete-schedule experiments:
[publisher record](https://link.springer.com/chapter/10.1007/978-3-032-25291-3_13).

The TGB-04 projective DAG uses ordinary field registers and public double
chains. Its native resource receipt measures a concrete implementation of
that DAG. The Legendre identity and the use of complete projective
arithmetic are established ingredients; the notebook's contribution here
is the measured composition with its checkpoint schedules and fair
canonical-output controls.
