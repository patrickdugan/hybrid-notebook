# TGB-32: Intrinsic coupling geometry and radical-conditioned syndrome contraction

Parent TGB-31: e3fe1327af80b4350b4dc0611a07ac3b3d3fbc38. Standalone synthetic CPU study.
The fixed-site signed scalar gadget ledger is the same as TGB-24.
This study contracts a supplied partition of the wires directly via
the intrinsic coupling relation. It develops a block quotient-tree
solver valid for all signed stabilizer codes and a generalized
syndrome solver that handles noncommuting local projections by
conditioning a symplectic radical quotient. Both call the actual
TGB-31 eight-state local solvers via checked source adapters.
Earlier compiler files are unchanged.

## 1. Intrinsic coupling relation

Let C be the isotropic binary Pauli label space of an independent
commuting signed stabilizer group, with signed lift S. Write k=dim C
and C_A for the subcode supported in wire subset A. For a partition
B_1,...,B_b put D=direct_sum C_(B_i), and define the quotient

    H = C/D -> U = direct_sum_i U_i,
    U_i = proj_(B_i) C / C_(B_i).

The map is injective: if every local projection belongs to its
supported subcode, subtract their sum, so the original word is in D.
Each coordinate projection onto U_i is surjective. Also no nonzero
word of H is supported on one block: subtract the supported words
on every other block and the remaining word belongs to C_(B_i).
Set r=dim H, rho_i=dim U_i=lambda_C(B_i), m=sum rho_i and q=m-r.
Here q is the dual rank of the coupling relation, not the physical
Pauli stabilizer dual rank.

For a block-index subset A let B_A be the union of its wires and
H_A the words supported on those block coordinates. The same
subtraction argument shows that the image of C_(B_A) is precisely
H_A, and the kernel is the direct sum of supported codes of A.
Consequently

    dim C_(B_A) = sum_(i in A) dim C_(B_i) + dim H_A.

In particular, for the original code on block unions,

    lambda_C(B_A) = lambda_H(A)
    t_C(B_L,B_R,B_O) = t_H(L,R,O)

at every ternary partition of the blocks. All the intrinsic
quotient dimensions and join exponents can be computed in H,
without constructing a sparse basis of coupling generators.
The implementation normalizes original labels with tagged
supported-subcode reducers, retaining the exact original signed
generator masks. It compresses each local image to independent
binary coordinates. The resulting normalized complement is
itself a signed commuting subcode with labels isomorphic to H.

## 2. Coupling duality and block tree synthesis

For a binary coordinate dual H^perp in U, choose any bases in the
U_i and use their ordinary nondegenerate coordinate dot pairing.
This dual is separate from the symplectic orthogonal. If d(A)
is dim H_A and d'(A) is dim (H^perp)_A, projection duality gives

    d'(A) = dim U_A - r + d(A^c).

It follows that lambda_H(A)=lambda_(H^perp)(A). At a ternary
partition,

    t_H(L,R,O)+t_(H^perp)(L,R,O)
      = lambda_H(L)+lambda_H(R)+lambda_H(O).

The injection of J into any pair of cut quotients also gives
t_H<=min(r,2q), t_(H^perp)<=min(q,2r), and lambda<=min(r,q).
For a comb, every internal join has a singleton child i, so
t_H<=q+rho_i, in addition to the preceding bound. These
statements use block coordinate dimensions; no rank-one
assumption on the blocks. The classical linear-code duality
and tree realization construction are used as in TGB-24/25;
no priority claim is made for classical code duality.

For a supplied block tree, compute the original coefficient
kernel bases of the supported subcodes at each node. Verify
the dimension identities with H at each cut and join. Then
use exactly the signed phase-shift gluing rule of TGB-24.
At a leaf B_i there are 2^rho_i quotient rows. Each positive
restricted target is solved with an actual TGB-31 local
enumeration, dual-syndrome, quotient-tree or recursive factor
plan (all eight phase/support slots). Local witnesses are
kept in original generator coordinates. The sum of additive
costs uses global prices and global wire count, including at
tree leaves. Restore the target's signed phase and apply
the residual physical charges at the root only.

If t_v is the intrinsic join exponent at internal node v,
a constructive operation bound, omitting polynomial factors
for signed linear algebra, is

    sum_i 2^rho_i T_i + sum_internal_v 2^t_v.

T_i is the work of one normalized target class in the selected
leaf solver; a maximum over classes suffices. Each join
tuple uses at most 64 phase/support slot pairs. Each leaf
cache has exactly 2^rho_i target classes per root call.
This is an exact algorithm for a given feasible tree and
local leaf plans; no favorable coupling-generator gauge is
necessary. Signed gluing uses sections internally, but the
state sizes and join counts are intrinsic for the supplied
block tree.

