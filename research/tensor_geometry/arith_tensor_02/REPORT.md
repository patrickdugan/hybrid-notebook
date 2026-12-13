# ARITH-TENSOR-02 · The imperfect-fidelity gap

**With a hard cap of $T$ independent additive transmissions, the
adaptive optimum equals the exact joint spectral price.** This is a
finite-rank result at every fidelity. Adaptive measurements, classical
feedback, changes of direction and early aborts are included. Equality
in the optimum assumes free local preparation of a known target, a
product start across the cut and no other quantum link.

**With only a mean-count cap, varying the number of sends can help.**
At flat rank 256 and fidelity $257/512$, a fair choice between skipping
and using four toy ports costs $229/128=1.7890625$. Every protocol
limited to two of those ports on each run costs at least
$4945916851/2705704096>1.8279$. Both budgets allow two sends on
average. The advantage requires no measurement feedback. At a given
mean count, an optimal classical mixture of schedules is as good as any
adaptive protocol under the stated assumptions.

[Proof](ADAPTIVE.md) · [Evidence ledger](ASSUMPTIONS.md)
· [Single-crossing audit](THEOREM.md) · [Replay](README.md)

## Why the lower bound matches

Assign the actual Schmidt masses to the lowest energies of the
virtual list of ports already used. Local measurements can increase
this quantity on a selected branch but decrease it on average.
At receipt, the joint diagonal in the old receiver eigenbasis and
the message energy basis has row sums equal to the old Schmidt
masses. Its average pair cost is exactly the old price plus the
message payment. The new Schmidt masses majorize that diagonal,
so assigning them to the sorted pair costs is no more expensive.

This one-step inequality telescopes. A scalar dual then prices the
overlap separately by terminal schedule. A coherent prefix circuit
attains the joint optimum in any fixed sequence of directions.
The result needs no assumption that the messages existed together.
The inequality applies to fixed references too, while the free
upper construction can fail. In the worked reference example the
zero-cost overlap drops from $3/4$ to $5/8$.

## Leading coefficient

For the rounded bosonic model define
$R_n=(n\ln 2/K)^{4/3}$ with $K=4(\zeta(4)/27)^{1/4}$.
For fixed all-run fidelity $0<f\le1$ and a flat rank-$2^n$ target,
the sharp limiting costs divided by $R_n$ are

| Budget | Limiting coefficient |
|---|---|
| Hard integer cap $T\ge1$ | $fT^{-1/3}$ |
| Expected count at most $T\ge f$ | $f g(T/f)$ |
| Expected count $T<f$ | Eventually infeasible |

