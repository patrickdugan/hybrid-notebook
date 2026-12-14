# Calendar audit and proof repair

The starting point is the [fixed-output audit](AUDIT.md) and the
[AT-06 analytical certificate](../arith_tensor_06/DELIVERY.md). This
audit uses the same ideal elementary operations, logical ternary
reverse alphabet, and finite causal trees. Probabilities always
refer to the complete run. Use $U=10^{-5}$ for local charges.
The [report](REPORT.md) separates the general traffic fallback, the
wire comparison and the two reductions below.

## Interface used in the proof

There is one untouched reference. Before communication the purified
Alice and Bob systems are product conditional on independent coins.
Stock at one site can be entangled across its own wires. A discard ends
coherent occupancy, and a fresh use needs reset and initialization.
All active operations reserve their operands until completion. All
occupancy intervals are half open. Gates occupy three ticks, bit
instruments two and reports three. Disjoint operations can overlap.
The order at a tick is completion, delivery, then new choices.
A measurement creates a dephased classical record. Hidden means that
the other controller does not learn it. It does not remove the local
instrument charge.

At a receiver's information set the next paid appointment is
predictable, including its site, type and time. A prefix is decoded
given the receiving history. The receiver cannot use silence, a
private deadline, a free change of port, or a change in an already
launched operation. Local completion of irrelevant work can be
forgotten. If a party must distinguish stopping from another requested
operation, that decision is communicated, including on stop. The
flight partner and the reference remain distinct. Both link types
can be reused. Simultaneous sends can be serialized for the cut with
the other send charged to the second-send case, without serializing
their latency.

These are operational hypotheses. For a lower bound the key
consequence is a cut before a private-dependent choice can be used.
If appointments are externally supplied by an omniscient scheduler,
or the receiving controller can choose among several ready output
ports without a priced operation, the proof does not apply.

## 1. Feasible endpoint and rejection

[intervals.py](intervals.py) fills the occupied wire ticks from
initializations, gates, measurements, flight, resets and holds.
It rejects a second reservation of an operand and an operation on a
reference wire. The schedules in [STUDY.json](STUDY.json) group
responses by *charged* length, since the intervals are identical.
The actual masks, signs, codewords, and branch prices are in
[PREPARATION.json](PREPARATION.json) and the unchanged parent
[circuits](../arith_tensor_06/RESULTS.json).

The prepared plan holds Alice's input for a tick after request
launch on skip. After reproducing that plan the audit also compiles
an immediate-disposal variant. The flag measurement on skip has
already projected Alice onto label zero. Release both Alice rails
then and reset them alongside the flag during the three-tick
request. No decision changes and no reference operation is used.
This saves two live ticks on skip and leaves elapsed time unchanged.
The `prompt` record replaces only the skip schedule and its
resource totals. The other 16 schedules remain valid. On both
tariffs a separate Huffman merge gives the same weighted path
length as the supplied reply tree. Merging the two least likely
siblings reduces any optimal binary tree to a smaller instance,
since swapping a lower probability to a deeper leaf cannot
increase its cost. This tests optimal coding for these fixed
symbols only.

Upon receiving the
decision Bob releases the four seed wires, resets them for one tick
and initializes the two fixed B wires for three ticks. They are the
output at the instant of completion. On send the two flying wires
change custody once. The two CX operations cost two gate slots and
two CX surcharges. The three controlled rotations share wires, so
each occupies its own slot. Both final Walsh operations run together.
The output is held through correction on every continuation, including
an identity. For both routes the reply reserves three ticks. Appending
each possible unused suffix to six bits confirms that the decoder
stops at precisely the billed codeword. There is no free marker.

All $4\cdot 17\cdot 2=136$ route and outcome schedules are rebuilt.
For each candidate the 17 possible single forced rejections preserve
the sum of the rejected and accepted reference diagonals. Each
corrected Kraus map is diagonal up to sign, so these diagonals
determine the reductions for the specified purified input. The
rejection tests remove that outcome's reward, retain its work and
allow no retry. For the destructive test the return energy on a branch
is the energy-weighted sum of its output masses divided by its reach.
The check includes the reference hold throughout delivery. Only the
ideal all-valid run is used for the feasible target.

## 2. Price ledger

