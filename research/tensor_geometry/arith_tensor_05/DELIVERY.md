# Physical delivery at all-run fidelity 9/10

The tariffs and logical ports are exactly those in the [AT-04 calendar](../arith_tensor_04/CALENDAR.md).
A local timing convention can change which protocols a converse covers.
The [compiler](delivery.py) therefore reports six comparisons. Costs below are for
delivery alone. Lower endpoints are exact and upper endpoints and widths round up.

| Comparison | Calendar lower | Calendar gap | Higher distance lower | Higher distance gap |
|---|---:|---:|---:|---:|
| Flight only | 0.95547916017 | 0.002730636 | 1.11564302306 | 0.002739598 |
| Elementary wires | 0.95577977051 | 0.002430026 | 1.11597327344 | 0.002409348 |
| Declared response | 0.95678760770 | 0.001422189 | 1.11696396300 | 0.001418658 |
| Public adaptive stages | 0.95721992756 | 0.000989869 | 1.11739658327 | 0.000986038 |
| Public, optional decoder | 0.95721732514 | 0.000992471 | 1.11739623445 | 0.000986387 |
| Four-wire readout | 0.95730031295 | 0.000909484 | 1.11746796275 | 0.000914658 |
| **Feasible price** | **0.958209797** | | **1.118382621** | |

The sub-0.001 results are conditional. The public adaptive model allows
variable numbers of replies, measurements of subsets, arbitrary widths,
either route, further quantum messages and arbitrary finite depth. The optional decoder model permits skipping the correction and
requires reporting all measured bits. The four-wire result restricts the first reverse service further. Neither can
be inferred from the tariff vector alone. In particular the parent gives
example schedules but leaves private readouts, notification by silence,
preloaded local states and general operation overlap underspecified.
For comparison the best serial candidates cost 0.959057466 and 1.119213192.
A serial-only machine needs those upper prices and correspondingly larger gaps.

## A feasible channel using four masks

Use the parent purification with weights $\lambda=(1/2,3/10,1/5)$ and
encode each ternary word on two bits. All quantum operations below are
local except the paid two-rail flight. The reference is inaccessible.
[POLICIES.json](POLICIES.json) gives the exact parameters.
[The synthesizer](price_search.py) varies the skip mass $k$, the ordered
spectrum $p$ and three diagonal fractions $f_i$ under the actual branch
prices. It rounds the latter two arrays and bisects $k$ using integer
square roots. The verifier only needs the resulting point.

1. In the subspace with input 0 rotate a flag initialized to zero, with
   squared sine $k/\lambda_0$. Read and announce it. Skip is a valid
   zero output. The remaining masses are $m=(\lambda_0-k,\lambda_1,\lambda_2)$.
2. Prepare Bob's halves $B,M$ with amplitudes $\sqrt{p_j}$ on $(j,j)$.
   Rotate the low bits in plane 00,11 with squared sine $p_1$. Initialize
   the high bits while this runs. Rotate words 0 and 10 in the four-bit
   integer encoding $4B+M$, squared sine $p_2/(1-p_1)$. The concurrent
   implementation pays for both gates even on skip. Only send $M$ on
   continuation. Word 3 is absent from the transmitted register.
3. At Alice compute $u=i\mathbin{\mathrm{xor}}j$ into $M$ with two
   disjoint CX gates. For each $i=0,1,2$ rotate words $(i,0)$ and
   $(i,i\mathbin{\mathrm{xor}}3)$ so that fraction $f_i$ stays in the
   first word. The second word was empty. Apply a Hadamard to each input
   bit and measure the four bits, giving phase word $h$ and mask $u$.
4. Let $\pi_u(i)=i\mathbin{\mathrm{xor}}u$ except that a result of 3
   is replaced by $i$. These are the identity and three transpositions.
   The sign is $\chi_h(i)=(-1)^{h\cdot i}$ with binary dot product.
   Send $h,u$. Bob maps $\pi_u(i)$ to $i$ with this sign. Divide all
   signs by that of a fixed point. The remaining action is one two-level
   operation on the other two words, even for the identity permutation.
   Reserve the slot for every outcome. All 16 outcomes are valid. An
   invalid flag earns zero and never triggers a retry.