Here $g$ interpolates $k^{-1/3}$ linearly between positive integers.
When $T/f$ is integral the second answer is $f^{4/3}T^{-1/3}$.
Otherwise the integer restriction raises the smooth entropy bound.
At perfect fidelity and integral $T$ the two answers coincide.
[Section 5](ADAPTIVE.md#5-closing-the-asymptotic-gap) proves the limit
even for random counts with no common upper cap.

The following rank-$2^{256}$ brackets at $f=3/4$ are computed with
actual shell multiplicities. Lower endpoints are rounded down and
upper endpoints up. They use a finite dual and a feasible mixture.

| Hard uses | Lower | Upper | Perfect cost, nearest 0.001 |
|---:|---:|---:|---:|
| 1 | 358.682 | 358.953 | 478.604 |
| 2 | 284.094 | 284.361 | 379.148 |
| 3 | 247.570 | 247.835 | 330.446 |
| 4 | 224.378 | 224.642 | 299.522 |

The analytic heat bound improves the safe global multiplier on
$\zeta(4)\beta^{-3}$ from $27/2$ to 6. The asymptotic multiplier
one fails at $\beta=3$. These are dimensionless toy excitation
prices. The physical gravity application remains conditional on a
suitable cost operator and spectral correspondence.

## Exact and numerical optimization

The [receipt](RECEIPT.json) gives the tuple order, squared control
amplitudes at each prefix, sender, occupied rails, actual message
means and exact scalar lower witnesses. In the fixed examples the
lower price equals the circuit cost.

| Schedule | Target | Fidelity | Minimum cost |
|---|---|---:|---:|
| One port with energies $0,0,2,5$ | Masses $(5,3,2,1,1)/12$ | 4225/5046 | 138/841 |
| Two binary messages, A then B | Flat rank 4 | 49/58 | 13/29 |
| Three binary messages, A then B then A | Flat rank 8 | 1029/1112 | 142/139 |
| Three heterogeneous messages, B then A then A | Masses $(5,4,3,2,1,1)/16$ | 1125/1216 | 69/304 |
| Two four-level toy messages with joint cutoff 2 | Flat rank 8 | 1 | 3/2 |

Heterogeneous alphabets are $(0,2,2)$, $(0,0,3)$ and $(0,1)$.
The cost contributions are $5/76,0,49/304$. The joint cutoff
leaves eight of sixteen words. At rank ten the same joint support
permits fidelity at most $4/5$.

For a separate flat rank-four binary example with mean count
$5/2$, the two- and three-use mixture attains fidelity approximately
$0.990019286$ at price $0.756515774$. The receipt fixes the exact
fidelity rationally. Its supporting count line certifies the
infimum to a gap below $10^{-20}$, covering every possible integer
count. This is a bracket at a specified point, not a closed-form
solution of every finite count problem.

- The direct matrix audit covered 24 inputs, 96 terminal histories
  and 24 forced aborts. It checked both acting shores, completeness,
  the unchanged opposite marginal, noncommutation, every averaged
  Schmidt tail, the energy ordering and final overlap. A separate
  local filter raises one conditional tail from $0.1$ to $0.5$
  with success $0.2$. Omitting the flag gives a false converse.
- The independent convex primal matched the four interior exact
  examples to absolute error below $10^{-8}$. Prefix isometries
  were propagated on both physical registers with every direction
  pattern in the tests.
- Backward induction searched 64 two-send and 16,384 three-send
  feedback policies with complex instruments. For the supporting
  objective $\alpha f-\mu$ at dual $t=1$, best scores were
  0.72191085 and 0.56498534. The analytic maximum is one in each
  case, attained by the independent prefix construction. The finite
  policy family is specified in [ASSUMPTIONS.md](ASSUMPTIONS.md).
  The proof, independently of this search, excludes an adaptive gain.

## Physical pricing

The [compiler adapter](link_tgb.py) extends the existing TGB-18
Pareto coordinates by entry excitation and flight energy-time.
It executes the pinned exact compiler and compares its schedules
against independent Cartesian enumeration. For each returned circuit
the pre-decode Gaussian-integer state on input $|00\rangle$ gives a
maximally mixed flying qubit. Every permitted output adapter is local,
so this marginal holds across all exact syntheses of the same physical
Bell preparation. At unit binary gap, $\mu=1/2$ and integrated
cost is $h/2$ for flight duration $h$. There is a single link per route
distance. Thus dominance for a fixed route is preserved. No discarded
route disappears from this two-route comparison because the faster
route has larger distance for the same words.

Use prices $(1,1,1,1,5,2,z)$ in order of gates, CX, live qubit-ticks,
elapsed ticks, qubit-distance, excitation and integrated excitation.
The [original-label comparison](COMPILER.json) enumerated 2,288,382
short and 2,225,894 tradeoff label pairs before route choice.

| Fixture | $z$ | Gates / CX | Live / elapsed | Distance / delay | Score |
|---|---:|---:|---:|---:|---:|
| Short | 0 | 3 / 2 | 23 / 16 | 3 / 3 | 60 |
| Short | 6 | 3 / 2 | 21 / 15 | 4 / 2 | 68 |
| Tradeoff | 0 | 9 / 2 | 29 / 19 | 3 / 3 | 75 |
| Tradeoff | 6 | 9 / 2 | 27 / 18 | 4 / 2 | 83 |

Charging energy-time changes which path wins. Separately, the
TGB-18 split adder's base ledger is reproduced at its original
six prices. If every Bell service includes one flying half for
10,000 ns at mean cost $1/2$, appending prices 2 and 1 charges
$5001$ per Bell pair. The optimized row has 158 such calls and
its score rises from 117,244,440 to 118,034,598. This is a
conditional repricing of its supplied ledger. The service internals
are a modeling choice and the original adder was not resynthesized.

**Packet calendars.** The second optimizer uses actual toy lists
$(0,1)$, $(0,1,2,2)$ and $(0,1,2,2,3,3,3,3)$ on one, two or three
rails. The last list selects four labels in the degenerate third
shell. Each packet is a single composite port. Prepare $b$ Bell pairs
locally with one H layer and one CX layer. All $2b$ wires become
live after setup and initialization at tick 3. Send after the common
barrier at tick 7. The single link serializes packets and offers the
same distance/delay options $(3,3)$ and $(4,2)$. Ideal identification
of binary words with the declared port levels is part of this model.
Hold all wires until two ticks of common readout finish, then reset
for one tick. This contract forbids bypass and overlaps no flights.
The H and CX counts are each $b$. For total flight duration $D$,
live volume is $2b(6+D)$ and elapsed time is $10+D$ without waits.
Any positive delay weakly increases every cost and strictly increases
the timed objective. This proves no idle time is needed, independently
of enumerating zero- and one-tick waits.

The DP and direct event sweep agreed on 2,384 priced schedules.
For four bits, zero energy prices select widths 1 and 3 at score
180 and excitation $21/8$. With entry price 120 and zero flight
price, four one-bit packets win at score 462 and excitation 2.
With entry price zero and flight price 6, two two-bit packets win
at score 216. These are minima in this packet calendar only.

## Limits and verification

The positive summable arithmetic Hamiltonian retains infinitely
many orthogonal states below every positive cutoff. Taking multiples
of a finite LCM makes all remaining penalties as small as desired.
The receipt includes 64 witnesses at a common step. Unrestricted
binary sends make perfect flat rank $2^n$ at cost $n/2$ while a
single unit-spaced oscillator costs $(2^n-1)/2$. A free shared Bell
pair or free nonlocal CX eliminates the message requirement for a
Bell target. Instantaneous transmission retains entry cost $1/2$
but has zero flight energy-time. Neither spectral price nor the
packet ledger imposes a universal hardware runtime.

All six preparation hashes matched, the eight original tests and
original byte replay passed, and the new suite adds 18 tests.
Lean 4.35.0 checked 13 scalar declarations with standard dependencies.
The complete network theorem is a mathematical proof. The compiler
and its original inputs are hash-pinned in the reproducibility bundle.
The CPU campaign started at about 14:19 UTC on 2026-12-13. One
observed Lean run took 20.23 seconds wall, 19.94 CPU seconds and
1,046 MiB sampled peak working set. The compiler comparison took
32.7 seconds wall, 28.66 CPU seconds and 113 MiB sampled peak.
The measurements refer to individual processes. Computation ran
serially with one math thread and no GPU, QPU or Colab usage.
