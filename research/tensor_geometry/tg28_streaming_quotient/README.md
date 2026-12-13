# TGB-28: Streaming quotient geometry

Parent TGB-27: 9a45ef3db7ca1619a1dc35a42b636cd214fcbac2. This standalone CPU study evaluates the
actual signed-Pauli quotient recurrence of TGB-24 using row-level lifetimes,
and prices explicit binary minimum reductions. The original decoder and its
receipt are included unchanged. Earlier compiler files remain untouched.

## 1. Linear relation behind a signed join

Let C be the binary stabilizer label space, k=dim C, d(A)=dim C_A
for the subspace supported in A, and Q_A=C/(C_A+C_(A^c)). Write
w_A=dim Q_A and s_A=2^w_A. At a node with children L,R and outside
O, A=L disjoint-union R, set

    J_v = C/(C_L+C_R+C_O)
    t_v = dim J_v
    delta_v = d(A)-d(L)-d(R) = t_v-w_A.

At a leaf i use delta_i=d({i}) and t_i=w_i+delta_i.
Each parent row therefore has exactly m_v=2^delta_v candidate
tuples; total tuple count is c_v=s_v*m_v. These are counts of
mandated candidates, including infeasible or empty aggregate entries.

The three quotient maps J_v -> Q_A,Q_L,Q_R are surjective.
The map to any pair is injective: if a codeword is zero in two cut
quotients, its restrictions on the two corresponding disjoint parts
are those of supported subcode words; subtract them, leaving a word
supported on the third part. Here Q_A is the same cut quotient as
Q_O. These are the classical quotient realization maps used by
TGB-24. In a fixed parent row, the candidates thus form a perfect
matching between m_v distinct left rows and m_v distinct right rows.

**Uniform incidence theorem.** Every child row in Q_X occurs in exactly
2^(t_v-w_X) tuples at its parent. This is the cardinality of a fiber of
the surjective linear map. Pair injection implies each such occurrence
belongs to a distinct parent row. At fixed parent row q, the set of
left labels is a coset of the image V_L of ker(J_v -> Q_A) under the
left map; dim V_L=delta_v. The right sets are cosets of V_R.
Consequently two sets of left rows are disjoint or identical, and
likewise on the right. The pair of coset indices is a linear
function of q. Each compatible pair of cosets is associated with
the same power-of-two number of parent rows. Their perfect matchings
are edge-disjoint (pair injection into Q_L x Q_R), so that number
is at most m_v. This is a basis-independent block description of
the join. The underlying linear-code construction belongs to the
established theory of tree realizations; we make no priority claim
for it.

A candidate still carries its phase correction modulo four, support
bit, cost and stabilizer witness as in TGB-24. In a row, combine at
most eight states per child, using the original phase shift and
witness XOR formula. A rowwise binary minimum combines two aggregate
vectors slot by slot, with ties broken by witness mask. The operation
is associative, commutative and idempotent. The final physical gadget
ledger is recomputed from the actual signed representative.
Nothing in the argument assumes the target commutes with every
stabilizer; odd final phase and disallowed site support are rejected.

## 2. Three row-lifetime policies

One abstract row contains eight aggregate slots. A row stores costs and
witness masks; we track live row ownership, not actual heap bytes.
Count every active accumulator, held child row, retained completed row,
and fresh tuple scratch row. No streaming policy alters the mathematical
recurrence. Code preprocessing, quotient sections, recursion/control
metadata, the local order planner, and a separately capped cache of 64
signed Pauli words are outside this row budget. Each witness can need
O(k) bits. In particular, a small reported row budget alone says nothing
about total process RAM. No parallel hardware execution is claimed.

### Last-use demand evaluation

Request the unique root row. For each candidate, request its child
rows recursively, evaluate the signed tuple, and consume the references.
Retain each completed row until its last use. The uniform incidence
theorem gives the exact reference count from the parent exponent
without storing all join edges. All rows are eventually demanded,
by surjectivity and induction from the root. Every row is evaluated
once, and it is released immediately after its last consumer.
The evaluator checks all reference counts and that the live row
set is empty at completion. This constructs a no-recomputation
schedule in the row-streaming model, including correct release while
the parent row is still being accumulated.

