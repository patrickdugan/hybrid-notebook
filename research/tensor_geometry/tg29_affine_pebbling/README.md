# TGB-29: Affine pebbling geometry

Parent TGB-28: bc83032708f29b7da49ba8acd967ebb58052a84d. This study uses the signed quotient recurrence from
TGB-24 and the explicit mandatory-candidate binary-minimum contract from
TGB-28. It constructs a real signed aggregate value for each task in that
DAG, proves a row-level space/recomputation bound, and executes abstract
one-shot and recomputing schedules. The earlier compiler is unchanged.
The pinned TGB-28 campaign, its receipt, and the TGB-24 decoder are
included verbatim.

## 1. Contract and resource units

A node of the binary wire tree has three cut quotients Q_A,Q_L,Q_R,
where A=L disjoint-union R, and O is its complement. The join quotient
J=C/(C_L+C_R+C_O) has dimension t. Every row has eight phase/support
slots; a slot stores a minimum cost and a signed stabilizer witness mask.
There is one mandatory task per candidate tuple, followed by a balanced
binary tree of vector minima for each output row. At a leaf there is
one task per local stabilizer candidate. Every task writes a fresh row.
No in-place overwrite, external storage or algebraic skipping of
candidates is allowed. Every task takes one discrete round, inputs must
exist at round start, and releases occur at the round boundary. A serial
execution is the case P=1; a P-processor execution performs at most P
ready tasks in each round. All tasks are ancestors of the single root.

M counts live aggregate row buffers, including newly produced rows and
temporaries. It excludes graph metadata, scheduling state, quotient
sections, basis preprocessing, the signed-word cache, actual bytes of
witness masks and runtime object overhead. The explicit DAG itself
requires storage linear in the number of tasks/edges. These are abstract
capacity units, not measured heap bytes. Scheduling is simulated, with
the signed arithmetic replayed serially; no concurrent hardware
implementation or wall-clock speedup is claimed.

Let N denote the number of distinct mandatory tasks and S the length
of the longest task dependency path. TGB-28 gives
N=sum_v (2*c_v-s_v), with c_v=2^t_v and s_v=2^dim(Q_A).
The actual expanded DAG verifies these counts and computes S.
The minimum time for any schedule is at least max(S,ceil(N/P)).

## 2. Biclique decomposition theorem

The projection of J onto Q_L x Q_R is injective, by TGB-24.
Write its image as a linear relation E in U direct-sum V, where
U=Q_L, V=Q_R and the coordinate projections are surjective.
Set

    U0={u : (u,0) in E},  V0={v : (0,v) in E}.

For any (u,v) in E, every pair in (u+U0) x (v+V0) is in E.
Moreover the assignment u+U0 -> v+V0 is well-defined, linear,
surjective and injective: changing the chosen partner changes it
by V0, and a pair with second coordinate in V0 forces the first
coordinate into U0 after subtraction. Thus E, considered as a
bipartite graph of child rows, is a disjoint union of complete
bipartite components. With w_L=dim U, w_R=dim V, these components
all have sizes and count

    a=2^(t-w_R),  b=2^(t-w_L),
    g=2^(w_L+w_R-t).

This is the familiar normal form of a subdirect product of vector
spaces; it follows directly from the quotient construction. The
new application here is to row-lifetime constraints. It is
independent of stabilizer generator gauge and quotient sections
for a fixed wire-tree join. The signed phase shift in each
candidate does not change its dependencies.

### One-shot streaming lower bound

Choose one component K_(a,b) and its last produced input row.
All rows of the opposite side must remain live until at least
their candidate with that last row has been evaluated. In the
first such candidate round, the last-produced row, all those
opposite-side rows and a fresh result row coexist. Hence

    M_one-shot >= min(a,b)+2
              = 2^(t-max(w_L,w_R))+2.

Maximize over all joins, and include the floor of three for a
binary task (one for a lone source). This bound survives row
streaming and arbitrary interleaving of subtrees. It does not
assume complete table materialization. It also holds for
parallel schedules under the fresh-output round contract:
serializing a ready batch without early output consumption can
only decrease memory requirements.

