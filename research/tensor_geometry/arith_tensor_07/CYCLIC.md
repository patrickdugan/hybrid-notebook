# Arbitrarily many free local steps

Use the [AT-06 finite control model](../arith_tensor_06/GRAPH.md).
Each node has a finite-dimensional density, including the inaccessible
reference and any bounded private registers. One continuation is
chosen per visible outcome. Kraus alternatives for that outcome are
summed. The optimization is over finite adaptive protocols of
arbitrary depth. An infinite play assigned a payoff at infinity would
require a different specification.

## Three different conclusions

1. Finite-horizon policies converge uniformly in fixed dimension
   with bounded rewards, free abort, and each charge either zero
   or bounded below by a positive scalar. No progress, exit
   probability or iteration limit is assumed on the free actions.
2. There is **no general effective two-sided convergence algorithm**
   on all these menus. This is already a problem with just one
   party and no charged actions. In particular a universally
   converging enumerable family of verified upper bounds is
   impossible under the stated effective input convention.
3. There is a computable two-sided stopping rule on a class allowing
   many free rotations, irreversible operations, hidden outcomes
   and both directions of paid transfer. The [exact disk checker](cones.py)
   also gives much shorter proofs on two instances.

## Uniform convergence of the lower values

Let $V$ be the supremum of finite strategy scores at the specified
state. A score is expected terminal reward in $[0,1]$ less accumulated
nonnegative charges. $L_n$ restricts to depth at most $n$.
Then $0\le L_n\le V\le1$. Suppose every action is free or has
charge effect $dI\preceq C_a\preceq CI$ with fixed $d>0$. Include
the all-free case by choosing arbitrary positive bounds. These are
bounds on conditional **expected** charges, so they suffice without
a positive realized fee on each hidden Kraus outcome.

**Pruning.** Choose a finite strategy within $\epsilon/2$ of $V$
with nonnegative score, using abort when necessary. Its expected
cost is at most one. Retain up to $k$ paid actions per path and
abort immediately before the next. In [Pruning.lean](Pruning.lean)
the proof is by induction on the actual tree. It bounds the
difference between the original and truncated *rewards* by the
original expected cost divided by $(k+1)d$. At a free vertex the
induction preserves $k$. At a paid vertex one unit of the count
is used and the difference of rewards is at most one. The first
payment covers that extra term. The new cost cannot increase, and
is at most $kC$ on every input. Choose $(k+1)d>2/\epsilon$.
This cut is uniform in the number of free steps.

**Effects.** For a fixed policy and known starting node, a terminal
strategy has its stop effect. Recursively define the score effect
$$
 A=\sum_{j,\ell}K_{j\ell}^* A_j K_{j\ell} - C_a.
$$
The same $A_j$ occurs for every hidden index $\ell$. Pulling traces
back shows this one effect represents the policy on *every*
purification, including zero-probability continuations. The kernel
checks this construction in [Effects.lean](Effects.lean). For
a truncated policy the score interval on all densities gives
$-kCI\preceq A\preceq I$ by testing pure states. The set of
such effects is bounded in operator norm.

**Finite tests.** For dimension $N$, use the $N$ basis states and,
for each pair $i<j$, the normalized sum and normalized sum with
relative phase $i_{\mathbb C}$. If the largest score difference
on these $N^2$ tests is $\delta$, the diagonal differences are at
most $\delta$, and each real and imaginary off-diagonal component
is at most $2\delta$ in modulus after subtracting the diagonal
average. The effect difference has norm at most $4N\delta$ by
the maximum absolute row sum for a Hermitian matrix. This also
bounds score differences on all densities. Take all node tests and
the largest dimension for a single constant. Alternatively, the
evaluation is 1-Lipschitz in operator norm by the trace inequality.

[Uniform.lean](Uniform.lean) gives the plan space the pseudometric
of the finite score vector scaled by this distortion constant.
The pruned strategies map into a compact box. A finite net with
centers from actual pruned strategies works on every input. Taking
the maximum depth of these centers proves that for every positive
accuracy, every sufficiently large horizon works on all normalized
states. This instantiates `compactTransfer` with a proven paid cut
and a totally bounded set, leaving the physical reconstruction of
the finite-test hypothesis as described above.

