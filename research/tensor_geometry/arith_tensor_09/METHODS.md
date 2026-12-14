# Effective cuts with private readouts and paid public control

[Results and replay](RESULTS.md) · [Lean scope](PROOFS.md)

## Model and objective

We maximize expected reward on all inputs minus expected charges over
finite policies of arbitrary depth. The reward is an effect between
zero and the identity. Abort is an explicitly flagged zero payoff
at each designated public cut. Previously incurred charges survive.
A finite tree can be shared as an acyclic program. Neither a Bellman
price nor a limiting policy is an executable lower bound by itself.

The state order is inaccessible reference, Alice, Bob. An outcome has
one public or authorized private label and a group of hidden Kraus
rows. Its subnormalized output is the **sum** over those rows. Any
measurement of the reference occurs in the external scoring rule.
All maps on the physical factors are lifted by the reference identity.
The sum of accepted and failed reductions must equal the input
reference. A particular observation can steer that reference.

## Two-party fixed calendar

### Legal views

In [team09.py](team09.py) the public clock records completed rounds,
the current appointment, the sequence of continue/read flags, and
any scheduled message. Prior to a read the only public path of a
given length is a string of continues. The parties agree in advance
on a public cutoff and a release mode at each possible read time.
A free external lottery can choose a joint plan before the input.
Conditioning on all independent or shared random seeds reduces the
upper proof to deterministic plans. The objective is linear in their
mixture.

Each active round has two appointments. Alice privately records a
noisy bit. Bob then records a noisy bit and must send one binary
continue/read flag for 1/200. At a read, the predetermined mode
either always sends one Alice bit for 1/100 or omits that slot for
every local record at this public time. A sent zero costs the same
as a one. Bob cannot infer a bit from a missed appointment, silence
or a choice of duration. There are no other moves until simultaneous
declarations to the evaluator. A controller cannot abort privately.
After a continue at the common cutoff both parties abort, with no
additional communication. The last flag has already been charged.
The charged release is an extra message slot after the two
measurements, reported separately from instrument depth.

At time $t$ Alice's functions take the public clock and her string
$a$ to her declaration and message. Bob's function takes the public
clock, his string $b$ and the received message to his declaration.
Any impossible private digit 2 for Bob gives a fixed local fallback.
A missing report gives Bob a singleton message alphabet. In the
remote comparison his private string is also removed. In the
Alice-only comparison only her declaration is scored. In every
two-party case the reward is half the number of correct declarations.
Wrong completed answers stay in the accepted reduction.

### Uniform block test

For any finite menu with common abort cuts every $h$ instruments,
assign $I$ at the surviving frontier and zero at terminated states.
Build sets of earlier effects by taking the union over continuing
actions, including zero for stopping, and applying

$$
  H \longmapsto \sum_o\sum_l K_{ol}^* H_o K_{ol}.
$$

One effect may be chosen separately per observation, even when an
implementable policy could not see it. This relaxes only the upper
proof. Hidden alternatives within an observation are still summed.
An actual subtree with fixed past lies in this relaxation by
induction. At each eligible cut node require every resulting effect
below $qI$ for $q<1$. The one-step pairing lemma applies to each
actual arriving substate, including entangled substates. Summing over
histories proves the next live mass is at most $q$ times the current
one. Thus cutting after $j$ blocks loses at most $Aq^j$ for reward cap
$A$. This works only at synchronized cuts that can legally stop.
If a final notification is required its cost must be included or
bounded as a separate loss. The example has one eligible start
node and a prepaid public flag at the end of every block.

The nonflat input is $(3|000\rangle+4|111\rangle)/5$. Conditional on
the computational label $z$, Alice and Bob have accuracies $4/5$
and $3/4$. Bob's continuing probabilities are $q_0=1/8,q_1=1/16$.
The grouped diagonal Kraus rows split each probability into rational
squares. The first slot has survival effect $I$. The two-slot effect
without early stopping is $I_{RA}\otimes\mathrm{diag}(1/8,1/16)$.
In the executable check all four distinct relaxed effects meet the
two-slot bound. This rules out any strict one-slot claim from the
first appointment.

### Finite optimization

Let $D_{abz}$ be the joint mass read at one time. The checker
propagates actual unnormalized matrices for each pair of strings.
For fixed message map $m$, Alice's optimal reward contribution
before averaging is $\sum_a\max_z\sum_b D_{abz}$. Bob's is

$$
  \sum_{w,b}\max_z \sum_{a:m(a)=w}D_{abz}.
$$