The local bound is tight for the relaxed problem that treats
input row production as atomic and sends each candidate result
immediately to an external sink: retain the smaller side,
produce one row of the other side, evaluate its edges, discard
that row, and process components sequentially. The full decoder
has reductions, upstream dependencies and no external sink,
so this local relaxation is a lower bound and is not an
attaining proof for the complete decoder.

## 3. A lower bound that charges recomputation

Allow deletion of live rows for free and arbitrary regeneration
of an evicted task once its inputs are available. All mandatory
candidates must still be evaluated. For a fixed component
K_(a,b), choose one actual evaluation of each of its ab distinct
candidate tasks. Charge it to the later production of the two
input-row generations used in that evaluation (break simultaneous
ties consistently by serializing a round). All earlier generations
charged to one new left row were already live when that row was
produced and must remain live until their selected candidate.
There can be at most M-2 such earlier opposite generations:
if M-1 were present, all M buffers would be occupied by them
and the new row, and one must be lost before a fresh result can
be produced. This would contradict its selected later use.
Distinct incident edges also have distinct opposing row labels.

For M>=3 put ell=min(b,M-2), rho=min(a,M-2). If G_L,G_R
are the numbers of completed input-row generations, then

    ab <= ell G_L + rho G_R.

Both G_L>=a and G_R>=b. Consequently their excess over
one-shot generation is at least

    ceil(max(0,ab-a*ell-b*rho)/max(ell,rho)).

There is an additional bound from the last FIRST production
among the input labels in this component. All opposite labels
were produced earlier; their original generations must survive
until the first candidate involving the last label if they are
to be used without regeneration. At most M-2 of those original
generations can survive, because that candidate requires the
last row and a fresh output. Hence the excess is at least
max(0,min(a,b)-(M-2)). This argument permits the last label
itself to be evicted/regenerated.

Take the maximum of the two bounds for each component and
sum over all components and joins. Call the result L(M).
No child row label is counted twice: it belongs to one
component of the relation at its unique parent wire node.
Every repeated generation requires at least one repeat of
that row's final DAG task, and every distinct task is
ancestral to the root. Therefore

    W_recompute >= N + L(M),
    T(P,M) >= max(S,ceil((N+L(M))/P)).

With a nonnegative additional price R per repeated task, the
total work-plus-recomputation penalty is at least
N+(1+R)*L(M). M<3 is infeasible for a DAG containing a binary
task with fresh output. These bounds are necessary; they may
be loose because they omit dependencies among input-row
generations, partial reduction storage, and scheduler state.
We do not claim that they apply to arbitrary arithmetic
algorithms, sparse algebraic shortcuts, in-place operations,
or external-memory models.

## 4. Exact small pebbling frontiers

The one-shot progress state is the subset of completed tasks.
A completed row is live exactly while some consumer remains
incomplete (the root is retained). Early release of all dead
rows cannot hurt feasibility. Every nonempty batch of at most
P ready tasks is a possible unit-time edge; require current
live rows + batch size <= M. BFS yields exact minimum rounds
for the fixed DAG and P, or infeasibility if the state graph
is exhausted.

For serial recomputation the state instead records the set
of currently live task values. Free deletions have cost zero;
adding a ready value costs one and requires a free output row.
Layered shortest-path search, including the closure under
zero-cost deletions, yields the minimum number of task
evaluations. States are capped at 20 tasks, 250000 visited
states; no reported small oracle reached the state cap.
The live set is sufficient since each task is a deterministic
function of its predecessors. Exact parallel recomputation
was not implemented. The receipt includes all budget results,
and every reconstructed trace is checked for dependencies,
fresh output storage, task count and completion.

**Strict separation on a signed stabilizer code.** Consider
three wires with stabilizers -XZI and +IZX, rooted tree
[0,[1,2]], target +ZII, all wires at site A. The signed
physical gadget optimum under the existing prices is 36.
The expanded DAG has 15 distinct tasks. At M=5, one-shot
BFS exhausts 123 states and proves infeasibility, but the
recomputation search attains 16 task evaluations at peak
5. It evaluates one leaf task twice. At M=6 one-shot
execution is feasible, using 15 tasks. The separate
nontrivial signed witness in receipt.json contains the
complete DAG and sequence of compute/drop operations; its
actual signed output is replayed and compared with
exhaustive coset enumeration. The artificial K_(2,2) block
with an explicit extra sink has a second exact gap:
11 distinct tasks, infeasible one-shot at five rows,
12 computations with recomputation at five rows.
The latter is a DAG control, not a physical code.

