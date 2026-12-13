# Assumptions, evidence and source audit

## What is certified

| Statement | Classification | Evidence and limits |
|---|---|---|
| Rank of a linear composition through a projection | Kernel-verified for algebraic rank | `interface` over a field. The spectral functional calculus, trace interpretation and compactness criteria are independently proved in [Theorem 1](THEOREM.md#1-a-single-interface) using standard analysis. |
| Phase average, simultaneous divisibility, finite-mode dimensions | Independently proved | [Geometry 1](GEOMETRY.md#1-arithmetic-sectors). `joint`, `tests` and `countWords` are kernel-verified on natural numbers. Stars and bars and the Fourier realization are paper proofs. |
| Unique zero, infinitely many positive low levels and coercivity repair | Kernel-verified for occupation labels | `bounds`, `converges`, `positive`, `vacuum`, `multiples`, `lowInfinite`, `regularized`, `finiteStates`. Positive unbounded moduli and positive summable weights are hypotheses. Fock degeneracy, norm convergence and Gibbs consequences are independently proved. |
| Conditional mean tail | Kernel-verified for scalar masses | `conditioned`. The support threshold, state interpretation and purification argument are independent proofs. |
| Adaptive Schmidt bounds and trusted transfer | Conditional on the cut and verifier, independently derived | [Theorem 2–5](THEOREM.md). `projectionStep` checks the norm inequality given an orthogonal splitting. `accumulate` and `transfer` check scalar induction and averaging. The angular bound, concavity, refinement and terminal construction are paper proofs. |
| Mode-growth theorem and toy asymptotic | Independently proved | [Geometry 3](GEOMETRY.md#3-positive-bosonic-spectra). Supports the exponent under specified growth. Only the conditional upper argument transfers to the source. |
| Toy counts, matrix residuals, convergence rates at finite budgets | Numerically supported | Integer and rational enumerations on stated domains. Fourier and angle checks are floating diagnostics. No empirical slope is used as a limit proof. |
| Binary icosahedral series and invariant contraction | Independently proved with finite exact computation | Group identification invokes the finite subgroup classification. The Hilbert identity uses an integer polynomial certificate. Scalar multiplicity assumes standard round-sphere harmonics. Timings are numerically supported on a single host. |
| Null Maxwell solution | Conditional on the static round metric and source-free classical equations | Frame calculation independently derived. `maxwell` checks only polynomial norm, orthogonality and cross-product identities under the unit-circle hypothesis. |
| Off-axis sum counterexample | Independently proved | The finite product and absolutely convergent double series have separate arguments. RH is unresolved. |
| Full gravity quantization, entropy of physical diamonds, distinguished physical topology, quantized classical amplitudes, general speedup | Unresolved or unsupported by this study | The supplied examples do not establish these inferences. A free-amplitude family refutes uniqueness based on the field ansatz alone. |

Kernel-verified means elaborated and checked by Lean on the pinned
installation, with the exact [axiom list](AXIOMS.txt). No formal claim
extends to the code that generates the receipts. The analytical arguments
are ordinary proofs subject to the assumptions below.

## Physical contract

- Costs specify a nonnegative self-adjoint operator and a declared
  spectral support, or a declared mean in a particular ensemble. State
  the composite system, observer, cut and horizon before using a cost.
  Disjoint ports have product dimensions when independent. A joint
  constraint needs a joint dimension calculation. A degeneracy label
  counts even when no energy meter reads it.
- Work with the finite adaptive model in [TGB-15, section 1](https://github.com/patrickdugan/hybrid-notebook/blob/9c9b78d2f9c78bd1a5ed506ec5e3ee089fb121ba/research/tensor_geometry/tg15_terminal_locality/THEOREM.md).
  All dephased classical messages are free of *quantum* credit. Shared
  classical randomness has no hidden purification shared across the
  cut. An inaccessible reference is assigned before the run. Include
  all aborts, all shared quantum inputs and every coherent bypass.
  The rank is per pure refinement. Aggregate mixed-state matrix rank
  cannot substitute for this quantity.
- Prices for the example circuits are logical. Each controlled modular
  addition or controlled diagonal on the clean counter subspace costs
  one layer, each Fourier transform one, parallel meter reads one,
  parallel resets one, each one-way register transfer one. Identity
  controls are skipped. The counter is returned before readout, with
  one dephased continue bit per reached stage for a split word. Use
  the lowest two bits locally and the highest three remotely for the
  five-bit split experiment. A uniform computational population is
  used for the mean prices. An arbitrary coherent superposition with
  the same populations gives the same flag probabilities. Terminal
  prices count the actual correlated input instead.
- Ancillas are initialized locally. Gates are ideal on the declared
  code, native qudit transforms are allowed as macros, and classical
  calculation and latency have no implicit quantum charge. Any stated
  delay is added separately. These are neither physical gate
  decompositions nor fault-tolerant depth estimates. No hardware
  measurements were performed.
- TV is for the complete declared tag and outcome law, including
  failure. Fidelity here is the overlap with a pure projector
  (squared convention). Trace distance is half the trace norm.
  The auditor's independent choice is private until surrender.
  The verifier may access the specified reference only then. An
  untrusted source allowed to choose its state after learning the
  setting can fake separate settings with different product ensembles.
  An auditor with access only to Bob cannot distinguish a locally
  prepared copy of his reduced state by any one-port measurement.

## Manuscript audit

All source hashes are in [SOURCES.json](SOURCES.json). The offline bundle
contains neither manuscript. Retrieval and verification took place on
2026-12-13. Hash the compressed source bytes as received and, separately,
the unmodified `main.tex` member. The member hash disambiguates changes
to archive packaging.

### Null cone

[V. Chandrasekaran, arXiv:2611.34924v4](https://arxiv.org/abs/2611.34924v4),
9 December 2026, [TeX archive](https://arxiv.org/src/2611.34924v4).
SHA-256 `0f0dc88a585df8509efc069d0b365d4d15f39192d3f5d2bb75a64ae0967697ff`.
The audited object is the one-loop counting argument in `main.tex`
lines 2301–2337 and 4806–4894. Labels below are source locators.

| Item | Source assumptions | Experiment |
|---|---|---|
| Geometry and cost | Small spherical diamond relative to curvature scale, fixed area and cap/corner data, second-order focusing of linearized fluctuations. `eq:collar-radiative-cost` includes the connection norm and derivative energy. | Abstract additive bosons, dimensionless budget $E$. No solution of a null constraint. |
| Radial | $v\in[\epsilon,1]$ with fixed positive cap, endpoint conditions, $x=vh$ and sine-mode exclusion. `eq:radial-poincare-bound` controls a tail. | Independent positive integer $k$, no constant mode. A separate test starts at 2. This is no radial eigensolver. |
| Angular | $j\ge2$, $2j+1$ magnetic labels, two polarizations, $t_j^2=(j-1)(j+2)/2$. | Baseline starts at zero with one polarization. Both changes are tested individually and jointly. |
| Spectral law | `bfapp:radial-angular-focusing-scales` describes large-frequency scaling. In the $Q$ norm the paired singular values of the symplectic form divided by $\hbar$ give spacings $2/\sigma_i$. | Use $k+j(j+1)/k$, ceiling by default, with floor and exact rational controls. No identification with those singular values. |
| Cutoff | `eq:collar-occupation` counts excitation energy above vacuum bounded by $Q_*$, with $s=\mathscr A/(4G_N\hbar)$. | Total positive cost below or equal to $E$ with one vacuum. $E$ is analogous to $sQ_*$ only for power counting. |

**Audit of the implication.** Given the source's positive quadratic
norm and symplectic formula, integrating the normal connection equation
against a test profile vanishing at the endpoints and using
Cauchy–Schwarz gives the $1/t_j$ estimate. For lower angular labels,
orthogonality of $vh$ to the first $J$ sine functions gives
$\|vh\|_2\le(1-\epsilon)\|(vh)'\|_2/(\pi(J+1))$. The derivative norm
is controlled by the quadratic form using the positive cap and fixed
boundary. Pair the two blocks separately and sum by Cauchy–Schwarz in
the harmonic label. The restrictions impose at most
$D=2J\sum_{j=2}^J(2j+1)$ linear conditions. In the $Q$ completion take
the orthogonal projection $P$ onto their common kernel. For the
bounded skew operator $T$ representing the pairing, the estimates give
$\|PTP\|\le C_\epsilon s/J$. Since
$T-PTP=(I-P)T+PT(I-P)$ has rank at most $2D$, only $O(J^3)$ singular
values can exceed this threshold. With the assumed oscillator pairing,
choosing $J$ a sufficiently large multiple of $s\nu$ gives the cubic
upper count. The small-$s\nu$ end uses the uniform norm bound from
$j\ge2$ to exclude arbitrarily small spacings. The occupation-product
step and optimization then follow from Geometry 3.

This checks the counting implication conditional on the reduced
quadratic and symplectic data, including treatment of any kernel and
the oscillator quantization. It does not verify the underlying
gravitational reduction, the choice of representation, the gluing
argument or a nonperturbative entropy claim. All numerical runs are
**TOY_ONLY**.

### Poincaré homology sphere

[Zenodo 24616012, v1](https://zenodo.org/records/24616012), 28 November
2026. The supplied 29-page PDF matched the preflight SHA-256 and the
public MD5. Page 1 specifies the left quotient, prescribed energy
labels and rescaled physical metric. Page 3 introduces a separate
perfect fluid. Pages 5–6 motivate the invariant calculation. Pages
13 and 21–22 concern centered factors, the Dirichlet lift and RH
equivalences. Pages 23–24 already contain the arithmetic filter, the
no-gap mechanism, the survivor table and the weighted record example.
These are reproduced results. The infinite-dimensional window
conclusion makes the capacity obstruction explicit. Pages 25–26
describe phase transport by a right flow. The descent and freely
scalable family in [Geometry 5](GEOMETRY.md#5-null-fields-and-arithmetic-limits)
do not require a specified energy sequence. Character zeros of
individual finite factors cannot establish the proposed implication
for zeros of the completed function. Particle masses, temperature
calibration and cosmological inference are outside this study.
