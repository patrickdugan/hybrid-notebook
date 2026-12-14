# ECDSAFAIL-07: cyclic-instrument achievability and composed stopped frontier

Status: CANDIDATE_SUBMITTED_FOR_STRICT_LEAN_REPLAY. The previous ECDSAFAIL-03,
-05, and -06 checkpoints passed their strict gates (42, 36, and 12
declarations respectively). This new checkpoint targets 55 additional
declarations. The analytic sharpness proof from ECDSAFAIL-04 and -06 and
their exact regression receipts remain available independently of the
new formalization.

## 1. Explicit finite Hilbert-space construction

For an arbitrary finite additive commutative group G and nonempty
window S of d elements, define the Kraus maps on complex coordinate
vectors by

    (K_h v)_x = v_x / sqrt(d) if x-h belongs to S, and 0 otherwise.

Both maps x -> x-h and h -> x-h are bijections, so each window contains
d labels and each label occurs in d histories. Thus for every vector v,
not only the computational basis,

    sum_h ||K_h v||^2 = ||v||^2.

With any ideal isometry U, the maps C_h = U K_h have exactly the
same norm identity. Relative to the standard orthonormal basis,
each branch has energy 1 and amplitude trace d/sqrt(d), giving

    p_h = 1/D,
    F = d/D,

where D = card(G). Choosing G = ZMod D and the first d residues makes
S a consecutive cyclic window. Choosing d = min(D, 2^m) saturates the
one-cut dimension bound.

CyclicInstrument.lean gives explicit coordinate extraction and
insertion linear maps. A subset embedding into Fin(2^m) pads the
surviving coordinates with zeros; their composition equals K_h.
This witnesses the required complex-linear memory factorization
rather than inferring a memory bound solely from a label count.

## 2. Actual mixtures

CyclicMixture.lean uses a finite arm index j with weights w_j and
maps sqrt(w_j) U K_(j,h). Their squared norm sum equals the original
norm for every vector when the weights sum to one. The target
fidelity is the weighted sum of the saturated capacities and each
arm/history has probability w_j/D. The same construction realizes
arbitrary arm-dependent scalar costs under the actual branch
probability. Padded factorization survives the amplitude scaling.

## 3. Composition of lower and upper bounds

StoppedChannel.lean defines each branch fidelity using the actual
overlap and energy, handles zero-mass branches, and proves its
weighted mean equals the channel fidelity. It proposes to connect
the independently verified rank bound, both discrete hull supports,
and the per-history integral theorem into the closed stopped-time
lower bound, written without dividing by mean duration.

StoppedAttain.lean constructs at most three arms: an immediate
exact arm and two possible live memory levels held for duration T.
The live-arm weight is L/T, and the active chord is selected at

    z = max(1, D-D*T*eps/L)

in unnormalized fidelity units. The L=0 case is handled separately.
The scalar construction is lifted to actual trace-preserving Kraus
operators via the mixture theorem. The proposed final upper witness
has the specified mean duration, fidelity at least 1-eps, and area
at most the stopped frontier.

The intended pair of lower and upper results yields the sharp
frontier in the abstract storage-only model. Finite live measures,
integrability, and the explicit no-bypass factorization remain
hypotheses of the lower bound. Instantaneous endpoint operations
and zero-duration output are allowed by the upper construction.
No particular cryptographic circuit, hardware schedule, or physical
timing model has been instantiated.

## 4. Verification and reproduction

The pinned modules from ECDSAFAIL-05 and -06 are recompiled and
audited together with the new modules. The verifier checks their
Git blob identities, upstream commit
7040f80fddec92401c34587050963fea21e8788f, Lean 4.28.0, and Mathlib
fadcf92bfcfe7575bbdf04c6f83ab3ada53e3d42.

New declaration targets:

| Module | Count |
| --- | ---: |
| CyclicInstrument | 27 |
| StoppedChannel | 10 |
| CyclicMixture | 12 |
| StoppedAttain | 6 |
| Total | 55 |

The first CI compilation exposed unused simp arguments, one unused
typeclass and two ambiguous Fin coercions in CyclicInstrument.
The corresponding proof terms have been repaired. The complete
four-module strict gate has not yet been confirmed successful at
the time of writing; no new Lean acceptance is claimed. In particular,
an absent explicit admission in the source is insufficient evidence
when elaboration itself fails.

The prior exact stopped frontier regression reproduced its pinned
receipt remotely: 7,191 exact LP comparisons, 539,380 candidate
extreme points, 6,392 attainment checks, 2,000 correlated-history
controls and the mean-only counterexample. These are inherited
independent tests, not new kernel verification of the four modules.

To reproduce, fetch the verified parent commit into the research
checkout and use a clean upstream checkout with the locked cache:

    git fetch origin 634dcac1864500d92a2f7d0c04f9a1bd9b488bd3
    bash research/ecdsafail07/verify.sh /path/to/pinned/upstream

The strict runner requires complete axiom reports and permits only
propext, Classical.choice and Quot.sound. All new declarations
must pass before the formal achievability checkpoint can close.

Full independent challenge-entrant replay and actual physical
timing validation remain outside this generic research branch.