For mask zero let $w_{ui}=f_i$. On a nonzero mask use $1-f_i$ on its
fixed point and 1 elsewhere. Each cell $(i,j)$ is allocated exactly once
in total. With $x_{ui}=m_i p_{\pi_u(i)}w_{ui}$ the corrected Kraus entries
are $\sqrt{x_{ui}/(4\lambda_i)}$ up to a common sign. They are diagonal,
as is the skip map with sole entry $\sqrt{k/\lambda_0}$. Their adjoint
products sum to identity. This also follows before correction by Walsh
orthogonality. The complete reference reduction is unchanged, including
when a forced failure is retained separately in [matrix replay](xor_policy.py).
The all-run fidelity is
$$
 k\lambda_0+\sum_u\left(\sum_i\sqrt{\lambda_i x_{ui}}\right)^2 .
$$
Each root is rounded **down** at 24 places. The resulting floors exceed
0.9 by about $2.07\cdot10^{-13}$ and $4.43\cdot10^{-13}$.
These are ideal-gate guarantees.

### Timing and sensitivity

Charge one tick of setup plus two of initialization, three per ideal
two-level gate on at most four local rails or CX, two for simultaneous
readout and one for reset after coherence is released. A classical
announcement takes three ticks. Disjoint operations may overlap, including
a reset and a classical wait. All coherent memory, flying rails and held
outputs count once per tick. Newly initialized wires become live at
completion. In the concurrent plan Alice initializes at 0, rotates at 3,
reads at 6 and resets at 8. The request spans ticks 8 to 11. Bob starts
low wires at 2, high wires at 5 and a spare zero output at 8. The pair
gates start at 5 and 8. On skip he discards and resets the unused pair,
holding the zero for one tick. Otherwise he resets the spare during
flight. The readout transform costs five layers, then two ticks for
measurement, three for the reply with reset, three for correction.

| Path | Gates | CX | Live qubit-ticks | Elapsed | Bits / measured | Rounds / messages |
|---|---:|---:|---:|---:|---:|---:|
| Concurrent skip | 3 | 0 | 43 | 12 | 1 / 1 | 1 / 1 |
| Concurrent send | 11 | 2 | $159+6t$ | $34+t$ | 5 / 5 | 2 / 2 |
| Serial skip | 1 | 0 | 23 | 15 | 1 / 1 | 1 / 1 |
| Serial send | 11 | 2 | $223+6t$ | $51+t$ | 5 / 5 | 2 / 2 |

On a send add $2D$ distance, $e=E\cdot p$ entry, $te$ flight energy
and $3/4$ fee. The partially entangled resource is prepared explicitly.
Both external service counters are zero. See [results](RESULTS.json)
for all 14 coordinates and the separate destructive test. The test adds
36 ticks, $116+2T$ live qubit-ticks for average latency $T$, and the
parent test's other charges. Its return entry averages $7/20$ by the
population identity. It consumes the output. Test-inclusive prices round
up to 2.072034108 and 2.411797102. Each tariff uses the least of 16
combinations of four feasible parameter sets and four implementations.
This finite minimum gives no optimality guarantee for continuous tuning.

For an optional guard reduce $k$ by $10^{-6}$. Assume unitary deviations
of operator norm at most $\eta=10^{-9}$ per gate, exact controls,
measurements, flags, resets and flights, no extra levels and unchanged
reservations. Telescoping the controlled isometries, with measurement
records retained, bounds the vector error by $11\eta$ and a probability
error by $22\eta$. The separate skip probability and conditional seed
energy errors are at most $2\eta$ and $4\eta$. Thus add
$2\eta |P_{\rm send}-P_{\rm skip}|+4s\eta$ to the ideal guarded price.
The verified guarded floors exceed 0.90000051 and the price ceilings
are below 0.958211 and 1.118384. This is a sensitivity calculation.
Leakage, misclassification and actual device accuracy need independent data.

