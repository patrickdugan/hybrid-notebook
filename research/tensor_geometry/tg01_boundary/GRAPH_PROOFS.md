# Graph certificates for a coherent boundary

This note extends the Gram-vector identities in [Appendices A.2, A.3 and A.5](../../../paper/finite_order_finding/MANUSCRIPT.md). The reference manuscript is pinned at [`406bf48446f63b64417d46a8933ffdc20acff831`](https://github.com/patrickdugan/hybrid-notebook/blob/406bf48446f63b64417d46a8933ffdc20acff831/paper/finite_order_finding/MANUSCRIPT.md). All results below concern finite-dimensional states and explicitly supplied observables. The CPU calculations use float64/complex128 arithmetic. The proofs supply the mathematical statements; floating-point checks test implementations and fixtures.

## 1. Assumptions and graph theorem

Let `p_i > 0`, with `sum_i p_i = 1`. A correlation matrix `C` is Hermitian positive semidefinite with unit diagonal. The corresponding density matrix on the correlated support is

\[
\rho_C=\sum_{i,j}\sqrt{p_i p_j}\,C_{ij}|ii\rangle\langle jj|.
\]

For the pure target `|psi> = sum_i sqrt(p_i)|ii>`, use squared fidelity

\[
F=\langle\psi|\rho_C|\psi\rangle
 =\sum_{i,j}p_i p_j\operatorname{Re}C_{ij}.
\]

Choose an undirected graph and nonnegative edge weights `w_ij`. Each unordered edge appears once. Its Laplacian is `L`, and `P=diag(p)`. Define

\[
E_G=\sum_{i<j}w_{ij}(1-\operatorname{Re}C_{ij}).
\]

For a connected graph, let `lambda_2` and `lambda_max` denote the first positive and largest eigenvalues of `P^(-1/2) L P^(-1/2)`. Then

\[
\boxed{\quad
\frac{2E_G}{\lambda_{\max}}\leq 1-F
\leq\min\left(1,\frac{2E_G}{\lambda_2}\right).
\quad}
\]

**Proof.** Choose complex unit Gram vectors `v_i` for `C`, and put `mu=sum_i p_i v_i`. Realifying the vectors preserves the real parts of their inner products. Their weighted variance is

\[
\sum_i p_i\|v_i-\mu\|^2=1-\|\mu\|^2=1-F.
\]

Their Dirichlet energy is

\[
\sum_{i<j}w_{ij}\|v_i-v_j\|^2=2E_G.
\]

Every scalar coordinate of the centered vectors has `p`-weighted mean zero. The generalized Rayleigh bounds applied to each coordinate give

\[
\lambda_2\sum_i p_i\|v_i-\mu\|^2
\leq\sum_{i<j}w_{ij}\|v_i-v_j\|^2
\leq\lambda_{\max}\sum_i p_i\|v_i-\mu\|^2.
\]

Summation gives the stated interval. Complex phases require no additional assumption.

The zero-eigenvalue multiplicity equals the number of components with positive-weight connections. If the graph is disconnected, the lower fidelity bound becomes zero. For eight uniform labels, take two internally connected components with four labels each. Assign phase `+1` to one component and `-1` to the other. Every observed edge has `C_ij=1`, so `E_G=0`, while `F=0`. This is an exact counterexample to using the smallest positive eigenvalue of a disconnected graph as if it were `lambda_2`.

The numerical implementation checks connectivity separately from the eigensolver. It rejects a positive gap that cannot be resolved at its floating-point tolerance.

## 2. Relation to the existing anchor witness

For a star centered at label `0`, choose `w_0i=p_i`. Its energy is the notebook's `S`. With at least three positive-population labels, its generalized spectrum is

\[
0,\ \underbrace{1,\ldots,1}_{n-2},\ \frac1{p_0}.
\]

The graph theorem therefore recovers Appendix A.2 exactly:

\[
2p_0S\leq1-F\leq\min(1,2S).
\]

For two labels, the single nonzero eigenvalue is `1/p_0`, giving the exact identity `1-F=2p_0S`.

Appendix A.5 uses the full list of observed anchor entries and derives the sharp compatible interval. The graph theorem compresses its observations into the scalar `E_G`; that compression can widen the interval. The A.5 interval remains the stronger reference when all of its inputs are available. The graph formulation permits new topologies, and its spectrum quantifies sensitivity to the placement of observed coherences.

## 3. Sharpness of the spectral constants

The constants are optimal in a neighborhood of perfect coherence. Let a real vector `x` satisfy `sum_i p_i x_i=0`, and set

\[
C_{ij}(t)=\exp\{it(x_i-x_j)\}.
\]

This is a rank-one correlation matrix for every real `t`. Taylor expansion gives

\[
1-F(t)=t^2x^TPx+O(t^4),\qquad
2E_G(t)=t^2x^TLx+O(t^4).
\]

Thus `2E_G(t)/(1-F(t))` approaches the generalized Rayleigh quotient. Choosing an eigenvector for either endpoint proves local sharpness. Exact equality at a finite error also depends on the unit-norm constraints on the Gram vectors.

The CPU audit evaluates both endpoint eigenmodes for five graph families at sizes 4, 8, 16, 32 and 64. Each fixture uses an explicit analytical vector. The star gap uses a contrast between two leaves; its top mode contrasts the center with every leaf. Path modes use the discrete cosine vectors. The ring uses its first cosine mode and alternating signs, while hypercube modes use one coordinate character and full parity. A fixed two-label contrast serves the complete graph. The code checks each vector's Laplacian residual and compares its analytical eigenvalue with the independently computed numerical spectrum.

The phase calculations use

\[
1-F=4\sum_{i<j}p_ip_j\sin^2((\theta_i-\theta_j)/2),\qquad
E_G=2\sum_{i<j}w_{ij}\sin^2((\theta_i-\theta_j)/2).
\]

Accurate summation of these nonnegative terms preserves losses below the resolution of `1-cos(theta)`. All 50 ratios approach their specified endpoint within relative tolerance `2e-6`; the largest relative discrepancy with the fixed vectors is `1.875e-7`.

### Replay portability correction

At commit `4f9c65b3281f7aba9de90bcfbe1490699364809d`, the hosted push check passed and the pull-request merge check reported a deterministic-receipt mismatch in the first local-sharpness fixture. Its recorded relative error was `9.430545427902008e-08`; the other runner produced `1.0104624886819745e-07`. All 41 unit tests passed at that commit.

The rank-four star gap has multiplicity two. The earlier fixture selected whichever eigenvector LAPACK returned inside that eigenspace. CPU-kernel changes can rotate that basis, which changes the finite-amplitude fourth-order phase correction. The squared-sine evaluation was already present. Fixing the analytical vector makes the phase state itself reproducible. For the chosen vector `(0,1,-1,0)` at phase amplitude `t`, the exact ratio is `16/[3(3+cos(t))]`. The corrected first relative error is `1.2500000534654276e-07` at `t=0.001`. Replay tolerances remain unchanged. Two regression tests cover this exact ratio and positive phase losses at `t=1e-12`, where direct cosine subtraction returns zero.

## 4. Optimal graph at a fixed total edge weight

Fix `W=sum_{i<j}w_ij > 0`. Then

\[
\boxed{\quad
\lambda_2\leq\frac{2W}{1-\sum_i p_i^2}.
\quad}
\]

The unique maximizing weighted graph is complete, with

\[
w_{ij}=\frac{2W p_i p_j}{1-\sum_k p_k^2}.
\]

For this choice all positive generalized eigenvalues coincide, and the energy determines fidelity exactly:

\[
F=1-\frac{1-\sum_i p_i^2}{W}E_G.
\]

**Proof.** Write `u=sqrt(p)`. The generalized spectrum implies

\[
P^{-1/2}LP^{-1/2}\succeq\lambda_2(I-uu^T).
\]

Congruence gives `L >= lambda_2(P-pp^T)`. Taking traces yields

\[
2W\geq\lambda_2(1-\sum_i p_i^2).
\]

The proposed complete weights give equality. If a second choice attained the same gap, the positive semidefinite difference would have trace zero, and therefore vanish. Its off-diagonal entries determine the displayed weights uniquely.

This budget concerns the sum of weights in a witness. A count of distinct observables and the cost of their implementation require further accounting.

### Equal-weight CPU comparison

All rows below use 64 uniform labels and total edge weight one. Every edge in a given graph receives the same weight. The hypercube has dimension six.

| Graph | Distinct edges | `lambda_2` | `lambda_max` | `2/lambda_2` |
|---|---:|---:|---:|---:|
| Star | 63 | 1.015873 | 65.015873 | 1.968750 |
| Path | 63 | 0.00244733 | 4.061045 | 817.218107 |
| Ring | 64 | 0.00963055 | 4.000000 | 207.672531 |
| Hypercube | 192 | 0.666667 | 4.000000 | 3.000000 |
| Complete | 2,016 | 2.031746 | 2.031746 | 0.984375 |

The last column multiplies an additive error in the estimated energy. At these budgets the star has an upper-fidelity sensitivity within a factor two of the complete optimum. Its large `lambda_max` gives a loose lower bound on infidelity. A ring can miss slowly varying relative phases because its spectral gap is small.

Weights also matter when populations differ. On a three-label star with populations `(0.50,0.49,0.01)`, equal edge weights and weights proportional to the leaf populations both give gap `2`. A one-dimensional numerical search returns weights `(0.945103862,0.054896138)` and gap `3.709198813`. The complete optimum is `3.923107101`. The sparse result is a numerical candidate with no directed certificate of global optimality.

## 5. Population drift and leakage

Use the notation of Appendix A.3: target populations `p`, conditional surviving populations `q`, survival probability `s`, and correlation matrix `C` on the labels with `q_i>0`. Define

\[
h=\sum_i\sqrt{p_iq_i},\qquad
r_i=\frac{\sqrt{p_iq_i}}h,\qquad M=sh^2.
\]

Then `F=M r^T C r`. Apply the graph theorem using `diag(r)` in the generalized eigenproblem:

\[
M\max\left(0,1-\frac{2E_G}{\lambda_2}\right)
\leq F\leq
M\left(1-\frac{2E_G}{\lambda_{\max}}\right).
\]

An unsupported label vanishes from this calculation by positivity of the density matrix. If one surviving target label remains, the fidelity equals `M`. At `s=0`, it is zero. Coherences outside the target support make no contribution to this overlap.

The implementation checks 36 random drift/leakage fixtures through direct density-matrix contractions and interval containment, for 108 comparisons. The unit tests include off-support coherences from a dense positive semidefinite state. These tests supply the populations exactly. Confidence intervals for unknown populations belong to the acquisition analysis.

## 6. Physical pair observables and normalization cost

For an arbitrary unknown state `rho_C`, the abstract pair observable

\[
Q_{ij}=|ii\rangle\langle jj|+|jj\rangle\langle ii|
\]

has outcomes `+1,-1,0` and expectation

\[
\mathbb E X_{ij}=2\sqrt{p_ip_j}\operatorname{Re}C_{ij}.
\]

Its nonzero-outcome probability is `p_i+p_j`. Hence a state measurement carries the factor `2 sqrt(p_i p_j)`.

With the populations supplied exactly, define

\[
A=\sum_{i<j}\frac{w_{ij}}{2\sqrt{p_ip_j}},\qquad
q_{ij}=\frac{w_{ij}}{2A\sqrt{p_ip_j}}.
\]

Sample an edge from `q`, measure its pair observable, and return `Y=A X_ij`. This gives

\[
\mathbb E Y=\sum_{i<j}w_{ij}\operatorname{Re}C_{ij}=W-E_G,
\]

\[
\operatorname{Var}(Y)=
A^2\sum_{i<j}q_{ij}(p_i+p_j)-(W-E_G)^2.
\]

Among edge-sampling distributions, this `q` minimizes the largest absolute importance coefficient. Indeed, a candidate bound `B` requires `q_ij >= w_ij/(2B sqrt(p_i p_j))`; summing requires `B>=A`, and the proposed distribution attains it.

Since `Y` lies in `[-A,A]`, an independent-shot Hoeffding radius for the energy is

\[
\epsilon_E=A\sqrt{\frac{2\log(2/\delta)}N}.
\]

Combining this interval with the graph theorem multiplies the energy error by `2/lambda_2`. These formulas specify abstract observables. Their preparation, locality and compilation costs remain unspecified.

### A separate normalized-coherence acquisition model

Suppose each edge query returns `X in {-1,+1}` with mean `Re C_ij`. Such a primitive can be stipulated as an oracle. It can also be obtained for a fixed Schur channel by preparing a balanced two-label input and measuring the output quadrature. This channel-probing assumption permits preparation of those inputs and reuses the same channel across probes.

Choose edges with probability `w_ij/W`. The negative-outcome indicator has mean `E_G/(2W)`. For `N` independent probes its count is binomial. A one-sided Clopper-Pearson upper endpoint `u` gives the fidelity certificate

\[
F\geq\max(0,1-4Wu/\lambda_2).
\]

A complete graph with the optimal weights also gives a direct estimator

\[
\widehat F=\sum_i p_i^2+\left(1-\sum_i p_i^2\right)\overline X.
\]

This acquisition model must be recorded with the result because it changes the information per shot.

### Matched synthetic noise calculation

The frozen comparison has 64 uniform labels and `C=0.98 J+0.02 I`. Its fidelity is `0.9803125`. For every graph normalized to total weight one, the normalized primitive has single-shot energy-estimator variance `0.0396`. Pair measurements on the original state have variance `31.0396`, giving a factor `783.8283` at the same number of preparations.

At 4,096 normalized probes, the illustrative count of 41 negative outcomes gives a one-sided 95% lower fidelity bound of `0.974469` for the complete graph and `0.948937` for the star. This count is the rounded expectation, supplied for illustration; it was never sampled from a device or simulator. The receipt explicitly records that convention. The exact binomial coverage, obtained by summing over every possible count, is `0.954813` for the complete case. The graph certificates are conservative for the other designs in this state.

The study's acquisition comparison exposes a statistical cost hidden by treating normalized coherence entries as free inputs. The separately implemented direct-pair study in this directory evaluates finite-shot certification with the actual `+1,-1,0` outcomes, including arbitrary population drift and leakage.

## 7. CPU verification

Run from the repository root:

```sh
python research/tensor_geometry/tg01_boundary/graph_witness.py
python -m unittest discover -s research/tensor_geometry/tg01_boundary -p 'test_graph_witness.py' -v
```

The deterministic study performs 949 comparisons: 480 random bound-containment checks, 60 complete-graph identities, 240 weight-budget bounds, 50 local-sharpness controls, 108 population/leakage checks, one disconnected counterexample, and ten acquisition-model checks. The complete-graph identity's maximum observed absolute discrepancy is `2.88e-15`.

Eleven unit tests cover direct target projection, recovery of the earlier star theorem, disconnected ambiguity, dense states with off-support coherence, collapsed populations, direct measurement-projector enumeration, an analytical ring eigenmode, rejected invalid inputs, an unresolved floating-point gap, the fixed degenerate-star fixture, and phase losses below cosine resolution. The test inputs and formulas are deterministic. QPU consumption is zero.
