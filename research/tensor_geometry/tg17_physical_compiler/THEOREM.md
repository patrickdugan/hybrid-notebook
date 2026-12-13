# TGB-17 · When two extra gates shorten coherent lifetimes

**Question.** Can shared local frames help when physical interfaces, entangling
gates and time all have a price?

**Result.** Yes, under the two-module contract below. The best joint plan saves
two local gates, five live qubit-ticks and two elapsed ticks relative to the best
conventional-frame plan. The gate-count optimum uses two *more* CX gates and
raises the joint score from 66 to 70. The exact Bell-state transport floor stays
at three qubit-distance units throughout.

| Tradeoff fixture | Total gates | Local gates including adapters | CX | Live qubit-ticks | Elapsed ticks | Joint score |
|---|---:|---:|---:|---:|---:|---:|
| Conventional frames | 11 | 9 | 2 | 34 | 21 | 66 |
| Shared frame, minimum gate count | 7 | 3 | 4 | 39 | 24 | 70 |
| Shared frame, minimum joint score | 9 | 7 | 2 | 29 | 19 | 57 |

All three rows implement the identical **matrix** on arbitrary two-qubit inputs.
The joint score prices each gate, live qubit-tick and elapsed tick at one
synthetic unit. No hardware calibration, physical speedup or sampler result
follows. The examples were selected to exhibit a tradeoff and a control. They
give no estimate of how frequently either occurs.

## 1. Required interfaces

Two data qubits start together at site 0. Modules A and B must each expose an
exact two-qubit transfer at a synchronized intermediate port. The caller may
choose a local tensor product frame there. Both modules must work on arbitrary
inputs at that port. This rules out deleting a pair of gates across it merely
because the composition is unchanged.

Let the logical modules be $U_A,U_B$. In conventional external coordinates let
$F,M,G$ denote the input, middle and output frames. The emitted computation in
time order is

$$
 F,\quad V_A=M U_A F^\dagger,\quad V_B=G U_B M^\dagger,\quad G^\dagger.
$$

Multiplication gives $G^\dagger V_B V_A F=U_B U_A$ exactly. Tensoring with the
identity on any reference preserves the equality. For coordinate changes $K_i$
replace $U_{ji}$ by $K_j U_{ji} K_i^\dagger$ and each frame $P_i$ by
$P_i K_i^\dagger$. Then every $V$ is identical. Transport the allowed frame
lists and the physical basis references too. For example the input encoder is
$(F K_0^\dagger)K_0=F$. Keeping the lists fixed under this change could alter the
optimization problem.

Each endpoint permits one local layer, choosing independently from identity,
H, S and D (the inverse of S) on each wire. Each nonidentity gate costs one.
The middle permits all 4,608 exact products of the generated single-qubit
unitaries. No adapter is executed at this shared port. There are
$16\cdot4608\cdot16=1,179,648$ frame triples per instance.

The synthetic inputs below list gates in execution order. Wire 0 is the most
significant bit. CX01 controls on wire 0.

| Fixture | Module A | Module B |
|---|---|---|
| Tradeoff | D1 H0 D1 CX01 S0 H0 S0 | S0 D1 CX01 H1 |
| Short | H1 CX01 | CX10 |

Each module is locally equivalent to CX and hence entangling as an operator.
On input $|00\rangle$ the composition in both cases prepares exactly
$(|00\rangle+|11\rangle)/\sqrt2$. The compiler preserves all four columns even
when a particular input could make some gates redundant.

## 2. Exact lifts and optimal synthesis

Write $\omega=e^{i\pi/4}$. A matrix entry is zero or
$\omega^k/(\sqrt2)^d$ with $d=0,1,2$ and $0\le k<8$. In the receipt each
row-major byte is zero or $1+8d+k$, encoded in hex. Arithmetic uses integer
coefficients in the basis $1,\omega,\omega^2,\omega^3$ with $\omega^4=-1$
and $\sqrt2=\omega-\omega^3$. Lookup fails on an unrepresentable result.
Closure is checked by completing the finite generator search.

The generators are H, S and D on either wire and both CX directions. Enumeration
from identity reaches 192 matrices on one wire and 92,160 on two. Quotienting
only for counting gives 24 and 11,520 projective classes. The scalar
$(HS)^3=\omega I$ supplies all eight phases. Each tensor product can move a
scalar from one factor to the other, leaving $192\cdot24=4608$ distinct local
matrices. Independent local-only reachability returns the same set.