## Lower certificates

Keep the [traffic proof](THEOREM.md), sorting the seed by decreasing
eigenvalue and charging the smallest entry energy for that spectrum.
One unit below is $10^{-5}$ of price. The original tariffs pay one
unit per live qubit-tick, two per elapsed tick, one per gate, two
additional per CX, three per announced bit, two per measured bit,
five per instrument and four per message. Ignore any unused nonnegative
charges. In every model no reference access, pre-shared entanglement,
free bypass, timing channel or omitted failure is allowed.

For each tier and tariff, [the search](delivery_search.py) proposes a
separate slope $a$, root vector $y$ and complete cover with a surcharge
on a **first** R only. [The verifier](delivery.py) checks every
quartic exactly, both routes and all first-F continuations at their
original fees. Write $H$ for the table after R. Before any next send,
$H$ dominates the linear reference price with coefficients $v_{i0}$.
With refund $r$ the second-send test is
$$
 \sum_i \frac{a\lambda_i}{v_{i0}+\min b_F-r}\le1 .
$$
This suffices for every later history by the scalar terminal inequality,
using the remaining fee once and dropping other costs. The tangent
check covers the whole simplex. Hence the proof can **give back** the
surcharge on every branch reaching another quantum send. It never has
to impute a classical response to a protocol which forwards again.

A second escape is a rank-deficient pure terminal after just R.
Compress the occupied Bob space to its support by the local flag
argument, retaining the first two prices. Equivalently project onto
the support and its complement, which has zero mass. The rectangular
test omits at least one $A_i$ since $a\lambda_i/v_{ij}=A_i+B_j$ and
all offsets are nonnegative. Thus $H-af$ is at least
$\min_{ij} v_{ij}\min_i A_i$ times mass. The two minima can be taken
separately across all vertices, by affinity of the denominators.
The verified defect exceeds 0.057 in both tariffs. Rejection also
satisfies this estimate. It is far larger than the charges transferred
below. This refinement is for the converse only.

### Broad comparisons

* **Flight** uses $4t$ units for two flying wires and elapsed time on
  the first reverse flight alone. Arbitrary local instruments are
  permitted. Overlapping flights require no addition of elapsed times.
* **Wire** uses $26+8t$. On a full-rank single-R history the two
  untransferred sides must each retain dimension at least three.
  Before joint processing, Alice holds the input purification and
  Bob holds the partner of the message. Loss of either rank to two
  cannot be reversed on a refined local branch. Thus four additional
  memory rails stay live during flight. For three ticks after arrival
  no gate acting on the message can yet have completed. Both message
  rails must enter gates before being measured or discarded, since
  fixing either untouched computational bit leaves at most two message
  values. Counting operations at completion, the two local memories
  still need two live wires each through those three ticks, including
  wires occupied by gates. This gives 24 units. At least two
  post-arrival gates are needed since a single two-level operation
  followed by computational readout or refined discards leaves each
  bra supported on at most two words. Disjoint local gates already
  in flight can be ordered before that operation. This assumes the
  stated elementary gates and computational single-bit measurements.
  Local caches and arbitrary classical depth are allowed. It gives
  the best bound here under just the elementary wire convention.

### Public choices and prepayment

For the next four comparisons assume fresh local zeros, no free cached
states, classical coins independent of the input, and explicit public
decisions. A decision to use a link or to release cannot convey an
unpriced bit by absence. Before first use, condition on independent
coins and the public history up to the first input-connected probe.
All earlier unobserved local operations preserve the original reference
when summed. The probe and its public report are chosen before seeing
the result. No private data-dependent communication choices are allowed.
All announced results, including skip, are paid. Bob retains two output
rails through the release barrier of a full-rank single-R branch.

