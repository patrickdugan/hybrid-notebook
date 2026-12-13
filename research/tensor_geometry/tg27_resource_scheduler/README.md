# TGB-27: Parallel resource scheduler

Parent: TGB-26 at 5adb9de75bf761090211a4b6c8482dda7ec8f0a4. This standalone synthetic CPU study extends the
signed quotient tree decoder with finite processors and dense DP-table budgets.
It uses the actual TGB-24 decoder and the TGB-26 tree witnesses. No modification
to earlier compiler files. All three bundled parent source files and the
TGB-26 receipt are byte-for-byte copies.

## 1. Explicit scheduling contract

At each rooted tree node v, let t_v be its local constraint dimension, as
defined in TGB-24/26 (the leaf exponent is its projection rank). Define

    c_v = 2^t_v            tuple tasks
    s_v = 2^lambda(A_v)    dense quotient rows

Each quotient row has eight phase/support slots. A slot includes a cost and
a witness, so these row counts are abstract capacity units, not bytes or
a claim about measured RAM. A node reserves its full output table before
the first tuple. Both child tables must be complete before that first tuple
and remain pinned until its last tuple finishes. At completion the children
may be released. The root table is retained. No streaming of individual
child rows or partial outputs is permitted.

One processor evaluates one tuple per discrete round, with a dependency
barrier at round boundaries. Up to P tasks may execute each round; a node's
tuples may use multiple processors, and processors may be reassigned each
round. A tuple includes its local constant-size aggregate update; simultaneous
updates to one destination are assumed to implement the correct minimum
reduction at no extra charged cost. This is an idealized scheduling oracle,
not a parallel implementation of the reducer. Private processor scratch,
basis preprocessing, cache metadata, witness storage bytes, synchronization,
communication and contention are outside M. M counts only reserved dense
table rows, with 8M aggregate slots. Actual sparse tables can be smaller.
All resource claims below are conditional on this contract.

Total work W includes leaves. At fixed tree and resources P,M any delivery
time T satisfies

    T >= max(ceil(W/P), max_path sum_v ceil(c_v/P))
    M >= max_v (s_v + sum_child s_child).

The first follows by counting tuple tasks, the second time bound follows
from precedence along each path, and the memory floor is simultaneous
reservation at a join (or the leaf output). In particular T >= D+1 for
tree depth D. The minimum depth obstruction in TGB-26 survives unlimited
intra-join parallelism in this round model.

### Recomputation elimination

Even if the scheduler may discard and regenerate entire tables, recomputation
cannot improve feasibility or minimum time in this particular pinned-table
tree model. Choose the successful root generation and recursively choose
the child generations it reads. A tree node has a unique parent, and each
chosen parent reads one complete generation of each child, pinned throughout
that parent generation. Hence at most one selected generation per tree
node suffices. Keep exactly their tuple tasks at their original times and
release their outputs when their selected parent finishes. Precedence is
preserved and the resulting memory and processor occupancy are subsets of
the original schedule. Delete any globally empty rounds. Thus a one-shot
schedule exists with no greater time or memory. This argument does not apply
to DAGs with several consumers, partial-table regeneration, row streaming,
external storage, or eviction and reload within a join. The proof is
mathematical; the experiments below use one-shot schedules.

## 2. Two exact algorithms and one heuristic

For at most four leaves, exhaustive BFS explores the vector x_v of completed
tuple counts (0 <= x_v <= c_v). A ready node has all children complete at
the beginning of a round. Enumerate every nonzero allocation q of ready
tasks with sum q <= P and q_v <= c_v-x_v. The current live table set follows
from x: a started node is live until its parent completes. Add the reservation
of every newly started output and reject if M is exceeded. The next state
is x+q. Each edge costs one round. This represents every allowed nonidle
round, so BFS finds the exact global minimum time for the fixed tree or
certifies infeasibility. The implementation has a state cap of 350000;
no cap was reached in the reported small study. Recompute elimination extends
the conclusion to whole-table recomputation under the preceding contract.
Reconstructed traces pass a separate round-by-round checker.

