# Formal boundary at preparation

Lean 4.35.0 with mathlib `56a005855ea17e0b0958f73ec801ae140b0a1679`
checked 18 new declarations. [kernel07.py](kernel07.py) compiles the
three files serially in isolation, checks every theorem name and
requires the entire output to match [AXIOMS.txt](AXIOMS.txt). Each
uses only `propext`, `Classical.choice` and `Quot.sound`. The files
do not import earlier campaign proofs. The previous [proof ledger](../arith_tensor_06/PROOFS.md)
records the 114 earlier declarations and their remaining interfaces.

## Private histories

[Private.lean](Private.lean) defines a fair tape by recursive binary
averaging. `meanConst`, `cylinder`, `meanSum` and `meanBound` prove
the needed identities and comparison. `guessedMass` proves that if
every fixed tape passes the same selected-mass upper test, the sum
over histories weighted by the reciprocal powers of two determined
by their own lengths passes the test. The finite index set may have
duplicate words. A common finite tape length need only be as large
as the longest consumed prefix.

`firstHitBound` proves conservation of a mass budget for a binary
tree with a choice at each node to stop accounting there or split
into two disjoint children. It assumes the mass allocated on a hit
is at most the mass of its prefix. Constructing such a tree from
the crossed computational rows, with measurements in different
orders, remains analytical. The guessed-mass theorem also requires
the per-tape quantum comparison. No statement here licenses merging
unobserved Bob outcomes with different Kraus operators.

## Scheduling

[Schedule.lean](Schedule.lean) proves `codeFloor` for **every**
natural length $k$ by treating the four small cases and using
nonnegativity thereafter. It implies `discount`, giving an upper
bound $66+4r+3b+J_{\rm wanted}$ on the target debit. `earlySlot`
uses the tick-8 receipt floor and charges an 11-unit allowance.
`lateSlot` uses the tick-11 floor and gives at least one unit to
spare when the decoder is separately paid. `overlapSlot` permits no
separate decoder charge. It uses two rounds, two messages and
three additional Alice live ticks. `preCached` and `preFresh` prove
the prepayment totals from the dispatch alternatives and Bob costs.

The `Slot` record assumes one instrument, one message, measured
occupancy of at least $2r$, nonnegative separately counted decoder
cost and wanted cost at most 13. The bill already contains the first
24 units, two gates, and four units per further tick through the
receipt floor. These are hypotheses supplied by the physical history.
The next step is to derive them, plus the case split and nonoverlap
of charges, from wire-level schedules. The arithmetic does not by
itself imply those premises.

## Free loops

[Orbit.lean](Orbit.lean) proves `pinPeak` by a Euclidean square
identity. `obstruction` shows that a bounded finite family of planes
supporting a maximum along an injective backward orbit has a plane
whose constant term reaches that maximum. The reduction to a circle,
the existence of the initial maximizing point, the distinct-power
argument and the link to the matrix graph checker are analytical.
The executable bound uses rational angle comparisons and integer
square roots. Its geometric interpretation is in [LOOPS.md](LOOPS.md).

`paidCut` proves the tail inequality from a reach-weighted charge
bound. `netTransfer` passes from finite approximating depths to
all sufficiently large horizons by monotonicity. `compactTransfer`
uses a totally bounded set of near-optimal policies for each accuracy,
a 1-Lipschitz evaluation and valid finite depths. It takes a finite
net and a common maximum depth. The finite-dimensional effect
representation, norm bound, stochastic pruning and Lipschitz estimate
remain analytical applications. No computable convergence modulus
for general free-loop menus is asserted.