A layer is one primitive or two simultaneous one-wire gates on distinct wires.
The 17 allowed layers have work equal to the number of gates and duration one
tick for local layers or three ticks for a CX. For time price $r$ the directed
edge from $X$ to $LX$ costs $w(L)+r\,d(L)$. Dijkstra uses exact integer labels.
At $r=0$ it minimizes duration among shortest words.

For every matrix and allowed layer the verifier checks
$D(LX)\le D(X)+c(L)$, with $D(I)=0$. Summing along any synthesis gives a lower
bound on its cost. Tight parent edges reach every label with strictly decreasing
distance back to identity, supplying the upper bound. Both $r=0$ and $r=3$
are checked across all $92,160\cdot17$ directed edges each. A second evaluator
represents every amplitude by a Gaussian integer over a common power of
$\sqrt2$. It replays one minimum-work word for every matrix independently of
the ring multiplication tables. It also checks the selected module transfers
and total matrices, including their phases.

## 3. Two-site clock and exact minimization

Layout reserves one tick at the start. Initialization takes two ticks per wire
and can overlap on different wires. Live time begins when initialization
finishes. The physical input layer precedes the two synchronized modules. Both
wires are live throughout both modules. The instant B ends, wire 1 travels
distance three at speed one to site 3. Wire 0 can decode during flight. Wire 1
decodes after arrival. Both decoded wires must be present at the same instant
for the trusted state contract. Jointly timed local Z measurements then take
two ticks, included in live time. Reset takes one further tick on both wires.
There is no overlap between modules or gate motion across their boundary.

Let $p_i,q_i$ count input and output adapter gates on wire $i$, $d$ be the
sum of module durations and $s=\max(q_0,3+q_1)$. With gate work $W$ including
the physical adapters, live volume $V$ and elapsed time $T$ are

$$
 V=p_0+p_1+2(d+s+2),\qquad
 T=1+2+\max(p_0,p_1)+d+s+2+1 .
$$

These are attainable lower bounds for each choice of words. Start each
initialization just in time for its input adapter to end at the common module
start. Use successive earliest layers, ship immediately and overlap the local
decoder with flight. Any delay in these dependencies cannot shorten the
critical path or the time the two inputs must stay live. The event lists in
the receipt use half-open intervals. Live volume already includes three
in-flight qubit-ticks. Resident volume excludes them. The ledger reports
layout, initialization, readout, reset, communication and latency separately.

For nonnegative integer prices $\lambda,\mu$, minimize $W+\lambda V+\mu T$.
The module price is $r=2\lambda+\mu$. Once $M$ is fixed, the encoder and A
depend only on $F$, while B and the decoder depend only on $G$. Their separate
minima add, along with constant terms. Minimize that sum over $M$. This
eliminates the endpoint variables without any approximation. The joint score
uses $(\lambda,\mu)=(1,1)$. The minimum-work row uses $(0,0)$ and breaks ties
by $V+T$. Direct Cartesian enumeration with independently reconstructed
transfers and the verified local distance tables gives $(W,V+T)=(7,63)$
and $(W+V+T,W)=(57,9)$ on the tradeoff fixture.

**One attaining schedule.** The nine-gate plan uses $F=H_0$,
$M=D_0\otimes D_1$ (D on both wires) and $G=S_0$. In the following list a
plus sign denotes simultaneous gates.

| Ticks | Operations |
|---|---|
| 0–1 | Reserve layout |
| 1–3 and 2–4 | Initialize wires 0 and 1 respectively |
| 3–4 | Encode H0 |
| 4–5, 5–8, 8–9 | A executes D0, CX01, H0 + S1 |
| 9–12, 12–13 | B executes CX01, D0 + H1 |
| 13–16 | Send wire 1, decoding D0 at site 0 during 13–14 |
| 16–18, 18–19 | Measure both and then reset both |

The live intervals are $[3,18)$ and $[4,18)$, totaling 29. The separate
gate-minimal plan uses two CX gates in each module. A pair of adjacent CX01
gates straddles the required port. Deleting that pair violates the individual
module contract. Whole-unitary synthesis without this port needs just **five**
gates, attained by S0, CX01, H0 + D1, CX01. This is the appropriate gate-count
comparison when a caller permits fusion.

