# Exact dependency depth for the compiled arithmetic

## Model and scope

This study starts from TGB-08 commit
`69189ab7019a0b50bfebd8837238025467bd4e0a` and its clean arithmetic
interface. The preparation and terminal-sampling programs retain their
existing control flow. In particular, each probe's measurement and reset,
the decisions selecting adaptive axes, and the barriers at entry to and
exit from the arithmetic phase remain in place.

Inside the arithmetic phase, fix the emitted unitary gate sequence and
its physical wire IDs. Each call has an injective attachment from its
local wire IDs to those physical IDs. The allowed change in scheduling
preserves the order of all operations sharing a physical wire. Operations
on disjoint wires may execute concurrently across former block boundaries.
Connectivity is unrestricted, and independent gates have unlimited
parallel execution resources in this logical model.

We evaluate two different weighted dependency graphs. Ordinary depth
charges one unit for each logical gate. The T-depth metric charges one
unit for T or T-dagger and zero for every Clifford gate. Their separate
clock vectors implement these separate objectives. A zero-weight
Clifford operation still has its causal edges in the T-depth graph.
Its physical duration remains outside that metric.

The claims below establish exact depths for these declared dependency
graphs. The gate sequence, decomposition choice, and retained causal
orders are inputs to each graph. Physical runtime additionally requires
operation durations, routing, error correction, and resource-state supply.

## 1. Preserving per-wire order preserves the unitary

Let the original sequence be $g_1,\ldots,g_N$, and let $W(g)$ denote the
set of physical wires incident to a gate. Form a directed acyclic graph
with one vertex per gate. For each wire, insert an edge between consecutive
gates using that wire, in their original order. Its transitive closure
therefore orders every pair of gates with intersecting wire sets.

**Lemma 1.** Every topological ordering of this graph implements the
original unitary exactly.

**Proof.** Two linear extensions of a finite partial order can be connected
by adjacent exchanges of incomparable vertices. Incomparable vertices in
this graph have disjoint wire sets, because any common wire would give an
ordered path between them. Unitaries on disjoint tensor factors commute.
Every exchange consequently preserves the matrix product, including its
phase. Iterating the exchanges proves the claim. $\square$

Concurrent execution of disjoint gates can be linearized in any order
within a layer. Lemma 1 applies to that linearization. The construction
preserves the complete arithmetic unitary, so the original promised-input
phase and clean-workspace conclusions transfer directly.

All executions use the same finite set of physical IDs. The existing
arithmetic peak therefore remains an upper bound on width. A physical
wire reused by later calls carries all of its earlier dependencies in
the graph. One may regard all those wires as present from arithmetic
entry, with the original scratch initialization. Internal allocation and
release records establish the baseline clean interface; removing a
scheduling barrier allocates no new wire.

This argument applies to the static arithmetic subprogram. The dynamic
preparation and sampling stages retain their original barriers and
measurement semantics.

## 2. Critical paths and the two depth metrics

Give each gate a weight $w(g)\ge0$. For an incoming completion clock
$c_i$ on each wire, process a gate $g$ by

$$
\tau(g)=w(g)+\max_{i\in W(g)}c_i,
\qquad
c_i\leftarrow\tau(g)\quad(i\in W(g)).
$$

Other wire clocks stay unchanged. The phase completion value is
$\max_i c_i$.

**Lemma 2.** This recurrence gives the longest weighted dependency path
to every boundary wire. With ordinary unit gate weights, its maximum is
the minimum makespan among schedules respecting this graph.

**Proof.** The immediately preceding gate on each incident wire supplies
all the predecessor constraints of a gate. By induction, the greatest
predecessor clock is the greatest path weight reaching that gate before
its own weight is charged. The recurrence adds that weight. Every valid
schedule must respect each resulting path length. Scheduling each gate
as soon as its predecessors finish attains the recurrence. Concurrent
unit-duration gates are disjoint: shared-wire gates have an edge path
and cannot occupy the same layer. $\square$

For T-depth, set $w(g)=1$ on T and T-dagger and $w(g)=0$ on the Clifford
gates. The recurrence gives the exact minimum number of T layers for
the same graph when Clifford processing is free in this objective.
To attain it, execute zero-weight predecessors in topological order
between successive T layers. Every T gate assigned layer $k$ has all
predecessors complete by layer $k-1$. T gates in the same layer use
disjoint wires. Zero-weight gates can retain their own causal order
within the intervening Clifford segment.

These two optima use different weights. Their numerical values need
not describe one schedule that optimizes a physical machine's duration.

## 3. An exact summary for a reusable block

For a block with $b$ local wires, use the max-plus semiring, whose
addition is maximum and whose multiplication is ordinary addition.
Its additive zero is $-\infty$. Let $A_{ij}$ be the maximum weighted
path from incoming local wire $j$ to outgoing local wire $i$. A path
that does not exist has value $-\infty$.

Initialize $A$ to the max-plus identity:

$$
A_{ij}=\begin{cases}0&i=j,\\-\infty&i\ne j.\end{cases}
$$

For a gate on local wires $W$, replace every incident row by

