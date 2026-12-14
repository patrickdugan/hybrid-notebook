# ECDSAFAIL-06: exact bounded-stopping-time memory frontier

Status: sharp analytic frontier with exact rational regression and independently Lean-verified affine stopping-time and continuous integral lower bounds. This branch builds on ECDSAFAIL-04 at 4e0ba51981cd6f0a71887382c41b7ea782388ea2; the separate ECDSAFAIL-05 formalization is tracked in PR #136.

## Model and result

Let D >= 2 be the unknown input-code dimension, U the ideal isometry, and K_h the fully refined Kraus operators of a trace-preserving channel. Define

- p_h = ||K_h||_F^2 / D, so sum_h p_h = 1;
- f_h = |tr(U* K_h)|^2 / (D ||K_h||_F^2) for nonzero branches, and f_h = 0 on zero-mass branches;
- F = sum_h p_h f_h, the entanglement fidelity;
- tau_h in [0,T], the history-dependent stopping time;
- m_h(t), a nonnegative integer count of retained quantum memory on the live interval [0,tau_h);
- L = sum_h p_h tau_h;
- A = sum_h p_h integral_0^tau_h m_h(t) dt.

Assume that at every live cut the full K_h factors through the counted quantum memory of dimension at most 2^m_h(t). All quantum side information necessary for the factorization is counted. Classical histories are refined; classical storage is uncharged. Measurability is assumed. No claim about how to derive this cut contract or physical gate durations for a particular circuit is made.

Write c_D(m) = min(1,2^m/D). The one-cut result gives f_h <= c_D(m_h(t)), including f_h <= 1. Let g_D(x) be the minimum mean integer memory at one cut among distributions whose mean capacity is at least x. Its exact hull is given in ECDSAFAIL-04. For 0 < L <= T, if F >= 1-epsilon (0 <= epsilon <= 1), then

    A >= L g_D(max(0, 1 - T epsilon / L)).

For D = 2^k this reduces to

    A >= k max(0, L - T D epsilon/(D-1)).

The result is sharp as an optimization of the abstract storage-only model allowing instantaneous endpoint operations and zero live duration. In particular, A=0 is feasible precisely when L <= T D epsilon/(D-1) for positive L. This feasibility statement is for the abstract model, not physical implementations.

## Proof

For L>0, normalize the live-time measure on (h,t) by assigning it density p_h/L on 0 <= t < tau_h. Its total mass is one. Its mean branch fidelity is

    F_live = (sum_h p_h tau_h f_h)/L
           = 1 - (sum_h p_h tau_h (1-f_h))/L
           >= 1 - T (1-F)/L
           >= 1 - T epsilon/L.

It is also nonnegative. By the pointwise rank/fidelity inequality, the time-weighted distribution of m has mean capacity at least F_live. By the definition of the convex, nondecreasing one-cut frontier g_D, its mean memory A/L is at least g_D(F_live), which implies the claim. The argument permits arbitrary correlations between fidelity, memory and duration. Infinite or uncountably many live cuts require the corresponding probability/integrability assumptions; the inequality can be read for finite histories and measurable integer-valued memory profiles.

For achievability, use an independent coin of probability L/T. On the selected arm run a one-cut instrument attaining g_D(x) with x = max(1/D, 1-T epsilon/L). Each branch stores its selected memory for duration T and decodes at the endpoint. On the complementary arm use the exact ideal isometry with zero live duration. The cyclic-subspace instruments from ECDSAFAIL-04 achieve each needed hull vertex, and their mixtures achieve the hull. The channel is trace preserving, its fidelity is at least (1-L/T)+(L/T)x >= 1-epsilon, its mean duration is L, and its mean area is L g_D(x). Since g_D vanishes for x <= 1/D, this is the claimed lower bound. The case L=0 has zero area and is achieved by a zero-duration exact arm.

For F=1, every positive-mass branch has f_h=1, so every live cut requires m_h(t) >= ceil(log2 D). Thus A >= L ceil(log2 D) even without a finite upper duration cap.

## Why mean duration alone is insufficient

If epsilon>0, let q=min(1,epsilon/(1-1/D)) and use a rank-one channel instrument with aggregate probability q and duration L/q. Its fidelity is 1/D and it stores zero qubits. The remaining arm is exact with duration zero. The overall fidelity is at least 1-epsilon, mean duration equals L, and area is zero. For fixed L>0 and epsilon tending to zero, the allowed long duration diverges. Therefore a positive error tolerance and a known mean stopping time alone give no positive universal area lower bound in this model. The exact-fidelity endpoint is different.

A minimum gate duration, a requirement to charge endpoint operations, or a prohibition on instantaneous zero-duration paths would alter the attainable set. No hardware performance result follows.

## Reproduction

Run `node research/ecdsafail06/stopping_frontier.mjs` from the repository root. Compare its stdout to `research/ecdsafail06/receipt.json`. Node.js BigInt arithmetic is used throughout; no external dependencies, floating-point LP solver, data or hardware access.

The independent endpoint LP enumerates at most three occupied vertices (normalization, mean time, fidelity). Any fractional duration with constant memory/fidelity can be split between durations 0 and T at unchanged scalar moments. For a time-varying memory profile, the lower bound above uses the full live-time measure; the constant-profile endpoint construction suffices to attain the optimum. Memory above ceil(log2 D) is dominated and may be capped. The regression also tests arbitrary correlated finite histories with fractional durations and below-capacity fidelity.

Results: 47 dimensions (D=2..48), 7,191 LP comparisons, 539,380 feasible or candidate extreme points, 3,933 zero-area and 3,258 positive-area cases, 6,392 independent-coin attainment checks, 2,000 correlated-history checks, and an explicit unbounded-duration counterexample. All passed. These finite tests supplement the analytic proof and do not establish it alone.

## Remaining work

The affine live-time transfer is now formally checked for finite partitions and finite-measure continuous integration. Remaining work is formal composition of the complete sharp hull and cyclic-instrument achievability with the stopped model, and independent verification of any entrant-specific physical cut/timing contract.

## Independent Lean checkpoint

The [strict CI job](https://github.com/patrickdugan/hybrid-notebook/actions/runs/49304934923/job/151706958558)
passed all 12 declarations at c8f138ebee654b36323b77ecbbd63af46f2e054f
using Lean 4.28.0 and the pinned upstream Mathlib. The push job also
passed. The first run's only diagnostic was an unused history Fintype;
it was removed without weakening the inequalities. The
[axiom receipt](lean_receipt.json) records all verified source blobs
and declaration-level axiom sets.

StoppingMemory.lean proves the weighted deficit estimate, affine
stopped lower bound, positive-slope cost bound, per-history finite
partition and Bochner integral transfer, continuous stopped cost
for finite refined histories with explicit finite live measures and
integrability, and the exact-history time floor. The per-history
pointwise fidelity/cap support is an explicit premise, supplied
mathematically by the independent ECDSAFAIL-05 rank/fidelity and hull
theorems in PR #136. This module does not instantiate a quantum
instrument or prove that a particular circuit satisfies the cut
contract. Sharpness of the combined stopped frontier still uses the
analytic instrument and time-mixture construction in this report.

Reproduce the Lean gate with a clean upstream checkout at the pinned
commit named in verify.sh and its locked Mathlib cache:

    bash research/ecdsafail06/verify.sh /path/to/pinned/upstream

The exact stopping frontier regression passed in the same CI run.