With a mandatory return to conventional coordinates on each side of the middle
port, the extra work is twice the local length of $M$. Each decoded module
is a word for its original matrix, so the sum is at least the conventional
minimum. Identity frames attain it. Explicit minimization gives 11 gates on
the tradeoff fixture and 3 on the short one. These are gate-work controls.

For a quick lower bound, relax the port for work and retain one mandatory CX
per module for timing. This gives $d\ge6$, $V\ge22$ and $T\ge15$. The
tradeoff score is at least $5+22+15=42$. The exact search tightens this to 57.
For the short fixture the corresponding bound is 40. Its exact score goes
from 43 to 42 solely by initializing one wire later. Both plans have three
gates and take 16 ticks. This control exhibits no gate saving.

## 4. Relative phase, reference and measurement

For the tradeoff instance append S0 H0 S0 H0 S0 H0 to the second module of
a second branch. The branch unitary is $\omega U$ for the original $U$.
The two branches are compiled separately. Each branch has a nine-gate optimum
at the joint price and uses the same external adapters. A check on the
maximally entangled data-reference input compares the vectors with components
$U_{ij}/2$ and $\omega U_{ij}/2$ for every $i,j$. Selecting a row gives the
unnormalized reference vector conditioned on that Z outcome, including after
reset of the data. Equivalently the measurement-and-reset Kraus operator for
outcome $i$ is $|00\rangle\langle i|U$. The data probabilities on input
$|00\rangle$ are $(1/2,0,0,1/2)$.

With a route qubit R prepared by H and read through H, the two data operators
are $(U\pm\omega U)/2$. Thus the minus outcome has probability
$(2-\sqrt2)/4$ on every input, including inputs entangled with a spectator.
Erasing the relative phase predicts zero. An explicit negative test substitutes
the wrong arm and requires the verifier to reject it.

**Separate feasible control schedule.** To price this experiment, assume
positive and negative controlled local gates take two ticks and a controlled
CX takes five. Each counts once in this extended primitive set. All controlled
gates serialize on R at site 0. Apply the common H0 encoder and the first HR
together. Execute both controlled A words, then both controlled B words.
During flight apply the shared D0 decoder and the last HR. Measure and reset
all three wires. This schedule uses 18 gates, 137 live qubit-ticks and 50
elapsed ticks. Its score is 205. It is a feasible upper bound only. It assumes
native controlled operations, including three-qubit gates, with specified
phases. The two-wire synthesis proof does not optimize this larger gate set.

## 5. The TGB-14 witness

The trusted target is the pure Bell state at the decoded, premeasurement
boundary. Starting from product inputs with no preshared entanglement,
its squared Schmidt weights across the site cut are $(1/2,1/2)$. Each local
basis change preserves them. A zero-crossing branch has overlap at most
$1/2$, so exact acceptance requires at least one binary wire on every branch.
On the line this gives distance work at least three and, at speed one,
transit volume at least three. One transmitted qubit attains both. If only the
Z distribution mattered, a shared classical bit could suffice.

At the midpoint cut the message crosses at $s_c=t_{\rm send}+3/2$. With
witness time $T_*$, the smaller-side live volume is at least $T_*-s_c$ by
the TGB-14 time-weighted cut inequality. With the in-flight wire assigned
its instantaneous location, exactly one wire is on each side after crossing.
The bound is tight at $3/2$ in the reported two-wire plans. Neither this
quantity nor transit volume is added to the live total a second time.

## 6. Graph bounds and formal verification

The graph experiment retains the TGB-16 **classical** route model on the
24 projective one-wire Clifford channels. This part uses the original
signed-axis implementation. The two-wire compiler above always uses exact lifts.

For a nonempty oriented cycle with unrestricted interior frames, natural
weights and fixed root $g$, let $a$ be its smallest weight and $H_C$ its
ordered holonomy. The exact cost is $a\,\ell(g H_C g^{-1})$. For a bouquet
whose interiors are disjoint, minimize the sum of these costs over one
common $g$. In Holonomy.lean the Path relation carries an actual intermediate
frame at every step. Telescoping and subadditivity give the lower bound.
The construction idles a prefix and suffix and concentrates the entire
transfer on an edge of weight $a$. The theorem weightedCycle proves minimality
and attainment. The theorem commonRoot proves the simultaneous formula and
existence of a minimizing root by well-ordering of natural costs. Lean checks
these general statements given the group axioms, zero identity length and
subadditivity. It uses no Clifford enumeration. The finite compiler, graph
algorithms and numerical certificates are checked separately in Python.

