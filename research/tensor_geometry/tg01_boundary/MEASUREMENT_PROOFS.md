# Randomized pair measurements of fidelity

TGB-01, 2026-12-10. This experiment uses the exact 63 synthetic target/state
fixtures from [Appendix A.4 at the published snapshot](https://github.com/patrickdugan/hybrid-notebook/blob/406bf48446f63b64417d46a8933ffdc20acff831/paper/finite_order_finding/distributed_boundary/finite_shot_audit.mjs).
The acquisition design changes to random pairs drawn from the entire correlated
basis. The comparison is exploratory, with frozen seed 20261210. Budget choices
were specified before the first execution of this experiment.

## Measurement contract

The normalized target is `|psi> = sum_i sqrt(p_i)|i>`, where each `|i>` denotes
the joint correlated basis vector `|i>_A |i>_B`. Let `rho` be any positive
trace-one state on the full space. Its matrix on the target support can have
trace below one. Write `d_i=rho_ii` and `a_ij=sqrt(p_i p_j)`.

The population measurement returns `p_i` on outcome `i` and zero for leakage.
Its expectation is `D=sum_i p_i d_i`, and its range is `[0,p_max]`.

For every `i<j`, an ideal measurement of

\[
A_{ij}=|i\rangle\langle j|+|j\rangle\langle i|
\]

has outcomes `+1,-1,0`, with probabilities

\[
\left(\frac{d_i+d_j+2\operatorname{Re}\rho_{ij}}2,
      \frac{d_i+d_j-2\operatorname{Re}\rho_{ij}}2,
      1-d_i-d_j\right).
\]

These joint observables require a physical implementation across the parties.
The CPU experiment charges state copies. Gate counts and transmission costs
remain unmeasured.

Put `Z=sum_{i<j}a_ij` and draw a fresh pair on each copy with probability
`q_ij=a_ij/Z`. All target probabilities in this study are positive and `R>=2`.
If `X` denotes the resulting ternary outcome, expansion of the target
projector gives the exact identity

\[
F=\langle\psi|\rho|\psi\rangle
 =D+\sum_{i<j}a_{ij}\,\mathbb E[X\mid i,j]
 =D+Z\,\mathbb E[X].
\]

The target probabilities specify the design. Unknown comparison populations
and leakage enter the actual outcome laws. Coherences between the target
support and its orthogonal complement do not enter this expectation because
every measured observable is supported on the target subspace.

Importance sampling of a fidelity expansion has established precedents,
including Flammia and Liu,
[Direct Fidelity Estimation from Few Pauli Measurements](https://arxiv.org/abs/1104.4695).
The present implementation uses correlated-basis pair observables. Its physical
measurement model and variance calculation are specified here.

## A finite-sample band

Let `s_i=sum_{j!=i}q_ij`. For `Y=ZX`,

\[
\operatorname{Var}(Y)\le\mathbb E[Y^2]
=Z^2\sum_i d_i s_i\le Z^2\max_i s_i=:v.
\]

Also `|Y-EY|<=2Z`. Both bounds hold for every allowed comparison state. Use
`N_0` independent population copies and `N_1` independent randomized-pair
copies. Define `ell=log(4/alpha)` and

\[
h_0=p_{\max}\sqrt{\frac{\ell}{2N_0}},\qquad
a=\frac{2Z\ell}{3N_1},\qquad
h_1=a+\sqrt{a^2+\frac{2v\ell}{N_1}}.
\]

Hoeffding's inequality bounds the population error by `h_0` with failure
probability at most `alpha/2`. The two-sided Bernstein inequality gives

\[
\Pr(|\bar Y-\mathbb EY|>h)
\le 2\exp\left[-\frac{N_1h^2}{2(v+2Zh/3)}\right].
\]

Solving the exponent for `ell` yields `h_1`. A union bound gives the fidelity
interval

\[
[\widehat D+Z\bar X-h_0-h_1,
  \widehat D+Z\bar X+h_0+h_1]\cap[0,1]
\]

with coverage at least `1-alpha`. For an estimate whose entire unbounded band
lies beyond an endpoint, the implementation clips both endpoints to `[0,1]`;
the coverage argument remains valid. The guarantee applies to each trial.
Simultaneous coverage of the entire diagnostic roster requires its own error
allocation.

For flat target probabilities, `Z=(R-1)/2` and `s_i=2/R`, hence
`v=(R-1)^2/(2R)`. At a fixed target additive precision the variance term grows
linearly with `R`. A direct target-projector measurement has Bernoulli variance
at most `1/4`. Its hardware implementation has a separate cost.

## CPU design and evidence

Each of the 63 A.4 fixtures is evaluated at total copy budgets `N=R*n`, where
`n` is 128, 512 or 2048. This matches the original total population-plus-pair
outcome count. The allocation is fixed at `N_0=N/8`, `N_1=7N/8`. Every cell has
96 trials. The target threshold is squared fidelity `0.9`, with `alpha=0.05`.

The code generates population multinomial counts and randomized-pair
multinomial sufficient counts directly. Marginalizing over independently drawn
pair settings gives exactly that ternary law. All counts are retained in the
reproduction receipt. Sixty additional random complex positive matrices check
the fidelity identity and variance bound. Unit tests also derive outcome
probabilities by applying eigenprojectors and exhaustively sum small-sample
multinomial tails.

The archived star comparator retains its historical seed and interval method.
The new pair and ideal-projector results use NumPy PCG64 with seed 20261210
and explicitly addressed streams, as specified below.
Thus the table compares the same fixture roster and total outcome budgets;
its trials are independently sampled. Counts describe this roster, including
the duplicate ideal/reversed-flat conditions.

### Exact roster laws and portable sampling

The archived fixtures have positive integer target amplitudes `a_i`. Let
`b_i` be their integer comparison amplitudes, including the prescribed reversal,
missing anchor, or sign flip. Define

\[
A=\sum_i a_i^2,\quad B=\sum_i b_i^2,\quad
Q=\sum_{i<j}a_i a_j,\quad D=\sum_i a_i^2b_i^2,
\]
\[
T=\sum_i a_i b_i,\qquad
U=\sum_{i<j}a_i a_j(b_i^2+b_j^2)
 =(\sum_i a_i)(\sum_i a_i b_i^2)-D.
\]

Let `s` be survival, equal to `3/4` for the leakage fixture and zero for full
leakage. It equals one otherwise. Off-diagonal coherence has multiplier
`gamma=3/4` for the dephasing fixture and one otherwise. The population
probabilities and randomized pair law are then the exact rationals

\[
d_i=\frac{s b_i^2}{B},\quad d_{\rm leak}=1-s,
\qquad
P_\pm=\frac{s\,[U\pm\gamma(T^2-D)]}{2BQ},\quad
P_0=1-\frac{sU}{BQ}.
\]

The exact target fidelity is

\[
F=\frac{s\,[\gamma T^2+(1-\gamma)D]}{AB}.
\]

Here `q_ij=a_i a_j/Q`, `Z=Q/A`, and
`s_i=a_i(sum_j a_j-a_i)/Q`. The code evaluates every law and design constant
with Python integer arithmetic and `Fraction`, then converts each final
probability once to binary64 for NumPy's sampler. The populations and pair
probabilities sum to one in exact arithmetic. The arbitrary-density matrix
implementation independently checks these formulas on all 63 fixtures.

For observed population counts `n_i` and pair counts `n_+,n_-`, the estimator
is evaluated as the rational

\[
\widehat F=\frac{\sum_i n_i a_i^2}{A N_0}
          +\frac{Q(n_+-n_-)}{A N_1},
\]

with a single final conversion to binary64. This avoids a BLAS reduction in
the score. It leaves the measurement design and the confidence proof intact.

Each cell and comparator arm has its own PCG64 generator, seeded through
`SeedSequence([20261210, R, profile_id, fixture_id, n, arm_id])`. The receipt
records every integer ID. Profile IDs are flat `0`, ramp `1`, concentrated `2`.
The fixture order ideal, dephase25, leakage25, reversed, split_flip,
missing_anchor, full_leakage supplies IDs `0` through `6`. Population, pair,
and projector arms use IDs `0`, `1`, and `2`. Drawing additional samples from
one arm leaves every other stream unchanged. Tests reorder cells and arms
and check the exact counts.

The portability correction follows an observed replay failure: the rank-four
flat dephasing pair law differed by one binary64 unit across BLAS kernels.
NumPy's rejection sampler then consumed random numbers differently. Its exact
law is `(7/16,1/16,1/2)`. The revised receipt retains the same master seed,
copy budgets and estimand, with a newly specified stream map. Count changes
from the earlier execution follow that recorded sampling revision. This
procedure verifies the sampling laws and isolates streams; generic floating
linear-algebra controls retain their declared numerical tolerances.

| Archived budget index n | Pair accept, high truth / 1824 | Pair reject, low truth / 4224 | Pair inconclusive / 6048 | Mean pair width | Archived star width |
|---|---:|---:|---:|---:|---:|
| 128 | 21 | 2474 | 3553 | 0.31068335 | 0.85490930 |
| 512 | 621 | 3682 | 1745 | 0.16038515 | 0.72470673 |
| 2048 | 1600 | 3971 | 477 | 0.08172460 | 0.59324949 |

All 18,144 pair trials produce zero false threshold decisions. Two intervals
miss the true fidelity, yielding empirical coverage 18,142/18,144. At the
largest budget, 6047 of 6048 pair intervals cover. The ideal projector resolves
every threshold decision, covers 6042 of 6048 truths and has mean interval
width 0.01767437. The archived
star method accepts zero high-fidelity trials at every budget. These empirical
counts accompany the analytical per-trial concentration guarantee.

The run represents 151,732,224 state copies for the pair estimator, including
18,966,528 population copies. The projector comparator uses the same total.
The pair design offers `R(R-1)/2` possible coherence settings, while the
archived star used `R-1`. Physical realization, changes of setting, source
drift and readout bias remain future experimental questions. Additional QPU
seconds used by this study: 0.
