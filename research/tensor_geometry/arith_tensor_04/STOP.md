# Stopping at a hard fidelity threshold

The preparation's count envelope and [continuation](CONTINUATION.md)
inequality (7) are valid with the following conventions. There is a
sharper universal value bound. It comes from keeping track of both
the value lost and the deficit from the largest possible reward.

## Model and audit

Use finite trees, normalized conditional values at positive-mass nodes,
an all-run reward $f\in[0,1]$, additive nonnegative charges $C,q_j$
and a fixed input, target and menu. All sums in the objective are
expectations. Actions marked counted have immediate conditional cost
at least $\delta>0$ in $C$. Count the action before seeing its outcome.
An uncounted action may also cost money. At every decision history
one may instead terminate with a flagged failure, zero reward and zero
additional charges, including every priced resource. A free shared
coin may select a whole tree without using depth. Constraints compare
expectations over that coin. Hard pathwise constraints and exact
equalities such as the full reference marginal belong in the admissible
class. Require that mixing and abort preserve that class. No coherent
choice of schedules or restart of the unknown state is allowed.

Only apply the pruning argument at histories where this abort is
available. If a private decision would require a paid notification to
terminate, free pruning there is an additional hypothesis. The direct
matrix bounds below need no pruning. Classical communication is free
in the benchmark. The separate calendar charges communication explicitly.

For scalar reward at most $A$, pruning negative continuations leaves
conditional expected future cost at most $A$ at *each* remaining node.
Writing $B=A/\delta$ and $S_i=\Pr(N\ge i)$, summing conditional
tail bounds at the histories immediately after action $i$ gives
$\sum_{j>i}S_j\le BS_i$, including $i=0$ at the root. Before action
$i\ge1$ it gives $\sum_{j\ge i}S_j\le BS_i$. Zero-reach histories
need no conditioning. For $B<1$ no counted action survives. Otherwise,
if $S_1>0$, the shifted survival sequence $S_{i+1}/S_1$ obeys the
first bound with parameter $B-1$. The reversed-prefix recurrence in
[Theorem §1](THEOREM.md) follows by taking the larger of monotonicity
and the prefix sum divided by the parameter. It stays at one through
its floor, including integral endpoints, then grows geometrically.
The zero parameter has no tail. Normalizing the extremal reversed
sequence attains the probability bound. These checks justify (1)–(2)
and the preparation's exact rational cutoff, including $K=0$.
A free discard preserves the **summed** reference marginal by trace
preservation. Pruning a constrained primal can destroy its fidelity.

## A sharp scalar value bound

For $A>\delta$ put

$$
g_K=A(1-\delta/A)^{K+1}.
$$

Put $g_K=0$ for $0\le A\le\delta$. For unrestricted and capped
scalar suprema the universal estimate is $0\le V-V_K\le g_K$.

Fix a tree and its full value $v\le A$. At cap $K$ follow it until a
counted step would exceed the cap, using abort there. Also replace a
negative capped continuation by abort whenever useful. Write $w\ge0$
for the resulting value and $D=v-w$. Prove together

$$
D\le g_K,\qquad (A-g_K)D\le g_K(A-v).
$$

A terminal has $D=0$. Mixtures preserve the two affine inequalities
by averaging. At an uncounted toll $c\ge0$ the value $v$ drops by $c$
and the difference $D$ cannot increase. It is legitimate to average
the physical outcomes first and subtract the toll at their parent.
This does not give the controller advance knowledge of outcomes.
When the first paid step is cut, $D\le v\le A-\delta$. This implies
both inequalities for $K=0$. For a retained paid step write
$g=g_{K-1}$ and $g'=g(1-\delta/A)$. The children imply

$$
(A-g)D\le g(A-v-\delta),\qquad D\le v.
$$