The first-F and no-send tests are evaluated at the fallback vector
$Y=y-(0,2C,2C)U$. The product inequalities on the sorted triangle
are evaluated at $y$ with first-R premium $(P+95-C+8t)U$. Charge the
common $C$ once on all members of a probe cohort. The total cost
needed on an R survivor is thus $(P+8t+95)U$. A waiver region needs
no premium. Both timing cases have the same slope. Taking a weighted
average of conditional *fidelities* before multiplying by this common
slope gives the all-run test. Charging each cohort as if it
individually met 9/10 would be invalid.

The [independent finite-difference check](audit07.py) does not import
earlier solvers. See [the coefficient derivation](AUDIT.md) for the
48,690 primary and 11,880 additional coefficients. The older
[flight and wire comparisons](../arith_tensor_05/DELIVERY.md) have
also been evaluated independently on 47,880 coefficients in
[adversary.py](adversary.py). The flight comparison adds $4tU$
only to first R. The wire comparison uses $(26+8t)U$. The latter
uses the survivor memory cut and the first three post-arrival ticks
below. Both refund the full surcharge at a second send or rank loss.
Neither uses guessed transcripts, readiness, decoder or crossed-row
accounting.

In a strong region keep the evaluated frame price after the first R,
add later quantum traffic and subtract the earned scalar reward.
Write $D$ for this available nonnegative difference. Keep the
post-flight classical and local charges separate. The second-send
test sets aside $0.06$ times the probability of that send. After just
R a pure terminal of rank at most two misses at least one row offset
of size 0.05 in the rectangular assignment test, with every weight
at least 1.2. Thus the same 0.06 loss applies to its mass. An invalid
terminal earns no reward. Where only the weaker triangle bound
holds, use the smaller checked rank loss for the smaller obligations.
The transport and terminal comparison here use the
[ordered-basis proof](../arith_tensor_04/DIRECTION.md).

## 3. Earlier probes and the readiness cut

First condition on exogenous coins. Up to first contact a local
measurement with no directed path from the input in its past circuit
can be moved ahead of input processing on disjoint wires, even with
entangled local stock. Pull along its classical ancestors too. Cut at
the first input-connected measurement if this rearrangement meets one.
Ignoring a controlling record would change the tree. Tracing out
unreported local work preserves the untouched reference in sum.
A first R without an input-dependent report uses the unconditioned
table on its whole cohort. An input probe that loses rank on every
outcome can use the fallback directly, with a rank or second-send
refund. A first F uses the independent F test.

Otherwise a rank-preserving outcome needs two surviving wires. A
third has to carry information during at least three gate and two
measurement ticks. Two occupied bits followed by fixing one have
conditional dimension at most two. A fresh helper cannot affect
this count until its first interaction. Before the first probe
outcome the work is shared, including on paths that will dispose
early. Pay two input wires and latency through the readout, five
additional occupied ticks, a gate, a seven-unit observation, and the
three-tick report with one bit. Storage during this last wait is
omitted on the common part. This gives 46 cached and at least 58
fresh. A full-rank path up to dispatch $l$ pays at least $4l+20$
on Alice and the clock. The earliest dispatch is 8 or 11.

Fix Bob's course up to **just before** new information at 8 or 11.
This is possible on each pre-contact course since the first
input-connected report cannot be received earlier on these cohorts.
In particular Bob cannot omit a stock charge just because the as
yet unread decision will be skip. Test his prefix against 14 cached
or 11 fresh local units. It is essential to fix this class before
selecting a probe result. A record-dependent decision after the
receipt cannot retroactively change it.

For a rank-three seed, two sent and two retained wires are
nonconstant. In the last three ticks they are all live. A fresh
nonconstant wire cannot complete its last gate having appeared
later. For $l\ge9$ cut three ticks before dispatch. Fewer than six
earlier live ticks exclude any remaining stock input, any completed
gate on two or more wires and more than one completed one-bit gate.
All unfinished gates have already acquired their inputs if started
before the cut. Gates completing strictly after the cut form one
disjoint layer on their causal chains. Computational observation and
discard can be refined as rows. A two-level gate on all-zero or
other computational data gives at most two words. A single exceptional
qubit in superposition gives two initial words sharing one side of
every bipartition and can add at most one more word. A three-entry
matching is impossible. The support enumeration checks all local
word pairs and bipartitions up to width four after XOR renaming.
CX is a permutation. A product of such layers' independent ranks
can only be a power of two. Rank four is impossible on the ternary
transmitted alphabet. Hence the missing six ticks are necessary.

