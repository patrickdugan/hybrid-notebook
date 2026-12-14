# Lean proof ledger for the AT-07 run

Use [kernel_run.py](kernel_run.py) with Lean 4.35.0 and the same
mathlib build as [preparation](PROOFS.md). [KERNEL.txt](KERNEL.txt)
contains the complete `#print axioms` output in build order. The
driver compiles into an empty temporary directory, serially, with
`-j1 -M 2400`. No imported object from this research series is
assumed. The library search path must already provide mathlib and
its dependencies. Warnings, missing names, duplicate declarations,
unexpected output, proof placeholders and nonstandard axioms cause
failure.

The log includes 41 imported declarations in AT-05 Operators and
Layers and AT-06 Instruments, Network and Debit. Of the 87 AT-07
declarations, 18 precede this execution and 69 were added here.
The only allowed dependencies are `propext`, `Classical.choice`
and `Quot.sound`. A declaration may use a proper subset or none.
The build does not recompile every ancestor in the earlier campaigns.

## Private records

* [Histories](Histories.lean), 7 declarations. `Controller` specifies
  a binary Alice Kraus split, a report determined from her local
  view, a receiver decoder, a Bob operation and a return answer.
  `selectedPositive` and `productDomination` are matrix inductions
  over the selected process with a fixed receiver history. Each
  Alice split is complete. `actualPrefix` proves equivalence of
  sequential agreement and one consumed prefix under `Legal`.
  `privateMass` derives the variable-length discount from the
  per-tape cap, without assuming independent outcomes.
* [Receiver](Receiver.lean), 5. `productRecord` tensors the
  reference identity explicitly. `bobSplit` proves the trace
  recurrence with the right-action convention. `bobMass` sums
  simulated private outcomes up to a padded depth, even on a
  guessed word that fails to decode.
* [BellRun](BellRun.lean) and [BellCap](BellCap.lean), 11.
  `actual` operates on real local histories with no tape.
  `realLeaves` expands the selected CP calculation into the
  agreeing real leaves. `weightedBell` combines this equality,
  transcript parsing, product domination, trace preservation and
  fair tape averaging. Let $D$ be the common reference/output
  dimension. With $X^*X=I_D\otimes\rho$, Bob acting trivially on
  the reference, a complete Bob instrument for each guessed
  word and a legal prefix interface on the padded tree, the
  theorem yields
  $D^2\sum_i 2^{-|w_i|} f_i\le\operatorname{tr}(X^*X)$
  for $D>0$. Here $f_i$ is the subnormalized overlap with the
  **normalized** maximally entangled state. The code uses the
  unnormalized pairing, accounting for one factor of $D$. No
  numerical per-tape overlap cap is assumed in this theorem.
  This is a defined two-party subclass with synchronous rounds
  and a flat reference. It does not substitute a flat source for
  the nonuniform calendar target.
* [Target](Target.lean), 6. The projection of $L$ onto a normalized
  $L^*t$ gives the rewarded column. `targetSplit` proves positivity
  of the complementary operator and its zero action on the
  target. `normalizeTarget` verifies the normalization from the
  Gram scalar. `mixLimit` and `fourthPower` prove the two scalar
  Cauchy estimates. `whitenBudget` and `selectedCap` handle the
  scalar comparison and the discarded mass.
* [Geometry](Geometry.lean), 3. `nearOverlap` and `payoffColumn`
  give the quantitative product bound from the projected error,
  directional overlap and product-basis data. `tailSplit` is the
  variational minimum inequality on the unchanged marginal.

## Schedules and costs

* [Clock](Clock.lean), 8. `Reads` takes a finite set of live
  wire ticks, two occupied ticks for each observation and
  nonoverlap on reused wires. It constructs an injection into
  that set. `lateCover` adds three distinct cells before a late
  bit with a preceding live segment and the re-use gap.
  `Window` includes causality from the last read to launch.
  `windowDebit` constructs the earlier `Slot` arithmetic.
  `stockEight`, `lastLayer` and `dispatchClass` check the stock
  cases and receipt floor from physical input inequalities.
  `tariff` applies `AT06.commonSlope` to the all-run target.
