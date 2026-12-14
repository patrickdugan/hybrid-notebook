# TGB-31: Recursive rank-width contraction

Parent TGB-30: f0a33df60ac9fb1e51b9cae868a8e07dac362760. Standalone synthetic CPU study.
The exact signed-Pauli fixed-site scalar gadget objective is unchanged.
This implementation recursively selects a primal enumeration leaf,
a signed dual-syndrome leaf, an intrinsic quotient-tree leaf, or
a block contraction with bounded-width elimination of the residual
coupling variables. The original TGB-24 decoder and TGB-30 factor
campaign and receipt are included byte-for-byte. Earlier compiler
files remain unchanged.

## 1. Phase-local coupling factors

Let C be the binary label space of an independent commuting signed
Pauli group, with signed lift S. For a partition into wire blocks
B_i, put D=direct_sum_i C_(B_i) and r=dim(C/D). Choose independent
section generators g_j of C/D, lifted to the original signed group.
Every stabilizer is uniquely a product of a selected section word
and a product of independently chosen supported subcode words.
Let a_j be the binary section-selection coordinates, in a fixed order.

For each generator and block, reduce its projected label modulo
C_(B_i), using a tagged linear reduction. Multiplying the generator
by the corresponding supported signed stabilizers gives a section
representative whose label is zero on block i exactly when its
projection in proj_(B_i) C / C_(B_i) is zero. These changes preserve
the quotient basis. We check its full signed lift and rank.
Let I_i contain the section indices with nonzero normalized
projection on B_i.

Write P_B^+ and g_(j,B)^+ for the positive Hermitian Pauli words
of the restrictions of the target and normalized section generator
labels. Define the local target for an assignment on I_i by the
ORDERED product

    L_i(a) = P_(B_i)^+ prod_(j in I_i, increasing) (g_(j,B_i)^+)^a_j.

This product can have odd phase, because the block restrictions
of globally commuting generators need not commute locally.
Use all eight phase/support slots (h,e), with h in Z/4 and e
the support-nonempty bit. No local Hermiticity filter is allowed.
If h(P) and h(g_j) are the phases relative to their positive words,
then tensor-product multiplication gives the exact identity

    P prod_j g_j^a_j
      = i^(h(P)+sum_j a_j*h(g_j)) prod_i L_i(a).

This follows by multiplying the tensor factors in their original
generator order; no exchange of noncommuting local restrictions
is required. Consequently all cross-variable phase effects live
in the local block factors, plus unary sign factors. The unary
factor for a_j=1 also contributes the original stabilizer mask
of g_j to the global witness. The constant target phase can be
handled by the target-transport rule. The code uses that rule
at the root, so each uncached call starts from a positive target.

Local cost is additive across disjoint supports, with the original
global wire count and price vector. Only at the final root do we
reject odd phases and apply the physical gadget offsets.
The entire root cost table, including odd and empty-support slots,
is preserved. Each surviving slot has an actual attaining signed
mask; minimum mask among tied optimum witnesses is not required.

## 2. Exact elimination of coupling assignments

For two eight-state cost tables, define star convolution:

    (F star G)(h,e) =
       min_(h1+h2=h mod 4, e1 OR e2=e) F(h1,e1)+G(h2,e2).

The combination is associative and commutative on costs, and
distributes over slotwise minimum. The witness operation is XOR.
Finite witnesses of equal cost can be chosen arbitrarily.
Distributivity follows by taking the minimum over the joint
finite choices of slot and assignment in either order.

Build one factor over I_i by evaluating the signed local subproblem
for each local assignment. Add the unary section-phase and witness
factors. For a variable a_j, take all factors containing it, convolve
their tables at every assignment to their union scope, then take
slotwise minimum over a_j to produce a factor on the remaining
scope. Induction on eliminated variables proves that every factor
is the exact partial minimum of its eliminated original factors.
Convolution of the remaining constants gives the full optimum.
This is ordinary bucket elimination over a finite aggregate
min-plus algebra; no priority claim for bucket elimination or
direct-product decomposition is made.

Construct a primal interaction graph on the r section variables,
with a clique for each scope I_i. For a supplied elimination order
let w be its induced width. Each initial scope has at most w+1
variables; every bucket union has at most w+1. The work for
forming tables is exactly sum_i 2^|I_i| local calls (before
caching), and the number of enumerated elimination assignments is
sum_j 2^u_j, where u_j is the size of the actual bucket union.
The latter is at most r*2^(w+1).
Each convolution examines at most 64 slot pairs; the number
of factors per bucket is polynomial in b+r.