For the normalized law, a state can include the node. Append an
absorbing failure state. Give each action its origin. A selection at
the wrong node enters failure with zero future reward, charging
zero for a free action or $d$ for a paid action. Wrong-node stops
earn zero. Zero-probability outcomes can be padded. These
extensions are dominated by abort. They let a policy be a tree
of actions indexed by visible history alone. No controller observes
a private quantum state through the mathematical state label.
A policy chosen for one known initial input is still executable
on other inputs. This distinction is essential for finite tests.

**Limits.** A singular positive toll need not bound a paid count.
Repeatedly applying the identity with charge $|1\rangle\langle1|$
on $|0\rangle$ costs zero. A useful local extension remains. On
densities supported in a fixed subspace with $\rho\succeq\eta I$
there, every near-optimal nonnegative policy has total cost effect
$B\succeq0$ with $\eta\operatorname{tr}(B|_{\rm support})\le1$.
The compressed effect norm is bounded by $1+1/\eta$. The same net
argument works on this set, or on a finite union of such sets.
This does not give a uniform bound over all moving supports for
singular tolls. Without bounded memory, a countable classical
register with one free decrement and stop paying only at zero
has value one at each integer. At horizon $n$ the input $n+1$
has value zero. Pointwise convergence by exhaustion survives,
but uniform convergence fails. An optional abort can be replaced
by any available nonnegative zero-cost terminal for the pruning
estimate. Compulsory continuation without such an exit is outside
this proof.

## Why universal certified stopping fails

