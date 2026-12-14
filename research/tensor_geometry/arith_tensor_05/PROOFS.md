# Kernel ledger and remaining boundaries

All 56 local theorems and the 27 [parent declarations](../arith_tensor_04/Stopping.lean)
were compiled with Lean 4.35.0 and the [pinned mathlib](PINS.json).
[The local log](AXIOMS.txt) and [parent log](../arith_tensor_04/AXIOMS.txt)
report `propext`, `Classical.choice` and `Quot.sound` for every theorem.
[kernel.py](kernel.py) builds dependencies serially in a temporary directory,
rejects proof placeholders, compares the names and checks every compiler
line. The standard-library-only pass checks the stored log without invoking
the kernel. A declaration name below refers to namespace `AT05`.

## Finite matrix arguments

| File | Statements and assumptions |
|---|---|
| [Operators](Operators.lean) | `pullback` proves positivity of a compression difference given a projection and the image identity. `reverseFlag` and `localFlag` sum these inequalities, the latter for a complete family. `reverseTail` charges excited mass by complementing the ground Gram matrix. `combine` sums nonnegative layers subject to a budget. `inverseTangent` and `midpoint` prove inverse square completion and the inverse midpoint inequality given two-sided inverses and self-adjointness. |
| [Layers](Layers.lean) | `flags` constructs an orthonormal basis triangularizing a reordered family of possibly dependent images. It uses mathlib Gram–Schmidt after dimension padding. `maskH`, `maskI` and `threshold` prove the threshold projector identities from triangularity, monotonicity and caps. `layers` computes each minimum-price entry. `cancellation` removes the off-diagonal old-price terms by Gram completeness. `restore` recovers the output diagonal. `finitePrices` constructs simultaneous finite real thresholds. `reverseStep` and `cappedStep` prove the positive matrix budget, the latter without a supplied expansion. Zero fees and energies and separate output coordinates give the local Kraus step. `traceOrder` pairs with a rectangular positive factor. `forwardStep` proves the forward inequality for nonnegative product diagonals. `telescope` inducts over finite lists of subhistories from terminal and single-step inequalities, with subnormalized charges. History labels may include their path to distinguish continuations. |
| [Terminal](Terminal.lean) | `assignment` imports mathlib Birkhoff decomposition then proves the weighted bound. `compressSlots` enumerates a subset in order, moving each selected slot left. `rectangular` derives the terminal bound given a doubly stochastic change-of-basis matrix, antitone reciprocals, a size-$k$ support per permutation and injection tests. For padded rows the support consists of positions assigned to actual labels. For padded columns use the actual positions. `kyFan` compares a fractional rank-$k$ diagonal with a spectral prefix by an anchor between the two parts. |
| [Pinching](Pinching.lean) | `signStep` adds one sign conjugation, and `diagonalEnd` identifies the fully averaged matrix. `inversePinch` proves the diagonal inverse inequality directly from the supporting square. `spectralPrefix` applies this to every subset of a given size, using a supplied doubly stochastic eigenbasis expansion of the weighted inverse. The sorted spectrum only needs the separating anchor. This covers repeated eigenvalues. |
| [Overlap](Overlap.lean) | `complexOverlap` combines the norm triangle inequality and the parent weighted Cauchy theorem. `kyFanOrder` proves monotonicity for the variational supremum over isometries. `quadratic` handles the singular two-by-two Schur test for real scalar components. |
| [Cover](Cover.lean) | `grouped` collects equal monomials. `equalWeights` proves equal products for equal multisets. `expand4` factors four indexed sums. `quartic` proves the three-denominator inequality for all real barycentric weights from nonnegative coefficient groups and positive averaged denominators. `seedTriangle` puts sorted seeds in the initial triangle and `children` gives the four midpoint cases. `determinant` extends the binary extremal determinant inequality to every smaller squared off-diagonal norm, given the two scalar nonnegativity conditions. |
| [Release](Release.lean) | `unchanged` proves the subset loss from population domination, row margins and the product overlap bound. `optionalCorrection` turns it into an average decoder charge. `shortStage` bounds the one-layer shortfall from the sector probability inequality. |

A matrix inequality in these files means positive semidefiniteness of
the difference. For the sign procedure sum the cases of `signStep` over
successively inserted coordinates. For the spectral test one can directly
use `inversePinch` with $d_i=1/W_{ii}$ and the diagonal expansion of
$\sqrt\rho W^{-1}\sqrt\rho$. Apply `spectralPrefix` to the largest
$\lambda_i d_i$ at each size. The parent `Stop.nestedGaps` sums
nonnegative multiples of prefix inequalities.

