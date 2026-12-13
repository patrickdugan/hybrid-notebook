# Combining witnesses and scheduling crossings

Use the [terminal transfer theorem](THEOREM.md) separately at each
partition. All inequalities being combined must apply to **one physical
protocol** under compatible source, tag and error assumptions. A promise
for experiments run on different states cannot be summed this way.

## 1. Geometry and attainment

For a graph, let $x_e$ be expected binary transmissions on edge $e$,
$\ell_e\ge0$ its cost and $h_C$ the per-cut demand after subtracting
valid initial and gate credits. For any nonnegative weights $y_C$,

$$
\sum_{e\in\partial C} x_e\ge h_C,\qquad
\sum_{C:e\in\partial C} y_C\le \ell_e
\quad\Longrightarrow\quad
\sum_e\ell_e x_e\ge\sum_C y_C h_C .
$$

The implication follows by exchanging two finite sums. A priced
multi-site operation can instead be a separate LP column with its
certified log-rank charge in each cut and its own cost. Treating a free
nonlocal gate as a local operation would invalidate the first inequality.
Dual feasibility prevents paying for the same transmission repeatedly.

For points in Euclidean space take cuts
$\{x:g\cdot x\le u\}$ with measure
$d\nu=\sqrt{\pi/2}\,d\mathcal N(0,I)(g)\,du$. For each segment the
separating interval in $u$ has length $|g\cdot(x-y)|$. Its normalized
Gaussian mean is $\|x-y\|_2$. Thus

$$
\mathbb E\sum_i \ell_i b_i\ge\int h_C\,d\nu .
$$