### Destructive materialized joins

As a separate policy, build both child tables, one after the other.
Choose a parent-row order; allocate only the next output row and one
tuple scratch. Consume child rows on their last use, and retain
completed output rows for the parent. At the start of the next row,
given already processed parent set B, let I(B) count child rows whose
consumer set is not contained in B. The exact peak of this serial
row-major join with fixed order is

    max(s_A, max_proper_prefix_B [I(B)+|B|+2]).

At each row's first tuple the stated inputs, previous outputs, current
accumulator and scratch coexist. During that row only inputs can be
freed; thus the expression is also an attaining upper bound.
This gives an exact subset DP on the s_A parent rows: extend a prefix
B by one row, minimizing the maximum of the earlier peak and its
stage cost. It requires 2^s_A states and O(2^s_A*(s_A+s_L+s_R))
basic checks, ignoring bit-vector arithmetic. This is doubly exponential
in w_A, and is capped at s_A<=16 (65536 states). Larger rows use a fixed
numeric order, certified only if it attains the simple floor
max(s_L+s_R+2,s_A). The planner is separate from the evaluation
memory measure; its state space and incidence metadata are not hidden
in the row count.

For the restricted depth-first materializing family, let H_L,H_R be
minimum child peak rows and J the local join peak. The exact
recurrence over the two child orders is

    H_A=min(max(H_L,s_L+H_R,J), max(H_R,s_R+H_L,J)).

At leaves H_i=s_i+1 (one scratch). The same recursion with
J=s_L+s_R+s_A+1 gives the pinned materialized baseline with scratch.
Exact optimality here is only within this restricted serial family
and conditional on exact local orders. The actual destructive
evaluator follows the resulting plan; its measured abstract peak
agrees with the recurrence in all 79 fixtures. There is no claim
of global optimality over interleaved demand schedules.

### Uncached recursion and bounded LRU

Alternatively discard a row after its caller uses it, or retain at
most B completed rows in a least-recently-used cache, allowing
evictions of cached references while an active caller still holds
its own reference. If D is tree depth in edges, a serial recursive
evaluation has at most 2D+2 active row buffers (ancestors each hold
one accumulator and at most one child; the current tuple holds at
most both child results, accumulator and scratch). Thus the no-cache
bound is 2D+2, and LRU adds at most B. The implementation checks
these bounds on complete runs. It caps tuple evaluation work and
records unfinished runs without claiming a result.

The precise cost of eliminating all caching has a closed formula.
Every call for a row at v iterates m_v tuples and calls each child
once per tuple. Starting with one root call, the number of row
calls at v is the product of m_u over proper ancestors u. Hence

    W_no_cache = sum_v 2^(sum_(u on root-to-v path) delta_u).

The count is independent of the target, signs and generator gauge
for a fixed wire tree and chosen quotient realization. BigInt
evaluation of this formula precedes the no-cache run; completed
runs match it exactly and capped runs have predicted work above
their cap. For the 256-wire comb, predicted uncached tuple work is
approximately 2.895e76, compared with 3046 distinct tuples. The
huge value is a symbolic count for this recurrence, not an executed
experiment or a lower bound on all algorithms. The same code on
the balanced tree predicts 3794066 uncached tuples.

## 3. Experimental results

All codes are synthetic. Single-generator-omission path, complete
graph, and seeded random graph fixtures use a planted positive Z
on the omitted wire, multiplied by selected signed stabilizers.
Every nonzero stabilizer has a nonzero X label at an included
generator position, so the identity is absent and positive single Z
certifies the gadget minimum 7n+15 under the parent price. Small
random controls also apply shared local Clifford changes and signed
basis scrambles, random sites, prices and target words.
The two random-balanced fixtures are seeded graph-code examples,
not representative estimates for a random ensemble.

