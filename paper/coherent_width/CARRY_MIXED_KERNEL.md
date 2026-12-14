# Uniform exponential carry-kernel compression for arbitrary arithmetic signs

Companion to [the homogeneous kernel language](https://github.com/patrickdugan/hybrid-notebook/blob/c0e02e4c5c896b24ed5a71402be671a600ce186e/paper/coherent_width/CARRY_LANGUAGE.md)
and the [weighted-angle study](https://github.com/patrickdugan/hybrid-notebook/blob/d9009861cf2755dcd21780ebaeead48d536a043b/paper/coherent_width/CARRY_WEIGHTED_ANGLE.md).
Baseline d9009861cf2755dcd21780ebaeead48d536a043b.
The earlier homogeneous bounds and mixed-sign history estimates remain intact.

## 1. Results

Consider L binary modular arithmetic islands, with arbitrary fixed
sign word s in {+,-}^L and all-wire Hadamards between successive
islands. In paired spatial bit order, let K_s be the common right
kernel of the sixteen local carry tensors. We prove uniformly

    dim(C^(2^L)/K_s) <= 3 (1993/1000)^L.

In particular the same exact operator Schmidt rank upper bound
holds across every paired cut with both shores nonempty, at any
register width. A sharper blockwise form is

    dim(C^(2^L)/K_s) <= (100000000/45802208)
                          *15595^floor(L/14)*2^(L mod 14).       (1)

The certified asymptotic base in (1) is 15595^(1/14),
approximately 1.992961714. This is an exponential uniform saving
relative to the general carry bond dimension 2^L. The all-addition
bound 20(1.98664)^L from CARRY_LANGUAGE remains stronger asymptotically
for that special family.

The four-letter product null language for arbitrary arithmetic
signs is recognized exactly by a 38-state physical-subspace
automaton. Projection onto first nonzero computational words gives
568 reachable nonrejecting subset states, minimized to 267 live
states and one reject state. A single common positive potential
for all 16,384 sign words of length fourteen proves (1), without
assuming a periodic, alternating or homogeneous sign pattern.

In addition, **every ten consecutive arithmetic signs admit at
least three linearly independent alphabet-product nulls**.
Some mixed-sign words first admit such a null at length seven;
none of length at most six do. Exactly half of the length-seven
sign words have one or more alphabet-product nulls. The first
length at which every sign word has an alphabet-product null
is ten. These minimal-length assertions are about the designated
four-letter product alphabet, not the full common kernel for
arbitrary complex vectors.

These are exact compression upper bounds. They supersede the
earlier polynomial relative approximate-rank upper bound for
arbitrary signs at fixed error, with no statistical or
concentration assumption. They do not give a physical
Schmidt-rank lower bound or an upper bound on physical purity.

## 2. The signed physical orbit

Use the physical index x+2y for one paired site, and W=2(H tensor H)
for its integral Walsh matrix. For a fixed arithmetic sign s,
incoming bit c and outgoing carry or borrow d, write

    z=y+s(x+c),
    A^s_(d,c)|x,y> = 1[floor(z/2) mod 2=d] |x,z mod 2>.

The floor is used also for negative z. Since x,y,c are bits,
the negative-sign outgoing bit is the ordinary borrow.
Define B^s_(c,d)=A^s_(d,c) W. The extra rightmost W is invertible
and does not affect the common temporal kernel.

For the four outgoing-history directions use

    v_0=(1,0), v_1=(0,1), v_2=(1,1), v_3=(1,-1).

For a physical subspace S of C^4, set

    T_(s,a)(S) = sum_(c=0,1)
                    [v_a(0) B^s_(c,0)+v_a(1) B^s_(c,1)] S.

Here sum denotes linear span of the images, not a sum of
individual vectors. Starting from S=C^4, applying these
transitions in chronological order gives exactly the
span of the images of the contracted physical products,
over all incoming histories. This is immediate by induction:
each next incoming bit can be independently zero or one,
and linear maps take spans to spans. Thus an alphabet-product
outgoing word is null precisely when the terminal subspace
is zero.

Compute canonical row bases by eliminating each pivot column
from every other row, using integer cross multiplication,
then reducing each nonzero row to primitive integer coefficients
with positive leading entry. This gives the row-normalized
reduced echelon space, independent of the particular generating
rows. Its rational span equals its complex extension.

Breadth-first closure under both signs and all four outgoing
letters yields exactly 38 distinct states, including the
absorbing zero state (index 37 in the checker). Their
dimensions have counts

    dimension 0,1,2,3,4:  1,8,20,8,1.

All canonical basis entries lie in {-1,0,1}. The checker
evaluates every one of the 38*8 transitions by exact BigInt
matrix products and fraction-free elimination. It verifies
closure, records all the bases and transitions, and has a
representative reaching each state. In particular this is
an all-length language theorem for the restricted product
alphabet, with no dense carry matrix at growing depth.

### 2.1 Earliest uniform obstruction across sign strings

To ask whether a sign word admits any alphabet-product null,
propagate the subset of possible physical states, starting
with the singleton full space. On each sign take the union
over all four outgoing directions. If the subset contains
zero, the existential null condition is satisfied and remains
so upon any further extension of the sign word.

Exact subset closure, stopping at this absorbing acceptance,
gives 199 nonaccepted states. The number of sign words that
have no product-null lift at each length is as follows:

| L | No product-null lift | All sign words |
|---:|---:|---:|
| 6 | 64 | 64 |
| 7 | 64 | 128 |
| 8 | 32 | 256 |
| 9 | 16 | 512 |
| 10 | 0 | 1024 |

The earlier lengths also have no such witness for any signs.
The path-count recursion over the exact subset graph certifies
these integers. For example sign word -++++++ (encoded 1000000)
has outgoing product word 1202020. Independent multiplication
of all 128 incoming-history products verifies its zero matrix.
The all-plus depth-ten witness 0202133121 is recovered as
well. The all-minus and a worst length-ten sign pattern have
independent direct null-product checks in the receipt.

## 3. Leading-word certificates and local quotient dimension

For a product vector in the alphabet, the lexicographically
first nonzero computational tensor word is obtained by
replacing both 2 and 3 by 0. Every such leading coefficient is
one. For any fixed sign sequence, determine which binary words
are leading words of a product null.

Use subset states as before. For a pair (sign,leading bit) the
allowed alphabet letters are {0,2,3} when the bit is zero and
{1} when it is one. Take the union of their exact physical
transitions. If the result contains zero, the binary word is
forbidden: some product null has that leading word. Once
forbidden, every extension is forbidden, since any further
physical map sends the zero space to itself. This is a
recognition of the existence of an actual coherent null
product, with all four-dimensional contractions included.

For each distinct forbidden binary word choose one associated
null product. All chosen products are linearly independent:
in a nontrivial linear relation the smallest leading word
of any participating product has nonzero coefficient and
cannot be supplied by products whose leading words are larger.
Consequently, writing A(s) for the number of binary words
that remain nonforbidden for a particular sign string,

    dim K_s >= 2^L-A(s),
    dim(C^(2^L)/K_s) <= A(s).                          (2)

We make no claim that every element of K_s is generated by
such products, or that the allowed count is the exact rank.

The joint (sign,leading-bit) subset construction closes with
568 live states. Refine the partition of the live states and
absorbing reject state by the four successor classes until
stable. The exact partition has 267 live classes and one
reject class; all four transitions are consistent within each
class. Initial state is 0, and the reject state is numbered
267. This minimization preserves acceptance at every length
by induction on the continuation. The full minimized table
is in the receipt and reconstructed by the checker.

For a sign s, let M_s be the 267-by-267 nonnegative integer
matrix in which entry (i,j) counts the two leading-bit
transitions from i to j that do not enter rejection. These
matrices have row sums at most two. Then exactly

    A(s_1...s_L)= e_0^T M_(s_1)...M_(s_L) 1.

The checker evaluates all sign words at lengths through
fourteen. Here the 0/1 sign encoding is +/-. Examples:

| L | Minimum allowed count over signs | Maximum allowed count over signs |
|---:|---:|---:|
| 7 | 127 | 128 |
| 8 | 251 | 256 |
| 9 | 498 | 512 |
| 10 | 984 | 1021 |
| 11 | 1945 | 2033 |
| 12 | 3858 | 4048 |
| 13 | 7640 | 8056 |
| 14 | 15118 | 16049 |

In particular the maximum count 1021 at length ten proves
the uniform three-independent-null assertion using (2).
Some sign sequences at that depth give at least forty
independent product nulls. The maximum-count sign sequences
are not assumed to continue maximizing at larger lengths.

One immediate, coarser all-depth result is
1021^floor(L/10)*2^(L mod 10). Indeed embed the null products
on disjoint length-ten intervals, leaving every other
factor arbitrary. Alternatively any rejected leading word
on an interval forces the entire extended word to reject.
A fourteen-layer version uses 16049 in place of 1021.
The weighted argument below also captures overlap effects
across the intervals.

## 4. A common fourteen-layer potential

We need a bound for arbitrary products of M_+,M_-, rather
than for the eigenvalue of either matrix alone. Fix
b=14. The checker contains a positive integer vector w
on the 267 live states, with

    w_0=100000000,
    min_i w_i=45802208,
    max_i w_i=100000000.

A bounded-block max-power iteration suggested this vector.
For the proof its method of discovery is irrelevant. The
checker evaluates every product for a sign word t of
length exactly fourteen and verifies the componentwise
inequality

    M_(t_1)...M_(t_14) w <= 15595 w.                 (3)

The calculation uses the sparse two-successor recurrence:
prepend each possible sign to an already computed suffix
vector, summing its two live successor values (zero for
reject). A depth-fourteen traversal therefore covers all
16,384 fixed sign words. At each leaf it tests all 267
components. It does not choose a different sign after
observing an intermediate leading bit. The potential is
common to all whole block words; the signs may vary
arbitrarily from one block to the next.

There are 4,374,528 exact inequalities in (3). The minimum
integer slack is 37,186,266, at state 173 for the sign
word 00111100001111. All count accumulators are at most
2^14*100000000 and all right-hand sides at most
15595*100000000. They are exactly representable integers
in binary64 (both bounds are below 2^53); every verified
slack is checked as a safe integer. The physical subspace
calculation itself uses unbounded integer arithmetic.

Partition any sign word of length L=14q+r, 0<=r<14,
into q complete chronological blocks and a remainder.
Since all M_s have nonnegative entries and row sum at
most two, the remainder acts on 1 with result at most
2^r 1 <= (2^r/min w) w. Inductively applying (3) to
the complete blocks in reverse order gives

    A(s) <= (w_0/min w) 15595^q 2^r.

Combine with (2) to prove (1). The exact integer
inequalities

    15595*1000^14 < 1993^14,
    100000000*2000^13 < 3*45802208*1993^13

give the simpler advertised upper bound 3(1.993)^L.

No assumption of a common one-step Lyapunov vector
with this exponent is made. The block potential suffices
at arbitrary depth and deals with nonperiodic sign
sequences. The number 15595^(1/14) is an upper rate
certificate for this product-leading language, not its
exact joint spectral radius.

## 5. Spatial and representation consequences

For each sign word, denote by N_s the span of the
independent null products selected in Section 3. Every
local carry tensor M_alpha kills N_s, so

    M_alpha = M_alpha Pi_s,

where Pi_s is the orthogonal projection onto N_s^perp,
of rank at most A(s). Every nonempty spatial prefix
row is unchanged upon right multiplication by Pi_s.
Thus the physical operator Schmidt flattening through
the virtual carry bond has rank at most A(s) at every
nonempty paired cut. This statement also holds when the
local tensor has an additional common kernel or when
the actual spatial boundary states fail to reach the
full quotient.

An exact MPO of this bond dimension is obtained by
inserting Pi_s=V_s V_s* on each internal carry bond,
where V_s is an isometry onto its range, and replacing
the internal tensors by V_s* M_alpha V_s. At the left
end retain the original boundary row acting on the first
tensor and V_s. At the right end project the final
boundary column by V_s*. This is a factorization identity,
not a truncated approximation. It establishes the
existence of the compressed MPO; efficient explicit
generation of a large basis for N_s^perp and subsequent
contraction remains a separate algorithmic question.

For finite depths retain the minimum of the trivial
2^L bound, the disjoint-block bounds from Section 3,
and the weighted bound (1). For example the resulting
upper fractions of the full carry bond at depths
256,512,1024,2048 are respectively less than
0.690,0.370,0.060,0.00163. These are rounded illustrative
values of rigorous rational formulas, not measured
Schmidt ranks.

In the stationary limit, every squared Schmidt spectrum
has the same support upper bound by finite-dimensional
continuity. Thus its collision purity is at least the
reciprocal of that bound, and all its nonnegative-order
Renyi entropies are bounded above by the logarithm of
the rank. The result gives the uniform entropy-rate
ceiling log2(15595)/14, approximately 0.994914, for the
actual spatial density. It also gives the same upper
bound on the rank needed at any fixed discarded Schmidt
weight, because the representation is already exact.

This is distinct from a communication lower bound or
a construction of a communication protocol with the
logarithm of this rank as its total cost. No such claim
is made. In particular the weighted J_L condition,
stationary spatial reachability and exponential
primitive growth of the full homogeneous kernel remain
open.

## 6. Reproduction and verification

Node.js >=18, standard library only:

    node carry_mixed_kernel_checks.js > regenerated_mixed_kernel.json
    cmp carry_mixed_kernel_receipt.json regenerated_mixed_kernel.json

The checker reconstructs the signed physical orbit,
both subset automata, the minimized joint language,
all length-at-most-fourteen sign counts and the common
integer potential inequalities. Independent direct
matrix multiplication covers 3,200 incoming-history
products for four null witnesses. (The individual counts
are 128,1024,1024,1024; their sum is 3200.)
All exact checks and replay from the fetched committed
source passed. The initial small Python orbit calculation
and floating bounded-block power iteration supplied
the integer candidate weights. No floating rank or
spectral computation enters the certificate.

No deep stationary solve, growing-depth dense carry
rank sweep, GPU/QPU use, compiler benchmark or
additional external-model campaign was required. The
new proof remains subject to independent mathematical
review and Lean formalization.