The planner computes the exact minimum peak (including
leaf cut dimensions), then exact minimum total internal
join tuples subject to that peak, for up to 10 blocks.
It uses the TGB-25 subset recurrences with exact BigInt
work counts: O(3^b) split checks and O(2^b) table entries
plus polynomial rank calculations. Above 10 blocks it
compares index and support-order balanced trees and combs,
and selects by peak, tuple count and depth. That search
is heuristic and can depend on block ordering and
coordinate choices; the cost of a particular tree and
the small-instance optimum value do not. There is no
claim of optimal large trees or optimal block partitions.

## 3. Generalized signed syndrome contraction via the radical

The new improvement addresses the phase obstruction that
prevents treating arbitrary noncommuting block projections
as independent commuting syndrome factors.

The symplectic pairing on U_i is well-defined. A supported
stabilizer C_(B_i) commutes with every local projection
of C, because it has no exterior support. Its label
space is therefore in the radical of the projected
space; quotienting by it preserves the alternating form.
The direct sum U inherits the sum of these local forms,
and H is isotropic in U.

Let 2s be the rank of this alternating form on U, and
R=rad(U), so dim R=m-2s. Define

    H0=H intersect R,
    j=dim H-dim H0,
    U0=direct_sum_i proj_i H0,
    q0=dim U0-dim H0.

The image of H in the nondegenerate symplectic quotient
U/R is isotropic. Hence j<=s and r<=m-s, or s<=q.
Every projected H0 label is locally in the radical, so
U0 is a subspace of R. Therefore

    q0 <= (m-2s)-(r-j) = q-2s+j,
    j+q0 <= q-2s+2j <= q.

These are intrinsic ranks of the supplied block partition
and coupling relation. In particular j+q0 can be far
smaller than q. The code finds H0 by a kernel of the
pairing signatures of H generators against the local
image bases; it needs no symplectic canonical-coordinate
algorithm. All radical and codimension inequalities
are checked. A tagged linear complement of H0 in H
gives exactly 2^j conditioning classes. The original
signed lift of each representative multiplies the target
before solving the corresponding radical subproblem.
The conditioned target can have odd phase; preserve it.

### Phase-correct syndrome contraction within a condition

Choose an independent basis of each projected radical
space proj_i H0 and lift its vectors to positive Hermitian
Paulis on B_i. These lifts commute locally, since the
vectors lie in the radical. Multiplying the selected
basis lifts defines a group homomorphism T from U0 to
signed Hermitian Pauli operators, and hence a homomorphism
on H0. The original commuting signed lift of H0 differs
from T by (-1)^chi, a linear binary character on H0.
Extend chi to U0 via a tagged linear projection pi onto
H0 from Gaussian elimination. The complementary
remainder sigma has rank q0 and kernel H0.

For a local radical label u_i, the factor uses the
positive restriction of the conditioned target,
the local lift T_i(u_i), and the phase (-1)^chi(pi(u_i)).
The local supported-subcode solver produces the full
eight-state aggregate and a witness. Include the original
section mask corresponding to pi(u_i) in that witness.
This contribution is a bookkeeping tag, not an
assertion that pi(u_i) itself is supported in B_i.

Process blocks one by one using a syndrome DP. For every
current syndrome and every choice of u_i, XOR sigma(u_i),
convolve the phase/support aggregate by the associative
TGB-30 min-plus operation, and take the minimum for each
resulting slot. When the final syndrome is zero, the
chosen u=sum_i u_i lies in H0 and sum_i pi(u_i)=u.
The accumulated signs multiply to the original character
on u, and the XOR of the section masks is its original
signed lift. Disjoint support makes all local costs
additive. Restore the conditioned target's phase and
conditioning mask. Take slotwise minima across the
2^j conditioning classes. This covers every coset
representative exactly at the level of assignment domains
and preserves a valid attaining witness in each slot.
It does not require preserving the lexicographically
smallest witness among equal-cost candidates.

Write rho_i^0=dim proj_i H0. The number of local
calls (before caching) is exactly

    L = 2^j * sum_i 2^rho_i^0.

There are at most

    A = 2^(j+q0) * sum_i 2^rho_i^0

syndrome assignments, each with at most 64 slot pairs.
All conditions share the local caches: every normalized
projected target label in U_i occurs, and no outside
class occurs. The number of actual leaf solves is
exactly 2^rho_i per block. Thus

    T <= poly(n,k,b) *
         (sum_i 2^rho_i T_i + 2^(j+q0) sum_i 2^rho_i^0).

The second exponent is at most q, and may be much smaller.
Space for the active syndrome DP consists of two layers of
at most 2^q0 rows, each containing eight slots, plus the
currently built block factors, cached local aggregates,
witness masks and preprocessing. It is not a bound on
total process RAM. The conditioning classes are processed
serially. The local solver itself has its own memory
requirements. Direct commuting syndrome contraction is
the s=j=0 special case; on Bell halves with noncommuting
local projections it is explicitly rejected, while the
generalized solver succeeds.

