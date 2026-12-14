# TGB-36: Radical constraint destruction with independent private class directions

Parent TGB-35: 2300fa4f5c871f9410b29ab68084040ef38e9f2a. This study derives exact radical-rank
accounting for multiple overlapping shared projection lines, proves a
sharp global partition theorem for a rank-two family, and certifies
additional rank-three and rank-four examples. All experiments execute
the unchanged signed TGB-32 decoder. Six parent sources and the
TGB-35 receipt are bundled verbatim.

## 1. Scope and objective

Let C be a binary isotropic signed stabilizer label code. Use the
TGB-33/TGB-35 enumerative objective

    F = E+A, E=sum_B 2^p_B,
    A=2^e sum_B 2^rho0_B,
    e=j+q0.

Here p_B is the projection dimension; d_B is the dimension of the
supported stabilizer code on B; J is the span of the images of the
local alternating forms on C; j=dim J; rho0_B is the local quotient
rank of ann(J); q0 is the dual rank of its residual coupling.

We restrict to codes with h distinct rank-two projection-twin
classes of even positive size, with coefficient-dual normal form

    C* = X direct_sum Z,
    dim X=l, Z=span(z_1,...,z_h), dim Z=h,
    V_i=span(x_i,z_i), 0!=x_i in X, span_i x_i=X.

The private directions z_i are independent modulo X. The x_i can
have arbitrary linear dependencies and may coincide. Code rank
k=h+l. This includes TGB-35's common-line case l=1 and codes with
many overlapping shared lines. It is not a claim about arbitrary
rank-two projection arrangements lacking private directions.
For such a code every local wire form in class i is x_i wedge z_i.
The total form vanishes because class sizes are even.

The enumerative F is a proxy for local enumeration and an upper
count of syndrome assignments; it is not a universal lower bound
on actual runtime, adaptive tree leaf work, memory or physical score.

## 2. Exact radical accounting and destruction bound

For a partition into nonempty wire blocks B let T_B be the classes
touched by B, O_B the classes meeting B in an odd number of wires,
and t_B=|T_B|. Put

    Delta=sum_B t_B-h,
    X_B=span(x_i : i in T_B), r_B=dim X_B.

Delta counts duplicated class incidences. The local form is
sum_(i in O_B) x_i wedge z_i. Its image is the direct sum of
span(x_i : i in O_B) and the image of the map from X* sending u to
sum_(i in O_B) u(x_i) z_i. This follows by separately evaluating
the form on the two summands of the coefficient space C.

Consequently J=J_X direct_sum J_Z, where

    J_X=span(x_i : i odd in at least one block),
    J_Z=span over B,u of sum_(i in O_B) u(x_i) z_i.

Write a=dim J_X and z=dim J_Z, so j=a+z. Choose a independent
x_i from the odd classes. The corresponding columns of the matrix
defining J_Z are independent: a relation among them would give,
in each block, a relation among the corresponding independent
x_i with odd incidence there. Every selected class has an odd
incidence somewhere, so all coefficients must vanish. Therefore
z>=a. Every odd class is split, giving a<=Delta and j<=2Delta
(the local images lie in the span of the two-spaces of odd classes).

Define

    u_B=dim(X_B+J_X)-a,
    I_B=dim(J_Z intersect span(z_i : i in T_B)),
    q_X=sum_B u_B-(l-a),
    Delta_Z=sum_B I_B-z.

The projection ranks p_B and the restricted projection ranks
p0_B=dim(V_B+J)-j are exactly

    p_B=t_B+r_B,
    p0_B=t_B+u_B-I_B.

The spaces X_B span X, hence q_X>=0. To bound Delta_Z, choose
z pivot coordinates on which the coordinate projection of J_Z
is injective. The intersection for B injects into the pivot
coordinates belonging to T_B; its dimension is at most their
number. Summing over B counts each pivot at least once, plus
at most Delta extra class incidences. Thus Delta_Z<=Delta.
No assumption that Delta_Z is nonnegative is needed.