$$
A'_{ij}=w(g)+\max_{k\in W}A_{kj}\qquad(i\in W),
$$

and leave other rows unchanged.

**Lemma 3.** For every incoming clock vector $c$, the block's exact
outgoing clock vector is

$$
c'_i=\max_j(A_{ij}+c_j).
$$

**Proof.** The identity matrix gives $c'=c$ for an empty block. Suppose
the representation holds before a gate. For an incident output wire,
the gate recurrence becomes

$$
w(g)+\max_{k\in W}\max_j(A_{kj}+c_j)
=\max_j\left(w(g)+\max_{k\in W}A_{kj}+c_j\right).
$$

This is the stated row update. Induction over the block's gates proves
the formula. $\square$

`block_summary` in [depth.py](depth.py) builds a matrix for each metric.
`profile_calls` extracts the incoming clocks at the call's physical
attachment, applies the local matrix, and writes the outputs back to
those same physical IDs. Unattached physical wires keep their clocks.
Lemma 3 therefore permits exact composition with unequal incoming
arrival times. Repeated calls can reuse a cached matrix even when their
incoming clocks and physical attachments differ.

The `barriers=True` variant synchronizes all physical clocks to their
maximum after each block. From zero initial clocks, this reproduces
the sum of individual block depths used by TGB-08. Removing an internal
barrier removes dependency constraints, so it can only preserve or
decrease the optimum for a fixed lowering and weight function.

### Integer representation

The proof uses mathematical $-\infty$. The implementation represents it
by `NEG = -2**60` and keeps every unreachable matrix entry masked at that
value. Each finite clock must be a nonnegative integer below `2**59`.
Before applying a block, the code checks that the largest incoming clock
plus the block's finite gate count remains below that limit. Since each
gate weight is at most one, this bounds every reachable matrix-plus-clock
value. Intermediate sentinel additions also fit signed 64-bit storage.
An input outside the guarded envelope raises an exception.

`stream_profile_calls` independently applies the recurrence to individual
finite gates and physical wire IDs. Agreement with that pass checks the
cached transfer calculation; tests additionally construct an explicit
gate DAG and exercise nonuniform incoming clocks.

## 4. Exact Toffoli lowering with three T layers

Three-layer Toffoli synthesis is established prior work; see
[Amy, Maslov, Mosca and Roetteler](https://arxiv.org/abs/1206.0758).
The following parity certificate verifies the specific network used here.

[lowering.py](lowering.py) supplies an alternate three-wire realization
of each CCX. It places H on the target at entry and exit. Between those
Hadamards, let the wire bits be $a,b,u$. The CNOT network presents the
following parity terms to T or T-dagger gates:

$$
 +(a\oplus b\oplus u)
 -(a\oplus b)
 +a
 -(b\oplus u)
 +u
 +b
 -(a\oplus u).
$$

The final linear transformation is the identity. For bits $a,b,u$, the
integer phase polynomial satisfies

$$
a+b+u-(a\oplus b)-(a\oplus u)-(b\oplus u)
 +(a\oplus b\oplus u)=4abu.
$$

T contributes a phase of $\pi/4$ times its input bit; T-dagger contributes
the negative phase. The middle circuit therefore implements
$(-1)^{abu}$ on each basis vector, with each bit restored. This is exactly
CCZ. Conjugating its target by the two Hadamards gives CCX. Linearity
extends the equality to arbitrary superpositions and states entangled
with an external reference. No relative phase or additional ancilla is
introduced.

The phase gates form groups of three, two, and two T/T-dagger operations
on distinct wires, separated by Clifford operations. Thus the local
dependency graph has three T layers. The network uses four T gates,
three T-dagger gates, seven CNOTs, and two Hadamards. The frozen TGB-08
decomposition uses the same T/T-dagger totals and one fewer CNOT.

Substituting this exact unitary at every CCX preserves the arithmetic
interface. Lemmas 1–3 then apply to the resulting gate sequence. Gate
histograms are preserved when changing barriers alone. When changing
the lowering, the additional CNOT for each replaced CCX belongs in the
resource receipt.

## 5. Composition with the complete sampler

Let $D_{\rm prep}$ and $D_{\rm sample}$ be the frozen TGB-08 stage depths
on its longest successful control path. The arithmetic entry and exit
remain full stage barriers. For either metric, the complete scheduled
depth is therefore

$$
D_{\rm whole}=D_{\rm prep}+D_{\rm arithmetic}+D_{\rm sample}.
$$

The arithmetic phase keeps its original input and output channels.
Preparation and sampling keep their original circuits and classical
controllers. The joint distribution, abort probability, and proved
recovery bound consequently transfer from
[TGB-08's theorem](../tg08_fourier_sampler/THEOREM.md). This transfer
concerns the ideal logical model specified there.

The whole-program width remains bounded by the maximum of the original
stage widths because all replacements use their original three wires
and arithmetic scheduling retains its physical ID set. The study's
depth comparisons quantify changes within this declared circuit family.
An intrinsic memory lower bound, a minimum over arbitrary circuit
identities, and a physical execution-time estimate require additional
models and arguments.
