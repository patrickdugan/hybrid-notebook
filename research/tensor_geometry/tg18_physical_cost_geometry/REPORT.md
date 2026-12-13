# TGB-18 · When more logical gates cost less to route

**CPU study, December 13, 2026.** The compiler preserves exact matrices on
coherent ports and preserves the instruments at measured ports. It prices
the operations required to implement a representation, including the cost
of leaving it. No QPU time was used.

## Finding

In the order-17 sampler's modular adder, changing the parity synthesis of
Toffoli gates increases logical CX count by 144 and eliminates 1,452 extra
routing operations. The net saving is **1,308 adjacent CX equivalents**
on a fixed 20-site layout. The calculation includes restoring intermediate
wires. The adder needed no extra data or scratch wires.

| Policy | Logical gates | Logical CX | Extra bridge CX | Adjacent CX | Serial ns | Score |
|---|---:|---:|---:|---:|---:|---:|
| Original sampler | 1,927 | 842 | 12,956 | 13,798 | 1,606,448 | 131,224,440 |
| Gate minimum after local reductions | 1,337 | 586 | 9,544 | 10,130 | 1,178,656 | 96,304,680 |
| Geometry-aware | 1,481 | 730 | 8,092 | 8,822 | 1,026,928 | 83,760,840 |

The last two rows use the same cancellations and shared H frames. Their
difference isolates the effect of pricing routes. The final row reduces the
declared score by **13.03%** relative to the second row. All 289 canonical
input pairs were checked with exact amplitudes. The results certify costs
for feasible implementations, with an optimality proof inside the specified
parity family. They do not certify a global minimum over arbitrary quantum
circuits or any measured improvement in hardware fidelity.

## A. Exact prices for the two-module problem

The two TGB-17 fixtures have input, shared and output frames $F,M,G$. The
physical sequence is $F$, $MU_A F^\dagger$, $GU_B M^\dagger$, $G^\dagger$.
It multiplies to $U_B U_A$ on all inputs, including spectators. Scalar phases
are retained. In particular $(HS)^3=\exp(i\pi/4)I$ is a different search
state from identity. Replacing it on one arm of a Hadamard-controlled pair
changes the minus probability from $(2-\sqrt2)/4$ to zero.

The inherited generator set has local H, S, inverse S, either directed CX,
and simultaneous gates on different wires. Local layers take one tick and
CX takes three. Exact entries are in the eighth-root cyclotomic ring with
powers of two in the denominator. For every one of 92,160 matrices, keep all
nondominated triples of gate count, CX count and layer duration. Starting
from the empty word, extend retained labels by each allowed layer. Discard
componentwise dominated labels at the same matrix. There are **126,587**
retained labels. Every stored word is replayed, and every extension of every
retained label is covered by a destination label. Induction along an arbitrary
word proves completeness. Positive costs make any repeated-state cycle
dispensable. The independent Gaussian-integer evaluator verifies selected
whole words with absolute phase.

Each external interface permits a single local layer, with 16 choices including
identity. The internal domain has all 4,608 exact two-wire local products.
There are 1,179,648 frame triples. Logical inputs are initialized just in time.
Let $p$ be the number of input gates, $q_1$ the decoder count on the travelling
wire, $d$ the sum of module durations, and $h$ the flight time. The other
decoder can finish during flight. Including a layout tick, two initialization
ticks, two measurement ticks and one reset tick, the timing coordinates are

$$
 V=p+2(d+h+q_1+2),\qquad T=6+[p>0]+d+h+q_1.
$$

$V$ counts live qubit-ticks from initialization completion through readout.
Transit is counted once. The original direct link has distance 3 and takes
3 ticks. We also allow a hypothetical length-4 link taking 2 ticks. It
requires a faster medium. Both deliver one wire. The Bell-state cut still
requires one crossing under a product start, no preshared entanglement and
an exact trusted state test. The length-3 lower bound is attained on the
direct link.

For fixed $M$, each endpoint contributes additively to the five coordinates.
Combine its nondominated labels with those from the other endpoint, then
minimize across $M$. A second implementation enumerates all frame triples
and all pairs of retained module labels, directly computes start and end
times and filters the resulting set. It examines 2,225,894 pairs on the
tradeoff circuit and 2,288,382 on the short circuit before the link choice.
It shares the checked local word tables. The two frontiers agree exactly.

