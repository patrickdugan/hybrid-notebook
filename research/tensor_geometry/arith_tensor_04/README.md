# ARITH-TENSOR-04 | Certified stopping and matrix Bellman witnesses

Parent: `10d8152e92175b3fb9bd67f4a89eb18523b8cb9b` (AT-03, PR #95).
AGENTS.md was absent at the repository root and both existing ancestors
at the pinned parent. Work in this directory only. Read AT-03 NETWORK.md,
ORDERED.md and ASSUMPTIONS.md and the new THEOREM.md. The preparation gives
an exact count-tail envelope, an additive stopping bound for scalar
rewards, a residual-tolerant Bellman certificate, and a reference-matrix
weighted passive price with a finite check for positive-fee menus.

## Reproduction

Python 3.9+ standard library; no accelerators or paid services.

    python stopping.py --test
    python stopping.py > replay.json
    cmp PREFLIGHT.json replay.json
    sha256sum -c SHA256SUMS

Eight CPU tests passed, including 120 randomized scalar trees and 120
rational diagonal crossing checks. The receipt uses rational arithmetic
except explicitly rounded decimal cutoff diagnostics. Exact rational
results determine the certificate. No general complex-matrix tests,
Lean compile, or full adaptive quantum optimizer was run in preparation.

## Astra campaign (6h CPU-only maximum)

1. Audit the stopping proof and exact survival envelope. Verify all
   conditioning, pruning, free flagged abort, rounding, tariff and
   scalar-vs-constrained boundaries. Stress-test with rational trees and
   actual complex Kraus instruments preserving the reference marginal.
   Establish any stronger value-gap bound if possible; distinguish
   sharp residual-tail envelopes from sharp quantum optimization gaps.
2. Formalize the scalar count-tail recurrence and closed form, cutoff,
   weighted Cauchy, residual summation and finite-menu checks in Lean
   where the pinned mathlib supports them. Compile and print axioms.
   Do not introduce unproved axioms or use sorry/admit. Keep operator
   arguments outside the checked scope unless actually formalized.
3. Audit full positive-definite W filtering with noncommuting source
   and reference matrices, pure-branch refinements and both directions.
   Reproduce the hard-dimension dual, strict weighted-energy example,
   and exact unlimited rank-three menu. Test degenerate and zero-ground
   spectra, failures and use fees. Develop a certified search over W and
   a, then more expressive history-dependent or block matrix witnesses.
   Compare against AT-03 exact forward and ordered qubit frontiers;
   quantify looseness and preserve any counterexample. Every upper
   certificate must cover all allowed continuous matrix transitions,
   not just sampled states. Keep reference-preserving feasible circuits
   for lower bounds.
4. Use positive tariffs and bounded-depth optimization to certify
   small higher-rank (r=3..6) mixed-direction examples. Test the
   residual-tolerant witnesses on actual quantum instruments. Derive
   useful bounds for a vanishing classical-round price and for bounded
   quantum-use counts with free classical rounds, if possible. Report
   exact assumptions, worst-case rates, empirical gaps and open cases.
   Do not claim that a scalar cutoff proves hard-fidelity feasibility
   or that the regularized optimum certifies the unpriced value without
   a valid upper bound.
5. Add compiler examples only with explicitly charged port use, energy,
   timing, local instrument rounds and classical communication. Produce
   an executable adaptive policy plus independently checked global
   upper witness on its scalar objective and the resulting gap. Separate
   entry excitation, use fees and integrated energy-time. Compare with
   AT-03 feedback fixture at identical contracts and ensure all flags
   and references survive. No unknown-input restart or assumed retry.
6. Produce REPORT.md, theorem and assumptions updates, exact receipts,
   tested code, optional compiled Lean source and deterministic archive
   with SHA-256 manifest. Verify remote commit and archive after pushing
   to this branch; update its draft PR. Preserve previous directories.
   Use <=4 CPU threads, <=4 GiB incremental RSS, zero GPU/QPU/Colab.
   Leave active training untouched. Reserve the last 30 minutes for
   replay, verification and handoff. Stop after six hours or resource
   pressure and publish useful partial/negative results and blockers.

The prep has not launched this campaign. Gravity remains conditional.
