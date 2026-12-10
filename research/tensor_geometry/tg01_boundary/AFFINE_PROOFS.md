# Finite affine geometry supplies a compact classical transcript

The construction below implements the optimal classically assisted flat-spectrum fidelity through a small quantum register while preserving every entry of the correlated density matrix. It specifies the classical outcome count exactly. Its arithmetic uses finite fields of orders 2, 4, 8 and 16, so the implementation can be checked with integers on a CPU.

## 1. The communication contract

A reference system `A` and a source system `B` begin in

\[
|\Phi_R\rangle=\frac1{\sqrt R}\sum_{i=1}^R|i\rangle_A|i\rangle_B.
\]

An encoder acts on `B` and produces a classical outcome `z` plus a quantum system `Q` of dimension at most `k`. The decoder receives `z` and `Q`, and returns a system with the original `R` labels. The encoder and decoder may use local ancillary systems. The model permits the stated classical message and quantum register across this boundary; any prior entanglement or other resource crossing it would require separate accounting.

For a finite-outcome protocol, write `Z` for the number of possible recorded outcomes. In the construction every outcome corresponds to one diagonal Kraus operator. A second theorem below covers arbitrary local outcome-conditioned encoders and decoders.

## 2. Lines over a finite field

Set `q=2^s`, `R=q^2` and `k=q`. Identify the labels with points `(x,y)` in `GF(q)^2`. The affine lines are

\[
L_{\infty,b}=\{(b,y):y\in\mathrm{GF}(q)\},\qquad
L_{m,b}=\{(x,mx+b):x\in\mathrm{GF}(q)\}.
\]

There are `q(q+1)` lines. Each contains `q` points, and every point lies on `q+1` lines. Two distinct points lie on exactly one common line: equal first coordinates select the vertical line; otherwise the field division `(y_2-y_1)/(x_2-x_1)` determines the slope, after which the intercept is fixed.

If `B` is the binary line-by-point incidence matrix, these facts give

\[
B\mathbf1=q\mathbf1,\qquad
B^T\mathbf1=(q+1)\mathbf1,\qquad
\boxed{B^TB=qI+J}.
\]

The executable uses polynomial bases with modulus `x+1`, `x^2+x+1`, `x^3+x+1`, and `x^4+x+1` for `q=2,4,8,16`. Addition is bitwise XOR. It checks the finite multiplication tables for inverses and associativity, and verifies distributivity exhaustively. Every incidence identity is checked with integer arithmetic.

## 3. A trace-preserving instrument with dimension-q branches

Let `P_L` project onto the labels in line `L`. Define

\[
K_L=\frac{P_L}{\sqrt{q+1}}.
\]

Point incidence gives

\[
\sum_L K_L^\dagger K_L
 =\frac1{q+1}\sum_LP_L=I.
\]

Each Kraus operator has rank `q`. To expose the quantum register explicitly, choose an isometry `V_L:C^q -> C^R` whose range is the span of line `L`. The encoder uses `A_L=V_L^dagger/sqrt(q+1)` and records `L`. The decoder embeds the received register by `V_L`. Their composition is `K_L=V_L A_L`, and `sum_L A_L^dagger A_L=I`.

For the flat source, the probability of each outcome is

\[
\Pr(L)=\frac{q}{R(q+1)}=\frac1{q(q+1)}.
\]

Conditioned on `L`, the normalized reference-output state is

\[
|\Phi_L\rangle=\frac1{\sqrt q}\sum_{i\in L}|ii\rangle.
\]

Its target fidelity is `q/R`. Averaging over the outcomes gives

\[
\boxed{F=\frac qR=\frac1q.}
\]

This fidelity reaches the general upper bound for a register of dimension `q` under the stated communication contract. Any pure bipartite state of Schmidt rank at most `k` has squared overlap with `|Phi_R>` at most `k/R`: if its coefficient matrix is `M`, then

\[
\frac{|\operatorname{Tr}M|^2}{R}
 \leq\frac{\|M\|_*^2}{R}
 \leq\frac{k\|M\|_F^2}{R}=\frac kR.
\]

The inequality extends to mixtures by linearity of overlap with a pure target. A state on `A` and a `k`-dimensional register has Schmidt number at most `k`, and subsequent local decoding preserves this bound. The affine output therefore has Schmidt number exactly `q`, and dimension `q` is necessary to reach its fidelity in this model.

## 4. Exact operator Schmidt rank stays full

After discarding the classical record, the output takes the correlated form

\[
\rho_{\rm aff}=\frac1R\sum_{i,j}C_{ij}|i\rangle\langle j|_A
 \otimes|i\rangle\langle j|_B,
\]

where

\[
C_{ii}=1,\qquad C_{ij}=\frac1{q+1}\quad(i\ne j).
\]

The off-diagonal value follows from the unique line through each pair. Every coefficient is nonzero. The local matrix units form bases, so the operator Schmidt rank across the reference-output cut is exactly

\[
\boxed{\operatorname{OSR}(\rho_{\rm aff})=R^2=q^4.}
\]

The same conclusion follows by realignment, whose matrix is diagonal with those nonzero coefficients. The squared fidelity can also be checked directly:

\[
F=\frac{R+R(R-1)/(q+1)}{R^2}=\frac1q.
\]

