# Choosing clean point macros under a fixed qubit budget

This study uses the exact coordinate maps and native arithmetic established
by [TGB-05](../tg05_clean_mac/THEOREM.md) and
[TGB-06](../tg06_seven_field/THEOREM.md). Its new operation is the public
choice of a point macro at each checkpoint transition. The objective is
minimum arithmetic CCX subject to a hard maximum on live logical wires.

The [scheduler](mixed_scheduler.py) proves an optimum within a finite path
and macro model. Its state search has exponential size in the scalar width.
The arithmetic circuits retain their earlier polynomial constructions.

## Common point map and cross-policy erasure

Assume an odd prime p >= 5 with n = bitlength(p) >= 3, disjoint n-wire
coordinate ports and the inherited canonical-input arithmetic contracts.
The curve interpretation uses the completeness assumptions of the frozen
point formula.

Fix the public curve, public point for a step, control wire and requested
output coordinates. On canonical input coordinates and a fresh target,
both macro policies satisfy exactly

\[
U_m|x,0,0^{s_m}\rangle=|x,F(x),0^{s_m}\rangle,
\qquad m\in\{\mathrm{eight},\mathrm{seven}\}.
\]

Here x includes the preserved source point and scalar control. F is the
same encoded RCB coordinate tuple for both policies. The seven-field
construction proves equality of those coordinate residues, including the
projective scale. Each native circuit uses X, CX and CCX, so its promised
action has no input-dependent phase. Workspace outside the active macro
can be included as additional zero spectators.

Unitarity gives

\[
U_k^\dagger|x,F(x),0^{s_k}\rangle=|x,0,0^{s_k}\rangle
\]

for either k. Thus a checkpoint computed by the eight-field circuit may
be erased by the seven-field inverse, and the converse also holds. Their
actions on other binary states need not agree for this implication. The
canonical-input, fresh-target promise identifies the image on which the
inverse is used.

Induction along the point path makes every checkpoint an exact function
of the original scalar registers, independent of which policy computed it.
Recomputing a predecessor therefore supplies the same coordinate tuple for
later erasure. Entanglement with retained checkpoints or readout registers
does not alter the argument: the equalities hold on every supported basis
state and hence on their linear span.

The policy at each call is compiled from public parameters, the public
checkpoint mask and the declared qubit budget. Its choice does not inspect
quantum register values. All calls follow a fixed coherent gate sequence.
Releases reuse wires whose zero state follows from the clean macro contract.

## Charged configuration graph

There are L movable checkpoints numbered 1 through L. A configuration S
specifies which are live. Checkpoint j has positive width w_j, and C fixed
wires hold the always-live inputs. Toggling checkpoint j is legal when
j=1 or its predecessor j-1 is live. A positive toggle computes into a
fresh register; a negative toggle erases the existing register.

The first step's source is available without a movable checkpoint. In the
native point path this is direct public selection, whose scratch and CCX
cost are both zero. Its X/CX gates remain in the native gate histogram.
The model charges any permanently allocated source through C.

Each step has a finite set M_j of macros. Macro m has measured extra
scratch a_{j,m} and CCX cost c_{j,m} >= 0. Its inverse has the same two
resource values. The charged transition peak before readout is

\[
E_{j,m}(S)
=C+\sum_{i\in S\cup\{j\}}w_i+a_{j,m}.
\]

The union includes a fresh target exactly once and also charges that target
through an erase call. Spectator checkpoints remain live. Toggling j leaves
the presence of j-1 unchanged, so legality and the charged peak are the
same in both directions.

An apex A must contain checkpoint L. Let R_extra include all local readout
workspace and its O retained output bits, with R_extra >= O. Readout costs
G_R CCX and reaches

\[
R(A)=C+\sum_{i\in A}w_i+R_{\rm extra}.
\]

Every subsequent transition has peak E_{j,m}(S)+O. The phase readouts have
O=0. Compressed or affine outputs stay allocated until cleanup finishes.
The retained bits are charged within R_extra at readout and once per
cleanup transition thereafter.

## Cheapest feasible macro on a fixed edge

At effective capacity B, define

\[
g_B(S,j)=\min\{c_{j,m}:m\in M_j,\ E_{j,m}(S)\le B\},
\]

with value infinity if no macro fits. Every feasible macro has the same
endpoint and clean output state. Its choice therefore has no effect on
the feasible choices at later transitions. Replacing any selected macro
by a cheapest feasible one preserves the path, peak constraint and final
oracle while weakly decreasing CCX.

This justifies choosing independently for each occurrence of an edge.
The same step may use different policies at different checkpoint densities,
or before and after persistent readout allocation. Assigning one policy
to an entire run or even to each step can exclude cheaper circuits.

The implementation resolves a macro tie by (CCX, scratch, name). The name
and profile are public. This deterministic rule adds no quantum branch.

## Exact CCX optimum at a hard cap

Let D_B(A) be the shortest CCX distance from the empty configuration to A
using legal transitions weighted by g_B. For a complete capacity Q,

\[
\boxed{
G^*(Q)=G_R+\min_{A\ni L,\ R(A)\le Q}
\bigl(D_Q(A)+D_{Q-O}(A)\bigr).
}
\]

For the lower bound, split any legal complete circuit at readout. Its
prefix costs at least D_Q(A). Reverse its cleanup path. Each reversed
edge has the same legality, macro cost and base scratch, while the original
cleanup had O extra live outputs. This gives a path from empty to A at
effective capacity Q-O and cost at least D_{Q-O}(A).

