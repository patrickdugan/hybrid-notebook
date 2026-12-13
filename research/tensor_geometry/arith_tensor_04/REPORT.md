# ARITH-TENSOR-04 results

## Price at fidelity 0.9

For source weights $(1/2,3/10,1/5)$, a reusable forward binary port
of gap one with fee $1/2$, and a reusable reverse ternary port of
levels $(0,1/2,1)$ with fee $3/4$, the **minimum-cost infimum** is
between **0.949181111052721** and **0.949181111055794089688427**.
This replaces the starting interval $[4/5,65/62]$. The certified
width is $3.073089688427$ trillionths. The proof covers every finite
adaptive tree with free classical communication, including protocols
with more paid sends than the proposed circuit.

Alice filters the input without touching its reference. With
probability 0.117365350762 Bob can output zero immediately. Otherwise
he sends half of a nonuniform entangled qutrit. A 15-outcome
measurement and classical corrections finish the transfer. The
circuit is complete on the input support and retains the full
reference marginal. Its all-run fidelity exceeds 0.900000000000533.
A rejection test separately retains invalid mass. There is no
postselection or retry.

The new [direction-aware witness](DIRECTION.md) prices each reference
label against one common nested sequence of Bob subspaces. The
subspaces can be transported through every Bob instrument. After a
reverse send the witness depends on the retained Schmidt spectrum.
The exact [cover](COVER.json) checks all spectra on 208 triangles
using 9,360 positive Bernstein coefficients. A second send already
pays enough to switch to a linear witness valid for all later moves.
For $1.99960763207774 f-C$, competing protocols can improve the
circuit by at most $2.007\cdot10^{-12}$. The proof is analytical
with independently replayable rational inequalities. No claim of
exact equality of the interval endpoints is made.

## Stopping and feasibility

The [audit](STOP.md) obtains the sharp abstract scalar loss
$A(1-\delta/A)^{K+1}$ for reward ceiling $A>\delta$, zero otherwise.
Strict feasibility and a cost lower bound $L$ give a common compact
multiplier region for exact resource ceilings and the same loss bound
on the constrained infimum. For a strict perfect protocol costing
$5/4$, fidelity margin $1/10$ and minimum toll $1/2$, the counts for
cost tolerance $1/1000$ are

| Lower bound | Reward ceiling | Earlier sufficient cap | Improved cap |
|---|---:|---:|---:|
| 0 | 12.5 | 255 | 231 |
| 0.52 | 7.3 | 138 | 125 |
| 0.8 | 4.5 | 79 | 71 |
| 0.949181111052721 | 3.00818888947279 | 49 | 44 |

Changing the skip mass to 0.117364 gives a strict circuit with
margin greater than $7.2644\cdot10^{-7}$ and reward ceiling rounded
up to 1.99962, sufficient for cap 26. The direct interval already
proves **one send suffices** for this tolerance. Without a send the
ceiling is $19/50$, below the target. The generic cutoffs bound
charged actions only. A perfect-fidelity example and a zero-ceiling
duality gap specify limits of the theorem. A separate two-ceiling
quantum menu has matching exact price $16/25$.

## Other controls

[The matrix study](MATRIX.md) proves pinching for complex positive
filters and gives a general allocation program for a single reverse
slot matching source rank. Of 351 fixed slope and offset pairs,
285 are feasible. The strongest grid price lower bound is about
0.826004036373. Even the best direction-insensitive argument of
this kind cannot exceed $143/155$. The ordered witness resolves
this obstruction for the present menu. Completeness for general
repeated mixed directions is open.

| Flat rank | Slope | Attained fidelity, rounded | Entry, rounded | Fees | Scalar gap |
|---:|---:|---:|---:|---:|---:|
| 3 | 108/25 | 0.996810 | 0.306220 | 2 | 0 |
| 4 | 336/97 | 0.989588 | 0.427850 | 2 | 0 |
| 5 | 1260/331 | 0.974699 | 0.710333 | 2 | 0 |
| 6 | 7560/1907 | 0.968953 | 0.841261 | 2 | 0 |

The forward and ordered qubit comparisons preserve their original
prices. The feedback fixture at mean forward use $1/2$ costs
0.042 in entry and reaches 0.957659855956… against a preselected
ceiling below 0.953887. Replacing the cap by a fee of 0.22 per
forward use changes the price to 0.152. [TGB.json](TGB.json)
records both and the ordered frontier at its own threshold.

## Compiler guarantees

[The TGB calendar](CALENDAR.md) separates use fees, entry energy,
integrated flight energy, gates, memory, time and classical traffic.
The table gives outward bounds for delivery at the same target.
The destructive reference test is an optional separate ledger.

| Tariff | Distance / delay | Cost at most | Global cost floor | Possible saving at most |
|---|---|---:|---:|---:|
| Entry and fees | 3 / 3 | 0.949181111056 | 0.949181111052 | 0.000000000003074 |
| Plus 0.001 per instrument round | 3 / 3 | 0.951063745706 | 0.949181111052 | 0.001882635 |
| Calendar | 4 / 2 | 0.980107151402 | 0.949579767119 | 0.030527385 |
| Higher distance rate | 3 / 3 | 1.141429774874 | 0.968164733273 | 0.173265042 |

The first row uses the exact endpoints above before rounding.
The wider calendar intervals come from dropping optional costs in
the global lower bound. Route minima are checked for the emitted
policy. An optimal physical gate calendar, universal convergence
rate for free rounds, noisy implementation, arbitrary infinite-round
closures and a gravitational energy law remain outside the results.

## Verification ledger

* [Lean](Stopping.lean) checks 27 scalar theorems, including induction
  for a relation on finite tree values and the constrained transfer
  conditional on the stated support assumptions. [Axioms](AXIOMS.txt)
  are propext, Classical.choice and Quot.sound only. Convex separation,
  translation from physical instruments, network and matrix proofs
  are analytical. The numeric certificate is checked in Python.
* [Exact replay](replay.py) includes 15 starting and 13 new tests,
  840 additional capped comparisons, 60 sharp examples, deliberate
  certificate corruption, and independent evaluation of the 9,360
  polynomial consistency checks. See [receipts](RECEIPT.json).
* Numerical checks cover 80 complex filters including 75 noncommuting
  cases, 320 spectral prefixes, 240 ordered projection tests,
  24 two-way trees with 48 transmissions and per-send residual 0.01,
  all corrected qutrit maps, forced rejection and mixed-rank channels.
  Finite samples are diagnostics. The continuous bounds use proofs.
* The pinned TGB solver replays 216 schedules and ten nondominated
  original vectors before comparing six new controllers. All work
  uses local CPU computation with serial jobs and single-thread
  numerical libraries. Sampled standalone peaks were about 1,068 MiB
  for Lean and 146 MiB for the TGB replay. No GPU, QPU, Colab, paid
  backend or change to training workloads was used.