If the choice of R precedes any such report, it is independent of
the input. Use the auxiliary table in `unconditioned` on the whole
product cohort. For each $j$ it verifies
$\sum_i\lambda_i v_{ij}\le Y\cdot\lambda+b_R+sE_j$ with the applicable
root $Y$. Averaging over the spectrum proves the claim without a
prepayment. It also passes the original second-send test. A no-send
termination without information has product overlap at most
$\lambda_0^2$. First F can use the checked forward bounds.

On a full-rank first-R path after an informative public probe the earliest
completion of the report is tick 11. A third rail must be introduced
before measuring a bit, otherwise the remaining input rank is at most
two. The causal gate on a fresh rail cannot finish before tick 6.
There are at least two live input rails throughout, and a third for
three gate and two readout ticks. If the report is generated by
earlier private data, count the causally preceding readout. Thus the
pre-flight charges include 22 latency, 27 Alice live, one gate and
14 for a one-bit readout and message. Bob has at least four nonconstant
wires across the seed cut and needs at least two gates, as one
two-level gate from zeros has support at most two. Even 12 Bob live
ticks give a total of 78.

For the adaptive calculation use 18 Bob live ticks, hence **84**.
Here is the short-count argument. At the send choose four nonconstant
wires, the two message bits and at least two retained wires. Every
one needs a last three-tick gate. If there are fewer than 18 live
ticks there are at most five gate-wire incidences in all. A fifth
nonconstant wire, with no repeated gate incidence, still gives a
product of independently generated two-word states. Its Schmidt rank
is a power of two, at most three on the ternary support. With four
wires and at most one repeated incidence, two intersecting gates share
just one wire. If both gates touch at least two wires, all untouched
outputs of the first gate must wait through the second. At least one
such wire waits three ticks, bringing the count to at least 18.
A single-wire gate last cannot raise rank. A single-wire gate first
gives a product supported on two words differing on one side only.
A two-level operation can introduce at most one further word, keeping
rank at most two. A discarded or measured auxiliary also consumes
incidences. With no repeat it can only select a local factor of the
independent two-word states. This proves the claim for fresh
computational initialization. The emitted seed realizes 18.

### Response conventions and the one-layer exception

In **declared**, charge $140+8t$. In addition to the 78 prepayment
and the four Alice/Bob and two message rails during flight, require
a declared joint stage after arrival for an informative reply. The
wires of the two logical inputs are held through the first gate
layer. A surviving rank-three terminal needs at least two gate
operations, since a single two-level gate leaves every computational
bra supported on at most two words. Count 24 for the three ticks
with six live rails, two gates, at least 10 for readout with one Alice
rail and the Bob output, 12 for the announcement wait and 14 for
the message and instrument. This gives 62. Bob need not reserve
a correction here. The response must be causal, with the counted
gate interval, readout and reply on disjoint time intervals.

In these public comparisons a decision to release without any further
Alice information is fixed on the public transcript. Sum the entire
silent continuation and trace out Alice. For a first R with no response
this leaves a product of the reference and Bob on that cohort.
One may refine it into product terminals for the rank defect. Equivalently,
complete Alice's unobserved instrument and grant validity even on
failures, then use the product bound. This grouping would fail for a
postselected silent leaf whose siblings secretly elect to send again.

For **adaptive**, use public instrument stages. Between arrival and
the first reply Alice may use a register of any size, with at least the
four logical wires held until the end of the first readout. She performs
a coherent circuit, then measures any nonempty subset and announces
at least one bit before the next data-dependent stage. No intermediate
unreported observation, early disposal or Bob feedback in this first
stage. Allow disjoint gate overlap. Further Alice stages follow the
public report, with the same readout then announcement order. Reserve
one three-tick Bob correction slot after the last useful reply, including
identity, before release. Further quantum sends are always covered by
refund. A response with no dependence on the message can be grouped
if it ends the service. These are explicit restrictions beyond **wire**.