| Fixture | Wires | Pinned local floor (no scratch) | Pinned serial rows (+scratch) | Destructive serial rows | Last-use demand rows | Tuple work, both one-shot |
|---|---:|---:|---:|---:|---:|---:|
| path-balanced | 32 | 48 | 55 | 49 | 141 | 816 |
| path-balanced | 128 | 48 | 87 | 81 | 377 | 4720 |
| path-balanced | 256 | 48 | 103 | 97 | 543 | 10192 |
| path-comb | 32 | 12 | 13 | 11 | 46 | 358 |
| path-comb | 128 | 12 | 13 | 11 | 142 | 1510 |
| path-comb | 256 | 12 | 13 | 11 | 270 | 3046 |
| complete-balanced | 64 | 12 | 31 | 28 | 45 | 750 |
| random-balanced | 10 | 1025 | 1097 | 1027 | 81 | 1758 |
| random-balanced | 12 | 1025 | 1121 | 1032 | 189 | 2894 |

The local pinned floor is the TGB-27 necessary bound for any
full-table pinned schedule. In the 10-wire random instance, a
last-use schedule attains the same signed optimum with 81 live
rows, below the pinned floor of 1025 by 92.1%. At 12 wires,
189 rows suffice versus the same floor. Neither uses additional
tuple work. This is a direct counterexample to transferring
the pinned-table memory lower bound to row-level streaming.
Both random local-order plans have uncertified joins above the
16-parent-row cap; their destructive memory results are feasible
upper bounds. The last-use demand counts are actual verified
execution counts in the abstract row model.

The path fixtures favor the destructive materialized policy.
For the 256-wire comb it takes 11 rows, compared with a pinned
local floor of 12 before scratch (13 for the serial pinned plan),
and 3046 tuples. For its balanced tree the respective serial
reservations are 97 and 103. Demand traversal alone can increase
storage: it uses 543 rows on that balanced path. The best policy
depends on the quotient incidence geometry.

| Random graph fixture | Policy | Peak rows | Tuple work | Increase over one-shot |
|---|---|---:|---:|---:|
| 10 wires | last | 81 | 1758 | 1.000x |
| 10 wires | lru 16 | 22 | 6528 | 3.713x |
| 10 wires | lru 64 | 70 | 2347 | 1.335x |
| 10 wires | none | 10 | 9728 | 5.534x |
| 12 wires | last | 189 | 2894 | 1.000x |
| 12 wires | lru 16 | 22 | 20992 | 7.254x |
| 12 wires | lru 64 | 70 | 8430 | 2.913x |
| 12 wires | none | 10 | 23040 | 7.961x |

Some low-cache path/complete-graph runs reach the declared tuple
cap before completing; all are retained in the receipt. The
no-cache 256-wire comb was not attempted because the formula
already indicates prohibitive rework; the two one-shot policies
completed. Cache cap is a bound on retained finished rows, not
on the total active + cached peak. The 64-row LRU on the 12-wire
random fixture uses 70 total rows. All complete evaluations
produce the correct signed physical optimum. Neither measured
heap usage nor a wall-clock speedup is claimed.

## 4. Charging concurrent minimum reduction

TGB-27 assumed a collision-free correct concurrent minimum update
at no charge. Consider instead an explicit row DAG: every mandatory
candidate tuple evaluation is one unit task writing a fresh eight-slot
aggregate vector, then a binary minimum reduction combines candidates
for each output row. A tuple at an internal node requires two complete
child rows. Candidate evaluations and binary vector-min tasks are
unit tasks; every binary min consumes at most two vectors, and all
mandatory candidates participate. No shortcut or unbounded-fanin
concurrent minimum is admitted. This describes an abstract algorithmic
contract, not a lower bound for arbitrary tensor contractions or for
a special input whose optimum can be proved without evaluating every
candidate.

In this contract a row with m_v=2^delta_v candidates has m_v-1
binary min operations and binary reduction depth delta_v.
The total charged work of a one-shot evaluation is

    W = sum_v c_v
    R = sum_v (c_v-s_v) = W-sum_v s_v
    W_charged = W+R = 2W-sum_v s_v.

These counts include leaves. The candidate layer is charged separately
from the min layer, even when one input slot is empty. Every serial
evaluator in this study counts the first candidate as initialization
and each subsequent row update as one merge. This is the same number
of merges as a balanced reduction.

