# TGB-10 · Coherent spacetime under a terminal test

## 1. Contract and the zero-cost obstruction

Fix a finite source $\omega_{RA}$, an inaccessible reference $R$, the input
$A$ supplied once to the device, and a **trusted** terminal POVM
$M=(M_y)$ on $R B$. The device must deliver $B$ before the test. The
verifier produces the reported outcome. Fix a target law $p_*$ and require

$$
 d_{\rm TV}(p,p_*)=\tfrac12\|p-p_*\|_1\le\epsilon.
$$

This includes a fixed input ensemble with a hidden classical label in $R$
and a controlled test that reports the label. The guarantee is for the
specified joint distribution. A separate guarantee for every input needs
separate constraints and one common physical channel.

With a known single output law, arbitrary classical sampling and permission
to emit the answer directly, the minimum coherent volume is **zero**.
Sample that law. Even dyadic probabilities approximate any finite law to
positive TV tolerance by rounding with a sufficiently fine denominator.
For exact sampling assume access to the law as a sampling primitive or an
appropriate effective sampler. The statement excludes mandatory quantum
operations. A trusted output-only POVM can also be satisfied by fresh
preparation of any compatible output, with no storage across earlier cuts.
Preparation may have a cost. These obstructions apply even if an original
circuit has enormous intermediate Schmidt ranks.

We count a branch's logical wire-time and peak by

$$
 V=\int Q_{\rm live}(t)\,dt,\qquad
 Q_{\rm live}=Q_{\rm data}+Q_{\rm message}+Q_{\rm work}+Q_{\rm service},
 \qquad Q_{\rm live}\le B_{\max}.
$$

Charge each allocated wire once, including idle memory, in-flight systems,
clean targets and scratch during an operation, and wires occupied through
measurement and reset until safe reuse. Service counts additional coherent
apparatus inside the boundary. External reference and trusted final tester
are excluded. A different boundary must include their costs. Report
communication events and transmitted dimensions separately from message
residence. A $k$-dimensional register costs $\lceil\log_2 k\rceil$ binary
wires in its own allocation. Logs are base two. Classical controller bits,
bit-time, randomness, measurement counts and heat have separate ledgers.
Finite peak is a **per-run** constraint. The objective below is minimum
$\mathbb E V$. Any such lower bound applies to worst-case volume too.
No lower bound in seconds follows without a clock or duration constraints.

We first solve a model in which a protected register must survive some
other prescribed computation. We then give bounds for less structured
adaptive computations. All examples are synthetic. The model does not
assign a mandatory protected register to the earlier Fourier sampler.

## 2. A cost formula for an entire protected computation

Purify the source as $|\psi\rangle_{SA}$, $S=RE$, with $E$ inaccessible
and unmeasured. Write $\rho=\psi_S$ on its support and lift the effects to
$N_y=M_y\otimes I_E$ in the appropriate tensor order. For a unit vector
$v$ on $S B$, write $r(v)=\operatorname{rank}\operatorname{Tr}_B vv^*$,
$m_y(v)=v^*N_yv$, and $\rho_v=\operatorname{Tr}_B vv^*$.

**Model.** A finite directed graph has start and finish, with a nonempty
walk required. Each edge $e$ lasts $d_e>0$ and requires $a_e$ base wires.
A typed protected register of $b$ wires alongside it costs
$d_e(a_e+b)$, with $a_e+b\le B_{\max}$. A fixed capacity for that register
can be carried unchanged around any feasible walk. Edge-specific upper
limits on $b$ are allowed. The graph can encode legality, workspace,
communication delays, recomputation, cleanup and a required service.
Transitions may depend on the classical history.

* Every chosen edge contains a quantum cut of the stated protected
  dimension. All influence of $A$ on the delivered system passes through
  this register and classical records at the cut. Base computation has
  no independent coherent channel for source information. For example,
  use a disjoint reversible workload on known inputs with no coupling to
  the protected data. Uncounted entangled bridges, repeat calls for a fresh
  correlated input, and access to $S$ are excluded.
* Local instruments and decoding are arbitrary. The controller may keep
  any finite label for free in the quantum objective. It may use
  randomization. All branches terminate before the test, with finite
  expected volume. There is no conditioning on the verifier's answer.
* The equality prices the **interior**. Endpoints and changes of code
  at boundaries are ideal maps outside the timed intervals. Input and
  output interfaces must fit their separately specified budgets. If
  implementing the maps takes additional time or workspace, the formula
  remains a lower bound provided the same interior contract holds. A
  charged implementation is given in Section 6.

