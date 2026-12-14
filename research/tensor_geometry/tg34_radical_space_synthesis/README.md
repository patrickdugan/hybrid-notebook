# TGB-34: Radical-space synthesis and projection-twin certificates

Parent TGB-33: 4593cdb1c2561893780b243e76f7668d0394380d. This synthetic CPU study develops
a fixed-radical-space exact partition algorithm and a global partition
optimality certificate for a family of high-rank stabilizer codes.
It reuses the exact TGB-32 signed decoder and TGB-33 rank profiler.
All five parent source files are included byte-for-byte.
No earlier compiler files are changed.

TGB-33 has already completed 44 exact searches for each of its
enumerative and fixed mixed-menu objectives through ten wires,
52911 independently enumerated partitions, 88 full signed root-table
comparisons and 12 large structured cases. Its 256-wire wide-radical
example improved the enumerative partition proxy from 2688 to 776.
The present theorem certifies that the latter value is globally
optimal for that family. The full pinned parent campaign was replayed
against its exact committed receipt before this handoff.

## 1. Fixed radical row space and signature kernel

Use the notation of TGB-33. The binary isotropic label code C has
dimension k on n wires. V_B <= C* is the span of the projected X,Z
coordinate functionals on B. The supported-code dimension is
d_B=k-dim V_(B^c), and p_B=dim V_B. Let Omega_B be the pullback
of the Pauli alternating form to C and W_B=im Omega_B in C*.
For a partition P, the radical row space is J(P)=sum_B W_B.
Let J be a prescribed subspace of C*, with dimension j.

Fix J. Define the linear signature map

    sigma_J: F2^n -> Hom(C,C*/J),
    sigma_J(1_B) = Omega_B mod J.

Because Omega_B=sum_(i in B) Omega_i, its kernel G_J consists
exactly of subsets B satisfying W_B <= J. Write g=dim G_J.
Global isotropy gives the all-wire mask in G_J. The code computes
the signature of each coordinate by reducing the rows of its
local alternating form modulo J, then concatenating these
coordinate vectors as a binary column. Gaussian elimination gives
a basis of G_J. This is polynomial in n,k, with no enumeration
over the 2^k stabilizers.

Every block of a partition with J(P)=J lies in G_J. Unions and
relative complements of disjoint blocks also lie there. In
addition J <= V_(B^c) is necessary for each block of such a
partition: every supported word in C_B commutes locally with
the entire projected code on every block. Thus C_B is contained
in ann(J), and ann(C_B)=V_(B^c). Test this condition on each
candidate B. It is a necessary pruning test; the final equality
J(P)=J is still enforced explicitly.

For admissible blocks define

    u_B = dim(V_B+J)-j,
    rho_B^0 = u_B-d_B,
    E_B = 2^p_B,
    G_B = 2^rho_B^0.

For the TGB-33 mixed objective replace E_B by its fixed menu
cost 2^(p_B-d_B)*T_B (enumeration, index-balanced tree, index
comb or signed Z dual proxy). Let T=sum_B u_B,
E=sum_B E_B and G=sum_B G_B. Then, for an exact-J partition,

    e=j+q0=T-k+2j,
    F_J=E+2^(T-k+2j)*G.

This is exactly the prior objective, including the mixed
alternative when the corresponding E_B is used. No cost
monotonicity in J or in the number of blocks is assumed.

## 2. Exact signature-kernel dynamic programming

Enumerate the 2^g kernel masks, not the 2^n arbitrary masks.
For each nonempty remaining support A in G_J, let a be its
least wire. Consider every admissible B subset A containing a,
and recurse on A minus B. Store, for each A, accumulated
row-space span S<=J, and accumulated integer T=sum u_B, the
Pareto frontier of additive (E,G), with attaining partitions.
Initialize the empty mask with S=0,T=0,E=G=0. Extend by

    (S,T,E,G) -> (S+W_B, T+u_B, E+E_B, G+G_B).

At fixed (A,S,T), componentwise dominance in (E,G) is safe:
any continuation adds the same nonnegative leaf and radical
costs, and the final exponential multiplier depends only on
the final T and fixed J. Every unordered partition has exactly
one least-wire recursion. At full support, retain only S=J;
evaluate F_J on its nondominated entries and choose a minimum.
Induction proves exactness and, upon complete search, infeasibility
when the final frontier is empty. Returned partitions are
recomputed by the original TGB-33 profile to verify J, e, E,
and the objective. Tie witnesses need not be unique.

