# Delivery with private observations and early disposal

## Contract and result

Keep the [AT-04 instructions](../arith_tensor_04/CALENDAR.md), [AT-05 traffic theorem](../arith_tensor_05/THEOREM.md)
and the elementary wire assumptions of [AT-05](../arith_tensor_05/DELIVERY.md).
A run has one source, target reduced spectrum $\lambda=(1/2,3/10,1/5)$,
an untouched reference and all-run squared overlap. Failure earns zero.
Both link types and routes are reusable at arbitrary finite depth. The
infimum is over all such trees, with free shared input-independent coins.

Make the physical interface explicit. Charges below are in units of
$10^{-5}$ except for traffic and the prices $a,y,v,D$. There are two
latency units per tick, one per live wire-tick, one per gate, two more
per CX. A local elementary gate is a two-level unitary on at most four
bits or a CX, occupying its wires for three ticks. Computational
observations take two ticks and charge five per simultaneous local instrument
and two per bit. Distinct readout times count as separate rounds. A
classical message takes three ticks and charges four plus three per bit.
All disjoint work may overlap. Initialization from zero takes three ticks
through setup. Wires become live at completion. Reset takes one tick
after release. Discard may release coherence immediately. A disposable
wire cannot be used again as a clean wire without initialization.
The **cached** comparison allows arbitrary local initial states, with
all their used wires live from tick zero. The **fresh** comparison
starts with the source and fresh initialization only. Neither allows
shared entanglement or online access to uncharged prepared stock.

Private observations, discards, quantum controls and compressed messages
are allowed. The two physical output rails and their interpretation are
fixed. They stay live while holding the output until release. There is
no free switch among candidate outputs. A paid message or link appointment
is predictable to the receiver from existing information, including
concurrent appointments. Its content may be private until delivery.
Use prefix-decodable classical bits given that information. There is no
data channel in silence, length delimiters, timing, undisclosed choice of
sender or link, missing operations, or the evaluator's final flags.
In particular a privately elected termination versus a request to act
must be communicated. A private validity flag can remain hidden, with
zero reward when false. These conventions specify what the charged
channels are. The tariff vector alone would leave them ambiguous.

| Initial resources | Tariff | Certified lower | Circuit cost rounded up | Gap rounded up |
|---|---|---:|---:|---:|
| Cached | Calendar | 0.95712240108 | 0.958119796041 | 0.000997394961 |
| Cached | Higher distance | 1.11730326414 | 1.118292620606 | 0.000989356466 |
| Fresh | Calendar | 0.95721240108 | 0.958209796041 | 0.000997394961 |
| Fresh | Higher distance | 1.11739326414 | 1.118382620606 | 0.000989356466 |

[The compiler](compile_at06.py) tests eight choices per tariff and machine.
They use the four exact parameter sets in the parent, its original
XOR and Walsh rotations, both CX charges and all 16 signed corrections.
All 17 channel maps including skip are unchanged. The parent proof and
matrix replay apply, including forced rejection with no retries. In
the cached variant Alice starts with her zero flag and Bob with the
two low wires in the local state
$\sqrt{1-p_1}|00\rangle+\sqrt{p_1}|11\rangle$. This is his entire
first seed rotation already prepared. No gate is charged for stock.
The filter runs at ticks 0–3, readout at 3–5, request at 5–8. Bob
initializes the high pair at 2–5, rotates at 5–8 and prepares the
spare at 5–8. Continue with the parent schedule. Relative to fresh
this saves one gate, two live ticks and three elapsed ticks on each
path. The release prices include the paid skip, resets, failure rules,
traffic energy and service coordinates. The optional destructive test
is priced separately. [RESULTS.json](RESULTS.json) gives exact prices,
schedules, fidelity floors and scalar bounds.

## Classical cuts and hidden records

Work with subnormalized states throughout. A private observation is
a branching instrument, including every result. A discard of $E$ has
Kraus rows $I\otimes\langle k|_E$ for any orthonormal basis. This
preserves the inaccessible marginal **in sum**. A record never used
for control can be traced before any operation on the other wires.
For accounting we can also retain an environment in the proof, apply
later operations tensored with its identity, then refine it. No live
time or physical access to that environment is assumed. A measured
control stays dephased. Refining an actual controlling record must
preserve its downstream choices.