Substitution into the TGB-33 rank identities yields

    q = Delta+sum_B r_B-l,
    q0=q_X+Delta-Delta_Z,
    e = a+z+q_X+Delta-Delta_Z >= 2a+q_X.

The difference between the ambient dual exponent and the effective
exponent is exactly

    q-e=sum_B (r_B-u_B)+Delta_Z-2a-z.

Since r_B-u_B=dim(X_B intersect J_X)<=a, for b blocks we obtain

    q-e <= a*b+Delta-3a.

In particular, activation of a shared directions needs at least
a extra class incidences, while a single duplicated class can
remove one shared direction from the residual rank of many blocks.
This explains how small radical spaces can destroy an extensive
number of dual constraints. All formulas apply to arbitrary
partitions of the physical wires, not merely contiguous blocks
or partitions into whole classes.

## 3. Residual obstruction for incomplete activation

Suppose a<l. Let N count the classes whose shared direction does
not lie in J_X. N>=1. Let c count the blocks meeting one or more
such classes. Then sum_B u_B>=c, so

    e>=max(2a,3a+c-l).

For these c blocks let t'_B count the residual classes touched.
The sum is at least N. Each has p_B>=1+t'_B, because its
shared-direction span is nonzero. Discard all other positive terms
and use convexity of the integer exponential. For c<=N let
u=floor(N/c), v=N mod c, and

    L_l(N,a;c) =
      (c-v)2^(u+1)+v2^(u+2)+c*2^max(2a,3a+c-l).

Then F>=L_l(N,a;c). If c>N, use one residual class per block
as a lower bound: 4c+c*2^max(2a,3a+c-l) is nondecreasing in c,
so the value at c=N suffices. Thus the universal residual bound
for this normal form is

    F >= L_l(N,a) = min_(1<=c<=N) L_l(N,a;c).

The minimum is a finite integer calculation with a polynomial
number of terms. It is nondecreasing in N: the individual balanced
lower bounds are nondecreasing for each fixed c, and a newly
admitted c>N-old cannot improve below the old c=N-old value.
Equivalently minimize over all positive c using the count
max(N,c) of required incidences.

For fixed l, L_l(N,a)>=2^(sqrt(N)-l): either c>=sqrt(N), in
which case the outer term suffices, or some residual block touches
at least ceil(N/c)>=sqrt(N) residual classes, and its local term
suffices. Thus leaving a linear fraction of the directions' class
incidences active forces a superpolynomial enumerative proxy as
h increases, even though the residual rank itself may be small.

## 4. Full activation and an attaining construction

Select l classes whose x_i form a basis of X. Split each into
two odd-sized pieces and put those two pieces in different blocks.
Keep every other class whole. Only the chosen classes have odd
incidences. Their independent x_i imply J_X=X and J_Z is precisely
the coordinate span of their l private directions. The annihilator
of J consists of the private stabilizer directions of the other
classes, each supported entirely in one block. Consequently H0=0,

    Delta=l, j=2l, q0=0, e=2l,
    rho0_B=0 for every B.

A singleton block per class incidence already gives the upper
bound (4+4^l)(h+l), linear in h for fixed l. Grouping incidences
with equal shared directions gives better constants.

For any fully activating partition, Delta>=l, e>=2l and
p_B>=t_B+1. Therefore

    F >= sum_B [2^(t_B+1)+4^l]
      >= c_l*(h+l),

    c_l=min_(t>=1 integer) (2^(t+1)+4^l)/t.

The minimizer t_l is the smallest positive integer t with
(t-1)2^(t+1)>=4^l. Indeed the sign of the forward difference
of the ratio is the sign of (t-1)2^(t+1)-4^l, which increases
for t>=1. For l=1,2,3,4 the selected t_l are 2,3,4,5 and
c_l=6,32/3,24,64, respectively (l=4 also ties at t=6).

