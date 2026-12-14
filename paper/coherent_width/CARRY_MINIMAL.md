# First carry-kernel obstruction at depth ten, and a stronger temporal quotient

Companion to [the eleven-layer kernel proof](https://github.com/patrickdugan/hybrid-notebook/blob/e9e9d75315d93c66fc7f4dfd0a35933e53f66a09/paper/coherent_width/CARRY_OBSTRUCTION.md)
and [the stationary transfer and temporal automaton](https://github.com/patrickdugan/hybrid-notebook/blob/58efa5c26d4c15a664c42ccbdef6e65161897a25/paper/coherent_width/CARRY_STATIONARY.md).
The calculation starts from the latter commit and concerns only the
fixed all-addition, all-Hadamard family in the paired-bit ordering.
Previous proofs and bundles are retained, including the concurrent
CARRY_TEMPORAL.md study.

## 1. Results

The first depth at which the sixteen local carry matrices have a
nonzero common right kernel is **ten**. At that depth the common
kernel is exactly four-dimensional, with a basis consisting of
four explicit product vectors. For paired cuts with at least
five low sites and three high sites, the exact operator Schmidt
ranks at depths nine and ten are respectively 512 and 1020.
These are sharp for every such cut, however wide the registers.

Thus depth ten is the first depth of a uniform strict deficiency
relative to the general 2^L operator Schmidt rank upper bound
(the earlier depth-one through depth-eight saturation certificates
are in CARRY_TENSOR.md). Small cuts can of course have insufficient
physical dimension at smaller depths. Absence of a common right
kernel and finite-cut rank saturation are weaker than full
exact-length Kraus-word span: the earliest failure of that stronger
property is not determined here.

Embedding the four new null vectors and the three previous
eleven-layer vectors, then eliminating their distinct leading
computational words, gives a single binary forbidden-word
automaton. With B_L denoting its count of allowed L-bit words,

    OSR(U_{m,L}) <= B_L <= 3 (1.99067)^L.

This improves the earlier uniform upper bound 3(1.99855)^L.
The construction handles overlapping windows and vectors involving
both computational and Hadamard carry coordinates. No pairwise
orthogonality of the embedded null vectors is needed.

## 2. A four-dimensional physical recurrence

Use the physical symbol a=x+2y, and let A_{d,c} be the 4-by-4
partial permutation in CARRY_OBSTRUCTION.md. For a two-component
carry vector v, write

    B(v,c) = v_0 A_{0,c} + v_1 A_{1,c}.

Use the unnormalized paired Hadamard W=2(H tensor H), whose
entries are (-1)^popcount(a&b). A word of length L over the four
letters

    0 = (1,0), 1 = (0,1), 2 = (1,1), 3 = (1,-1)

specifies a product vector v(w) in the outgoing carry-history
space. Letter j belongs to temporal layer j, i.e. bit j-1 in
the integer indexing convention. Normalizing the last two
letters would change only an overall nonzero scalar.

For any fixed incoming history c the contraction of the local
tensor with v(w) is the physical matrix

    B(v_L,c_L) W B(v_{L-1},c_{L-1}) W ... W B(v_1,c_1).

This follows by linearity of the outgoing carry sums. A convenient
exact proof of its vanishing for every c uses subspaces of C^4:

    S_0 = C^4,
    S_1 = B(v_1,0) S_0 + B(v_1,1) S_0,
    S_j = B(v_j,0) W S_{j-1} + B(v_j,1) W S_{j-1}  (j>=2).

Here plus denotes the linear span of the two subspaces. Induction
shows that S_j is precisely the span of all partial-product
images as the first j incoming bits range independently.
The final zero space therefore certifies a common right kernel
vector of every T_alpha.

Four witnesses are:

| Temporal word | Dimensions of S_1,...,S_10 |
|---|---|
| 0202133121 | 3,3,2,2,2,2,2,1,1,0 |
| 1212133121 | 3,3,2,2,1,2,2,1,1,0 |
| 0203302121 | 3,3,2,2,2,1,1,1,1,0 |
| 0203302020 | 3,3,2,2,2,1,1,1,1,0 |

For example, the first word has the following row bases (the
coordinates are in ascending order of x+2y; rows denote kets):

    S1: 1000, 0010, 0001
    S2: (1,0,0,1), (0,1,0,-1), (0,0,1,1)
    S3: 1000, 0010
    S4: (1,0,0,1), (0,1,1,0)
    S5: 0100, 0001
    S6: (1,0,0,-1), (0,1,1,0)
    S7: 1100, 0011
    S8: 1000
    S9: 1111
    S10: empty.

Every transition can be checked with the two 4-by-4 matrices
B(v,c) and W. The full rational row bases for all four words
are in the receipt. The checker also independently multiplies
all 4096 complete incoming-history products for the four
witnesses, and verifies that each is exactly zero.

Order the computational history words lexicographically in
temporal order, with 0 before 1. The first nonzero term of a
product vector is obtained by replacing both letters 2 and 3
by 0. Its coefficient is one. The four resulting binary words

    0000100101, 1010100101, 0000000101, 0000000000

are distinct, so the four vectors are independent (a smallest
leading term in any nontrivial linear relation cannot cancel).
In particular the common right kernel at L=10 has dimension
at least four. For every L>=10 each word may be embedded on
any ten consecutive temporal layers, with arbitrary other
outgoing carry coordinates. Its contracted physical matrix is
still zero because the zero block occurs inside the longer
matrix product. This is a local obstruction in temporal depth.

## 3. Exact minimality and sharp finite-depth ranks

Let L_t be the span of all prefix rows e_0^T T_{a_1}...T_{a_t},
and R_u the span of all suffix columns T_{b_1}...T_{b_u} 1.
For the integral tensor define its unnormalized Grams by

    G_0=e_0 e_0^T,  G_{t+1}=sum_a T_a^T G_t T_a,
    K_0=11^T,       K_{u+1}=sum_a T_a K_u T_a^T.

The ranks of these real positive semidefinite matrices over C
equal dim L_t and dim R_u respectively. The scalar normalization
of the original tensors does not affect rank.

The checker constructs T by successively appending incoming and
outgoing bits and applying the integer physical matrices above.
It contracts just five prefix sites and three suffix sites at
L=9 and L=10. The following are exact Gaussian-elimination ranks
over the prime field F_1009, computed on the unnormalized integer
Gram recursions reduced modulo the prime at every step:

| L | Carry dimension | rank G_5 mod 1009 | rank K_3 mod 1009 |
|---:|---:|---:|---:|
| 9 | 512 | 512 | 512 |
| 10 | 1024 | 1020 | 1024 |

Modular rank is a lower bound on rational rank. At L=9 the
prefix and suffix spaces are therefore both full. A common
right-kernel vector would annihilate every prefix row of
positive length, so none exists at depth nine. Any such vector
at a smaller depth would embed into depth nine by the same
product-contraction argument, a contradiction. This establishes
minimality for the common right kernel.

At depth ten, let N be the span of the four independent vectors
in Section 2. Every nonempty prefix row lies in the annihilator
Q=N^perp, of dimension 1020. The modular certificate proves
L_5=Q and R_3=C^1024. It follows that the full common kernel is
exactly N: any additional common kernel vector would also
annihilate L_5. In addition, the prefix saturation persists.
Indeed L_4 is contained in Q and

    Q = L_5 = sum_a L_4 T_a <= sum_a Q T_a <= Q.

Hence the span of all Q T_a is Q, and L_t=Q for all t>=5.
The same argument with the full space proves prefix persistence
at L=9. Suffix persistence follows from R_3 full: the union of
the column spaces of T_a spans the full space, since it already
contains R_3.

The operator Schmidt flattening factors through the prefix rows
and suffix columns as described in CARRY_TENSOR.md. When R_u
is full its rank is precisely dim L_t. Therefore at t>=5,
u>=3 the rank equals 512 for L=9 and 1020 for L=10. This is
a uniform-in-register-width statement. There is a corresponding
exact hard and mean binary quantum crossing price of nine or
ten, respectively, under the unknown-input channel contract,
free classical communication, and no initial cross-cut resource:
the Choi rank lower bound rounds up, and the one-carry-per-adder
protocol attains that number. The rank deficiency at ten does
not yet save a whole transmitted binary wire.

**Certificate arithmetic.** All local tensor entries are
computed as exact int64 integers with small 4-by-4 products.
The maximum absolute entry is 123 at depth nine and 247 at
depth ten. To evaluate the modular Gram updates efficiently,
the script uses ordinary binary64 BLAS matrix products on
integer-valued operands. With D=2^L, M=max |T_a[i,j]| and
entries of the current modular Gram in [0,1008], the sum of
absolute products for the entire update is bounded by

    16 D^2 M^2 (1009-1).

The verified bounds are 63963270217728 and 1031749660311552,
both below 2^53. Hence all multiply/add intermediate integer
results of the usual dot-product implementation are exactly
representable. Casting the update back to int64 is checked,
then exact modular reduction and elimination are used. No
floating eigenvalue, approximate rank, or tolerance enters the
certificate. One can replace the binary64 products by exact
integer matrix products (the same bound fits int64) for a
slower BLAS-independent replay. The receipt commits the
little-endian integer tensor and final modular Gram hashes,
as well as the pivot-sequence hashes.

## 4. Overlapping kernel constraints via leading words

The previous eleven-layer construction and the three
forbidden six-carry sequences of CARRY_STATIONARY.md supply
the additional product words

    02021202020, 12121202020, 12121202121

in the same four-letter alphabet. They correspond to odd
carry strings 001000, 111000 and 111011 with summed even
outgoing carries. Their first nonzero computational words
are 00001000000, 10101000000 and 10101000101.

Let F consist of the following seven binary words:

    0000000000
    0000000101
    0000100101
    1010100101
    00001000000
    10101000000
    10101000101

For an L-bit history w containing any member of F as a
contiguous substring, choose one occurrence and embed the
corresponding product kernel vector on that interval. Fix
all other coordinates to the computational bits of w.
This gives a common right-kernel vector with first nonzero
coordinate exactly w, having coefficient one. Selecting one
such vector per forbidden-containing word gives independent
vectors by triangularity, even if the occurrence intervals
overlap and the local carry bases disagree. Let B_L count
the histories avoiding every word of F. The common kernel
has dimension at least 2^L-B_L.

Every nonempty prefix row is orthogonal to these kernel
vectors. Thus it suffices to keep at most B_L dimensions on
a paired spatial bond. This proves the rank bound, and also
describes an exact linear quotient: eliminate the forbidden
leading coordinates from each row in reverse lexicographic
order using its kernel equations. The remaining coordinates
parametrize the row. An MPO can equivalently insert the
projection onto the common annihilator at each bond.
The dimension upper bound is constructive, but no polynomial
time algorithm in L for forming that quotient is asserted.

## 5. The finite automaton and the exponential bound

A state is a proper prefix of a word of F. The empty string
is the starting state. When a bit is appended, discard the
transition if the result ends in any forbidden word.
Otherwise retain its longest suffix that is a proper prefix
of a forbidden word. This is a deterministic finite automaton
with 34 states. It counts every allowed binary history
exactly once. If M is its integer transition-count matrix,

    B_L=e_empty^T M^L 1.

The exact counts are:

| L | B_L, new rank upper bound |
|---:|---:|
| 9 | 512 |
| 10 | 1020 |
| 11 | 2030 |
| 12 | 4040 |
| 20 | 995759 |
| 22 | 3945948 |
| 32 | 3855904986 |

To obtain an all-depth bound without extrapolating finite
counts, set w=M^32 1. The checker evaluates this integer
vector and verifies

    w>0,  max(w)<3 min(w),
    100000 M w <=199067 w.

The minimum entrywise integer slack in the last inequality
is 1124336590. Positivity and induction imply

    B_L <= (w_empty/min(w)) (199067/100000)^L
        <= 3 (1.99067)^L.

This proves the advertised exponential upper bound for
every L. In bits, the asymptotic exact paired-order bond
bound is 0.9932541 L + log2(3), compared with the old
bound 0.9989537 L + log2(3). The proof gives no matching
lower bound, and there may be further kernel relations.

## 6. Reproduction and remaining mathematics

From this directory, Python 3.10+ and NumPy suffice:

    OPENBLAS_NUM_THREADS=4 python carry_minimal_checks.py > regenerated_minimal.json
    cmp carry_minimal_receipt.json regenerated_minimal.json

The local run passed 4096 exact zero-product checks, 50
direct tensor-index comparisons, four modular Gram rank
certificates and the integer forbidden-word certificate.
Only the previously missing depths nine and ten are
evaluated for ranks. No repeated depth-one through eight
campaign, stationary purity solve, compiler benchmark,
GPU or QPU run was performed. The checker and receipt were
hashed on the local execution environment; the remote files
match those hashes. Independent review and Lean
formalization of the new arguments are still open.

The next mathematical target is a characterization of the
full common kernel or the exact effective carry quotient
at arbitrary depth, including linear combinations that
cannot be expressed as embedded product witnesses. The
temporal upper bound on exact rank does not by itself
give an upper bound on the optimal quantum crossing price
or a lower bound on approximate contraction complexity.
The separate problem of an exponential upper bound on
stationary purity in temporal depth remains unresolved by
this work. The P versus BQP question is unchanged.