The search has at most 2^g support masks, at most 4^g pairs
of masks before disjoint-support tests, and at most 2^(O(j^2))
possible spans S (Gaussian binomial count). T<=2n; with Pmax
the largest Pareto frontier, a conservative search bound is
poly(n,k)*4^g*2^(O(j^2))*Pmax^2, plus polynomial rank work
for each of up to 2^g candidate masks. This is a parameterized
bound with an output-sensitive frontier factor, not a guarantee
of fixed-parameter tractability solely in g+j. The implementation
caps j<=4, g<=14, retained insertions at 250000 and transitions
at 3000000, checking the last two at support boundaries. The
subspace coordinates use a bitset of vectors in J, so storage
for each span identifier is O(2^j). A cap stop is not a proof
of infeasibility.

There is also a useful exact coarse-graining: wires with the
same coordinate functional on G_J belong to the same block
in every admissible partition. In a basis of G_J, compare the
g-bit columns across wires. These atoms number at most 2^g-1
because the all-wire mask is in the kernel and none of the
coordinate functionals is zero. Enumerating partitions of
the atoms and rejecting those with wrong J provides an
independent search oracle. It is capped at nine atoms in the
study. The main DP does not need to enumerate atom partitions.

To search over all J of rank <=c, first generate all distinct
W_B of rank <=c for nonempty B, then close under span sum
while discarding sums of rank >c. Every realizable J of rank
<=c appears: it is the sum of the W_B of its blocks, and
all intermediate sums remain below its rank. Unrealizable
spaces may also appear and are rejected by the exact DP.
This candidate-generation method uses all 2^n subsets and
can produce exponentially many spaces; it is tested only
through seven wires at c=2 or 3. It does not provide a
general efficient search over J at large n.

## 3. Exact fixed-space results beyond ten wires

For a full graph-state code, write c=(x,Gamma*x).
The matrix of Omega_B in the x coordinates has nonzero
entries exactly at the graph edges crossing B,B^c: each edge
contributes one symmetric alternating pair if just one
endpoint lies in B. Thus Omega_B=0 iff B is a union of
connected graph components. For J=0, the signature kernel
has one bit per connected component, independent of their
number of wires. A connected graph state has g=1 and only
one possible block. A disconnected graph state with h
components has g=h; if every component has at least two wires, its direct-component
partition uniquely minimizes the enumerative proxy: combining
independent blocks replaces 2^a+1 and 2^b+1 by 2^(a+b)+1,
which is strictly larger for a,b>=1 except a=b=1. If there
are singleton components, pair as many of those as possible;
merging two rank-one components saves one unit, and every
other merge increases F. All tested disconnected path components
have size at least two. These statements concern full graph
states and the enumerative proxy at J=0.

For nonzero prescribed J, use a partition into one or two
separated singleton cuts and the remaining path wires, then
compute J from that partition. Synthesis is free to repartition
the wires as long as its final row space equals J. In these
large cases, the fixed-space algorithm and the independent
atom oracle agree. The mixed objective is also invariant
under the tested local Clifford and generator basis changes.

| Code | Wires | j | Kernel nullity g | Candidate masks | DP states | Transitions | Exact fixed-J mixed proxy |
|---|---:|---:|---:|---:|---:|---:|---:|
| path | 32 | 0 | 1 | 1 | 2 | 1 | 373 |
| path | 128 | 0 | 1 | 1 | 2 | 1 | 1525 |
| path | 256 | 0 | 1 | 1 | 2 | 1 | 3061 |
| random | 64 | 0 | 1 | 1 | 2 | 1 | 16909515400900422565 |
| components | 48 | 0 | 6 | 63 | 64 | 610 | 510 |
| components | 96 | 0 | 8 | 255 | 256 | 7363 | 1064 |
| prescribed-nonzero-J | 32 | 2 | 2 | 3 | 4 | 3 | 1428 |
| prescribed-nonzero-J | 128 | 4 | 3 | 7 | 8 | 9 | 23824 |
| prescribed-nonzero-J | 256 | 4 | 3 | 7 | 8 | 9 | 48368 |

