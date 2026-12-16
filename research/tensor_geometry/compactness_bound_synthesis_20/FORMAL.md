# CBS-20 formal mathematical core

**43 theorems compile with Lean 4.34.1.** The axiom audit permits only `propext`, `Classical.choice` and `Quot.sound`; the compiler reports no additional axioms. The complete declaration inventory and each dependency set appear in [formal-receipt.json](formal-receipt.json). [formal-axioms.txt](formal-axioms.txt) contains the compiler's output.

The principal new results derive finite-horizon stochastic simulation from local positive-mass couplings, preserve both scalar-face extrema, and prove equality under an explicit representative quotient. The quotient proof constructs its action rows by pushing the representative's successor states through the projection. It derives the Bellman equality by induction.

`CBS20_FORMAL_CORE_PASS` describes the mathematical model in [CompositionalCompression.lean](CompositionalCompression.lean). Importing the JavaScript graph artifacts and verifying the checker implementation remain outside that claim. The receipt records those boundaries as explicit false fields.

## Mathematical model and assumptions

`ScaledAction` stores an integer fee and a finite list of integer weights with successor states. A local `ActionMatch` requires a no-greater fee and a finite coupling. Every listed coupling edge has positive weight and lies in the supplied relation. Both marginals must agree exactly as finite linear functionals for every integer-valued test function.

These marginal hypotheses concern individual distributions. `matched_face_action` and `matched_reach_action` derive the action orders from those local hypotheses. The two `coupled_*_simulation` theorems then prove the corresponding Bellman orders at every finite horizon.

For scalar faces, `FaceOK` requires a lower scalar score against every action, the minimum and maximum reliability inequalities among scalar ties, and attaining actions for both extrema. `MaxOK` requires the largest reliability, the least cost among probability ties, and an attaining action. These are specifications of the checked tables. The theorems assume tables satisfying these specifications; constructing such tables or proving the JavaScript verifier accepts exactly these tables is a separate implementation claim.

The quotient theorems require a projection, representatives satisfying `project (representative q) = q`, and explicit relation witnesses in both directions between each state and its representative. They require equality of the initial labels within each class. Transitive closure of the relation is unused. All original and quotient table layers must satisfy their respective Bellman specifications.

### Interpreting the integer scaling

A finite rational model has a positive common denominator `D` for its transition probabilities and the supplied coupling weights. Choose a positive base scale `B` that clears the continuation values and the fixed supporting price. At horizon `h`, represent every label at scale `B * D^h`; the integer transition weights have total mass `D`. The fee used for the update to horizon `h+1` is the ordinary fee multiplied by `B * D^(h+1)`. An absorbing terminal has a zero-fee self-loop with weight `D`.

At horizon zero, the terminal scalar label is `-B * price`, its probability labels are `B`, and a nonterminal has scalar label `B * continuation` with probability labels zero. `terminal_face_boundary` proves the terminal comparison from positive continuation and nonnegative price, while `continuation_face_boundary` handles ordered nonterminal continuations. The reachability boundary lemmas provide the corresponding lexicographic comparisons.

This scaling explains how the finite rational problem fits the integer model. The construction of `B` and `D`, equivalence with rational Bellman evaluation, and conversion of the checker's coordinate marginals into the universal marginal equations have not been mechanized in this file. No concrete graph from the benchmark has been imported into Lean.

## Theorem inventory

| Group | Count | Established result |
|---|---:|---|
| Finite expectations | 7 | Congruence, monotonicity, equality on positive support, permutation, equal-label aggregation, common scaling and exact fraction comparison |
| Cache semantics | 4 | Sound lookup, sound insertion, insertion skipped at capacity and capacity-independent answers under a sound cache invariant |
| Scalar faces | 7 | Antisymmetry, weighted coupling order, Bellman simulation, unique scalar faces and exact attainment of both lifted extrema |
| Maximum endpoints | 6 | Antisymmetry, weighted coupling order, Bellman simulation, unique probability/cost endpoints and lifted attainment |
| Action couplings and induction | 9 | Equal marginal mass, action comparison, terminal/continuation boundary cases and finite-horizon simulation |
| Representative quotient | 7 | Exact push-forward expectations, action-row equality and equality of original/quotient labels at every finite horizon |
| Concrete lifts and replay | 3 | Composition of state-dependent action lifts, validity through both stages and finite evaluation from attaining witnesses |