For a fixed partition and gauge, the quotient projection rank of
block B_i is rho_i=dim(proj_(B_i) C)-dim C_(B_i).
Across all local assignments for one target, there are exactly
2^rho_i normalized local coset labels. The TGB-30 tagged phase
transport works for odd as well as even local targets:
if L=i^h R S(s) with canonical positive R, then
L S(a)=i^h R S(s+a). Shift each cached phase by h and XOR
its mask by s. This leaves labels, support and costs unchanged.
At a recursive node use the same normalization relative to
its own supported code. Repeated target classes share cache entries.
For each child the receipt checks that the number of cached
target classes is at most the parent cache size times 2^rho_i.

A useful upper bound for one normalized target at node v is

    T(v) <= sum_i 2^rho_i T(child_i)
              + poly(n,k,b,r) * 2^(w_v+1),

where T includes the chosen local solver and the polynomial factors
cover basis arithmetic, witness operations, factor count and table
folds. This bound is constructive for the selected hierarchy and
section gauge. It is not a complexity lower bound, an optimal
hierarchy theorem, or a polynomial preprocessing guarantee with
an unrestricted partition search. Cache reuse between parent calls
can improve on the sum bound.

## 3. Signed dual-syndrome leaf

This leaf applies to a supported stabilizer code with only Z labels,
including negative generators, of rank d on m wires. The dual rank
is q=m-d. Let H be any full-rank syndrome map for its Z label space.
The signed stabilizer lift on Z labels is (-1)^chi(c) Z^c, where
chi is a linear binary character on the code. A tagged linear
projection onto the code extends chi to all Z vectors.
The implementation obtains both the syndrome columns and the
tagged supported lifts by reducing coordinate unit vectors.

For a normalized target R=i^r X^x Z^z0, the X label is fixed.
The attainable Z vectors satisfy H z=H z0. The canonical phase
of R S(z+z0) is r+2 chi(z+z0), and its signed-word phase is
that exponent minus the number of Y labels. Using the extended
linear character, this is

    r-2 chi(z0) + sum_i (2 chi(e_i)-x_i)*z_i (mod 4).

Process one wire at a time. State is syndrome, phase and
nonempty-support bit. Try z_i=0,1, update the syndrome with
the ith syndrome column, phase with the above local contribution,
support by OR, and additive cost by the selected wire label.
Reject a label violating the selected site's support restriction.
Keep minimum cost and the XOR of tagged supported lifts.
At the target syndrome, restore the constant phase and XOR
the tagged lift of z0. Since z+z0 belongs to the code, this
is an exact attaining original stabilizer mask. The leaf
returns all eight states, not just the positive Z optimum.
The construction works for arbitrary X/Y/Z target labels.

Time is O(m*2^q) state transitions up to a constant of 16 for
the eight states and two choices, plus polynomial bit operations.
Storage is O(2^q) aggregate states using two adjacent layers
and witness masks. The reported peak state count is the number
in a single completed layer, not the simultaneous storage of
both layers or measured RAM. The implementation is tested
against exhaustive full signed tables on 64 small signed Z codes
with arbitrary Pauli targets, random sites and prices.

## 4. Adaptive hierarchy and gauge recovery

Enumeration is considered for small local rank. The quotient-tree
leaf tries a balanced tree and a comb along a support-graph wire
ordering. Its estimated work is the actual mandatory tuple count
of the selected tree. A checked in-memory source adapter exposes
the original TGB-24 root aggregate before it rejects odd phases
and applies its root offsets. Subcode generators are compressed
to local wire coordinates and witness masks are lifted back.
To preserve the global additive ledger, use local price
[global_work,0,global_n*global_volume+global_latency,0,0].
The parent source bytes remain unchanged. This adapter is a
prototype integration rather than a production public API.

For factor partitions, propose the direct components of the
canonical supported RREF rows, components after retaining rows
of support size at most 1,2,4,8, and contiguous blocks in
support order. At most the two most promising rough partition
estimates are recursively evaluated. A supplied hierarchy is
also accepted for controlled tests. Every child subcode is
recomputed by a kernel of the original parent subcode's
projection outside the block. No stabilizer is discarded from
the physical optimization.

For each proposed partition, recover candidate quotient bases
from input generators, canonical RREF combinations, differences
of consecutive canonical rows, and subcodes on neighboring
block unions (all block pairs when at most 16 blocks).
Strip the supported local labels and keep an independent
normalized complement. Try input order, support-sorted order
and neighbor-first order. Choose the lowest estimated factor
construction/elimination count using min-degree elimination.
The exact solver requires only a valid section and order;
the search is heuristic. It does not certify optimal width.

The adaptive proxy includes estimated leaf operations times
the number of distinct child cosets, block table assignments,
unary entries and elimination assignments. For the dual
leaf the proxy is m*2^q, not the full slot transition count.
For the tree leaf it is the tuple count, not the complete
phase-combination work. These metrics are different primitives
and the proxy does not include wall time, polynomial basis
preparation, or all intermediate memory. Actual enum candidates,
tree tuples, dual transitions, block/elimination assignments,
slot pairs and cache rows are separately recorded in receipt.json.