Subtract the scheduled bit cost times the entire released mass.
The encoder search may identify Alice strings with identical rows
$(D_{abz})_{b,z}$. For any fixed decoder each such row has the same
set of maximizing messages. Replacing all by one maximizer cannot
hurt, then reoptimizing Bob cannot hurt. This justifies searching
all codes on row types while retaining full local strings in the
executable rules. For $t=4$ there are 32 binary encoders and one
no-message option. Bob's maximizing decisions and Alice's declarations
are total on their respective domains. Replay evaluates them on the
unmerged observations and checks the optimum independently of the
particular maximizing code. The regression suite also computes
integer likelihoods directly from the five elementary probabilities.
Gray-code enumeration of every binary map on full Alice strings
checks all four read times, including 65,536 maps at the last time,
against the much smaller row-type search.

Read times are disjoint. Sum the best contribution at each time and
subtract the compulsory tariff on **incoming** round mass. Maximize
the resulting prefix score over public cutoffs $0,\ldots,j$. This
gives the exact finite value $L_j$. Every surviving policy that
reached $j$ used the same instruments, so the specialized loss bound
is even smaller than the uniform bound,

$$
 L_j\le V\le L_j+(9/25)8^{-j}+(16/25)16^{-j}.
$$

At $j=4$ the loss is at most $1/10240$. For any positive rational
tolerance increment $j$ until $8^{-j}$ fits. The cost of enumerating
local functions can still be exponential or worse. The checker
verifies the reference at each cut and recombines the released
message reductions. Its proof needs no Bell-overlap estimate.
The separate AT-08 nonflat replay rechecks the physical marginal
and every one of the eight simulated-tape budgets.

## Free waiting without a uniform exit

[restart09.py](restart09.py) uses a sealed referee. It draws a triple
of two private bits and a hidden target. Each party chooses 0, 1 or
wait at an appointed time. Two correct declarations earn one, a
single wait fails, and two waits cause a public restart. The feedback
is just this scheduled status. There is no privately observable
choice of delay or unilateral transmission. This is an abstract
game with a trivial spectator and a specified free referee.

| Private pair | Mass with target 0 | Mass with target 1 |
|---|---:|---:|
| 00 | 18/40 | 2/40 |
| 01 | 1/40 | 1/40 |
| 10 | 1/40 | 1/40 |
| 11 | 8/40 | 8/40 |

Every restart row must be the original **joint** law even conditioned
on the previous hidden triple. Menus, rewards and future observations
are therefore the same given each pair of past histories. The check
is deliberately stronger than equality of averaged marginals. At
fixed past memories, arbitrary perfect-recall strategies induce
two local maps on the fresh bits. If their immediate win and retry
probabilities are $w,r$, the 81 inequalities $w+rV\le V$ prove a
common upper by induction on remaining plays. The proof conditions on
both old memories without granting that information to either player.

A constant joint wait has $r=1$. It gives no reward and prevents
uniform exit. Maximize $w/(1-r)$ over $r<1$ and check all the other
inequalities. Both players should answer zero on 0 and wait on 1.
Then $w=9/20,r=2/5,V=3/4$. After $j$ attempts with abort on timeout,
the exact deficit is $V r^j$. Increasing $j$ until this fits any
positive tolerance terminates. If either current response is
constant the best ratio is $7/10$.

Even a two-value hidden variable shows why freshness matters. A
fair bit that is copied forever has the same one-time law as fresh
fair bits. Let both parties see the bit, earn one on 0 and wait on
1. Two attempts give $1/2$ under copying and $3/4$ under fresh
draws. The eight-row test also rejects an identity restart with
unchanged averaged law. No conclusion follows for arbitrary private
loops from closeness of unconditional states alone.

## Paid menus with free public observations

### Structural checks and the paid cutoff

[layers09.py](layers09.py) uses the AT-06 parser. Free actions have
zero charge, publicly visible outcomes of input-independent positive
probability and verified reset minorants. A paid action may be any
complete instrument with one continuation per visible group, or
either direction of transfer. Its charge effect satisfies
$dI\preceq D\preceq CI$ for $d>0$. Conditional expected charge then
lies in $[d,C]$ at every nonzero history. Merely having a positive
charge at the root is insufficient. Zero subspaces of a proposed
paid tariff invalidate this hypothesis. An identically zero
observation of a free action must be removed before using the
normalized public interface.

Normalize the reward cap to one. For $0<d<1$ the sharp paid tail
is $T_K=(1-d)^{K+1}$. In the normalized public history model let
$t$ be the child tail. A policy can be replaced at each child by
a capped policy of nonnegative value, with original value bounded
by $(1-t)$ times the replacement plus $t$. Free averaging preserves
this relation. At a retained payment with expected charge $c\ge d$
and averaged replacement value $w\ge0$, use

$$
 (1-t)w+t-c \le [1-t(1-d)]\max(0,w-c)+t(1-d).
$$

