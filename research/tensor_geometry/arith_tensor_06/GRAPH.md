# Two certificate systems for repeated directions

Both check the proof against an independently supplied problem. A change
of problem changes the theorem. The [finite-menu verifier](bellman.py)
retains the full quantum state. The [uniform verifier](uniform.py)
permits arbitrary local instruments and arbitrary finite occupied
dimensions, with a more restricted family of prices.

## Full matrices on any finite control graph

### Problem and interface

Run `python -B -S bellman.py MENU.json WITNESS.json`. The problem
gives a reference dimension, initial node, normalized density and node
dictionary. Matrices are row arrays. Use integers or rational strings
for real scalars, pairs of them for complex entries. Every node specifies
its two local dimensions, available terminal effects between zero and
identity and its entire menu of actions. All nodes also permit flagged
zero-reward abort `!`. A stop effect is the evaluator's reward, never an
operation by the parties on the reference.

An action charges a positive semidefinite effect on the two local
systems in expectation, tensored with identity on the reference.
This allows state-dependent energy and scalar fees. Its kind is one
of the following.

* `A` or `B` applies a local instrument, lifted over the other party
  and the reference. Each branch lists one successor and a nonempty
  list of Kraus matrices **for that same observation**. Their outputs
  are added before choosing a continuation. Completeness is checked.
* `F` moves a trailing factor of Alice to the front of Bob.
  `R` performs the reverse. The full tensor order is unchanged.
  The dimensions and destination must fit the declared link. Use
  surrounding local operations for coding and decoding.
* `joint` permits a declared global instrument on the two systems
  for generic control problems. It would enlarge a separated-party
  model. Neither published communication example uses that kind.

There is a common visible history. For a private record, put the
record register into the appropriate local memory. Store outcomes by
orthogonal local flags, sum their Kraus maps in one visible outcome
and list allowed block-controlled prescriptions on that memory.
Dephase records which must stay classical. This realizes bounded
private memories when the menu includes the legal prescriptions.
An observed branch shared across sites requires a public report to
be priced in the contract. Giving a controller an observation for
free defines a different problem. The checker does not infer laboratory
prices, allowed gates, or private information sets from a matrix.
The finite examples below have their own tariffs. The calendar proof
does not truncate its competitors to those examples.

### Matrix Bellman invariant

For subnormalized density $S$, assign a nonempty finite list of
Hermitian matrices $H_{si}$ and use
$V_s(S)=\max_i\operatorname{tr}(H_{si} S)$. A demand $D$ is covered
if there are supplied nonnegative rational weights summing to one with
$\sum_i w_i H_{si}\succeq D$. Cover every terminal effect. For each
action with toll $C$, every visible child $j$, hidden row $k$, and
**every tuple** $i_j$ of visible child choices, cover

$$
D=\sum_{j,k}K_{jk}^*H_{s_j i_j}K_{jk}-C .
$$

Averaging the planes gives at most their maximum. The trace identity
moves the Kraus maps to the density, giving the Bellman inequality.
Induct on the executed finite policy, allowing any number of visits
to the same vertex and different decisions at each visit. The number
of local tests can grow as the product of child list lengths.
It is independent of how often a cycle is taken. Unobservable
alternatives never receive independent continuation choices.
[Network.lean](Network.lean) proves this implication for complex
matrices using an expanding purification factor. Zero padding embeds
varying finite dimensions and branch counts. A repeated private
history represented by a state label is still allowed to use a
different policy on each visit.

The verifier constructs the obligations itself in sorted node action
order, terminal group first, then lexicographic index tuples. The proof
carries a canonical problem hash, the planes, and one labeled weight
vector per obligation. It checks exact Hermiticity and all positive
differences by rational Schur elimination. A zero pivot needs an
identically zero remaining row. A positive pivot gives an equivalent
smaller test by square completion. The lower program is an acyclic
list of records referring only to earlier entries. The last record
is the root. The forward pass propagates densities in reverse list
order and sums reaches only at shared subprograms. It checks the
accepted and failed reductions sum to the initial reference.

### Example with an actual history choice

