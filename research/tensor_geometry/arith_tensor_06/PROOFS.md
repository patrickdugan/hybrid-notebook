# Audit of proof boundaries

[The 31 new declarations](AXIOMS.txt) are in namespace `AT06`.
[The builder](proofs.py) compiles the modules in isolation, with the
parent `Operators` and `Layers` as imports. It requires the printed
dependencies of **each** theorem to be exactly `propext`,
`Classical.choice` and `Quot.sound`. It rejects placeholders and
compares the complete output. Full replay additionally compiles all
[56 AT-05 declarations](../arith_tensor_05/PROOFS.md) and their 27
AT-04 predecessors. The total is 114 distinct declarations. Checking
the stored text alone does not invoke the kernel.

## Kernel results

| Module | Content and scope |
|---|---|
| [Instruments](Instruments.lean) | `gramInstrument` gives exact conservation of the column Gram matrix of a rectangular pure factor for an arbitrary complete complex Kraus family. `gramSubset` gives positive domination for every subset. `eraseGram` proves the partial trace identity in coordinates. In row-system and column-reference convention the Gram is the transpose of the reduced reference. `payMono`, `payPull`, `paySum`, `payAdd` and `payMix` give the real trace pairing identities for arbitrary rectangular factors. `budget` proves the one-step operator inequality. |
| [Network](Network.lean) | `densitySplit` concatenates hidden Kraus alternatives as columns and recovers their summed density. `hiddenPull` and `stepPay` move the trace pairing through a grouped action. `choosePlane` proves the pointwise bound for convex positive-order domination. `network` inducts over actual adaptive runs. It assumes terminal and all child-choice comparisons on arbitrary named states, with finitely many planes and finite visible and hidden indices. It does not require acyclicity of the menu. A single continuation at each observed edge acts on the entire hidden ensemble. |
| [Schur](Schur.lean) | `duplicate` permits repeated tail indices. `schurSlack` uses mathlib's positive Schur product theorem. `commonDiagonal` and `uniformGram` give the upper matrix for **all** positive Gram families summing to identity. `minLayer` connects threshold layers to the minimum-entry Schur kernel given an expansion. `drawSchur` distributes a weighted family over the product. |
| [Debit](Debit.lean) | `tailControl` derives the quantitative tail loss from a scalar singular-value comparison and weighted defect. `pureCap` uses the fourth-power estimate on the low-defect regime. `tapeBound` adds finite cap certificates. `poorSeed`, `crossed` and `privateDebit` pay the early shortfall, exceptional paths and three guessing charges given the mass inequalities in [the calendar proof](DELIVERY.md). `commonSlope` combines two conditional score ceilings without assuming equal conditional fidelities. |
| [Progress](Progress.lean) | `weightedStep` and `geometric` give the uniform geometric convergence estimate for matched stochastic backups with a positive minimum charge, nonnegative lower values and bounded reward. `absorb` pays an approximation error by a positive toll. `idleGap` checks the scalar identity behind the free-loop obstruction. |

## Analytical and executable dependencies

The following interfaces remain outside a single end-to-end kernel proof.
They matter to the interpretation of the result.

* The ideal resource contract, isolation of the reference, independence
  of the initial local states, preparation of stock, register encoding,
  abort accounting, public channel semantics, irreversible readouts,
  simultaneous use of disjoint wires and assigned charges are model
  assumptions. Projecting leakage into failure for a bound does not
  give a physical controller extra observations.
* The analytical conversion from circuits to pure Kraus records uses
  purification, tracing unused wires, commuting disjoint operations
  along fixed records, choice of environmental basis, and completion
  of a selected record by its complement. The Gram results handle
  fixed matrices. The simulation of a distributed schedule on guessed
  tapes, compatibility of counterfactual prefixes, and the choice of
  a common transported price for grouped records are analytical.
* The parent proof supplies its common minimizing basis, transport
  through arbitrary local instruments, passive ordering of entry
  energy, rectangular support arguments, triangle subdivision and
  the reductions to first-F, first-R and second-send tests. The
  [parent ledger](../arith_tensor_05/PROOFS.md) specifies its own
  hypotheses. No extraction connects the checked rational tables
  to the Lean cover and assignment theorems.
* The quantitative inequalities use weighted complex projection,
  double stochasticity of a unitary's squared entries, singular
  values, polar duality, scalar Jensen and Hölder, the positive
  rank-one domination test, and unitary rotation of pairs using a
  root of a determinant polynomial. The least-eigenvalue bound
  across refined pure histories and the comparison of the crossed
  computational rows to a deleted rank-one term are analytical.
  The scalar lemmas begin after these reductions.
* The physical counting proof includes the first probe cut, the
  preparation incidences through the earliest report, the two
  conditional price choices, flight occupancy, the late overlap
  cases, separation of the early coupling blocks, and pairing to
  the first incompatible readout or a refined discard. The compiler
  checks arithmetic consequences. It does not enumerate all possible
  schedules. The original Walsh circuit proof, local preparations,
  Bell correction example and time sweep use analytical gate
  identities plus executable exact and complex replay.
* For the uniform graph certificate, the common distribution of
  frame choices, order construction, additive energy term, tail
  padding and transfer from the matrix inequalities to arbitrary
  networks use [the graph proof](GRAPH.md) and the parent ordered
  frame argument. For the finite-menu result, physical implementation
  of private registers, padding different dimensions and equivalence
  of the program syntax to the inductive runs are analytical.
* The convergence result uses finite-horizon Bellman maximization
  on normalized outcomes, preservation of the dominance order under
  pruning and the identification of all finite policies with the
  increasing union of the horizons. The survival variant, uniform
  action nets and their norm errors are analytical sufficient
  conditions. A family of finite graph certificates alone does not
  prove density in a larger laboratory model.
* Parsing, rational elimination, comparison of integer and rational
  constants, floating discovery, file digests, program execution and
  ledger serialization are ordinary software checks. The floating
  diagnostics are falsification attempts. The rational verification
  and proofs of continuous coverage are what support the numerical
  inequalities. There is no device validation, precision guarantee
  for physical hardware or error-corrected implementation.
