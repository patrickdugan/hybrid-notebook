# TGB-30: Algebraic quotient contraction

Parent TGB-29: 6534cc380b605d501478b0f12c24db2c6238c9bc. Standalone CPU study. It evaluates the same
signed-Pauli fixed-site scalar herald objective as TGB-24, but contracts
independent supported subcodes before expanding the Cartesian products
of their candidates. It also conditions on a low-dimensional quotient
coupling the blocks. No earlier compiler files are changed. The TGB-24
decoder and pinned TGB-29 source and receipt are included unchanged.

## 1. Scope

C is the binary label space of an independent commuting signed Pauli
group on n wire-coordinate pairs. Its unique signed lift S(c) is a
group homomorphism on C, including S(0)=I. Let k=dim C, C_A the
subspace supported entirely on wire set A, d(A)=dim C_A, and
lambda(A)=k-d(A)-d(A^c). The exact task is to minimize the TGB-24
physical gadget score among Hermitian representatives P S(c) with
support entirely at a selected site.

The additive part of the gadget cost is a sum over wire labels,
using the global n and global prices, not the number of wires in
a block. The remaining charges depend on the signed-word phase
and whether support is empty. At an intermediate contraction retain
all eight slots (h,e) in Z/4 x {0,1}, where h is the phase relative
to the positive Hermitian Pauli word and e is the nonempty-support
bit. Infeasible slots are absent. A slot stores minimum additive
cost and an attaining stabilizer mask. In particular odd intermediate
phases are legal; only the final root rejects odd phase. Every
attained root slot is checked by multiplying the original signed
generators and recomputing the actual label, phase and cost.

The mandatory-candidate row DAG and its pebbling results in TGB-29
remain correct under their own contract. The contraction below is a
different exact algorithm that can skip that DAG's candidates.
No general runtime or space lower bound for arbitrary algorithms
is inferred from the old representation-specific obstruction.

## 2. Direct products and the eight-state contraction

Let B_1,...,B_b partition the wires and suppose
C = direct_sum_i C_(B_i). A stabilizer word and the positive
Pauli word of given labels factor as products over disjoint
wire sets. The phase of such a product is the sum modulo four,
support is the OR of the local supports, and additive costs sum.

Define F_i(h,e) as the minimum local additive cost at the
specified phase and support bit for block i. Combine two
tables using the finite min-plus monoid convolution

    (F star G)(h,e)
      = min_{h1+h2=h mod 4, e1 OR e2=e}
           F(h1,e1)+G(h2,e2).

The operation is associative, since all decompositions of
three or more factors use the same total phase, OR and sum.
Each fold costs at most 64 pairs of slots and preserves an
attaining witness. The witness masks are in the original
generator coordinates and combined by XOR. We do not claim
to preserve a globally smallest mask among tied witnesses;
one attaining mask for every slot suffices. Restore the
original phase of P, reject odd root phases, and add the
global gadget offsets only once. Induction gives exactly the
full signed root table, including infeasibility.

For b independent blocks of dimensions d_i this uses sum_i 2^d_i
local candidate evaluations, b constant-size folds (including
the identity accumulator), and polynomial signed-label
arithmetic. The full coset has 2^(sum_i d_i) candidates.
A balanced fold also has logarithmic fold depth in the
abstract constant-slot operation model; it is not executed
concurrently here.

The same factorization holds at every cut of any original wire
tree: C_A is the direct sum of the supported subcodes inside
A intersect B_i, so both lambda(A) and each local join exponent
are sums of the corresponding block values, allowing empty
intersections. The cut quotient and join relation are direct
products, and a conditioned signed row is the eight-state
convolution of its block rows (with its chosen section's phase
restored). Thus a large Cartesian-product row relation can be
contracted as a product of factors without materializing its
rows. The implementation computes the full root table directly,
rather than replacing individual joins inside TGB-24.
The cut dimension identities were checked at 109 nodes of
the original crossed Bell-product trees.

### Finding the finest direct product