Consider a family with all nonzero directions in F2^l present.
For the l coordinate basis directions use t_l*m-1 classes
each, and for every other nonzero direction use t_l*m classes.
Here m>=2; all class sizes can be arbitrary positive even numbers.
The total number of classes is h=(2^l-1)t_l*m-l.
The deficient direction counts identify an independent basis.
Split one class from each such direction, arrange the two pieces
in separate groups, and pack exactly t_l incidences of the
same direction into each block. This is possible because each
type then has t_l*m incidences and m>=2. Every block has
p_B=t_l+1, e=2l and rho0_B=0. The exact attained value is

    F_*=(2^l-1)*m*(2^(t_l+1)+4^l).

For a partial activation of rank a<l, at least 2^l-2^a
nonzero direction types lie outside J_X. The number of residual
classes is at least N_a=(2^l-2^a)*t_l*m-l. This may underestimate
N by subtracting all l deficiencies rather than only the
deficiencies outside J_X. The finite test

    L_l(N_a,a)>=F_* for every 0<=a<l

certifies F_* as a GLOBAL optimum over all wire partitions:
fully activating partitions obey the arity lower bound, while
every remaining partition obeys the residual lower bound.
Strict inequalities also force every optimizer to fully activate.
For fixed l, the test succeeds for all sufficiently large m
by the preceding superpolynomial bound. It is explicitly evaluated
in each scale case, including cases at l=3,4. No global optimum is
claimed for arbitrary multiplicities when this test is inconclusive.

## 5. Sharp rank-two threshold for the balanced design

For l=2, take h_1=h_2=3m-1 independent directions and
h_3=3m copies of their sum; h=9m-2. The full activation
construction attains 96m. We prove that it is globally optimal
for every m>=4, independently of class sizes.

For a=0, N=h>=34. For residual block count c>=7 the
outer charge per block is at least 32. The inequality
2^(t+1)+32>=16t for all integers t>=1 follows by direct
checking through t=4 and thereafter increasing forward
differences. Hence F>=16h>(32/3)(h+2)=96m.
For c=1,...,6, evaluate the integer balanced bounds at h=34.
Their minimum exceeds 384 (the overall bound L_2(34,0) is
640). Each further unit of h increases the fixed-c local
term by at least 2^(floor(34/6)+1)=64, exceeding the target
slope 32/3. Thus every a=0 partition is strictly worse.

For a=1 at least N=6m-2>=22 classes remain. If c>=5
the outer per-block charge is at least 64, and
2^(t+1)+64>=24t for all positive integer t. Thus
F>=24N>16(N+2) for N>=22. If c<=4, the fixed-c bound at
N=22 exceeds 384 (L_2(22,1)=512), and grows by at least
64 per added residual class, exceeding the target slope 16.
This proves the same strict separation from F_*=96m.
The earlier argument for c>N applies in both cases.
The fully activating lower bound is (32/3)(h+2)=96m,
so the global optimum is exactly 96m.

The code independently scans the finite residual certificates
for m=4,...,128. For the family at m=14, h=124, b=42,
the attained q=42, j=4, q0=0, e=4 and Delta=2. Thus the
effective exponent drops by 38 relative to its own ambient
dual rank, using exactly two duplicated class incidences.
This is a comparison at a fixed partition; it is not a claim
that every unsplit partition has q=42.

## 6. Recognition, execution and comparisons

The recognizer obtains each rank-two twin space by canonical
Gaussian elimination. For each class intersect its space
with the sum of all other class spaces by testing its three
nonzero vectors. Require exactly one nonzero shared vector.
Its remaining vector is a private representative. Check that
the combined shared span and chosen private representatives
have rank h+l=k. These conditions certify the normal form
from the input itself. This recognizer can reject valid
normal forms with an independent coloop direction, which
need not have a unique shared line; the theorem itself does
not impose this recognition requirement.

The generator fixtures use one signed all-Z word on each
even-sized class and l signed X words given by the direction
coordinates. They commute by even class size. Randomly
permute the physical wires and scramble the signed generators.
Recognize classes and direction multiplicities without the
planted grouping. Check the same geometry after local Clifford
conjugation. The unrotated, wire-permuted input is used for
signed execution. Plant one positive Z per class and multiply
by a commuting stabilizer to obtain the signed target.
Every representative must have nonempty support in each
class, since a single Z on an even-sized class lies outside
its all-X/all-Z span. The original positive Z choices attain
the minimum support and synthetic gadget score.