For routed links with greater physical length the inequality persists.
For constant demand $h$ over cuts splitting a terminal set $S$ this
gives $hW(S)$, with $W(S)=\sqrt{2\pi}\,\mathbb E\max_{x\in S}g\cdot x$.
Indeed the interval splitting the set is its projected range and the
two extreme expectations are opposite. On a line $W$ is the diameter.
For a planar convex polygon each proper generic cut of its hull crosses
two boundary edges, so integrating the perimeter gives $2W$.
This argument uses the hyperplane representation in
[Euclidean geometry in the asymptotic spectrum of tensors](https://github.com/openai/math/blob/231fff3d84657fd4e36282e32c099d048bbe6b68/preprints/Euclidean-geometry-in-the-asymptotic-spectrum-of-tensors-November-24-2026/build/intro.tex).
The operational relaxation need not be an additive spectral functional
on multipartite tensors.

**When is a cut price attainable?** A sufficient certificate consists
of an allowed protocol meeting the terminal law, equality on cuts with
positive dual weight and saturation of the dual edge constraints on
every used edge. For the integral require equality almost everywhere
and geodesic charges. This follows by writing the primal-dual difference
as a sum of nonnegative slacks. An LP solution alone supplies no channel
or state synthesis.

There is a constructive exact case for a known pure state on a tree,
with local ancillas, arbitrary local isometries, no input constraints
and no deadlines. Each edge separates a unique subtree of Schmidt rank
$r_e$. Send the support index for that subtree in
$\lceil\log_2 r_e\rceil$ wires. To see consistency, the support of a
parent subtree lies inside the parent site times the tensor product of
the child supports. Projection onto the orthogonal complement of any
child support has expectation zero. Expand an orthonormal parent basis
in these spaces to obtain an isometry. Start at the root with the target
expansion, send the child indices, and recurse. This realizes all edge
requirements at once **when the terminal verifier forces the exact
state**. See also [Yamasaki, Soeda and Murao on tree networks](https://arxiv.org/abs/1705.00006).
For approximate states, independently optimal truncations on different
edges need not be compatible. One sufficient extension is an allowed
ensemble of tree preparations satisfying the joint TV condition with
the required mean edge loads.

## 2. A network experiment with an exact integer obstruction

Fix the available graph. Edges carry local quantum messages. Start
product across sites conditional on free classical records, with no
other nonlocal resources. Verify the shared two-label state
$|G\rangle=(|0^n\rangle+|1^n\rangle)/\sqrt 2$ on the terminals. Choose
uniformly between all Z with all outcomes identical, and all X with even
parity. Report the full bit string and tag. Z costs $n$ measurements,
X adds $n$ Hadamards. The two pass projections are the span of the
two constant words and $(I+X^{\otimes n})/2$. They commute and their
product is $|G\rangle\langle G|$. Thus $f\ge1-2\epsilon$. The shared
bit has two equal Schmidt weights across every proper terminal cut,
so $h=(1-4\epsilon)_+$.

The following stronger argument handles adaptive branches that miss
**different cuts**. Refine the classical history and local Kraus labels.
On each branch, sites in distinct connected components of its used
quantum edges are product conditional on the refinement. A disconnected
terminal set therefore gives overlap at most $1/2$ with $G$ across some
cut on that branch. Connected branches contribute at most one. Averaging
forces $\Pr(\mathrm{connected})\ge h$. Each connected branch costs at
least the minimum graph Steiner tree cost $L$. In particular expected
cost is at least $hL$ even if the fractional cut LP is cheaper.

This is attainable. With probability $h$ start a root in $|+\rangle$,
copy its computational label coherently by local CX to a fresh zero
wire per child and send that wire down a minimum tree. Repeat at each
child. Measure nonterminal relay qubits in X, transmit the parity of
their outcomes classically and correct a single terminal by Z.
Simply tracing a relay destroys the phase. Otherwise distribute a
classically shared fair Z bit. The latter has the correct Z law and
uniform X law, at joint TV $1/4$. Mixing with the target gives the
claimed TV. This also proves exact attainment for the mean at
$\epsilon=0.001$. For $h>0$ an integer installed budget must permit a
connected branch, and a tree suffices. There is no per-trial rounding
of the **expected** traffic.

| Geometry and allowed edges | $W$ | Fractional, $h=1$ | Integer cost $L$ | Fractional at $h=249/250$ | Achievable mean at $h=249/250$ |
|---|---:|---:|---:|---:|---:|
| Consecutive path through $0,2,5,9$ | 9 | 9 | 9 | 8.964 | 8.964 |
| Unit equilateral triangle | 1.5 | 1.5 | 2 | 1.494 | 1.992 |
| Unit square perimeter | 2 | 2 | 3 | 1.992 | 2.988 |
| Unit star, origin relay, four axial leaves | $2\sqrt2$ | 4 | 4 | 3.984 | 3.984 |

For trees put $h$ on each edge and its length on the unique fundamental
cut. For cycles put $h/2$ on each edge and $1/2$ on each singleton cut.
Each proper cycle cut crosses at least two edges, and every edge meets
two singleton constraints. These matching primal and dual objectives
certify each LP. [networks.py](networks.py) enumerates every terminal
cut, every edge mask and an oriented optimal route. For $0<h\le1$
an integer capacity above one can be clipped to one. The star's
geometric width misses routing through the center. The cycles exhibit
a genuine fractional gap even when the hyperplane calculation equals
the LP. No extra geometric relays or direct links are available.

## 3. Local clocks, gates and memory

Let $T$ be the surrender time and let $h$ now denote the **undiscounted**
mean terminal rank-bit requirement from the transfer theorem. At time
$t$ assign every coherent carrier exactly once to a shore. Count actual
live binary memory $M_A(t),M_B(t)$ there, including any coherent
environment that may be used later. Bound any omitted external
dimensions by additional log widths $r_A,r_B$. A fixed external
purifier may be inaccessible throughout. It still enters the dimension
bound if it is included in the rank cut. A large preshared resource
requires initial credit and either storage accounting or an explicit
external allowance.

The refined Schmidt rank at $t$ fits both side dimensions. Applying
the same branch multiplication argument to the suffix gives, on either
side $i$, with effective cut events of capacity $c_s$ at times $s$,

$$
 h\le \mathbb E[M_i(t)+r_i(t)]+\mathbb E\sum_{t<s\le T} c_s,\qquad
 Th\le\int_0^T \mathbb E[M_i+r_i]\,dt+
                 \mathbb E\sum_{0<s\le T}s c_s .
$$

The second expression integrates the first by summing interval lengths.
Use the positive part of the first inequality before integration for
stronger bounds. Event capacity includes quantum crossings and nonlocal
gates. A gate idealized at a timestamp needs a valid causal factorization
at that time. For a gate with duration, charge internal carriers as
memory and locate its nonlocal operations explicitly, or retain a
conservative bound on remaining generation at every cut it straddles.
A bound just on the final unitary does not bound arbitrary unfinished
pieces of an implementation. The two sides' estimates can be added
only for disjoint physical occupancies.

**Finite latency on one link.** Take no omitted external systems and
allow initially product endpoints. A wire launched at $d$ arrives at
$a=d+\tau$ and undergoes no interactions in flight. Use a fixed set of
slots of known direction and capacity. For endpoint A count every
flying wire on B's side, so A's incident events are departures from A
and deliveries to A. For endpoint B reverse this convention. Let
$U_A(t),U_B(t)$ bound remaining incident capacities in these respective
calendars, including future direct gates on both sides. In these
inequalities $M_A,M_B$ now count **only** their local endpoint
registers. Count flying wires separately. All messages are delivered
by $T$ and none is initially in transit. Then

$$
\boxed{\displaystyle
\mathbb E\int_0^T Q_{\rm live}(t)\,dt
\ \ge\
\int_0^T\big[(h-U_A(t))_++(h-U_B(t))_+\big]\,dt
+\tau\,[h-\mathbb E b_0-\mathbb E\sum g]_+.}
$$

Indeed the two endpoint integrals are disjoint. Flight occupancy is
exactly $\mathbb E\sum_i b_i(a_i-d_i)$, which for constant latency yields
the last term. Initial credit here vanishes for the product start.
The formula also holds with accounted preshared systems kept at the
endpoints. For missing reference dimensions subtract their respective
allowances inside the positive parts. For varying delays use a minimum
latency or price each link separately. For speed at most $v$, flight
volume is at least expected routed qubit-distance divided by $v$.
Combine *alternative bounds on the same flight volume by maximum*.
Repeated cuts do not confer extra physical copies of a qubit.
These statements concern mean volume. A mean lower bound also bounds
the worst case from below. It need not hold on each random branch.

**Classical ledger.** Include content, addresses, sizes, choices of
idle slots, timing precision and stopping decisions in the classical
transcript. With $K$ distinguishable schedule symbols a fixed-length
representation uses $\lceil\log_2 K\rceil$ bits, or specify an actual
prefix code for variable transcripts. If a shared seed already supplies
a decision, it need not be sent again. Do not bill the same flag twice.
Unrestricted real timestamps can convey unbounded classical information.
They do not create Schmidt rank when genuinely classical. The verifier's
tag, reports, validity flags and one-way delay are separate costs after
$T$. Any classical result used by an encoder must arrive before its use.

## 4. A finite calendar with matching protocol

Choose one A-to-B link with unit slots $d=1,3,5,7,9$, delay $\tau=3$,
$T=12$, no nonlocal gates and instantaneous free local isometries. The
following values use the **same** calendar with three different verifier
contracts. Decimals in the mirror row are rounded down independently.

| Order 17, TV $0.001$ | $h$ | A | B | Flight | Total lower bound |
|---|---:|---:|---:|---:|---:|
| Finite F/Z/mirror | 3.96886 | 23.71982 | 11.81321 | 11.90660 | 47.43964 |
| Finite F/Z/row | 4.1296 | 25.4256 | 13.0368 | 12.3888 | 50.8512 |
| Ideal binary F/row | 4.422 | 28.642 | 15.376 | 13.266 | 57.284 |

For the last row take the [rank-16 / rank-17 mixture](THEOREM.md).
Use the latest four slots always and the first slot with probability
$211/500$. There are exactly two calendars. Budget one prior classical
flag with adequate lead time, or use a pre-agreed shared coin. No later
timing choices are needed. Alice generates Schmidt index bits sequentially.
For every retained prefix, coherently append the next bit with conditional
square-root probabilities and send a computational copy. Zero-weight
prefixes may be extended arbitrarily. The retained prefix and Bob's copies
form the desired correlated index superposition at the final arrival.
Local decoding includes the Schmidt phases. This construction uses
arbitrary local controlled isometries and the known target data.
The pure-state expansion follows by telescoping conditional probabilities.
One retained bit at A lasts from each departure to $T$, the traveling
copy lasts $\tau$, then remains at B until $T$. Local expansion to the
physical ports at $T$ has zero duration in this model.

The short and full branches have $(A,B,\text{flight})=(24,12,12)$
and $(35,20,15)$. Their means attain the endpoint inequalities and
flight bound separately. The receipt stores intervals as
`[start,end,A,B,flight]`, treats them as half-open, and checks all 32
masks. Finite-duration local gates, limited classical latency or a
requirement to reserve idle slots would change the upper construction.

Three controls delimit the result. A direct controlled-X of operator
Schmidt rank two at time 10 on local $|+\rangle|0\rangle$ creates a
Bell pair with zero messages, one interaction bit, two endpoint
qubit-ticks per site and zero flight. A preshared pair also costs zero
new transmissions. With zero delay, instantaneous local operations
and an unrestricted burst at $T$ the communication demand can remain
positive while the integral is zero.

## 5. An effective action under explicit scaling assumptions

A specified architecture may minimize the expectation of

$$
\mathcal A=\int_0^T
\big(\alpha_A M_A+\alpha_B M_B+\alpha_f F_{\rm flight}\big)\,dt
+\beta\sum_e\ell_e b_e+\zeta\sum_s g_s+\chi\,L_{\rm classical}.
$$

Rates are nonnegative and measured in common cost units per resource.
Here $b_e$ is total message width on edge $e$, $g_s$ the direct
interaction charge and $L_{\rm classical}$ the declared transcript
length. Set a tariff to zero if it already pays for another term, e.g.
if distance only proxies flight time. Classical delays also constrain the
feasible calendars. Neither rank nor geometry fixes these coefficients.
This is a resource objective, without a claim of a universal physical
action principle.

For a controlled continuum limit, take a one-way pipe, fixed $\tau$,
instantaneous local encoding and decoding, and no gates, caches or
unpriced paths. Scale the slot rate to $NR$ and the required number
of unit transmissions to $K=Nh$ integral. This is an **assumed
additive workload**, for example separately prescribed four- and
five-wire jobs in the exact proportions of the ideal mixture. It is
not a tensorization theorem for many jointly encoded approximate states.
Allow all jobs the same deadline, enough endpoint memory and enough
horizon $T\ge\tau+h/R$. A message launched at $d$ contributes
$2(T-d)$ qubit-ticks in the saturated prefix schedule. The minimum
uses the latest slots $T-\tau-i/(NR)$ for $0\le i<K$. Thus

$$
\frac{V_N}{N}=2h\tau+\frac{h^2}{R}-\frac{h}{NR}
\ \longrightarrow\ 2h\tau+\frac{h^2}{R}.
$$

Equivalently integrate $2(T-t)u(t)$ with
$0\le u\le R$, $\int u=h$ and support in $[0,T-\tau]$. Moving load
later decreases the cost, so the minimizer is a saturated final
interval. For general constant tariffs use the per-launch kernel
$\alpha_A(T-t)+\alpha_B(T-t-\tau)+\alpha_f\tau$ plus genuine per-message
tolls. The grid error above is exact. A wider Riemann approximation
requires vanishing mesh, bounded normalized rates, convergent demands
and prices, feasible discrete rounding and no unmodeled order-$N$
setup or feedback costs. For continuous kernels weak convergence of
bounded traffic measures suffices for the integral. Uniform rate bounds
ensure the limit has a density. Fixed coarse calendars, impulses,
discrete bottlenecks, batching across tasks, varying queue delays or
unbounded timing alphabets need their own model.