Compute the unique binary reduced-row-echelon basis in any
fixed coordinate order, and connect all wires in the support
of each row. Include untouched wires as singleton components.
Every row is supported within one connected component, so
these components form a direct-sum partition. Conversely,
for any direct-sum wire partition, take the union of the
individual blocks' RREF bases, ordered by their pivot positions.
They are in global RREF: disjoint supports prevent pivot
conflicts or changes in any row's leading coordinate. By
uniqueness, every global RREF row lies in a block of the
partition. The support components therefore refine every
direct-sum partition. They are the unique finest direct-sum
wire partition, independent of the supplied generator basis
and of the RREF coordinate order. Local invertible Clifford
coordinates also preserve the underlying supported-subcode
partition. This argument is elementary linear algebra; no
priority claim is made for direct-sum code decomposition.

The code checks the finest property against every set
partition for the small n<=5 cases (900 partitions total),
and component invariance under generator scrambles.
Signed rows use the original group, not the unsigned RREF
basis as a source of phases.

## 3. Low-rank conditioning for connected codes

For an arbitrary partition define

    D = direct_sum_i C_(B_i),   r = dim(C/D) = k - sum_i d_i.

Choose any linear section e of C/D. Every c in C has the
unique form e(q)+sum_i a_i, with a_i in C_(B_i). For a fixed
q, set P_q=P S(e(q)). Factor its unsigned labels into positive
Hermitian block words and retain its signed phase h_q
separately. Then the signed eight-state convolution in
section 2 applies to the independent a_i choices. Shift
the result by h_q and restore e(q) in the witness mask.
Take slotwise minima over q before applying the final
phase-dependent gadget offsets.

This is exact for any partition and section. It conditions
only the residual coupling, even when C itself is connected.
The quotient dimension r is the smallest number of binary
conditioning coordinates for this fixed partition using
supported-subcode factorization, because every independent
block subspace must lie in C_(B_i). This is not a lower
bound for all possible algorithms.

### Intrinsic coset cache

The restriction of C to block B, modulo its supported
subcode, has dimension

    rho_B = dim(proj_B C / C_B)
          = k - d(B^c) - d(B)
          = lambda(B) <= r.

Here C_B is identified with its restriction to B. C/D
surjects onto this quotient. The image of all conditioned
local target labels is therefore exactly one affine
coset of this image space, with 2^rho_B labels modulo C_B.

The positive local word L at a conditioned target is
reduced by a tagged label basis of C_B to a canonical
positive representative R. There is a unique s in C_B
with the removed label, and a unique phase shift h such
that

    L = i^h R S(s),
    L S(a) = i^h R S(a+s).

The second equality uses the commuting signed group law;
h can be odd. Thus cache the signed aggregate for R,
not the raw local label L. Each use shifts its phase
slot by h and XORs its witness with s. Site feasibility,
support and costs are unchanged, since the corresponding
candidate labels are identical. This also avoids dependence
of the cache cardinality on the choice of global section.

The exact implementation evaluates every distinct canonical
local target and every local subcode word once, with

    E = sum_i 2^(d_i+lambda(B_i)) = sum_i 2^dim(proj_(B_i) C)
    F = b * 2^r
    cache rows = sum_i 2^lambda(B_i).

E counts local Pauli candidate evaluations, F counts
constant-size folds, each using at most 64 slot pairs.
The outer minima over q cost at most eight per assignment.
Hence a work upper bound is polynomial(n,k) times
(E + b*2^r), accounting for polynomial signed-label operations.
In particular E <= 2^r sum_i 2^d_i. All these cardinalities
are independent of generator gauge for a supplied partition.
The implementation's cache stores all normalized local rows
and its precomputed local stabilizer lifts; the row count
does not include actual witness bytes, label bases, signed
words, or preprocessing. No process-memory or timing claim.

A raw-label cache would instead use the rank of the chosen
section's projected labels, which can exceed lambda(B).
In the rank-three 128-wire fixture the scrambled section
has 260 raw-label candidate evaluations but the canonical
cache needs 256. All 6,562 phase/witness transports, including
646 odd shifts, were checked in the completed campaign.