For large trees, an exact DP optimizes a restricted family of recursive
static-reservation schedules. For a node v with children L,R, let (m_i,T_i)
be attaining child budgets and durations. Define J=s_v+s_L+s_R and
a=ceil(c_v/P). The options are:

    L then R: (max(m_L,s_L+m_R,J), T_L+T_R+a)
    R then L: (max(m_R,s_R+m_L,J), T_L+T_R+a)
    fixed fork: (max(m_L+m_R,J), max(T_L,T_R)+a)

Serial children each receive all P processors. A fork allocates p and P-p
processors and disjoint fixed memory budgets to its children; if one finishes
early the other cannot borrow its allocation until the parent join.
Retain nondominated memory/time pairs at each node and processor count.
Monotonicity of every recurrence proves pruning sound; induction proves
the full static-family frontier up to the supplied memory cap. A direct
integer budget recursion independently verifies the small frontiers.
This is not an exact optimizer over all dynamic schedules. The small BFS
finds five strict counterexamples to equality with the static family,
including a three-wire, four-processor case where BFS takes 3 rounds
and the static optimum takes 4 at M=5 rows.

The dynamic heuristic admits ready nodes within a window of the first
unfinished postorder node, allocating free processors each round subject
to memory. It tries windows 4,8,16,32,64 and retains the fastest feasible
schedule. It may deadlock by reserving too many outputs; failed candidates
are recorded and never treated as infeasibility proofs. Feasible traces
are verified. A separate height-layer schedule supplies a high-memory
reference. All algorithms are schedule simulations; the actual signed
decoder itself still runs serially.

## 3. Fixed-tree results at 256 wires, one omitted graph generator

The TGB-26 comb and interval span-minimizing trees at caps 3,4,5,6 plus
the balanced tree are evaluated with the same generic binary rank model.
The unchanged signed quotient decoder recovers gadget cost 1807 on every
tree, with the expected join counts. The scheduling work includes 1022
leaf tuples in addition to the internal join counts in TGB-26.

The following table reports processor count 16, dense budget 64 or 256
rows, and the best verified static or dynamic schedule at that budget.
A dash denotes no feasible schedule found by these policies, not general
infeasibility. The lower bound is for the particular fixed tree.

| Tree | Total tuples | Fixed-tree lower (rounds) | M=64 | M=256 |
|---|---:|---:|---:|---:|
| comb | 3046 | 256 | 256 | 256 |
| span-cap3 | 3052 | 191 | 254 | 254 |
| span-cap4 | 3708 | 232 | 255 | 255 |
| span-cap5 | 7520 | 470 | 610 | 510 |
| span-cap6 | 8332 | 521 | - | 526 |
| balanced | 10192 | 637 | - | 638 |

For the original comb, P=16, the path lower bound is 256. The dynamic
window-4 schedule attains exactly 256 rounds using only 20 dense rows
(160 aggregate slots). The static-family optimum at M=64 takes 502
rounds. Dynamic allocation uses the idle capacity to prepare nearby
leaves while a join executes. At P=8 the corresponding verified dynamic
schedule takes 382 rounds at 18 rows versus a lower bound of 381.
At P=1,2,4 the 12-row static comb schedules attain the work lower bound
of 3046,1523,762 rounds respectively. These are fixed-tree exact results.
Across the six tested tree candidates, the best verified schedule at
P=16,M=64 is 254 rounds (cap-3 span tree, static fork); the exact joint
tree/schedule optimum is still open. The span-tree lower bound of 191
rounds is not attained by these policies.

The high-width span-minimizing trees incur much more work at P<=16 and
the geometric depth advantage is not automatically a speed advantage.
Dynamic windows succeeded in 120 trials and deadlocked in 180; static
feasibility is a useful separate fallback. The full processor/memory grid
and all six tree ledgers are in receipt.json. There are no wall-clock
or hardware speedup claims.