The target post-flight debit is 99 units in expectation. Two layers
spanning at least six ticks already pay $48+2+16+14+12+13=105$.
For less than six ticks all post-arrival gates are disjoint. A rank-three
computational bra then requires two separate gates, one on each message
bit and each also involving Alice data. With a single gate touching both
bits every row has at most two terms. With two gates, each row must be
in the changed two-word block of each gate, and the two words must
differ on both sides. Thus for any fixed initial Alice word at most
one initial message word lies in both blocks. Their combined projector
is diagonal and invariant under the layer. Before the gates the message
and Alice are product. The probability of this sector is at most
$p_0$, the largest eigenvalue of the message marginal. Other disjoint
gates do not affect this estimate. For partial readouts defer the
computational refinement of the other words until termination.

Consequently among paths with no further Alice gate before the last
reply, full-rank mass is at most $p_0$. This remains true for a subset
of such paths by completing the unchanged computational readout and
summing unnormalized masses. Any later silent Alice work can be traced
out on the public decision to end. If there is only one coupling gate
and another stage is needed, the one-unit smaller gate count is harmless
as explained below. With two disjoint coupling gates the early debit
is at least $24+2+16+14+12+13=81$. A later Alice gate contributing
to a further reply adds at least $15+1+10+14+12=52$. The later gate
needs one live Alice wire, two Bob wires and latency for three ticks.
A rank-deficient stop can pay 133 using its defect, and another send
can pay it using the extra refund reserve. Thus the available post
debit is at least $133-52p_0$. If no full-rank early bra is possible,
a later gate and reply pay at least 132 with a one-gate first layer.
Even if the first stage has no gates, it pays 42 for readout and
reply. An early full-rank terminal is then impossible, and a later
gate, report and correction give at least $42+52+13=107$. When
$p_0>34/52$ recheck the quartic with an 18-unit discount on every
triangle meeting this region. This pays even the worst shortfall.

**Adaptive accounting of the common probe.** Use $45$ units only once
on the first probe cohort, including skips. If any outcome can keep
rank three, the 8 ticks through readout, 21 live ticks, gate and
measurement/instrument already cost $16+21+1+7=45$ before outcomes
are known. Use the unshifted vector $y$ thereafter, with first-R
premium $(84+99-45)+8t$. The initial score ceiling is
$y\cdot\lambda-45/10^5$. If the probe cannot retain rank three use
$Y=y-(0,90,90)/10^5$ instead. It has the same initial score.
All no-send and first-F inequalities pass with $Y$. On a first R in
that cohort every single-R terminal loses rank, so the defect pays
the premium and the at-most-90-unit vector change. The second-send
test reserves the largest route premium plus 90 units, which also
covers the 34-unit extra needed for the one-layer average. On a
pre-probe R use the independent table with $Y$. This case split
requires probe timing and the public protocol to be chosen without
an unseen data-dependent split.

### Allowing an optional decoder

**Release** uses the public adaptive stages with the following changes.
The measured bits of each instrument are announced in full. The two
labelled output wires are fixed, with no free conditional rewiring,
choice of code or interpretation. Bob can release without reserving a
correction. His operations before the first reply are independent of it
and cannot steer the choice of first stage. A gate after receipt counts
even when operating on an ancillary register. Count no more than one
such gate in the proof. Assume, as before, that both output memory
rails remain live to release on the relevant full-rank paths.

Use 58 common units since the first pre-probe report is mandatory and
adds three ticks of latency and seven units for a bit and message.
As in the adaptive calculation, a pre-probe R is tested separately and
the first rank-losing probe uses $Y=y-(0,116,116)/10^5$. The prepayment
is 84, and the required post-flight debit is now 97. Hence the actual
first-R surcharge in the search is $123+8t$ with a 263-unit refund
available on another send.