## 4. Partition heuristic, caps and negative results

The finest direct partition is computed exactly. For connected
codes, the heuristic tries deleting one of up to six
highest-support RREF rows, or the top two through four rows,
under three coordinate orders. The support components of
the retained rows define candidate partitions. Recompute
maximal C_B from the original full code (kernel of projection
outside B), rather than discarding any stabilizer. Select the
least E+F estimate from the resulting distinct partitions
and the one-block partition. This is a heuristic, not an
optimal search for the best low-coupling partition.
It does not change the exactness of a completed contraction.

Explicit caps: selected r<=12, every local dimension<=14,
and E+F<=1,000,000. If the chosen partition exceeds a cap
return FACTOR_CONTRACTION_CAP. This does not certify that
every possible partition or solver exceeds the cap.
A generic 32-wire path and dense random graph codes at
32 and 64 wires all hit this cap. The path is successfully
handled by the existing quotient-tree decoder (816 tuples,
physical score 239), demonstrating that tree decoding and
rank-conditioned block contraction are complementary.
No automatic production dispatcher is implemented.

## 5. Structured nontrivial physical targets

Bell-product fixtures have b disjoint graph edges (locally
Clifford-equivalent to Bell pairs), n=2b. The crossed tree
splits all first halves from all partner halves. The previous
mandatory DAG counts are calculated symbolically by exact
integer powers of the supplied tree's dimensions; large
crossed DAGs are deliberately not executed.

The connected family has local signed ZZ on every pair
and r independent X-pattern generators, applying X to
both members of every selected pair. For r=1 the global
X acts on every wire. For r=2,3 pair types cycle through
the nonzero r-bit patterns. These independent generators
commute with all local ZZ. Each pair has d_i=1 and
lambda(B_i)=1, and the pair partition has coupling rank r.
The family with r=1 is connected, so direct product
factorization alone is insufficient. The heuristic finds
the pair partition after removing the global X row from
a canonical basis. The r=2,3 fixtures also recover the
rank-conditioned pair partition. All large auto cases
complete on star-scrambled signed generator bases.

The planted target has one positive Z per pair, on its
first wire, multiplied by a selected signed stabilizer
that commutes with it, ensuring the supplied target is
Hermitian. Its coset cannot have empty support in any pair:
ZI is outside the local Bell label group, or outside the
span of ZZ and XX for the connected family. The planted
positive-Z word attains the lower bound of one nonidentity
per pair, with the least-cost basis and positive phase.
This supplies an independent analytic gadget-cost certificate.
Both all-local and two-site cases are tested. In the two-site
case, the first halves lie at A and the partners at B;
site feasibility is imposed on the exact signed contraction.
All-local controls remove this simplifying site constraint.

| Family | n | rank r | Crossed mandatory tuples (symbolic) | Paired-tree mandatory tuples (symbolic) | Local candidates E | Folds F | Two-site gadget optimum |
|---|---:|---:|---:|---:|---:|---:|---:|
| bell | 32 | 0 | 1.288e10 | 207 | 64 | 16 | 3341 |
| bell | 64 | 0 | 5.534e19 | 415 | 128 | 32 | 12813 |
| bell | 128 | 0 | 1.020e39 | 831 | 256 | 64 | 50189 |
| bell | 256 | 0 | 3.473e77 | 1663 | 512 | 128 | 198669 |
| coupled | 32 | 1 | 395776 | 222 | 64 | 32 | 3341 |
| coupled | 64 | 1 | 2.577e10 | 446 | 128 | 64 | 12813 |
| coupled | 128 | 1 | 1.106e20 | 894 | 256 | 128 | 50189 |
| coupled | 256 | 1 | 2.041e39 | 1790 | 512 | 256 | 198669 |
| coupled | 32 | 2 | 791424 | 252 | 64 | 64 | 3341 |
| coupled | 128 | 2 | 2.213e20 | 1020 | 256 | 256 | 50189 |
| coupled | 32 | 3 | 1582464 | 280 | 64 | 128 | 3341 |
| coupled | 128 | 3 | 4.427e20 | 1144 | 256 | 512 | 50189 |