Define $g_b$ as the shortest start-to-finish walk cost with a constant
$b$ under the cap, or infinity if infeasible. Use only finite entries.
The feasible widths form an initial segment and $g_b$ is nondecreasing
by deleting unused capacity. This also covers monotone edge prices and
downward closed capacities. A walk with widths $b_e$ costs at least
$g_{\min_e b_e}$.

### Theorem 1 · Terminal measurement and the cheapest feasible walks

The minimum expected interior volume is

$$
 \min \sum_i w_i g_{b_i}
 \quad\text{over}\quad
 w_i\ge0,\quad \sum_i w_i=1,\quad r(v_i)\le 2^{b_i},\quad
 \sum_i w_i\rho_{v_i}=\rho,\quad
 d_{\rm TV}\!\left(\sum_i w_i m(v_i),p_*\right)\le\epsilon .
 \tag{1}
$$

An empty feasible set means impossibility. A finite optimum needs at most
$(\dim S)^2+|Y|+2$ atoms, taking $S$ on the support. Thus peak feasibility
can be tested by varying the cap. For minimum worst-case interior volume
restrict atoms to $g_b\le L$ and find the smallest feasible $L$.

**Proof.** Refine each classical trajectory all the way to a product
of Kraus maps, splitting mixed ancillas and final discarded systems into
pure components. This is a mathematical decomposition. It need not be
observable by the controller. With the label fixed the product factors
through each protected cut, so its rank is at most $2^{\min_e b_e}$.
This uses the cut assumption even for hidden environment wires.
Applying the product to the $A$ half of the purification gives a vector
of no larger Schmidt rank. Its squared norm is its probability. Over
the ensemble the $S$ marginal is fixed by trace preservation. Linearity
gives exactly the final law. Charge each trajectory its least width's
walk price. The convex hull of the finite union of compact rank-bounded
atom sets $(\rho_v,m(v),g_b)$ is compact. It contains even the barycenter
of countably many branches. Carathéodory's dimension bound gives the
displayed finite size and compactness gives attainment.

Conversely take Schmidt bases with
$\psi=\sum_j\sqrt{\lambda_j}|j\rangle_S|j\rangle_A$ on positive support.
For $v_i=\sum_j |j\rangle|u_{ij}\rangle$ define

$$
 K_i |j\rangle = \sqrt{w_i/\lambda_j}\, |u_{ij}\rangle.
$$

The marginal equality implies $\sum K_i^*K_i=I$ on that support, by
taking the transpose in the chosen basis. Extend arbitrarily on unused
inputs with a separate zero-probability outcome if necessary. Factor
$K_i$ through an isometry from its image coordinates in at most $2^{b_i}$
dimensions. The first factors implement an instrument since they have
the same effects $K_i^*K_i$. Record $i$, take a cheapest feasible walk,
hold the code unchanged, and apply the isometry at delivery. This realizes
the desired ensemble and price. The same argument with a hard path price
limit proves the worst-case assertion. $\square$

In particular pure input is unnecessary. For a mixed input it is essential
to keep the **whole** purifying marginal fixed in (1). For a single
window of length $T$ with no base wires $g_b=Tb$. Zero protected cost
there is possible exactly when a separable $S:B$ state with the prescribed
$S$ marginal passes the TV constraint, by the product-vector decomposition.
The graph version prices simultaneous feasibility of a code and a
schedule. Minimizing their costs in isolation can lose this constraint.

### Corollary 1 · Dual witnesses for arbitrary tests

For Hermitian $H$ on $S$ and a real score $h$ on outcomes, check

$$
 v^*(H\otimes I+\sum_y h_y N_y)v\le g_b
 \quad \text{for all feasible } b,\quad r(v)\le 2^b,\quad \|v\|=1 .
 \tag{2}
$$

Then the lower bound is
$\operatorname{Tr}(H\rho)+h\cdot p_*-\epsilon\,\operatorname{osc}(h)$,
where $\operatorname{osc}(h)=\max h-\min h$. Its supremum equals (1)
when feasible. Testing (2) can itself be difficult.

