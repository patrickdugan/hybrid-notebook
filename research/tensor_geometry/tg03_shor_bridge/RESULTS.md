# TGB-03 results: task-preserving compression for Shor

## What the CPU experiment establishes

The notebook can optimize a boundary for the Fourier information that Shor
uses. Exact source fidelity gives a stronger preservation target, and the
best source codec can have a different orientation from the best task codec.
The study verifies this distinction on actual tiny elliptic-curve groups,
then implements public one-bit and phase oracles for their group functions.

The resulting prototypes reduce output storage and specify a task-preserving
interface. A scalable reduction in peak logical qubits depends on computing
the interface with less reversible workspace. The toy phase compiler exposes
its full exponential setup cost. Native arithmetic and gate decompositions
remain separate compiler work.

## 1. Elliptic-curve recovery

Let `Q=dP` in a public prime-order subgroup of size q. The ideal hidden-subgroup
state uses uniform inputs `a,b in Z_q` and computes `aP+bQ`. Negative-sign
Fourier transforms give a relation `t=ds`; a nonzero s yields a candidate
`d=t/s mod q`, verified by multiplying P. The standard ideal recovery
probability is `(q-1)/q`.

The implementation uses seven small curves of group orders
`3,5,7,11,13,17,19` and checks all 68 nonzero private-key fixtures. Its group
law uses exact finite-field arithmetic. The control transforms are ideal
Z_q transforms; conversion to an approximate binary gate circuit is outside
this state-level experiment.

### An intermediate channel has a task-specific observable

Insert a work channel after computing aP and before adding bQ. Write its
composite Kraus matrices as K_alpha and their group-character coordinates
as Khat_alpha. The exact Fourier distribution is

\[
P(s,t)=\frac1q\sum_\alpha
|\widehat K_\alpha(-td^{-1},-s)|^2.
\]

The probability of retaining the correct Fourier relation is

\[
S=\frac1q\sum_{\nu,\alpha}|\widehat K_\alpha(\nu,\nu)|^2.
\]

Source fidelity satisfies `F_e<=S`. A public nonzero point translation has
`F_e=0` and `S=1`, with ordinary key recovery unchanged. This control uses
the public group operation and gives a direct reason to score the algorithm's
continuation explicitly.

For q=7, the replay gives:

| Intermediate work channel | Quantum message dimension | Actual outcomes | Source fidelity | Verified ratio recovery |
|---|---:|---:|---:|---:|
| Identity | 7 | 1 | 1 | 0.8571428571 |
| Coordinate blocks of sizes 3,3,1 | 3 | 3 | 19/49 | 0.3323615160 |
| Character blocks of sizes 3,3,1 | 3 | 3 | 19/49 | 0.8571428571 |
| TGB-02 fusion frame in point coordinates | 3 | 4 | 3/7 | 0.3880405329 |
| Same frame after character rotation | 3 | 4 | 3/7 | 0.6011384145 |

Character coordinates require an implementation of the group-character
basis transform. The dense CPU transform uses a q-point enumeration and is
charged accordingly. Every channel restores the full point register before
the next controlled addition. Its boundary width and its arithmetic peak
therefore have separate ledger entries.

With arbitrary basis operations available, the exact registered relation
frontier is

\[
S^*(q,k,Z)=\min(1,Zk/q).
\]

The ratio-decoder frontier is `min(q-1,Zk)/q`. These formulas count actual
classical outcomes and allow hidden mixed branches. Their assumptions concern
the declared decoder and basis access. A supplied known nonzero character
state enables a different decoder using the second Fourier register alone;
its preparation cost is part of the algorithm.

## 2. A public one-bit oracle

For a completed point function, hashing the output into fibers of sizes c_j
gives ratio recovery

\[
P_{\rm value}=1-\sum_j(c_j/q)^2.
\]

A clean phase oracle for a binary hash gives

\[
P_{\rm phase}=1-\left(\frac{c_0-c_1}{q}\right)^2.
\]

On an odd-order subgroup over an odd prime field, every nonidentity point
pairs with its inverse. Their canonical affine y coordinates have opposite
parity. Setting `h(O)=0` and taking affine-y parity, or its complement on
nonidentity points, therefore gives fiber sizes `(q+1)/2,(q-1)/2`. The
fixed public sign hash has

\[
\boxed{P_{\rm value}=(1-q^{-2})/2,\qquad P_{\rm phase}=1-q^{-2}.}
\]

At q=19, this is `180/361` for the value bit and `360/361` for the phase
oracle. The hash is defined directly on public point coordinates. Calculating
the affine coordinate can still require modular inversion and other point
arithmetic. Projective-coordinate parity depends on the coordinate scale,
so substituting it requires a separate argument.

For an injective binary point encoding enc and a uniformly sampled public
mask m, define `h_m(w)=m dot enc(w) mod2`. Exact character orthogonality gives

\[
\mathbb E_m P_{\rm value\ hash}(y)=\tfrac12P_{\rm full}(y)
+\tfrac12\mathbf1_{y=0},\qquad
\mathbb E_m P_{\rm phase\ hash}(y)=P_{\rm full}(y).
\]

