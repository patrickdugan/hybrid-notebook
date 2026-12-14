# Effective stopping for cyclic control

The [prepared model](THEOREM.md) and [AT-06 menu](../arith_tensor_06/GRAPH.md)
are the inputs. The value is the supremum over **finite** terminating
policies. The objective is expected terminal score in $[0,A]$ less
all expected charges. A flagged abort is always available at zero
additional charge. The controller knows the problem, initial density
and public history. An instrument produces one successor per observed
outcome. The density of that successor sums all its hidden Kraus rows.
Nothing grants a decision based on a particular hidden realization.

## 1. Finite paths, support and rates

For each vertex reachable from any segment entry, take every pair of
distinct singleton row labels, or take the family of all singletons.
Apply an edge by replacing each set with the union of its positive row
supports. This follows from expansion of a nonnegative finite sum.
Identical sets may be merged since they have identical successors and
do not change intersections. A common element persists through the
next edge by stochasticity. The surviving graph therefore records
exactly those prefixes whose product rows still have empty intersection.

[The verifier](supports.py) reconstructs the reachable domain from the
problem and the supplied entry set. It checks a rank for every reachable
bad family and rejects extra states. Each rank must equal the maximum
of zero and one plus each bad successor rank. Decrease forces a DAG.
Following a maximizing successor shows tightness. The least positive
block length is one plus the maximum root rank, with one used for an
empty root set. Products of a nonexistent length impose no obligations.
A countercertificate instead gives a valid singleton root, an admissible
prefix and a nonempty loop returning to exactly the same bad family at
the same vertex. Repetition and truncation give a bad word at every
length. A failed window theorem says nothing about a particular initial
state's optimal value.

A family can be tested **without** searching the larger all-row graph.
If every legal $b$-block is pairwise scrambling on $d>1$ labels, set
$k=\lceil\log_2 d\rceil$. Fix any legal word of $kb$ edges. Pad the
starting labels by repetitions to $2^k$ leaves. Merge each pair to a
shared output of the first block, then merge their representatives in
the second block, and continue. For equal labels, take any positive
successor. Representatives are paths in the *same* block sequence.
The final column is positive for every input. Thus the two uniform
existence tests agree and
$$
 b_{\rm pair}\le b_{\rm common}\le
 b_{\rm pair}\lceil\log_2 d\rceil.
$$
For $d=1$ both lengths are one. This equivalence does not identify the
two coefficients on an individual product. A pair certificate gives
a fallback if the larger family search exceeds its budget.

Let $q$ be the least positive entry, or one if there are no edges.
Every positive entry at length $h$ is at least $q^h$. If each pair has
a shared column with mass at least $u$, the row averages of any test
$f\in[0,1]$ differ by at most $1-u$. Remove the same $u$ at that column
from both rows. Subtracting the smallest row average and rescaling by
$1-u$ now gives a test in the unit interval. The constant case costs
zero. Taking the supremum of test differences yields total variation
contraction. The exact coefficient uses the sum of coordinatewise
minima for each pair. The verifier can bound this by $1-q^h$ or
enumerate all legal products with exact rational arithmetic.

For a blind segment longer than $bn$, retain the last $bn$ edges.
A simple path from the entry to the suffix's starting vertex has
at most $m-1$ edges for $m$ vertices. It ends at the same vertex
and uses only legal, free, within-component actions. Distances at
the start of the common suffix are at most one. Applying its $n$
blocks leaves distance at most $\kappa^n$. In the classical terminal
case the verifier also computes all short rewards and compares each
suffix's maximum row reward to execution after a shortest prefix.
The maxima give an unconditional bracket, even if contraction fails.
At length zero include the start and every reachable suffix vertex.
The witness is executable. An absent witness means abort.

### Audit of the preparation

The original JavaScript generator and the Python checker agree on all
240 generated instances. The standalone prepared cycle validator
accepts singleton masks 1 and 4 for a two-label alphabet. On the
matrix with both rows $(1/2,1/2)$ a one-edge prefix turns the
out-of-range mask into the empty set, which can spuriously cycle
forever. The correct minimum length is one. The new verifier validates
the mode, label range, canonical families, edge incidence and every
step. The eight pinned inputs remain unchanged. Use the new checker
for externally supplied proofs. The small graph proof generator raises
the explicit Limit exception on exhaustion. Callers must treat it as
inconclusive. A rejected or incomplete witness cannot establish a
negative result.

