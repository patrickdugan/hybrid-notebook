# TGB-35: Projection matroid geometry and a sharp failure of class uncrossing

Parent TGB-34: a7d822e537a93d14eeb046da0fc3bcdf70e274b9. This synthetic CPU study extends the
projection-twin partition theorem to arbitrary class dependencies at
zero radical row space, and proves a sharp global counterexample to
unconditional class uncrossing. A rank-only recognizer and an exact
class-subset DP are implemented. The actual signed TGB-32 decoder
executes both globally minimizing and class-respecting partitions.
All six parent sources and the TGB-34 receipt are included unchanged.
Earlier compiler files are unchanged.

## 1. Setup and objective

Let C be the binary isotropic label space of a signed stabilizer
group, k=dim C. The projection V_i <= C* is the span of the two
coordinate functionals of wire i. Assume every V_i has rank two
and every class of equal V_i has positive even cardinality.
Let h be the number of classes, V_c the distinct two-dimensional
spaces, and D=2h-k the dimension of the linear dependency space
of their combined bases. Every coordinate function lies in their
span, which has dimension k. The hypotheses can be checked with
binary Gaussian elimination, independent of the generator basis.
The binary alternating form at each wire is the unique nonzero
alternating bivector on its two-dimensional V_i, since every
invertible two-dimensional binary matrix has determinant one.
The sum of forms within a complete even-sized class is zero.

For a wire block B let p_B=dim V_B, where V_B is the sum of its
wire projection spaces, and d_B=k-p_(B^c). Write W_B for the image
of its alternating form. For a partition P, set J=sum W_B,
j=dim J, K=ann(J), rho_B^0=dim(V_B+J)-j-d_B and
q0=sum_B rho_B^0-(k-sum_B d_B-j). Then e=j+q0.
The TGB-33 enumerative proxy is

    F(P)=E(P)+A(P)
    E(P)=sum_B 2^p_B
    A(P)=2^e sum_B 2^rho_B^0.

These are exact local-candidate counts under an enumeration leaf
contract and an upper count on outer radical-conditioned syndrome
assignments. The objective is target-independent. It is not
wall-clock time, measured memory, a lower bound for all decoders,
or the physical gadget score. We do not claim global optimality
for the mixed-menu objective.

## 2. General class uncrossing at J=0

A class-respecting partition uses only unions of complete classes.
For any arbitrary P, assign each class in full to any original
block that touches it, and delete empty blocks. Call the resulting
partition P'. For each surviving block, its set of touched classes
is contained in the original touched set. The same containment
holds for the complement: a class originally wholly contained
in that block must be assigned to it. Hence

    p'_B <= p_B,  p'_(B^c) <= p_(B^c).

