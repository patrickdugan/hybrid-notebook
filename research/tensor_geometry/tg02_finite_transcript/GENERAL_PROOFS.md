# One quantum message and a finite classical transcript

## Contract and prior work

Start from the [TGB-01 source](https://github.com/patrickdugan/hybrid-notebook/tree/fe253a30bb8fcd2f459677a21938d5fb2306b41f/research/tensor_geometry/tg01_boundary).
The source state is known. Its inaccessible reference remains at the sender's
side of the mathematical cut. An encoding instrument sends a quantum system
of dimension `k` and one classical label from an alphabet of size at most
`Z`. For each received label the receiver applies a trace-preserving decoder.
The laboratories begin with independently prepared local ancillas.

`Z` counts transmitted labels. Each encoding or decoding branch can contain
several hidden Kraus indices. The code records those indices separately.
The model permits arbitrary mixed branches and one forward quantum/classical
message. The formulas below use squared entanglement fidelity.

An independent shared random seed can be fixed when optimizing fidelity:
the score of a randomized protocol is the average of the scores of its
fixed-seed protocols. At least one fixed seed attains that average. An
averaged-channel resource ledger must account for every correlated decoder
selector, including a shared seed. The operator-Schmidt bound in Section 7
uses the independently prepared ancilla contract above.

The unlimited-transcript and unassisted endpoints are established by
Farber and Gour, [Classical Communication Helps Single-Shot Quantum
Compression](https://arxiv.org/abs/2610.14785), Theorems 5 and 7. TGB-01
reproduces their spectral formula and an attaining instrument. The finite
actual-outcome bounds below follow directly from the encoding and decoding
maps. Their equality condition leads to weighted tight fusion frames.

Fusion-frame existence and spatial/Naimark transformations have an existing
literature. Bownik, Luoto, and Richmond,
[A combinatorial characterization of tight fusion frames](https://pages.uoregon.edu/mbownik/papers/59.pdf),
Pacific Journal of Mathematics 275(2), 257–294 (2015), treats unweighted
finite-dimensional frames and summarizes the earlier equal-rank
classification. Its introduction states that scope explicitly. The weighted
relations needed here are derived below without assuming equal weights.

## 1. Encoding and decoding maps

For each actual outcome `z`, write the encoding map using matrices
`E_za : C^R -> C^k`, and its decoder using matrices
`D_zb : C^k -> C^R`. Their normalization is

\[
\sum_{z,a}E_{za}^\dagger E_{za}=I_R,
\qquad
\sum_bD_{zb}^\dagger D_{zb}=I_k \quad\text{for each }z.
\]

The composite channel has Kraus matrices
`K_zba=D_zb E_za`. For a diagonal source `P=diag(p)`, its squared
entanglement fidelity is

\[
F_e(p)=\sum_{z,a,b}|\operatorname{Tr}(P D_{zb}E_{za})|^2.
\]

We focus first on the flat source `P=I_R/R`, whose purification is a
maximally entangled state of Schmidt rank `R`.

## 2. Upper bounds with arbitrary mixed branches

Every composite Kraus matrix has rank at most `k`. The singular-value trace
inequality gives

\[
|\operatorname{Tr}K|^2\le k\|K\|_F^2.
\]

Summing and using trace preservation establishes

\[
F_e\le\frac{k}{R}.
\tag{1}
\]

There is a second bound for each actual outcome. Use vectorization in
`C^k tensor C^R` and set

\[
J_z=\sum_a|E_{za}\rangle\!\rangle\langle\!\langle E_{za}|,
\qquad
T_z=\sum_b|D_{zb}^\dagger\rangle\!\rangle
             \langle\!\langle D_{zb}^\dagger|.
\]

Trace-nonincreasing encoding gives `Tr_Q J_z <= I_R`, with a transpose
arising from the vectorization convention. That transpose preserves the
positive order. Positivity and block Cauchy–Schwarz imply
`J_z <= k I_(kR)`: if `x` has components `x_j` in the `k` quantum blocks,
write `a_j=x_j^dagger (J_z)_jj x_j`. Then

\[
x^\dagger J_z x
\le\left(\sum_{j=1}^k\sqrt{a_j}\right)^2
\le k\sum_j a_j
\le k\|x\|^2.
\]

The last inequality follows because each positive diagonal block is bounded
by their sum, which is bounded by the identity. Decoder normalization gives
`Tr T_z=k`. Consequently,

\[
\sum_{a,b}|\operatorname{Tr}(D_{zb}E_{za})|^2
=\operatorname{Tr}(J_zT_z)
\le k^2.
\]

Summing over at most `Z` transmitted labels yields the finite-transcript
bound

\[
\boxed{F_e(R,k,Z)\le
\min\left\{\frac{k}{R},\frac{Zk^2}{R^2}\right\}.}
\tag{2}
\]

Hidden encoder and decoder indices remain inside each term in this proof.

For a general source `p`, completing each trace-nonincreasing encoding
branch to a trace-preserving encoder only adds nonnegative terms to its
fidelity contribution. The unassisted theorem therefore bounds each
outcome by `(sum of the largest k p_i)^2`. Together with Farber–Gour's
assisted optimum, this gives

\[
F_e(p,k,Z)\le\min\left\{
F_e^{\mathrm{assist}}(p,k),
Z\left(\sum_{i=1}^k p_i^\downarrow\right)^2\right\}.
\tag{3}
\]

The executed resource sweep concerns the flat-source bound (2).

## 3. An exact regime

When `Zk <= R`, bound (2) is attainable. Choose `Z` disjoint source blocks
of size `k`. The encoder for label `z` extracts its block into `C^k`, and
the decoder embeds it back into the same subspace. Each block contributes
`k^2/R^2`.

For every leftover source label `ell`, add an encoding Kraus operator
`|0>_Q<ell|` to outcome 1. The existing decoder maps that code basis vector
to a label in the first block. This extra composite Kraus operator has
zero trace. All source labels are accounted for, and the number of actual
outcomes stays `Z`. Thus

\[
\boxed{F_e(R,k,Z)=\frac{Zk^2}{R^2}
\quad\text{whenever }Zk\le R.}
\tag{4}
\]

For example, `R=7,k=2,Z=1` uses six hidden encoding Kraus operators and one
transmitted classical label. It attains fidelity `4/49`. This fixture
exercises the distinction between a channel's internal representation and
the communication alphabet.

## 4. Equality at the assisted ceiling

For `1 <= k < R`, the ceiling `F_e=k/R` is attainable with at most `Z`
actual outcomes **if and only if** there are at most `Z` rank-`k`
orthogonal projectors and positive coefficients satisfying

\[
\boxed{\sum_z c_zP_z=I_R.}
\tag{5}
\]

This is a weighted tight fusion-frame condition.

### Necessity

Equality in (1) forces equality for every nonzero composite Kraus matrix.
The two trace inequalities are

\[
|\operatorname{Tr}K|\le\operatorname{Tr}|K|
\le\sqrt{\operatorname{rank}K}\,\|K\|_F.
\]

Their equality conditions force

\[
K=\alpha P,
\]

where `alpha` is a nonzero complex scalar and `P` is a rank-`k` orthogonal
projector. In particular, every nonzero composite matrix has rank exactly
`k`.

Fix an actual outcome `z`. There is a nonzero product `D_b0 E_a0`, so
`E_a0` is surjective and `D_b0` is injective. For every nonzero `E_a`,
injectivity makes `D_b0 E_a` nonzero; the equality condition gives rank
`k` for `E_a`. Surjectivity of `E_a0` gives the analogous conclusion for
every nonzero `D_b`. All nonzero products within this outcome therefore
have rank `k`.

For each pair `(a,b)`, the range of `D_b E_a` is the range of `D_b`.
Its adjoint range is the range of `E_a^dagger`. Since the product is a
scalar times an orthogonal projector, those ranges agree. Varying `a` and
`b` shows that every product for outcome `z` has one common support `S_z`.
Its entire CP branch can consequently be written

\[
\Lambda_z(X)=c_zP_zXP_z.
\]

Trace preservation of the composite channel gives (5). This argument
permits redundant mixed Kraus representations inside the outcome.

### Sufficiency

Given (5), choose an isometry `V_z : C^k -> C^R` with image `P_z` and
use `E_z=sqrt(c_z)V_z^dagger`, followed by decoder `V_z`. The resulting
Kraus matrix is `sqrt(c_z)P_z`. Taking traces in (5) yields
`sum_z c_z=R/k`, so its fidelity is

\[
\frac1{R^2}\sum_z c_zk^2=\frac{k}{R}.
\]

The branch probabilities on the flat source are `c_z k/R`.

## 5. Weighted complement obstructions

Write `P_z=V_zV_z^dagger` and assemble the block matrix

\[
M=[\sqrt{c_1}V_1\ \cdots\ \sqrt{c_Z}V_Z].
\]

Equation (5) says `MM^dagger=I_R`. Hence `G=M^dagger M` is a projection
of rank `R` on a space of dimension `Zk`; its `z`th diagonal block is
`c_z I_k`. The complement `H=I-G` has rank `N=Zk-R` and blocks

\[
H_{zz}=(1-c_z)I_k.
\]

If `0 < N < k`, each diagonal block must have rank at most `N`. A nonzero
scalar multiple of `I_k` has rank `k`, so every block must vanish. That
would force `Tr H=0`, contradicting `N>0`. We obtain

\[
0<Zk-R<k
\quad\Longrightarrow\quad
\text{equation (5) has no solution.}
\tag{6}
\]

The argument applies to unequal positive coefficients. In particular,
`Z=ceil(R/k)` cannot attain `k/R` whenever `k` fails to divide `R`.
Smaller actual alphabets already fail the total-rank condition.

Spatial complementation supplies another set of necessary conditions. For
`k<R`, let `Q_z=I-P_z`. Then

\[
\sum_z\frac{k c_z}{R-k}Q_z=I_R,
\qquad\operatorname{rank}Q_z=R-k.
\tag{7}
\]

The rank and Naimark tests can also be applied to this resolution. For
example, `R=5,k=4,Z=4` fails because the complementary rank-one subspaces
cannot span dimension five.

For a weighted Naimark complement with positive `1-c_z`, factoring `H`
gives a resolution in dimension `Zk-R`, retaining rank `k` and replacing
each coefficient by `1-c_z`. Equations (7) and this Naimark operation
justify the construction chain in `FUSION_PROOFS.md`, including its use of
rank-three subspaces in dimension seven.

The executable obstruction checker tests both the original and spatially
complemented dimensions. An empty list means these necessary tests have
left existence unresolved. Concrete resolutions are verified separately.

## 6. The first unresolved optimum

For `R=5,k=2,Z=3`, equation (6) has `N=1`, which excludes the assisted
ceiling `2/5`. A feasible three-outcome instrument has diagonal Kraus
matrices

\[
\begin{aligned}
K_1&=\operatorname{diag}(1/\sqrt2,1,0,0,0),\\
K_2&=\operatorname{diag}(1/\sqrt2,0,1,0,0),\\
K_3&=\operatorname{diag}(0,0,0,1,1).
\end{aligned}
\]

They satisfy `sum K_z^dagger K_z=I_5` and attain

\[
F_e=\frac{7+2\sqrt2}{25}
=0.393137084989\ldots.
\]

Thus the general mixed-branch optimum obeys

\[
\boxed{\frac{7+2\sqrt2}{25}
\le F_e(5,2,3)<\frac25.}
\tag{8}
\]

Strictness follows from compactness. With fixed finite dimensions, encoding
instruments form a compact set of positive Choi matrices with a fixed
partial-trace sum. Each decoder's Choi matrices form a compact channel set.
The fidelity is continuous on their finite product, so its optimum is
attained. The equality obstruction excludes a maximizer at `2/5`.
Equation (8) leaves the numerical value of that optimum open.

The code also constructs a lower bound throughout `R=Zk-s`, where
`0<s<k`. Two code blocks share `s` labels with amplitude `1/sqrt(2)`;
the remaining blocks are disjoint. Its fidelity is

\[
\frac{(Z-2)k^2+2(k-s+s/\sqrt2)^2}{R^2}.
\]

## 7. Operator Schmidt rank under the same contract

Conditioned on a transmitted label, the reference–message density operator
has at most `k^2` operator Schmidt terms. Its local decoder preserves this
upper bound. Summing `Z` conditional operators gives

\[
\operatorname{OSR}(\rho_{\mathrm{out}})\le Zk^2.
\]

For shared-label outputs with full coherence support, the operator Schmidt
rank is `R^2`. Such an output requires `Zk^2>=R^2` in the stated resource
model. Average channels produced with an additional shared decoder seed
must include that selector in this ledger. The fidelity optimization
continues to admit a fixed-seed representative.

## 8. Reduction of mixed Schur protocols at finite fidelity

A Schur channel preserves every basis projector:

\[
\Lambda(|i\rangle\langle i|)=|i\rangle\langle i|.
\tag{9}
\]

Equivalently, it has a correlation matrix `C >= 0`, with `C_ii=1`, and
acts as `Lambda(|i><j|)=C_ij |i><j|`. The basis is the Schmidt basis of
the source purification. Coherence loss and phases in `C` are unrestricted.
Under the one-way contract, the maximum fidelity of all physically
implemented Schur channels with quantum dimension `k` and at most `Z`
actual outcomes equals the maximum over one nonnegative diagonal Kraus
matrix per actual outcome, each supported on at most `k` labels.

### Active coordinates in one actual outcome

For input `|i><i|`, let

\[
\sigma_{zi}=\sum_a E_{za}|i\rangle\langle i|E_{za}^\dagger,
\qquad w_{zi}=\operatorname{Tr}\sigma_{zi}.
\]

The branch outputs `D_z(sigma_zi)` are positive and sum to the rank-one
projector in (9). Every branch output is therefore supported on `|i>`.
The decoder preserves its trace, giving

\[
\mathcal D_z(\sigma_{zi})=w_{zi}|i\rangle\langle i|.
\]

For each active label, meaning `w_zi>0`, normalize
`tau_zi=sigma_zi/w_zi`. The same decoder maps these states to mutually
orthogonal pure states. Trace-distance contractivity implies

\[
2=\|\mathcal D_z(\tau_{zi})-\mathcal D_z(\tau_{zj})\|_1
\le\|\tau_{zi}-\tau_{zj}\|_1\le2
\quad(i\ne j).
\]

Thus the supports of the `tau_zi` are pairwise orthogonal. Each active
label occupies at least one dimension of the quantum message, so the active
coordinate set `S_z` satisfies

\[
|S_z|\le k.
\tag{10}
\]

This argument permits mixed encoded states, with several hidden encoding
and decoding Kraus indices. It bounds their common active coordinate set
for one transmitted outcome.

### Replacing the hidden Kraus indices

Every physical composite Kraus matrix `K_zba=D_zb E_za` is diagonal.
Indeed, for each input basis projector, positivity of its Kraus sum and
(9) force every vector `K_zba|i>` to lie in `span{|i>}`. Write its
diagonal entry as `d_zba,i`, and collect those entries for one outcome into
vectors `v_zi=(d_zba,i)_(b,a)`. Their norms obey

\[
\|v_{zi}\|^2=w_{zi},\qquad
\sum_z\|v_{zi}\|^2=1.
\]

For the source `P=diag(p)`, the branch's fidelity contribution is

\[
F_z=\left\|\sum_i p_i v_{zi}\right\|^2
\le\left(\sum_i p_i\|v_{zi}\|\right)^2.
\tag{11}
\]

Define a replacement Kraus matrix

\[
\widetilde K_z=\operatorname{diag}(\|v_{z1}\|,\ldots,\|v_{zR}\|).
\]

It is supported on `S_z`, so its rank is at most `k`. Its squared entries
sum to one across outcomes, which makes the replacements a trace-preserving
channel. Each replacement can be implemented by extracting its coordinate
support into `C^k`, multiplying by the displayed amplitudes, and applying
the corresponding coordinate isometry at the decoder.

The branch effect is preserved exactly:

\[
\widetilde K_z^\dagger\widetilde K_z
=\sum_{a,b}K_{zba}^\dagger K_{zba}
=\sum_aE_{za}^\dagger E_{za}.
\tag{12}
\]

Consequently, the replacement preserves the probabilities of every actual
classical outcome for every input density matrix. Equation (11) shows that
it attains at least the original fidelity. Conversely, a family of such
diagonal Kraus matrices is itself an allowed Schur protocol. The exact
finite-resource optimization therefore becomes

\[
\boxed{
\max_{\substack{u_{zi}\ge0,\ \sum_z u_{zi}^2=1\\
                 |\operatorname{supp}u_z|\le k,\ z\le Z}}
\ \sum_z\left(\sum_i p_i u_{zi}\right)^2.}
\tag{13}
\]

Supports of size below `k` can be represented by zero amplitudes in a
`k`-element set. The active supports cover all source labels, implying the
feasibility requirement `Zk>=R` for this full-support Schur model. In a
nonuniform source, finite-fidelity support enumeration includes branches
that omit the largest-probability label. Equality conditions at the
unrestricted optimum establish a more specific statement only at that
optimum.

### Inferring the Schur condition from a purified output

Suppose every source probability is positive. If the output on

\[
|\psi_p\rangle=\sum_i\sqrt{p_i}|i,i\rangle
\]

is supported entirely on the shared-label space
`span{|i,i>}`, every physical composite Kraus matrix is diagonal on this
source support. For `i != j`, the output population on `|i,j>` equals

\[
p_i\sum_{z,a,b}|(K_{zba})_{j i}|^2.
\]

It vanishes, so positivity and `p_i>0` force each displayed matrix entry
to vanish. Trace preservation then implies (9). This proves that the
reduction covers arbitrary physically implemented channels whose output
on the full-support purification stays in the shared-label space. With
zero source probabilities, apply the statement to the positive support.

The replacement channel `Lambda(X)=Tr(X)P` supplies a scope check. It
satisfies `Lambda(P)=P` for any full-rank mixed source `P`. Its output on
the purification is `P tensor P`, which has positive populations on
`|i,j>` with `i != j`. This channel can use one actual outcome and quantum
dimension one, with every source label active in that outcome. Thus
preserving a single mixed density matrix permits channels beyond the
shared-label output condition used in the lemma.

## CPU evidence and reproduction

`general_channel.run_study` evaluates 190 exact disjoint/fallback cases,
43 soft-overlap constructions, and 56 general mixed-branch protocols.
Its 1,323 assertions check the actual-outcome bounds and their Choi
factorization. Small dense state replays additionally verify the reference
marginal. The accompanying 14 unit tests include a protocol with 18
composite Kraus matrices and three actual outcomes that attains equality,
as well as a one-outcome encoder with six hidden Kraus matrices. The Schur
regression uses rank-two mixed encoded states and hidden decoder indices,
then verifies the norm replacement's branch effects and fidelity gain. A
separate replacement-channel fixture checks the distinction between a
shared-label purified output and preserving one mixed source density.

These checks use ordinary complex128 arithmetic with tolerance `2e-10`.
The proofs establish the bounds and equality conditions; CPU calculations
exercise their finite implementations.

```sh
OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 python research/tensor_geometry/tg02_finite_transcript/general_channel.py > /tmp/tg02-general.json
OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 python -m unittest discover -s research/tensor_geometry/tg02_finite_transcript -p test_general_channel.py -v
```