Two rearrangements will be used repeatedly.

1. Condition on independent coins. Up to the first possible receipt of
   new data, a receiver can be run on its own record. Operations on
   disjoint tensor factors commute for each specified history, even on
   entangled inputs. In particular one may expose observations on
   untouched subsystems first if their choice does not depend on the
   pending data. Compute probabilities with the conditional Kraus
   factors, never by treating entangled observations as independent.
   If the other side need never act on new data, sum its partner's
   hidden work. A branch that later signals is separated at the paid
   decision. Private postselection alone does not define that cut.
2. After one R and before another send, the AT-05 ordered price $H_v$
   can be accounted for by a **fixed linear price per Bob record**.
   Start with a minimizing frame. Transport nested prefixes through
   each Bob Kraus operator in fixed order, using the same completion
   on equal Bob records. The complementary projection proof works
   starting from *any* frame. It bounds the sum of these evaluated
   prices by the old one. Alice steps preserve each such linear
   functional in sum. Thus records ending with the same Bob operation
   can be combined on Alice's side, or the same statements applied to
   any subset with the rest left separate. At a final discard on Bob
   one can use the same environment basis across the selected histories.
   Keep each Bob Kraus index separate and combine only across Alice
   records for that index. Concavity by itself would not justify
   merging Bob prices after a discard.

## Continuous price and available defect

Use $U=10^{-5}$. In each tariff take the *same* positive slope $a$
for the two timing cases below. Let $C$ be a common probe charge and
$P$ the pre-flight charge on a full-rank path. Apply the AT-05 traffic
test with root $y$ and a premium $(P+95-C+8t)U$ on first R of delay $t$.
[The verifier](calendar06.py) checks the entire sorted seed triangle
for both routes. With $d_i=a\lambda_i$, the three by three table is
$v_{ij}=d_i/(A_i+B_j)$, with ordered nonnegative offsets and total
denominator parameters at most one. The table depends on the sorted
spectrum at dispatch. For the complement of the regions satisfying
the stronger geometry tests below, the verifier subdivides and checks
the product inequality again with **zero** premium. Interpolate the
denominator parameters before computing prices.

After that R use no further premium. With the original minimum flat
fee reduced by $0.06$, the second-send tangent test still passes
everywhere. Hence after a second send one can set aside $0.06$ times
its reach and use the remaining charge for every subsequent operation
by the parent reference-linear argument. Define $D$ to be the available
price after R plus *subsequent quantum traffic*, minus $a$ times the
actual earned overlap. It excludes local and classical costs. It is
nonnegative on each starting cohort, and covers the sum of terminal
defects and the second-send reserve. On the strong regions a rank-two
or lower pure terminal leaves at least $0.06$ times its mass by the
rectangular assignment bound $\min v_{ij}\min A_i$. Rejection leaves
at least as much. The weaker uniform rank loss on all triangles also
covers the whole premium and fallback vector change when needed.
Any individual use of $D$ may choose its own refinement. Below the
*fractions* of this common budget used by different arguments sum
to less than one.

### Quantitative near equality

For a single-R terminal first project onto the logical output, keeping
any complement as failure. In a minimizing Bob basis write its pure
coefficient matrix as $X$, mass $q=\|X\|_F^2$. The scaled target has
entries $\sqrt{d_i}V_{ij}$ for a unitary $V$. The weighted Cauchy
direction is $M_{ij}=z_{ij} V_{ij}/\sqrt{d_i}$ with $z_{ij}=A_i+B_j$.
Its weighted squared norm is at most one. If $D_X$ is this terminal's
defect, weighted projection gives

$$
D_X\ \ge\ 1.2\,e^2,\qquad e=\operatorname{dist}_F(X,\mathbb C M).
$$

This uses $v_{ij}\ge1.2$. Put $T=\|M\|_F^2$ and
$L=\operatorname{Re}\operatorname{tr}(V^*M)$. Check on all permutations
at the vertices, with $c=1.21$ and a positive $u$ chosen per triangle,

$$
4c(L-cT)\ge1.619^2,\qquad
4u(A_i-u d_i)\ge0.28^2T.
$$

