# TGB-33: Symplectic partition synthesis

Parent TGB-32: 94947736bdf3469841ed170fdc9fcc4914c638fb. Standalone CPU study. The signed fixed-site
scalar gadget objective is unchanged. Discover wire partitions directly
from the binary stabilizer space, score the TGB-32 radical-conditioned
contraction without constructing its exponentially many quotient rows,
and execute the actual TGB-32 signed evaluator on selected partitions.
Earlier compiler files are unchanged. The four source dependencies
and the TGB-32 receipt are bundled byte-for-byte.

## 1. A rank-only partition oracle

Let C be the isotropic binary label space of an independent signed
Pauli group, dimension k on n wires. Identify C* with the coefficient
dual via any basis. For a wire set B define V_B <= C* as the span
of the coordinate functionals giving the X and Z bits on B. Set

    p_B = dim V_B = rank(proj_B C),
    d_B = k-p_(B^c) = dim C_B.

Here C_B is the supported subcode. Write Omega_B for the pullback
to C of the alternating Pauli form on B:

    Omega_B(c,c') = sum_(i in B) (x_i(c) z_i(c') + z_i(c) x_i(c')).

Let W_B be the image of Omega_B as a map C -> C*. Then W_B <= V_B.
The rank of this pullback equals the rank of the alternating form
on the projected labels, because projection onto those labels is
surjective. C_B commutes with all projected codewords on B, so
quotienting the local projection by C_B preserves that rank.
All these claims are invariant under generator gauge.

For a partition P=(B_i), let J=sum_i W_Bi, and K=ann(J) <= C.
K consists exactly of codewords that commute locally with all
projected codewords, on every block. Since D=direct_sum C_Bi is
contained in K, the coupling relation of TGB-32 is H=C/D and its
radical subspace is H0=K/D. The intrinsic quantities satisfy

    r=k-sum_i d_i,
    q=sum_i p_i-k,
    2s=sum_i dim W_i,
    j=dim J,
    rho_i=p_i-d_i.

The rank of the projection of K onto B_i is

    p_i^0 = dim(V_i+J)-dim J.

Proof: restrict the functionals of V_i to K. The kernel of
restriction is V_i intersect ann(K)=V_i intersect J; take dimensions.
As C_Bi <= K, the local radical projection rank is
rho_i^0=p_i^0-d_i. The TGB-32 radical dual rank and effective exponent
are consequently

    q0=sum_i p_i^0-k+j,
    e=j+q0=sum_i p_i^0-k+2j.

These formulas require only Gaussian elimination in C*.
They avoid explicit construction of H, local quotient bases, signed
sections, or enumerated radical target classes. They imply the
TGB-32 inequalities j<=s<=q and e<=q-2s+2j<=q, which the executable
oracle checks. The actual physical decoder still requires the signed
stabilizer lift; the rank oracle only scores a target-independent
plan. For the independently checked profiles, explicitly form
K by a nullspace calculation and restrict V_i to its basis, checking
the local radical projection rank. For completed signed runs, compare
all profile ranks, local ranks, and operation bounds with TGB-32.

## 2. Coarsening and a nonmonotonicity obstruction

For disjoint A,B, Omega_(A union B)=Omega_A+Omega_B. Hence its
image lies in W_A+W_B; the common pairing-row space J can only
shrink when merging two blocks. Rank subadditivity also gives
s'<=s. Because V_(A union B)=V_A+V_B, q'<=q.
Thus j, s and q are all nonincreasing under coarsening.

The effective exponent e=j+q0 need not decrease. On m+2 wires,
m>=3, take two commuting generators X on all wires, and Z on the
last two wires. In the singleton partition, the last two local
forms have rank two, all other forms zero; j=2, K=0, q0=0,
e=2, q=m+2, s=2. Merge just the final two wires into one block.
Their forms cancel, and the Z generator is supported there.
Now j=s=0, K=C, q0=q=m and e=m. Each of the m singleton
blocks and the merged block has rho^0=1. Thus even an exactly
commutator-canceling merge can increase effective work
exponentially. This is a structural counterexample to minimizing
j, s, or q alone by greedy coarsening. It does not imply that the
globally best partition of this rank-two code is expensive.

For the enumerative objective in section 3, the fine profile has
E=2m+8, A=4(m+2), total 6m+16; the merged one has E=2m+4,
A=2^(m+1)(m+1), total 2m+4+2^(m+1)(m+1).
The receipt contains m=3,8,16, with the objective changing
34 -> 74, 64 -> 4628, and 112 -> 2228260 respectively.
The three rank decreases and exponent increase are checked,
as are 168 other randomly selected coarsening steps.

## 3. Certified optimization objective and exact search

We choose the following integer proxy for one fixed-site target:
enumerate every supported subcode at every distinct target class,
then bound the outer radical-conditioned syndrome assignments.

    E(P) = sum_i 2^p_i
         = sum_i 2^rho_i * 2^d_i,
    A(P) = 2^e sum_i 2^rho_i^0,
    F(P) = E(P)+A(P).

E counts local candidates if the leaf solver is enumeration.
A is a proven upper count of syndrome assignments, not necessarily
an attained count. Each assignment can perform up to 64 slot pairs.
The separate local-call count is L=2^j sum_i 2^rho_i^0.
These integers are computed exactly with BigInt, including symbolic
large infeasible proposals. This proxy omits polynomial basis
arithmetic, preprocessing, witness sizes, cache metadata and
measured machine time. It is not a universal lower bound on
arbitrary algorithms. The exact optimality claims below concern
F or the defined mixed proxy, not global runtime or the underlying
gadget cost (which every feasible exact solver preserves).

### A mixed local menu

For each possible block B, fix its leaf menu independently of the
rest of the partition. Allow enumeration, a balanced or comb
quotient tree in index order, and a dual-Z syndrome solver when
C_B is Z-only. The enumeration cost is 2^d_B. A local quotient
tree on C_B has leaf exponent d_B-d_(B minus i) and internal
exponent d_B-d_L-d_R-d_O, where O=B minus (L union R).
These identities hold because its supported subcodes within B
are precisely the original C_A for A subset B. Compute the exact
tuple total for the two specified trees. The Z-only condition
is that all X coordinate functionals of B vanish on C_B;
test membership in V_(B^c). The dual-Z proxy is
|B|*2^(|B|-d_B), before the phase-slot constant.

Let T_B be the minimum of those menu proxies, and set

    F_mix(P) = sum_i 2^rho_i T_Bi + A(P).

This menu is deliberately fixed, finite and target-independent.
It is not a claim to optimize over every local wire tree, every
recursive plan, or all signed decoders. For the large cases the
actual TGB-32 portfolio is a separate comparison of executable
plans, rather than an assumption that its chosen menu agrees.
The receipt distinguishes the two proxy objectives.

### Exact branch-and-bound certificate

Choose the least unassigned wire and enumerate each subset B
of the remaining set containing it as the next block. Each
unordered partition has exactly one path. For the unfinished
set R, let E_min(R) be the minimum additive leaf proxy over
its partitions, computed by a subset recurrence with E_min(0)=0.
For an already selected prefix of h blocks and fixed leaf
proxy E_fixed, let J_fixed be the span of their W_B. The
span J_final of any completion contains J_fixed+W_R, because
Omega_R is the sum of the future block forms. Consequently
j_final >= dim(J_fixed+W_R). Also q0>=0 and each final block
contributes at least one to the sum of 2^rho_i^0. When R is
nonempty, the remaining objective is bounded below by

    E_fixed + E_min(R)
          + (h+1)*2^dim(J_fixed+W_R).

If this is at least the cost of an attaining incumbent, prune.
Otherwise enumerate every admissible next block. At a complete
partition recompute the exact rank profile, retaining the least
objective and a witness partition. The same proof holds for
F_mix because its local menu is fixed before the search. The
additive relaxation uses O(3^n) subset/split checks; the
worst-case partition search still has Bell-number complexity.
The exact branch-and-bound cap is n<=10. The code checks all
arithmetic and replays both selected signed partitions.

For n=2..8, six seeded signed graph-code cases per n give 42
instances. Both exact objectives agree with independent exhaustive
enumeration over every partition in those cases. The independent
enumerator uses a restricted-growth construction rather than the
least-unassigned-subset search, but shares the rank scorer.
One nine-wire random case is also exhausted. Thus 52911
partition visits independently certify the exact scores in 43
cases for each objective. The ten-wire case completes by the
proved branch-and-bound search; independent exhaustive enumeration
is not claimed at that size. Exact mixed selection improves the
enumerative optimum in five of the original 42 cases.
In the original 42 the heuristic matches the enumerative
optimum in 38. Its four gaps and all exact scores are retained.
Both exact objectives are physically replayed on each of the
44 small/medium instances against the original exhaustive
signed coset oracle through the TGB-32 decoder.

| Wires | Heuristic F | Exact F | Exact mixed F | Exact search nodes | Pruned nodes |
|---:|---:|---:|---:|---:|---:|
| 9 | 257 | 176 | 176 | 2179 | 2005 |
| 10 | 248 | 192 | 192 | 6219 | 5915 |

### Large-instance certificate for F

For any b-block partition, sum_i p_i>=k since the projection
map into the direct product is injective. Convexity of 2^p
on nonnegative integers gives

    E >= (b-v)2^u+v2^(u+1),  u=floor(k/b), v=k mod b.

Since A>=b, minimize the sum of this lower bound and b over
1<=b<=n. This is a global lower certificate for the enumerative
proxy F, independent of generator basis. In particular
2^p+1 >= (5/2)p for integer p>=0, hence F>=ceil(5k/2).
For a product of b Bell pairs, k=2b and pairing the halves
gives p_i=2, e=0, rho_i^0=0, so F=5b=5k/2.
This proves global optimum of F over all wire partitions,
including noncontiguous and arbitrarily large blocks.
The bound does not certify global optimality of F_mix or
of actual wall time. The other large fixtures retain their
feasible proxy upper bound and the global F lower bound.

## 4. Automatic discovery at scale

Compute an unsigned canonical RREF to make the rank oracle and
candidate generation independent of the supplied generator basis.
The proposals include singletons, the entire code, consecutive
blocks of size 2/4/8/16, direct support components, and components
after retaining canonical rows of bounded support 1/2/3/4/6/8.
For local form signatures, group wires with exactly equal nonzero
Omega_i (as matrices in the canonical coefficient basis).
Test pairing size-two classes while leaving larger classes split,
pairing every class, and merging each entire class. The cancellation
identity explains why these proposals can be useful. Equality
is invariant under generator basis congruence; the choice of
which wires to pair and label ordering can still matter.
Also test a greedy wire matching prioritizing cancellation and
rank overlap dim(V_i intersect V_j); for n<=14, up to three
passes of exact-score pairwise merges from the best candidate.
Deduplicate partitions, score all, and select the least proxy.
For the mixed proposal comparison reuse the same candidates,
scoring them with the fixed mixed menu. The large search is
heuristic, with no guarantee of finding an optimal partition.

All structured scale cases randomly permute wires and then
densely scramble the signed generator basis. Neither the
planted partition nor the original wire order is passed to
the proposal generator. The planted partition is independently
scored and checked as a reference. Each selected partition's
profile and actual signed decoder result are verified with
TGB-32. The nontrivial planted physical target requires one
nonidentity on every original pair; the wide-radical family
also requires at least one on its singleton group. The
positive Z choice attains the minimum-support and minimum-basis
physical lower bound from TGB-32. No identity shortcut is used.

| Code | Wires | Method | Chosen blocks | Effective exponent | F reference | F chosen | Global F lower | Physical optimum |
|---|---:|---|---:|---:|---:|---:|---:|---:|
| Bell | 32 | direct | 16 | 0 | 80 | 80 | 80 | 3239 |
| Bell | 128 | direct | 64 | 0 | 320 | 320 | 320 | 49799 |
| Bell | 256 | direct | 128 | 0 | 640 | 640 | 640 | 197895 |
| pair-syndrome | 32 | support-2 | 16 | 1 | 128 | 128 | 78 | 3239 |
| pair-syndrome | 128 | support-2 | 64 | 1 | 512 | 512 | 318 | 49799 |
| pair-syndrome | 256 | support-2 | 128 | 1 | 1024 | 1024 | 638 | 197895 |
| pair-syndrome | 64 | support-2 | 32 | 3 | 640 | 640 | 153 | 12615 |
| pair-syndrome | 128 | support-4 | 58 | 6 | 8448 | 7764 | 305 | 49799 |
| pair-syndrome | 256 | support-4 | 122 | 8 | 66048 | 63060 | 620 | 197895 |
| wide-radical | 24 | support-8 | 9 | 1 | 256 | 72 | 43 | 1399 |
| wide-radical | 192 | form-whole-class | 65 | 1 | 2048 | 520 | 323 | 75599 |
| wide-radical | 256 | form-whole-class | 97 | 1 | 2688 | 776 | 483 | 150031 |

The three Bell-product sizes attain their global F lower
certificates, including the scrambled 256-wire instance with
128 automatically recovered pair blocks (F=640). A heuristic
partition search that recovers a certified lower bound is a
global optimality proof for this specific proxy. The higher
dual-rank pair cases also improve on their planted partitions
by merging some supported components. Their certified lower
bounds are loose, so no global optimum is claimed.

### Large noncommuting projection example

For the wide-radical fixture from TGB-32, use b original pairs
and an even number m of extra singleton wires. One cross X
generator acts on the extra wires and on the first pair; one
cross Z generator acts on the extra wires. The original partition
has q=2m-1 and j=2, q0=1. All m extra wires share the same
nonzero local form, whose sum vanishes for even m. Their joint
block has projection rank two despite potentially large physical
size, and has a one-dimensional supported Z subcode. This
compresses the noncommuting singleton projections into a
commuting block with just two quotient target classes. The
new automatic partition finds this cancellation without being
given the group membership. Other heuristics recover the pair
blocks. The resulting e=1 and q=1 are smaller than in the
planted singleton reference. Unlike the counterexample in
section 2, the merged projection remains favorable after the
full objective is evaluated.

Run both reference and discovered partitions on exactly the same
wire-permuted, generator-scrambled code and signed target:

| Wires | Reference local candidates | Reference syndrome assignments | Chosen local candidates | Chosen syndrome assignments | Reference exponent | Chosen exponent |
|---:|---:|---:|---:|---:|---:|---:|
| 24 | 64 | 184 | 36 | 34 | 3 | 1 |
| 192 | 512 | 1504 | 260 | 258 | 3 | 1 |
| 256 | 640 | 2008 | 388 | 386 | 3 | 1 |

The 256-wire reference uses 640 local candidate evaluations and
2008 syndrome assignments; the discovered partition uses 388
and 386. The sum drops from 2648 to 774 (70.77 percent).
This sum is a heterogeneous operation-count proxy, not a measured
speedup. The exact physical gadget score is 150031 in both,
and the full signed root tables agree. The upper proxy F
drops from 2688 to 776. The global F relaxation gives 483,
so the discovered partition is not asserted globally optimal.
For the executed syndrome mode all 12 structured cases
choose enumerative local solvers, and E is the observed count.

## 5. Mixed-menu and portfolio controls

For ordinary path codes, the enumerative partition objective
prefers eight-wire chunks. The mixed menu instead chooses one
whole-code block with a comb quotient-tree leaf. The actual
TGB-32 portfolio independently chooses the whole-code TGB-31
tree plan. Both physical optima and all signed root slots agree.
The table retains the explicit heterogeneous proxy and actual
tuple count; their ratio does not measure wall time.

| Code | Wires | Heuristic F | Mixed proxy | Mixed proposal | Actual selected solver | Physical optimum |
|---|---:|---:|---:|---|---|---:|
| path | 32 | 2240 | 359 | whole | hybrid, 358 tree tuples | 239 |
| path | 64 | 88064 | 743 | whole | hybrid, 742 tree tuples | 463 |

For dense random graph fixtures at 24 and 32 wires the heuristic
chooses the one-block proposal but the bounded TGB-32 portfolio
returns INTRINSIC_CAP. These are retained as negative results,
not as proofs that every exact solver or partition is infeasible.
The large mixed-menu results are scores over the candidate pool,
not exact mixed optimum certificates. All physical execution is
delegated to the signed parent decoder; the new planner does
not modify its phase arithmetic.

## 6. Verification and replay

- 54795 rank profiles, 126 independent radical-kernel
  local rank checks, 168 coarsening checks, 42 gauge checks.
- 44 completed exact F searches and 44 exact F_mix searches.
  12595 and 12159 pruned nodes respectively.
  52911 independently enumerated partitions, 43 F and
  43 F_mix oracle matches; ten-wire cap exercised.
- 111 parent profile and signed solver checks, including 88
  complete root-table coset comparisons, 12 structured scale cases,
  3 same-fixture reference replays, 12
  portfolio executions and 56 global F lower checks.
- The full pinned TGB-32 campaign independently replayed against
  its committed receipt: 75 exhaustive signed tables, 9312 cut-duality
  checks, 3104 ternary identities, 6417 exhaustive tree comparisons,
  29 nonisotropic syndrome runs and 18 scale fixtures. Exact match.

Node.js 18+ standard library. Extract the deterministic archive:

    sha256sum -c SHA256SUMS
    node study.cjs --verify
    node replay_parent.cjs

The campaigns actually ran in the V8 tool environment with assertions
enabled. Separate Node CLI execution, Lean formalization, calibrated
wall time, measured RAM, parallel execution and production Python
integration remain outstanding. The selected objective is a static
integer proxy, exact only for the defined optimization problem,
and large partition synthesis remains heuristic except for the
attained Bell-product certificates. The mixed proxy uses a fixed
leaf menu and does not optimize the complete solver hierarchy.
Applicable AGENTS.md paths returned 404 at the pinned parent.
All inputs are synthetic, no protected data, GPU/QPU use zero.

Next: derive stronger partition-dependent lower bounds and extend
the exact search to fixed radical row spaces using zero-sum local
form signatures. Then calibrate a portable native signed decoder's
heterogeneous costs with actual memory and time. The key challenge
is certifying joint partition, tree and leaf-solver selection beyond
the small exact cap.
