# Convergence with unrestricted free loops

Consider the finite control model of [AT-06](../arith_tensor_06/GRAPH.md).
A visible node has a finite-dimensional density and a finite menu.
Include any bounded private registers in that density. Use one child
per visible outcome and sum the hidden Kraus alternatives for that
outcome. Permit free flagged abort and terminal effects in $[0,I]$.
No limit is imposed on the number or pattern of free local steps.
The optimum here is the supremum over all **finite** adaptive runs.
An infinite play with an assigned payoff at infinity is a separate
problem.

## Uniform convergence of attainable values

Write $L_n$ for the best score when continuing beyond depth $n$
is replaced by free abort. The horizon counts all actions. This gives
an increasing lower approximation with pointwise limit $V$ by
exhaustion. In fixed finite dimensions the following stronger statement
allows arbitrary cycles, even when no uniform exit probability exists.

**Proposition.** Suppose free actions have zero charge and every other
action has charge effect in $[dI,CI]$ for fixed $0<d\le C$. Then
$L_n\to V$ uniformly on all normalized states and nodes. The all-free
case also holds. The hypothesis concerns paid actions alone.

1. For any state take a finite near-optimal policy with nonnegative
   expected score, using abort if necessary. Its expected cost is at
   most one. The probability of reaching its $k$th paid action is at
   most $1/(kd)$. Indeed sum the conditional charge lower bounds over
   reached paid nodes. The expected number of paid nodes is at least
   $k$ times the probability of reaching that count. Prune immediately
   before that payment. The lost reward is at most this probability
   and future costs are nonnegative. No bound on the amount of free
   work between payments has entered.
2. Fix $k$. Every such truncated finite policy has a Hermitian score
   effect $A$ by Kraus pullback. Uniformly over **all** input states,
   $-kCI\preceq A\preceq I$ since no path incurs more than $k$
   charges. With only free actions one already has $0\preceq A\preceq I$.
   The set of effects is totally bounded in operator norm by finite
   dimension. It need not be closed. A finite net can be chosen with
   centers from actual policies. On normalized inputs, the evaluation
   error is at most the operator norm error.
3. Choose the original optimization error, the pruning error and
   the net radius each below $\epsilon/3$. Take the largest actual
   depth of the finitely many net policies over the finitely many
   nodes. Every longer horizon is within $\epsilon$ for every state.
   [Orbit.lean](Orbit.lean) checks the finite-net implication for a
   pseudometric policy space. Policies with identical effects may have
   distance zero.

This existence proof gives no effective depth from $(d,C,\epsilon)$
alone. It also does not cover unbounded private memory or arbitrary
nonzero singular tolls by this argument. Even in the all-free model
one cannot infer a small error from one small Bellman residual.
The next example separates policy convergence from convergence of
the AT-06 certificate family itself.

## Counterexample to completeness of finite matrix envelopes

[orbit.py](orbit.py) supplies a one-node, one-qubit menu and no
external services. There is a free turn $U=\operatorname{diag}(1,z)$
with $z=(3+4i)/5$, free abort, and a stop paying the projector
$P=|+\rangle\langle+|$. The input is $I/2$. Every turn fixes this
input, so the exact value is $1/2$. The identity is a valid AT-06
upper plane. **Every finite upper envelope of that form costs at
least one at this input**, even with arbitrary real weights and
arbitrary Hermitian planes.

To see this, restrict an upper envelope to equatorial pure states
with planar coordinate $(x,y)$ on the unit circle. Each plane has
the form $c_i+a_i x+b_i y$ with $c_i=\operatorname{tr}(H_i)/2$.
Set $r_i=\sqrt{a_i^2+b_i^2}$ and $M=\max_i(c_i+r_i)$. Stop
coverage gives $M\ge1$. The turn inequality gives
$W(\rho)\ge W(U\rho U^*)$. Starting at an equatorial maximizer
and iterating **backwards** produces further maximizers. They are
distinct. In fact $u_k=5^k(z^k+\bar z^k)$ satisfies
$u_0=2$, $u_1=6$, $u_{k+2}=6u_{k+1}-25u_k$. Thus
$u_k=1\bmod 5$ for $k\ge1$, inconsistent with $z^k=1$.

A plane with positive radius can attain this global maximum at only
one point of the circle. Finitely many such planes cannot support
the entire orbit. Some plane has $c_i\ge M$, so the envelope costs
at least one at $I/2$. The identity attains one. The unavoidable
certificate gap is exactly **1/2**. This also excludes a sequence
of finite exact invariants approaching the optimum for every graph.
It is stronger than a failure of one initialization of value iteration.

## A convergent replacement for this loop

Use the cone-representable upper function
$$
W(\rho)=\operatorname{tr}(\rho)/2+|\rho_{01}|.
$$
It dominates the stop and abort rewards and is invariant under
the unitary. The phase orbit is dense. Partition the circle into
arbitrarily small equal arcs and put more distinct powers than arcs
into them. The positive difference of the two indices of a colliding
pair gives a nonzero rotation arbitrarily close to zero in one
orientation. Its successive positive multiples wind around with
at most that spacing. Consequently the supremum of the finite stop
scores is exactly $W$ on every positive input.

A constructive error bound avoids density arguments. Sort the first
$n+1$ powers by half-plane and exact orientation. Check every cyclic
gap is below $\pi$. For adjacent unit vectors $v,w$, the cosine of
half their angle is $\sqrt{(1+v\cdot w)/2}$. Round its minimum down
with integer square roots. Every desired phase lies within half the
largest gap of a tested point. Since $|\rho_{01}|\le1/2$ on normalized
inputs, the uniform error is at most half of one minus that minimum.

| Maximum turns before stopping | Uniform value error at most |
|---:|---:|
| 8 | 0.052786404500043 |
| 32 | 0.005751705600000 |
| 128 | 0.000573137879345 |
| 512 | 0.000016688221822 |

The exact initial-state value already holds at zero turns. The table
bounds all states, including those whose best phase is far from the
starting one. For general cyclic graphs the missing step is a useful
upper certificate representation closed under their free operations.
The compactness proof alone does not supply a checkable finite one.