| Tradeoff fixture | Gates | CX | Live ticks | Elapsed ticks | Distance |
|---|---:|---:|---:|---:|---:|
| Minimum gates, direct | 7 | 4 | 39 | 24 | 3 |
| Minimum gates, faster link | 7 | 4 | 37 | 23 | 4 |
| Fewer CX, direct | 9 | 2 | 29 | 19 | 3 |
| Fewer CX, faster link | 9 | 2 | 27 | 18 | 4 |

For positive prices $(g,e,v,t,d_c)$ in column order, a row $x$ wins precisely
when $(y-x)\cdot p\ge0$ for every other row $y$. For this table these cones
factor into two decisions.

* Seven gates win if $2g\ge2e+10v+5t$. Otherwise nine gates win.
* The faster link wins if $d_c\le2v+t$. Otherwise take the direct route.

Equality allows ties. Lean checks the arithmetic over natural prices, which
also covers nonnegative rationals after clearing denominators. The identities
extend directly to real prices. The [exact receipt](results/exact.json)
contains all normals, rational supporting prices, frame indices and words
for each fixture and control. Floating-point optimization is used only to
propose witnesses. Exact fractions verify them. The verifier also detects a
nondominated but unsupported test point using strict convex domination.

With conventional frames the direct vector is $(11,2,34,21,3)$. Removing
the internal contract entirely gives $(5,2,25,17,3)$, strictly cheaper for
positive prices than either shared direct plan. For the short circuit shared
and fused plans coincide at $(3,2,23,16,3)$ and the conventional plan uses
one additional live tick. The second link shifts all of these by
$(0,0,-2,-1,1)$. A module boundary must have an operational reason.

## B. Overlapping loops and heterogeneous interfaces

Take an oriented graph and split it into edge-disjoint pieces with all shared
vertices in the junction set. Each feasible boundary assignment $b$ fixes
one frame per junction. Let $m_P(b)$ be the exact cost of piece $P$ including
the private restrictions and fees owned by that piece. Count any shared
fee once. Then

$$
 A^*=\min_b\sum_P m_P(b).
$$

For a fixed boundary every realization restricts to each piece, giving the
lower bound. Choose attaining interiors and glue them along their identical
boundary frames for the upper bound. This is valid with arbitrary private
domains and nonnegative costs when the reported messages are exact. Exclude
infeasible boundary assignments first. For an unrestricted weighted path
from $x$ to $y$ the message is $a\,\ell(y H x^{-1})$, with $a$ the smallest
edge weight. TGB-17's lower bound and concentration construction apply with
distinct endpoints. Closing the path gives the weighted cycle formula.
A shared single endpoint recovers the bouquet theorem.

[Geometry.lean](Geometry.lean) instantiates the unrestricted path result,
proves composition of arbitrary exact pieces over any supplied boundary
type and verifies minimization given an attaining boundary certificate.
It also checks the half-packing, integer rounding and price inequalities.
It assumes the cost relations, feasible boundary and local certificates.
The Python enumeration supplies the finite optima. The compiler itself has
not been verified in Lean.

For a theta graph with three internally disjoint arms between the two
junctions, each pair is a cycle. Each arm occurs twice. Half the sum of
the pair minima lower-bounds the joint optimum. Conditioning all pair
minima on the same left endpoint strengthens this relaxation. Independent
right endpoints can still disagree.

| Three-arm instance | Pair minima | Half sum | Integer ceiling | Same left frame | Both frames shared |
|---|---|---:|---:|---:|---:|
| I, H, K | 1, 1, 2 | 2 | 2 | 4 | 4 |
| H, S, K | 2, 2, 2 | 3 | 3 | 4 | 4 |
| Restricted ports | 4, 5, 4 | 13/2 | 7 | 8 | 9 |

Here $K=S^{-1}HS$. Each two-edge arm carries I followed by its label.
The last row uses labels I, H, K and weights $(1,3),(2,1),(2,3)$.
Private domains are $\{H,S\},\{I,K\},\{I,H,S\}$ with length fees 1, 0, 1.
Endpoint domains are $\{I,H,S\}$ and $\{I,S,K\}$. Full private enumeration
confirms 9, attained at $(S,S)$. The pair optimum 8 with only one shared
endpoint cannot be realized with a common right port.

