# TGB-01 results

The CPU study establishes an explicit connection between the notebook's
fidelity calculations and tensor geometry. It also reproduces an operational
memory bound and tests a wider family of fidelity measurements. Every fidelity
below is the squared overlap with the specified pure reference. Additional
QPU seconds: **0**.

## 1. Tensor price measures the support of coherence

Let the reference be

\[
|\psi_p\rangle=\sum_i\sqrt{p_i}|ii\rangle,
\qquad p_i>0,\quad\sum_i p_i=1.
\]

For a state supported on `span{|ii>}` with these populations, write

\[
\rho_C=\sum_{ij}\sqrt{p_i p_j}C_{ij}|ii\rangle\langle jj|,
\qquad C\succeq0,\quad C_{ii}=1.
\]

Grouping bra and ket indices at each party gives operator Schmidt rank

\[
N(C)=\#\{(i,j):C_{ij}\ne0\},\qquad H(\rho_C)=d\log_2N(C).
\]

Here `d` is the stipulated separation of the two sites. The multipartite
shared-label family has the analogous value `W(S) log2 N(C)`, using the cited
Euclidean-price theorem. The operator Schmidt singular values are exactly
`sqrt(p_i p_j)|C_ij|`.

For flat populations, every hard partition into blocks obeys

\[
F=\sum_B\frac{|B|^2}{R^2},\qquad N(C)=R^2F,
\qquad\Delta H=W(S)\log_2(1/F).
\]

For nonuniform populations the fidelity is `sum_B P_B^2`, where `P_B` is the
probability mass in a block. Sorting the probabilities and grouping consecutive
blocks of the allowed size maximizes that fidelity. The CPU audit enumerates
every set partition through rank eight, totaling 5295 partitions.

Exact support also creates a discontinuity. The state
`C_alpha=(1-alpha)I+alpha J` has full operator Schmidt rank for every positive
`alpha`, although its trace distance from complete dephasing tends to zero.
The receipt includes coefficients below the numerical rank threshold. A
separate phase control has full tensor price and zero overlap with the target.

Smoothing therefore needs a declared metric and a declared approximation set.
For normalized pure rank-`k` approximations, the optimum is `sum_top_k p_i`.
An unconstrained Hilbert--Schmidt approximation of the density tensor follows
its operator Schmidt singular values. Its truncation can violate positivity:
the included operator-Schmidt-rank-seven approximation to the density operator
of a flat Schmidt-rank-three pure state has minimum eigenvalue
`(1-sqrt(2))/3`. [Proofs and controls](TENSOR_PROOFS.md).

## 2. Exact quantum-memory frontier with a classical record

The operational question sends one half of the purified source through a
`k`-dimensional quantum system while preserving correlations with the
inaccessible reference. A classical transcript is free; preshared entanglement
is excluded by this contract. The encoder can depend on the source spectrum.