## 5. Affine-aware scheduling and actual signed replay

Construct the fixed task DAG by expanding the parent signed
tuple rule. Each task carries its phase correction and witness
mask, or its leaf aggregate. Balanced binary min tasks
combine slots with the same cost/mask tie rule as TGB-28.
Every tested complete signed replay recomputes the final
physical gadget cost from the attained representative. This
validates the evaluated signed recurrence, not a new independent
proof of the physical circuit model.

For large instances compare three DFS orders (forward,
reverse and greater dependency depth first) against a
materialized affine row-order policy. The latter builds
both child tables, groups parent rows by their affine
child-row sets, and evaluates each row's balanced reduction
depth-first while releasing child rows after their last
tuple. Compare numeric order, affine-coset grouping,
and a bounded greedy order favoring immediate release and
nearly exhausted rows (greedy only up to 256 output rows).
Simulate each local order, retain the least-memory one,
then choose the better child visitation order by exact
serial row accounting. This is a feasible heuristic,
not a global local-order optimum. All 12 resulting full
orders match their predicted peak on replay. Row-order
search and its metadata are outside M.

For P=1,4,16,64 compare batches along the best serial
order, and, when P>1, three ready-set policies using
critical path, immediate release count, or that order.
The prefix policy cannot deadlock when M is at least the
peak of its underlying serial trace; it can execute at
least the next ready task. The other policies can deadlock
due to premature reservations. An unsuccessful policy
is recorded as a deadlock, not an infeasibility proof.
Verify each successful trace under its exact P,M and replay
signed arithmetic for the selected schedule at every tested
budget. Finite-P figures are simulated rounds.

| Fixture | Wires | Distinct charged tasks N | Span S | One-shot row lower | Best serial peak | P=16, M=256 rounds | Fixed-tree time lower |
|---|---:|---:|---:|---:|---:|---:|---:|
| path-balanced | 64 | 3069 | 17 | 6 | 64 | 200 | 192 |
| path-comb | 256 | 4057 | 511 | 4 | 11 | 512 | 511 |
| path-balanced | 256 | 15565 | 23 | 6 | 96 | 984 | 973 |
| complete-balanced | 64 | 997 | 14 | 4 | 27 | 71 | 63 |
| random-balanced | 10 | 2269 | 14 | 10 | 117 | 151 | 142 |
| random-balanced | 12 | 4429 | 15 | 18 | 202 | 287 | 277 |

For the 256-wire comb, the affine-materialized order
attains eleven rows (versus best simple DFS 16).
At P=16 and M=64 the dynamic scheduler achieves 512
rounds, one round over the fixed-DAG lower bound 511.
For the balanced path, the serial peak falls from
499 (best simple DFS) to 96 using affine grouping.
The finite-P policy at P=16,M=256 takes 984 rounds
versus lower bound 973, using 128 rows. Those 128 rows
and rounds are from the same verified trace. These
results charge the explicit binary minima that were
free in TGB-27; comparisons across those two contracts
must account for the additional work and dependency
depth. The physical gadget score stays 1807.

## 6. Exponential fixed-tree separation from a product of Bell pairs

Use the graph-state stabilizer code of 2r disjoint edges,
a product of states locally Clifford-equivalent to Bell
pairs, on 4r physical wires. Let L and R each contain r
first halves of different pairs, and O all 2r partner
halves. Choose a wire tree containing the join A=L union R
with these children. Then Q_L and Q_R have dimension 2r
each (full independent Pauli labels on the r halves),
and J has dimension 4r. The child interaction is
K_(2^(2r),2^(2r)), since the two groups of crossing
labels are independent. The theorem gives

    M_one-shot >= 2^(2r)+2

for this fixed tree. The same quantum code admits a
tree pairing each edge first and then merging complete
pairs. Such merged subtrees have zero cut width, so
each merger has one tuple, while individual pairs
require only a fixed number of tasks and rows. A
balanced tree over complete pairs has O(r) tasks and
a serial depth-first schedule with O(log r) rows.
Thus the exponential obstruction concerns the supplied
decomposition; it is not a gauge-independent minimum
over all wire trees.