All fresh outputs consequently need 18 live units and two gates.
One stock output requires at least $l+9$ live units and one gate.
Two surviving stock wires give at least $2l+6$ live units. At tick
9 this gives 19 in total and six plus eight by tick 8. At tick
10 or later use 20. For fresh dispatch at 11 use 20. At tick 8
each chain with a fresh wire can have only one gate on it after
initialization. At least two stock inputs must feed or survive
that layer. With $r$ surviving stock outputs and $c$ additional
consumed stock inputs, use $8r+6c+3(4-r)$ plus a gate if $r<4$.
Indeed any consumed stock input of a fresh gate lasts through at
least tick 6. Earlier stock-only preparation can be absorbed into
the initial local state. The minimum is 23.

| Machine | Class | Earliest full-rank dispatch | Common debit | Full pre-flight debit |
|---|---|---:|---:|---:|
| Cached | Ready | 8 | 60 | 75 |
| Cached | Later | 10 | 46 | 80 |
| Fresh | Ready | 11 | 69 | 84 |
| Fresh | Later | 12 | 54 | 88 |

The later fresh common debit deliberately drops four units. The
enumeration checks 30 boundary rows for both routes through dispatch
13. The analytic inequalities cover larger times. Flight adds
two flying, two retained, two Alice and two elapsed units per tick
on survivors. The pre-flight interval ends at launch, and the
post-flight interval starts at arrival. A concurrent second send
uses its reserve, with no new sequential wait imputed.

## 4. A fixed tape and the product comparison

Use time zero at arrival. Expose readouts started before 3 on the
Alice side first, with their causal predecessors. Direct measurement
of an unprocessed message bit restricts the ternary alphabet to at
most two labels. On the other paths these readouts cannot depend on
a completed gate using the message. Absorb disjoint preparation into
the separate initial states. Complete Alice-only operations can be
retained with their environments until the relevant cut. Her
marginal trace leaves a product of reference and Bob, conditional
on the exposed data. Conditional outcome probabilities on entangled
inputs are always computed by composition of Kraus rows.

Let $r$ count new Alice bit observations starting at or after 3
available by the last Alice launch. An unchanged re-read or a newly
initialized known bit is simulated from the record. Let $b$ count
the bits in Alice reports from the first launch with any counted
result available through her last report. Let $J$ indicate a new
Bob gate or observation launched at or after first receipt. A
pending operation is already determined. An Alice observation
cannot influence Bob by suppressing an appointment. A path with no
new report can sum over unread Alice results, granting validity.
Its product output has a rank-one refinement. Separate a further
send at its paid decision before this argument.

Fix one of the following classical simulations and one finite tape.

* Guess the counted observation bits in chronological order. Bob
  can simulate Alice's reports given those bits, fixed early records
  and the messages he himself sent. The physical outcomes are still
  generated, dephased, and checked for agreement.
* Guess Alice's paid report bits. Use the decoder for that Bob
  history. Stop with no selected output at an invalid prefix.
* For $J=0$ expose Bob through first receipt including the actions
  already committed. Discarding an irrelevant wire at a different
  time makes no difference to the final fixed-port trace. Losing
  and reinitializing a physical output rail without a new gate
  cannot yield a surviving rank-three output. Refine the other
  wires by a fixed environment basis. No guess is required.

For an induction over appointments, hold Bob's full Kraus trajectory
fixed, with each hidden index included. At a private Alice split,
sum the child outputs for matching branches. Replacing the sum by
the complete split only increases the reduced operator in positive
order, since every omitted summand is positive. At a Bob step,
congruence by the common Kraus operator preserves this order. On a
paid word, all retained histories give the decoded word and leave
the same suffix. Earlier charged Bob answers are ordinary entries of
Alice's local record. Thus, after tracing Alice, each group satisfies
$$
 0\preceq Y_j\preceq m_j\,\sigma\otimes\rho_j,\qquad
 \sum_j m_j\le m.
$$
Here $\sigma$ and $\rho_j$ have trace one for nonzero product mass.
The last inequality uses completeness of Bob's rows on the simulated
tree. There is no division at zero probability. For a finite protocol
pad shorter trajectories with deterministic identity and zero rows.
A finite local instrument can be refined into single Kraus rows,
then factored into a binary tree by grouping rows and normalizing on
their support, completing the kernel arbitrarily. This is a proof
refinement only. Hidden labels are never made controller inputs.
The physical bit charges refer to the original operations.

