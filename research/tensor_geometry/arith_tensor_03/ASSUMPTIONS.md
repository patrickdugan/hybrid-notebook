# Assumptions and verification ledger

## Scope by result

| Claim | Evidence | Boundary |
|---|---|---|
| Dimension-limited fidelity | [Theorem](THEOREM.md), 27 matrix and independent convex checks | Pure fixed purification, product cut, no other quantum resource. Attainment needs available dimensions. |
| Approximate support | Projection residual proof and replay on one and three crossings | Leakage is evaluated on actual histories. The comparison marginal is subnormalized. |
| Exact forward program | [Assignment proof](FORWARD.md), 38 two-sided rational price certificates | Freely controlled finite forward menu, known source density, arbitrary unknown input on its support. |
| Exact one-reverse qubit price | [Filter proof](DIRECTIONS.md), 30 explicit teleportation checks | One reverse transfer, no other quantum link. |
| Preselection and feedback separations | Affine bounds, exact branch allocations and explicit complex Kraus maps | The feedback comparison needs a binding mean-use limit or a use fee. |
| Ordered qubit program | [Weighted price and matching construction](ORDERED.md), 20 exact Bernstein coefficients, 48 numerical checks | One reverse binary port then one optional forward binary port, arbitrary local instruments. |
| General adaptive characterization | [State recursion](NETWORK.md) and direct matrix transition comparisons at ranks 2 through 6 | Exact infimum over finite trees. No general finite round cutoff or practical tight stopping estimate is established. |
| Flat-source mixed schedules | Resource preparation and generalized teleportation identities | Fixed independent additive portfolios and exogenous menus. No free entanglement. |
| Channel calendar | [TGB interface](CALENDAR.md) with exact Gaussian-integer Bell check and independent 216-path sweep | Declared synthetic timing, route, wiring and tariff choices only. |
| Formal results | [Lean source](Reference.lean) and [kernel dependency report](AXIOMS.txt) | The scalar declarations listed below. The network and operator proofs are mathematical arguments. |

## Operational assumptions

1. A reference $R$ is isolated on Alice's shore. The input need
   not be known to the encoder. The support, density matrix, target
   identification and basis conventions are part of the problem
   data. Changes of Schmidt coordinates on $R$ are mathematical
   coordinate changes only. A lower rank source gives no guarantee
   outside its support. Spectral expectations are evaluated on the
   given source. The uniform channel bound in [section 6](THEOREM.md#6-audit-and-channel-interpretation)
   explicitly depends on its smallest positive weight.
2. Initially the two shores are product on each component of
   dephased shared randomness. All links, operator resources,
   initial entanglement and quantum timing channels would need
   accounting. The proofs assume ideal local operations and
   noiseless physical messages. In the frontiers classical
   communication and memory are free. In the compiler both
   are priced. A tagged acceptance test is external and happens
   only after handoff. If verification imposes extra constraints
   beyond overlap, the converse still applies to the implied
   threshold while attainment may change.
3. Complete finite instruments include bad outcomes. Local
   environments can be refined and discarded at termination.
   The unnormalized leaves sum to the original reference marginal.
   The valid-only sum can be smaller and need not be proportional
   to it. A success probability $p$ and conditional fidelity $F$
   imply joint overlap $pF$. The separately priced abort example
   gives the actual remaining diagonal masses. There is no
   re-preparation or assumed retry of an unknown source.
4. Physical port energies are ordered with multiplicities. A
   message pays its expectation when crossing, including reach
   probability. Ground cost zero is used for free padding.
   A fee belongs only to a used slot. Spectra of simultaneous
   independent ports add. The virtual list for successive sends
   is a potential on the cut. It does not require messages to
   coexist. An uncharged nonlocal operation could transmit the
   input directly. A degenerate ground space can transmit
   information at zero excitation. Instantaneous motion has zero
   energy-time without zero entry cost.
5. The models here are finite. The arithmetic example in
   [AT-01](https://github.com/patrickdugan/hybrid-notebook/blob/1ff8e95eb4844cd72a0b5a16cf36fe30183ce84f/research/tensor_geometry/arith_tensor_01/THEOREM.md)
   still obstructs a finite dimension bound from a low cutoff
   with infinitely many levels. Any gravitational application
   requires a justified physical cost operator and spectral
   correspondence. A rounded bosonic spectrum, an assigned
   excitation cost, thermodynamic work and hardware time have
   distinct meanings.

## Formal scope

Lean 4.35.0 compiled the 24 declarations with the mathlib revision
in [PINS.json](PINS.json). Each printed list contains exactly
`propext`, `Classical.choice`, `Quot.sound`.
No operator statement is installed as a Lean axiom.

| Declarations | Checked arithmetic |
|---|---|
| `peel`, `lastStop`, `tieValue`, `thresholdDual` | Threshold step, termination inequality, tie algebra and normalization |
| `inclusionSum`, `krausMass`, `branchSum` | Inclusion totals, one-label completeness and branch summation given the inclusion equations |
| `weightedOverlap`, `assignmentAverage`, `commonWitness` | Finite weighted quadratic dual, averaging and herald-aware price from the block hypotheses |
| `passiveSwap`, `passivePrefix`, `allocationCap` | Cost ordering, prefix comparison and density fill given the separating threshold |
| `detMix`, `concavePair`, `flatFilter` | Scalar variance, two-term square-root averaging and qubit inversion identity |
| `reverseLine`, `forwardLine`, `prechoice`, `feedbackGap`, `portfolioFee` | Both prehistory bounds and the strict rational score comparisons |
| `weightedTail`, `tailScale`, `seedLine` | Weighted two-eigenvalue inequality, fee scaling and interpolation in the seed weight |

In particular the Schmidt and Gram decompositions, filter realization,
trace norm identity, decomposition into assignments, complete
instrument interpretation, semialgebraic recursion, convex separation,
Bernstein certificate checker and compiler semantics are outside
this kernel-checked subset. The printed axioms alone would not
establish any of those facts.

## Computation

- The hard numerical dual directly imposes every size-$d$ subset
  inequality and minimizes $\sum_i\lambda_i^2/z_i$ by SLSQP,
  with no threshold initialization. The comparison tolerance
  is $2\cdot10^{-8}$. The separate rational verifier for forward
  prices consumes the stored witnesses without invoking SciPy.
  Solver convergence messages are never used as lower certificates.
  The eight named brackets must be narrower than $2\cdot10^{-10}$,
  the 30 seeded extra brackets narrower than $10^{-6}$.
- Matrix experiments use complex128. The default norm-entry tolerance
  for equality is $3\cdot10^{-11}$. Explicit eigenvalue, rank and
  positive-slack tolerances in the tests range from $10^{-12}$ to
  $10^{-8}$. These are numerical checks. The feedback and ordered
  inequalities in the receipt use integer or rational comparisons.
  Floating diagnostics are rounded. The replay compares the complete
  receipt byte for byte in the recorded environment.
- Python 3.12.10, NumPy 2.5.4 and SciPy 1.18.1. Numerical worker
  pools and Lean use one worker. Lean uses a 2400 MiB allocation
  limit. A measured successful compile took 28.45 seconds wall
  and 26.98 CPU seconds with sampled peak working set 1,065.49 MiB.
  The TGB replay took 8.70 seconds wall and 8.08 CPU seconds with
  sampled peak 93.29 MiB. Samples are per process and exclude OS cache accounting. Runs were serialized. No GPU,
  QPU, Colab or training job was used.
