# ARITH-TENSOR-02 | Energy prices for coherent cut capacity

Parent: `1ff8e95eb4844cd72a0b5a16cf36fe30183ce84f` (AT-01, draft PR #90). New study confined to this directory. Read parent THEOREM.md and ASSUMPTIONS.md for the cut and verifier contract. No AGENTS.md was present at the root, research/, or research/tensor_geometry/ on the pinned parent.

## Deliverables

- THEOREM.md: exact one-message energy/fidelity frontier via Schmidt tails and a scalar dual; integrated leakage; repeated adaptive entropy budget; batch asymptotics and limits.
- energy.py: pure-stdlib exact rational certificates for the dual family, floating illustrations of frontiers, exact bosonic shell counts and independent convolution checks.
- PREFLIGHT.json: deterministic receipts. Toy spectrum is the parent's rounded proxy, not a gravity reproduction. Numeric entropy bounds are rounded evaluations of analytic formulas; the asymptotic proxy is not certified at finite budget. No paid compute.
- REPORT.md: interpreted results, verification scope and limitations.
- SHA256SUMS: source bundle manifest (the commit-pinned directory is the reproducibility bundle).

Run Python 3.9+:

```
python energy.py --test
python energy.py > replay.json
cmp PREFLIGHT.json replay.json
sha256sum -c SHA256SUMS
```

The integer counts and rational dual certificates are exact; floating outputs are rounded, and cross-platform math-library variations may require checking numeric fields with tolerance. Record such differences, never silently rewrite the baseline.

## Astra continuation (CPU only; maximum 6 hours)

1. Verify the pinned prep commit and manifest; rerun the eight CPU tests. Audit the proof of the single-crossing frontier, especially Schmidt-tail monotonicity on all refined branches, fixed-reference feasibility, cost degeneracy and the endpoint t->infinity. Add independent finite matrix/instrument tests, including noncommuting Kraus operators, rank-deficient messages, nonflat targets and forced aborts. Check the exact dual with rational certificates and independent convex optimization. Record any counterexample.
2. Formalize the scalar dual, gap-sum/majorization and heat-bound optimization steps in existing Lean/mathlib if available. Compile and print axioms. Keep analytic network and quantum-information assumptions in a separate ledger. No unproved axioms or sorry/admit. The prep has no compiled Lean results.
3. Investigate the imperfect-fidelity adaptive gap between f^(4/3) and f for fixed T using two and three transmissions, finite spectra and actual instruments. Test whether any feedback policy beats the one-batch frontier; if none, give a bounded negative result. Do not assume a joint spectrum describes adaptive traffic. Allow both directions only with the original cut contract; keep reference marginals and failure flags. For fixed small alphabets, compare exact optimization and certified relaxations, and preserve an explicit attainable strategy. Extend to heterogeneous port spectra and bounded expected uses. The perfect-fidelity leading coefficient already matches for fixed T under the toy heat asymptotic, so focus on finite-size and imperfect-fidelity gaps.
4. Connect the energy budget to the latest TGB compiler through explicit additive flight costs, latency, physical rails and no-bypass assumptions. Read its pinned source and instructions before integration; keep independent studies unchanged. Compare exact tiny scheduling cases to independently enumerated schedules, and include an instantaneous/free bypass counterexample. Use the actual toy alphabet multiplicities, not just log rank or a gate-count proxy.
5. Extend toy counts only as useful; verify the global heat constant separately from the asymptotic one. Preserve the arithmetic infinite-low-window obstruction. The gravitational implication stays conditional on a physical cost operator and capacity/heat-trace correspondence. No QPU/GPU/Colab use; at most four CPU threads and 4 GiB incremental RAM, no interference with existing training. Use the last 30 minutes for deterministic replay, unit tests, Lean status, hash manifest, privacy/size audit, report, commit/push to the same branch, verify remote bundle/commit, and update its draft PR. Preserve useful negative or partial results. No copied manuscripts or secrets in Git.
