# HN-MATH-05: simultaneous memory and classical-transcript obstruction

Status: HN_MATH_05_LEAN_VERIFIED / EXACT_REGRESSION_PASS.

## 1. Model and scope

Let E and M be complex finite-dimensional Hilbert spaces with dimensions
D>0 and d, respectively. The ideal map is the identity on E. A finite
one-way instrument sends one system M and a single classical label z
from an alphabet of size Z. Its encoder maps A_(z,a):E->M satisfy

    sum_(z,a) ||A_(z,a) x||^2 = ||x||^2.

For each label its decoder maps B_(z,b):M->E satisfy

    sum_b ||B_(z,b) y||^2 = ||y||^2.

The indices a and b are private Kraus indices. Only z is communicated.
The complete branch maps are B_(z,b) A_(z,a); there is no extra
quantum path, pre-shared receiver system or other side information in
this model. A reference system for evaluating entanglement fidelity
remains inaccessible. For equal input weights on the D basis vectors,
the identity-channel entanglement fidelity is

    F = (1/D^2) sum_(z,a,b) |tr(B_(z,b) A_(z,a))|^2.

This is a generic resource lower-bound audit in abstract linear algebra,
not an optimization or construction of any target circuit.

## 2. Per-label obstruction

For fixed z let

    s_z = sum_(a,b) |tr(B_(z,b) A_(z,a))|^2,
    e_z = sum_a ||A_(z,a)||_HS^2,   p_z = e_z/D.

Then sum_z e_z = D, and p_z is the Born probability of the
communicated label on the maximally mixed input. Write r=min(D,d).
We establish

    s_z <= min(r e_z, d^2).                       (1)

The rank inequality from the pinned MemoryFidelity companion gives
|tr(BA)|^2 <= r ||BA||_HS^2 for a map factoring through M. Sum over
private decoder indices and use its norm identity to recover
||A||_HS^2, proving the first term.

For the second, rectangular trace cyclicity and Cauchy-Schwarz give

    |tr(BA)|^2 = |tr(AB)|^2 <= d ||AB||_HS^2.

Every encoder label is norm nonincreasing in aggregate since all
terms in the full encoder normalization are nonnegative. Thus for a
fixed B,

    sum_a ||A_(z,a) B||_HS^2 <= ||B||_HS^2.

The decoder identity gives sum_b ||B_(z,b)||_HS^2=d. Consequently
s_z<=d^2. The proof sums the actual private indices and places no bound
on their numbers. Merely refining a private Kraus decomposition does
not create extra transmitted messages.

## 3. Aggregate and probability-sensitive certificates

Summing (1) yields

    F <= sum_z min((r/D) p_z, (d/D)^2)
      <= min(1, d/D, Z (d/D)^2).                 (2)

For a target overlap F>=f>0, necessary conditions include
d>=fD and Z>=f(D/d)^2 when d>0. If d=0, every branch map vanishes and
a trace-preserving encoder on nonzero E cannot exist. These are
necessary conditions only. No general sufficiency, sharpness for
arbitrary parameter triples, or physical implementation cost is
claimed. The probability-sensitive ledger is often strictly smaller
than the aggregate bound when the communicated labels are unevenly
occupied. The bound assumes the entire intermediate quantum state is
counted. A different resource model with bypass, entanglement or
additional shared information requires different premises.

The analytic identity-reference theorem also applies to a fixed
unitary reference after mathematically conjugating the output by
that unitary's adjoint. The Lean module works directly with the
identity reference. Nonuniform source spectra and arbitrary
isometric targets are separate questions.

## 4. Exact experiments

All matrices in the regression are abstract rectangular complex
arrays with common denominator five and Gaussian-integer numerators.
The program independently checks every entry of the encoder and decoder
Gram identities, the rectangular trace relation, the trace-energy
inequality and both per-label bounds. Parameter range: D=1..8,
d=1..6, Z=1..5, four deterministic fixtures per triple. These
fixtures include private index sets of differing cardinalities,
zero-mass labels and memory dimensions exceeding input dimension.

| Control | Count |
| --- | ---: |
| Instrument families | 960 |
| Encoder Gram checks | 960 |
| Decoder Gram checks | 2,880 |
| Exact Gram entries | 68,160 |
| Private branch pair trace-energy checks | 10,480 |
| Per-label rank and alphabet checks (each) | 2,880 |
| Aggregate checks | 960 |
| Probability-ledger strictly tighter than aggregate cap | 185 |
| Zero-mass labels | 914 |
| Private-index refinement controls | 16 |

A scalar negative control violates the normalization premise and the
bound, demonstrating its necessity. Refining a scalar branch by the
amplitudes 3/5 and 4/5 preserves the squared overlap. These are
regression controls, not an exhaustive search over instruments.

## 5. Reproducibility

The new formal companion has 12 declaration targets. It imports the
already verified MemoryFidelity module at commit
634dcac1864500d92a2f7d0c04f9a1bd9b488bd3, blob
428b3d0db91e38f2984a4c49e5305d67d2e9c362. It checks actual complex
linear maps and norm identities. The strict gate recompiles the 12
dependency declarations and checks all new declarations under the
standard axiom allowlist (propext, Classical.choice, Quot.sound).
The strict gate passed all 12 new declarations and all 12 imported declarations.

    node research/hn_math_05/exact_regression.mjs > /tmp/transcript.json
    cmp /tmp/transcript.json research/hn_math_05/receipt.json
    git fetch origin 634dcac1864500d92a2f7d0c04f9a1bd9b488bd3
    bash research/hn_math_05/verify.sh /path/to/pinned/mathlib

Mathlib: fadcf92bfcfe7575bbdf04c6f83ab3ada53e3d42; Lean: 4.28.0.
The three prior documentation-head CI runs (PRs 187, 196, 197)
were confirmed green before this branch. Prior cumulative strict
declaration count: 219.

Next: formalize weighted-source necessary conditions and characterize assumptions for compositional transcript accounting. No benchmark entrant or device is instantiated.

## Verified checkpoint

[Workflow 49390299912](https://github.com/patrickdugan/hybrid-notebook/actions/runs/49390299912)
passed at 6ac5f1c3b583353cd8018c4e09e799a20468acf5. The
[Lean receipt](lean_receipt.json) records all twelve audited
declarations, source identities and permitted axioms. The initial
strict replay had two lint diagnostics (unused finite-dimensional
instance and unused basis argument), both repaired. The exact
regression passed in the successful run.

A separate analytic weighted-source extension is available at
[HN-MATH-05B](https://github.com/patrickdugan/hybrid-notebook/blob/5459491b4803f6580112fe57aab10e11f2c2889b/research/hn_math_05_weighted/REPORT.md).
Its spectral and Schatten-norm proof remains outside the accepted
Lean declaration count.