The connection to physical Hilbert spaces still needs the analytical
facts that a complete instrument has the required coordinate sums,
a common minimizing frame can be transported across the given branch,
and diagonalizing the weighted inverse supplies the stated expansion.
The matrix flags, budget inequalities and telescoping induction are
proved separately. No single kernel theorem consumes a circuit and
returns a bound. The operator block estimate for the binary transition,
the conversion of observed timing to compulsory charges, and the
circuit identities remain analytical. Exact code verifies each
specific list of rational coefficients, triangle coverage and
table entry. It does not generate a Lean proof of a JSON file.

## Simultaneous constraints and stopping

Use a distinguished coordinate $c$ for cost minus the capped feasible
infimum $M_k$. Other coordinates are target minus fidelity and expected
resource use minus its ceiling. Work on any finite index type.
Free initial mixing makes the attainable set convex. Strict feasibility
means one attainable vector strictly negative on **all** coordinates
other than cost. Neither closedness nor an attaining tree is assumed.

* [Separation](Separation.lean) proves `slater` by applying mathlib's
  geometric Hahn–Banach theorem to the strict negative orthant.
  It proves nonnegativity, strict positivity of the cost coefficient,
  normalization and support on the closure. `dual` gives attained
  dual support at the true infimum and no improvement from closure.
  `repair` exhibits the single mixing probability $b/(s+b)$ correcting
  simultaneous violations bounded by $b$ with strict slack $s$.
  `commonBound` gives $\sum_j w_j s_j\le C-L$ from one strict vector
  of cost $C$ and a valid lower bound $L$. `compactMultipliers`
  proves compactness of this simplex on the non-cost coordinates.
* [History](History.lean) represents finite conditional histories with
  zero-reward abort, bounded reward, binary observations, nonnegative
  local charges and sends costing at least $d$. Charge a multi-outcome
  action before a binary refinement of its dephased result. Normalize
  all continuation probabilities at positive reach. Drop zero-reach
  histories. `keepScore` and `keepDepth` implement optional abort.
  `cutDepth` bounds the number of sends of the **constructed** pruning.
  `historyPair` derives the parent inductive relation, including the
  zero-remaining-depth case. `truncate` invokes `Stop.pairBound`.
  `historyTransfer` uses an admissible class closed under that pruning
  with capped support and weak duality.
* [Constrained](Constrained.lean) proves `cappedPrice` without assuming
  capped supporting prices. It finds a single supporting price in the
  common simplex, applies the constructed history cut and bounds
  $M_k-C(x)$ for **each** feasible full competitor $x$ by
  $A(1-d/A)^{k+1}$ for $0< A$, $0\le d\le A$. Its encoding hypothesis
  requires a scalar history scoring a constant minus the weighted
  violations and a capped attainable vector realizing the pruned
  score. The estimate itself is proved from those identities.
  `zeroCeiling` eliminates all positive-consumption successes from a
  feasible finite mixture. `noSupport` uses the unbounded menu
  $q=1/n$ to rule out a positive dual price. `perfectLimit` checks
  unit expected cost and the shortfall when missing a rare event.

For the encoding, at each decision use conditional expected immediate
cost plus the nonnegative resource tolls. At a leaf use
$w_f$ times its conditional fidelity, including zero on rejection.
The constant is $M_k-w_f f_*+\sum_j w_j b_j$ for resource ceilings
$b_j$ and target $f_*$. Subtracting the weighted shifted coordinates
gives exactly that scalar score. A public free abort can replace a
subtree with a flagged failure, summing its original reference marginal
by trace preservation. This realizes the pruned score in the capped
attainable set before imposing the expectation constraints. The argument
does not claim the pruned tree itself remains feasible. The common
bound gives a uniform positive $A$ bounding $w_f$. Lower a larger
immediate toll to $A$ if needed. The encoding requires flags and
abort to be permissible without extra charges at the decision in
question. This last translation from laboratory actions is analytical.

The endpoint controls are concrete. At fidelity $1/2$ and zero resource
ceiling a safe unit-cost success mixed equally with abort costs $1/2$.
Free successes consuming $1/n$ cannot help any finite feasible mixture,
but bound every finite-multiplier dual by zero. Zero prices attain zero.
For the perfect endpoint a compulsory event of probability $1/n$ needs
$n$ paid actions for success. A smaller cap misses that event even though
the loss tends to zero. See [the parent audit](../arith_tensor_04/STOP.md)
for the action menus. Neither example licenses relaxing a hard endpoint.