## 2. Complete contraction and a strict separation

Order the joint state as inaccessible or untouched memory $E$ followed
by active memory $A$. The automatic checker uses the entire local pair
as active memory and never drops Bob or any other side register.
For the input-major unnormalized Choi matrix $J$ of a complete block,
verify exactly
$$
 \operatorname{Tr}_{out}J=I,\quad H\succeq0,\quad
 0<t=\operatorname{Tr} H\le1,\quad J-I\otimes H\succeq0 .
$$
The residual has output partial trace $(1-t)I$. By the finite-dimensional
Choi criterion it is CP and after division by $1-t$ it is a channel
when $t<1$. At $t=1$ its PSD trace is zero so the residual vanishes.
The subdensity $H$ can be singular. Composition propagates every matrix
unit through each channel with all hidden rows summed. Tests apply to
**every** legal block at the layer. For a measure-and-prepare edge the
entire Choi matrix must be diagonal before using the support checker.
An arbitrary unitary can have fully mixing basis statistics.

On a joint input the reset term equals $X_E\otimes H$. It cancels for
states with equal full untouched marginal. For a joint test
$0\preceq T\preceq I$, the adjoint of the residual trace-preserving
channel pulls $T$ back to another such test. Thus on this fiber the
supremum of test differences contracts by $1-t$, also with arbitrary
ancillas. For normalized densities that supremum equals half the trace
norm by the positive spectral projection of the difference. The
untouched marginal is invariant under a complete channel, so all
shortened blind prefixes meet the premise. Individual charged
measurement outcomes can steer the reference. The next segment starts
a new comparison on its own input. Equality of just the active
marginal would be insufficient.

**The classical coefficient can actually fail on the fiber.** Take
six output labels, the unordered pairs of four symbols. Input $i$
chooses a uniformly random pair containing $i$. Append duplicate
copies of rows zero and one to make a square six-state channel.
Distinct original rows overlap on exactly one column of mass $1/3$,
so $\delta=2/3$. Input X puts probability $1/2$ each on labels 0
and 1 with qubit reference states $|+\rangle,|-\rangle$. Input Y
uses labels 2 and 3 with $|0\rangle,|1\rangle$. Both marginals are
$I/2$ and the initial distance is one. On output pair 01 use the
identity test, on 23 use zero. For each cross pair use the qubit
projector with Bloch vector $(\pm3/5,0,\mp4/5)$, the first sign
matching the X label and the last opposing the Z label. The advantage
is $1/3+4(7/60)=4/5>2/3$. [The matrix witness](boundaries.py) checks
positivity, both marginals and the difference exactly. The joint test
witnesses a norm inequality. It is unavailable to the controller.

## 3. Paid actions, rotations and mixing

Write $d>0$ for the minimum paid fee and $C$ for the maximum. Fees
are conditional expectations in operator order. The two estimates
from the preparation are retained. The [AT-04 stopping audit](../arith_tensor_04/STOP.md)
also gives the sharper loss $g_K=A(1-d/A)^{K+1}$ for $A>d$.
If $A\le d$ the first paid step can be replaced by abort. To see
the extra exponent, for any full tree with value $v$ construct a
capped tree of value $w\ge0$ satisfying
$v\le(1-t)w+tA$ for $t=(1-d/A)^{K+1}$. At the first disallowed
payment use $v\le A-d$. At a retained payment average the children
with their common exponent and subtract the charge. For child factor
$s$ this gives at most $(1-s)(\bar w-c)+s(A-d)$. Use
$w=\max(0,\bar w-c)$ and $1-s\le1-s(1-d/A)$. At a free action
the children have the same cap and their estimates average.
No hidden-row pruning occurs. [Paid.lean](Paid.lean) proves the
normalized construction on the parent visible outcome tree.
The algorithm uses the minimum of all three proven estimates.

The [level checker](channels.py) permits arbitrary paid branches.
A free action either descends strictly at every outcome or stays in
the current level. Within a level allow one of the following.

* Blind mixing with an all-word Choi proof or with diagonal Choi maps
  and a uniform support proof. An exposed coin can be ignored here
  only if each normalized CP map and destination coincide. Taking a
  best continuation then dominates the mixture at the known input.