A tested group may be reduced further by deleting Alice leaves.
The dominating product remains the same. Transport the initial Bob
frame along the same ordered Kraus prefixes. At a split, the
complementary projection in the output frame annihilates every
earlier transported input column. Pull it back and bound by the old
complement using completeness. Sum the nonnegative threshold
increments of each price. At an Alice split the price is unchanged
in sum. Consequently the evaluated price is linear across Alice
records with this *same* Bob frame. It dominates each minimizing
price separately. Never apply concavity to merge distinct Bob rows.
This point matters even with a hidden validity flag.

For either tape, a history with consumed word $w$ agrees on the
entire cylinder $w\{0,1\}^{N-|w|}$. Multiple histories may share
it. The measure is $2^{-|w|}$ by fair averaging. A per-tape defect
allowance of $D$ suffices because, for that tape, the histories are
selected from the actual tree and their terminal losses are
nonnegative. No sum of $D$ over tapes is needed. The executable
[record check](records.py) uses three cyclic masks, four Walsh
rows, six codewords, and two separate Bob rows. The eight tapes give
mean selected mass $1/6$. The complete reference is $I/3$.

## 5. A one-column bound without an ensemble rotation

Fix such a group on the logical output. Its scaled reward test is a
vector $t$ with all valid amplitudes. Granting validity increases
reward and so uses no more than the actual defect. Let $Y=LL^*$.
When $L^*t\ne0$, take $w=L^*t/\|L^*t\|$, $X=Lw$ reshaped into
a coefficient matrix, and set
$$
  Y_0=L(I-ww^*)L^*.
$$
Then $Y_0\succeq0$ and $Y_0t=0$. The column carries **all** the
granted reward. The remaining trace pays at least 1.2 times its
mass from the strong frame. If $L^*t=0$ use the whole group as
the remainder. This works after terminal grouping only. It neither
rotates a controlling record nor creates a new physical measurement.

Write $q=\|X\|_F^2$ and use product eigenbases with marginal
eigenvalues $\sigma_i,\rho_j$. Put $x_{ij}=|X_{ij}|$,
$h_{ij}=\sqrt{\sigma_i\rho_j}$ and $y_{ij}=x_{ij}/h_{ij}$ on
support, zero elsewhere. Domination by the diagonal product forces
zero amplitude off support. Testing $XX^*$ in vectorized notation
against the column with entries $X_{ij}/h_{ij}^2$ gives
$(\sum y^2)^2\le m_j\sum y^2$, hence $\sum y^2\le m_j$.
For any unitary test $V$, put $v_{ij}=|V_{ij}|$. The row and column
square sums are one, so $2h_{ij}\le\sigma_i+\rho_j$ gives
$\sum v^2h\le1$. Two scalar Cauchy inequalities now give
$$
 |\langle V,X\rangle|^4
 \le (\sum xv)^4
 \le (\sum xy)^2(\sum v^2h)^2
 \le q\,m_j .
$$
The mixed eigenbasis is harmless because the comparison holds for
every unitary, including the transformed pricing test. This argument
does not require invertible marginals.

For clarity, in the pricing frame let $d_i=a\lambda_i$,
$z_{ij}=A_i+B_j$ and $M_{ij}=z_{ij}V_{ij}/\sqrt{d_i}$. The weighted
squared norm of $M$ is at most one by the assignment test. Weighted
projection and $v^{\rm price}_{ij}\ge1.2$ give defect
$D_X\ge1.2e^2$ for ordinary Frobenius distance $e$ to the line of
$M$. Write $T=\|M\|_F^2$, $L_1=\operatorname{Re}\langle V,M\rangle$.
The checked tangent $4c(L_1-cT)\ge1.619^2$ gives
$L_1\ge1.619\sqrt T$. The permutation tests extend to squared
unitary entries by double stochasticity, and to each triangle by
concavity of the residuals. The orthogonal part of $V$ has norm at
most 0.62. Thus
$$
 |\langle V,X\rangle|\ge1.619\sqrt{q-e^2}-0.62e.