### Globally certified enumerative objective

| Shared rank l | Physical wires | Classes h | Stabilizer rank k | Global F | Lower bound for every zero-J partition | Ambient q | Effective e | Duplications |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 1 | 18 | 9 | 10 | 60 | 60 | 5 | 2 | 1 |
| 2 | 68 | 34 | 36 | 384 | 640 | 12 | 4 | 2 |
| 2 | 104 | 52 | 54 | 576 | 2048 | 18 | 4 | 2 |
| 2 | 140 | 70 | 72 | 768 | 5120 | 24 | 4 | 2 |
| 2 | 212 | 106 | 108 | 1152 | 23552 | 36 | 4 | 2 |
| 2 | 248 | 124 | 126 | 1344 | 45056 | 42 | 4 | 2 |
| 2 | 256 | 124 | 126 | 1344 | 45056 | 42 | 4 | 2 |
| 3 | 106 | 53 | 56 | 1344 | 1664 | 14 | 6 | 3 |
| 3 | 162 | 81 | 84 | 2016 | 6656 | 21 | 6 | 3 |
| 3 | 218 | 109 | 112 | 2688 | 19456 | 28 | 6 | 3 |
| 4 | 292 | 146 | 150 | 9600 | 55296 | 30 | 8 | 4 |

All eleven instances attain the fully activating lower bound
and pass the partial-activation finite certificate. Some
partial bounds in the l=1 control tie its F; we make no
strict activation assertion there. For the 256-wire rank-two
case the zero-J lower bound is 45056, over 33 times the
certified unrestricted optimum of 1344. This lower bound is
not an exact zero-J optimum. The same geometry on 248 wires
and on 256 wires (one class enlarged by eight wires) illustrates
that the proxy depends on class incidence and direction rank,
not just physical size. The l=4 case has 292 wires and k=150.

### Actual signed execution and a reproducible unsplit baseline

For l>=2, optimize exactly among whole-class partitions with
homogeneous direction per block, using a DP on the total
block count b. At fixed b, balance each type's class counts
within its allocated number of blocks. Every homogeneous
block has cut rank one, because all the other nonzero types
span X, and q=b-l. Its outer term is 2^(b-l+1).
Minimize local exponential sum plus b*2^(b-l+1), retaining
an attaining allocation. This is exact within the stated
homogeneous baseline family, not across all zero-J partitions.

Replay both the globally optimal F partition and the homogeneous
reference with the unchanged TGB-32 adaptive local solver.
All ten comparisons complete with identical full signed root
tables. Primitive counts for adaptive leaves differ from the
enumerative proxy. In particular the homogeneous reference
often replaces enumeration by quotient trees. No claim that
either partition globally minimizes this adaptive work or
measured execution time is made.

| Wires | l | Certified F | Homogeneous F | Chosen local candidates | Chosen syndrome assignments | Reference local candidates | Reference leaf tuples | Reference syndrome assignments | Peak active syndrome rows (chosen/reference) | Physical score |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---:|
| 18 | 1 | 60 | n/a | 40 | 20 | n/a | n/a | n/a | 1/n/a | 1069 |
| 68 | 2 | 384 | 832 | 192 | 192 | 128 | 368 | 94 | 1/16 | 14219 |
| 104 | 2 | 576 | 3264 | 288 | 288 | 64 | 710 | 382 | 1/64 | 32975 |
| 140 | 2 | 768 | 6400 | 384 | 384 | 0 | 986 | 766 | 1/128 | 59507 |
| 212 | 2 | 1152 | 35840 | 576 | 576 | 0 | 1620 | 6142 | 1/1024 | 135899 |
| 248 | 2 | 1344 | 57344 | 672 | 672 | 176 | 1248 | 6142 | 1/1024 | 185759 |
| 256 | 2 | 1344 | 57344 | 672 | 672 | 176 | 1312 | 6142 | 1/1024 | 191719 |
| 106 | 3 | 1344 | 2880 | 448 | 896 | 64 | 654 | 254 | 1/32 | 34245 |
| 162 | 3 | 2016 | 18944 | 672 | 1344 | 132 | 736 | 2046 | 1/256 | 79549 |
| 218 | 3 | 2688 | 63744 | 896 | 1792 | 0 | 1534 | 14334 | 1/2048 | 143669 |
| 292 | 4 | 9600 | 88064 | 1920 | 7680 | 0 | 2276 | 20478 | 1/2048 | 257259 |