Default planning limits: local enumeration rank 10, factor
induced width 10, quotient state width 10, quotient join
exponent 12, dual rank 12, recursion depth 5, estimated
work proxy 2,000,000. The limits constrain the selected
planning family; HYBRID_CAP is a cap stop, not an impossibility
certificate or a measured runtime limit. The explicitly
supplied hierarchy option is used for recursive controls.

## 5. High coupling rank with small elimination width

Each of b disjoint pairs has a signed ZZ generator.
Add b-1 independent X-pattern generators, one acting as XX
on each of two neighboring pairs. The X-pattern code is the
even-parity subspace of F2^b. The pair-supported rank is one
per pair, residual coupling rank is r=b-1, and each pair sees
one or two neighboring coupling variables. The interaction
graph is a path with width one in the neighboring-pair
section gauge. Other gauges can be much wider.

Use an all-local target with positive Z on one wire of every
pair, multiplied by a stabilizer. This is Hermitian because
every coupling generator acts on an even number of pairs.
A codeword on any pair has label in span{ZZ,XX}; the ZI
target on that pair cannot become identity. At least one
nonidentity is necessary per pair. The planted positive Z
word attains the cheapest such gadget, a mathematical
certificate of the optimum. It is not an identity or
site-feasibility shortcut.

| Wires | Coupling rank | TGB-30 outer assignments (symbolic) | Auto method | Width | Local candidates | Factor assignments | Elimination assignments | Gadget score |
|---:|---:|---:|---|---:|---:|---:|---:|---:|
| 8 | 3 | 8 | tree | 4 | 0 | 0 | 0 | 239 |
| 16 | 7 | 128 | factor | 1 | 32 | 28 | 26 | 855 |
| 32 | 15 | 32768 | factor | 1 | 64 | 60 | 58 | 3239 |
| 64 | 31 | 2147483648 | factor | 1 | 128 | 124 | 122 | 12615 |
| 128 | 63 | 9223372036854775808 | factor | 1 | 256 | 252 | 250 | 49799 |
| 256 | 127 | 170141183460469231731687303715884105728 | factor | 1 | 512 | 508 | 506 | 197895 |

The supplied-pair arm attains width one at every size,
including 8 wires. The auto planner chooses the quotient
tree at 8 wires because its small-rank policy does not
propose a factor partition there. At 256 wires it chooses
128 pairs, residual rank 127, and width 1 automatically.
It evaluates 512 local candidates, 508 block-factor
assignments, 506 elimination assignments and 2706 slot
pairs. The TGB-30 outer loop would have 2^127 assignments
and b*2^127 folds for this partition. Those former counts
are symbolic, not executed or timing measurements.
The optimum of 197895 is independently certified by the
support argument. The full root table is verified under
both the supplied and automatic partition.

Dense random generator additions and a wire permutation on
the 32-wire fixture recover the same width and full root
table. A separate 64-wire dense-basis control with width cap
3 is blocked when supported-union section recovery is
disabled, and succeeds at width one with recovery enabled.
The cap stop concerns the tested gauge search only.

### Triple-overlap coupling scopes

A second family has r private pairs and r check pairs on a
ring. Coupling generator j acts as XX on its private pair
and on three check pairs, so each check sees three variables.
Private pairs make the coupling generators independent.
There is no one-pair X codeword in their span. The planted
one-Z-per-pair target gives the same analytic cost lower
bound. Use dense signed generator scrambles.

| Wires | Coupling rank | Recovered width | Local candidates | Elimination assignments | Gadget score |
|---:|---:|---:|---:|---:|---:|
| 16 | 4 | 2 | 32 | 22 | 855 |
| 32 | 8 | 4 | 64 | 126 | 3239 |
| 64 | 16 | 5 | 128 | 478 | 12615 |
| 128 | 32 | 5 | 256 | 1246 | 49799 |

Both supplied and automatic partitions complete. The
recovered widths are upper certificates, not optimal width
claims. The smallest case is also checked by full coset
enumeration; the first two by the old TGB-30 conditioning
algorithm.

## 6. Recursive and mixed-leaf controls

To force a genuine multilevel test, take two connected
even-X pair-chain components and condition on their union
partition. In one arm add an X generator acting on one pair
of each component; the root now has residual rank one
and both children retain their own high-rank couplings.
The specified hierarchy solves both conditional targets
of each child. The auto planner can flatten these
particular codes into one level, which is cheaper by its
proxy. We make no claim that the auto search discovers
optimal deep hierarchies.