Farber and Gour's *Classical Communication Helps Single-Shot Quantum
Compression*, [arXiv:2610.14785](https://arxiv.org/abs/2610.14785), gives the
optimum. We independently derive it, implement an attaining instrument, and
compare the result with their Lemma 6 and Theorem 7. Their fidelity convention
uses the square root of the convention here.

Sort the probabilities and choose `m<k` with

\[
b=\sqrt{\frac{\sum_{i>m}p_i^2}{k-m}},
\qquad p_m\ge b\ge p_{m+1},
\]

where the upper inequality is omitted for `m=0`. Then

\[
\boxed{F_k^*(p)=\left(\sum_{i\le m}p_i+(k-m)b\right)^2.}
\]

The code constructs a trace-preserving channel with rank-at-most-`k` Kraus
operators. A diagonal dual witness proves optimality over every allowed
channel. Eighty small cases are replayed through explicit encoders and
decoders, with the reference marginal checked. Separate numerical optimization
and random complex-channel controls agree with the bound.

| Source probabilities | Quantum dimension | Channel without transcript | Best fixed blocks | Optimal channel with transcript | Pure rank-k approximation |
|---|---:|---:|---:|---:|---:|
| `(0.50,0.25,0.25)` | 2 | 0.562500 | 0.625000 | **0.728553** | 0.750000 |
| `(0.90,0.05,0.05)` | 2 | 0.902500 | 0.905000 | **0.942279** | 0.950000 |
| Flat rank 5 | 3 | 0.360000 | 0.520000 | **0.600000** | 0.600000 |

The last column permits changing the reference populations during state
approximation. A channel acting only on the transmitted system preserves the
inaccessible reference marginal. That requirement changes the optimization.

For the first example, the attaining Kraus diagonals are
`(1/sqrt(2),1,0)` and `(1/sqrt(2),0,1)`. Their squared entries sum to one in
every coordinate. Each branch carries two coherent labels and the decoder
uses the classical outcome to identify the branch.

For flat rank `R`, `F_k^*=k/R`. A 95% target at rank 64 requires dimension 61,
which occupies six qubits. Five qubits retain at most 50% fidelity. The
concentrated amplitude profile `(64,1,...,1)` reaches 0.969937356 fidelity at
dimension one, and reaches 99% with dimension 30, occupying five qubits.
The rank-64 ramp-amplitude profile needs dimension 44 for 95%.

[Channel proof, protocol and literature comparison](MEMORY_PROOFS.md).

## 3. Classical outcomes and finite geometry

The same quantum capacity and target fidelity can accompany different tensor
prices. With rank 64 and a quantum dimension of eight, eight disjoint blocks
give fidelity `1/8`, operator Schmidt rank 512, and price `9d`. An overlapping
instrument can retain every coherence entry at the same fidelity, giving rank
4096 and price `12d`.

The affine plane over `GF(8)` supplies an explicit instrument for the latter
state. Its 64 points label the source, and its 72 lines each contain eight
points. Every point lies on nine lines; every pair lies on exactly one. The
Kraus operators `K_line=P_line/3` therefore form a trace-preserving instrument
with three quantum qubits per branch and 72 classical outcomes. On the flat
source these outcomes are equiprobable. Seven fixed-length classical bits
encode the outcome.

The construction attains the minimum number of classical outcomes in the
family with one diagonal Kraus operator per recorded outcome. Each rank-`k` branch covers at most
`k(k-1)/2` unordered label pairs, so retaining all pairs requires

\[
Z\,k(k-1)\ge R(R-1).
\]

At `R=64,k=8`, this forces `Z>=72`. The affine plane reaches equality. Enumerating
every eight-element subset produces 4,426,165,368 outcomes and needs 33
fixed-length classical bits. The proof and exact finite-field controls appear
in [AFFINE_PROOFS.md](AFFINE_PROOFS.md).

For an arbitrary one-way instrument with `Z` actual classical outcomes and a
quantum system of dimension `k`, operator Schmidt rank is at most `Zk^2`.
Each conditional reference-memory operator has at most `k^2` operator Schmidt
terms; local decoding preserves that upper bound, and summing the branches
adds their ranks. Thus a high tensor price can account for contributions from
the classical outcome alphabet as well as the coherent branch.

## 4. The geometry of measured coherences

The graph theorem proposed in the preceding discussion holds with its stated
generalized eigenvalues. If

\[
E_G=\sum_{i<j}w_{ij}(1-\operatorname{Re}C_{ij}),
\]

then a connected graph gives

\[
\frac{2E_G}{\lambda_{\max}}\le1-F\le\frac{2E_G}{\lambda_2},
\qquad Lx=\lambda\operatorname{diag}(p)x.
\]

The notebook's anchor witness is the star-graph case. Appendix A.5 retains the
full list of anchor observations and supplies its sharp identified interval;
collapsing those observations to one graph energy can widen that interval.

For total edge weight `W`, the largest possible gap is
`2W/(1-sum p_i^2)`. Complete weights proportional to `p_i p_j` attain it
uniquely, and their energy determines fidelity exactly. This budget is a sum
of witness weights. A physical shot ledger must also account for measurement
normalization.

At rank 64 and total weight one, the star's gap is 1.015873, the complete
graph's gap is 2.031746, and the ring's gap is 0.00963055. A disconnected
fixture has zero measured energy and zero target fidelity. The local-sharpness
tests use phase patterns aligned with graph eigenvectors.

The label graph describes which coherences are measured. Euclidean site
placement enters through `d` or `W(S)` in the algebraic tensor price. Each
geometry has its own declared variables. [Graph proof and receipts](GRAPH_PROOFS.md).

## 5. Finite-shot certification improves with the observation design

For target probabilities `p`, choose pair `(i,j)` with probability proportional
to `sqrt(p_i p_j)`. The joint observable has outcomes `+1,-1,0` and mean
`2 Re rho_ij`. With `Z=sum_{i<j}sqrt(p_i p_j)`,

\[
F=\sum_i p_i\rho_{ii}+Z\mathbb E[X].
\]

The code samples the population term independently. A Hoeffding bound for
that term and a Bernstein bound for the pair term give a per-trial 95%
interval. The theorem permits population drift and leakage. It assumes ideal
independent copies and calibrated joint projective measurements.

The simulation preserves Appendix A.4's 63 fixture states and total copy
budgets, with 96 trials per cell. The acquisition changes from fixed anchor
pairs to random pairs across the whole label set. Raw multinomial sufficient
counts are saved for all 18,144 trials. Exact rational fixture laws and
independently addressed random streams make these counts reproducible across
the tested CPU kernels. The [portability record](results/ci_portability.json)
preserves the initial replay discrepancies and the sampling revision.

At the largest budget, `N=2048R`:

| Method | Accepted high fidelity / 1824 | Rejected low fidelity / 4224 | Inconclusive / 6048 | Mean interval width |
|---|---:|---:|---:|---:|
| Archived fixed anchor | 0 | 2241 | 3807 | 0.59324949 |
| Randomized pair estimator | **1600** | **3971** | **477** | **0.08172460** |
| Ideal global projector | 1824 | 4224 | 0 | 0.01767437 |

The pair estimator makes zero false threshold decisions in the full roster.
Two of its 18,144 intervals miss the truth, including one at the
largest budget. This is empirical coverage on the specified synthetic roster.
The concentration proof supplies the general per-trial guarantee.

The experiment represents 151,732,224 synthetic copies for each comparator.
For flat spectra, the pair estimator's variance bound grows as `R/2`, giving
copy complexity proportional to `R/delta^2` at fixed confidence. It can draw
from `R(R-1)/2` pair settings. The archived anchor design uses `R-1`. Physical
compilation and network costs remain to be measured.

[Measurement proof and exact sampling contract](MEASUREMENT_PROOFS.md).

## Reproduction status

All 47 unit tests pass. The deterministic replay passes 92,026 explicit
checks, including exact incidence checks for four affine planes. The
measurement roster contains 18,144 simulated trials; every saved sufficient
count agrees exactly with the seeded replay.

The [aggregate receipt](results/summary.json) records the exact check counts.
The [verification record](results/verification.json) gives the test and replay
status. The original manuscript evidence audit and its bibliography audit
passed on the pinned base. The current study carries the original population
and finite-shot fixtures forward with their hashes recorded.

The proof notes state the mathematical contracts. Executable checks use
float64/complex128, exact finite-field incidence arithmetic where stated, and
separate tolerances for numerical optimization. They support implementation
reproducibility; formal proof-assistant verification remains future work.