## 4. Exact perfect-round resource thresholds for a supplied tree

For n=2^D, finishing in D+1 rounds forces a perfect binary tree and all
nodes at the same depth to execute simultaneously in a single round,
because every root-to-leaf path has D+1 positive-work nodes. Thus, for
a fixed perfect tree, let levels be measured from the root and put

    P_min = max_j sum_(v at level j) c_v
    M_min = max_j (sum_(v at level j) s_v
                   + sum_(v at level j+1) s_v).

The nonexistent level D+1 contributes zero. Necessity follows from the
single-round level schedule and pinned input/output tables. Sufficiency
follows by processing levels from leaves to root with these resources.
This is exact in the declared ideal reduction model.

For a path code mark both endpoints, plus the omitted generator center
and neighbors when there is one omission. There are h=2 or h<=5 marks.
At depth j at most h nodes have marked descendants. For all other nodes
the descendant set avoids both endpoints, and its crossing rank is at
least min(2,|A|), by the arbitrary-subset rank lemma in TGB-26. The
omitted generator, when present, lies wholly outside that set, so both
the cut quotient dimension and the local join exponent agree with the
full-code values there. An unmarked node at level j<=D-2 therefore needs
at least 64 tuples; at level D-1 at least 16; an unmarked leaf at least 4.
Its dense output has at least 16 rows if internal and 4 rows if a leaf.
Every remaining node needs at least one tuple and one row. Counting these
requirements separately at adjacent levels proves universal resource
lower bounds for any perfect tree, including noncontiguous partitions.

For n=256, D=8:

| Code | Universal P lower | P for known balanced tree (exact) | Universal M lower (rows) | M for balanced tree (exact, rows) |
|---|---:|---:|---:|---:|
| Full path | 3970 | 4000 | 3036 | 3048 |
| One omission | 3781 | 3936 | 2982 | 3030 |

For the one-omission code, P>=3781 follows at level D-2 (59 unmarked
joins of at least 64 tuples and five others of at least one). M>=2982
rows follows at the adjacent leaf/pair levels (123*16+5+251*4+5).
A balanced contiguous-interval tree delivers in 9 rounds with P=3936
and M=3030 rows. This is an upper certificate within 4.10% in P and
1.61% in M of the universal lower bounds. Those universal minima need
not be jointly attainable. For this supplied balanced tree reducing
either threshold by one rules out 9 rounds, as verified by its level
schedule. There is no claim that 3936/3030 are optimal among all trees.
The memory bound concerns dense row reservations; it is not a sparse
table or general RAM lower bound.

## 5. Verification

90 exact BFS resource cases, 57 reconstructed
BFS traces, 90 direct static-budget comparisons,
302 static plan/trace checks, 6
perfect schedule checks, 6 signed decoder checks,
275 time/memory lower-bound checks,
120 feasible dynamic window traces and
180 explicitly recorded deadlocked windows.
The full TGB-26 campaign was independently replayed against the pinned
receipt in V8 (26 exact Pareto cases, 45852 rooted-tree enumerations,
17460 arbitrary tripartition checks, 508 full-path depth certificates,
38 decoder checks). All research is synthetic; GPU and QPU use zero.

Node.js 18+ standard library. In the extracted deterministic tar:

    sha256sum -c SHA256SUMS
    node study.cjs --verify
    node replay_parent.cjs

The current campaign and parent replay ran with assertions enabled in
V8. Separate Node CLI execution, Lean verification, production concurrent
reduction, byte-level memory accounting, and integration with the Python
itinerary compiler remain outstanding. Applicable AGENTS.md paths
returned 404 at the pinned parent. No protected data or external dependencies.

Next: exact memory-aware dynamic scheduling with a general tree frontier,
including depth-first spill/stream policies and priced min-reduction. Determine
whether the perfect-depth resource thresholds persist under row-level
streaming and exploit the structure of the stabilizer quotient relation.