**Two or more layers.** The first stage costs at least 92 units.
After the reply a further gate costs at least 13 including its three
ticks with output and latency. These ticks need not be added to any
other later stage. On the other paths we can quantify the loss from
releasing unchanged. Normalize the cohort just before joint processing
to mass one and let $s_i$ be its reference populations. The joint
marginal on reference and Bob is product. Take the subset of full-rank
valid single-R terminals with no subsequent Bob gate. A measurement of
one of the two output rails would itself preclude full rank on those
paths. On all other registers sum over the corresponding outcomes.
Their total output is dominated in positive order by the unconditional
product on the fixed output and reference. Indeed, follow the no-gate
histories, complete their trace-nonincreasing instruments on the
complement of these registers (reference and two output
wires), and discard that complement. The other branches can be stopped
at their first departure. This is a domination proof using the entire
cohort, not a per-leaf no-signalling estimate.

Write $q$ for the mass of this subset, $x_i$ for its summed reference
populations and $d_i=a\lambda_i$, $M=\max d_i$. Its scaled overlap is
at most $\sum_i d_i s_i$ by domination and the output density bound
$\rho_B\preceq I$. All price vertices satisfy $v_{i0}\ge d_i+2M/3$.
The check named `unchanged_limit` is the equivalent maximum of
$1/(1+\min_i(v_{i0}-d_i)/M)$, at most $3/5$. The denominator form of
the table extends the inequality to every point. The subset's total
terminal slack $D$ therefore satisfies
$
 D\ge\sum_i v_{i0}x_i-\sum_i d_i s_i
 \ge M(5q/3-1),\qquad D\ge0 .
$
For $c=13/10^5\le M$ this gives $D+c(1-q)\ge2c/5$.
Rank-deficient, rejected and second-send branches in the complement
can pay from their own defect or refund. Thus 92 plus 5.2 units suffice.

**One layer.** When two disjoint couplings have just one measured bit,
there is no early full-rank stop without another reply. Trace out the
unobserved coupling, which can be undone on the discarded subsystem
before computational refinement. Only one message bit can then
participate, so the refined rank is at most two. Further replies add
at least 36 to the initial 68. With at least two measured and announced
bits the initial price is at least 73. The full-rank early sector
has mass at most $p_0$ as before. A later Alice gate with a new reply
pays at least 125 in total. Thus the remaining shortfall is at most
$\max(0,52p_0-28)$ units. Bound this by the largest value on each
triangle. Recheck the two sets of quartics and subdivide as needed,
interpolating the original table exactly. The additional checks number
2,970 and 1,530. No gate payment on top of those later stages is used.
If only one gate couples to the message, a rank-three stop needs a
later Alice gate and report. If there were no gates at all, the first
report costs 42 and the first subsequent message interaction still
needs six live wires for three ticks plus two gates, readout and
another report, at least 62 further units. The product-cut rank
argument for the wire bound applies up to that interaction. Branches
leaving the service early use the usual defect or refund. The
[scalar part of this argument](Release.lean) is checked in Lean.

### Committed readout

Finally **readout** uses $198+8t$. The prepayment is 78.
Require a committed single-R service with the four wires held,
a simultaneous four-bit readout, four announced bits and a reserved
correction. Branches choosing to continue quantum communication must
do so before that commitment and without steering the seed to select
the service. Two gate layers give a post debit of
$48+2+16+29+12+13=120$. A single layer gives at least 96 on full-rank
outputs. Apply the same sector proof. At $p_0\le0.9$ at least a tenth
of the mass is deficient, more than paying 24 units. Above it verify
the discounted quartics directly. This simpler timing contract
does not need the common-probe shift.

For each comparison the certified score is $af-P$ and its upper
bound is the corresponding root ceiling $U$. Possible savings at
the target and improvement on the score are bounded respectively
by $P_{\rm out}-.9a+U$ and $P_{\rm out}-af_{\rm floor}+U$.
The exact fractions are in [RESULTS.json](RESULTS.json).
The first unresolved step for the broad class is a comparable
amortized response bound when private observations or early discard
bypass the public stages. The flight and
wire certificates do not rely on any such bound.