For 256 Bell-product wires, the crossed mandatory one-shot
memory lower bound is 2^128+2 dense aggregate rows in the
TGB-29 model. The factor algorithm evaluates 512 local
candidates and 128 eight-state folds, using 128 cached
local aggregate rows plus its other data structures. The
same counts of local evaluations and cached rows are observed
for the all-local nontrivial target. The connected 256-wire
rank-one family has 129 generators, so 2^129 distinct coset
representatives, yet needs only 512 local candidate evaluations
and 256 folds. Its crossed-tree mandatory one-shot row lower
bound is 2^64+2. These are constructive algebraic bypasses
of mandatory enumeration, not counterexamples to the old
fixed-DAG theorem. The new counts and old tuple counts
refer to different primitives; they do not measure runtime
speedups. The exact full-root value is produced by the
factor evaluator, not estimated by a symbolic count.

### All-local gauge and phase controls

| Family | n | r | Local candidate evals | Folds | Actual aggregate slot pairs | Cached rows | Gadget optimum |
|---|---:|---:|---:|---:|---:|---:|---:|
| bell | 64 | 0 | 128 | 32 | 372 | 32 | 12615 |
| bell | 256 | 0 | 512 | 128 | 1524 | 128 | 197895 |
| coupled | 64 | 1 | 128 | 64 | 168 | 64 | 12615 |
| coupled | 256 | 1 | 512 | 256 | 680 | 256 | 197895 |
| coupled | 128 | 3 | 256 | 512 | 1360 | 128 | 49799 |

Each row above is replayed with its original and scrambled
signed basis; full eight-state cost tables, candidate
counts and fold counts match. The all-local Bell 256
fixture retains four finite root phase slots, including
two odd phases, and 128 nonidentity wires at its optimum.
For the all-local connected rank-one 256 fixture there are
two finite even-phase slots. The all-local rank-three
128 fixture retains both odd phases. The signed optimum
therefore survives genuine optimization over the local
factors even when site feasibility does not determine it.

## 6. Verification

- 174 exhaustive full-coset signed-root-table comparisons
  (including odd and empty-support states), 91 exact
  TGB-24 optimum comparisons.
- 84 direct component invariance controls,
  900 exhaustive partitions, 1837
  partition kernel/complement/rank checks, 109
  direct-product tree cut checks.
- 214 exact E/F count and 214
  canonical cache cardinality checks, 184 attaining root
  state checks, 6562 signed transports,
  646 odd shifts, 54 odd root states.
- 15 large structured cases, 10
  additional all-local evaluations across 5
  gauge pairs, 3 explicit capped negative controls,
  1 parent tree fallback control.
- Full pinned TGB-29 campaign replay matched its receipt:
  748 relations, 7042 biclique components, 579 complete
  schedule traces, 196 signed replays and the nontrivial
  recomputation separation.

All campaigns ran in V8 with assertions enabled. This is
synthetic CPU research; no GPU or QPU usage. Separate Node CLI
replay, Lean verification, production Python compiler integration,
measured RAM and actual parallel execution remain outstanding.
Applicable AGENTS.md paths returned 404 at the pinned parent.
No outside dependencies or protected data.

## Replay

Node.js 18+ standard library; extract deterministic tar:

    sha256sum -c SHA256SUMS
    node study.cjs --verify
    node replay_parent.cjs

The decoder and parent code are loaded with checked export
anchors, without modifying their bytes. The receipt includes
full cost tables and witnesses for large runs, all negative
controls and symbolic mandatory DAG counts.

Next: recursively condition small separators inside connected
blocks, use tree decoding as a leaf oracle with all eight
signed phase/support states, and optimize the coupling
variables themselves by a factor graph rather than enumerating
all 2^r assignments. Seek an adaptive rank/width contraction
algorithm with certificates and compare it to the primal and
intrinsic quotient decoders under the same actual cost ledger.