In particular E(P')<=E(P). All complete classes have zero
alternating form, so J(P')=0. If J(P)=0 as well, the original
effective exponent is q=sum_B p_B-k and rho_B^0=p_B+p_(B^c)-k.
Neither q nor the surviving local cut ranks can increase in P'.
Discarding empty blocks can only reduce the sum of outer terms.
Thus F(P')<=F(P).

**Theorem:** every even projection-twin arrangement has a
class-respecting optimizer among all partitions constrained to
J=0, regardless of the number or supports of class dependencies.
The rank argument uses non-strict inequalities; uniqueness is
not asserted.

More generally, every class-respecting partition satisfies
q'<=D and rho'_B<=D. For q', use sum p'_B<=2h. For a cut rank,
use p'_B+p'_(B^c)<=2h. Therefore A(P')<=b'*2^(2D), where b'
counts its surviving blocks. If an arbitrary original partition
has e>=2D, its A>=b*2^e>=b'*2^(2D). The same repair then cannot
increase F even if J was nonzero. In particular, a partition
strictly beating every class-respecting partition must have
J nonzero and e<2D. A nonzero J has rank j>=2 because some
nonzero alternating block form has even positive rank.
This recovers a general existence result for dependency defect
D<=1 (the earlier TGB-34 uniqueness theorem had additional
hypotheses). This sufficient criterion for higher D is not
necessary, and leaves genuinely noncommuting exceptions.

## 3. Exact class-level optimization

For S a subset of the h classes define the representable
polymatroid rank function p(S)=dim sum_(c in S) V_c, with the
class coordinate pairs kept together. This is a binary column
matroid grouped into pairs, rather than a claim that p is
a matroid rank function on single class elements.

For any class partition (S_i), the outer data is exactly

    q=sum_i p(S_i)-k,
    lambda(S_i)=p(S_i)+p(S_i^c)-k,
    F=sum_i [2^p(S_i)+2^(q+lambda(S_i))].

Enumerate q=0,...,D. At fixed q, the cost is additive, with
the single constraint sum p(S_i)=k+q. Use a subset DP with
state (remaining class mask, accumulated projection rank).
Choose every subset B containing the least unassigned class,
and add its rank and weight 2^p(B)+2^(q+lambda(B)).
The empty mask has rank zero and cost zero; an absent state
is infeasible. At full support only accumulated rank k+q
is accepted. Store attaining block choices and minimize
over q. Every unordered partition is represented by its
least-class recursion. Additivity gives exact optimal
substructure, so there is no Pareto frontier factor.
After polynomial rank calculations per subset, a conservative
bound is O((D+1)(2h+1)3^h) scalar transitions and
O((2h+1)2^h) states per q. Integer weights use BigInt.
The implementation caps h at 12; independent exhaustive
class tests reach nine classes (18 wires). No general
large-class polynomial solver is claimed. The J=0 uncrossing
theorem upgrades this restricted search to an exact optimum
over all zero-J wire partitions.

## 4. Sharp global theorem for common-line classes

Consider the following many-dependency family, distinct
from TGB-34's single-full-dependency parity family.
There is a common nonzero functional x shared by all h
distinct class spaces, with

    V_c=span{x,z_c},
    {x,z_1,...,z_h} independent,
    k=h+1, D=h-1, h>=2.

Each class has even size. This configuration is recognized
without knowing the original class membership: intersect
the three nonzero elements of each two-space, test a common
line, and check combined rank h+1. This verifies the above
normal form. Any nonempty block touching t distinct classes
has p_B=t+1. Both the rank calculation and the optimality
proof are independent of the signed gauge.

### Exact best J=0 partition

By section 2 it suffices to group whole classes. With b>=2
blocks of class sizes t_i>=1 and sum t_i=h, each block has
lambda=1 and q=b-1. Thus

    F=sum_i 2^(t_i+1)+b*2^b.

Convexity of the integer exponential gives an optimal
balanced allocation: for u=floor(h/b), v=h mod b, use
b-v blocks of u classes and v blocks of u+1. The single
whole-code block has F=2^(h+1)+1. Define

    B(h)=min(2^(h+1)+1,
             min_(2<=b<=h) [(b-v)2^(u+1)+v2^(u+2)+b2^b]).

This is the exact optimum over every zero-J wire partition,
including any class-splitting partitions with J=0.

### Exact best nonzero-J partition

If J!=0, some class must split, since complete even-sized
classes have zero alternating form. Let T=sum_B t_B
count class/block incidences. Then T>=h+1. Since j>=2 and
q0>=0, every block contributes at least four to A. Hence

    F >= sum_B [2^(t_B+1)+4] >= 6*T.

For positive integer t, 2^(t+1)+4-6t equals two at t=1,
zero at t=2, two at t=3, and is positive and increasing
thereafter. An odd T has at least one odd t, incurring
at least two extra units. If T>=h+2, the lower bound 6T
already exceeds 6(h+1)+2. Therefore

    F >= S(h)=6(h+1)+2*[h is even].

An attaining partition splits one class into two odd-sized
pieces, e.g. a single wire and its remaining odd-sized part.
Place them in different blocks; combine with whole classes
so that every block touches two classes, except one singleton
class incidence when h+1 is odd. This is possible for
all h>=2. Only the two blocks holding the split pieces
have nonzero local alternating form, the same x wedge z_c.
Thus J=span{x,z_c}, j=2. The annihilator K consists precisely
of the directions dual to the other z labels. Their stabilizers
are supported on the intact classes, which are wholly in
one block each. Hence K equals the direct sum of supported
subcodes, H0=0, and q0=rho_B^0=0 on every block. This
attains the stated lower bound for F. The implementation
checks every profile parameter and the full signed root
table of both constructions.

### Global result and threshold

The disjoint alternatives J=0 and J!=0 exhaust all
partitions. We have proved

    min_P F(P) = min(B(h),S(h)).

For h=2,...,6, B(h)=9,17,24,32,40, respectively, strictly
less than S(h). For h>=7, S(h)<B(h): if b>=3, then
2^(t+1)+2^b>=8t for every t>=1, giving F>=8h>6h+8.
The b=2 optimum at h=7 is 56, and each increment in h
increases its balanced exponential sum by at least 16.
The b=1 alternative is larger still. Thus for h>=7 every
global optimizer has nonzero J and splits at least one
projection-twin class. This disproves general uncrossing,
even with every class of even cardinality. It does not
contradict the previous single-dependency result.

There is an asymptotic separation. For b>=2, convexity
gives B_b>=2b*2^(h/b), and also B_b>=b*2^b. One of b
and h/b is at least sqrt(h), so B(h)>=2^sqrt(h);
the whole block also satisfies this. Choosing b=ceil(sqrt(h))
gives B(h)<=3b*2^ceil(sqrt(h)) for h>=2. Therefore the
best class-respecting proxy is 2^(Theta(sqrt(h))), whereas
the unrestricted optimum is Theta(h). This separation is
for the defined F, not an exponential computational lower
bound for arbitrary signed decoders or leaf menus.

## 5. Executed experiments

The common-line physical codes have a signed global X
generator and a signed all-Z generator on each class.
For other dependency defects we use class Z generators
and X patterns from the kernel of a seeded binary syndrome
matrix. Repeated identity columns and nonzero remaining
columns guarantee a full local rank-two projection. All
wires are randomly permuted and the signed basis densely
scrambled before recognition. The geometric recognizer
is also tested after common per-wire local Clifford
conjugations on selected wires. Physical replay uses the
unrotated but permuted signed target. Plant a positive
Z on one wire of each class, multiplied by a commuting
stabilizer. Every coset representative has nonempty
support on each class: a single Z label is outside the
span of the all-X/all-Z class labels for even class size.
Positive Z on each chosen wire attains the physical
minimum under the synthetic global prices. It is not
an identity shortcut.

### Exact common-line proxy results

| Wires | Classes h | Rank k | Best class-respecting F | Global F | Chosen e | Chosen blocks | Physical optimum |
|---:|---:|---:|---:|---:|---:|---:|---:|
| 12 | 6 | 7 | 40 | 40 | 1 | 2 | 499 |
| 14 | 7 | 8 | 56 | 48 | 2 | 4 | 665 |
| 16 | 8 | 9 | 64 | 56 | 2 | 5 | 855 |
| 32 | 16 | 17 | 192 | 104 | 2 | 9 | 3239 |
| 64 | 32 | 33 | 896 | 200 | 2 | 17 | 12615 |
| 128 | 64 | 65 | 6144 | 392 | 2 | 33 | 49799 |
| 256 | 128 | 129 | 90112 | 776 | 2 | 65 | 197895 |
| 256 | 97 | 98 | 27648 | 588 | 2 | 49 | 150031 |

The 14-wire, seven-class case is the first strict
common-line counterexample by class count. The 256-wire,
128-class case has k=129 and dependency defect 127.
Its optimal partition has 65 blocks, j=2, q0=0 and e=2,
even though q=65. Its F=776 versus best zero-J F=90112,
a factor of 116.12. The 256-wire, 97-class case (96 pairs
and one class of 64 wires) has k=98 and F=588. It is
a different stabilizer code from the rank-193 TGB-34
wide-radical parity example, despite their equal
planted physical gadget score.

### Actual signed execution of both exact partition witnesses

The previous table is an enumerative objective certificate.
Here both optimum-F partitions are replayed with the actual
TGB-32 local solver planner, which can replace enumeration
by a cheaper tree leaf. The complete signed root tables
agree. Record actual primitive counts separately.

| Wires | h | Chosen leaf candidates | Chosen leaf tree tuples | Chosen syndrome assignments | Class-respecting leaf candidates | Class-respecting leaf tree tuples | Class-respecting syndrome assignments | Peak active syndrome rows, chosen / class-respecting |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 12 | 6 | 32 | 0 | 6 | 32 | 0 | 6 | 2 / 2 |
| 14 | 7 | 32 | 0 | 16 | 48 | 0 | 6 | 1 / 2 |
| 16 | 8 | 36 | 0 | 20 | 40 | 0 | 14 | 1 / 4 |
| 32 | 16 | 68 | 0 | 36 | 128 | 0 | 30 | 1 / 8 |
| 64 | 32 | 132 | 0 | 68 | 256 | 184 | 126 | 1 / 32 |
| 128 | 64 | 260 | 0 | 132 | 0 | 880 | 510 | 1 / 128 |
| 256 | 128 | 516 | 0 | 260 | 352 | 624 | 8190 | 1 / 2048 |
| 256 | 97 | 392 | 0 | 196 | 0 | 2008 | 2046 | 1 / 512 |

For 128 pairs, the split plan completes with 516 local
candidate evaluations and 260 syndrome assignments,
using four conditioning classes and one active syndrome
row per layer. The best-F class-respecting partition
actually uses 352 local candidates, 624 leaf tree tuples
and 8190 syndrome assignments with 2048 peak syndrome
rows. The old F prediction for this partition is higher
because the local planner chooses tree leaves and
actual syndrome reachability is sparse. The sum of these
heterogeneous executed primitive counts is not a timing
measurement, and the class-respecting F optimizer need
not be the best possible mixed or measured-time plan.
The row count excludes other caches and metadata.

### Arbitrary class dependencies

| Wires | Classes | Defect D | Exact best J=0 F | Chosen q | DP transitions | Exhaustive class partitions |
|---:|---:|---:|---:|---:|---:|---:|
| 6 | 3 | 0 | 15 | 0 | 13 | 5 |
| 6 | 3 | 1 | 24 | 1 | 23 | 5 |
| 8 | 4 | 2 | 18 | 0 | 121 | 15 |
| 8 | 4 | 2 | 18 | 0 | 121 | 15 |
| 10 | 5 | 2 | 52 | 1 | 341 | 52 |
| 12 | 6 | 3 | 27 | 0 | 1603 | 203 |
| 14 | 7 | 2 | 84 | 2 | 3185 | 877 |
| 16 | 8 | 3 | 68 | 1 | 13424 | 4140 |
| 18 | 9 | 4 | 72 | 1 | 58341 | 21147 |

All these cases verify the class-rank formula against
the original wire-space profiler, exact class DP against
exhaustive class partitions, and signed root score against
the analytic support certificate. The small cases with
up to four classes also exhaust all wire partitions;
their zero-J optimum agrees, and on those particular
fixtures it is globally attained. Larger arbitrary-defect
instances have zero-J certificates only. No general
unrestricted optimum formula beyond the common-line
family is claimed.

## 6. Verification and replay

- 133159 exhaustive wire partition visits across 9 cases,
  including 124473 individual inequality checks on the common-line
  family. Complete wire enumeration reaches ten physical wires.
- 31758 exhaustive class partitions across 17 oracle checks,
  26 exact class DP runs and 227444 transitions; 31784
  class-rank profile comparisons. 61 zero-J and 323
  high-exponent actual repair tests (sampled from the wire
  partitions and additional random partitions).
- 26 common-line rank/profile certificates, 511 scalar
  threshold checks for h=2..512, 22 basis/wire/local-Clifford recognition
  controls, 35 signed decoder executions, 14 exhaustive
  signed coset table checks, 5 extra large zero-J
  reference replays. Three recognizer rejection/non-applicability
  checks. The full parent TGB-34 receipt replay matches exactly:
  279 fixed-space witnesses, 16966 global certificate partitions,
  66 signed replays and 54 full root-table oracles.

Node.js 18+ standard library; extract deterministic tar:

    sha256sum -c SHA256SUMS
    node study.cjs --verify
    node replay_parent.cjs

The actual campaigns ran in V8 with assertions enabled.
No GPU/QPU usage. Applicable AGENTS.md paths returned 404.
The new mathematical proof is conventional algebra supported
by exhaustive finite oracles; Lean verification remains open.
The exact general DP is limited by the number of twin classes;
common-line recognition and the closed-form optimum scale
polynomially. No production native integration, separate
Node CLI run, measured process RAM, concurrency or calibrated
wall-clock benchmark is claimed. No private data or external
dependencies.

Next: exploit the small radical exponent rather than merely
the dependency defect. Investigate overlapping common-line
arrangements, rank-two dependency matroids, and exact
optimization over split-class parity patterns. In particular,
characterize when a low-dimensional nonzero J can destroy
many dual constraints while requiring only a small number
of duplicated class incidences. Joint mixed-menu and native
performance validation remain separate research tasks.