Indeed at $w\le c$ the left side is at most $t(1-c)$, and above
$c$ its slope is at most the right slope. When $K=0$ replace the
first payment by abort and use $1-d$. This proves the tail by
induction on finite plans. The choice to abort is made from the
known public history. At $d\ge1$ the entire first paid subtree is
dominated by abort. If there are no payments the tail is also zero.
For general $A>0$ divide score and charges by $A$ before this
argument and rescale the result. Hard constraints need separate
feasibility checks.

### Complete contraction within an interval

Strip exactly the reference identity. On every input matrix unit
compute the output of one free visible group. These blocks form the
input-major Choi matrix $J$. Divide by the proposed probability
$p=\mathrm{tr}(J)/d_{\rm in}$ and require the output partial trace
of $J/p$ to equal $I$. This proves constant probability also on
entangled inputs. For a supplied subdensity $H$ verify

$$
   H\succeq0,\quad 0<\mathrm{tr}(H)\le1,\quad J/p-I\otimes H\succeq0.
$$

Write $q=1-\mathrm{tr}(H)$. A Gram factor of the residual gives
Kraus columns in input-output order. The sum of their Grams is the
transpose of the residual partial trace, hence $qI$. At $q=0$
the residual vanishes. Otherwise divide the residual Choi matrix by
$q$ to get a complete channel. The normalized joint output is the
untouched marginal tensored with $H$ plus $q$ times the residual
channel on the joint input. The first term cancels on two inputs
having equal spectator marginal. The adjoint of a channel takes
effects to effects. Thus every directed effect test contracts by
$q$, including tests on the spectator. This uses no trace-norm
conversion and no positive lower eigenvalue of $H$.

Let $\kappa$ be the largest such $q$ over free outcomes, or zero
without free actions. Keep the current node and last $n$ triples
of source, action and visible outcome. Short paths start from the
exact interval entry. At length $n$ start the suffix from its entry
reference marginal tensored with the maximally mixed local state
at the suffix source. Every normalized public transition preserves
that entire marginal. The same recorded suffix applied to the true
and anchored states gives test error at most $e=\kappa^n$ in each
direction. An earlier payment may have changed the marginal. The
anchor must be reconstructed **inside the new interval**.

### Comparing a paid exit without postselection

With $k$ payments left a fixed downstream policy has a representing
matrix $G$ with $-kCI\preceq G\preceq I$. The terminal case is an
effect. At a paid action the pullback is

$$
  G=\sum_{o,l}K_{ol}^*G_o K_{ol}-D.
$$

Completeness and congruence give both bounds by induction. A free
action has $D=0$ and uses the same remaining count. For equal-mass
inputs the identity shift in $(G+kCI)/(1+kC)$ cancels, giving a
comparison cost $(1+kC)e$ for the **entire fixed continuation**.
This is valid in both directions. Never divide this error by an
outcome probability. For example, compare diagonal joint inputs
$(1-\delta,\delta,0,0)$ and $(1-\delta,0,0,\delta)$. Measuring
local 1 occurs with probability $\delta$ on each, but the normalized
references are orthogonal. A joint effect can distinguish the
original inputs by only $\delta$. The receipt uses $\delta=10^{-6}$.

### Induction on paid layers

For a node, normalized entry and remaining $k$, enumerate the finite
suffix graph. At each proxy state $Y$ the stopping value is the best
terminal value including zero. When $k>0$ also consider each paid
exit. Compute each $Z_o=\sum_l K_{ol}Y K_{ol}^*$ and $p_o=\mathrm{tr}Z_o$.
For positive masses recursively solve at $(s_o,Z_o/p_o,k-1)$.
The exit has value $\sum_{p_o>0}p_o v_o-\mathrm{tr}(DY)$ using
child entry prices $v_o$. If $p_o=0$ install a legal abort at the
destination. This defines a continuation even on true inputs for
which that branch has positive probability. Entries use the full
joint state. No reset of a paid posterior is presumed.

Each suffix graph is finite by the finite token alphabet and window.
Every paid dependency has a smaller $k$. Induction gives a finite
family even if infinitely many actual posteriors are reachable.
Policies may use the entire public history. The proof bounds their
first boundary in each interval, without requiring them to be
functions of the suffix.

For each entry require prices in $[0,1]$ dominating every stopping
option and every free expected child price. With $E_{-1}=0$ put
$E_k=E_{k-1}+(1+kC)e$. Consider any finite true policy. At its
first stop or payment freeze its full continuation and compare
the true boundary input to the proxy. On the proxy, each positive
child has upper error at most $E_{k-1}$ by induction. Their weights
sum to one. At a direct stop only the current error is needed.
Moving backward over free transitions preserves this constant
because the visible probabilities agree exactly along the same
history. This establishes the upper $v_{\rm root}+E_K+T_K$,
clipped at one. Charging $e$ on every free transition would give
no such uniform bound.

