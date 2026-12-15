# HN-MATH-06B: executable bounded certificate completeness

Status: HN_MATH_06B_LEAN_VERIFIED / EXACT_REGRESSION_PASS.

The previous finite-class compactness proof is verified (23 declarations,
run 49400137764). Here finite Boolean tests are executable. Universal
coverage is a supplied theorem. No application-specific search or circuit
construction is included.

Let S be a finite set of candidates, P(c,n) a Boolean predicate and B a
supplied witness bound. Assume coverage:

    forall c in S, forall n,
      P(c,n)=false -> exists k<B, P(c,k)=false.

The finite test set F_c={k<B : P(c,k)=false} can be computed. Define
ell_c=0 if F_c is empty and ell_c=1+min(F_c) otherwise. The returned
failure index ell_c-1 is valid, within B, and first in the prefix.
Rejection therefore has an unconditional finite witness even if coverage
is absent. Under coverage, ell_c=0 if and only if every test passes.

Define H=max_{c in S} ell_c. Then H<=B and, under the same coverage
premise, H is the least exhaustive-prefix horizon:

    H <= h iff
      forall c in S, (forall n<h, P(c,n)=true) iff
                     (forall n, P(c,n)=true).

The sparse set T={ell_c-1 : c in S, ell_c>0} lies inside [0,H) and has
cardinality at most the number of rejected candidates. Under coverage,
passing T and universal validity are equivalent for all members of S.

The functions use finite filtering, minimum, maximum and image. They
are defined outside a noncomputable section; a compiled #eval fixture
checks H=6, one accepted candidate, and two sparse tests. A table of
all bounded predicate values needs |S|*B evaluations. No general
runtime bound on each Boolean test or proof of the coverage premise
is assumed. The Lean expressions can recompute finite predicates.

## Negative controls and reproducibility

Exhaustive finite Boolean relations on up to four candidates and four
test coordinates, with all later tests true, give:

- 74,963 finite families and 369,339 candidate-bound cases.
- 171,249 covered cases; 198,090 uncovered cases.
- 671,388 accepted-classification and sparse-classification checks each.
- 882,048 first-failure witness checks.
- 1,018,164 exact-horizon comparisons.
- 472,938 individual false acceptances when coverage fails.

The last count deliberately demonstrates the failure of unconditional
acceptance. It is a count of rows across uncovered-bound cases, not
a number of distinct invalid candidates.

    node research/hn_math_06_constructive/exact_regression.mjs > /tmp/bounded.json
    cmp /tmp/bounded.json research/hn_math_06_constructive/receipt.json
    bash research/hn_math_06_constructive/verify.sh /path/to/pinned/mathlib

The strict gate has 22 declaration targets and a compiled executable
fixture. Lean 4.28.0, Mathlib fadcf92bfcfe7575bbdf04c6f83ab3ada53e3d42,
axiom allowlist propext, Classical.choice, Quot.sound. All 22 declaration targets and the executable fixture passed strict verification.

This is the constructive version of the finite certificate theorem,
conditional on a supplied coverage proof. It does not derive a
computable coverage bound from arbitrary program descriptions or
completeness alone.

## Verified checkpoint

All 22 new declaration targets passed strict Lean compilation and the
axiom audit at 8217fea206982c7edd30ac854a0909f894b119a4 in
[workflow 49466858124](https://github.com/patrickdugan/hybrid-notebook/actions/runs/49466858124).
The exact regression and compiled fixture passed in the same run.
[lean_receipt.json](lean_receipt.json) records the source blobs and
individual axiom reports. The initial strict attempt encountered the
reserved Lean keyword prefix; renaming it corrected the errors.
The executable functions and the coverage premise are unchanged.
The cumulative verified target count is now 323.
