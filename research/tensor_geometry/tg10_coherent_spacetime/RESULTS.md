# TGB-10 CPU results

## Baseline

Before adding this study we ran the unmodified
[TGB-09 preflight](../tg09_depth_preflight/README.md) on
`68a91dbe7fef94e46beed1525c46254145779a12` with `--stream`.
The 12 TGB-08 and 12 TGB-09 tests passed. All 20 comparison rows
reproduced. Four independent stream checks covered 83,849,132
arithmetic gates. The pinned audit SHA-256 is
`214703a73b6b0c9f8d8538b03d23eebf7e53e3e920a2ee81b5a8b769cafe78b4`.
All six hosted jobs at that commit had succeeded.

Under a reservation of all 120 logical wires from beginning to end,
the minimum-width order-17 schedule gives the following products.

| Schedule | T-depth | Unit depth | Reserved wire-ticks |
| --- | ---: | ---: | ---: |
| Original, block barriers | 5,099,194 | 13,814,764 | 1,657,771,680 |
| Parity lowering, relaxed | 3,332,691 | 14,033,444 | 1,684,013,280 |

The T-depth improvement coexists with a larger reservation. Neither
product proves a lower bound on live volume. Applying a protected-memory
theorem here would need a task requiring reference correlations and
evidence that its cuts, timing and allowed recomputation match the model.

## Synthetic graph certificates

Inputs are given as (width, ticks, scratch) in vertex order, starting
at zero. A parent is a prerequisite for either direction of a toggle.

* Path with immediate predecessors uses (1,3,2), (4,1,0), (2,2,2),
  (1,4,2), (4,5,1), (1,3,2).
* Fork uses (4,2,0), (2,3,1), (1,5,0), (3,1,1), (2,4,0).
  Its edges are 0→1, 0→2, 1→3, 2→3, 3→4.

| Workload alone | Mandatory peak / volume bounds | Minimum peak | Volume at minimum peak | Best at cap 12 | Store-all peak / volume |
| --- | ---: | ---: | ---: | ---: | ---: |
| Path | 8 / 203 | 9 | 361 | 291 | 15 / 377 |
| Fork | 7 / 164 | 8 | 228 | 228 | 12 / 258 |

At cap 12 the path graph and a protected tensor compete for space.
The following rows exclude the endpoints. Each duration includes a
one-tick visit. All four strategies keep the protected code locally.

| Held qubits | Projector pass | Duration | Graph data | Scratch | Protected | Total |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 0 | 1/8 | 39 | 233 | 58 | 0 | 291 |
| 1 | 1/4 | 39 | 233 | 58 | 39 | 330 |
| 2 | 1/2 | 45 | 226 | 70 | 90 | 386 |
| 3 | 1 | 53 | 275 | 86 | 159 | 520 |

With error 1/8 the path optimum mixes widths 2 and 3 with probabilities
1/4 and 3/4. A device charging one layer each for high-bit measurement,
reset and restoration spends nine additional qubit-ticks on a compressed
branch. Within this charged family the optimizer switches to widths 0
and 3 with probabilities 1/7 and 6/7. This policy uses a three-bit
measurement on one in seven trials on average. Its nine possible records
carry about 1.02 bits of entropy jointly, with 3/7 bit left conditionally
on the route. The theorem gives the exact entropy expression. Each run
also erases the route record. The worst-case volume stays at 520.

| Workload | TV allowed | Exact interior | Charged strategy family optimum |
| --- | ---: | ---: | ---: |
| Path | 0 | 520 | 520 |
| Path | 1/8 | 973/2 | 3420/7 |
| Path | 1/2 | 386 | 2760/7 |
| Path | 7/8 | 291 | 300 |
| Fork | 0 | 333 | 333 |
| Fork | 1/8 | 318 | 2235/7 |
| Fork | 1/2 | 273 | 1947/7 |
| Fork | 7/8 | 228 | 237 |

For an arbitrary implementation satisfying the same typed workload and
nonnegative extra charges, the interior column is a lower bound. The
right column gives a realizable upper bound when the stipulated parallel
operations and external tester are available.

### Constructive paths

For vertex index i use width 1 + (i mod 4), ticks 1 + (3i mod 5),
scratch i mod 2. The recursive bridge saves peak space but increases
total volume on all three tested sizes. No large-instance optimality
is assumed.

| Vertices | Mandatory volume bound | Store-all peak / volume | Recursive peak / volume |
| ---: | ---: | ---: | ---: |
| 8 | 248 | 21 / 494 | 14 / 1,204 |
| 64 | 2,118 | 161 / 31,408 | 26 / 70,616 |
| 256 | 8,422 | 641 / 491,650 | 34 / 849,916 |

## Cut and composition checks

* The flat rank-eight source at dimension four attains 1/2 projector
  pass. For the spectrum (1/2,1/4,1/4) and dimension two, the
  marginal-preserving optimum lies strictly between 0.72855 and 0.72856.
  For the concentrated spectrum (99/100, seven copies of 1/700), the
  same dimension gives the square of 99/100 + sqrt(1/70000). The
  exact threshold comparison fails at the free truncation target 347/350.
* On the flat rank-three source, use rank-two projectors perpendicular
  to the three coordinate axes or to the four lines (1, ±1, ±1).
  Each Kraus operator is the projector times the square root of a common
  weight, respectively 1/2 or 3/8. The normalized line projectors sum to
  I or 4I/3 by sign cancellation, hence both instruments are complete.
  All six pairs in the second set fail to commute because their normals
  are neither orthogonal nor parallel. The first set commutes.
  Each branch has probability proportional to its trace and contributes
  its weight times 4/9 to the projector test. Both reach 2/3, with
  uniform label entropies log2(3) and two bits respectively.
* For five equiprobable classical letters the minimum TV for (labels,
  code dimension) equal to (1,2), (2,2), (5,1) is 3/5, 1/5, 0.
  Deterministic enumeration provides witnesses. The trace bound covers
  arbitrary quantum encoders in this problem.
* Joint Z outcomes fail to distinguish opposite Bell phases from
  dephasing. A random X/Z agreement test forces expected width at
  least 1/2 at error 1/8 by the fidelity conversion and flat chord.
  Equal mixing of intact and dephased pairs attains it. The restricted
  atom LP reproduces this value.
* For the trusted fair flag and two alternative delays, a joint TV
  budget of 1/8 costs 5/4 in expectation. Separate valid lower bounds
  sum to one. Conversely charging half the error to each of two
  consecutive windows would rule out an explicit valid protocol.

## Reading and checking the receipts

[receipts.json](results/receipts.json) uses rational strings for
fractions. An entropy pair stores log2(argument) divided by denominator.
Each graph label array indexes the live vertex mask with bit n marking
a completed visit. A null entry is outside the certified reachable set.
Walk lists omit the starting zero. Reconstruct legal transitions,
check closure and the distance inequalities, then add the witness
costs. Each frontier lists its probabilities in increasing width order
and the slope and intercept of its supporting line.

The numerical search uses SciPy HiGHS. The stored graph optima have
integer shortest-path certificates. The binary frontiers are independently
recovered by enumerating singletons and pairs with rational arithmetic.
The flag LP has explicit potentials and achieving probabilities.
A second Bellman-Ford computation checks 80 small graph/capacity/code
combinations, including infeasibility. Floating-point atom searches
with a supplied finite dictionary can miss better states or encounter
rank ambiguity. Their outputs alone certify no global optimum. The
test suite also corrupts certificates to check rejection.