For the reverse inequality, solve the finite free problem starting
from immediate stops, updating one action on **strict** improvement
only. A proper policy has a transient nonterminal system. A new
closed nonterminal class would contain the changed state, and an
invariant probability on that class would average a strict positive
improvement to zero, a contradiction. Thus every iterate is proper.
Transient inversion is nonnegative by the geometric series, so
values improve monotonically and strictly at the changed state.
There are finitely many deterministic policies. Rational evaluation
and the Bellman inequalities certify the final values.

For each entry independently start the survival recurrence from
the indicator that the selected action is free. Each further step
averages over free children and assigns zero to stops. At horizon
$h$ it measures paths requiring **more** than $h$ free steps.
Select a finite horizon with entry survival at most $s$. At the
boundary allow immediate stops and payments, abort any further
free work. The lost proxy price is at most $s$. Repeat the
fixed-continuation comparison in reverse at the first boundary,
using the recursively constructed children. This gives
$v_{\rm root}-L\le E_K+(K+1)s$ for the actual executable score $L$.
Replay verifies tight selected actions, recomputes every survival
recurrence, reconstructs the finite program and then executes it on
true inputs. Its upper-minus-lower width satisfies

$$
 U-L\le T_K+2E_K+(K+1)s,\qquad
 E_K=(K+1)(1+KC/2)\kappa^n.
$$

For tolerance $\epsilon>0$ first make $T_K\le\epsilon/3$, then
$2E_K\le\epsilon/3$, then take $s\le(\epsilon-T_K-2E_K)/(K+1)$.
The compiler caps $s$ at $1/2$. Properness ensures termination
of the horizon search with sufficient resources. Key, dense
linear-system, policy-iteration, depth and record limits may return
UNKNOWN. Finite existence makes no promise of practical runtime.

## Independent exact optima and constraints

* **Steered retry.** The favorable local population is $x$. A payment
  costs $7/8$, wins with probability $15x/16$ and otherwise reveals
  which basis value failed. In the retry node the constant plane
  $I/15$ dominates the charged pullback because
  $p+(1-p)/15-7/8\le1/15$ for $p\le15/16$. Free coins preserve
  the plane. At a favorable free announcement the population becomes
  $x/256+255/256$. A run of $n$ favorable results gives
  $x\ge1-256^{-n}$ from every entry. Waiting up to $bn$ tosses
  misses such a run with probability at most $(1-2^{-n})^b$.
  With a fixed finite attempt cap, increase $n$ and then $b$ to
  approximate the capped geometric process of success $15/16$.
  Its value tends to $1-(7/8)/(15/16)=1/15$ as the cap grows.
* **Two directions.** The forward move on local 1 costs $3/8$.
  The reverse costs between $1/4$ and $3/8$. The terminal projector,
  $3I/4$ at Bob and $\mathrm{diag}(1/2,3/8)$ at Alice certify
  the upper $3/8$. The same favorable-run construction between
  transfers attains it in the limit. This is a custody example,
  with unchanged tensor order on each link.
* **Readout control.** Sorting the nonflat Bell input costs $1/2$.
  Conditional local outputs are both $I/2$ and the reference is
  either basis projector. A visible report allows perfect reward.
  Grouping the two reports leaves a product state with reference
  $(9/25,16/25)$. Further local public coins cannot reveal the bit.
  Thus the two optima are $1/2$ and $7/50$. Reusing the original
  reference after each visible branch would erase the advantage.
* **Constrained cost.** With target $9/10$ require expected number
  of attempts at most $11/10$ and half that usage at most $3/5$.
  These two resources are deliberately proportional. The AT-08
  regression separately exercises different resource directions.
  A free initial lottery mixes the full finite retry plan and abort
  to hit the target exactly. The full plan is strictly feasible.
  [The checker](ceilings09.py) replays original reward, cost and
  every resource, including failures, and rejects a non-strict
  witness. For reward multiplier $\alpha$ and nonnegative resource
  multipliers $\lambda$, a certified upper $U$ on adjusted score
  gives the lower cost $\alpha F-\lambda\cdot B-U$ by weak duality.
  Here $\alpha=14/15$ and $\lambda=0$. The adjusted singleton
  plane gives $U=0$, so cost is at least $21/25$. The retry
  policies above approach reward one and cost $14/15$. Mixing
  them with abort approaches cost $21/25$ with strict resource
  slack. This proves the infimum. No feasibility conclusion is
  inferred by simply truncating a constrained optimum.

The AT-07 mixed rotation still has a disk certificate and a matching
program of value $7/8$. Its unitary steps need a different proof
from a positive reset minorant. Hidden automaton states remain
sealed as in [AT-08](../arith_tensor_08/METHODS.md). These sufficient
conditions do not give a universal adaptive stopping rule.
