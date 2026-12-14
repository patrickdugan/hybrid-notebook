# AT-08 Lean ledger

[Source and replay](RESULTS.md) · [Complete axiom transcript](AXIOMS.txt) ·
[Analytical arguments](METHODS.md)

A clean serial run of [kernel08.py](kernel08.py) compiled seven new
modules and all nine local dependencies from source with Lean 4.35.0,
mathlib `56a005855ea17e0b0958f73ec801ae140b0a1679`, one worker
and `-M 2400`. The output directory started empty. The script checks
the names and corresponding `#print axioms` lines and rejects unexpected
output, undeclared dependencies and proof placeholders. It does not
rebuild mathlib. All 42 new declarations are theorems. Of those, join
and badPrefix require no axioms. pathBound, merge and pairToReset use
propext and Quot.sound. The remaining 37 use those two plus
Classical.choice. The log also covers 67 imported declarations,
reported separately.

## Statements checked by Lean

| File | New theorems | Scope |
|---|---:|---|
| [BadPaths](BadPaths.lean) | 9 | Length-indexed walks compose and split. Strictly smaller reflexive futures supply a finite rank on an acyclic relation. Every root-reachable cycle supplies bad walks of every length. With reachability of the represented domain, cutoff is equivalent to acyclicity. Persistent goodness makes a bad endpoint imply a wholly bad prefix. |
| [Mixing](Mixing.lean) | 8 | Stochastic push preserves normalization. Positive support propagates by union. Common elements persist. The positive-entry floor multiplies over a list. Common mass in a single column bounds row test oscillation. Subtracting a minimum and rescaling proves normalized contraction for every unit-interval test. |
| [Blocks](Blocks.lean) | 7 | Binary merging in one time-indexed block sequence, conversion to a common positive column, a disjoint-support separating test, iterated suffix contraction and the triangular hybrid sum. The abstract fiber identity assumes equal reset terms and a contractive residual. |
| [Window](Window.lean) | 4 | An explicit pair interface maps every output row pair of the candidate product to a path and supplies the support update on each edge. A rank, or acyclicity with the conservative cardinality cutoff, implies normalized contraction with the supplied entry floor. A disjoint endpoint refutes strict contraction on those rows. |
| [Paid](Paid.lean) | 5 | Reuses the parent normalized Plan and Law. The backup identity, affine averaging and optional-abort inequality construct a cap-respecting plan and prove the sharp paid loss for unit reward and positive tariff at most one. |
| [Reset](Reset.lean) | 5 | A joint Kraus sum has the stated adjoint. Completeness preserves the interval of operator tests. The residual is contractive for the directed joint test bound. The reset term is an explicit partial trace tensored with a fixed matrix. Equality of the untouched marginal gives the complete factor for every joint effect. |
| [Nonflat](Nonflat.lean) | 4 | A reference filter commutes with a receiver row, and its product Gram is the filtered actual Gram. The product-dominated simulator bounds selected mass without assuming a flat physical source. The per-tape inequality lifts to the discounted real-leaf sum by legal prefix decoding. |

Imported files are AT-05 Operators and Layers (20), AT-06 Instruments
(9), and AT-07 Private, Histories, Receiver, BellRun, Orbit and Pruning
(38). The parent effect, graph and disk results are cited separately
in the mathematical argument. They are outside this build unless
listed here.

## Interfaces outside the kernel

1. Python data validation, arithmetic, Graph and PairAudit construction,
   bitset canonicalization, the matching between suffixes and program
   histories, shortest paths, minimality of the exact longest-path
   length, assembly of the product row table and conversion of its
   list floor to the window input. The Lean merge takes a padded
   enumeration covering the labels. Exact total variation as a
   supremum and the full sum-of-minima coefficient are analytical.
2. The finite Choi criterion and residual Kraus extraction, lifting
   completeness over a reference, identification of the test supremum
   with trace distance, and physical realization of the specified
   channels. Reset.lean starts with the joint Kraus identity and
   matching partial traces. At reset mass one the vanishing residual
   follows separately from positive trace zero.
3. Translation of menu executions into the normalized Law and the
   bounded score-effect representation, scaling, strict-feasibility
   duality, common-history replacement, state-independent coin
   erasure, phase covariance and polygon approximation. The formal
   telescope sums given local stage losses. It does not synthesize
   their operational premises.
4. Exact Schur elimination, the homogeneous coordinate representation,
   convex quadratic implications and path induction, and public-coin
   suffix abstraction, proper policy iteration and survival convergence.
   The finite certificate checker replays the obligations independently
   of policy iteration. Python is part of the executable trust base.
5. The external undecidability theorem, the rational automaton
   simulation, amplifier construction and sealed-state assumptions.
6. Construction of simulator factors and the target filter from
   physical purifications, basis choices, padding and the conversion
   of individual filtered calculations to physical fidelities.
   Nonflat.lean assumes the actual matrix order and uses the existing
   synchronous binary record model. It does not establish an
   arbitrary asynchronous schedule reduction. The physical calendar
   obligations in the [parent ledger](../arith_tensor_07/KERNEL.md)
   remain unchanged.