For the all-H binary-frame clique, a fractional five-vertex packing on nine
vertices gives $72/5$, rounding to 15. A stronger recursion begins with the
triangle bound $b_3=1$. Deleting one vertex at a time counts every edge
$n-2$ times, so $b_n=\lceil n b_{n-1}/(n-2)\rceil$ is valid. Rounding at
each step gives 16 on nine vertices. The calculation agrees through $n=15$
with the balanced two-color construction $\lfloor(n-1)^2/4\rfloor$. The
construction counts monochromatic edges, giving an independent upper bound.

## C. Scaling against the exact oracle

Each module is a seeded local word, one CX and another local word. Exteriors
are fixed. Internal frames use eight or sixteen exact local products. An
oracle scores each transformed module by gates plus four times CX count plus
three times duration. For three instances at each of 5, 16, 32 and 64 modules,
the seeds are $18100+10j+i$ with size index $j=0,\ldots,3$ and $i=0,1,2$.
Policy widths were fixed independently of these evaluation instances.

| Method | Exact matches out of 12 | Mean excess | Worst excess |
|---|---:|---:|---:|
| Left-to-right dynamic programming | 12 | 0 | 0 |
| Balanced separator decomposition | 12 | 0 | 0 |
| Integer unit flow | 12 | 0 | 0 |
| Beam width 1 | 1 | 4.156% | 6.863% |
| Beam width 4 | 4 | 0.560% | 1.432% |

Excess is the unweighted mean or maximum of $(C-C^*)/C^*$ per instance.
The balanced tree keeps both endpoints of each interval and minimizes over
the middle frame. It does $O(nk^3)$ work versus $O(nk^2)$ for the sequential
recurrence at domain size $k$. The integer model enforces flow conservation
at every frame node and sends one unit through the layered graph. The
rounded solver path is checked for feasibility and equality to the exact
integer recurrence. All five-module cases are independently enumerated.
Every selected word is replayed as an exact matrix. The beam uses a restricted
set of predecessor states. The benchmark precomputes all pair costs, so
these gaps establish solution quality, with no runtime speedup claim.
These instances have path structure. Arbitrary-width graph scaling remains open.

## D. Applying the compiler to the actual sampler

The compiler consumes the original TGB-08 generator for the curve over
$\mathbb F_{11}$ with coefficients 2 and 4, generator $(0,2)$, public point
$(8,9)$ and order 17. It intercepts the first complete reversible addition
including point selection and cleanup. It also exercises the controlled
cyclic shift, complete product phase, preparation, adaptive terminal readout
and the separate randomized verifier.

**Local proof.** Write CCX as H on the target, CCZ, H on the target.
The diagonal core uses the parity identity

$$
 4abc=a+b+c-(a\oplus b)-(a\oplus c)-(b\oplus c)+(a\oplus b\oplus c).
$$

Every parity contributes its signed T phase once. Search states record
three independent binary row masks and the set of parities already visited.
A CX XORs the source row into the target row. A goal has restored the input
basis and visited all seven nonzero masks. Search retains Pareto labels for
the counts on pairs 01, 02 and 12. It reaches 859 states and 5,756 labels,
with 16 nondominated final count vectors. Every label has an attaining walk
and every outgoing transition is covered. Checking all eight inputs proves
the diagonal phase exactly modulo eight. Six CX gates suffice on a triangle.
When the middle wire mediates between the other two, eight adjacent gates
suffice on a path, versus twelve after routing the triangle implementation.

Within each original block the reduction removes self-inverse pairs through
disjoint operations and carries the H frame between consecutive compatible
target uses. Pending changes are flushed before conflicting uses and at block
boundaries. Both optimized policies share this reduction. The gate control
uses a six-CX parity network per surviving Toffoli. The priced policy
minimizes the fixed-layout linear cost of each gadget over the 16 vectors.
Optimality is conditional on these reductions, a restored layout at each
logical CX, serial pricing and this seven-parity family. Other gate identities,
placement changes and multi-gadget fusion may do better.