For the 256-wire connected path at J=0 only two support
states (empty and full) are needed; for the prescribed
rank-four J case only eight states and nine transitions
are needed. The latter also has exactly three signature
atoms and two feasible atom partitions. The exact fixed-J
enumerative proxy is large (2^256+1 for the zero-space case);
the mixed leaf menu uses the index comb and gives 3061.
The actual parent whole-code portfolio runs the signed
decoder in 3060 tuples. The rank-four fixed-J mixed proxy
48368 is greater; the portfolio independently chooses the
whole-code solver for physical execution. It is important
to separate the constrained partition optimum from
the final selected physical solver. The whole-code fallback
does not implement the selected J partition.

The 96-wire instance with eight independent 12-wire path
components have g=8 and exact J=0 enumerative proxy 32776.
The mixed proxy is 1064, with 1056 actual leaf tree tuples
in the parent block-tree solver. The 48-wire six-component
case was additionally checked against all 203 atom partitions.
The 64-wire dense graph result concerns the exact one-block
J=0 constraint only; its expensive mixed proxy was computed
symbolically and its signed decoder was not run.

## 4. Global optimum theorem for even projection-twin classes

Define projection twins by equality of their two-dimensional
spaces V_i <= C*. Assume every wire has dim V_i=2 and every
distinct projection-twin class has even cardinality. Let there
be h classes, with two basis functionals chosen for each.
On any two-dimensional binary space there is exactly one
nonzero alternating bivector. Thus all single-wire forms in
a twin class agree, independently of the chosen local X,Z
coordinates. Their sum vanishes on the whole even-sized class.

Consider the following two cases.

### Independent classes

The 2h group basis functionals are independent (k=2h).
If block B touches t_B classes then p_B=2*t_B. Any
partition therefore satisfies

    F >= sum_B (4^t_B+1) >= 5*sum_B t_B >= 5h.

The class partition attains this bound: J=0, q=0,
d_B=p_B=2, and each radical row count is one.
Equality forces each block to touch just one class and
each class to be touched once. Thus the class partition
is the unique global minimizer of F.

### One full-support dependency

Assume h>=3, k=2h-1, and there is exactly one linear
dependency among the 2h group basis functionals, involving
a nonzero direction in every class. This condition is
basis-invariant. Every proper subcollection of classes
is independent, so p_B=2*t_B when t_B<h and p_B=k
when t_B=h.

We prove a global result over ALL wire partitions,
including those splitting the classes. Suppose a partition
splits at least one class. Form a new class-respecting
partition by assigning each class in full to one of the
old blocks touching it, and discard empty blocks.
Every new block touches a subset of the old block's
classes. The sum E of 2^p_B strictly decreases: at least
one block loses a class or disappears, and p_B strictly
increases with the number of touched classes even at t=h.
Let b and b'<=b be the numbers of blocks before and after.

If the original J is nonzero, j>=2 because some alternating
Omega_B has nonzero even rank. Then e>=j>=2. If J=0,
e=q=sum_B p_B-k. A split class increases the total number
of touched classes above h. If no block touches every
class, q>=3. If one block touches all h, at least one
other nonempty block has p>=2, so q>=2. In either case
the original A=2^e sum 2^rho0_B is at least 4b.

Every class-respecting partition has J=0. If b'>1, all
blocks touch proper subcollections, q=1 and rho0_B=1:
d_B=k-p_(B^c)=2*t_B-1. Thus A'=4b'<=4b. If b'=1,
A'=1, also <=4b. The class-respecting partition has
strictly smaller F. Consequently every global minimizer
respects the classes.

For a class-respecting partition with at least two blocks,

    F=sum_B (4^t_B+4) >= 8*sum_B t_B = 8h,

with equality only when each t_B=1. The whole-code block
has F=2^(2h-1)+1>8h for h>=3. This proves

    min_P F(P)=8h,

with the unique optimum given by the class partition.
The assumption h>=3 is material; h=2 does not satisfy
the final comparison. No lower bound on the mixed proxy
or arbitrary decoder runtime follows from this proof.

Recognition is polynomial: obtain V_i by Gaussian
elimination, group equal spaces, check rank two and
even cardinality, concatenate the two basis functionals
from each class, and test the kernel dimension and
full class support of its unique dependency. Neither
the original wire grouping nor the stabilizer gauge
is supplied to the certificate recognizer.

This covers the full even-X parity pair family and the
wide-radical family of TGB-33 with one additional even-sized
class. In the latter, that class contains all extra wires
with a common X and Z functional, while the cross X
constraint makes the even parity relation across all
classes. The previously observed values 520 (192 wires)
and 776 (256 wires) are therefore globally optimal
enumerative proxies, not just heuristic discoveries.
The TGB-33 reference profile 2688 on the 256-wire wide
radical code becomes a certified 776 (71.13 percent
decrease in F). The separate physical scores stay exact.