With unlimited processors and storage, each row at a node has the same
earliest completion time. Inductively all candidates have both
child rows ready at max(child completion times), the tuple evaluation
takes one round, and a balanced binary minimum needs delta_v more.
This is both a lower bound and an attaining schedule for the
specified full candidate/reduction DAG. Thus

    S_binary = max_root_to_leaf_path sum_v (1+delta_v).

For finite P, time is at least max(ceil(W_charged/P), S_binary).
A constructive upper schedule computes all candidate tasks at the
earliest node start, then each binary reduction level, allocating a
fresh output row per task. Each ideal round retains inputs until
the round ends; split that round into ceil(tasks/P) batches of up to
P tasks. Summing batches gives a feasible upper bound using the same
conservative peak rows as the unlimited schedule. This is not an
optimal finite-P streaming scheduler. The simulator checks row
release accounting, total tasks, dependency rounds and final root
row; the concurrent tuple kernel itself remains unimplemented.

The delta dimensions telescope over the tree:

    sum_v delta_v = k.

Indeed each internal delta is d(A)-d(L)-d(R), and leaf deltas
are d({i}). If n=2^D, the TGB-27 target of D+1 rounds forces
a perfect tree. With k>0 at least one node has delta>0, and
its root path then has strictly more than D+1 rounds in the
charged DAG. Nine-round execution on 256 wires is therefore
impossible for any nontrivial stabilizer code in this model,
even with unlimited resources. This obstruction is independent
of the tree gauge and survives row-level streaming; allowing
specialized algebraic reductions would change the contract.

| Fixture | W (tuples) | R (row mins) | Charged work | Exact unlimited span | Processors of ASAP certificate | Rows of ASAP certificate | P=16 lower | P=16 batched upper |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| path-balanced, 256 | 10192 | 5373 | 15565 | 23 | 3912 | 5928 | 973 | 979 |
| path-comb, 256 | 3046 | 1011 | 4057 | 511 | 1022 | 1030 | 511 | 574 |
| random-balanced, 10 | 1758 | 511 | 2269 | 14 | 1024 | 1536 | 142 | 146 |
| random-balanced, 12 | 2894 | 1535 | 4429 | 15 | 2048 | 3072 | 277 | 280 |

For the balanced 256-wire path this prices 5373 reductions in addition
to 10192 tuple tasks and gives span 23, versus the former free-min
ideal span of 9 rounds. The comb has span 511, versus the earlier
256-round ideal. ASAP certificates above are high-memory schedules;
the serial row peaks in section 3 must not be attached to those
parallel upper bounds. We have not optimized the tree and finite
processor/memory schedule jointly for the new DAG.

## 5. Verification and replay

311 completed streaming root comparisons with the pinned
materialized signed decoder, 70 exhaustive coset oracles,
12926 direct local signed-row cost/domain/witness checks,
1119 relation checks covering 23901 distinct tuples,
1119 affine matching-block checks, 23
exhaustive local order oracles, 73 distinct incidence plan
traces, 158 no-recomputation work checks, 79
actual destructive peak certificates, 78 uncached work
predictions, 79 delta telescope checks, and 79
priced DAG accounting checks. 322 streaming evaluations in total,
including 11 explicit tuple-cap stops. All
assertions ran in V8. The pinned TGB-24 full receipt and TGB-27
scheduler full receipt were replayed separately and matched exactly.
The first is bundled here; the second remains in the pinned parent
branch with its dependencies.

Node.js 18+ standard library. Extract the deterministic tar and run:

    sha256sum -c SHA256SUMS
    node study.cjs --verify
    node decoder.cjs > /tmp/tgb24-replay.json
    cmp /tmp/tgb24-replay.json decoder_receipt.json

The study uses a checked export anchor in the unchanged decoder
source. No GPU/QPU time. No real concurrent run, measured RAM,
separate Node CLI run, Lean proof, or production Python itinerary
integration. Applicable AGENTS.md paths returned 404 at the parent.
No external dependencies or protected data.

Next: use the affine matching blocks to optimize row-DAG pebbling
and explicit finite-P min-reduction scheduling. Compare recomputation,
in-place accumulation and a bounded-fanin implementation with
measured memory/time; seek intrinsic lower bounds that do not
assume full dense table materialization.