* AT-07 local random phase loops with the prescribed legal generator.
  Reveal a random phase only for the upper comparison. Each refined
  outcome probability is input independent. A best deterministic
  phase and continuation dominate the average. For every desired
  phase the parent polygon construction implements a convex
  combination of legal powers whose channel is that phase with weight
  $1-e$ and dephasing with weight $e$. Some actual power is at least
  as good as this combination. No hidden observation is implemented.
* A single qubit vertex with both kinds of loops. Each mixing map
  must commute on all matrix units with the prescribed generator.
  Its three distinct superoperator eigenvalues split the diagonal,
  upper and lower coherences. Hence the map commutes with every
  diagonal phase, including on extension by an identity. Move all
  relaxed turns to the end of the blind word, shorten its mixing
  part and implement a single phase. This also permits nonunital maps.

For $l$ levels count at most $l-1$ descending edges per paid interval.
Sum the bounds $m_j-1+b_j n_j$ for mixing visits and the turn counts
for all phase visits. Call the total $S$. Let $e$ sum the individual
$\kappa_j^{n_j}$ and phase radial deficits. Hybridize one interval
at a time in the capped policy. With $i$ payments left, every fixed
continuation has a score effect between $-iCI$ and $AI$ by the
parent [effect construction](../arith_tensor_07/Effects.lean).
Shifting and normalizing bounds a perturbation by $(A+iC)e$.
Alternative histories are weighted by their actual reach, summing
to at most one per stage. A changed state never licenses changing the
policy based on an unobserved outcome. Virtual original histories
can select the same continuations. Consequently
$$
 N=K+(K+1)S,\qquad
 0\le V-V_N\le E_{\rm paid}
  +((K+1)A+CK(K+1)/2)e .
$$
The phase mesh and paid/free hybrid argument require the full
permissions at the encoded control vertex. Shortening cannot erase
a physical clock tick, resource usage or a private record with
independent future consequences.

[The compiler](compiler08.py) builds a finite DAG of reachable
normalized densities and stores a value per depth and state. Each
outcome is weighted by its trace before addition and the parent
fee is subtracted once. Zero mass has a zero density placeholder.
The checker rebuilds the reachable layers, checks every stop and
action inequality and adds the structural loss only at the full
certified horizon. The separate AT-06 forward executor checks the
actual unnormalized program, including the summed accepted and
failed reference matrices. Short searches may use independent
AT-06 plane or AT-07 disk witnesses, or retain the trivial upper
one. Limits can return UNKNOWN. The horizons prove effective
termination as the search budgets grow, not polynomial running time.

### Strict constraints

Under the [AT-04 strict feasibility hypotheses](../arith_tensor_04/STOP.md)
a free whole-policy coin is available. For a strict feasible plan of
cost $C_s$, lower bound $L$, fidelity slack $s_f$ and simultaneous
resource slacks $s_j$, the nonnegative multipliers obey
$\alpha s_f+\sum_j\lambda_j s_j\le C_s-L$ at a dual maximizer
for either problem once the horizon contains that plan. Use the
uniform reward cap $(C_s-L)/s_f$ and increase the maximum charge by
$\sum_j(C_s-L)q_{j,\max}/s_j$. The same proof works with a possibly
loose reward cap. Apply the uniform scalar comparison before taking
dual suprema to bound the difference of minimum costs. Scalar resource
fees in [the checker](constraints.py) occur only at paid actions.
The checker uses $L=0$ for this rate. Its separate feasible mixture
and Bellman Lagrange bound remain valid without strictness.
The direct dual checker uses $0\le\alpha\le1$ to fit the existing stop
interface. The theoretical uniform cap is not so restricted.

At an endpoint, free blind mixing from state zero towards uniform
with a terminal reward on state one approaches $1/2$ but never
attains it at finite depth. Adding a paid exact $1/2$ exit of cost
one makes the endpoint feasible at cost one while every lower
threshold costs zero. Vanishing scalar error alone cannot certify
hard feasibility. Zero slack on any required ceiling likewise
disables this rate even if a different argument solves the instance.

## 4. Distinct visible coins require a different stopping proof

A free fair coin that prepares the announced basis state contracts
completely conditional on each outcome. Yet waiting for a favorable
announcement beats stopping after one toss. The blind shortest-prefix
argument fails because the controller can choose *when* to stop.

[The public-coin solver](public08.py) allows a finite graph with
only free actions, with state-independent public probabilities
$p_j>0$. It checks each outcome's Choi partial trace is $p_j I$,
then verifies a common reset rate $\kappa<1$ for each **normalized**
outcome channel. Different outcomes may have different channels and
successors. Every internal Kraus alternative remains hidden.