The external result used here is probabilistic finite automaton
emptiness with a strict cutpoint, together with gap amplification.
[Günter Rote, MFCS 2025, Theorem 1(a) and Section 5.1, Theorem 7](https://drops.dagstuhl.de/storage/00lipics/lipics-vol345-mfcs2025/html/LIPIcs.MFCS.2025.86/LIPIcs.MFCS.2025.86.html)
gives the strict-cutpoint undecidability and the amplification result
of Gimbert and Oualhadj. For rational stochastic automata it is
undecidable to distinguish the promised alternatives
$\sup_w p(w)\le 1/2$ and $\sup_w p(w)=1$. One may take the input
threshold $1/7$ of Theorem 1(a) and the amplifier's output threshold $1/2$.
The undecidability theorem is an external analytical dependency.

Here is the reduction to this specific graph model, implemented in
[blind.py](blind.py). Use one node, reference and Bob dimension one,
and diagonal initial density equal to the automaton's starting
distribution. For a letter with transition $P_{ij}=m/n$, write
$mn=\sum_l a_l^2$ by repeatedly subtracting the largest integer
square. Insert hidden Kraus rows $(a_l/n)|j\rangle\langle i|$
for that pair. The sum of squares is exactly $m/n$. The row
stochastic property proves completeness. All these rows belong
to **one** visible deterministic successor, the same node.
Every operation is free and local. Terminal reward is the diagonal
of the automaton's final probabilities. Rename any alphabet
collisions with reserved actions.

Induction on word length shows that the score of a policy terminating
with this test is exactly its word acceptance probability. No hidden
state is observed, so every deterministic finite policy reduces to a
word and a stop or abort. Extra independent coins give only convex
combinations. The graph optimum equals the word supremum. The
regression checks all 31 words through length four for a rational
example against the original graph executor. The construction, not
the sample size, gives the reduction.

A terminating interval algorithm of width below $1/4$ could decide
the promised gap by comparison with $3/4$. Similarly, enumerate
rational finite policies and dovetail any enumerable, sound,
arbitrarily accurate finite upper proofs with terminating checkers.
A pair with gap below $1/4$ would eventually be found. Hence no such
universal effective proof family exists. This is stronger than the
[finite-envelope obstruction](LOOPS.md), which excludes one
representation. It applies to arbitrary supplied finite menus,
not to a fixed physical experiment or to pure rotations alone.

## Exact disk witnesses

At each node set
$$
 W(S)=\sup_{\|u\|_2\le1}\operatorname{tr}[(H+u_1 X+u_2 Y)S]
 =\operatorname{tr}(HS)+\sqrt{\operatorname{tr}(XS)^2+\operatorname{tr}(YS)^2}.
$$
All three matrices are Hermitian with Gaussian rational entries.
The verifier reads the original problem separately and pins the
witness to its digest. For a stop choose an offset $b$ of norm at
most one and require the corresponding plane to dominate the stop.
Include zero-reward abort. For a transition with visible children
$j$ let $\Phi_j^*$ be the sum of the pullbacks for its hidden rows.
The witness gives an offset and one scaled rotation
$R_j=\left(\begin{smallmatrix}c_j&-d_j\\d_j&c_j\end{smallmatrix}\right)$
per visible child with rational norm caps satisfying
$\|b\|+\sum_j\|R_j\|\le1$. Verify
$$
\begin{aligned}
 H+b_1 X+b_2Y+C_a &\succeq \sum_j\Phi_j^*(H_j),\\
 \Phi_j^*(X_j)&=c_j X+d_j Y,\\
 \Phi_j^*(Y_j)&=-d_j X+c_j Y .
\end{aligned}
$$
For any tuple of child directions $u_j$, choose the parent direction
$b+\sum_j R_j u_j$. It lies in the disk. Expanding proves the
Bellman inequality pointwise in the tuple. [Effects.lean](Effects.lean)
proves the resulting induction with an unrestricted index type.
The matrix tests use the original exact Schur test. No tolerance or
residual is accepted on a free loop. Only evaluation at the input
uses an outward square root rounding, at most $10^{-18}$.

| Problem | Feasible policy | Tests | Exact lower | Exact upper |
|---|---|---:|---:|---:|
| Free turn at $I/2$ | Stop | 3 | 1/2 | 1/2 |
| Two directions | Send, turn, stop | 8 | 7/8 | 7/8 |

In the mixed case Alice transfers her qubit with charge $1/8$.
The initial upper-right entry $3/10+2i/5$ becomes $1/2$ after
the forward phase turn. Bob can turn in either direction, apply
a dephasing instrument with two visible and two hidden alternatives
per outcome, or return the qubit for another $1/8$. Any number of
further transfers is allowed. The two witnesses have common
off-diagonal term $|S_{01}|$ and trace coefficients $3/8$ at Alice
and $1/2$ at Bob. A regression exercises nine alternating transfers.
A second regression shows why hidden rows must share a continuation.
With equally likely identity and phase flip on a plus input, choosing
between the plus and minus tests earns at most $1/2$ when the bit
is hidden. Exposing the bit gives one.

The proof objects and policy lists are in the `cones` field of
[STUDY.json](STUDY.json). To verify a supplied triple separately use
`python -B -S cones.py problem.json certificate.json policy.json`.
The disk family is a sufficient class. Failure to find such a
witness is inconclusive.

## An effective unrestricted-depth subclass

[modulus.py](modulus.py) checks a structural promise and a horizon
bound. Nonzero charges are between $dI$ and $CI$ with $0<d\le1$.
For the free edges, supply nonnegative integer node levels.
Each free action must either strictly decrease level at every
successor, or stay at the same qubit node with every Kraus row of
the form $I_R\otimes\operatorname{diag}(a,b)$, $|a|=|b|$.
The latter nodes must offer the deterministic turn
$\operatorname{diag}(1,(3+4i)/5)$ locally. Arbitrary many such
actions, other diagonal unitaries, mixtures with hidden labels,
and grouped dephasing may occur. The downward and paid actions can
be arbitrary legal instruments, including changes in local dimension.
The verifier rejects a free cycle that fails this test.

**Reduce the free self-loops.** Enlarge them temporarily to arbitrary
phase turns. For an upper comparison one can reveal each Kraus
choice, which is an input-independent lottery over phase turns.
On a finite tree starting at a known density, the average is bounded
by the best such choice. Applying this recursively replaces each
maximal self-loop block by one deterministic phase, with a fixed
continuation, without lowering the value. Equivalently, reveal just
for an upper bound and then take the supremum over phases. The
argument does not replace a general hidden instrument by its
revealed version in the original problem. The construction below
implements the relaxed value to arbitrary precision using only
legal turns.

**Bound the paid count.** In the enlarged problem let $B_k$ be
the best value with at most $k$ paid edges. For any finite plan with
score $s$,
$$
 s\le(1-t_k)B_k+t_k,\qquad t_k=(1-d)^k.
$$
Use induction on the finite tree, allowing every $k$. For $k=0$
the upper bound is one. Stops and free transitions preserve the
comparison because the child weights sum to one and the same
action is available. At a paid edge use $t=t_{k-1}$. Pulling back
the child inequality and subtracting the fee $c\ge d$ gives
$(1-t)B_k+t(1-c)\le (1-t_k) B_k+t_k$ since $B_k\ge0$.
This is the scalar principle of
[AT-06 Progress](../arith_tensor_06/Progress.lean) with free
transitions leaving the paid index unchanged. Visible branching
permits independently approximating each child's supremum.

**Implement the continuous phases.** Let $z=(3+4i)/5$ and choose
$m>0$ with $\operatorname{Re}(z^m)>0$ and $b=|\operatorname{Im}(z^m)|>0$.
The step angle in its shorter orientation satisfies
$b\le\theta<\pi/2$. The first $\lceil 7/b\rceil$ multiples,
including zero and the last multiple, cover the circle with gaps
at most $\theta$ since $7>2\pi$. They require at most
$T=m\lceil7/b\rceil$ legal turns. The convex hull contains the
disk of radius $\cos(\theta/2)$. Round this radius down to $c_0$.
For any desired unit phase, a convex combination therefore realizes
$c_0$ times that phase on the off-diagonal blocks and the exact
diagonal blocks, even with a reference. This channel is the ideal
phase channel with weight $c_0$ plus complete dephasing with the
remaining weight. The continuation score is affine and in
$[-kC,1]$, so some **single** sampled phase loses at most
$(1+kC)(1-c_0)$. The maximizing representative may depend on the
known input and visible history. No randomization primitive or
access to a hidden index is required.

With largest level $h$ there are at most $M=(k+1)(h+1)$ blocks
per path. A backward induction on blocks costs their maximum count,
since errors at alternative children average. Counting the nonloop
actions as well gives
$$
 0\le V-L_{M(T+1)}\le (1-d)^k+M(1+kC)(1-c_0).
$$
The supplied executable checks the rational arithmetic and graph
premises. The proof of this implication is analytical. For arbitrary
tolerance first increase $k$ then find a small nonzero phase step
by enumeration as in [the distinct-power argument](LOOPS.md).
For arbitrarily small tolerances the radial rounding must also be
refined. The `choose` routine scales that precision with the requested
accuracy and searches the powers using integer arithmetic. The
fixed example uses eighteen places. For rational inputs
finite-horizon enumeration with the displayed error gives a
terminating two-sided algorithm on this subclass.

The mixed example uses $k=72$, $m=2690$, $d=C=1/8$, $h=0$ and
$T=43{,}739{,}400$. The resulting worst-case horizon is
3,192,976,273 and the error is below 0.000083684 on all inputs.
This horizon is a mathematical bound. It was not enumerated.
The exact three-record policy and disk witness already prove
optimality on the supplied input.

## From a horizon to a policy

`modulus.solve` first checks the structural promise and computes
a sufficient horizon. Its finite search expands only reachable
subnormalized densities. Each visible child sums **all** its hidden
Kraus contributions before evaluating a continuation. Backward
induction compares stops with the sum of visible child scores
minus the expected fee, then emits the selected tree in postorder.
The AT-06 forward executor checks its score and reference again.
For large horizons pass a finite `limit` to bound the search.
Memory and work can grow exponentially in the horizon.

If a verified disk bound is supplied the search can stop as soon
as its gap is small enough. At the full guaranteed horizon it can
instead use the computed optimal finite score plus the structural
error. A shortened search without a disk retains the trivial upper
one. A policy alone cannot justify adding a horizon error to its
score. That operation requires an exact finite-horizon maximum.
Check the solver's `met` field before claiming the requested gap.

The mixed problem closes after two actions with the disk proof.
The irreversible hidden example closes at one half by the finite
search with the structural bound. As a further test the separate
one-dimensional `retry` menu pays 1/8 per attempt. It wins with
probability one half or returns to the decision through a free
edge. It has no relationship to the no-retry delivery contract.
The maximum with $j$ attempts is $(3/4)(1-2^{-j})$ by the
recurrence $v_{j+1}=1/2+v_j/2-1/8$. The solver uses horizon
116 (58 attempts) and gives width below 0.000495, containing
the exact supremum 3/4. No disk is supplied in that test.
