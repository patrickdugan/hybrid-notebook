# TGB-26: Parallel quotient geometry

Parent TGB-25: d8f4259e7bff8219aa3d91dcb099927454fdc896. This standalone CPU study synthesizes and evaluates
trees for the exact signed-Pauli herald decoder from TGB-24. The pinned
decoder and synthesis sources are included unchanged. Their receipts were
replayed independently. No change to earlier compiler files.

## 1. Cost model

For a binary label code C on n pairs of Pauli coordinates, let k=dim C,
d(A)=dim C_A for the subspace supported entirely in wire set A. At a
rooted binary node with children L,R and outside O, set

    t = k-d(L)-d(R)-d(O).

A leaf i has exponent rank(proj_i C). Node tuple work is 2^t.
The metrics are peak exponent U (including leaves), serial internal
join tuples W=sum_internal 2^t, weighted span S=max_root_to_leaf
sum 2^t (including the leaf), and depth D in edges. Total serial
tuple work is W plus the fixed leaf total. The leaf total is independent
of tree choice, so minimizing internal work is equivalent for a fixed
code. These are explicit abstract computational metrics: one unit
per tuple, unlimited parallel execution of independent subtrees, with
the entire local join charged serially at each node. They do not
predict actual CPU seconds, available thread count or hardware latency.
Actual join costs also depend on phase/support tables, witnesses and
polynomial preprocessing; DP table sizes are not total RAM.