## 4. High-rate and noncommuting coupled codes

All structured targets below are nontrivial. For the pair
families use signed local ZZ on each pair and an X-pattern
code acting as XX on the selected pairs. Its syndrome
matrix has nonzero columns (so no supported one-pair
X word), with repeated identity columns and seeded
nonzero remaining columns. The residual coupling has
dimension b-q, all rho_i=1, and s=j=0. Plant positive Z
on one wire of every pair and multiply by a signed
stabilizer commuting with the target, then densely scramble
the signed basis. The ZI label cannot become identity
modulo span{ZZ,XX}, so at least one nonidentity per pair
is necessary. The positive-Z target attains the
minimum-support, minimum-basis-cost, positive-phase
gadget lower bound. All fixtures are all-local.

| Wires | r | q | Leaf candidate evaluations | Syndrome assignments | Peak syndrome rows | Intrinsic tree join tuples | Exact gadget score |
|---:|---:|---:|---:|---:|---:|---:|---:|
| 16 | 7 | 1 | 32 | 30 | 2 | 26 | 855 |
| 64 | 31 | 1 | 128 | 126 | 2 | 122 | 12615 |
| 256 | 127 | 1 | 512 | 510 | 2 | 506 | 197895 |
| 64 | 29 | 3 | 128 | 478 | 8 | 242 | 12615 |
| 128 | 58 | 6 | 256 | 7550 | 64 | 4562 | 49799 |
| 256 | 120 | 8 | 512 | 61950 | 256 | 36782 | 197895 |

Both solvers produce the same full signed root table at
every size. On the 256-wire rank-127 parity relation
the supplied block tree has cut width one, join exponent
two and depth seven; no sparse coupling gauge is needed.
For q=3 and q=6, the TGB-31 supplied-partition variable
gauge planner under width cap 3, join cap 7 and work
proxy cap 50000 stops, while the intrinsic solvers
complete. Those are restricted planning failures, not
intrinsic impossibility certificates. For q=8 the
256-wire rank-120 code completes in 36782 block join
tuples, or 61950 syndrome assignments. The automatic
intrinsic planner selects the former by its proxy.

### Noncommuting local projections and radical compression

Extend the even-parity pair code with an even number m_e
of singleton wires. Add an X generator acting on all
m_e singleton wires and XX on the first pair, and a
Z generator acting on all m_e singleton wires. They
commute globally; on each singleton the projected X
and Z anticommute. The supported pair codes remain
local ZZ; the pair-pattern coupling is connected to the
singleton group through the cross X generator. The
residual rank is b+1, ambient dimension b+2*m_e,
dual rank q=2*m_e-1, symplectic half-rank s=m_e,
j=2, and q0=1. The radical is the even-parity pair
coupling. Plant one Z per pair and one Z on a singleton;
the latter cannot be removed using X^m_e,Z^m_e
when m_e>=2. Every pair still requires support.
The planted positive target attains the physical
lower bound. Verify the ranks and full signed table
with both solvers, on densely scrambled bases.

| Wires | Noncommuting singleton blocks | Coupling rank | Ambient dual q | s | j+q0 | Local candidate evaluations | Syndrome assignments | Tree tuples | Exact score |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 18 | 2 | 9 | 3 | 2 | 3 | 40 | 136 | 34 | 1069 |
| 66 | 2 | 33 | 3 | 2 | 3 | 136 | 520 | 130 | 13405 |
| 258 | 2 | 129 | 3 | 2 | 3 | 520 | 2056 | 514 | 200989 |
| 24 | 8 | 9 | 15 | 8 | 3 | 64 | 184 | 58 | 1399 |
| 192 | 64 | 65 | 127 | 64 | 3 | 512 | 1528 | 506 | 75599 |
| 256 | 64 | 97 | 127 | 64 | 3 | 640 | 2040 | 636 | 150031 |

The 256-wire wide-radical example has q=127 but only
four conditional classes and two active syndrome rows
per layer. It evaluates 640 local candidates and
2040 syndrome assignments; its cache uses 448 local
target classes and the actual local call count is 1024.
The naive ambient dual enumeration would have 2^127
states, a symbolic count only. The intrinsic block
tree also handles the same relation, using 636 joins;
the auto planner selects that cheaper proxy here.
The generalized syndrome result is meaningful even
for this noncommuting projected code, and generalizes
the local-isotropy-only algorithm. No general
efficiency claim is made for dense random isotropic
stabilizer spaces.

## 5. Mixed leaves and adaptive selection