For any connected simple graph, a depth-first traversal finds edge blocks,
including bridges. Process children first. Inside each block eliminate all
vertices except the parent articulation by minimizing over a vertex given its
remaining neighbors. Add the resulting unary table to the parent. A vertex's
own fee is included once, when eliminated or finally at the root. Since
different descendant interiors meet only at the articulation, conditional
minima add exactly. Reverse the stored minimizing choices to recover frames.
Work is exponential in induced width. The elimination order is heuristic.

**Joint subgraph packing.** Select connected edge subsets $P$ with roots
$r_P$, multiplicities $\beta_P\ge0$ and
$\sum_{P\ni e}\beta_P\le w_e$. Let $b_P(g)$ be the exact unit-weight cost
on $P$ with its root fixed to $g$, dropping external fees and pins. Restrict
any global assignment to each subset. Its cost there dominates $b_P$ at the
actual root. Edge capacity then gives

$$
 A^*\ \ge\ \sum_r\min_g\sum_{P:r_P=r}\beta_P b_P(g)
 \ \ge\ \sum_P\beta_P\min_g b_P(g).
$$

This applies to overlapping pieces. It forgets some agreement constraints
between different pieces. The verifier checks the proposed rational
multiplicities and computes each conditional table. It does not claim to find
the best collection. On the two triangles the labels H and $S^{-1}HS$ are
conjugate and noncommuting. Independent minimization gives 2, while the
shared-root value and optimum are 4. Repeating H gives 2 throughout. An
additional H edge joining vertices 1 and 3 makes one biconnected block.
The original two triangle messages still certify the exact value 4.

**Beyond the scalar cycle gap.** In the all-H complete graph with frame
domain $\{I,H\}$, a split of sizes $a,n-a$ leaves
$\binom a2+\binom{n-a}2$ monochromatic edges. Its balanced minimum is
$f(n)=\lfloor(n-1)^2/4\rfloor$. Each edge belongs to
$\binom{n-2}{k-2}$ copies of $K_k$. Giving each copy the reciprocal
multiplicity proves the bound $\binom n2 f(k)/\binom k2$.

| Instance | Triangles | Five-vertex pieces | Seven-vertex pieces | Exact | All conversions charged |
|---|---:|---:|---:|---:|---:|
| K7 | 7 | 42/5 | — | 9 | 21 |
| K9 | 12 | 72/5 | 108/7 | 16 | 36 |

On K7 every nontrivial closed walk has length at least three, so scalar
cycle packing is capped at $21/3=7$. The five-vertex bound rounds up to 9.
On K9 it rounds only to 15, leaving a unit gap. Seven-vertex pieces close
that gap after rounding. These are finite signed-graph certificates.

## 7. Provenance and reproduction

The parent is [TGB-16 at af88b47](https://github.com/patrickdugan/hybrid-notebook/tree/af88b47d8b124200e244ec4d328b5d7572b0aed4/research/tensor_geometry/tg16_gauge_preflight).
The [TGB-14 archive](https://github.com/patrickdugan/hybrid-notebook/tree/8c47bf3ed24dc6fcf8b3bc13d2b8249b6384a958/research/tensor_geometry/tg14_locality_preflight)
is the identical Git blob in both trees. Both archive SHA-256 values and
internal manifests matched. Clean extraction passed 9 TGB-16 tests, 10
TGB-14 tests and both deterministic receipts. No integration of TGB-11–13
or TGB-15 is needed.

The new suite checks 216 fixed-root cycle cases, nine free-root cases,
36 small graph oracles with pins and fees, 12 overlapping packings,
12 transported two-wire networks, 256 matrix-product checks, all 92,160
minimum-work words, shortest-path certificates at both prices and every
frame triple in each of the two principal fixtures. QPU usage was zero.

From the extracted directory run the following with Python 3.11+ and Lean
4.35.0 using its standard library.

```sh
python bundle.py --check
lean Holonomy.lean
python -m unittest -v
python study.py --verify
```