For a mixed quotient-tree test take two path subcodes,
each missing a center generator, and add the product of
the two missing generators as the root coupling. Both
conditional classes of each path block are evaluated by
the parent tree leaf. The all-eight-state adapter retains
odd block phases and the global ledger. For the mixed
dual-leaf test take two signed Z codes of dual rank two
and add a Z word crossing both blocks with nonzero
syndrome in each. Both conditional classes of each
block are evaluated by the signed dual leaf. Both
mixed families are checked against the original
uncontracted quotient decoder.

| Supplied hierarchy | Wires | Root rank | Depth | Factor nodes | Tree leaves | Dual leaves | Actual enum candidates | Tree tuples | Dual transitions | Gadget score |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| two-connected-components | 32 | 0 | 2 | 3 | 0 | 0 | 64 | 0 | 0 | 3239 |
| two-connected-components | 96 | 0 | 2 | 3 | 0 | 0 | 192 | 0 | 0 | 28135 |
| two-connected-components | 192 | 0 | 2 | 3 | 0 | 0 | 384 | 0 | 0 | 111559 |
| connected-two-level | 32 | 1 | 2 | 3 | 0 | 0 | 64 | 0 | 0 | 3239 |
| connected-two-level | 96 | 1 | 2 | 3 | 0 | 0 | 192 | 0 | 0 | 28135 |
| connected-two-level | 192 | 1 | 2 | 3 | 0 | 0 | 384 | 0 | 0 | 111559 |
| conditioned-tree-leaves | 32 | 1 | 1 | 1 | 2 | 0 | 0 | 664 | 0 | 439 |
| conditioned-tree-leaves | 64 | 1 | 1 | 1 | 2 | 0 | 0 | 1432 | 0 | 855 |
| conditioned-dual-leaves | 32 | 1 | 1 | 1 | 0 | 2 | 0 | 0 | 944 | 239 |
| conditioned-dual-leaves | 64 | 1 | 1 | 1 | 0 | 2 | 0 | 0 | 2108 | 463 |

## 7. Large signed dual codes

Generate a binary syndrome matrix of full row rank q,
with the first q columns an identity and the remainder
seeded random. Use its kernel as the Z code and attach a
linear sign character, then densely scramble signed
generators. Plant a positive single Z on the first wire:
its syndrome is nonzero, so weight zero is impossible.
All cases select the dual leaf automatically.

| Wires | Stabilizer rank | Dual rank | Actual transitions | Peak states in one layer | Gadget score |
|---:|---:|---:|---:|---:|---:|
| 64 | 61 | 3 | 2038 | 17 | 463 |
| 128 | 122 | 6 | 31216 | 129 | 911 |
| 256 | 248 | 8 | 254442 | 513 | 1807 |

The 256-wire case has 2^248 coset representatives.
The signed syndrome decoder completes using 254442
transition attempts and 513 states in its largest
individual layer. The automatic and forced dual
arms give identical full root cost tables.

## 8. Verification, limitations and replay

The test suite includes 179 exhaustive full signed
root-table comparisons (including 64 direct dual
oracle cases), 60 original quotient decoder comparisons,
4 old TGB-30 factor comparisons, 234
attaining root slot checks, 7124 signed transports
including 3445 odd transports, 4093
intrinsic projection scope checks, 338 section
rank/width construction checks and 1603 recursive
cache-bound checks. There are 6 completed
depth-two hierarchy runs, 4 triple-overlap
controls and 2 mixed dual-leaf controls.
Three explicit cap stops are retained: two dense random graph-code
instances at 24 and 32 wires under tightened planning caps, and
the dense-gauge recovery-disabled case. No cap stop proves general
infeasibility.

The full TGB-30 campaign independently replayed against its
pinned receipt, including 174 exhaustive signed-root comparisons,
91 original decoder comparisons, 6562 phase transports and
214 exact operation-count checks. All executed campaigns ran
in the V8 tool environment with assertions enabled. No GPU/QPU
use, measured wall time, measured process RAM, actual concurrency,
Lean proof or separate Node CLI run. The exactness proofs are
conventional algebraic arguments supported by the executable
checks. The source adapter, planning heuristic and proxy require
production integration and independent profiling. Applicable
AGENTS.md paths returned 404 at the pinned parent. All data are
public synthetic fixtures.

Node.js 18+ standard library. Extract the deterministic tar:

    sha256sum -c SHA256SUMS
    node study.cjs --verify
    node replay_parent.cjs

Next: exploit the coupling maps themselves as binary linear
relations, reducing factor scope dependence to projection ranks
and finding certified sparse gauges or variable-space tree
decompositions. Develop a portable library API for the eight-state
signed leaf oracles and benchmark the adaptive planner with
measured memory and time.