Rounding $1/\sqrt{d_i}$ down is safe. Concavity in the parameters
and double stochasticity give both tests throughout. The first implies
$L\ge1.619\sqrt T$. For the second, write
$MV^*=\operatorname{diag}(d)^{-1/2}(\operatorname{diag}(A)+
V\operatorname{diag}(B)V^*)$. For a unit vector $x$ put
$w=\sum_i d_i |x_i|^2$. Testing against $\operatorname{diag}(d)^{1/2}x$
gives norm at least $(u w+0.28^2T/(4u))/\sqrt w$. Thus the least
singular value of $M$ is at least $0.28\sqrt T$.

Two consequences are used. Writing $s(X)$ for the least singular
value and $N(X)$ for the nuclear norm, one has

$$
s(X)^2 \ge 0.064 q-8D_X,\qquad
D_X<0.007q\ \Longrightarrow\ N(X)>1.56\sqrt q.
$$

Indeed $0.28\sqrt q\le s(X)+1.28e$. Square by Young with factors
$49/40,49/9$. For the second inequality $e<0.077\sqrt q$.
Project the test matrix $V$ onto the line of $M$ and its complement.
The complementary norm is below $0.62$ since $\|V\|_F^2=3$.
The modulus of its pairing with $X$ is at least
$1.619\sqrt{q-e^2}-0.62e>1.56\sqrt q$.

### Guessing a record

Suppose a selected output $Y$ on reference and logical Bob is bounded
above in positive order by $m\,\sigma\otimes\rho$ with both factors
of trace one. Decompose $Y$ into pure vectors with at most one
invertible coefficient matrix. In any pair of invertible matrices
the determinant polynomial has a complex root. Rotate the two
ensemble columns by a unitary to make one singular, and iterate.
This operation is performed on the accounted output, without changing
any physical control or cost. Every singular term pays the rank loss.

For the possible invertible term $X$, vector domination implies
$\operatorname{tr}(\sigma^{-1} X \bar\rho^{-1} X^*)\le m$.
Both factors must then be invertible. Cauchy against $\sqrt\sigma$
and polar duality imply $\|X\bar\rho^{-1/2}\|_1^2\le m$.
Pair with the polar unitary of $X$ and take the right singular basis.
For singular values $s_i$ and diagonal entries $r_i$ of $\bar\rho$
in that basis, scalar Jensen on the spectral expansion and Hölder give

$$
\|X\bar\rho^{-1/2}\|_1\ge\sum_i s_i/\sqrt{r_i}
\ge(\sum_i s_i^{2/3})^{3/2},
\qquad
\sum_i s_i\le q^{1/4}(\sum_i s_i^{2/3})^{3/4}.
$$

Consequently $N(X)^4\le mq$. Since $0.17(1.56)^4>1$, the
selected mass is at most $0.17m$ plus its available defect divided
by $0.007$. A common evaluated Bob price is linear on $Y$ and
dominates the minimizing price for every term of this new decomposition.
Granting validity for the overlap comparison only decreases the
defect available in this argument.

Reset the clock at arrival. Expose Alice readouts starting before
tick 3 first. A direct readout of an untouched message bit loses rank.
All other such readouts are disjoint from gates already using the
message. Their outcome choices can be fixed before evaluating those
gates. At the cut the reference and Bob are product after tracing all
Alice registers including the message. Alice-only gates or unobserved
disposals before this cut can equivalently be kept on her side.
Condition on coins and early records, and use the following counts.

* Count as $r$ the private observation bits starting at or after tick 3
  and available through launch of the last Alice report. Omit newly
  initialized zeros and already classical bits re-read without a gate.
  Include observed local stock. Every counted bit has readout time
  and either previous live stock or a preceding gate on its wire.
* Start counting reports at the first Alice message launched with a
  counted observation available. Let $b$ be the total paid Alice bits
  from then through the last Alice report, including unrelated ones.
  Earlier report contents can be simulated from the fixed data and
  Bob's record. Before the first new observation its time and choice
  do not depend on its result. If no such report occurs, Bob sees no
  new Alice information. Sum the unreported Alice operations on that
  record, granting validity. The remaining product can be decomposed
  into rank-one terms. Escape by a further send is separately charged.
* Write $J=1$ if Bob launches any gate or readout at or after receipt
  of the first counted message, and zero otherwise. An in-progress
  operation has fixed action through completion.