For attainability, take shortest paths for the two terms, execute the first,
perform readout, then reverse the second. Cross-policy erasure established
above permits their independent macro choices. The resulting circuit obeys
the complete capacity and attains the displayed sum. A missing prefix or
cleanup path makes that apex infeasible.

All CCX edge costs are nonnegative, so Dijkstra computes these distances.
Zero-cost direct selections are allowed. The implementation uses toggle
count as a secondary path cost; it increases on every edge, which supplies
finite witnesses even among zero-CCX cycles. It then chooses an apex by
total CCX, total toggles, checkpoint count and mask ID. Remaining ties
follow the fixed state and neighbor order. These rules specify reproducible
witnesses while preserving the primary CCX optimum. Clifford counts are
computed from the selected native calls and receive no optimality claim.

`audit_schedule` independently walks the chosen signed toggles. It checks
parent availability, target presence, the selected macro, its charged peak,
the final checkpoint at readout and the empty checkpoint set after cleanup.
Its `capacity` is the declared hard limit. Its `peak_qubits` is the actual
maximum of the ledger for that particular witness; the two may differ.

## Minimum feasible peak and the full frontier

For peak feasibility alone, each edge can use its smallest available
scratch. Let d(A) be the least possible prefix peak with those edge costs.
The exact minimum complete width is

\[
\boxed{
Q_{\min}=\min_{A\ni L}\max\{d(A)+O,R(A)\}.
}
\]

Reversing the cleanup of any width-Q circuit gives d(A) <= Q-O, so both
terms are necessary. Conversely, a prefix attaining d(A), readout, and
the reverse prefix attain their maximum. The implementation computes d
by a minimax search and verifies the resulting width through the full
CCX optimizer.

As Q increases, an edge macro becomes feasible only at E_{j,m}(S) before
readout or E_{j,m}(S)+O afterward. Apex eligibility changes only at R(A).
The exact event set is therefore

\[
\mathcal Q=
\{E_{j,m}(S),\ E_{j,m}(S)+O:\text{legal }(S,j),m\in M_j\}
\cup\{R(A):L\in A\}.
\]

Between consecutive event values the available layered graph is unchanged,
so its minimum CCX is unchanged. Evaluating all events above Q_min and
retaining each strict CCX improvement gives every nondominated width/CCX
pair. A single chosen macro frontier or a scan of only one policy's event
peaks would omit possible changes.

The state count is 2^L, with at most L times the number of macros as the
outgoing-edge factor. The public ECDLP path has L=2n_s. This exhaustive
optimizer establishes a finite model result. It supplies no efficient
large-n scheduling theorem or optimum over alternate point equations,
arithmetic substrates, representations or quantum algorithms.

## Independent finite verification

[test_mixed_scheduler.py](test_mixed_scheduler.py) builds a separate graph
with a before-readout and an after-readout copy of every mask. It keeps
every feasible macro as a parallel edge. Readout is an edge between layers,
and the target is the empty after-readout configuration. Bellman-Ford on
that whole graph checks the production result without using its transition,
minimax or shortest-path routines.

The tests compare every integer capacity for twelve finite models with
varying checkpoint widths, scratch, zero and positive costs, retained
outputs and readout workspace. They check complete Pareto frontiers and
validate each returned witness against the independent graph. Separate
cases exercise invalid paths, explicit historical macro choices and
deterministic zero-cost behavior.

One small counterexample has four unit-width checkpoints, zero fixed
width, a free direct first step, and two choices for the other steps:
wide costs one CCX and one scratch wire; narrow costs four CCX and no
scratch. Readout retains one bit. At cap four, the exact optimum costs
nine CCX and uses wide to compute the last point, then narrow to erase it.
That erase has three checkpoint wires and one retained output wire live.
Every fixed per-step assignment costs more. Omitting the retained output
would incorrectly admit a six-CCX solution.

## Order-17 consequence

The p=11,q=17 fixture has ten fixed scalar wires, twelve-wire intermediate
checkpoints and an eight-wire terminal YZ checkpoint. Its point choices are

| Output | Policy | Extra scratch | CCX |
|---|---|---:|---:|
| XYZ | eight | 66 | 44,780 |
| XYZ | seven | 62 | 56,540 |
| YZ | eight | 66 | 41,160 |
| YZ | seven | 62 | 52,920 |

At cap 120, applying cheapest feasible choices to the previously recorded
16-toggle forward path and its cleanup costs 1,401,800 product-phase CCX.
It uses sixteen eight-field calls, twelve seven-field calls and four direct
selections.

The exact mixed search finds a lower cost at the same cap: 1,354,760 CCX.
It uses twenty eight-field calls, eight seven-field calls and eight direct
selections. Its forward and cleanup paths each have eighteen toggles.
The four additional direct selections cost zero CCX, while the changed
checkpoint occupancy replaces four expensive point calls by cheaper ones.
Their X/CX gates remain part of the complete native histogram. The final
readout apex is mask 840. Cap 119 is infeasible within this model.

These figures follow from the frozen native macro profiles and exact graph
search. The study's native receipts separately verify each emitted witness,
including its chosen policies, allocated peak, all gate counts, phase/output
labels and complete cleanup. Fourier recovery retains the baseline's ideal
finite transform and width certificate; native rotation synthesis remains
outside the arithmetic gate totals.