## 5. Recognition and signed execution

Generate the independent family by two commuting X,Z
generators on each even-sized class. For the dependent
family use one Z per class and X on adjacent class unions,
which spans the even-parity X patterns. Attach signed
generators, permute all wires, densely scramble the basis,
and recover classes from the code alone. Also conjugate
by the tested local Clifford maps and verify the same
certificate and class partition. The physical execution
uses the permuted scrambled unrotated target; the local
Clifford test concerns the geometric certificate only.
Plant a positive Z on one wire of each class and multiply
by a commuting signed stabilizer to produce the target.
A single Z on an even-sized class is outside the span of
the all-X and all-Z labels, so every representative
has nonempty support there. The planted positive-Z choice
attains the support and minimum-basis gadget lower bound.

| Family | Wires | Classes | Stabilizer rank | Global minimum F | Local candidates | Syndrome assignments | Physical optimum |
|---|---:|---:|---:|---:|---:|---:|---:|
| independent | 6 | 3 | 6 | 15 | 12 | 3 | 145 |
| single-full-dependency | 6 | 3 | 5 | 24 | 12 | 10 | 145 |
| independent | 8 | 3 | 6 | 15 | 12 | 3 | 183 |
| single-full-dependency | 8 | 3 | 5 | 24 | 12 | 10 | 183 |
| independent | 8 | 4 | 8 | 20 | 16 | 4 | 239 |
| single-full-dependency | 8 | 4 | 7 | 32 | 16 | 14 | 239 |
| independent | 256 | 128 | 256 | 640 | 512 | 128 | 197895 |
| single-full-dependency | 256 | 128 | 255 | 1024 | 512 | 510 | 197895 |
| single-full-dependency | 192 | 65 | 129 | 520 | 260 | 258 | 75599 |
| single-full-dependency | 256 | 97 | 193 | 776 | 388 | 386 | 150031 |

Six small cases independently enumerate every wire
partition, including the local Clifford variants, and
verify the unique optimum predicted by the theorem.
The four large runs use analytic certificates rather
than exhaustive partition enumeration. Their signed
evaluations use the actual TGB-32 syndrome solver.
The claimed F is a proxy optimum; local candidate
and syndrome assignment counts are separate actual
primitive counts. All target-independent ranks are
computed without looking at the planted target.

## 6. Verification and replay

- 419 signature-kernel constructions and 7734 explicit subset-signature
  checks. 138 exact enumerative and 141 exact mixed fixed-space solutions,
  3 completed infeasibility controls, 279 attaining profile checks.
- 24 complete rank-capped closure/search comparisons, 4616
  independently enumerated wire partitions, 6 atom oracle comparisons across
  217 atom partitions. 6 zero-space and 3
  nonzero-space scale cases, 3 additional fixed-space gauge checks.
- 20 recognized twin certificates including 10 Clifford/gauge pairs,
  16966 exhaustive partitions for the small global certificate cases.
- 66 signed decoder executions, 54 full root-table coset checks.
- One explicit signature nullity cap stop (24 independent Z wires),
  and a rank-one prescribed J proven unrealizable.
- Full TGB-33 campaign re-executed and matched its pinned receipt
  byte-for-byte: 52911 partition visits, 88 exact searches,
  88 full signed table comparisons and 12 large cases.

Node.js 18+ standard library. In the deterministic tar:

    sha256sum -c SHA256SUMS
    node study.cjs --verify
    node replay_parent.cjs

The parent replay script compares the exact output SHA-256 with
the digest of its committed receipt, which was independently
fetched and byte-compared in the current study. All source
dependencies are bundled; the large prior receipt is available
at the pinned parent commit and is represented by its digest
here. The tests actually ran in V8 with assertions enabled.
Separate Node CLI execution, Lean verification, measured wall
time and process RAM, native API integration, and globally
optimal search over arbitrary J and arbitrary solver hierarchies
remain outstanding. AGENTS.md at the applicable paths returned
404 at the pinned parent. No GPU/QPU usage or private data.

Next: exploit the matroid of projection-twin class dependencies
beyond rank one. Derive exact partition bounds using multiple
dual constraints and characterize when class splitting can be
eliminated without losing the optimal radical proxy. Couple
this with an actual native decoder benchmark and independent
machine-checkable proof certificates.
