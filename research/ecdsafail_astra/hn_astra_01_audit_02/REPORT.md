# HN-ASTRA-01-AUDIT-02: rank-one Choi and record-phase audit

Status: CANDIDATE_SUBMITTED_FOR_STRICT_LEAN_REPLAY. Parent generic audit
b4136515bb9143ce29771a7a14fddf9a5509f430, whose hosted offline replay
49315355325 succeeded. This continuation concerns abstract finite-dimensional
complex arrays only. No target circuit, entrant qualification or cryptographic
implementation is included.

## Result

For a finite family of arrays v_h, with a common coordinate set X, define

    J(v)_{ij} = sum_h v_h(i) conj(v_h(j)).
    R_{h,a,i} = u(a) v_h(i) - u(i) v_h(a).

The coordinate set need not be finite for the algebraic theorem (only the
history index is finite). At any anchor a, expansion gives the exact identity

    sum_h |R_{h,a,i}|^2 =
      |u(a)|^2 J(v)_{ii}
      - u(a) conj(u(i)) J(v)_{ia}
      - u(i) conj(u(a)) J(v)_{ai}
      + |u(i)|^2 J(v)_{aa}.

When J(v)=u u*, the right side is zero. Each term on the left is
nonnegative, so each residual is zero. For a nonzero anchor u(a),

    v_h(i) = c_h u(i),    c_h = v_h(a)/u(a).

At the anchor the diagonal of J determines sum_h |c_h|^2=1. Conversely,
these conditions imply J(v)=u u*. For u=0, the diagonal gives v_h=0 for
every h, with no coefficient normalization condition.

Vectorization of finite linear maps identifies this outer-product
criterion with the rank-one Choi criterion for a nonzero reference map.
The formal statements are entrywise equalities of actual complex arrays;
they do not assume a rank-one decomposition theorem or introduce a
postulated positivity axiom.

## Phase-sensitive transfer

Given prescribed complex amplitudes w_h and exact rank-one Choi equality,
the record-wise relation v_h=w_h u for all h is equivalent to the
anchor relation v_h(a)=w_h u(a) for all h. The anchor must be nonzero.
This isolates the extra phase-sensitive evidence needed for transferring
channel correctness into a stricter record certificate. The anchor relation
is an independent premise and cannot be inferred from branch Gram data.

The exact two-dimensional controls are identity I, relative-sign Z,
and global-sign -I. I and Z have the same absolute basis labels and
Gram matrices, but their equal-weight averaged channel differs from
identity. I and -I have the same equal-weight averaged channel as
identity while the second branch fails strict record equality.
Pair Choi comparisons are written in numerator form with factor two;
no normalization or rounding is hidden.

The residual identity also applies before imposing exact channel equality.
For a finite matrix of Choi errors E=J(v)-u u*, the triangle inequality
bounds the summed squared residual at (a,i) by

    max_{p,q}|E_{pq}| * (|u(a)|+|u(i)|)^2.

For nonzero u(a), dividing by |u(a)|^2 bounds the squared deviations
from the anchor-selected multiples. This corollary is analytic and
is not included in the new Lean axiom target count.

## Regression and verification

Independent exact Gaussian-integer regression:

- 46,656 reference/two-branch families, 186,624 residual identities;
- 45,360 nonzero-reference rank-one comparisons, 262 equality cases;
- 1,296 zero-reference comparisons;
- 5,040 scaled outer-product comparisons, 15,120 anchor tests.

The parent receipt also replays all 2,368 ordered signed-permutation
pairs, signed multiplicity controls and interval controls. The new
formal companion has 21 axiom report targets. Until the strict gate
completes successfully the companion remains a candidate.

Reproduce both exact receipts from the repository root:

    node research/ecdsafail_astra/hn_astra_01_audit/audit.mjs > /tmp/parent.json
    cmp /tmp/parent.json research/ecdsafail_astra/hn_astra_01_audit/receipt.json
    node research/ecdsafail_astra/hn_astra_01_audit_02/complex_audit.mjs > /tmp/complex.json
    cmp /tmp/complex.json research/ecdsafail_astra/hn_astra_01_audit_02/receipt.json

The Lean gate uses a clean standalone Mathlib checkout at
fadcf92bfcfe7575bbdf04c6f83ab3ada53e3d42, Lean 4.28.0, and the
matching cached dependencies:

    bash research/ecdsafail_astra/hn_astra_01_audit_02/verify.sh /path/to/mathlib

The verifier allows only propext, Classical.choice and Quot.sound.
No challenge evaluator dependencies are necessary for these generic
mathematical checks. Official evaluator replay remains separate.