On any selected subset of the surviving single-R paths in a cohort
of mass $m$, each of the three sums weighted respectively by
$2^{-r},2^{-b},1-J$ is bounded by $0.17m+D/0.007$.
Here are the separate simulations proving this statement.

For the first replace each counted Alice observation driving the
classical controller by a fair guessed bit. Retain the actual outcome
in a hidden register and select agreement. For the second, give Bob
an independent fair bit tape for Alice's reports. Parse it in his
known code, selecting agreement. Invalid or unreachable guessed
prefixes simply stop. For a fixed tape Bob's evolution through his
own records is now a subinstrument independent of Alice's unknown
outcomes. In the first simulation he can compute Alice's messages
from the guessed observations and his own messages, with the earlier
data fixed. In either simulation, along any one Bob Kraus record
the selected Alice operations form a trace-nonincreasing instrument.
Sum over those Alice histories and trace Alice. This is dominated
by completing her instrument, leaving the product of the initial
reference and that Bob record applied to the initial Bob marginal.
The product masses sum to at most $m$. Use the same transported frame
for the identical Bob record. The record comparison above applies.
Average over tapes. The exact agreement weights are the stated powers
of two. For each tape the distinct selected histories are a subset
of the real histories, so their defect allowance is at most $D$.

For the third simulation follow Bob up to the first receipt. His
earlier choices including operations already in flight can be run
with the fixed data. On $J=0$ he has only the fixed output, untouched
by any newly started gate or observation. Ignore private timing of
discard on other wires, trace them all in a fixed basis, and keep
each resulting Kraus index separate across the grouped Alice records.
One may complete any pending observation whose result would have
been ignored. This is again a common Bob subinstrument, now without
any guesses. This proof would fail with a free selection of output
port.

## Post-flight accounting

For the counted, full-rank paths the debit before the early exception is

$$
94-32\,2^{-r}-24\,2^{-b}+13J.
$$

At least two gates must contribute. With one two-level gate each
computational row is a combination of at most two product rows across
the message cut. Trace unreported wires by computational refinement.
Through tick 3 both message wires must survive and both local memories
must each have dimension at least three. Losing either rank on a
refined path cannot be repaired locally. Count 24 for latency and
six live rails, two gates, and four per further tick for Bob memory
and latency. A Bob gate after first receipt gives 13 including three
ticks. A Bob observation gives at least 15 including two ticks and
its own instrument and bit. Charge this only once.

**Late readout.** Suppose the last counted readout starts at tick 6
or later. With two more ticks for measurement and three for the last
announcement, the base through that receipt is
$24+2+4(3+2+3)+5+4=67$. Add $3b$ and the measured-bit charges
and Alice live ticks from tick 3 onward. One simultaneous readout
gives $7r$ extra, since each bit has at least five live ticks from
tick 3 or from the start of its last gate if later. For several
readouts allow only two live ticks per bit, three additional live
ticks for one late bit and five for an extra round. These are
disjoint even on a reused wire by the re-read convention. Thus use
$\min(7r,4r+8)$. If charging a Bob operation after first receipt
would overlap the base wait, there must be at least two messages
and two readout times, $r,b\ge2$. In this case include another four
message units and drop the entire 13-unit operation charge. Relative
to the displayed debit use $4r+8+4-13=4r-1$. The rational checker
tests both inequalities on positive integers through 8 and verifies
the tails by differences.

**Early readout.** All counted observations start before tick 6.
Count $24+2+4(2+3)+5+4+4r+3b=55+4r+3b$. The charge for $J$ starts
no earlier than tick 8. The greatest shortfall is 11 units. If a
post-arrival Bob observation controls a message back to Alice before
her last report, the observation and message pay at least 14
additional units. If it starts after first receipt and supplies the
charge for $J$, allow for overlap. In that case the return message
and a further Alice report take six more causal ticks after the
observation, paying more than the missing 11. A Bob decision whether
to request further action cannot be conveyed by absence. If a branch
could make this decision on a new private result, its scheduled
decision message is paid on all outcomes at that decision. Independent
choices and results already available at arrival can be conditioned
first. Hence on the remaining short paths Alice's choice of the early
record can be followed without postselecting any new Bob measurement.
Ignore later unreported Alice work and keep Bob operations conditioned
on the resulting record for the terminal comparison.

