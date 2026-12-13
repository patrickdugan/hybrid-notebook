# Running and pricing the controller

[compile_at04.py](compile_at04.py) emits JSON. Pass a rational target
between zero and one, a tariff of benchmark, calendar or distance,
and an optional nonnegative charge per instrument round. With the
matrices option the output includes two-level unitaries in time
order, with complex numbers stored as real and imaginary pairs.
[TGB.json](TGB.json) contains six example outputs without floating
gate entries. The exact program uses the fractions, permutations
and analytic Fourier phases in [the circuit proof](DIRECTION.md).
The matrices implement a numerical replay. The small certified
margin assumes exact ideal gates.

## State and instructions

The input arrives once. Use two rails per qutrit with logical words
00, 01, 10 in that order. The reference is never a workspace.
Choose the shared classical coin before arrival. For the default
target the adaptive policy has weight one. At lower targets mix it
with classical label measurement and reconstruction, using its
verified fidelity floor for interpolation. Below purity use just
reconstruction. At targets above the floor mix with a perfect
uniform reverse seed and the three cyclic shifts, each with three
Fourier outcomes. The shared coin has no traffic or depth charge.
Any required distribution of fresh shared randomness would be extra.

* Classical mode measures two input bits, announces them and maps a
  fresh zero output to the label in one reserved swap slot.
* Adaptive mode rotates an ancilla only on label zero. The squared
  sine is $k/\lambda_0$. Read the ancilla and announce skip or
  continue. On skip discard the known label zero and output zero.
  On continue run the reverse routine. Perfect mode runs the reverse
  routine directly, omitting the filter and its message.
* In that routine rotate a fresh qutrit in planes 01 and 12 with
  squared sines $1-p_0$ and $p_2/(1-p_0)$. Use two parallel-register
  bit copies by CX, scheduled serially. Send the two-rail half to
  Alice in one ternary slot. The Hamiltonian is on the logical
  ternary alphabet. No fourth transmitted level is available.
* On Alice's four rails, the first nonzero rows are the measurement
  bras, ordered by stored branch then phase. The nine input columns
  have indices $4i+j$ for $i,j=0,1,2$. Eliminate them with complex
  Givens rotations, pivoting on those indices and including the seven
  unused words in the row order. Reverse the adjoints to synthesize
  the isometry on those columns. Reserve $15+14+\cdots+7=99$
  two-level slots. The completed unitary is checked on the entire
  register. The nine-column action determines all ideal outcomes.
* Measure four bits and announce them. The decoder gives the flag,
  correction index and phase. Bob undoes the permutation in at most
  two swaps and corrects the two nontrivial diagonal phases. Reserve
  four slots including identities. Unused words have probability
  zero in the ideal model. They are flagged invalid with identity
  correction and no retry. Keep the flag after release. A forced
  rejection in the matrix test checks that valid plus invalid
  reference reductions still sum to the original density, while
  the accepted part alone is not proportional to it.

The outputs retain coherence according to the actual Kraus channel.
The benchmark optimizes entanglement fidelity for the specified
source. Perfect identity for all inputs is supplied by the uniform
seed mode. It is not a property of the partially filtered mode.

## Physical ledger

The extension runs the pinned TGB-18 solver, Pareto insertion,
dominance and scalar-product code via [tgb_replay.py](tgb_replay.py).
It checks the original 216 schedules including the separate trusted
test and the ten surviving vectors against the AT-03 receipt.
Each new branch builds route labels and combines them with reach
weights. An independent calculation uses closed resource formulas,
a tick sweep and all route combinations. Dominance pruning applies
to labels of the *same controller* with equivalent released states.
Optimal route selection within this small family is separate from
the global quantum converse.

The first five coordinates are gates, CX, live qubit-ticks, elapsed
ticks and rail-distance. Next come entry excitation, integrated
flight excitation, classical bits, measured bits, maximally
entangled pair services and hub orders. The last three are use
fees, instrument rounds and classical messages. Each event records
duration, coherent occupancy and incremental charges. The calendar
uses setup one plus initialization two, measurement two, reset one,
and three ticks per classical announcement. A CX or ideal two-level
operation on up to four local rails reserves three ticks. These are
synthetic primitives. Slots are charged even for identity corrections.
Initialization finishes before those rails are counted live. Reset
occurs after coherence is released. Memory occupies live rails even
during classical waits. Delivery ends after correction. There is no
hub, entanglement stockpile or quantum channel in the timing of
announcements.