* [Crossing](Crossing.lean), 8. The first observation distinguishes
  one or both sides of a changed block. `firstSide` makes the
  pairing explicit. `fixedBit` identifies the crossed word after
  both sides are known. `twoSlices` factors a fixed-bit coefficient
  matrix through two columns. `cannotRestore` bounds its rank
  after arbitrary local multiplications. `crossedTree` converts
  a binary refinement, with a charge bound on each leaf, into
  the disjoint first-hit account. `leafCharge` and `crossedDebit`
  connect the Gram and deletion inequalities to the scalar debit.
* [Cohort](Cohort.lean), 5. `feedback` uses the measurement,
  decision and receipt ordering. `survivalBill` stops the early
  waiting charge at 8. `sumBills` takes the reach-weighted sum.
  `survivorDebit` applies `AT06.privateDebit` with an explicit
  allowance for funded early records, a missed-mass reserve and
  the crossed tree. `groupedAllowance` applies the pure cap and
  one total defect budget across groups.

## Graphs and convergence

* [Effects](Effects.lean), 5. `effectOfRun` constructs a single
  score matrix replayable on every purification for a finite
  history-dependent `AT06.Run`. `supportBound` proves the
  Bellman induction for an arbitrary index type under operator
  coverage. `sameFrame` uses linearity for one common test,
  and `transport` applies the triangular fixed-frame comparison
  to a complete split.
* [Pruning](Pruning.lean), 6. `Plan` is an actual finite visible
  outcome tree. `Law` gives a normalized stochastic model with
  terminal reward, abort, toll bounds and legal free steps.
  `pruneBills` and `pruneLoss` are inductions proving the
  paid-count cut, with no bound on the number of free actions.
* [Uniform](Uniform.lean), 5. `optimum` and `horizon` are
  suprema over finite plans. `nearPlan` and `cutApprox` obtain
  finite nonnegative-score approximants and a common paid cut.
  `uniformFree` proves uniform one-sided error bounds eventually
  for all horizons under a finite-test distortion inequality.
  `horizonLower` gives the other direction. The proof uses a
  compact finite test box and the earlier `compactTransfer`.

## Analytical boundary

The following steps are mathematical arguments in the reports or
checked by executable arithmetic. No theorem is claimed here from
untyped arbitrary circuits to the full pair of physical endpoints.

1. Realizing arbitrary local CP instruments, feedback and timing
   as the legal binary padded record model, preservation of hidden
   information under that translation, causality of appointments,
   exposing pre-arrival operations, and the grouping for the
   observation-guess and no-new-Bob-operation variants.
2. Conversion from a physical history to the sorted seed, triangular
   transported frames, rectangular assignment, price layers and the
   second-send switch. The earlier [AT-06 ledger](../arith_tensor_06/PROOFS.md)
   gives the inherited interfaces. Assembling the price for each
   terminal group with the correct sign and common history is still
   analytical.
3. Constructing the purification and product eigenbases, converting
   order into the support-restricted whitening test, double
   stochasticity and interpolation of the geometric tangents,
   singular-value perturbation and deletion, and deriving the
   actual variational support minima. The finite-difference
   coefficient checker and exact radical rounding are Python
   calculations.
4. The wire normal form, stock causal-layer analysis, the
   no-information and rank-losing alternatives, and proving that
   a physical schedule supplies the interval, gap, charge and
   readiness premises. Also the disjoint crossed subinstrument
   construction on actual staggered measurement histories and its
   Gram estimate, including a different continuation on disagreement.
5. Translation from the matrix menu to `Law`, tomography by the
   $N^2$ tests, disk membership and rotation arithmetic, structural
   phase-loop contraction and angular mesh, and the automaton
   reduction and its cited undecidability input. The exact graph
   parsers, Schur elimination and menu hashing are outside Lean.

These boundaries matter when altering the calendar, enabling
unbounded memory or changing which outcomes are observable.