**Checks.** Each dirty bridge is verified as an exact binary linear map on
all participating wires. The adder test separately replays all three emitted
logical words by sparse integer amplitudes in $\mathbb Z[\omega]$ over powers
of $\sqrt2$. All pairs finish with the specified sum, unchanged source,
unit amplitude and clean scratch. For the complete arithmetic tape, original
and reduced execution use bit slices across all 1,024 padded scalar pairs.
The phase agrees with direct affine public-point evaluation. The verifier
checks all 33,132 scratch releases on each replay, final inputs, and the
pinned TGB-07 phase digest. Exact local identities then lift this comparison
to the routed implementation.

There are 1,700 controlled input checks across both ports, all five shifts,
five readout axes, both control values and 17 labels. The tests verify the
conditional permutations, unchanged H and phase suffixes, and measurement
labels. These give both Kraus rows. Additional floating-point probe checks
are diagnostics. Preparation, abort, reset and bit-complement rules stay
with the original dynamic generator. Equality of the instruments gives
equality of every adaptive branch by induction. The inherited ideal TV
upper bound remains below $10^{-3}$, including abort.

The successful stress transcript accepts on each last attempt and supplies
ones to subsequent probes. It decodes to $(11,11)$. The original SHA-256 is
reproduced, and all **560,699,826 bytes** of the routed stream were hashed,
including 3,883 barriers, 634 measurements and 744 resets. The optimized
digest is in [physical.json](results/physical.json). These are deterministic
control inputs for pricing, with no claim about typical shots.

**Unrestricted phase fusion.** A Boolean Möbius transform of the complete
padded sign table yields an algebraic normal form. Compute each monomial
using a clean AND chain, apply Z, then uncompute. Full replay confirms the
same phase with 19 wires. Its routed score is 3,028,474,352 compared with
3,613,216,342,280 for the structured phase circuit. This dramatic control
requires an exponential classical table, removes the point interfaces and
does not preserve a uniform arithmetic construction.

**Randomized reflections.** The pinned JavaScript verifier is replayed and
its complete receipt compared. On order 17 the study imports all 17 controlled
mirrors, checks both branches on canonical inputs and the inactive branch
on padding, and retains the nondemolition range checks. All 17 public rows
of the Alice-side sign correction and the four zero-frequency probes are
also checked. The worst logical row with Bob's readout costs 8,773 operations
for this public point, within the inherited all-fixture bound of 8,777.

Keep both ports locked before choosing the private family and uniform offset.
Include failures, aborts, invalid words and tags in the joint law. The row
branch sends five classical bits. The local routing graph excludes the
opposite register. At row weight $128/383$ the inherited guaranteed gap is
$255/766$. Under conditional product inputs, no preshared entanglement or
unpaid quantum channel, and TV at most $1/1000$, the required source hard
cap is at least five binary crossings and the mean is at least $30989/7500$.
These are necessary source bounds for this verifier. They do not constrain
a classical reproduction of the original raw Fourier law.

The hybrid verifier ledger sums both range checks, the uniform mean mirror
cost and a worst public row weighted by their policy probabilities. It
charges the five-bit readout, one classical wait and storage on the waiting
side. At base prices the conditional success-path upper budgets are
$91982583584/383$, $66145044048/383$ and $59846014288/383$ respectively.
This excludes source preparation, public classical arithmetic and tag
generation. The registers are already supplied at handoff.

## E. Hardware economics and limits

The [ledger](results/ledger.csv) and [price sweep](results/prices.csv)
distinguish logical gates $W$, logical CX $E$, extra adjacent CX $R$,
Bell pairs $B$, reserved wire-ns $V$ and elapsed ns $T$. The score is
$gW+eE+rR+bB+vV+tT$. Default prices are $(1000,4000,6000,100000,1,10)$
in synthetic accounting units. The sweep holds $g=1000$ and takes the
Cartesian product of $e\in\{1000,4000,12000\}$, $r\in\{0,6000,20000\}$,
$b\in\{0,100000\}$, $v\in\{0,1,10\}$ and $t\in\{0,10,50\}$. Zero prices are
stress controls. These weights are sensitivities, not provider tariffs.