### A cross outcome for a short path

Here are details of the private-history step. At arrival refine Bob's
existing record, including his local environment as needed for a pure
seed. Leave unused purifying wires on his side. Write the normalized
seed as $\sum_{j=0}^2 |j\rangle|\beta_j\rangle$, and let $\tau$ be
the smallest eigenvalue of the Gram matrix of the three vectors.
This is the **conditional** value at arrival. It can differ considerably
from the spectrum priced at dispatch. Include prior steering in this
conditioning. From arrival until the first result of a gate on the
message, other local operations can be ordered on their own side of
the cut. Unmeasured private environments can be retained for this
calculation.

The backward gate cones of observations starting before tick 6
cannot contain two successive post-arrival gates on one wire.
A new gate controlled by a measured result of the first could not
finish in time either. Gates on disjoint wires may precede arrival
or overlap the first gates. Absorb all such preparation on Alice's
side into her initial coefficients. For an early terminal trace
Alice's unused wires. Full rank requires **two disjoint couplings**,
one per message bit. With both bits in a single gate or one bit
unused a refined row has rank at most two. Each coupling must have
a changed pair of words $(0,u_0),(1,u_1)$ with $u_0\ne u_1$ on
its other wires. Otherwise its row factors on that bit. A rank-three
row must select a changed output of each coupling. A row unchanged
on one coupling fixes its message bit and loses rank.

At least one bit distinguishing the two changed words of each
coupling must actually be observed for this record. If none is
observed, the measured bits on that gate are constant on the
changed block. Their projections commute with the gate. Undo it
on the unobserved subsystem for the trace, refine the input bit,
and obtain rank at most two. A gate feeding no subsequent observed
data is treated the same way. Private measurements that control
later decisions are kept in the record, including those never sent.

Select the coupling of the high message bit. Look at its **first**
observation distinguishing the changed words. A good row selects
the word $(b,u_b)$. Associate to it the following unchanged row.

* If a differing bit of $u$ is observed then, keep $u_b$ and flip
  the message bit. This includes simultaneous observation of both.
* Otherwise keep $b$ and change $u_b$ to $u_{1-b}$.

This is a one-to-one pairing on the two possible changed outputs.
All earlier constant outcomes agree. Until a measured bit actually
distinguishes the paired rows their private classical choices agree.
If the other differing side is measured, the crossed outcome fixes
the message bit irreversibly. Indeed the two measured sides now
specify a combination outside the changed block. Its projection
pulls back through the gate unchanged. All continuations after that
disagreement have Bob rank at most two until another send. If there
is no disagreement, the crossed row is a computational refinement
of the same early stopping record. Its mass is again deficient.
No intervening gate on an unobserved part of this block can feed
an early observation. Such work can be postponed for the trace.
On disagreement all subsequent outcomes are included, including
departures to further gates or another send.

For precision about summation, unfold the first distinguishing
measurement as an ordinary tree of outcomes, with all simultaneous
bits grouped. Pair only on the specified gate, holding the other
registers as a vector. At a first disagreement the crossed prefix
is disjoint from every still compatible changed prefix. If both
sides were observed together, the two crossed prefixes are distinct.
If the observations were successive the first distinguishing result
already separates the two pairings. On reaching a crossed prefix
use the entire remaining mass there exactly once. To apportion it
among possible descendants of the good prefix one may run the good
prefix's remaining disjoint readouts and gates on the other wires,
summing a subinstrument. This is bounded by the crossed prefix's
mass even if the actual continuation there is entirely different.
When there is no disagreement, refine the unobserved part at the
end. This explains why a private choice to continue on a bad result
does not erase the charge. Terminal validity can only reduce reward.

Write $\alpha_{mn}$ for Alice's reference coefficient vectors at
the two changed input words of the respective gates, for a fixed
refinement of the other registers. Let $c_m,d_n$ be the two selected
gate rows. The good output matrix before Bob's final operations is

$$
X=\sum_{mn\ne11} c_m d_n\,\alpha_{mn}\beta_{2m+n}^{\,T}.
$$