[The example menu](MENU.json) has six states. The source and target
are the maximally entangled qubit purification. Each action costs
$1/25$. Send F. Bob's compulsory reported instrument applies one
of the two phases $(3\pm4i)/5$ to the excited component, each with
probability one half. One visible outcome has two hidden Kraus
rows. Use R, correct the phase on Alice, send F and release. The
report is included in the instrument tariff. Both outcomes reach the
same correction node by way of the same return node. Using the
record makes the overlap one. The score is **4/5**, exactly the
upper bound from 38 obligations, including the optional R recycle
to the starting node and the abort exits. The winning policy uses
both corrections. The matrices at correction do not all commute.

Always choosing one common sign on that first pass scores **12/25**.
The [tests](test_at06.py) also coarsen the two visible outcomes into
one hidden instrument. This comparison concerns a first pass with
the listed corrections. It is not a bound on all memoryless cyclic
policies. Another example uses two orthogonal projections to cover
$I/2$ by a half mixture. Neither projection alone dominates it.

## When the upper certificates converge

Take finite menus with nonnegative costs, rewards in $[0,I]$ and
available free abort. Write $T$ for the backup that collects the
terminal and action demands. Start the upper iteration at the
singleton $I$ and the lower at $0$. Each plane is the price of a finite
policy with the indicated payment at truncation. The initial upper
list covers its backup because completeness makes the continuation
of $I$ equal to $I$ before charges. If each member of a new list
is dominated by some member of the preceding list, the same holds
after backup by positive pullback. Induction proves that every
upper iterate covers **its own** backup. Removing singly dominated
planes preserves this property. [The synthesizer](examples.py)
uses this rule. Its output is independently rechecked. For rational
data all lists and these singleton witnesses are exact. No
diagonalization, state sampling or minimum eigenvalue tolerance is
required.

The lower sequence increases to the supremum over finite adaptive
policies by exhaustion. For the upper sequence there are sufficient
progress conditions.

1. If every nonterminal action costs at least $dI$, $0<d\le1$,
   let $t=(1-d)^n$. At every normalized state,
   $U_n\le (1-t)L_n+t$. At the next maximizing action, condition on
   each visible observation. Its lower counterpart can take the
   identical action. The upper bound is then at most
   $(1-t)L_{n+1}+t(1-d)$, which implies the next induction since
   $L_{n+1}\ge0$. Stops satisfy the same comparison. Thus the
   gap is at most $(1-d)^n$ uniformly, including when decisions use
   the full visible history. [Progress.lean](Progress.lean) proves
   the scalar induction. Grouping several transitions works if
   the grouped problem has the stated progress or a separate
   continuation-mass bound.
2. If any policy leaves at most a fraction $q<1$ running after
   $h$ transitions from any normalized state, the gap is bounded
   by $q^{\lfloor n/h\rfloor}$. Compare identical policies with
   zero and unit payout on the surviving paths. This allows zero
   tolls. A finite check for a proposed $q,h$ is to back up only
   survival, using zero at stops, no costs, identity at horizon,
   and checking every resulting effect against $qI$.
3. For a compact, possibly continuous menu in fixed dimensions,
   suppose each finite list of interest admits a certified finite
   action net. Require each true demand to lie below a corresponding
   net demand plus $rI$, for every child tuple, with identical
   continuation types and true toll at least $dI$. Include all
   stops exactly. For a net upper invariant replace each plane by
   $(1-t)H+tI$ with $t=r/(d+r)$. Completeness cancels the identity
   addition. The remaining error $(1-t)r$ is paid by the retained
   toll fraction $td$. Stop coverage follows from $I$ bounding
   each reward. The initial upper value rises by at most $t$.
   The net lower policies must be genuine actions. For example
   with Kraus operator errors $\epsilon_k$, contractions and
   $\|H\|\le B$, one may take
   $r=\|\Delta C\|+2B\sum_k\epsilon_k$. For fixed horizon a bound
   on plane norms follows from bounded costs and completeness.
   Choose horizon first and then net precision. Under these
   hypotheses the resulting bounds converge to the unrestricted
   adaptive optimum for that menu. A compact domain alone is
   insufficient to certify the net. This extension is analytical.
   The software expects a finite menu.

A zero-fee self-loop that can only wait or abort has value zero.
Every optimistic iterate remains one and every constant nonnegative
plane is invariant. The exact zero plane passes the checker. Thus
even exact residual zero need not identify the least bound. There is
no general convergence result here for unbounded quantum memory,
free local loops and continuous adaptive actions simultaneously.