### Equality on support closes the face-tie argument

`wsum_eq_support` starts with pointwise ordered child labels and positive coupling weights. Equality of their total weighted sums forces every child comparison on the coupling support to be an equality. The proof follows by induction on the finite edge list and uses strict positivity of an integer product.

`coupled_face_refines` combines that result with fee monotonicity. If the scalar action scores tie, the scalar expectation sums must tie. The support lemma then supplies the child scalar equalities needed to invoke both child endpoint inequalities. Taking their weighted sums proves the minimum and maximum reliability comparisons for the parent action. The lexicographic result uses equality of probability sums to obtain the child probability equalities needed for secondary-cost comparison.

### Quotient equality follows from the constructed actions

`mutual_star_face_quotient` proves equality of scalar score, minimum reliability and maximum reliability. `mutual_star_reach_quotient` proves equality of maximum probability and its minimum tied cost. Both conclusions cover every finite horizon and every original state, and also cover every representative.

The proof first derives simulation from the local coupling cover. The two directions of each star then force equal labels within a class. `pushAction` explicitly maps each representative successor through the projection; `wsum_pushforward` and the two row lemmas establish exact evaluation of those constructed actions. Bellman uniqueness closes the induction. Equality of the two verified Bellman trajectories follows from this argument.

### Lifting selected policies

`matched_low_attains`, `matched_high_attains` and `matched_max_attains` show that a concrete matching action attains the desired endpoint when its representative action attains the same global endpoint. `policy_lift_composes` retains the original state when composing successive action maps. `composed_action_valid` requires the validity contract at each intermediate graph; a relation checked before pruning therefore cannot supply a missing contract after pruning.

`finite_witness_replay` proves the evaluation induction once the selected concrete actions satisfy the local attaining equations. Its horizon-zero boundary is explicit, so the caller can retain the original continuation there. Properness and optimality of that continuation remain premises supplied by the earlier continuation certificate. Its policy need not occur among the reduced finite-horizon actions. This file does not verify the JavaScript policy materializer or re-prove its stochastic-shortest-path checker.

### Exact arithmetic sharing

The finite-sum lemmas justify the mathematical rewrites behind normalized expression keys: reorder terms, combine weights assigned to equal values, and remove a common positive factor from numerator and denominator. The cache lemmas require a key to denote one fixed exact value and every stored entry to satisfy that denotation. Inserting a correct entry or skipping insertion at capacity preserves the invariant, so lookup returns the same result in either case.

The string encoding, ID allocation, object immutability, parser and JavaScript map implementation are outside this Lean model. The capacity lemmas establish result preservation; they establish no total memory or bit-length bound.

## Reproduction and audit

From this directory with the official Lean 4.34.1 release on `PATH`:

```sh
python3 formal-audit.py > /tmp/cbs20-formal.json
diff -u formal-receipt.json /tmp/cbs20-formal.json
```

An explicit compiler path can be supplied without changing the environment's default toolchain:

```sh
CBS20_LEAN_BIN=/path/to/lean-4.34.1-linux/bin/lean python3 formal-audit.py
```

The auditor checks the compiler's version and release commit, the exact expected theorem names, the complete `#print axioms` inventory and every reported axiom against the allowlist. It fails on compilation errors, unexpected diagnostics, missing declarations or unfinished proof tokens. The deterministic receipt contains the source SHA-256. `--write` refreshes both formal receipts after a deliberate source edit.

The source uses only Lean's standard distribution through `import Lean`; no Mathlib dependency is needed.