For the paired row write $k$ for its $u$ index. Its message bit is
$1-k$. Its squared norm is at least
$\tau\|d_0\alpha_{k0}\|^2$, by the Gram lower bound. The term with
$n=0$ always exists, even with the forbidden word 11. Removing
the $(k,0)$ term of $X$ leaves rank at most two. Since $|c_k|\le1$
and $\|\beta_{2k}\|\le1$, the crossed mass is at least $\tau s(X)^2$.
These statements also apply when the two coupling gates are staggered.
An observation determining the choice of a gate must precede that
gate's start before tick 3. If it is unrelated to the pending coupling
it can be exposed first. A result from that coupling is too late.

The sum of smallest squared singular values cannot increase under
local refinement of a pure state of Schmidt rank at most three.
Use the opposite marginal on its old three-dimensional support,
padding with zeros. The smallest eigenvalue of a sum dominates the
sum of the minima by the variational formula. Repeat on each side
as required. For a higher-dimensional ambient system use the actual
support, or zero when rank has already dropped. This supplies both
the comparison from $X$ through Bob's decoding and the comparison
from the arriving seed through arbitrary local operations across the
Bob versus reference-plus-Alice cut. On a second send stop the latter
comparison just before transmission and drop its nonnegative tail.

For cohorts with $\tau\ge0.05$, let $q$ be surviving short mass and
$Z$ the charged crossed mass. Summing the preceding inequalities gives

$$
0.06 Z\le D,\qquad
Z\ge0.05(0.064 q-8D).
$$

For cohorts with $\tau<0.05$, write $m$ for their entire mass.
A second-send mass at most $D/0.06$ may escape. The arriving tail
then implies $0.05m\ge0.064(m-D/0.06)-8D$.
Rank losses and rejected components also satisfy the terminal tail
inequality with zero tail. The argument accommodates arbitrary
conditioning before arrival. Using the full $D$ in each estimate
is conservative.

### Summing the debit

For the three guessing estimates use $69D/0.007$ units of reserve.
Pay at most $(88+24+107)D/0.06$ units for exceptions, covering
a missing prepayment, flight occupancy, and the entire post debit
even on a second send. Pay 11 times the preceding upper bounds on
$q$ and $m$ for the early exception. Multiplying all these units by
$10^{-5}$ consumes less than $D$. In the surviving charge the three
guessing allowances leave $107-69(0.17)=95.27$ units per starting
mass. Use 95. The [Lean arithmetic](Debit.lean) isolates these
implications from the physical hypotheses.

## Pre-flight accounting and the common slope

Before any send condition on independent choices and exposed Bob
records. Up to the first input-connected Alice readout, hidden
operations on Alice preserve the initial reference in sum. For this
cut an uncorrelated observation can be exposed first if its measured
wires have no directed input dependence. Even a measurement on
pre-entangled local stock disjoint from an input operation can be
moved before it. Do not condition away a prior readout that controls
this choice. Use the first such controlling readout instead.
Unreported irreversible losses can be left unrefined until the
relevant cut. Without input-dependent classical information a first
R is handled on the **whole** cohort by the parent product table
`unconditioned` at the fallback vector below. No-send decisions use
the product bound and a first F uses the original forward tests.
There is no selection of the no-message subset by unannounced data.

If a probe is followed by a paid report before dispatch, expose
the public schedule and Bob's private course only up to the first
receipt that can depend on it. That course can be sampled without
Alice's result, since the systems are product before communication.
A first probe incapable of retaining rank three on any outcome uses
the fallback vector directly. On its R histories use the rank loss
or second-send reserve to cover the premium and vector difference.
Otherwise the first input-connected readout requires two surviving
memory wires throughout and a third for at least the last three
gate and two measurement ticks. Indeed two occupied bits alone
followed by fixing one bit leave dimension at most two. A newly added
third wire has to enter a gate to help. If already introduced it must
stay live while carrying that dimension. Apply this count to the
last gate feeding the probe, with overlapping work on the two
surviving wires counted just once. If those wires could have been
lost on a private outcome, cut at that earlier input-dependent
observation. All these costs through the first readout precede the
choice on its results. Add the mandatory three ticks of report
latency and seven message units, but no Alice storage in this wait
on the common cohort. Thus the cached common part is
$10+15+1+7+6+7=46$. With fresh initialization the first causal
interaction with an additional wire finishes no earlier than
tick 6. The corresponding common part is 58. On an actual rank-three
dispatch at time $l$ count at least $4l+20$ on Alice and the clock,
including the report, the gate and the extra five live ticks.
In particular $l\ge8$ cached and $l\ge11$ fresh.