| Wires | Tree | Distinct tasks | Certified one-shot rows lower | Best serial one-shot peak | Recursive peak | Recursive task evaluations |
|---:|---|---:|---:|---:|---:|---:|
| 4 | Crossed | 79 | 6 | 15 | 8 | 127 |
| 4 | Paired | 31 | 3 | 6 | 6 | 31 |
| 8 | Crossed | 1119 | 18 | 57 | 13 | 4095 |
| 8 | Paired | 63 | 3 | 7 | 7 | 63 |
| 12 | Crossed | 16751 | 66 | 180 | 17 | 98303 |
| 12 | Paired | 95 | 3 | 7 | 7 | 95 |

Recursive demand evaluation uses no retained cache; an
active reference may be reused if encountered twice.
It evaluates actual signed aggregates, retaining only
the active branches and a fresh output. Unfolding the
DAG into a binary tree gives a constructive work upper
bound by summing repeated subtree sizes and a space upper
bound by the smaller of the two child-order peak recurrences
max(H_L,1+H_R,3) and max(H_R,1+H_L,3), with H_leaf=1.
Measured abstract rows/work are checked against both upper
bounds. A 250000-task cap is enforced; all eight reported
recursive stress/random runs complete.

For the 12-wire crossed tree, memory 17 is below the
66-row no-recomputation lower bound. Recursive evaluation
takes 98303 task evaluations, compared with 16751 distinct
tasks. At M=17 the recomputation lower bound requires at
least 292 repeats, considerably below this feasible schedule's
81552 repeats. At M=16 it requires at least 330 repeats;
at M=8, at least 1110 repeats. These are certified lower
bounds for the fixed mandatory DAG, not claims that the
recursive policy is optimal or that the lower bounds
are attainable. The correctly paired tree requires only
95 tasks and seven serial rows without recomputation.
Both trees execute a target whose coset contains positive
identity; evaluation of the full DAG is mandatory by the
contract, even though an algorithm that recognized the
identity could skip it. The 3-wire separation above
uses a nontrivial physical target. In an additional seeded
12-wire random graph-code fixture, the same recursion
uses 15 rows and 24575 tasks versus a one-shot lower
bound of 18 rows and 4429 distinct tasks.

## 7. Verification, limitations and replay

- 748 join relation checks, 7042 complete bipartite components,
  31796 edges; 45 actual signed DAG constructions.
- 63 resource-grid cases: 126 exact one-shot calls,
  63 exact serial recomputation calls, plus the explicit
  nontrivial separation certificate. 105 exact trace checks.
- 579 successful one-shot trace checks, 196 signed
  replays, 32 small exhaustive coset controls, 624 lower-bound
  checks, 12 affine-materialized plan checks and
  8 completed recursive schedules.
- 284 heuristic schedule deadlocks retained as negative results,
  not infeasibility certificates. No reported exact search hit its state cap.
- The full pinned TGB-28 campaign was replayed with all assertions enabled
  and exactly matched its receipt: 311 completed streaming comparisons,
  70 exhaustive cosets, 12926 direct signed-row checks, 1119 relations
  and 79 priced DAG accounting checks.

Node.js 18+ standard library. Extract the deterministic archive and run:

    sha256sum -c SHA256SUMS
    node study.cjs --verify
    node replay_parent.cjs

The actual campaigns ran in V8 with assertions enabled. Source loading uses
a checked export anchor in the unchanged decoder. Separate Node CLI replay,
Lean verification, measured process RAM, real parallel execution, exact
large dynamic scheduling and Python integration remain outstanding.
The finite resource frontiers are heuristic beyond the capped exact
small oracle; the new lower bounds are conventional mathematical proofs.
Input fixtures are synthetic; no GPU or QPU usage. Applicable AGENTS.md
paths returned 404 at the pinned parent. No protected data or dependencies.

Next: find tight pebbling schedules for affine blocks, allow priced
in-place reductions, and exploit quotient-relation factorization to
avoid mandatory enumeration when the actual signed cost admits it.