Take the exact history while shorter than $n$, then retain its last
$n$ triples of vertex, action and outcome. At a long key, replay from
the original reference marginal tensored with the maximally mixed
memory at the oldest retained vertex. The resulting proxy density
differs from any true density at this key by at most $e=\kappa^n$
in trace distance. The reference is unchanged on every normalized
outcome. Transition probabilities in this finite MDP are exact and
independent of the omitted history. Any original policy, including
one using its entire public history, has a policy with identical
history probabilities in this MDP and conversely. Reward error occurs
**only once**, at termination. It does not accumulate during waiting.

Start with an immediate optimal proxy stop at each key, including
abort. Evaluate the current stationary policy by rational linear
equations. Switch one state to a strictly better action when possible.
The policy remains proper. Otherwise a new closed nonterminal
recurrent class must contain the switched state. Averaging the old
values against its positive stationary law gives a strict improvement
over the same average, a contradiction. Properness makes the transient
system invertible with nonnegative inverse by its geometric series.
Thus each switch increases at least one value and decreases none.
There are finitely many stationary policies. At termination the prices
satisfy every Bellman inequality, so induction bounds even finite
history-dependent policies. The terminal-time tails of the proper
policy tend to zero. Compute them exactly and truncate to flagged
abort with survival at most $s$. The true optimum is at most the
proxy price plus $e$, and the program attains at least that price
minus $e+s$. Taking $2e+s$ below tolerance is effective with growing
budgets. For a supplied certificate the verifier needs only the price
inequalities and actual program, independent of the policy solver.

The supplied fair announcements update the score coordinate by
$x\mapsto x/16+(15/16)f$ with $f=1/4$ or $3/4$. Coarsening them into
one hidden outcome fixes the input $I/2$ and the value $1/2$. With
visible outcomes the value is $3/4$. A long favorable streak
approaches that level from below and occurs with probability tending
to one over independent disjoint blocks. All finite truncations
preserve the failure probability. This solver handles a separate
all-free menu. It does not shorten arbitrary observed segments inside
paid intervals.

## 5. Piecewise forward invariants

[The verifier](regions.py) takes an actual density and free blind
Kraus menu. Each $d$-dimensional vertex has $d^2-1$ real traceless
Hermitian coordinates plus a homogeneous mass coordinate. Use the
first $d-1$ diagonal deviations from mass divided by $d$, then each
upper entry's real and imaginary parts, then mass. The dual synthesis
basis ends in $I/d$. Applying the supplied action to all these basis
matrices determines its real linear matrix $T$ exactly, including
nonunital offsets. Initial positivity, normalization, completeness,
reference lifting and stop effects are checked against the menu.
Outer regions may include nonphysical vectors. Only reachable states
must be physical, by complete positivity and trace preservation.

Each vertex carries a union of pieces. A piece is an intersection
of $z^T F_i z\ge0$ at final coordinate one. The top-left block
of each symmetric rational $F_i$ is negative semidefinite. Singular
cylinders, halfspaces, affine equalities and ellipsoids are allowed.
For every source piece and action choose one target piece and require
for every defining target form $G$
$$
 T^TGT-\sum_i w_iF_i\succeq0,\qquad w_i\ge0.
$$
For each stop use the homogeneous form of $U-f(z)$ in place of
$T^TGT$. The root belongs to its specified piece. Evaluation on
a member proves every implication by induction. The piece index
only witnesses coverage and is unavailable as a control signal.
Exact rational Schur elimination requires a zero pivot to have
a zero remaining row. No necessity is claimed. The two-vertex
qubit example uses two disks at opposite fixed diagonal deviations
and a zero-tariff abstract X interchange. The three-label example
preserves $\operatorname{tr}(\rho^2)\le3/8$ and reaches population
$1/2$ after a permutation. These are forward-state bounds, distinct
from the parent disk of score effects.

## 6. Hidden-state gap reduction