The block solver delegates local subproblems to the
unchanged TGB-31 solver family by a checked export
adapter. This uses its existing recursive planner,
not a reimplemented copy of the signed leaf arithmetic.
The 32/64/128/256-wire path fixtures with one missing
center generator use consecutive eight-wire blocks.
They contain both enum and quotient-tree leaf plans;
their intrinsic block trees have low join exponents.
Their actual costs agree with the original unblocked
wire-tree decoder. However the block strategy can
increase leaf work substantially.

A portfolio mode compares feasible block-tree and
radical-syndrome proposals including estimated leaf
costs, and a whole-code TGB-31 proposal. The proxy
adds leaf plan estimates times the number of leaf
classes, plus join/local-call counts or syndrome
assignment upper counts/local-call counts. For the
whole-code proposal use the existing TGB-31 estimate.
This is an explicitly defined heterogeneous primitive
proxy, not a calibrated time model or a globally
optimal compiler. Exact integer estimates and the
chosen minimum among the considered proposals are
recorded. On the tested path fixtures the portfolio
selects the whole-code quotient tree.

| Wires | Block join tuples | Leaf enum evaluations | Leaf tree tuples | Whole-code portfolio tree tuples | Gadget optimum |
|---:|---:|---:|---:|---:|---:|
| 32 | 18 | 1024 | 616 | 358 | 239 |
| 64 | 82 | 5120 | 616 | 742 | 463 |
| 128 | 212 | 13312 | 616 | not run | 911 |
| 256 | 468 | 29696 | 616 | 3046 | 1807 |

This negative result for fixed block contraction is retained.
The 256-wire whole-code plan uses 3046 tuples, compared
with 29696 local enumeration candidates, 616 leaf tree
tuples and 468 block joins in the block proposal.
These counts represent different primitive operations,
not a measured speedup. For two large signed Z subcodes
linked by one residual Z generator, the intrinsic
syndrome arm invokes two dual leaf solvers on both
conditional classes each. Their full root tables
agree with the block tree and whole-code portfolio.

| Wires | Residual rank | Dual leaf plans | Leaf transition attempts | Block tree joins | Gadget optimum |
|---:|---:|---:|---:|---:|---:|
| 64 | 1 | 2 | 2092 | 2 | 463 |
| 128 | 1 | 2 | 4368 | 2 | 911 |

The intrinsic-only auto mode uses an outer cost proxy
to choose tree or syndrome, with the same leaf classes.
The portfolio is separate and explicitly includes the
leaf estimates. Default caps: quotient cut width 10,
join exponent 12, radical effective exponent j+q0<=10,
and outer work proxy 2000000. Local leaf caps are the
TGB-31 default width/join/enum/dual/recursion/estimate
caps used by its adapter. These caps are not a global
work budget; polynomial preprocessing, planning and
actual signed-slot arithmetic are charged separately
only by their recorded counts, not timing. Random
24- and 32-wire dense graph fixtures hit tightened
intrinsic caps; no general infeasibility follows.
A direct commuting-only negative control rejects
the two Bell singleton blocks; the generalized
radical method solves the same instance.

## 6. Verification and replay

- 75 exhaustive full signed root tables, 40 original decoder comparisons,
  200 root signed witness slots, 3238 local projection dimensions.
- 9312 cut-duality checks, 3104 ternary dual identities,
  3622 original-code cut/join dimension checks, 134
  radical and effective-exponent checks.
- 33 exact small tree synthesis comparisons against
  6417 enumerated rooted trees; 93 exact subset-planner runs.
- 68 completed block-tree runs and 58 completed syndrome runs,
  including 29 with noncommuting local images;
  345 conditioning classes, 12269 leaf calls and
  3132 exact leaf cache cardinalities.
- 2 generator/block-order invariance pairs, 18
  structured scale fixtures, 5 portfolio comparisons,
  2 intrinsic cap stops and 2 restricted parent cap stops.
- Full pinned TGB-31 campaign independently replayed against its receipt:
  179 exhaustive signed tables, 60 parent comparisons, 7124 transports,
  338 section checks and the recursive/dual tests. Exact receipt match.

Node.js 18+ standard library. Extract the deterministic tar:

    sha256sum -c SHA256SUMS
    node study.cjs --verify
    node replay_parent.cjs

All tests executed in V8 with assertions enabled, including the signed
leaf arithmetic. Separate Node CLI execution, Lean verification, measured
wall time and RAM, a concurrent implementation and production Python
integration remain outstanding. The input block partition is supplied;
selection of a globally optimal partition, hierarchy, or cost model
remains open. AGENTS.md at the applicable pinned paths returned 404.
All fixtures are synthetic; GPU/QPU use zero; no protected data.

Next: synthesize partitions using the symplectic radical profile and
intrinsic cut-rank lower certificates. A useful target is a joint
planner that minimizes the actual heterogeneous leaf and contraction
work rather than any single width, and uses measured memory/time to
calibrate those estimates. The effective exponent j+q0 gives a new
parameter to optimize while keeping the signed instrument intact.
