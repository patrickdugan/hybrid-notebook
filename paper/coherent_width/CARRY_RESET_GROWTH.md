# Rank-one resets, the exact carry growth constant, and matrix-valued primitive duals

Continuation of [CARRY_ROW_GROWTH.md](https://github.com/patrickdugan/hybrid-notebook/blob/5ea560f9252837c1483fe96b258fd7e3bcc287cc/paper/coherent_width/CARRY_ROW_GROWTH.md).
Baseline 949a21dea3d5297b11bafe33854cd830221b6192.
We preserve the earlier primitive, row-growth, Lean and temporal spectral
results. The chain has fixed addition and all-wire Hadamard interleavers.

## 1. Results

Write r_L=dim K_L^perp for the full local carry quotient rank. We prove
the stronger all-depth lower bound

    r_L >= 638^floor((L+1)/11)       (L>=0).

In particular its exponential growth constant is at least 638^(1/11),
between 1.7988033 and 1.7988034, improving the previous 1.397035
lower bound. This requires a single modular rank certificate on a
1024-by-1024 endpoint matrix and a rank-one separator identity. It does
not require a new full Gram rank or stationary solve.

More generally the exact growth constant exists and is computable
to any specified accuracy by endpoint rank calculations:

    mu = lim_(L->infty) r_L^(1/L)
       = sup_(n>=0) b_n^(1/(n+1)),

where b_n is the rank of one fixed-endpoint contraction defined below.
For every n>=4,

    0 <= log2(mu) - log2(b_n)/(n+1) <= 9/(n+1).

The error bound is uniform and deterministic. Computability here makes
no claim about polynomial time in the requested accuracy. The
previous 20(1.98664)^L upper bound still applies, so mu<=1.98664.

For the primitive relation problem, we construct two independent
degree-16 primitive classes of the full kernel with explicitly
non-product dual covectors. An exact 2-by-2 pairing matrix with
determinant -2 certifies this without constructing the degree-16
kernel or a dense carry tensor at that depth.

A separate two-letter counterexample shows that individually
certified matrix-valued two-way lifts on the primitive plane need not
compose. We give a sufficient coefficient-space closure condition
which corrects this problem. Exponential growth of the full
primitive quotient remains open. Our one-block certificate proves
feasibility of non-product duals, not exponential pumping and not
independence from every previously certified product dual.

## 2. Rank-one separator and growth

Use the integer physical matrices

    B_(c,d)=A_(d,c) W,    W=2(H tensor H),

with physical index x+2y as in CARRY_FULL_PRIMITIVE.md. For incoming
and outgoing n-bit temporal histories c,d put

    U_n(c,d)=B_(c_n,d_n)...B_(c_1,d_1).

The extra rightmost W changes no kernel. The rank r_n is the column
rank of the matrix with column d and rows (c,physical output,physical
input). Equivalently it is the dimension of the row space of all
physical matrix elements over all incoming histories. Set r_0=1.

There is an explicit rank-one local matrix

    B_(0,1)=s t,   s=(0,1,0,0)^T,   t=(1,-1,-1,1).

In particular t s=-1. Define the endpoint matrix, with rows c and
columns d,

    M_n[c,d]=t U_n(c,d) s,   b_n=rank_C M_n,

including M_0=[-1] and b_0=1. Its rows belong to K_n^perp, so b_n<=r_n.

### 2.1 Supermultiplicativity with one separator

In M_(n+m+1), fix the incoming and outgoing carry at temporal
position n+1 to 0 and 1 respectively, leaving all other coordinates
free. Its submatrix, up to row and column ordering, is exactly
M_n tensor M_m. Indeed its entries are

    t U_m(c_right,d_right) (s t) U_n(c_left,d_left) s
       = M_m[c_right,d_right] M_n[c_left,d_left].

Thus

    b_(n+m+1) >= b_n b_m       (n,m>=0).

This restriction of incoming/outgoing history coordinates is an
algebraic rank witness. It is not an instruction to perform an
intermediate carry measurement in the original physical circuit.

Set c_j=b_(j-1) for j>=1, and c_0=1. The sequence c_j is
supermultiplicative, positive, and at most 2^(j-1) for j>=1.
Its growth rate exists by the superadditive lemma applied to log c_j.
In particular b_10>=638 implies

    b_L>=638^floor((L+1)/11).

The statement for all L includes arbitrary residual depths because
c_1=b_0=1. This lower bound also holds for r_L.

### 2.2 A bounded physical endpoint overhead

The fixed pair s,t is sufficient to compare all physical endpoint
contractions with b_n. Let c,d be two-bit histories in little-endian
chronological order. Take the four pairs

    (c,d)=(0,0),(0,1),(0,2),(1,0).

Their kets U_2(c,d)s form the following row-displayed basis:

    ( 1, 0, 1, 3)
    (-1, 0,-1, 1)
    ( 0,-1, 0, 0)
    ( 1, 0,-1, 1).

Their bras t U_2(c,d) form the row basis:

    ( 5, 3,-1,-3)
    (-1, 1, 1,-1)
    (-1, 1,-3,-1)
    ( 3, 3, 3, 3).

The respective determinants are 8 and -192, checked over the
integers. Denote the four kets by s_i and bras by t_j.

The 16 matrices [t_j U_n(c,d) s_i] together span the full row space
of the degree-n carry contraction. Each such matrix is an exact
submatrix of M_(n+4): fix its first two incoming/outgoing bits to
the chosen ket boundary pair and its final two bits to the chosen
bra boundary pair. The two sets of boundary histories are
independent of the middle histories. Therefore

    b_n <= r_n <= 16 b_(n+4).

The upper inequality follows by stacking the 16 endpoint matrices:
their combined rank is at most the sum of their individual ranks.
It does not assume that the 16 row spaces are independent.

### 2.3 Exact growth constant and finite approximation guarantee

Since K is a homogeneous two-sided ideal, K_(n+m) contains
K_n tensor E^m + E^n tensor K_m. The quotient by this contained
space has dimension r_n r_m, so r_(n+m)<=r_n r_m.
The subadditive lemma gives

    mu=lim r_n^(1/n)=inf_(n>=1) r_n^(1/n).

Both limits are positive. Comparing b_n<=r_n<=16 b_(n+4) with
the supermultiplicative limit above proves

    mu=lim_(n->infty) b_n^(1/(n+1))
       =sup_(n>=0) b_n^(1/(n+1)).

For n>=4, r_(n-4)>=mu^(n-4), including the degree-zero case.
Hence mu^(n-4)<=16 b_n. Multiplication by mu^5<=2^5 yields

    b_n <= mu^(n+1) <= 512 b_n.

Taking logarithms proves the stated nine-bit overhead bound.
It provides a certified approximation to the exponent from any
exact b_n, with an error that decreases as 1/n. A rational rank
algorithm gives an explicit finite procedure, even though its
matrix dimension grows exponentially. We do not claim that a
modular rank is an exact rational rank; a modular lower bound
supplies the lower side only.

There is also the uniform quasi-multiplicative inequality

    r_(n+m+9) >= r_n r_m / 256.

Use the endpoint comparison, the one-separator inequality and
b<=r. These arguments identify a common asymptotic rate without
assuming a finite presentation of K or a rational Hilbert series.

### 2.4 Targeted numerical certificate

The checker constructs just M_10. It propagates one physical
ket at each incoming/outgoing history pair; it does not store a
full 4-by-4 physical matrix at every pair. The integer amplitude
bound 4^10 is below 2^31. The final endpoint matrix has maximum
absolute entry 809. Twenty-five entries are independently checked
by direct physical products.

Exact elimination over the prime field F_1009 gives rank 638.
A nonzero minor modulo this prime is a nonzero integer minor,
so b_10>=638 over Q and C. No assertion of exact rational equality
is needed. The endpoint, reduced-matrix and pivot-sequence hashes
are in the receipt. The rational inequalities

    17988033^11 < 638 * (10^7)^11 < 17988034^11

certify the lower growth base to the stated bracket.

| L | New local quotient rank lower bound |
|---:|---:|
| 10 | 638 |
| 21 | 407044 |
| 32 | 259694072 |
| 43 | 165684817936 |
| 64 | 105706913843168 |

These are bounds on the local contraction with arbitrary incoming
histories and physical endpoints. Actual spatial OSR still depends
on reachability from its spatial boundary states; we do not use
the new lower bound as a spatial OSR, approximate communication,
purity or classical decision-runtime bound.

## 3. One non-product middle block can certify primitive duals

Let F=S^T and R=S where the row matrix S is

    S=[[1,0,0,-1],[0,1,0,1]].

A matrix-valued block function L(d) in Mat_2(C) has a two-way
certificate if some matrices X_c,Y_c satisfy

    F L(d) = sum_c U_n(c,d) F X_c,
    L(d) R = sum_c Y_c R U_n(c,d)            (all d).

The coefficients are ordinary linear row-lift coefficients;
there is no assumption that L(d) is unitary or that this
representation is a quantum operation.

Let p=ell(11100), q=ell(11000), where ell is the earlier
four-letter mask convention. Their first-deleted and last-deleted
covectors p',q' both have mask word 1100. Take r=(1,-1)^T and
l=(1,0). We verify four endpoint identities with independent
incoming-history-dependent physical coefficients:

    sum U_4(c,d) A_c = p'(d) F,
    sum C_c U_4(c,d) = q'(d) R,
    R sum U_5(c,d) x_c = p(d) r,
    sum y_c U_5(c,d) F = q(d) l.

The first two are full physical lifts; the latter two only
require the indicated restricted projections. The checker
provides their explicit sparse integer coefficients with nonzero
scales 16,16,32,32.

For a single two-way block L define the scalar covector

    lambda = p tensor [l L(d) r] tensor q.

Deleting the first endpoint leaves a row in K_(n+9)^perp:
substitute the first endpoint identity into each F X_c r
in the forward block certificate. Contract the result against
the actual suffix operators and y coefficients using the fourth
endpoint identity. This yields exactly p' tensor [l L r] tensor q
as a linear combination of rows of the full contraction.
For the last-deleted word, substitute the second endpoint
identity into each l Y_c R in the backward block certificate,
then use the third identity on the full prefix. This yields
p tensor [l L r] tensor q' in the same row space. No composition
of two matrix-valued middle blocks is used.

Thus lambda annihilates E tensor K_(n+9)+K_(n+9) tensor E.
It defines a functional on Q_(n+10)(K). If its pairing with
a relation in K_(n+10) is nonzero, the corresponding class
is primitive even relative to arbitrary earlier entangled
kernel vectors.

### 3.1 Two explicit witnesses at degree 16

Use n=6. In little-endian outgoing-history indexing, the
following two scalar middle covectors have exactly six
nonzero entries each:

    f_1: (6,1),(22,-1),(24,1),(26,-1),(30,1),(38,-1)
    f_2: (12,-1),(44,1),(48,-1),(50,1),(52,1),(60,-1).

For each, take L_i(d)=-f_i(d) E_01. Since l E_01 r=-1, this
gives l L_i(d) r=f_i(d). The sparse integer X,Y witnesses with
scales 128 and 384 are in carry_memory_witnesses.json. They
were proposed by a small modular search and solved over Q;
the independent verifier uses only integer products and
checks every equation. Nonzero two-by-two minors at the
chronological split after two letters prove f_1 and f_2 are
not tensor products of one-letter covectors.

Choose the two physical product-null words

    w_1 = 02021 330331 33121,
    w_2 = 02021 331331 33121.

The product alphabet is unchanged (0,1,2,3 denote e0,e1,+,-).
The prefix maps the whole four-dimensional physical space
into Z=span(e1,e3); each six-letter middle word maps Z into Z
for every incoming history; the suffix kills Z. The checker
verifies these exact physical containments on all 192
relevant incoming histories. Thus both w_i give vectors in K_16.

The prefix and suffix pairings with p,q are both one. The
two new duals against the two product-null vectors have pairing

    [[0,1],[2,-3]],    determinant -2.

This certifies dim Q_16(K)>=2 via two non-product duals. It
does not assert that these classes increase the span beyond
all earlier certified masks or give the exact degree-16
primitive dimension.

## 4. A precise obstruction to naive memory pumping

It is tempting to multiply the individually lifted matrix
functions L_1(d1), L_2(d2) and infer a longer lift. The
history-dependent matrices X_c need not commute with the
previous memory output. The following exact example, using
the very same plane F,R, disproves that implication.

Let A(0)=E_01, A(1)=0 and C(0)=0,
C(1)=[[1,0],[1,0]]. Both functions have individual forward
and backward one-letter lifts. With common scale two, their
nonzero coefficients are

    X_A(0)=E_11,       Y_A(0)=E_00,
    X_C(1)=E_00,       Y_C(1)=[[1,1],[1,1]].

However the temporal product D(d1,d2)=A(d2) C(d1) is supported
only at (d1,d2)=(1,0) and equals E_00 there. It has neither
a forward nor a backward lift on F,R.

For a direct rational obstruction, use the following arrays of
four physical vectors, indexed by the little-endian two-bit d:

    f=[(0,0,0,0),(1,0,-1,0),(0,0,0,0),(1,0,0,0)],
    g=[(1,-1,-2,0),(1,1,0,0),(0,0,0,0),(0,0,0,0)].

Every forward source word U_2(c,d) F is annihilated after
summing against f(d), and every backward source R U_2(c,d)
is annihilated after summing against g(d). The proposed
targets F D(d), D(d) R have nonzero pairings (1,0) in both
directions. This is an exact linear separating witness,
verified for all four c and both source basis vectors.
Consequently even a pair of perfectly valid matrix-valued
block certificates need not compose. Extrapolating a finite
block-pairing rank without a composition proof would be
invalid.

### 4.1 A sufficient condition that does compose

Let A_F,A_R be finite-dimensional linear spaces of memory
matrices, both containing identity. For every block M(d) in
a proposed pump family, impose the stronger equations:

    for every X in A_F, there are X_c in A_F with
      F X M(d)=sum_c U(c,d) F X_c;

    for every Y in A_R, there are Y_c in A_R with
      M(d) Y R=sum_c Y_c R U(c,d).

Each identity holds simultaneously for all d. It suffices
to test basis matrices X,Y because the equations are linear.
The spaces need not be algebras. Induction now composes
them: expand the last block using the first equation, and
use the earlier forward certificate with boundary X_c.
For the backward direction expand the first block using
the second equation and use the later certificate with Y_c.
Because every new boundary coefficient stays in the chosen
space, the induction closes. Taking initial X=Y=I gives
valid two-way lifts of arbitrary temporal products.

Combined with the fixed endpoint identities of Section 3,
this is a sufficient certificate for multi-block primitive
duals. An exponentially large independent pairing family
would additionally need compatible null product words and
a proved rank growth of the pairings. The current finite
certificate does not satisfy such a pumping argument. An
exploratory search over small two-dimensional memory coefficient
spaces did not produce the desired repeatable separating
pair; it is not a complete obstruction to all such spaces.
The exact non-compositionality example identifies why the
unconstrained matrix block search alone is insufficient.

## 5. Reproduction and scope

Python 3.10+ and NumPy suffice:

    OPENBLAS_NUM_THREADS=1 python carry_reset_checks.py > regenerated_reset.json
    cmp carry_reset_receipt.json regenerated_reset.json
    OPENBLAS_NUM_THREADS=1 python carry_memory_single_checks.py > regenerated_memory.json
    cmp carry_memory_single_receipt.json regenerated_memory.json

The first local check ran in 3.84 seconds (approximately 150 MiB
peak RSS), the second in 1.51 seconds (approximately 95 MiB peak
RSS) on the execution environment. The reset verifier checks the
two determinants, 2337 rank-one factorization identities, 25 direct
depth-ten endpoint entries, the exact modular rank, 64 one-letter
lift equations and 16 annihilator equations. The memory verifier
checks 2432 integer scalar equations, 192 null-containment
products and the non-product minors and pairing determinant.
Only the single new endpoint matrix is ranked. No previous
stationary solve, full temporal-rank sweep, compiler benchmark,
GPU or QPU computation is repeated.

All source, sparse witnesses and receipt bytes are pinned by
SHA-256. The analytic implications, growth rate theorem and
composition lemma await independent review and Lean formalization.
The earlier Lean integer pumping certificate is unchanged.
The exact Hilbert series, full primitive exponential growth,
spatial reachability, actual point-algebra index and temporal
purity decay remain open. Nothing here resolves P versus BQP.
