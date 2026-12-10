# Tensor prices, fidelity, and coherent labels

Study TGB-01, 2026-12-10. This note extends the CPU mathematics in Appendix A of the
[published notebook snapshot](https://github.com/patrickdugan/hybrid-notebook/tree/406bf48446f63b64417d46a8933ffdc20acff831/paper/finite_order_finding/distributed_boundary).
The statements below have analytical proofs and finite CPU checks. Human proof
review remains outstanding. The numerical checks use complex128 arithmetic at
absolute tolerance `1e-10`.

## 1. State and placement contract

Let `R >= 1`, with `p_i > 0` and `sum_i p_i = 1`. Remove exact zero probabilities
before applying formulas that depend on support. On two parties choose
orthonormal families and write

\[
|\psi_p\rangle=\sum_{i=1}^R\sqrt{p_i}|i\rangle_A|i\rangle_B.
\]

Let `C` be a Hermitian positive semidefinite correlation matrix with `C_ii=1`.
The corresponding state is

\[
\rho_C=\sum_{i,j=1}^R\sqrt{p_ip_j}C_{ij}
|ii\rangle\langle jj|.
\]

Its support matrix is `diag(sqrt(p)) C diag(sqrt(p))`, so it is positive and has
trace one. Its marginals retain the populations `p`.
Squared fidelity with the pure reference is

\[
F_p(C)=\langle\psi_p|\rho_C|\psi_p\rangle
       =\sum_{ij}p_ip_jC_{ij}.
\]

Place parties at distance `d`. All bra and ket indices belonging to one party
are grouped at that party's site. The algebraic price used here is the one
assigned by Theorem 1.1 of OpenAI's
[Euclidean geometry in the asymptotic spectrum of tensors](https://github.com/openai/math/blob/231fff3d84657fd4e36282e32c099d048bbe6b68/preprints/Euclidean-geometry-in-the-asymptotic-spectrum-of-tensors-November-24-2026/build/intro.tex).
For a shared `N`-valued label on a site set `S`, that theorem states
`H(Delta_S(N)) = W(S) log2 N`, where `W` is normalized mean width. With two sites,
`W(S)=d`. These applications use the theorem as stated; this study does not
audit its general existence proof.

The price depends on algebraic tensor restrictions. Operational coherent-memory
capacity appears in [the separate channel contract](MEMORY_PROOFS.md), where a
classical transcript is free and every retained quantum branch has dimension
at most `k`.

## 2. Exact price of a partially coherent density tensor

**Proposition 1.** Let

\[
N(C)=\#\{(i,j):C_{ij}\ne0\}.
\]

The operator Schmidt rank of `rho_C` is `N(C)`, and its algebraic price is

\[
H(\rho_C)=d\log_2N(C).
\]

**Proof.** With local matrix-unit bases `E_ij=|i><j|`,

\[
\rho_C=\sum_{ij}\sqrt{p_ip_j}C_{ij}
E_{ij}^{A}\otimes E_{ij}^{B}.
\]

Each family of matrix units is orthonormal in the Hilbert--Schmidt inner
product. Realigning the operator with row index `(i,j)` at A and column index
`(i,j)` at B gives a diagonal matrix. Its nonzero singular values are
`sqrt(p_i p_j) |C_ij|`. Every nonzero coefficient can be rescaled by an invertible
map at one site, leaving a shared-label tensor with `N(C)` labels. The stated
price follows. The density-matrix rank is separately `rank(C)`. QED.

This proof extends to the explicitly shared-label multipartite state

\[
|\psi_p\rangle=\sum_i\sqrt{p_i}\bigotimes_{s\in S}|i\rangle_s.
\]

Each `(i,j)` is then a common matrix-unit label across every site, giving
`H(rho_C)=W(S)log2 N(C)`. For a generic multipartite state, the simultaneous
shared-label representation requires its own proof.

Full coherence has `C=11*` and `N=R^2`; full dephasing has `C=I` and `N=R`.
Consequently

\[
\Delta H=W(S)\log_2R,\qquad F_p(I)=\sum_ip_i^2.
\]

Writing `H_2(p)=-log2(sum_i p_i^2)` gives
`Delta H >= W(S) H_2(p)`, with equality exactly for a flat spectrum whenever
`W(S)>0`. The pure state tensor itself has price `W(S)log2 R`; vectorizing its
density operator replaces one shared label by an ordered pair, giving `R^2`
possibilities.

### Discontinuity control

Take flat `p` and

\[
C_\alpha=(1-\alpha)I+\alpha11^*,\quad 0\le\alpha\le1.
\]

For every `alpha>0`, its density tensor has the full price `2W(S)log2 R`.
Direct diagonalization on the correlated support gives

\[
F_p(C_\alpha)=\frac{1+(R-1)\alpha}{R},\qquad
\tfrac12\|\rho_{C_\alpha}-\rho_I\|_1
=\alpha\frac{R-1}{R}.
\]

Thus arbitrarily small trace perturbations can change the exact price by
`W(S)log2 R`. Floating-point rank routines use a threshold and can return `R`
for the same mathematically stipulated full-support matrix. The receipt records
both quantities.

Phase also matters to the stated target. For even `R`, choose half the phases
`+1` and half `-1` and let `C=zz*`. The resulting pure state has zero target
fidelity and full density-tensor price. This is consistent with local-basis
invariance of algebraic price.

## 3. Pure-state smoothing

**Proposition 2.** Sort probabilities in descending order. Among normalized
pure states of Schmidt rank at most `k`, the greatest squared target overlap is

\[
F_{\mathrm{pure}}(k)=\sum_{i=1}^{k}p_{(i)}.
\]

**Proof.** Write the coefficient matrices of the reference and candidate as
`A` and `B`, with `||B||_F=1` and `rank(B)<=k`. The singular-value trace inequality
and Cauchy--Schwarz bound `|Tr(A*B)|` by
`sqrt(sum_{i<=k} p_(i))`. Retaining the top `k` Schmidt terms and normalizing
attains the bound. QED.

Linearity of overlap gives the same optimum over arbitrary mixtures whose
components have Schmidt rank at most `k`. The optimizer usually changes the
populations, which is permitted by this approximation contract.

For infidelity budget `epsilon in [0,1)`, the exact minimum pure approximation
rank and price are

\[
R_\epsilon=\min\{k:\sum_{i=1}^kp_{(i)}\ge1-\epsilon\},\qquad
H_{\epsilon,\mathrm{pure}}=d\log_2R_\epsilon.
\]

The qualifying word `pure` fixes both the allowed approximation set and the
squared-fidelity metric. Applying this formula to a general mixed density
operator changes the mathematical question.

## 4. Smoothing a density tensor in Hilbert--Schmidt norm

**Proposition 3.** Sort the `R^2` numbers
`s_ij = sqrt(p_i p_j)|C_ij|` in descending order. The smallest squared
Hilbert--Schmidt error among arbitrary operators with operator Schmidt rank
at most `k` is

\[
E_k^2=\sum_{\ell>k}s_{(\ell)}^2.
\]

Realignment preserves this norm. Its singular values are the numbers above,
so the rank-`k` singular-value truncation and the usual low-rank approximation
bound give equality. For normalized vectorization, the Schmidt probabilities
are `p_i p_j |C_ij|^2 / Tr(rho_C^2)`.

Physical positivity needs a separate constraint. A rank-three flat pure
reference has correlated support matrix `J/3`. Retaining the seven entries
specified below gives

\[
M=\frac13\begin{pmatrix}1&1&0\\1&1&1\\0&1&1\end{pmatrix}.
\]

This truncation attains `E_7^2=2/9` and retains Hermiticity and trace one. Its
smallest eigenvalue is `(1-sqrt(2))/3 < 0`. It therefore supplies an explicit
failure of a naive physical interpretation of the unconstrained optimum.
The counterexample establishes that a permitted optimal tensor truncation
can fail positivity; it makes no uniqueness claim about all unconstrained
optimizers.

## 5. Hard block measurements and exact fidelity prices

Partition the Schmidt labels into nonempty blocks `B`. A block measurement
retains coherence within a block and dephases between blocks:

\[
C_{ij}=\mathbf1\{i,j\text{ belong to the same block}\}.
\]

Let `n_B=|B|` and `P_B=sum_{i in B}p_i`. Then

\[
F=\sum_BP_B^2,\qquad N(C)=\sum_Bn_B^2.
\]

Each classical branch contains a pure state of Schmidt rank `n_B`. Its
conditional probability is `P_B`; the largest quantum branch has dimension
`max_B n_B`. Across the mixture, density rank is the number of blocks.

For flat populations, `P_B=n_B/R`. Every hard partition therefore satisfies

\[
N(C)=R^2F,\qquad
H(\rho_{11^*})-H(\rho_C)=W(S)\log_2\frac1F.
\]

This extends the complete-dephasing identity to every block measurement.
It depends on the flat population assumption and the binary block mask.

**Proposition 4.** Under the constraint `n_B<=k`, an optimal hard partition
groups the sorted probabilities into consecutive blocks of size `k`, followed
by the final remainder.

**Proof.** Let `g` be the vector of masses of that partition, sorted in
descending order. Any union of `j` admissible blocks contains at most `jk`
labels. Its probability is at most the sum of the largest `jk` probabilities,
which is exactly `sum_{b<=j}g_b` until all labels have been used. After padding
with zero blocks, `g` majorizes every feasible vector of block masses. Convexity
of the sum of squares proves the maximum. QED.

For flat populations and `R=qk+r`, `0<=r<k`, this becomes

\[
F_{\mathrm{partition}}^*(k)=\frac{qk^2+r^2}{R^2}.
\]

At `R=5,k=3`, the result is `13/25`. The broader channel model in
[MEMORY_PROOFS.md](MEMORY_PROOFS.md) permits overlapping classical branches and
attains `3/5`. Its preparation/transmission assumptions are stated there.
This identifies the cost of restricting the instrument to a disjoint block
measurement.

## 6. CPU evidence

`run_study()` in [tensor_boundary.py](tensor_boundary.py) returns all fixture
values and per-family counts. It checks local realignment by constructing the
full bipartite density operator and taking its SVD. The roster spans ranks
1 through 8, four spectra, and six disturbances, including complex Gram
matrices. Pure truncation is checked against exhaustive coordinate-support
selection and direct normalized-state overlap. Its global optimality follows
from Proposition 2.

For every rank 1 through 8, all set partitions are enumerated. Four population
profiles and every capacity are checked against the majorization optimizer.
The flat price identity is verified on every enumerated partition. Further
fixtures retain exact support at tiny dephasing amplitudes, construct
zero-fidelity phases at full price, and demonstrate failed positivity of an
optimal tensor truncation.

The tests and receipt concern finite states and their stipulated matrices.
Physical preparation cost, channel latency, and acquisition of the Schmidt
basis require additional models. No QPU job is submitted.