The external input is [Rote, MFCS 2025, Theorem 1(a) and
Section 5.1, Theorem 7](https://drops.dagstuhl.de/storage/00lipics/lipics-vol345-mfcs2025/html/LIPIcs.MFCS.2025.86/LIPIcs.MFCS.2025.86.html).
The former gives strict-cutpoint undecidability at $1/7$. The latter
presents the Gimbert–Oualhadj amplification. We also give a direct
variant at output threshold $1/2$ to isolate the information flow.
If necessary a dummy start with zero acceptance can require a
nonempty original word by applying the original initial distribution
and first letter together.

[The executable construction](amplify.py) has $d+4$ states. Split
the initial mass equally between a live copy of the automaton and
a comparison state. A trial consists of subwords delimited by check,
then a final subword delimited by end. The positive branch passes a
subword $u$ with probability $p(u)$, the other with probability
$\lambda$. A check restarts each passing branch on the same side.
Failures wait in a dormant state. An end routes passing branches to
absorbing yes and no respectively and restarts all remaining mass as
a fresh trial. No announcement is made. The end and check symbols are
selected letters of the sealed menu. Each completed trial transfers
fractions $\prod_i p(u_i)/2$ and $\lambda^k/2$ of its entering mass
to yes and no. Empty subwords are permitted and an unfinished trial
adds no acceptances.

If all words score at most $\lambda$, accumulated yes mass never
exceeds no mass. Otherwise repeat a strict word $k$ times per trial.
The ratio of yes to no increments grows geometrically in $k$.
With sufficiently many trials the live remainder tends to zero.
The supremum is one. Rational matrix entries admit exactly the
hidden rational Kraus expansions of [AT-07](../arith_tensor_07/blind.py).
At the single control vertex every letter has one visible successor.
Finite deterministic policies are words with an acceptance test or
abort. Independent coins produce convex mixtures. The amplified
**menu is fixed during a run** and can vary across instances. This
does not prove hardness of approximating one fixed transition tuple.
Deciding exact threshold equality is distinct from approximation.

Exposing the automaton state, an internal yes/no transition, a private
Kraus record to a party that chooses the next letter, or a new action
that can reset or inspect the memory invalidates this word argument.
A party's private access matters even if another party never learns
its observation. In the legal grouped binary example the value is
$1/2$. Splitting the group permits separate choices and gives one.
The reduction makes no claim about unrestricted access to hardware.

## 7. Unequal reference weights

Retain AT-07's finite padded two-party record model, complete local
splits, receiver-specific prefix decoding and legal answers. Use the
right-action convention of [BellRun](../arith_tensor_07/BellRun.lean).
Let $X_0$ be the physical amplitude and write the normalized target
as $(W\otimes I)\Omega$ where $\Omega=\sum_i|ii\rangle$ is
unnormalized. Set $X=X_0(W\otimes I)$ solely for evaluation. Left
Alice actions associate through this product. Every right receiver
action commutes with the reference factor. Consequently the Bell
pairing of the filtered Gram of **each real leaf** equals its physical
target overlap without any physical action on the reference.

Suppose $X^*X\preceq I\otimes B=Z^*Z$ with $B\succeq0$. Padding
Alice's row dimension is permitted when the instruments are extended
completely on unused dimensions. For any fixed simulated tape, keep
each Bob row separate. The parent's selected Gram is dominated by
the full product for that row on X. Congruence preserves the order
to the simulator Z. The Bell evaluation of a product $I\otimes D$
is $\operatorname{tr}D$. Bob's summed simulated mass is bounded by
the simulator's input mass by completeness, including failed
decodings. Divide by the positive output dimension and average on
fair tapes. Each real leaf contributes exactly its prefix probability.
Thus for the subnormalized real-leaf fidelities,
$$
 \sum_i 2^{-|w_i|} f_i \le \operatorname{tr} B .
$$
For a product marginal $\sigma\otimes\rho$, take
$B=\lambda_{\max}(W^*\sigma W)\rho$. For aligned source weights $p$
and target weights $q$ the normalized cap is $\max_i p_i q_i$.
Zero eigenvalues cause no division. For equal source and target,
the cap is $\max_i p_i^2$, attained without any bits by outputting
a maximizing basis label. In particular $p=(4,4,1)/9$ gives
$16/81>1/9$, ruling out the flat constant. The twelve-row filtered
example has weighted overlap $7/90$ and verifies both the full
reference marginal and each of eight individual tape budgets.

The simulator is an order bound, not a replacement physical input.
A prior Bob seed minimum can fail after private selection. The
preserved AT-07 example has selected crossed mass $1/120000$ versus
the invalid stale lower $1/18000$. Summing the complementary row,
or legally conditioning first with minimum $1/201$, repairs the
comparison. No claim here converts arbitrary timed physical
histories to the padded model or reduces any priced calendar gate,
waiting time, message or disposal.