## Arbitrary local instruments and mixed slot orders

[The uniform checker](uniform.py) addresses another regime. Use
the [AT-05 shared ordered frame](../arith_tensor_05/MIXED.md),
positive nondecreasing rows with constant tails, and a finite nonempty
family of tables per vertex. Take the **minimum** of the corresponding
prices. Test every terminal injection on every table. For a local
split follow one parent minimizer and use the same table on each
outcome. Local monotonicity follows from the parent proof. At every
edge test **every** possible parent table. A proof can now supply a
distribution over child tables and orders. The actual child minimum
is bounded above by the average of these evaluations. There is no
physical lottery and no added communication.

For a draw $s$ with probability $p_s$ write $x^s_{j l}$ for the
assigned successor price of old slot $j$ and message level $l$ in
one row. One order per draw is shared across all rows. For F check
$\sum_s p_s x^s_{j l}\le v_j+b+e_l$. Evaluate in the old basis
times the message energy basis and sum. For R use the more stringent
Schur test on each row. Put

$$
M_l(j,k)=\sum_s p_s\min(x^s_{j l},x^s_{k l})-e_l .
$$

Supply one Hermitian $Y$ common to all levels in that row, with
$Y-M_l\succeq0$ for every level and $Y_{jj}\le v_j+b$. The energy
subtraction applies to **every entry**. For arbitrary complex
$G_l\succeq0$ summing to identity, the Schur product theorem gives

$$
\sum_l M_l\circ G_l\ \preceq\ \sum_l Y\circ G_l
=\operatorname{diag}(Y_{jj}).
$$

For each draw, transport the ordered images and sum threshold
projections as in AT-05. This gives the minimum-entry matrix in the
left side before energy subtraction. Take the average using the
same distribution for all rows. Add back $\sum_l e_l G_l$ and
trace against the old blocks. [Schur.lean](Schur.lean) formalizes
the central matrix identities. The fixed-order cap test is a
different sufficient rule. Individual draws here can violate those
caps.

A width-$n$ proof lists a permutation of all $n$ times the message
dimension pairs, covering the explicit child width. Put extra slots
after those. In reverse require the last explicit old index to get
the constant tail in every draw and level. Duplicate that index in
$Y$ as many times as needed. Every larger difference is a pullback
by repeated indices and stays positive. For F check the averaged
tail separately. This reasoning permits arbitrary finite occupied
dimensions and any number of cycles. The user supplies the actual
graph, all local classical rounds are free in this comparison, and
there are no product-cut assumptions after the initial state.

### A zero-fee binary reverse edge with a ternary loop

The [exact receipt](RESULTS.json) includes two certificates on the
same two-vertex graph. Use a uniform qubit target and unit slope.
At entry allow R of energies $(0,4/3)$ and zero fee to the pair
vertex. From there allow F of energies $(0,2)$ and fee $1/3$ back
to entry and R of energies $(0,2,3)$ and zero fee back to the pair
vertex. At any vertex one can deliver or reject.

Send the low half of $(3|00\rangle+|11\rangle)/\sqrt{10}$ to Alice.
Measure in the Bell basis with her input and use the announced
Pauli correction at Bob. Each corrected Kraus matrix is either
$\operatorname{diag}(3,1)/\sqrt{20}$ or its reversed diagonal,
each twice up to phase. The adjoint products sum to identity. The
all-run overlap is $4/5$, the charge $2/15$, and the **optimal score
is $2/3$**. Both rows of both tables $(2/3,2)$ already certify
this optimum. More sends are optional.

To isolate the extra power of the test, freeze a nearby child row
$(x,w)$ with $x=2/3-10^{-7}$ and $w=x/(2x-1)$. Use parent row
$(y,w)$ with $y=(x+w-4/3)/2$. Both pairs from the first old slot
would require the unique cheap child column under individual caps
since $y+4/3<w$. No fixed order passes on these tables. Give the
ground pair the cheap column with probability $(w-y)/(w-x)$ and
the excited pair the remainder. Take $Y$ with diagonal $(y,w)$
and both off-diagonals $y$. The rational checker covers every Gram
tuple and all three transfers. Its residual score width is exactly
$40000003/99999940000000$. This separates two tests on fixed tables.
The exact certificate above rules out any physical gain from the
perturbation.