**Proof.** Average (2). Moving probability mass at most $\epsilon$
loses at most the indicated oscillation penalty. For the converse add to
the compact atom hull all vectors $(0,\delta,0)$ with
$\sum\delta_y=0,\ \|\delta\|_1\le2\epsilon$, and the upward ray in cost.
This closed convex set has the desired minimum at $(\rho,p_*)$.
Using signed shifts here is exact since the unshifted law is physical.
Strictly separate a point there below the minimum. The coefficient of
cost in the separating lower inequality is nonnegative by the ray and
strictly positive by feasibility at the same marginal and law. Normalize
it to one. Minimizing over the signed shifts gives the oscillation term
by moving mass between extremal coordinates. Absorb the constant of the
affine minorant into $H$ using unit trace. This yields (2) with a bound
above the proposed lower point. $\square$

### Corollary 2 · Flat reference with a trusted projector

Let $\psi=\Phi_r=r^{-1/2}\sum_{i=1}^r |ii\rangle$ and test its projector
with ideal pass probability one. Set $f_b=\min(1,2^b/r)$. Formula (1)
reduces to the lower convex envelope

$$
 \min_{w\in\Delta}\sum_b w_b g_b
 \quad\text{subject to}\quad \sum_b w_b f_b\ge1-\epsilon .
 \tag{3}
$$

**Proof.** A rank-$k$ vector has squared overlap at most $k/r$ by
projection onto its left support. For $k=\min(2^b,r)$ mix the normalized
maximally entangled vectors on all $k$-subsets uniformly. Each coordinate
appears with probability $k/r$, so the marginal is exactly $I/r$.
Every vector achieves $k/r$. Mix widths independently at the start.
A linear optimum uses at most two positive weights by the normalization
and single inequality. Equivalently a line $\alpha+\beta f_b\le g_b$
with $\beta\ge0$ certifies $\alpha+\beta(1-\epsilon)$. $\square$

For $r=2^h>1$, a full-capacity single delay has minimum expected
protected width

$$
 h\max\{0,(1-\epsilon-1/r)/(1-1/r)\}.
$$

Indeed $2^b/r$ lies below its endpoint chord on $[0,h]$ by convexity.
One coin chooses full transmission or measurement in the Schmidt basis
and classical restoration, attaining the chord. This can be fractional
even when the minimum **peak** is $h$. For a capped graph the chord
need not be optimal. Section 6 exhibits an interior width on the frontier.

## 3. Which tensors actually witness a cut?

### Pure targets, smoothing and marginal preservation

For decreasing positive squared Schmidt coefficients $\lambda_i$, let
$L_k=\sum_{i\le k}\lambda_i$ (saturating at one) and
$D_\eta=\min\{k:L_k\ge1-\eta\}$ for $0\le\eta<1$. Fidelity to a pure
state means its projector probability throughout this study.

**Lemma 2.** Among freely chosen states of Schmidt number at most $k$,
the maximum fidelity to the pure target is $L_k$. Thus any implementation
whose terminal requirement implies fidelity at least $1-\eta$, and whose
state at the test has Schmidt number bounded by the dimension crossing the
cut, needs at least $\log_2 D_\eta$ bits of coherent dimension in the
worst case. Round up for binary registers. This implication holds with
$\eta=\epsilon$ for the target projector or for trace distance at most
$\epsilon$ by applying that projector.

**Proof.** For a pure approximant project the target onto the approximant's
left support. Cauchy-Schwarz bounds squared overlap by the projection
weight. In the Schmidt basis the diagonal of a rank-$k$ projector has
entries in $[0,1]$ summing to $k$, giving at most $L_k$. The normalized
top-$k$ truncation attains it. Schmidt number is the least possible
largest rank in a pure-state decomposition, so linearity extends the bound
to mixtures. A product of Kraus maps through a $k$-dimensional cut gives
such a decomposition as in Theorem 1. $\square$

This is also projection-smoothed log rank. The least log rank of a
normalized state within trace distance $\eta$ of the **reduced** target
is $\log D_\eta$. Its support must capture $1-\eta$ by the support
test, and normalizing the retained diagonal spectrum achieves tail mass
in trace distance. For purified distance on pure approximants the tail
budget is the square of the distance, from $\sqrt{1-|\langle u,v\rangle|^2}$.
These smoothings have different radii. Smoothing alone supplies no
measurement-to-state implication. For mixed targets one can minimize
Schmidt number over states with the required marginal and TV ball.
For the purified input convention this is exact for fixed peak with
unlimited classical labels by (1). Dropping $E$ or the marginal gives
a relaxation. A single Schmidt spectrum of a chosen purification can
overcharge a mixed target with unobserved environment.