$$
Below $D_X=0.007q$ this exceeds $1.56\sqrt q$. Since
$0.17(1.56)^4>1$, the column then costs at most $0.17m_j$ in
mass. Otherwise pay $D_X/0.007$. Adding the zero-reward remainder,
summing groups, and averaging proves the three estimates
$$
 \sum_{\rm survivors} q_i W_i\le0.17m+D/0.007,\qquad
 W_i\in\{2^{-r_i},2^{-b_i},1-J_i\}
$$
with one consistent choice of weighting rule per test.

The other checked tangent $4u(A_i-ud_i)\ge0.28^2T$ gives
$s_{\min}(M)\ge0.28\sqrt T$ by testing $MV^*$ against
$\operatorname{diag}(\sqrt d)x$ for unit $x$. Specifically, with
$w=\sum_i d_i|x_i|^2$ the norm is at least
$(uw+0.28^2T/(4u))/\sqrt w$. The singular value perturbation bound
and the triangle inequality give $0.28\sqrt q\le s_{\min}(X)+1.28e$.
The scalar Young estimate in [Debit.lean](../arith_tensor_06/Debit.lean)
then gives $s_{\min}(X)^2\ge0.064q-8D_X$.

## 6. The scheduling split

A full-rank terminal after one R needs at least two gates after
arrival. With one two-level gate each refined computational row
is a combination of at most two product rows across the message
cut. A CX alone permutes product rows. Through tick 3 both message
bits must survive, and each local memory needs two rails, since
no gate using the message can have completed sooner. Fixing an
untouched message bit leaves at most two labels. Pure rank loss
cannot be repaired by local continuations. Thus charge 24 for six
live rails and elapsed time through tick 3, two gate units, and
four per further tick through the wait floor (Bob memory and
elapsed time). Use no Alice memory after 3 except the explicit
observation intervals and the late interval below.

On a surviving path target the debit
$$
 94-32\cdot2^{-r}-24\cdot2^{-b}+13J .
$$
For every natural $k$, $4\le k+8/2^k$. Hence the target is at
most $66+4r+3b+13J$. Each counted read pays two measurement units
and two live wire ticks. Re-reading an unchanged bit is excluded.
In a late read starting at or after 6, the preceding three ticks on
one such wire are also live. If the wire was freshly introduced,
it must have had a gate. If it was read earlier it must have been
changed by an intervening gate, or reinitialized and acted upon.
Otherwise it is stock. This explains the disjoint three-tick
segment used in [Clock.lean](Clock.lean).

* With first counted receipt no earlier than 8 the base is
  $24+2+4(8-3)+5+4=55$. Reserve a new Bob operation separately
  from this wait. Its minimum is 13 for a gate including its
  duration or 15 for a one-bit read. The maximum shortfall is 11.
* With a last counted read starting at or after 6, a report using
  or following that read cannot arrive before 11. If the Bob
  operation can be counted after this wait, the base is 67 and
  one unit remains. If the first counted receipt is itself after
  the last observation is available, one can stop the base at
  this first receipt.
* If an earlier receipt and a Bob operation overlap the longer
  wait, only the **11** floor is required. If the operation starts
  before 11, there was an earlier counted observation and message.
  The late one requires a second read time and a second message.
  Counting five, four, and three additional live units in the
  respective categories gives $67+5+4+3=79$. Drop the entire
  separate 13-unit charge. This is tight in the abstract bill.

In the last two cases the window can always use a report launched
at or after the last counted result. If only the 11 floor can be
used for an operation starting between that floor and a later
receipt, there are two possibilities. Either there were distinct
early and late read times and reports, so the overlap rule applies,
or the first counted report already follows the last read, so use
its launch for the window. More generally if the first report is
before the last read becomes available there are necessarily two
rounds and reports. This gives the `Window` data even with reordered
or concurrent messages. Test cases include starts 3 through 9, both
receipt boundaries and all $r,b$ from 1 through 9. The arithmetic
proof has no such cutoff.

### A receiver can select who stops

One must not lower-bound a crossed mass on the initial seed and then
postselect an unrelated Bob outcome on just that mass. Use the
following earlier cut on short paths.

1. Before the first possible counted receipt at 8, expose Bob's
   committed operations, including pending observations with an
   already fixed instrument. Operations on separate wires can be
   evaluated in this order. Reveal any Alice reports they require
   from the already fixed data. A paid quantum escape is removed
   at its launch. The conditional seed and its least squared
   Schmidt weight $\tau$ refer to this refinement. The time
   rearrangement is for evaluating Kraus products only. No newly
   exposed bit is fed early to a physical controller.