Adding $gD\le gv$ gives $D\le g'$. The new deficit slack
$g'(A-v)-(A-g')D$ equals the slack of the first displayed inequality
plus $(g-g')(v-D)\ge0$. This proves the induction even if $D<0$.
For $\delta\ge A$ aborting immediately before the first counted
action cannot hurt. Take the supremum over finite trees. No optimizer
or bound on unpriced classical depth was required.

**Sharpness for abstract scalar trees.** Give the controller $K+1$
successive opportunities at toll $\delta$. At each of the first $K$,
reward $A$ and stop with probability $\delta/A$, otherwise proceed.
The final paid step pays out $A$ surely. Abort is always available.
With cap $K$ the optimal value is zero. Without the cap the last step
is worth $A-\delta$ and each previous step multiplies continuation
value by $1-\delta/A$. The loss equals $g_K$. This construction does
not imply a quantum lower bound on necessary rounds.

## Several ceilings and exact feasibility

Minimize $C$ under $g=(f_*-f,q_1-b_1,\ldots,q_m-b_m)\le0$.
Call the infima $M$ and $M_K$. Assume one tree of depth $K_s$ and
cost $C_s$ has $g_i\le-s_i<0$ in *every* coordinate, with $s_0=s_f$.
Take $K\ge K_s$ and $0\le L\le M$.

1. In either class add the nonnegative orthant to attainable $(g,C)$
   and close the resulting convex upper set. At $g=0$ the least cost
   in the closure is still the feasible infimum. Indeed a sequence
   approaching a point there has actual violations at most $\epsilon$
   tending to zero. Mix with the strict tree at weight
   $\epsilon/(\epsilon+\min_i s_i)$. All coordinates become feasible
   simultaneously and the added cost is at most that weight times
   $C_s$. The depth of the mixture is the larger of the two depths.
2. At the resulting boundary point a supporting normal exists. One
   construction takes points below the infimum, projects each onto
   the closed convex upper set and takes a convergent subsequence of
   the unit vectors from point to projection. Nonnegative directional
   derivatives of squared distance along segments give the support
   inequality in the limit. Upward closure forces nonnegative
   coordinates. A zero cost coordinate would contradict strict
   feasibility, since some other coordinate would have positive weight.
   Normalize the cost coordinate to one.
3. Thus for $\alpha,l_j\ge0$ and
   $V=\sup(\alpha f-C-\sum_j l_jq_j)$ the dual
   $\sup(\alpha f_*-\sum_j l_j b_j-V)$ equals $M$ and has a
   supporting multiplier. The same holds with the cap. Evaluating
   either dual at the strict tree rules out any improving multiplier
   outside the common compact simplex
   $\alpha s_f+\sum_j l_j s_j\le C_s-L$.
   In particular $\alpha\le A=(C_s-L)/s_f$.
4. At a capped supporting multiplier, write
   $b=\alpha f_*-\sum_j l_j b_j$. Then $M_K=b-V_K$ and
   $M\ge b-V$. The priced tree has terminal reward at most $A$ and
   the same counted toll floor. Apply the scalar result to obtain

$$
0\le M_K-M\le V-V_K\le g_K.
$$

Only capped support and unrestricted weak duality are needed in step 4.
The cutoff is the maximum of $K_s$ and the **first** nonnegative $K$
with $g_K\le\epsilon$. [bounds.py](bounds.py) brackets by doubling and
bisects using fractions. A ceiling rounded upward for $A$ is safe by
monotonicity. For $A=0$ the zero reward case applies directly.
These are infimum bounds. Producing a circuit still needs a feasible
point. A cap on sends cannot limit the number of free instruments.

### Endpoints

* For every $n$, a free compulsory coin announces a rare history of
  probability $1/n$ needing $n$ unit-cost actions for success. Otherwise
  success is immediate. Perfect success costs one and every smaller
  cap is infeasible at threshold one. At target $1-1/n$ aborting the
  rare history suffices. A small scalar error cannot certify the endpoint.
* A zero ceiling can cause a genuine duality gap. Offer free abort,
  a safe action $(f,C,q)=(1,1,0)$, and actions $(1,0,1/n)$ for every
  positive integer $n$. At $f_*=1/2,b=0$ the safe action has strict
  fidelity. Exact feasibility costs $1/2$ by mixing it with abort.
  Every finite multiplier gives dual value at most $-\alpha/2$
  by sending $n$ to infinity. The best dual value is zero. This
  countable menu illustrates the nonclosed-set issue in abstract trees.
  For nonnegative resources one can first restrict to the exact
  zero-resource face if it is preserved by abort and mixing. The proof
  then applies to the remaining strict constraints. Positive ceilings
  already weakly satisfied by a fidelity-strict tree can be made strict
  together by mixing in sufficiently little free abort.
* If abort itself consumes a penalized resource, such as a charged
  failure flag, the scalar free-abort proof needs a different argument.
  A maintained all-run marginal is never a Slater inequality.

### A finite quantum menu with two binding limits

For a flat rank-four source, allow one forward slot of dimension
$d=1,2,3,4$ with zero levels and fees $0,1/5,1/2,6/5$. Dimension one
means no send. The indicators for slots two and three have mean ceilings
$1/5,2/5$. Target $3/4$. Every refined terminal has joint fidelity at
most its mass times $d/4$, by the Schmidt rank bound. This applies to
adaptive selection too. For each $d$, use four cyclic windows of $d$
labels with Kraus maps $P_{\rm window}/\sqrt d$. Send the compressed
support and the classical window, then embed at Bob. Completeness and
the trace formula give $d/4$. The coin $(1/15,1/5,2/5,1/3)$ saturates
all three constraints at cost $16/25$. At multipliers $(8/5,1/5,3/10)$
every row scores $2/5$, proving optimality. The full slot is strict.
The exact arithmetic and 16 Kraus checks are in [bounds.py](bounds.py)
and [instruments.py](instruments.py).

## Scope of the Lean check

[Stopping.lean](Stopping.lean) defines an inductive relation between
full and capped values, with leaf, binary mixture, uncounted toll,
cut and paid constructors. The cut constructor assumes the full child
bound. The cases of **pairBound** prove both inequalities together.
**constrainedStopping** takes an attainable relation, its soundness
in that scalar model, an upper-bound characterization of the full
supremum, a capped upper bound, capped support and weak duality as
hypotheses. It derives the constrained gap for $0< A$ and
$0\le\delta\le A$. A larger toll can be lowered to $A$.
Other checked lemmas cover the backward tail bound and solution,
shift, repair, sign and multiplier arithmetic, residual sum, scalar
weighted Cauchy, sorting, tangent, finite-menu threshold, monotonicity,
cutoff and averaging. [AXIOMS.txt](AXIOMS.txt) records every theorem.

The translation of physical histories, completeness of instruments,
existence of supporting normals and multipliers, operator inequalities,
sharpness construction and concrete certificate data are outside that
kernel check. Rational replay verifies the finite arithmetic separately.
