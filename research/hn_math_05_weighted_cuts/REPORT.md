# HN-MATH-05D: weighted serial-cut certificate audit

Status: HN_MATH_05D_LEAN_VERIFIED / EXACT_REGRESSION_PASS.
Generic abstract linear maps only. The flat two-cut dependency passed all
nine new declarations in run 49395856351. The weighted dependency is
pinned at 1654d7cf99e10a001fb050c5f3e16a712c8c7e58 and passed its strict replay in this branch.

## Statement

Use the same finite three-stage instrument and all-vector normalization
conditions as HN-MATH-05C. The source weights lam_i are nonnegative and
sum to one in a supplied orthonormal basis. Let p_z and q_(z,y) be the
weighted input masses at the first and second cuts respectively. The
normalization of the middle stage proves the marginal consistency

    sum_y q_(z,y) = p_z.

Associativity and finite sum reordering preserve the weighted final
overlap, so the same scalar F is computed at either cut. For nonnegative
thresholds t,u and dimensions m,n, define

    C_d(t) = d t + sum_i max(lam_i - t, 0).

The two necessary ledgers are

    F <= sum_z min(C_m(t) p_z, C_m(t)^2),
    F <= sum_(z,y) min(C_n(u) q_(z,y), C_n(u)^2).

The stronger of these upper bounds remains an upper bound. By summing
the appropriate terms separately, the aggregate bound is

    F <= min(min(C_m(t), Z C_m(t)^2),
             min(C_n(u), Z Y C_n(u)^2)).

At thresholds certified by top sets as in HN-MATH-05B, these
expressions use the leading spectral masses. No independence
assumption on the successive public labels is required. All earlier
private records are summed and cannot silently be made public.
The model requires that the entire intermediate quantum state and
the retained public prefix be accounted for at each cut.

This is an abstract information-preservation obstruction and a
consistency check, without a target circuit or implementation.

## Exact regression

The parent serial fixtures are reused with three spectra per family:
decreasing, uniform and pure. All expressions are evaluated with
integer numerators and cleared positive denominators. The regression
compares the same final channel at both cuts and independently checks
normalization, each prefix marginal and each probability-sensitive
ledger entry.

| Check | Count |
| --- | ---: |
| Serial families | 2,250 |
| Weighted spectrum cases | 6,750 |
| Public-prefix marginal identities | 13,500 |
| Weighted per-label ledger comparisons | 40,500 |
| Ledger strictly below the aggregate minimum | 985 |
| Zero-weighted-mass prefixes | 12,008 |

These finite controls passed. They do not establish a general
attainment theorem or a physical resource saving. The two stages
retain the same assumptions as the parent study.

## Reproduction

    node research/hn_math_05_weighted_cuts/exact_regression.mjs > /tmp/weighted-cuts.json
    cmp /tmp/weighted-cuts.json research/hn_math_05_weighted_cuts/receipt.json
    git fetch origin 634dcac1864500d92a2f7d0c04f9a1bd9b488bd3
    git fetch origin 6ac5f1c3b583353cd8018c4e09e799a20468acf5
    git fetch origin cd46518a82b7943fe1cf5c97910bde77e2f20477
    git fetch origin 1654d7cf99e10a001fb050c5f3e16a712c8c7e58
    bash research/hn_math_05_weighted_cuts/verify.sh /path/to/pinned/mathlib

The strict verification rechecks 66 dependency targets and five new
declarations using Lean 4.28.0 and Mathlib
fadcf92bfcfe7575bbdf04c6f83ab3ada53e3d42, with only propext,
Classical.choice and Quot.sound allowed. All five new declarations and 66 dependency targets passed strict verification.

## Verified checkpoint

[Workflow 49397700500](https://github.com/patrickdugan/hybrid-notebook/actions/runs/49397700500)
passed all five new targets at c6c5d1d5c686e8b943be094c3cbfd543335b543b.
All 66 dependency targets and the exact weighted-prefix regression
passed in the same run. [lean_receipt.json](lean_receipt.json) records
the source identities and individual axiom reports.