2. On the remaining short records, all counted observations have
   completed by 7. If a *new* private Bob result from an operation
   launched at or after 8 affects whether further Alice work is
   required, the decision must be sent. This holds on the stopping
   outcome too, by predictability of the receiver appointment. The
   decision uses a new observation (at least seven units), one
   Bob-to-Alice bit in a message (at least seven more), and at
   least $2+3$ elapsed ticks beyond 8 (ten units). The resulting
   24 covers **both** $13J$ and the eleven-unit shortfall, without
   charging any Bob memory after 8. The two instrument and message
   charges are distinct from Alice's. If private control first
   chooses a different instruction at a later appointment, count
   the first communicated distinguishing decision. If the decision
   was already fixed by earlier data it needs no new postselection.
3. Otherwise, fix the short Alice record. Any remaining Bob
   measurements which never request different Alice work can be
   summed in the terminal comparison. A validity choice alone is
   harmless. A new Alice private choice requiring a later message
   cannot remove its own decision message from the rival outcome.
   If that choice uses a read at or after 6 the branch is late.
   Supplying Alice with a new post-8 result costs the feedback
   allowance even if the chosen instruction is just to stop.

Thus an unfunded short record can be followed to a common terminal
trace or to its *first* incompatibility without conditioning on a
future private choice by Bob. This argument needs the common paid
decision rule, even for the branch where no later send occurs. The
[feedback tests](test_study.py) count the first such observation
and report. The `funded` variable in [Cohort.lean](Cohort.lean)
is the mass using this allowance. The early bill always stops its
wait at 8. Using the last report as a wait on the same branch
could double count these ticks.

## 7. Staggered crossings

Cut Alice's calculation at the backward cones of reads starting
before 6. A wire cannot have two successive completed three-tick
message gates in these cones. A result controlled by the first such
gate cannot choose a new gate that finishes before 6. Gates chosen
before 3 from disjoint records can be fixed first. Unreported later
work is completed for the trace. An actual control is never erased.

A refined rank-three row needs two disjoint couplings, one per
message bit. A single gate on both bits, an untouched bit, or an
unchanged output of one coupling restricts the row to rank at most
two. Each relevant two-level gate pairs $(0,u_0)$ with $(1,u_1)$
where the local words differ. If no distinguishing bit is observed,
the measured projections commute with that two-level block and it
can be undone for the trace. Refine by the input message bit to
see rank loss.

Take the high-bit gate and the first read time distinguishing the
two changed words. For a good label $b$ keep $u_b$ and flip the
message bit if any differing local bit is read then. Otherwise keep
$b$ and flip the local word to $u_{1-b}$. Before this read the
projections agree. After reading just one side the two candidate
good labels are separated, and the crossed companion has the same
visible result as its good label. Once the other side is read
the crossed prefix is incompatible with **both** changed inputs.
If both sides are read at once the two crossed outcomes are distinct.
A missing side is refined at the terminal trace. The executable
enumeration tests all widths one through three for the local part,
gate starts 0 through 2, all changed word pairs and all relevant
read start times or trace.

| First incompatibility | Cases |
|---|---:|
| Simultaneous | 1,700 |
| Successive | 2,552 |
| Terminal refinement | 2,120 |
| Commuting patterns, counted before splitting labels | 105 |

At first incompatibility charge the entire crossed subtree once.
The row pulls back through the gate unchanged and has a fixed
message bit. There are at most two remaining slices. Subsequent
local Kraus maps multiply its coefficient matrix from the left
and right, so rank cannot recover. The charge is still available
if the *actual* continuation instead makes further observations,
chooses new gates or sends again. For apportioning it, run the
compatible prefix's remaining disjoint operations on the other
registers as a **virtual** subinstrument. Its total mass is at
most the mass of that crossed prefix by completeness. No charge
is made to descendants of an already consumed prefix. When only
one side was read, the observed value keeps the two pairings
separate. Constant coordinates of a multi-bit local word have
the same value in both companions. These facts permit binary
refinement of the remaining choices even when the order of
observations depends on a previous outcome.

