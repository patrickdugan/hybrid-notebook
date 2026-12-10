# Noncommuting code subspaces and the classical transcript

## Source and scope

The source-fidelity optimum and its spectral dual are reproduced in TGB-01
from Farber and Gour, [arXiv:2610.14785](https://arxiv.org/abs/2610.14785).
Spatial and Naimark complementation are established fusion-frame operations.
See Bownik, Luoto and Richmond, *A combinatorial characterization of tight
fusion frames*, [arXiv:1112.3060](https://arxiv.org/abs/1112.3060), Theorems
2.5 and 2.6, and the earlier equal-rank constructions of Casazza, Fickus,
Mixon, Wang and Zhou, DOI [10.1016/j.acha.2010.05.002](https://doi.org/10.1016/j.acha.2010.05.002).

This study applies those operations to a finite classical-transcript contract.
It supplies rational matrix certificates, explicit encoding and decoding,
and a comparison with commuting code subspaces. The general necessity of
weighted projector resolutions appears in [GENERAL_PROOFS.md](GENERAL_PROOFS.md).
The statements below concern attainment of the exact source-fidelity optimum.
A dimension-independent additive-error transcript separation remains an open
problem here. DIAGONAL_PROOFS supplies certified finite-error gaps in two
small dimensions.

All fidelities are squared. Laboratories begin with independently prepared
local ancillas. One quantum system and its recorded classical outcome travel
to the decoder. A shared random seed can be fixed for fidelity optimization;
an averaged-channel resource ledger must account for such side information.

## 1. Four outcomes for every odd rank R=2k+1

There exist four rank-k orthogonal projectors on dimension `2k+1` such that

\[
\frac{2k+1}{4k}\sum_{z=1}^4P_z=I_{2k+1}.
\]

For `k=1`, use the four tetrahedral lines. Representatives are
`(1,1,1)`, `(1,-1,-1)`, `(-1,1,-1)`, `(-1,-1,1)`; each projector is the
outer product divided by three, and their sum is `4I/3`.

Assume the result at `k-1`. Spatial complements in dimension `2k-1` have
rank k and coefficient `(2k-1)/(4k)`. Taking their Naimark complement changes
the ambient dimension to `4k-(2k-1)=2k+1` and the coefficient to

\[
1-\frac{2k-1}{4k}=\frac{2k+1}{4k}.
\]

This proves the induction. Kraus operators `sqrt((2k+1)/(4k)) P_z` define a
trace-preserving channel with four actual outcomes and quantum dimension k.
Each branch has probability `1/4` on the flat source, and

\[
F_e=\frac{k}{2k+1}.
\]

For `k>=2`, fewer than four outcomes cannot attain this value. Three rank-k
projectors would have a Naimark complement of dimension `3k-(2k+1)=k-1`,
which is positive and smaller than k. The block-rank obstruction in
GENERAL_PROOFS rules out that resolution even with unequal weights and
hidden encoder/decoder Kraus indices. Two outcomes fail the rank-cover
condition. Thus the general minimum is exactly four. At k=1, three coordinate
outcomes attain `1/3`.

The executable certificates include this chain:

| Ambient dimension | Code dimension | Projector coefficient | Outcomes | Exact operator Schmidt rank |
|---:|---:|---:|---:|---:|
| 3 | 1 | 3/4 | 4 | 4 |
| 3 | 2 | 3/8 | 4 | 9 |
| 5 | 2 | 5/8 | 4 | 16 |
| 5 | 3 | 5/12 | 4 | 25 |
| 7 | 3 | 7/12 | 4 | 36 |
| 7 | 4 | 7/16 | 4 | 49 |
| 9 | 4 | 9/16 | 4 | 64 |

All six pairs of projectors fail to commute at each stage. Dimensions 7 and
9 supply small, directly replayed witnesses for the commuting/noncommuting
transcript comparison.

## 2. Commuting code subspaces obey an arithmetic obstruction

Commuting orthogonal projectors admit a common orthonormal eigenbasis. A
rank-k resolution becomes a binary incidence equation

\[
A c=\mathbf1_R,\qquad c>0,
\]

where every column of A contains exactly k ones. Its trace gives
`sum c=R/k`.

Choose a representation with the smallest number z of active columns. Those
columns are linearly independent. If `Av=0`, summing rows gives `sum v=0`;
a nonzero null vector therefore has both signs. Moving the positive weights
along v until one becomes zero would reduce the number of outcomes.

Select an invertible z-by-z binary row minor B. Cramer's rule gives
`det(B)c` integral. Therefore the reduced denominator

\[
q=\frac{k}{\gcd(R,k)}
\]

divides the nonzero integer `det(B)`. For a permitted budget Z>=z, pad B with
an identity block of size `Z-z`. The determinant is preserved. Border the
resulting binary matrix to a `(Z+1)`-by-`(Z+1)` matrix with entries +/-1;
its determinant has magnitude `2^Z |det B|`. Hadamard's inequality yields

\[
q\le |\det B|\le\frac{(Z+1)^{(Z+1)/2}}{2^Z},
\qquad
\boxed{q^2 4^Z\le (Z+1)^{Z+1}}.
\]

The executable evaluates the squared inequality with exact integers.
Dimension-cover and weighted Naimark bounds strengthen some small entries.
The inequalities are necessary conditions; the output labels them as lower
bounds and gives no general sufficiency claim.

For `R=2k+1`, q=k. The required commuting outcome count diverges as k grows,
while the preceding construction uses four outcomes. In particular it is
`Omega(log(k)/log(log(k)))`. Fixed-length classical bit cost is the ceiling
of the logarithm of the outcome count. This establishes an unbounded
classical-alphabet separation at exact optimal fidelity.

For `R=9,k=4,Z=4`, the necessary inequality fails because `4096>3125`.
Five commuting outcomes are sufficient, as certified in DIAGONAL_PROOFS.
At `R=7,k=3`, a separate incidence argument also gives a commuting minimum
of five. The noncommuting constructions use four outcomes in both cases.

## 3. The separation extends to high fidelity

Attach one distinguished level to a flat tail of n=`2k+1` levels. Let

\[
p_0=h=1-\varepsilon,\qquad p_i=t=\varepsilon/n,\qquad
r=\sqrt{n/k},\qquad h>tr.
\]

Use the rank-k tail projectors from Section 1 and let H project onto the
distinguished level. The lifted Kraus operators are

\[
K_z=\frac12(H+rP_z).
\]

Their ranks are `k+1`. Completeness follows from the head coefficient and the
tail resolution. Each outcome has probability `1/4`. Their fidelity is

\[
\boxed{F_e=\left(1-\varepsilon+
\varepsilon\sqrt{\frac{k}{2k+1}}\right)^2}.
\]

This is the m=1 Farber-Gour optimum. In particular, at epsilon=`1/100`, every
member has fidelity at least `(99/100+1/(100 sqrt(3)))^2>99/100`.

### Equality preserves the transcript requirement

Write `s=h+k tr`. The optimal diagonal dual is

\[
Y=\operatorname{diag}(s h,s t/r,\ldots,s t/r).
\]

For a rank-at-most-`k+1` composite Kraus matrix K, set
`B=K Y^(1/2)` and `N=Y^(-1/2) P_source`. If Q is the row-space projector of
B, then

\[
|\operatorname{Tr}(P_{\rm source}K)|^2
=|\langle NQ,B\rangle_{HS}|^2
\le\|NQ\|_F^2\|B\|_F^2
\le\|B\|_F^2.
\]

The spectrum of `N^2` has the strictly largest head value `h/s` and a flat
tail `tr/s`. Equality forces Q to contain H and a k-dimensional tail
subspace. Equality in Cauchy-Schwarz then gives `B=gamma NQ`, hence

\[
K=\beta(H+rP_{\rm tail}).
\]

The common-range argument for an actual outcome in GENERAL_PROOFS collapses
its hidden Kraus indices to one tail projector and one effective weight w.
Completeness becomes

\[
\sum_z w_z=1,\qquad r^2\sum_z w_zP_z=I_n.
\]

Thus attaining the lifted optimum with Z outcomes is equivalent to a tail
weighted rank-k resolution with Z outcomes. The general minimum is exactly
four for k>=2. For commuting protocols, the determinant lower bound transfers
unchanged. These claims include arbitrary hidden encoding/decoding Kraus
indices under the stated one-way contract.

At k=3, the source has dimension eight and the transmitted quantum system
has dimension four. Two transmitted qubits and two fixed classical bits
attain fidelity approximately `0.9931049998228751`. A commuting optimal
instrument needs five outcomes, occupying three fixed classical bits.
Unassisted fidelity is approximately `0.988604081632653`.

The family comparison is at the exact optimal fidelity. The current proof permits
the gap from a smaller commuting alphabet to shrink with dimension or with
epsilon. It supplies no dimension-independent additive-error gap. For this
eight-dimensional source, the exact support certificates in DIAGONAL_PROOFS
also show that four Schur outcomes fail the target `99309/100000`, while five
suffice. The displayed general four-outcome protocol exceeds that target.
Its minimum general outcome count at this lower target remains unresolved.

## 4. Exact certificate coordinates

All stored projector matrices and metrics have rational entries. A positive
definite metric H defines the inner product `x^T H y`. For a basis B of a
subspace, its projector is `B (B^T H B)^(-1) B^T H`. The audit checks

\[
P_z^2=P_z,\quad P_z^T H=H P_z,\quad
\sum_z c_zP_z=I
\]

entry by entry with exact rational arithmetic. Sylvester's criterion checks
positive definiteness of H using its leading principal minors.

For the rational Naimark step, let B_z span each projector's image and
G_z=`B_z^T H B_z`. Form the analysis map with blocks
`G_z^(-1) B_z^T H`, and equip the direct sum with metric
`D=diag(c_z G_z)`. The analysis map is an isometry. Its range projector is
`A H^(-1) A^T D`; take the complementary projector and select a rational
column basis. Each coordinate block projects to a k-dimensional subspace
there. Its new coefficient is `1-c_z`. This supplies the stated exact
identities without a numerical choice of basis inside a repeated eigenspace.

For dense encoding and decoding, a Cholesky factor T with `T^T T=H` maps
the certificate to Euclidean coordinates. If V_z is an orthonormal basis of
`T range(P_z)`, the encoder is `sqrt(c_z) V_z^T` and the decoder is V_z.
The replay checks both normalizations, the reference marginal, and fidelity.

The density operator's realignment rank equals the rank of
`sum_z c_z P_z tensor P_z`: changing from rational metric coordinates to
Euclidean coordinates applies invertible factors and preserves rank. That
matrix is rational, so its rank is certified exactly and compared with a
dense singular-value calculation. Matrices through ambient dimension nine
are replayed densely. Larger family entries use the analytical induction
and exact integer resource bounds.