For a flight of distance $D$, delay $t$ and entry expectation $e$,
charge $2D,e,te,3/4$ for a reverse qutrit, in separate coordinates.
The route choices are $(D,t)=(3,3),(4,2)$. A forward binary competitor
uses one rail and pays $1/2$ per use in addition to its excitation.
Only entry excitation is integrated over flight, at fixed levels.
The service counter for a maximally entangled resource is an
incremental charge. The nonuniform seed pays all its preparation
and transmission costs. Neither model estimates thermodynamic work.

| Path | Gates | CX | Live | Ticks | Bits / measured | Rounds / messages |
|---|---:|---:|---:|---:|---:|---:|
| Classical | 1 | 0 | 10 | 12 | 2 / 2 | 1 / 1 |
| Skip | 1 | 0 | 23 | 15 | 1 / 1 | 1 / 1 |
| Continue | 108 | 2 | $1933+6t$ | $342+t$ | 5 / 5 | 2 / 2 |
| Perfect | 107 | 2 | $1904+6t$ | $330+t$ | 4 / 4 | 1 / 1 |

These are branch charges. The default short-distance route averages
306.26943424854 ticks and 1.882634649238 rounds. A tariff with zero
coefficients still produces every coordinate.

### Destructive external test

A separate trusted station can prepare the source with two rotations
and two CX gates, isolate the two reference rails for delivery,
return the output on a dedicated distance-three, delay-three reverse
slot, undo the preparation, measure four bits and report the all-zero
test. A failed validity flag always rejects. No delivery operation
uses the trusted apparatus. This test consumes the output.

For delivery latency $T$ the increment is 36 ticks and $116+2T$
live qubit-ticks. Holding the reference overlaps delivery. Add eight
gates including four CX, distance six, fee $3/4$, four measurements,
one bit, one instrument round and one message. The ideal output has
the original populations in aggregate. Entry on the return is zero
on skip and $(7/20)/(1-k)$ on continue. Classical and perfect modes
average $7/20$ each. Thus mean return entry is $7/20$, with integrated
charge $21/20$. Test-inclusive costs are quoted separately. Another
protocol can change the return populations and delivery duration.

## Global guarantee under nonnegative rates

Let $P$ denote delivery cost at the emitted prices $r$, $C$ the
benchmark cost and $\gamma$ the minimum of

$$
r_{\rm entry}+2r_{\rm flight},\quad
r_{\rm fees}+3r_{\rm distance}/(1/2),\quad
r_{\rm fees}+6r_{\rm distance}/(3/4).
$$

Each permitted flight has delay at least two and distance at least
three per rail. Therefore $P\ge\gamma C$ for any competitor with
the same ports and no bypass. Other nonnegative charges can be
dropped. The compiler takes the strongest at the target among
$C\ge0$, $C\ge f-19/50$, $C\ge2f-1$ and the new direction-aware
bound. For the chosen line $C\ge af-u$ it returns

$$
\text{cost improvement}\le P_{\rm out}-\gamma(af_*-u),
\qquad
\text{score improvement}\le
\gamma u-\big(\gamma a f_{\rm floor}-P_{\rm out}\big).
$$

The score is $\gamma af-P$. The first comparison requires competitors
to attain the target. The second compares all protocols on that
scalar objective. Neither asserts optimal paid gate synthesis or
optimality including the trusted test.

For an extra price $\eta$ per local instrument round on top of the
benchmark, the unpriced converse still applies. If $M(\eta)$ is
the priced minimum-cost infimum, then

$$
0\le M(\eta)-M(0)\le
3.073089688427\cdot10^{-12}+1.882634649238\,\eta.
$$

The analogous scalar loss has constant below $2.007\cdot10^{-12}$.
For each fixed problem with a finite feasible tree, convergence as
$\eta$ decreases to zero follows by testing any finite near-optimal
tree. The displayed affine estimate retains its certification error
at zero. There is no asserted universal rate or stopping theorem for
arbitrary unpriced classical depth. For example, a scalar task with
unit reward only after $n$ compulsory free transitions loses that
reward at price $1/n$ per transition, even with free abort.