Write the steered seed as $\sum_{j=0}^2 |j\rangle\beta_j$, with
$\tau$ the least eigenvalue of the Gram of the three Bob vectors.
For a fixed refinement of the other registers write the good
coefficient matrix
$$
 X=\sum_{mn\ne11} c_m d_n\,\alpha_{mn}\beta_{2m+n}^{T}.
$$
Here $c,d$ are the selected rows of the two couplings. In the
companion, if the local high word is $u_k$ then the high message
bit is $1-k$. The low $n=0$ component always exists. The squared
norm is at least $\tau\|d_0\alpha_{k0}\|^2$ by the Gram bound.
Deleting the $(k,0)$ term of $X$ leaves at most two outer products.
The norm of that term is at most $\|d_0\alpha_{k0}\|$.
Consequently the crossed mass is at least $\tau s_{\min}(X)^2$.
This comparison is before later Bob refinements.

At a local split, use the opposite marginal on the old
three-dimensional support. For any unit vector its expectation
is the sum over the children, each at least its own minimum.
Minimizing proves that the sum of the least weights cannot
increase. If rank was already lost, use a zero minimum. Thus the
comparison reaches the terminal refinements, stopping at a second
send when necessary. The terminal deficit estimate applies in
each of these accounting ensembles.

For $\tau\ge0.05$ let $q$ be the unfunded short surviving mass
and $Z$ its crossed charge. For $\tau<0.05$ let $p$ be that
entire poor cohort. The estimates are
$$
 0.06 Z\le D,\quad Z\ge0.05(0.064q-8D),\quad
 0.05p\ge0.064(p-D/0.06)-8D .
$$
Conditioning here matters. The example in [adversary.py](adversary.py)
has dispatch minimum $1/3$ and every steered minimum zero.

### Counterexample to retaining the old seed after postselection

Take an initial Alice filter with amplitude $1/10$ on label zero
and one on the other labels. The surviving unnormalized input
masses are $(1/200,3/10,1/5)$. Use a uniform reverse seed and
couple high and low bits separately. Select the changed row
$(\langle00|+\langle11|)/\sqrt2$ of each gate. The squared
singular values of the resulting diagonal matrix are the three
input masses divided by 12. On the crossed row take high message
one and high Alice bit zero, with the same changed low row.
Only the message 10 term survives. Its mass is $1/1200$.

Suppose a Bob filter now keeps amplitudes $(1,1,1/10)$ on one
outcome. The selected good minimum is $1/6000$. The selected
crossed mass is $1/120000$, strictly **less** than the proposed
old-seed lower bound $(1/3)/6000=1/18000$. The other outcome
is a rank-one filter on label two. Retaining both outcomes
restores the crossed mass. Exposing the filter first, when legal,
gives normalized conditional minimum $1/201$ on the first outcome,
which also restores the inequality. When a new private measurement
instead controls a request, use the paid decision case in Section 6.
This falsifies a tempting postselection shortcut. It is not a
cheaper feasible delivery. [The exact regression](adversary.py)
keeps the complementary outcome.

## 8. Balance and limits of the audit

Use the three guessing inequalities with coefficients 32, 24 and
13. On a survivor, $107-69(0.17)=95.27$ before the defect
allowances. On missed mass pay at most $88+24+107=219$ units
from the rank loss or second-send reserve. Pay 11 times the
unfunded short bounds. In physical units the total fraction
consumed is
$$
 10^{-5}\left(\frac{69}{0.007}+\frac{219}{0.06}
 +11\left[\frac{8+0.064/0.06}{0.064-0.05}
 +\frac{20/0.06+8}{0.064}\right]\right)=\frac{6661}{8400}<1.
$$
Different refinements are allowed because each estimate consumes
only its displayed fraction of the *same* available defect.
[The Lean balance](Cohort.lean) uses slightly looser integer
bounds 648 and 5,334 and proves the requested 95-unit debit.

If the crossed construction is withheld, simply lose 11 units
on every short survivor, at most $11U$ on the full run. No other
inequality needs changing. For an audit avoiding the entire
private scheduling argument use the wire or flight table. Neither
a failed intermediate claim nor a large fallback width exhibits
a cheaper protocol. The tightest width requires the operational
cuts above. The kernel does not reconstruct these cuts from an
arbitrary gate program. [KERNEL.md](KERNEL.md) records the remaining
mathematical interfaces.
