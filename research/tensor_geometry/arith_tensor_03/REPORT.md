# ARITH-TENSOR-03 · Transferring an unknown input

**Feedback can save energy when using a forward slot consumes a
limited resource.** With source weights $(17,3)/20$, a five-outcome
protocol uses one reverse send and requests a forward send half the
time. At cost $21/500$ its fidelity exceeds $0.95765$. Under the
same mean-use cap and price, every plan that chooses its schedule
before quantum communication stays below $0.95389$. This includes
schedules selected by measuring the unknown input. A use fee also
produces a strict separation without a count cap.

The trigger is a joint measurement on the unknown input and a
received entangled half. Four outcomes transfer coherence to Bob
with a classical correction. One outcome requires a forward qubit.
Every outcome is retained. In a hard zero-ground portfolio with
no use penalty the unused slot can simply carry the ground state.
The strict comparison depends on the cost of exercising the option.

[Five-outcome proof](DIRECTIONS.md) · [Ordered optimum](ORDERED.md)
· [Proof boundaries](ASSUMPTIONS.md) · [Replay](README.md)

## Which frontiers are exact?

| Contract | Result |
|---|---|
| Hard product dimension, any directions | Exact threshold formula with a rational subset instrument |
| Finite forward menu, any finite input rank | Exact finite convex assignment program including off-diagonal competitors |
| Single reverse port, qubit | Closed formula for every fidelity |
| One reverse qubit then optional forward qubit | Exact matching program and prehistory hull, including intermediate feedback |
| Flat input, independent mixed portfolios | Exact joint spectral price via resource preparation and actual teleportation |
| General finite adaptive tree | Exact recursive characterization with bounded state dimensions at each depth |

For the last row the price is the infimum over finite depths.
There is no practical stopping certificate here for arbitrary
mixed menus and nonflat higher-rank inputs. In particular the
reverse-first qubit program is not asserted for the opposite order.
[NETWORK.md](NETWORK.md) specifies exactly what each recursive
optimization ranges over.

## Hard dimension and forward energy

For a product bound $d$, the [threshold theorem](THEOREM.md)
survived the audit. The independent convex dual matched all 27
rank/cap trials. In 58 branches the sampling weight differed
from the actual branch probability. Complex Kraus checks used
rotated input, reference and output bases and completed the null
direction. Comparison circuits used one or three crossings, keeping
60 rejected histories. The comparison reference is bounded above
by the source marginal before normalization.