The classical quotient realization and local constraint dimensions are
established in Kashyap, On Minimal Tree Realizations of Linear Codes
(https://arxiv.org/abs/0711.1383), and Kashyap and Thangaraj, The
Treewidth of MDS and Reed-Muller Codes (https://arxiv.org/abs/1102.2734).
The application here is to paired Pauli coordinates and the signed
instrument of TGB-24. We make no priority claim for classical tree
realizations, min/max recurrences or Pareto dynamic programming.

## 2. Exact arbitrary-tree Pareto synthesis

For each subset A, maintain nondominated vectors (U,W,S,D) and an
attaining rooted subtree. If a split L disjoint-union R=A has local
exponent t, combine child vectors by

    U=max(t,U_L,U_R)
    W=W_L+W_R+2^t
    S=max(S_L,S_R)+2^t
    D=max(D_L,D_R)+1.

Leaf vector is (rank,0,2^rank,0). All four operations are monotone.
Replacing a dominated child by a dominating one cannot worsen any
parent objective. Every rooted binary tree is obtained by an unordered
split and a pair of subtrees; induction gives the complete Pareto
frontier. Weak dominance includes equality, so one witness per equal
vector suffices. An optional cut-width cap rejects subsets with
lambda(A)=k-d(A)-d(A^c) above the cap; the same proof holds.

The method has O(3^n) possible split checks multiplied by the product
of child frontier sizes and the cost of nondominance tests; the
frontier can grow substantially. Explicit n<=10 cap. Verified against
independent all-tree enumeration and exhaustive codeword support
counts at n<=7, and TGB-25's peak-first, work-second exact solver at
n<=10. For example, one 6-wire case has nondominated vectors
(3,26,30,5) and (3,28,20,3). All four coordinates are retained.

## 3. A path-code obstruction valid for arbitrary wire trees

For a full graph-state label code C_G={(x,Gamma*x)},
d(A)=|A|-rank(Gamma_(A,A^c)). Thus at a ternary partition t is the
sum of the three crossing ranks. Consider a graph path ordered along
the physical wires. Mark both endpoints. For the code obtained by
omitting one graph generator at m, additionally mark m and its path
neighbors, if present. There are h<=5 marks, or h=2 in the full code.

Lemma: if S is a nonempty subset excluding both path endpoints, its
crossing rank is at least min(2,|S|). A singleton has a nonzero row.
For |S|>=2 let a,b be its first and last wire. Rows a,b and outside
columns a-1,b+1 give a 2-by-2 identity submatrix, because a<b.
This argument needs no interval assumption. Cut rank is symmetric.

At any internal node whose descendant set A contains no marks, L,R
are nonempty and the outside O contains both endpoints. The full-code
cross ranks give

    t >= 2 + min(2,|L|) + min(2,|R|).

For one omission, the same bound holds exactly as above: the omitted
generator is wholly supported in O because its center and neighbors
are marked. The restriction x_m=0 reduces dim C and d(O) by one and
leaves d(L),d(R) unchanged. Thus t at that node equals its full-code
value. All other nodes may have reduced exponents; no other full-code
rank assertion is required for the lower bound.

Consequences for a subtree containing no marked wire, of height H:
under cap U=3 it has at most one leaf; under cap U=4 it has at most
two; under cap U=5 every internal split has a singleton child, so it
is a comb with at most H+1 leaves. With depth D, the union of paths
from the root to h marked leaves has at most h vertices per level.
Every such internal vertex can have at most one unmarked child,
whose remaining height is at most D-j-1 at depth j+1. Hence

    U<=3: n <= h(1+D)
    U<=4: n <= h(1+2D)
    U<=5: n <= h(1+D(D+1)/2).

These bounds hold for arbitrary, possibly noncontiguous tree
partitions and scrambled stabilizer bases. An interval comb has
peak <=3. Partition the path into contiguous blocks of size at most
ceil(sqrt(n)), make each block a comb, and combine blocks in a
prefix comb. Within a block a singleton child has rank <=1 and the
other two parts have rank <=2; outer joins have three consecutive
intervals with rank sum <=4. Peak <=5, depth O(sqrt(n)).
A balanced contiguous-interval tree has peak <=6 and depth
ceil(log2(n)). Taking subcodes cannot increase any local constraint
dimension (inclusion gives an injection on the respective quotients).
These constructions therefore apply also after the one omission.

For full or one-omission path codes with a fixed number of marks,
minimum achievable depth has orders

    cap 3 or 4: Theta(n)
    cap 5:      Theta(sqrt(n))
    cap 6:      Theta(log n).

The same orders hold for the minimum weighted span S: every node
cost is at least one, and under a fixed cap every cost is at most
2^U. This is a representation-specific work/span result, not a
runtime lower bound for all decoders.

## 4. Exact depth theorem for the full path

A sharper finite capacity bound uses the number of marked leaves.
Let M_U(h,D) bound the number of leaves in a tree of height at most D
with exactly h marks, under the relaxed unmarked-subtree constraints.
For h=0 use f_3(D)=1, f_4(D)=min(2,2^D), f_5(D)=D+1. For D=0
and h>0 only h=1 is feasible, with one leaf. For D>0 and h>0,

    M_U(h,D)=max_{a=0..h}
                (M_U(a,D-1)+M_U(h-a,D-1)),

also allowing a marked leaf when h=1. Infeasible mark counts have
value minus infinity. This recurrence follows by separating the
mark count between children. It gives a valid upper bound on n,
even when geometric constraints on actual marked positions are
stronger than the relaxation.

For h=1, induction gives M_U(1,D)=1+sum_{j=0}^{D-1} f_U(j).
For h=2, compare the splits 1+1 and 0+2. Substituting the h=1
formula shows 1+1 attains a maximum (ties allowed). For D>=1,

    M_3(2,D)=2D,
    M_4(2,D)=max(2,4(D-1)),
    M_5(2,D)=D(D-1)+2.

These capacities are attained for the full path. Root-split the
ordered path into a left endpoint interval and a right endpoint
interval. An endpoint-anchored subtree can attach an adjacent
interior block of at most f_U(H-1) leaves at height H and recurse
on the endpoint-containing remainder. Use a singleton block for
U=3, a one- or two-wire block for U=4, or a comb for U=5.
The split into three consecutive parts has t<=4, or <=3 when its
middle block is a singleton. The block split is legal by the
construction in section 3. The root split into two end intervals
has t<=2. Any smaller positive size within the capacities is
obtained by choosing smaller blocks, inductively. Consequently
for n>=2 the exact global minimum depth is

    U=3: ceil(n/2)
    U=4: 1 for n=2; otherwise ceil(n/4)+1
    U=5: ceil((1+sqrt(4n-7))/2)
    U>=6: ceil(log2 n).

Here the U=5 formula counts binary tree height in edges. These
identities apply to full path codes irrespective of sign choices
or generator gauge. For one omission, the capacity recurrence
provides lower bounds and the interval optimizer provides attaining
upper bounds, some equal but not all. Do not claim the full-path
formula for a code with an omitted generator.

## 5. A finite lower bound on the extra work of perfect depth

Let n=2^D and require height at most D. Every such binary tree with
n leaves is perfect. At depth j at most h nodes have a marked
descendant. For levels j<=D-2, every other internal node has both
children of size >=2, so t>=6. At level D-1 the unmarked pairs
have t>=4. Define

    a = sum_{j=0}^{D-2} max(0,2^j-h)
    b = max(0,2^(D-1)-h).

Then at least a nodes cost >=64, at least b distinct nodes cost
>=16, and the remaining n-1-a-b internal nodes cost >=1. Thus

    W >= 64a+16b+(n-1-a-b).

For n=256, one interior omission (h=5), a=100,b=123, giving
W>=8400 for ANY depth-8 tree. The depth-8 interval tree has W=9170.
The previous feasible comb has W=2024. Hence the perfect-depth
requirement costs at least 4.15 times that comb's internal tuples,
even allowing noncontiguous wire partitions. The bound also forces
peak >=6. The fixed leaf total in this example is 1022; including
leaf work gives total >=9422 versus the comb's 3046. For the full
256-wire path (h=2) the lower bound is 9327 and the balanced
interval tree uses 9524. This is a serial-work requirement under
a hard depth constraint, not a bound on the minimum work at an
arbitrary span.

## 6. Exact interval synthesis at scale

For a graph path with no omission or one omission, every interval
and its complement has at most two crossing entries, after retaining
the appropriate selected-generator columns. Its crossing rank is
zero for no entries, one for one entry or shared row/column, and two
otherwise. Precompute all interval subcode dimensions in O(n^2).
An interval root split at m of [l,r) uses the same t as the general
decoder. With fixed peak cap, compute minimum span, minimum depth,
and minimum serial work separately using optimal substructure.
O(n^3) splits and O(n^2) entries per optimization. Local secondary
tie-breaking only chooses feasible witnesses; the primary optimum
of each run is exact within ordered interval trees. The unrestricted
small-instance Pareto procedure is separate.

For a maximum height H and fixed peak cap, the depth-indexed
recurrence uses two children at height <=H-1 and adds 2^t to
their minimum internal work; exclude any t above the cap.
A leaf is feasible at height zero with work zero if its leaf
exponent fits the cap. This gives exact minimum interval work
under each hard depth budget in O(H n^3) work. Witness backtracking
stores O(H n^2) choices. No global work/span optimality is claimed
at large n over non-interval trees.

| Code, n | Peak cap | Global depth lower | Min interval depth | Min interval span | Work of span-minimizing witness | Its depth |
|---|---:|---:|---:|---:|---:|---:|
| Full, 256 | 3 | 128 | 128 | 1024 | 2036 | 128 |
| Full, 256 | 4 | 65 | 65 | 1024 | 2036 | 128 |
| Full, 256 | 5 | 17 | 17 | 344 | 6660 | 26 |
| Full, 256 | 6 | 8 | 8 | 264 | 7716 | 20 |
| One omission, 256 | 3 | 53 | 127 | 1014 | 2030 | 127 |
| One omission, 256 | 4 | 28 | 45 | 686 | 2686 | 86 |
| One omission, 256 | 5 | 12 | 13 | 286 | 6498 | 23 |
| One omission, 256 | 6 | 8 | 8 | 246 | 7310 | 20 |

All full-path depth bounds in the table are globally attained.
For one omission, peak caps 3,4,5 at 256 wires retain a depth gap.
The depth-8 cap-6 optimum is global from the binary leaf bound.
With one omission the minimum interval work (at any listed cap)
is 2022; this is not certified over unrestricted trees. The
previous 2024-tuple comb has span 2028, depth 255. Rerooting and
resynthesizing at peak 3 yields a 2030-tuple witness of span
1014, depth 127; peak 6 yields span 246 at work 7310, depth 20.
Minimizing weighted span is a different objective from minimizing
depth. The 256-wire depth-budget frontier for interval work is:

| Peak cap | Maximum depth | Minimum interval internal work | Witness span | Witness depth |
|---:|---:|---:|---:|---:|
| 6 | 8 | 9170 | 318 | 8 |
| 6 | 9 | 8050 | 318 | 9 |
| 6 | 10 | 7666 | 318 | 10 |
| 6 | 12 | 7186 | 350 | 12 |
| 6 | 16 | 6738 | 446 | 16 |
| 6 | 24 | 5970 | 542 | 24 |
| 5 | 8 | Infeasible | - | - |
| 5 | 12 | Infeasible | - | - |
| 5 | 16 | 6738 | 446 | 16 |
| 5 | 24 | 5970 | 542 | 24 |

The cap-5 depth-12 infeasibility is certified only for interval trees.
The universal capacity bound at that cap is depth >=12. The
cap-5 depth-8 impossibility follows also from the universal bound.
For n=64,128,256, one omitted generator, we permute the wires
randomly, star-scramble generators, recover path order via TGB-25's
canonical support graph, and run the unchanged TGB-24 signed
decoder on all four span-optimal interval witnesses. Recompute
their metrics using the generic binary rank model and actual
decoder join counts. The exact gadget optimum remains positive
single Z with cost 7n+15 under the synthetic parent prices.
No identity is in that coset because every nonzero stabilizer
has a nonzero X label on an included generator position. The
results do not require recovering a sparse generator basis before
the quotient decoder. The tested order recovery is for this
structured graph-code family, not an arbitrary graph algorithm.

## 7. Verification and replay

All calculations are synthetic and use CPU only.

- 26 exact arbitrary-tree Pareto cases, including 20 independent exhaustive frontier comparisons across 45852 rooted trees.
- 26 exact TGB-25 peak/work comparisons; constrained cut-width cases also checked.
- 232 interval/complement rank checks; 144 exact interval primary-objective checks and 216 depth-budget checks against exhaustive ordered trees.
- 17460 marker-free arbitrary partition lower-bound checks, 7332 global tree bounds, 192 capacity formulas and 508 analytic full-path depth certificates.
- 38 actual signed decoder checks, including 12 large path witnesses and 26 small cases compared with exhaustive coset search.
- Pinned TGB-25 replay: 39 exact cases, 8544 rooted trees, 40 minor checks, 39 decoder checks. Pinned TGB-24 replay: 510 brute cases and 8762 exact cells, 224 basis and 56 tree checks. Both parent receipts matched exactly in V8.

All source campaigns executed with assertions enabled in V8. Separate
Node CLI execution, Lean verification, concurrent execution and
hardware timings are outstanding. No GPU or QPU usage; earlier
compiler files unchanged. Applicable AGENTS.md paths returned 404.
The archive contains the complete source, report, receipts, both
pinned parents and a SHA-256 manifest.

Node.js 18+; in the extracted directory run

    sha256sum -c SHA256SUMS
    node study.cjs --verify
    node replay_parents.cjs

The TGB-25 source normally loads parent.cjs; replay_parents.cjs
uses its actual campaign with the bundled decoder.cjs via checked
anchors. Neither parent source is modified. All inputs are public
synthetic research fixtures. No external dependencies.

Next: turn the path tradeoff into a resource-aware scheduler,
including finite processors, live DP table storage, join-internal
parallelism and recomputation. Determine when the intrinsic
constraint-tree work/depth obstruction survives a parallel model
that allows independent tuples within a join to execute concurrently.