| Fez-inspired instance | Reserved wires | Original adjacent CX | Gate policy | Priced policy | Score saving vs gate policy |
|---|---:|---:|---:|---:|---:|
| Modular adder | 20 | 13,798 | 10,130 | 8,822 | 13.03% |
| Controlled readout probe | 26 | 15,508 | 11,286 | 10,058 | 10.94% |
| First reversible point step | 100 | 7,716,492 | 6,118,784 | 5,481,064 | 10.45% |
| Product phase | 120 | 239,299,144 | 192,441,584 | 171,138,000 | 11.09% |
| Stress transcript | 120 | 248,572,226 | 199,199,726 | 177,163,478 | 11.09% |

**Topology and timing.** The frozen [edge list](fez.json) comes from the
156-site FakeFez configuration in qiskit-ibm-runtime 0.52.0. Its 176
undirected edges are stored with source hash. Use breadth-first ordering
from site 143, ties by site index, and shortest paths in the induced prefix.
For distance $d>1$ the four nearest-neighbor sweeps use $4d-4$ CX gates.
For $d=1$ use one. A forward sweep and partial reverse sweep restore all
interior wires and XOR all upstream bits into the destination. Repeating
without the first source cancels each unwanted contribution. Conjugating
by the resulting permutation leaves every dirty spectator intact.

The December 7 [archived Fez properties](../../../paper/strategy9/ix41q_fez_observable/results/frozen/calibration.json)
show 24 ns SX and X, 68 ns CZ, virtual RZ and 1,660 ns readout on the
sampled patch. The serial model extrapolates these numbers, using
$24+68+24=116$ ns for a CX, 24 ns for H, zero duration for virtual phase
rotations, 1,660 ns per reset and 1,000 ns per measurement decision. The
last two are assumptions. No native cancellation is credited. Each task
starts with its required input and clean workspace. Cold start and final
disposal outside its instruction stream are excluded. All allocated wires
are reserved for the entire interval, including idle and reset time. This
conservative allocation differs from the optimized live intervals in A.
See [IBM's device description](https://quantum.cloud.ibm.com/docs/en/ibm-quantum-compute/qpu-information)
for device context and [HARDWARE.md](HARDWARE.md) for the offline protocol.

**Two-QPU sensitivity.** Split the data register at its midpoint with
all-to-all local connections and two additional reserved communication
qubits. Deliver one fresh Bell pair per remote CX. Control-to-local-half
CX, Z measurement and conditional remote X copy the control coherently.
Remote-half-to-target CX, an X-basis measurement and conditional Z restore
the control. Each of the four transcripts implements CX with common
amplitude $1/2$, verified on every input. Each use costs two local CX,
one H, a worst-case X, a virtual Z, two measurements, two resets and two
classical messages. Link service times are an optimistic 10 microseconds
and a slow 103 milliseconds. The latter is a sensitivity point motivated
by a [published optical-link experiment](https://www.nature.com/articles/s41586-024-08404-x)
on a different platform. Neither number calibrates a link between IBM chips.
The Bell premium bundles link-specific work. Waiting time and reserved space
are explicit. No idle decoherence, loss or retry distribution is simulated.

The product-phase circuit falls from 928,468 to 701,556 Bell pairs versus
the gate control, charging two classical bits per pair. There are 122
reserved wires including the two link ancillas. The short-link score falls
22.78%. This construction is separate from the trusted source lower bound.

**When the advantage disappears.** For the two fixed adder words, the
default routed choice wins exactly when

$$
 144(g+e)\le1452r+3034560v+151728t.
$$

The gate policy wins strictly on the other side. The default word loses
in eight of 162 Fez price settings. Reoptimizing at each setting ties the
gate policy in six and improves it in the others. Some settings coincide
because Bell price is irrelevant on one chip. With no charge for routing,
latency or memory, extra logical work has no benefit. In addition, the
unrestricted fusion controls can dominate when the module interface may
be removed. No claim is made that the serial 120-wire schedules fit current
coherence times. Even the optimized stress path projects to about 20.6
seconds before noise. The only hardware preparations are the small offline
circuits.

## Evidence and boundaries

The [archive](tgb18_cpu_repro.tar.gz), [manifest](SHA256SUMS) and
[replay instructions](README.md) include the original generator dependencies,
the pinned verifier, all code, Lean statements, exact and physical receipts,
and offline circuits. The compiler uses CPU resources only. The formal
statements concern conditional costs and algebraic identities. Neither the
hardware timing extrapolation nor the Python implementation is a general
quantum compiler correctness theorem.