All masks, including zero, are included. The phase identity reproduces the
entire measured distribution in expectation. It assumes a clean phase
oracle, obtainable from a clean binary XOR hash with a `|->` target. The
reversible workspace for that oracle is charged separately. May and Schlieper
provide the established hashed-period-finding framework; this study checks
the phase specialization as an elementary collision-kernel identity and
makes no priority claim.

## 3. Finite factoring runs

The factoring simulator uses public instances `(N,a)=(15,2),(21,2),(33,2),
(35,2)`, with `2 ceil(log2 N)` Fourier input bits. Candidate orders come from
continued fractions and are verified by modular exponentiation. The gcd
step verifies every returned factor. The decoder receives the observed bin
and public parameters.

| Instance | Full output | Mean one-bit value hash | Mean phase hash |
|---|---:|---:|---:|
| N=15 | 0.5 | 0.25 | 0.5 |
| N=21 | 0.3308432182 | 0.1654216091 | 0.3308432182 |
| N=33 | 0 | 0 | 0 |
| N=35 | 0.3306860958 | 0.1653430479 | 0.3306860958 |

These are unconditional probabilities of returning verified nontrivial
factors under the fixed decoder. N=33 retains a bad-base case whose half-order
power is minus one. The phase-hash identity also holds for these finite
power-of-two registers, where the order need not divide the Fourier precision.

The intermediate codec audit has twelve cuts and 48 arms. For N=21 after an
eight-entry prefix, a public prefix codec retains three quantum bits with
unit source fidelity and unchanged recovery. It restores the original five
residue bits before continued arithmetic. The same prefix table already
contains `2^6 mod21=1`, which exposes the order through classical enumeration.
Both costs remain in the receipt. [PERIOD_RESULTS.md](PERIOD_RESULTS.md)
contains the full comparison and the postprocessor contract.

## 4. A compiled toy phase oracle with its setup charged

The public phase compiler expands the affine-sign Boolean function into its
exact algebraic normal form. Each monomial becomes a controlled phase. Every
binary input, including padding outside Z_q, is checked independently against
the curve arithmetic.

| Subgroup order | Input qubits | Extra output ancillas | Phase terms | Per-key binary table entries |
|---:|---:|---:|---:|---:|
| 7 | 6 | 0 | 16 | 64 |
| 11 | 8 | 0 | 124 | 256 |
| 19 | 10 | 0 | 482 | 1,024 |

These widths apply to the abstract phase oracle with arbitrary-degree phase
operations. State preparation, Fourier synthesis and native gate decomposition
require their own accounting. The compiler keeps both input registers live.
Combining its output savings with a single recycled control requires a
sequentially compatible implementation.

For n input bits per scalar, this compiler enumerates `4^n` assignments and
uses `O(n4^n)` classical transform work. Its q-point list contains the public
Q at index d; scanning that list supplies a classical solution lookup. The
study therefore uses this implementation as an exact finite control with
the setup cost exposed. A practical quantum algorithm needs a compact
arithmetic construction for the same clean phase.

## 5. What the n-bit scaling requires

For an n-bit integer N, published residue-number-system methods combined
with the Ekerå-Håstad variant already give `n/2+o(n)` logical qubits. For
elliptic curves, resource formulas usually use the prime-field bit length;
the scalar range is determined by the subgroup order. The current source
notes include the EUROCRYPT 2026 hashed ECDLP construction at `3.12n+o(n)`
and the September 2026 Luo et al. preprint at `3n+6 floor(log2 n)+O(1)`.
Their concrete 256-bit examples report 1,098 and 835 logical qubits under
their respective circuit assumptions. Gate counts and version details are
recorded in [RESOURCE_NOTES.md](RESOURCE_NOTES.md).

For a flat q-dimensional source at an intermediate ECDLP boundary, TGB-02's
bound is `F_e<=2^b/q`, where b counts retained quantum bits. That bound is a
constraint on preserving the source. The current task formulas allow a
coarser interface. Lowering the total live width requires either a direct
small-workspace oracle or an encoded continuation with a proven update law.

A deterministic compressed label that supports the cyclic shift obeys
`h(x+1)=V h(x)` for a permutation V. Its image size divides q. At prime q,
the label is constant or injective. A one-bit hash therefore needs a global
oracle computation or another representation to support continued arithmetic.

The next compiler comparison should charge complete point or residue
arithmetic, cleanup, live inputs, classical setup, gates and registered
recovery. Its benchmark target is an existing efficient circuit for the same
task. The present branch supplies exact task metrics and finite oracle
certificates for that comparison.

## Validation

Exact bounds use rational arithmetic; finite group operations use integers.
The Fourier and channel replays use complex float64 arithmetic with declared
tolerances. All records, unit tests, cross-kernel replay and isolated archive
status appear in [results/verification.json](results/verification.json).
No QPU execution was performed. The written proofs have independent review;
proof-assistant formalization remains future work.