| Case | Cached common $C$ | Cached pre $P$ | Fresh common $C$ | Fresh pre $P$ |
|---|---:|---:|---:|---:|
| Ready | 60 | 75 | 69 | 84 |
| Later | 46 | 80 | 54 | 88 |

For the cached case condition on Bob through tick 8 before using
any new information at that tick. Select **ready** if he has paid
at least 14 units in live memory and gates by then. With fresh
initialization use tick 11 and threshold 11. Conditioning can be
done on the pre-receipt course even if Alice privately ended her
own work earlier. The first paid report and clock are common. No
such test uses the result of the report.

Here are the Bob counts. At dispatch a rank-three seed requires four
nonconstant wires, two transmitted and at least two retained. A
nonconstant fresh wire has at least three live gate ticks. The
following count also handles stock consumed in a preparation.

For $l\ge9$ consider the last three ticks before dispatch. All four
chosen wires are live throughout that interval, since a nonconstant
fresh output must already have started its final gate by its beginning.
Every gate finishing after the cut belongs to one disjoint layer.
All its quantum inputs and all nonconstant spectator outputs were
available by the cut. A rank-three seed requires at least **six**
Bob live ticks through the cut in addition to the twelve after it.
Otherwise no stock wire could still be present at the cut, including
wires in unfinished gates. No gate with two or more inputs could
have completed before or at the cut. At most one one-bit gate could
have completed. In a refinement of earlier discards the only possible
nontrivial preparation entering the last layer is then a single
bit in superposition, with all other fresh inputs computational.
An unfinished gate has its inputs from its actual start, so this
reasoning also covers gates straddling the cut.

Each disjoint gate from computational inputs creates at most two
words. On the possible exceptional bit the two incoming words differ
on only one side of the cut between the message and retained system.
A two-level gate can add at most one other word. This still gives
Schmidt rank at most two. Computational readouts and refined discards
select local factors. The product of the disjoint ranks is a power
of two, at most three on the allowed alphabet. It cannot equal
three. This argument applies term by term even with classical
selection. It proves the six-tick claim. Thus four fresh nonconstant
outputs require 18 live ticks and at least two gates. A lone gate
on four fresh output wires from zero would be insufficient. One
surviving stock output and three fresh require at least $l+9$ live
ticks and a gate. With two or more stock outputs count at least
$2l+6$ live ticks. In particular at $l=9$ the total is at least
19, and by tick 8 at least six plus eight live ticks were already
paid. At $l\ge10$ the total is at least 20. In the fresh case $l=11$
already requires at least 20 at tick 11.

For $l=8$ the preparation needs at least two stock wires carrying
information to the final layer. All gates involving a fresh wire
can only occupy one layer along each dependency chain, as the first
fresh initialization finishes at 3. With zero or one stock bit
feeding those gates the same two-word argument rules out rank
three. If both stock wires survive, pay $2(8)+6+1=23$ or more.
A stock wire consumed in a gate involving fresh wires lasts at
least six ticks. With one surviving stock wire and one consumed
one this gives at least $8+6+9+1$ and with two consumed at least
$12+12+1$. Stock-only operations earlier than these gates can be
absorbed into the stock state. These facts give the table, with
some common charges rounded down. During flight count $8t$ on
surviving histories, comprising two flying bits, two Alice memory
bits, two Bob memory bits and latency. No second-flight wait is
added.

For each row of the table set $Y=y-(0,2C,2C)U$.
The checked no-send and all first-F bounds hold at $Y$. The
unconditional table also passes. On a probe cohort use the
unshifted $y$ and charge $C$ once including skips. Its score
ceiling is $y\cdot\lambda-CU=Y\cdot\lambda$. The premium plus
the common part is exactly $P+95+8t$. Both timing cases use
the same $a$, so the larger ceiling $B$ applies to the whole
mixture even when conditional fidelities differ. This common slope
is essential. The cost lower endpoint is $0.9a-B$ and the possible
score improvement is bounded by $P_{\rm circuit}+B-a f_{\rm floor}$.
All arithmetic is rational after candidate discovery.