The chosen rank-two 256-wire plan uses 672 local candidates,
672 syndrome assignments, 16 conditioning classes and one
active syndrome row per layer. The homogeneous reference uses
176 candidates, 1312 leaf tuples and 6142 syndrome assignments,
with 1024 active syndrome rows, and has F=57344. The exact
physical score is 191719 in both plans. The chosen rank-four
292-wire plan has e=8, 256 conditions, one active syndrome
row, 1920 candidates and 7680 syndrome assignments.
Row counts exclude leaf caches, word storage, scheduling
metadata and other overhead; no actual memory measurement.

### Small exhaustive and negative controls

Six independent small codes include rank-two arrangements,
a rank-three four-direction arrangement, unequal class
sizes, and an imbalanced rank-two code. Exhaustively enumerate
all physical wire partitions through ten wires. Compare the
new exact profile formulas to the original TGB-33 rank profiler,
check the pivot and residual/destruction inequalities, find the
minimum for each activation rank, and replay the unrestricted
minimum and a full-activation construction with the signed
full-coset oracle. In these small cases the global minimum is
zero-J. Full activation is therefore not a universally beneficial
heuristic. The coloop direction control is rejected by the
recognizer, and a dependent but zero-J partition confirms
q0=q and no exponent destruction.

| Wires | Classes | Shared rank | Exhaustive global F | Min F by activation rank 0,...,l |
|---:|---:|---:|---:|---|
| 6 | 3 | 2 | 24 | 24, 36, 80 |
| 8 | 4 | 2 | 18 | 18, 32, 80 |
| 8 | 4 | 2 | 28 | 28, 40, 88 |
| 8 | 4 | 3 | 32 | 32, 76, 96, 288 |
| 10 | 5 | 2 | 36 | 36, 44, 96 |
| 8 | 3 | 2 | 24 | 24, 36, 80 |

## 7. Verification and reproducibility

- 132738 exhaustive wire partitions across 6 small cases.
- 132783 rank-profile checks, 632005 pivot-intersection checks,
  132783 residual bounds and 132783 destruction bounds.
- 35 recognized normal forms and 17 permutation/gauge/Clifford checks.
- 17 full-activation witnesses, 11 global scale
  certificates, 125 rank-two threshold checks.
- 12 full signed small coset checks, 11 large optimal
  partition executions, 10 same-fixture reference executions.
- 2 negative controls.
- Complete TGB-35 parent replay matched its committed receipt:
  133159 exhaustive wire partitions, 31758 class partitions,
  35 signed executions and 14 full root-table oracles.

Node.js 18+ standard library. Extract deterministic tar and run:

    sha256sum -c SHA256SUMS
    node study.cjs --verify
    node replay_parent.cjs

All campaigns actually executed in V8 with assertions enabled.
Separate native/Node CLI timing, measured process RAM, Lean proof,
and production integration remain outstanding. The global optimum
is of the enumerative proxy in the recognized normal form, with
the specified multiplicities and finite lower certificates.
General partition synthesis and mixed-menu optimality remain open.
Applicable AGENTS.md paths returned 404 at the pinned parent.
No GPU or QPU usage, private data or external dependencies.

Next: derive a generalized rank-of-activation planner for imbalanced
direction multiplicities, using the exact residual accounting and
restricted-space grouping. Search for an exact class-parity DP with
certified lower bounds for partial activation, and explore
projection arrangements without independent private complements.