**Stronger projector bound for a fixed source.** For the target and
input both $\psi$, dimension $k$ and free classical labels, the
[Farber–Gour threshold](https://arxiv.org/abs/2610.14785) in the
squared convention used here gives, for $k$ below source rank,

$$
 \beta^2=\frac{\sum_{i>m}\lambda_i^2}{k-m},\qquad
 c=\sum_{i\le m}\lambda_i+(k-m)\beta,\qquad F_{\max}=c^2 .
$$

Use the first $m=0,\ldots,k-1$ with $\lambda_{m+1}\le\beta$.
The last candidate works. Removing an entry above the current threshold
lowers the next threshold, so all removed entries exceed the final one.
At full rank use the identity.

**Proof.** Write $P=\operatorname{diag}\lambda$. Rank-$k$ here and below
allows smaller rank. A channel with rank-$k$ Kraus operators $K$ has
projector probability $\sum_K|\operatorname{Tr}(PK)|^2$ by the Schmidt
expansion. Choose diagonal $Y$ with entries $c\lambda_i$ on the first
$m$ positions and $c\lambda_i^2/\beta$ on the rest. The largest $k$
squared singular values of $P Y^{-1/2}$ sum to one. In the Hilbert-Schmidt
inner product against $K Y^{1/2}$, project the first matrix onto the
column space of the second. The squared norm of that projection is at
most one by the same projector argument. Thus
$|\operatorname{Tr}(PK)|^2\le\operatorname{Tr}(Y K^*K)$, summing to
$\operatorname{Tr}Y=c^2$.

Choose a distribution of $(k-m)$-subsets of the tail with inclusion
probabilities $\pi_i=\lambda_i^2/\beta^2$. They sum to $k-m$.
Partition a line into consecutive intervals of lengths $\pi_i\le1$,
and select intervals hit by the integer lattice shifted uniformly in
$[0,1)$. Apart from null endpoints this gives exactly those probabilities
and size. For subset weight $w$, take $\sqrt w$ times a diagonal Kraus
operator with entries one on the head, $\beta/\lambda_i$ on the chosen
tail and zero elsewhere. Its expected completeness follows from the
inclusion probabilities and its weighted trace is $\sqrt w c$. Factor
through the code as in Theorem 1. $\square$

For $(1/2,1/4,1/4)$ and $k=2$, the free value is $3/4$ while the fixed
source permits only $(1/2+\sqrt{1/8})^2<3/4$. At error $1/4$ the
dimension lower bound strengthens from two to three. The free truncation
changed the inaccessible marginal.

### Finite records, mixed branches and operator rank

With at most $Z$ distinguishable cut labels, include timing, routing,
shared randomness used across the cut and any retained controller state
in that alphabet. For one cut of dimensions $k_z$ an exact description
uses positive subnormalized $\sigma_z$ on $S\otimes\mathbb C^{k_z}$ and
trace-preserving completely positive maps $D_z$ to $B$ with

$$
 \sum_z\operatorname{Tr}_{K_z}\sigma_z=\rho,\qquad
 \tau=\sum_z(\mathrm{id}\otimes D_z)\sigma_z.
$$

Test $\tau$ with $N$. The width price is weighted by
$\operatorname{Tr}\sigma_z$. Necessity follows by taking the actual cut
states. Sufficiency follows by decomposing each $\sigma_z$ into vectors,
using the inverse-Schmidt construction in Theorem 1 with the code as
output, and forgetting the refinement inside each $z$. This permits
hidden encoder and decoder Kraus indices. Giving the decoder every
refinement for free would change the problem. The constraints are
generally bilinear in states and decoders.

For the flat projector of rank $r$ this yields

$$
 F\le \sum_z \min\{ p_z\min(1,k_z/r),\, k_z^2/r^2\}.
$$

The first term follows from Lemma 2 on each normalized branch. For the
second let $A_i:r\to k_z$ and $B_j:k_z\to r$ be encoder and decoder
Kraus matrices for that label. Put
$J=\sum_i|\mathrm{vec}(A_i)\rangle\langle\mathrm{vec}(A_i)|$ and
$T=\sum_j|\mathrm{vec}(B_j^*)\rangle\langle\mathrm{vec}(B_j^*)|$.
The partial trace of $J$ over the code is at most identity, up to
transpose. If $J$ has eigenvalue $s$ with unit eigenvector $u$,
$s\operatorname{Tr}_K uu^*\le I$ and that marginal has rank at most
$k_z$, hence $s\le k_z$. Since $\operatorname{Tr}T=k_z$, the branch
contributes $\operatorname{Tr}(JT)/r^2\le k_z^2/r^2$.
For equal $k$ with $Zk\le r$ use disjoint coordinate blocks, transmit
each intact and send leftover basis states incoherently through label one
to a vector in its block. This attains $Zk^2/r^2$.

The operator Schmidt rank of $\tau$ is at most $L=\sum_z k_z^2$.
Expand each $\sigma_z$ in code matrix units and apply the decoder.
If a target $\tau_*$ has realignment singular values $s_i$ and an
independently proved test stability estimate
$\|\tau-\tau_*\|_2\le C\|p-p_*\|_1$ (Hilbert-Schmidt norm here), then

$$
 \sum_{i>L} s_i^2\le (2 C\epsilon)^2 .
$$

Realignment preserves that norm. Projection onto the approximant's
column space captures at most the largest $L$ squared singular values,
proving the claim. An informationally complete test with linear inverse
$D$ admits $C=\|D\|_{1\to2}$. An unmeasured environment typically
prevents this. The same expansion works on an observed marginal.
Free classical records can make this rank arbitrarily large at zero
protected cost.

**Mixed example.** Take $r$ equiprobable identical classical letters on
$R,A$ and demand the ideal joint computational-basis law on $R,B$.
The target is separable but has operator rank $r$ since its diagonal
correlation matrix is $I/r$. Even for this incomplete POVM an exact
match needs $L\ge r$ by matrix rank after local measurement. A sharper
bound is

$$
 d_{\rm TV}\ge \max(0,1-\sum_z k_z/r).
$$

Indeed correct guesses have probability
$r^{-1}\sum_{z,i}\operatorname{Tr}(G_{i|z}\sigma_{z|i})$ with a decoder
POVM $G$ and input-conditioned subnormalized code states at most identity.
Summing traces gives the bound, and the fixed uniform marginal makes TV
exactly the error probability. Assign distinct orthogonal slots to as
many letters as possible and misreport overflow letters, attaining it.
This is a terminal task on which finite classical capacity matters even
at Schmidt number one.

**Blind and partially sensitive tests.** $\Phi_2^+$, $\Phi_2^-$ and the
equal mixture of $00,11$ have the same joint Z law. The first two are
orthogonal. One measured bit and classical restoration give the mixture
with zero protected wires. Testing equal outcomes in a random common X or
Z basis gives effect $I/2+(XX+ZZ)/4$. Its Bell-basis eigenvalues are
$1,1/2,1/2,0$, so passing with probability $1-\epsilon$ implies
$F\ge1-2\epsilon$ for the plus target. The mixture passes with $3/4$
and saturates the inference. This illustrates how a test supplies the
factor converting TV to a fidelity budget.

## 4. Composing cuts with one global error

### Proposition 3 · Occupied intervals

Suppose every admissible protocol satisfying the **same terminal**
constraint has $\mathbb E Q_{\rm live}(t)\ge b_j$ for almost every
$t\in I_j$, where $I_j$ are fixed disjoint intervals of lengths
$\Delta t_j$. Then

$$
 \mathbb E V\ge\sum_j\Delta t_j b_j.
$$

A sufficient operational certificate is a valid single-cut relaxation at
each such time. Include all in-flight messages and side information,
allow arbitrary future recomputation using those resources and verify
that the real continuation factors through them. Use a lower bound on
**expected** width, for example (1) with a unit storage price. Each cut
can use the full global TV budget because each describes the same
terminal law. Fixed-width implementations may instead use a dimension
bound on their deterministic allocation.

**Proof.** Extend occupancy by zero after termination. Integrate the
pointwise expectation inequalities and interchange integral and
expectation by nonnegativity. More generally use nonnegative weights
$\theta_j(t)$ supported on $I_j$ with $\sum_j\theta_j(t)\le1$ and
replace lengths by $\int\theta_j(t)\,dt$. For random windows one can
apply the same argument on the joint time and trajectory space when
the occupancy lower bounds hold conditionally on activation, using
expected occupied lengths. In particular the conditioning must preserve
the hypotheses, including the appropriate error guarantee. $\square$

Necessary cautions for a deduction from these local data alone follow
from explicit failures.

* A width at isolated boundaries gives no residence time. Make each
  retention interval arbitrarily short. Two coincident tests of the same
  held qubit also cannot both charge its full duration. Without other
  constraints the best pointwise bound is the maximum of overlapping
  demands, realized by choosing that occupancy function.
* A one-qubit Bell delay with $\epsilon=1/8$ needs peak one, yet a coin
  holds the qubit on only $3/4$ of runs. Put two consecutive windows of
  total duration four on the same pair. One intervention suffices for
  both, giving volume three. Assigning half the error to each window
  would falsely demand $7/2$. A shared failure can be perfectly
  correlated. Conversely, disjoint failure events can exhaust the
  single budget.
* An observed rare flag of probability $\delta$ can be completely wrong
  for joint TV $\delta$. Unconditional error cannot be imposed on a
  surviving branch. With a common known flag law the joint TV is the
  probability-weighted sum of conditional TVs by expanding the norm.
  Without the flag in the output, errors can even cancel.
* Known intermediate states can be discarded and regenerated from a
  classical recipe near the next use. A checkpoint alone cannot charge
  the intervening time. With a fresh correlated source or a saved
  quantum copy off the ledger, the claimed rank factorization fails.
  Recomputation from the charged message and independent workspace is
  already allowed in Theorem 1.

### Theorem 4 · A bound for adaptive control graphs

Consider a finite directed graph with a start $s$ and sink $t$.
Each actual run ends at $t$ with finite expected number of edge visits.
Edge $e:u\to v$ charges at least $c_e$ on that visit. Charges must be
additive or assigned from disjoint resources. Delete edges that violate
peak. Supply a convex closed set $K_e$ containing the law of the **final**
answer conditional on each actual entry to $e$, given its history.
These can be outer bounds. For example a cut of $b_e$ qubits that
persists across this edge can use the measured convex hull of
rank-$2^{b_e}$ vectors when the no-bypass hypothesis holds. A
postselected branch need not have the original marginal. Conditioning
on an edge selected by a measurement must include that selection.

For real functions $\phi_u$ on outcomes with $\phi_t=0$ assume

$$
 \sup_{r\in K_e}(\phi_u-\phi_v)\cdot r\le c_e .
$$

Then

$$
 \mathbb E V\ \ge\ \phi_s\cdot p_*-\epsilon\,\operatorname{osc}(\phi_s).
 \tag{4}
$$

**Proof.** Let $x_{e,y}$ be the expected number of traversals of $e$
times the indicator of final outcome $y$, with the expectation taken
over the product. Summing conditional laws shows
$x_e\in\operatorname{cone}(K_e)$. For each $y$ the flow has divergence
$p_y$ at start, $-p_y$ at sink and zero elsewhere, since each trajectory
telescopes even through cycles. Multiply edge inequalities by visit
mass and sum. The result is bounded above by expected charged volume
and equals $\phi_s\cdot p$ on the potential side. Apply the TV bound.
$\square$

Minimizing $\sum_e c_e\sum_y x_{e,y}$ under these flow, cone and single
TV constraints is a lower relaxation, an LP for explicitly polyhedral
$K_e$. Pairwise consistent visit laws need not be realizable by one
instrument. No general achievability is claimed. For example, if two
sequential one-qubit tasks require a common unknown input to be sent
to two isolated receivers with no forwarding, each receiver separately
can pass an ideal Bell test. Both cannot have pure Bell marginals with
the same reference. Purity of the first marginal forces its product
with the remaining receiver by positivity and support, contradicting
the second test. Any relaxation retaining only individual perfect-test
feasibility misses this compatibility obstruction.

**Sharp flagged example.** A trusted fair bit selects a one-tick or
three-tick delay on a Bell half and is revealed before encoding. The
test reports the flag and projector result. The other delay is inactive.
A zero-wire route passes at most half the time and a one-wire route can
pass surely. Order outcomes by short pass, short fail, long pass, long
fail. The first zero-price edge fixes the flag marginal only. At its end
take $\phi=(1,-1,3,-3)$ and at start take $(2,-4,2,-4)$. The difference
on the first edge has expected value at most zero under a fair flag.
On each selected route the intermediate score is at most its price
in expectation. Thus (4) gives $2-6\epsilon$. For the second segment
use $(1,-1,1,-1)$ at both nodes, giving $1-2\epsilon$. Zero is always
available. Dephase a mass $\min(2\epsilon,1)$ of all trials, using long
runs first, and keep the rest intact. This attains the maximum of the
three bounds. At $\epsilon=1/8$ the two individually valid contributions
sum to $4(1/2-2\epsilon)=1$, whereas the optimum is $5/4$. Each
individual bound allowed all error on its own flag.

## 5. Weighted reversible workload

Use a topologically ordered DAG with every vertex an ancestor of the
single sink or the sink itself. Sources can be toggled freely. A clean
reversible oracle places vertex $v$ on blank wires when its parents are
present and erases it by the inverse with the same prerequisites.
Width $w_v$, duration $d_v$ and clean temporary space $s_v$ are integer
inputs. Temporary space is returned after each serial toggle. Charge
the union of before and after sets plus scratch for **all** $d_v$ ticks.
Require one nondestructive one-tick visit while the sink is present and
end with an empty graph. This visit marks service, with no copied quantum
output. General circuits need not obey this pebble game.

**Proposition 5.** With $b$ additional continuously protected wires, put
$q_v=b+w_v+s_v+\sum_{u\in{\rm parents}(v)}w_u$. Peak is at least
$\max_v q_v$, and

$$
 V\ge 2\sum_v d_v q_v + b+w_{\rm sink}.
$$

Every vertex must be placed by ancestry and erased by cleanup. Each such
toggle holds its parents, its target and scratch. The visit is additional.
This proves both claims. The two-mask-layer graph (before and after visit)
has one edge per legal toggle or visit, so its capped shortest path is
exact for the game by direct correspondence. A closed reachable set
omitting the goal proves infeasibility. Otherwise labels $D(s)=0$ and
$D(v)\le D(u)+c_e$ on that closed set telescope to a price lower bound
$D(t)$. A walk of that price proves equality. Minimum feasible peak
follows from a walk at that cap and infeasibility one below by monotonicity.
An independent computation minimizes twice the distance to a mask
containing the sink plus the visit cost. For fixed width the pre- and
post-visit toggle graphs are symmetric copies and each edge reverses
at the same price, proving the equality.

Storing every vertex in order and reversing the order after visiting
works on any such graph. For a path one may instead bridge a segment
by computing the left midpoint, bridging the right half with that
midpoint present and reversing the left computation. Induction leaves
only the segment endpoint, preserving the external predecessor. For
$2^m$ vertices the forward toggle count triples at each level, with one
toggle at length one. There are $2\cdot3^m+1$ actions including visit
and cleanup and at most $m+1$ simultaneous vertex registers, since at
most one extra midpoint is held at each recursive level. With maximum
width $w$, scratch $s$ and duration $d\ge1$ this bounds peak by
$b+(m+1)w+s$ and volume by that peak times $d(2\cdot3^m+1)$.
The exponential state search is unnecessary for this construction.

## 6. Charged tensor replacement and records

In the workload examples the protected checkpoint is half of $\Phi_8$.
For code width $b<3$ split its computational index into $3-b$ high bits
and $b$ low bits. This is a wire partition. Measure the high bits in
parallel, retain their label, reset those wires and release them. Hold
the low bits through the chosen graph walk. Allocate fresh zero wires at
delivery and restore the high bits by classically controlled flips.
Once the verifier accepts delivery, erase the controller records.
The initial protected input is supplied externally. The low wires pass
to the tester, which owns final disposal. The graph itself is uncomputed.

Each measurement layer, measured-wire reset and allocation with restoration
takes one tick on three occupied wires, with zero extra coherent apparatus
in this logical model. Thus the additional volume is nine, with $3-b$
measurements, resets and controlled restore slots. For $b=3$ there is
no interface action. The protocol is local with zero transmitted wires.
The controller samples a route before entry and keeps its fixed-width
index plus any measurement label. Reserve label bits from the start of
measurement. Classical cleanup uses one tick if there are records,
after handoff with no device quantum wires. Randomness is a classical
primitive here. The receipts count the route result and measurement
records, excluding a physical random-bit generator and any verifier log.

With $k=2^b$, exactly the entries of the original entangled density
matrix inside $8/k$ blocks of size $k$ survive. Summing the surviving
entries against the projector gives $(8/k)k^2/64=k/8$. Thus this
explicit rank-reduced representation saturates (3) in the interior.
For the charged menu replace $g_b$ by $g_b+9\,{\bf1}_{b<3}$ in (3).
This is exact **within this menu** by mixing and the shortest path
proof. It is an upper bound for an unrestricted implementation with
these operations available. The ideal price still bounds it below.
No uncharged projection onto a favorable branch is used.

For the path at peak 12 the interior points are
$(1/8,291),(1/4,330),(1/2,386),(1,520)$.
The line $252+268 f$ lies below all four and is tight at the last two.
At $\epsilon=1/8$ use weights $1/4,3/4$ there, obtaining $973/2$.
With charged endpoints the supporting line becomes
$(1880+1760 f)/7$, tight at widths zero and three. Use respective
weights $1/7,6/7$, obtaining $3420/7$. Each cost includes all
recomputation. Both policies have worst-case price 520. With peak 11,
even a two-wire cut gives pass at most $1/2$ and a three-wire walk is
infeasible by the nine-wire minimum base peak. Thus 12 is minimal at
this tolerance under the contract.

### Entropy and heat

For a route $U$ and label $Z$, record
$H(U,Z)=H(U)+\sum_u p_u H(Z|U=u)$ by expanding the log joint law.
The charged path mixture has eight records of probability $1/56$ and
one of $6/7$. Its entropy is $h_2(1/7)+3/7$ bits, its minimum fixed
alphabet storage is four bits, and $H(Z|U)=3/7$. Its allocated expected
record bit-time is $(4\cdot43+6\cdot54)/7=496/7$. This includes a
classical cleanup tick. If a retained copy reveals the entire record,
the conditional entropy of the original vanishes. Resetting both copies
still costs the joint entropy in the ideal erasure bound.

For a classical record $C$ erased to a fixed pure state with an
accessible classical register $Y$ left unchanged, the logical entropy
decrease of $CY$ is $H(C|Y)$. Assume a finite system initially product
with a Gibbs bath at $T>0$, joint unitary evolution, cyclic controls
returned without entropy sinks, and count the bath energy increase
$Q_{\rm bath}$. Then

$$
 Q_{\rm bath}\ \ge\ k_{\rm B} T\ln 2\, H(C|Y).
$$

Indeed total entropy conservation makes the bath entropy increase
in bits equal to the system entropy decrease plus final mutual
information. Nonnegative relative entropy of the final bath with
respect to its initial Gibbs state gives
$Q_{\rm bath}/(k_{\rm B}T)\ge\ln 2\,\Delta S_{\rm bath}$, proving the
inequality. Include every retained register used for erasure in the
system. For imperfect reset use the actual joint entropy difference.
Exact pure reset can be impossible for a finite full-rank bath by rank
conservation. Reaching the ideal limit requires additional physical
assumptions such as large reservoirs and reversible control. Translating
heat to work also needs energy accounting. Measured qubits correlated
with records may be cleared conditionally. Do not charge the same entropy
again for a copy. Quantum side information requires a joint quantum
entropy analysis, with potentially negative conditional entropy.
No heat measurement or joule estimate follows from the logical receipts.

## 7. Scope and context

The exact result concerns one supplied source surviving a prescribed
typed computation. It does not establish a general efficient method for
checking rank-constrained witnesses, optimal finite-alphabet codes across
adaptive paths, or the optimum of arbitrary gate networks that reuse
workspace to carry source information. Formula (4) remains available
when justified edge laws replace the typed assumption. Proving a
positive lower bound for an unrestricted algorithm first needs a task
that excludes direct sampling and a proof that the proposed cuts are
unavoidable. Neither a physical speedup nor a QPU timing prediction is
inferred here.

Related work includes [Schmidt number](https://arxiv.org/abs/quant-ph/9911117),
[global tradeoffs in protocol memory](https://arxiv.org/abs/1112.3853),
[single-shot source compression](https://arxiv.org/abs/2610.14785),
[cumulative pebbling cost](https://arxiv.org/abs/1705.05313),
[finite-reservoir Landauer bounds](https://arxiv.org/abs/1306.4352)
and [erasure with quantum side information](https://arxiv.org/abs/1009.1630).
Here the reversible toggles, serial clock, joint terminal test and
explicit capacities define the optimization problem. Earlier repository
studies [TGB-01](https://github.com/patrickdugan/hybrid-notebook/tree/68a91dbe7fef94e46beed1525c46254145779a12/research/tensor_geometry/tg01_boundary)
and [TGB-02](https://github.com/patrickdugan/hybrid-notebook/tree/68a91dbe7fef94e46beed1525c46254145779a12/research/tensor_geometry/tg02_finite_transcript)
develop the memory and finite-label questions. The arguments above
specify the conventions needed for using them in a spacetime problem.
