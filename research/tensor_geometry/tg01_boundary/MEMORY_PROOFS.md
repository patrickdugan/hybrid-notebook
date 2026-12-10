# Quantum memory with a classical branch record

## Source and scope

This study reproduces the compression theorem of Omri Farber and Gilad Gour,
[Classical Communication Helps Single-Shot Quantum Compression](https://arxiv.org/abs/2610.14785),
arXiv:2610.14785v1 (2026). Lemma 6 characterizes the allowed channels through
the ranks of their Kraus operators. Theorem 7 gives the spectral optimum and
an attaining instrument. Theorem 5 supplies the unassisted comparison;
Corollary 9 gives a family with an unbounded saving in quantum dimension.
The primary PDF was read through the relevant proofs on pages 8–14. Its
SHA-256 is `292f7a3b7e4fa446be61c9bf076baae75b3e24d01e406c0e64f45bcd7ce070ba`.

The derivation below was obtained during this notebook audit and matched to
that prior result. The contribution here is an executable reconstruction of
the attaining instrument, with CPU checks that connect its memory use to
the notebook's boundary tensors. The source's general theorem receives its
original attribution.

All fidelities in this file are **squared** fidelities. Farber–Gour use their
square roots as source fidelity.

## The channel contract

Let the source have eigenvalues `p_i > 0`, summing to one, and write its
purification as

\[
|\psi_p\rangle=\sum_{i=1}^R\sqrt{p_i}|i\rangle_A|i\rangle_B.
\]

The reference `A` remains inaccessible. An encoder at `B` produces a quantum
message of dimension at most `k` and a classical outcome `z`. The decoder
receives both. The model permits a source-dependent encoder, a noiseless
quantum message, and an unrestricted classical transcript; it begins with
unentangled laboratories. We evaluate the trace-preserving channel after
averaging every outcome.

Such a channel has a Kraus representation

\[
\Lambda(X)=\sum_z K_z X K_z^\dagger,\qquad
\sum_z K_z^\dagger K_z=I,\qquad\operatorname{rank}K_z\le k.
\]

To realize any such representation, choose an isometry `V_z` whose image
contains the range of `K_z`, and put `E_z=V_z^\dagger K_z`. Sending the
`k`-dimensional output of the instrument `E_z`, with its classical label,
allows the decoder to apply `V_z`. Conversely, composing an encoding branch
with a decoder factors its Kraus operator through a space of dimension `k`.
Farber–Gour's Lemma 6 extends this characterization to the full allowed LOCC
protocol, including classical communication in either direction.

The objective therefore has the concrete form

\[
F_e(p,\Lambda)=\sum_z|\operatorname{Tr}(P K_z)|^2,
\qquad P=\operatorname{diag}(p).
\]

The reference marginal stays equal to `P` under every channel in this
contract. A normalized Schmidt truncation changes that marginal, which
places it in a different optimization problem.

## A dual bound that covers every allowed channel

Choose a positive diagonal matrix `Y` satisfying

\[
\sum_{i=1}^k\left(\frac{p_i^2}{Y_i}\right)_{\downarrow}\le1.
\]

For an arbitrary matrix `K` with rank at most `k`, apply the singular-value
trace inequality to `K Y^{1/2}` and `Y^{-1/2}P`. Cauchy–Schwarz then gives

\[
\begin{aligned}
|\operatorname{Tr}(P K)|^2
&\le \|K Y^{1/2}\|_F^2
       \sum_{i=1}^k\sigma_i(Y^{-1/2}P)^2\\
&\le\operatorname{Tr}(Y K^\dagger K).
\end{aligned}
\]

Summing over the Kraus operators establishes

\[
F_e(p,\Lambda)\le\operatorname{Tr}Y.
\]

This bound applies to general complex Kraus operators. Restricting a
calculation to diagonal Kraus operators therefore preserves the global
optimum whenever those operators attain the bound.

## Spectral threshold and exact optimum

Sort `p` in decreasing order. For `k<R`, choose a threshold `b>0` such that

\[
\sum_i\min\{1,p_i^2/b^2\}=k.
\]

Let `m` count the entries above the threshold. An entry equal to `b` can be
assigned to either adjacent group. Then

\[
b^2=\frac{\sum_{i>m}p_i^2}{k-m},\qquad
c=\sum_{i\le m}p_i+(k-m)b.
\]

The optimal squared fidelity is

\[
\boxed{F_e^{\mathrm{assist}}(p,k)=c^2.}
\]

An explicit dual witness is

\[
Y_i=\begin{cases}
c p_i,&i\le m,\\
c p_i^2/b,&i>m.
\end{cases}
\]

Its largest `k` values of `p_i^2/Y_i` sum to one, and its trace is `c^2`.
For `k=R`, the identity channel attains one. At `k=1`, the formula becomes
`sum_i p_i^2`.

An equivalent optimization, useful for an independent numerical check, is

\[
\sqrt{F_e^{\mathrm{assist}}(p,k)}
=\max_{0\le\mu_i\le1,\ \sum_i\mu_i^2\le k}\sum_i p_i\mu_i.
\]

The threshold solution has `mu_i=min(1,p_i/b)`. The code also solves this
convex problem using SLSQP on the small fixtures, starting from an interior
point and retaining any final feasibility correction in the receipt.

## An explicit instrument with few outcomes

For a tail label define `pi_i=p_i^2/b^2`. These inclusion probabilities lie
in `[0,1]` and sum to the integer `k-m`. Choose a distribution `w_S` on
tail subsets of that cardinality whose inclusion marginals are `pi_i`.
Define diagonal Kraus operators by

\[
K_S=\sqrt{w_S}\left(
\sum_{i\le m}|i\rangle\langle i|
+\sum_{i\in S}\frac{b}{p_i}|i\rangle\langle i|
\right).
\]

Each branch uses at most `k` dimensions. The inclusion identities give
`sum_S K_S^\dagger K_S=I`, while `Tr(PK_S)=sqrt(w_S)c`. Thus the channel
attains the dual value `c^2`.

The implementation finds `w_S` by laying intervals of lengths `pi_i` along
`[0,k-m]`. For a uniform offset `u` in `[0,1)`, it selects the intervals
containing `u,u+1,...,u+k-m-1`. Every interval has length at most one, so a
sample selects distinct labels. Its inclusion probability is exactly its
length. Fractional cumulative endpoints divide the unit interval into at
most `R-m` constant subsets. Their lengths give the finite distribution.
The same outcome bound follows from Caratheodory's theorem in the source.

Binary64 cumulative sums lost relative accuracy on small tail probabilities
in the first implementation. The final code uses 80-digit Decimal arithmetic
for interval endpoints, applies the sum-rounding correction to a coordinate
with available slack, and converts each final interval length once. The
regression fixture contains a geometric spectrum of rank 32. The resulting
channel completeness residual is below `2e-13` in that test.

Constructor weights `w_S` and measured branch probabilities serve different
roles. On the source, the latter are

\[
\Pr(S)=w_S\left(\sum_{i\le m}p_i+
                       b^2\sum_{i\in S}\frac1{p_i}\right).
\]

Both are saved for the worked example. The classical outcome can use a
fixed register of `ceil(log2(number of outcomes))` bits. The study counts
this register and treats its transmission cost as free, as required by the
theorem's contract.

## Connection to exact tensor prices

For a flat spectrum, a convenient attaining instrument uses every
`k`-element subset. Each diagonal projector is divided by
`sqrt(comb(R-1,k-1))`. The resulting correlation matrix obeys

\[
C_{ii}=1,\qquad C_{ij}=\frac{k-1}{R-1}\quad(i\ne j),
\qquad F_e=\frac{k}{R}.
\]

For `k>1`, every entry of `C` is nonzero. Local grouping of the bra and ket
indices gives operator Schmidt rank `R^2` for the density tensor. Under
the Euclidean shared-label price, its price remains `2 W(S) log2 R`.
The same channel passes through a quantum message of dimension `k`.
This example makes the role of the classical branch record explicit in
the memory calculation.

For `R=5, k=2`, the all-subset channel has squared fidelity `0.4` and full
operator Schmidt rank `25`. A partition into blocks of sizes `2,2,1`
has fidelity `0.36`. The all-subset example also shows the domain of the
hard-partition identity `Delta H=W(S)log2(1/F)`: general Schur channels can
retain the entire exact price while their fidelity falls below one.

## Counting the classical outcomes

There is a useful dimension bound alongside the fidelity theorem. Suppose
an instrument has `Z` classical outcomes and sends a quantum system of
dimension `k`. For each outcome, the conditional reference–message operator
has at most `k^2` operator Schmidt terms. Applying the local decoder preserves
that upper bound. Adding the outcomes gives

\[
\operatorname{OSR}(\rho_{\mathrm{out}})\le Zk^2.
\]

This argument permits mixed encoding and decoding branches. A full-support
shared-label output has operator Schmidt rank `R^2`, which requires
`Z >= ceil(R^2/k^2)` under this one-way transcript contract.

For the diagonal pure-branch instruments used here, support counting gives
an additional bound. A branch supported on at most `k` labels covers at most
`k(k-1)` ordered pairs of distinct labels. Full coherence support therefore
requires

\[
Z\,k(k-1)\ge R(R-1).
\]

At `k=2`, every pair needs its own branch, giving at least `comb(R,2)`
outcomes. The all-subset instrument attains that count. The systematic
instrument can attain the same fidelity with a sparser coherence pattern
and fewer outcomes. These elementary rank and pair-count bounds describe
a cost that the free-classical-communication optimum leaves uncharged.

## A nonuniform example and fidelity conventions

For `p=(1/2,1/4,1/4)` and `k=2`, the attaining Kraus operators are

\[
K_1=\operatorname{diag}(1/\sqrt2,1,0),\qquad
K_2=\operatorname{diag}(1/\sqrt2,0,1).
\]

They give `F_e=(1/2+1/(2 sqrt(2)))^2=0.728553390593...`.

| Admissible operation | Optimal or attained squared fidelity |
| --- | ---: |
| Normalized pure state of Schmidt rank at most two | `0.75` |
| Trace-preserving compression with a classical outcome | `0.728553390593...` |
| Best partition into blocks of at most two labels | `0.625` |
| Compression through a two-dimensional quantum message alone | `0.5625` |

The unassisted value is `(sum of the largest k p_i)^2`, from Theorem 5.
The pure-state approximation value is `sum of the largest k p_i`.
The table uses the squared-fidelity convention consistently.

## CPU evidence

The default seeded run covers 128 source/dimension cases. It carries out
80 dense encoder/decoder replays, including the untouched reference
marginal, and compares 80 small cases with the independent effect optimizer.
Another 65 random complex channels exercise the general Kraus-rank bound.
The 35 all-subset controls check the flat-spectrum formula and full-support
operator ranks. There are 1,852 explicit assertions in the study receipt,
with a maximum analytic primal/dual/completeness residual of
`1.432187701766452e-14` in the recorded environment. The 13 unit tests cover
input contracts and adversarial cases as well as the constructions.

The SLSQP controls use a separate tolerance of `2e-7`. Their maximum gap
after restoring feasibility was `1.0333600197753867e-8`; their largest raw
quadratic-constraint violation was `7.75993713730827e-9`. The receipt retains
these values and the rescaling applied to each candidate. The other
floating checks use tolerance `2e-9`. These computations check the code
against the analytic result using ordinary floating arithmetic.

The exact rational fixtures reproduce Corollary 9 at a target squared
fidelity of `9801/10000`. Source ranks `17,65,257,1025,4097` require
unassisted dimensions `5,9,17,33,65`; each admits assisted dimension `2`.
These entries are algebraic parameter calculations. Dense simulation is
confined to the small cases listed above.

From the repository root:

```sh
OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 python research/tensor_geometry/tg01_boundary/memory_channel.py > /tmp/memory-channel.json
OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 python -m unittest discover -s research/tensor_geometry/tg01_boundary -p test_memory_channel.py -v
```

The construction assumes the source spectrum and its eigenbasis are known.
Spectrum estimation, the cost of the controlled instrument, classical
transmission latency, and hardware noise need their own resource model.
The present evidence consists of finite CPU calculations and the reproduced
source theorem.