Thus a quantum register of dimension `q` and a finite classical transcript can produce an averaged output with full exact operator Schmidt rank. The latter describes the averaged operator's algebraic expansion. The explicit encoder supplies the operational register dimension.

## 5. A sharp lower bound on diagonal Kraus outcomes

Consider a full-support correlated pure input, and a diagonal instrument with exactly one Kraus operator per recorded outcome. Suppose each diagonal Kraus operator has at most `k` nonzero entries. If its output has every correlated density-matrix coefficient nonzero, then

\[
\boxed{Zk(k-1)\geq R(R-1).}
\]

**Proof.** For every pair of distinct labels, at least one Kraus support must contain both. A support of size at most `k` covers at most `k(k-1)/2` unordered pairs. The `Z` supports must cover all `R(R-1)/2` pairs, which proves the inequality. Complex phases can cancel contributions, so support coverage is a necessary condition; the affine construction uses positive coefficients and has no cancellation.

At `R=q^2,k=q`, the lower bound reads `Z>=q(q+1)`. The affine instrument attains it exactly. It is therefore optimal for outcome count in this diagonal, single-Kraus-per-outcome class under the full-support requirement.

The outcome convention matters. If an outcome groups several hidden Kraus operators, the pair-count argument counts those operators individually. Such grouping belongs to a different protocol description.

### General outcome-conditioned quantum register

For any encoder/decoder under the contract of Section 1,

\[
\boxed{\operatorname{OSR}(\rho_{AB})\leq Zk^2.}
\]

For each outcome, expand its unnormalized state on `A tensor Q` in a basis of the `k^2` local operators on `Q`. Local decoding preserves an expansion with at most `k^2` product terms. Summing the `Z` outcomes gives the displayed bound. The argument permits mixed conditional states and arbitrary local completely positive decoders. Retaining the record as part of the receiving side also permits the same bound.

A full operator Schmidt rank `R^2` therefore requires `Z>=ceil(R^2/k^2)` in this broader class. The affine outcome count exceeds this general lower bound by `q`. The diagonal counting theorem establishes its sharper optimality within the specified subclass.

## 6. Two controls with explicit records

### Disjoint lines from one parallel class

The `q` vertical lines partition the point set. Using `K_L=P_L` for those lines gives a trace-preserving instrument with `q` outcomes. Every branch still has dimension `q` and fidelity `q/R`.

Its correlation matrix retains a pair exactly when both labels lie in the same block. Consequently,

\[
F_{\rm parallel}=1/q,\qquad
\operatorname{OSR}(\rho_{\rm parallel})=q\cdot q^2=q^3.
\]

The affine plane and the parallel class have the same required branch dimension and target fidelity, while their classical transcripts and exact operator ranks differ.

### The instrument over all q-element subsets

Taking every `q`-element subset `S` and using

\[
K_S=\frac{P_S}{\sqrt{\binom{R-1}{q-1}}}
\]

also gives a trace-preserving instrument. Its off-diagonal multiplier is

\[
\frac{\binom{R-2}{q-2}}{\binom{R-1}{q-1}}
 =\frac{q-1}{R-1}=\frac1{q+1}.
\]

It implements precisely the affine Schur channel on every input matrix. Its transcript has `binom(R,q)` outcomes. The affine geometry realizes the same averaged channel using `q(q+1)` outcomes.

## 7. Executed resource ledger

All outcomes of the affine and parallel instruments are equiprobable on the flat source. Fixed-length classical bits use `ceil(log2 Z)`; the asymptotic entropy of the affine record is `log2(q(q+1))` bits.

| q | R | Quantum qubits | Affine outcomes | Fixed classical bits | Affine OSR | Fidelity | Parallel outcomes | Parallel OSR |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 2 | 4 | 1 | 6 | 3 | 16 | 1/2 | 2 | 8 |
| 4 | 16 | 2 | 20 | 5 | 256 | 1/4 | 4 | 64 |
| 8 | 64 | 3 | 72 | 7 | 4,096 | 1/8 | 8 | 512 |
| 16 | 256 | 4 | 272 | 9 | 65,536 | 1/16 | 16 | 4,096 |

At `R=64`, the all-subsets description uses **4,426,165,368 outcomes**, requiring 33 fixed classical bits. The affine design uses 72 outcomes and seven fixed bits for the identical channel. The parallel control needs three fixed classical bits and has operator Schmidt rank 512.

These are exact logical register and record counts for finite instruments. The implementation does not compile their measurements or decoders to a hardware architecture, so gate count and physical duration remain unspecified.

## 8. CPU replay

```sh
python research/tensor_geometry/tg01_boundary/affine_instrument.py
python -m unittest discover -s research/tensor_geometry/tg01_boundary -p 'test_affine_instrument.py' -v
```

The deterministic receipt contains **81,142 checks**. The finite-field and incidence checks use integers; normalized Kraus products, branch probabilities and fidelities use Python `Fraction`. A dense `q=2` channel calculation separately checks trace preservation, target overlap and the realigned operator rank. Its maximum trace-preservation discrepancy is `2.22e-16`.

Five unit tests cover specified field products, the order-two plane's equality with all pairs, explicit enumeration of the order-four all-subsets channel, the uncovered pairs caused by removing one line, and a random local encoder/decoder that saturates the general `Zk^2` operator-rank bound. The full construction and tests use zero QPU seconds.