With no quantum transmission the best fidelity is the source
purity. For $(3/4,1/4)$ it is $5/8$ while free known-state
preparation reaches $3/4$. For $(4,2,1,1)/8$ and a binary port
the maximal fidelity is $(1/2+\sqrt{3/32})^2$, below the free
$3/4$. The minimum price at that endpoint is $5/12$ for unit gap.
The [new endpoint proof](FORWARD.md#exact-energy-at-maximum-dimension-limited-fidelity)
packs the largest branch masses first and attains all prefix
bounds simultaneously.

At intermediate fidelities the key reduction decomposes the optimal
purification isometry into a probability table of label assignments.
This preserves the aggregate reference marginal and cell costs.
Weighted Cauchy then checks a single diagonal Hermitian witness
against every assignment, covering noncommuting competitors.
All reported upper endpoints come from complete Kraus instruments.
The matrix replay tested seven noncommuting ensembles and 240
arbitrary complex competitors.

The table lists **rounded feasible costs**. Each exact price
lies within $2\cdot10^{-10}$ of its unrounded feasible cost.
[RECEIPT.json](RECEIPT.json) stores the full rational brackets,
assignment masses, failure residues and witnesses.

| Input weights before normalization | Available costs | All-run threshold | Feasible cost |
|---|---|---:|---:|
| 3, 1 | 0, 1 | 17/20 | 0.072799813 |
| 5, 3, 2 | 0, 1, 4 | 4/5 | 0.312707113 |
| 4, 2, 1, 1 | 0, 1, 3, 4 | 7/10 | 0.232853028 |
| 6, 4, 3, 2, 1 | 0, 0, 2, 4, 7 | 9/10 | 0.623747446 |
| 9, 5, 3, 2, 2, 1 | 0, 1, 1, 3, 3, 6 | 9/10 | 0.721903302 |
| 4, 2, 1, 1 | 0, 2 | 3/5 | 0.384783211 |
| 5, 3, 2 | 0, 1, 2 with success mass 4/5 | 7/10 | 0.223353063 |
| 4, 3, 2, 1 | Skip, paid binary or paid two-send portfolio | 4/5 | 0.977022193 |

The flagged row has conditional fidelity at least $7/8$. Its
abort marginal is not proportional to the input. The final menu
charges $1/5$ on a binary send of unit gap and $1/2$ on a portfolio
of gaps 1 and 3. An additional 30 seeded cases at ranks 2 through
6 had maximum interval width below $9.5\cdot10^{-8}$.

## Direction and resource choice

For $(a,b)$, $a\ge b>0$, define $P=a^2+b^2$.
With unit gap and $P<f\le1$, both single-use prices have the form

$$
\frac{1-\sqrt{1-(f-P)^2/K}}{2}.
$$

The forward denominator is $K=ab$. The reverse denominator is
$K=4a^2b^2$. They differ strictly for every nonflat input in
that interval. The proof filters a flat test input **after**
conditioning the prehistory and bounds the remaining entanglement
with the seed's tail. Partial teleportation saturates the bound.
The zero-cost range ends at $P$. At $f=1$ the prices are $b$
and $1/2$. Teleportation replay checked all four corrections at
30 combinations of source and seed.

Two different advantages are certified.

1. A local input measurement can outperform choosing the direction
   by an independent coin. At weights $(9,1)/10$, forward gap
   $91/18$ and reverse gap $3/2$, the normalized coherence score
   minus cost rises from at most $1/2$ to above $0.52924$.
2. Acting after receipt can beat even that larger preselection
   class, as in the opening example. The associated fee model
   charges $11/50$ for forward use in addition to gap $1/50$.
   Reverse gap is $4/5$. The [ordered program](ORDERED.md) uses
   a weighted Bob marginal whose passive price decreases on
   average under either side's local instruments. A polynomial
   certificate covers all possible prehistories. At the archived
   threshold near $0.9576696115390334$, the optimal fee-inclusive
   price is about $0.14880500951994$ with a certified interval
   width below $2\cdot10^{-15}$. This optimum permits a forward
   rate above one half. It uses the fee variant only.

For flat input the two- and three-send portfolios at gaps
$(1,3)$ and $(1,2,4)$ attain respectively
$(f,\mu)=(162/193,154/193)$ and
$(21242881/27421928,4759198/3427741)$ in every direction order.
The prefix circuit prepares a shared resource first, followed by
actual teleportation of the unknown input. For a nonflat rank-eight
product source, two forward digits and a reverse Bell pair attain
the perfect price $59/30$.

## Compiler and reproducibility

The [TGB channel comparison](CALENDAR.md) preserves the full
three-qubit identity. At distance 3 per link mixed FFR delivery
costs $59/30$ in 31 ticks and needs two classical bits. Direct
FFF costs $97/15$ in nine ticks under the fixed digit mapping.
The independent event ledger agreed on 216 paths and ten distinct
Pareto vectors. Bell service, flight energy-time, coherent memory,
latency and a separate destructive test are priced explicitly.

All 28 CPU tests passed, including rejection of altered rational
certificates. Lean 4.35.0 compiled [24 scalar declarations](Reference.lean)
with [standard axiom dependencies](AXIOMS.txt).
The full operator and network arguments remain mathematical proofs.
No accelerator or paid compute was used. Physical interpretations,
including gravity, remain conditional on a justified cost model.
