# Exponential local carry entropy: a fixed-dimensional replica certificate

Companion to [Rank-one resets and the exact carry growth constant](https://github.com/patrickdugan/hybrid-notebook/blob/4f380f8df6ee96b10e6ae300965ceae45cedcb56/paper/coherent_width/CARRY_RESET_GROWTH.md)
and the earlier spatial stationary-spectrum notes. Baseline
4f380f8df6ee96b10e6ae300965ceae45cedcb56.
All earlier results are retained.

## 1. Main results

Let F_L be the local carry contraction with arbitrary incoming
and outgoing L-bit temporal histories and both physical endpoints
of one paired site. Let rho_L be its normalized column Gram,

    rho_L = F_L^* F_L / Tr(F_L^* F_L),
    p_L = Tr(rho_L^2).

This density matrix lives on the outgoing temporal-history
space. Its rank is the dimension of the full local carry quotient,
denoted r_L in CARRY_RESET_GROWTH.md. It is **distinct** from the
stationary spatial Choi Schmidt spectrum of the physical adder chain.

For homogeneous addition or homogeneous subtraction, there exists a
unique dominant scalar pole exponent lambda, with

    0.5548 < lambda < 0.5549,
    p_L = c lambda^L + O(0.5548^L),   c>0.

An explicit all-depth bound, improving the preceding asymptotic
rank-growth rate and the finite-size lower counts at many depths, is

    p_L <= (101/100) (5549/10000)^L.

For **arbitrary sequences of addition and subtraction signs**,

    p_L <= (57/100)^L.

Consequently the exact local quotient rank grows exponentially,
and this survives fixed relative Hilbert-Schmidt approximation.
For homogeneous addition the exact rank-growth constant mu of
CARRY_RESET_GROWTH.md now satisfies

    1.802126509... < 1/lambda <= mu <= 1.98664.

The strict numerical inequality is understood as the exact bound
lambda<5549/10000, hence 1/lambda>10000/5549. The collision entropy
rate of the homogeneous local density is exactly -log2(lambda),
between 0.84970029 and 0.84996031 bits per layer (displayed decimal
endpoints are approximate; the rational bracket on lambda is exact).

The proof requires two 76-dimensional integer transfer matrices,
a degree-52 vector-annihilator certificate, and bounded matrix-power
checks. No growing-depth local rank sweep, stationary Gram solve,
or compiler benchmark is required.

We also obtain a coherent communication lower bound for the
explicit recorded-history isometry in Section 6. That contract exposes
the outgoing carries as quantum outputs. These results alone do not
give lower bounds on the original stationary paired spatial OSR,
temporal purity of that spatial cut, or unrestricted classical
simulation. The full primitive quotient's exponential growth
remains open.

## 2. Four-replica temporal transfer

Use the chronological local matrices of CARRY_FULL_PRIMITIVE.md,
including their harmless extra rightmost Walsh matrix. For one
sign s in {+1,-1}, write

    z = y+s(x+c),
    A_(c,d)|x,y> = 1[floor(z/2) mod 2=d] |x,z mod 2>,
    W = 2(H tensor H),
    B_(c,d) = A_(c,d) W.

Here x,y,c,d are bits. For subtraction d is the borrow bit.
For a fixed c the two partial permutations split the columns of
one reversible permutation. In particular

    sum_d B_(c,d)^* B_(c,d) = 4 I.

Define the transformed outgoing basis matrices

    C_(c,e) = B_(c,0) + (-1)^e B_(c,1),
    U_(c,e) = C_(c,e)/2.

For fixed c,e this is a signed permutation followed by H tensor H,
so U_(c,e) is a real orthogonal 4-by-4 matrix. The checker verifies
the integer identity C^T C=4I for every sign, c and e.

For L-layer histories c,e, let U(c,e) be the chronological
product of the appropriate U matrices. Transforming the outgoing
carry histories by tensor powers of H and rescaling by a common
scalar does not change the normalized singular values of F_L.
In the transformed basis rho_L has entries

    rho_L[e,f] = 2^(-2L) sum_c tau_4(U(c,f)^* U(c,e)),

where tau_4 is the normalized physical trace. Indeed the trace of
this matrix is one: there are 2^L choices of either history and
each U(c,e) has normalized squared Hilbert-Schmidt norm one.
In particular its diagonal is exactly 2^(-L).

Purity therefore equals the average over four independent histories
c,b,e,f of the product of the two normalized physical overlaps.
Let

    v = sum_(i,j=0..3) |i,i,j,j>,
    K_s = (1/16) sum_(c,b,e,f in {0,1})
                    U_(c,e) tensor U_(c,f)
                    tensor U_(b,e) tensor U_(b,f).

The tensor factors have the displayed order; v has squared norm
16. Since the matrices are real, the normalized overlap is
(1/4) times the contraction with a pairwise maximally entangled
vector on both input and output indices. Expanding the averages
layer by layer gives the exact identity for an arbitrary sign word:

    p_L = <v,K_(s_L)...K_(s_1) v>/16.                 (1)

This is a temporal four-replica contraction of **one physical site**.
In contrast, the earlier P_L for a spatial half-cut requires a
spatial stationary limit. No identification of the two quantities
is made.

All K_s are averages of orthogonals. Thus they have Euclidean norm
at most one; the stronger exponential contraction below follows
from their actual integer entries.

## 3. Exact reduction to 76 dimensions and uniform contraction

The simultaneous exchanges of the two c labels and the two
outgoing e,f labels commute with K_s. Their permutations of the
four physical tensor factors generate the Klein four-group,
and v is fixed by both generators.

On the 256 physical four-tuples, its orbit sizes are one, two
and four, with respective multiplicities 4,18,54. The fixed space
has dimension 76. Represent an invariant vector by its constant
coordinate on each orbit. Give these coordinates the weighted
inner product with diagonal weights w_i equal to the orbit sizes.

The integer matrix obtained by summing the sixteen tensor products
of C in the definition of K_s has every entry divisible by four.
Divide by four and sum the columns over each orbit to obtain
an integer matrix M_s. The checker verifies equal row sums within
each orbit, so the restricted K_s is exactly M_s/64 in these
weighted coordinates. The compressed v still has squared norm 16.

For any integer matrix A on the orbit coordinates,

    F4(A) = sum_(i,j) (4 w_i / w_j) A_ij^2

is four times the squared Frobenius norm in an orthonormal basis
of the fixed space. Every coefficient 4 w_i / w_j is integral.
Frobenius norm bounds the operator norm.

### 3.1 Homogeneous bound

Take M=M_+. Exact repeated squaring gives the certificate

    F4(M^1024) * 10000^2048 < 4 (64*5549)^2048.

Hence the operator norm of K_+^1024 on the invariant space is
less than (5549/10000)^1024. For every 0<=r<1024, the checker
also verifies

    ||M^r v||_w^2 * 10000^(2r) * 10000
        <= 16 * 10201 * (64*5549)^(2r).

These are integer inequalities. Write L=1024a+r, apply the
block contraction a times, and use the residue estimate.
Cauchy-Schwarz in (1) gives

    p_L <= (101/100) (5549/10000)^L.                (2)

The worst residue in the certificate is r=1. The outward
millionth bound on its squared norm ratio relative to the rate
alone is 1.014894, below 1.0201. The squared Frobenius ratio
for the length-1024 power is at most 0.931902.

For the homogeneous negative sign, A^(-)_(c,d) is the transpose
of A^(+)_(c,d). This follows by reversing the partial binary
addition with the same incoming bit and recorded outgoing bit.
Consequently C^- = H2 (C^+)^T H2, H2=H tensor H. Conjugating
K_+^T by H2 on every physical replica gives K_-. The vector v
is invariant under that simultaneous conjugation. Its scalar
moments (1) are therefore identical for the two homogeneous
signs. The same bound (2) holds.

### 3.2 Arbitrary sign strings

For all 256 sign words of length eight, let A be the corresponding
integer product of the M_s, in chronological matrix order.
The checker verifies

    F4(A) * 100^16 < 4 (64*57)^16.

The maximum outward millionth bound on this squared Frobenius
ratio is 0.975033. For all 255 sign words of lengths 0,...,7,
including the empty word, it verifies

    ||A v||_w^2 * 100^(2r) <= 16 (64*57)^(2r).

Partition any sign word into an initial remainder of at most
seven layers and subsequent eight-layer blocks. Submultiplicativity
of operator norm applies to every block, regardless of its sign
pattern or its interaction with the preceding blocks. Equation (1)
therefore gives

    p_L <= (57/100)^L.                            (3)

All products in the mixed-sign check are int64 with a verified
absolute dot-product accumulator bound of 3204045602816,
well below 2^63. The powers in the homogeneous certificate and
the weighted norm sums use unbounded integer arithmetic.
The exact claims do not rely on a floating singular value or
an observed depth-dependent slope.

## 4. A simple dominant scalar pole and the exact entropy exponent

Here work with M=M_+, using the same invariant space and weighted
inner product. An exact Krylov calculation proposed a monic
integer polynomial g of degree 52, with g(0)=0. Its ascending
coefficients are in carry_local_entropy_poly.json. The verifier
checks the identity g(M)v=0 directly, so neither minimality of
that polynomial nor numerical spectral fitting is assumed.

Put m_n=<v,M^n v>_w. The formal power series sum_n m_n x^n
has denominator q(x)=x^52 g(1/x). Its numerator is given by the
first 52 coefficients of q times that series, because the
annihilator enforces the recurrence at all later indices.
Since g(0)=0, both the numerator and denominator have degree
51 in the tested certificate.

Exact reduction modulo prime 1009 preserves both degrees and
gives polynomial gcd of degree zero. By the integer polynomial
factor lemma, any common nonconstant rational factor would
remain nonconstant modulo this prime (both leading coefficients
remain nonzero). Hence the rational numerator and denominator
are coprime. There is no cancellation of a denominator root.

The verifier evaluates q at the rational points

    x_lo = 10000/(64*5548),
    x_hi = 10000/(64*5549),

with signs respectively negative and positive. Thus a positive
reciprocal root gives a genuine pole at a reciprocal eigenvalue
of M, with normalized eigenvalue lambda in (0.5548,0.5549).
For clarity, because the formal series equals the finite
resolvent pairing of M, its uncancelled pole is necessarily a
reciprocal eigenvalue of M. The certificate does not infer
an eigenvalue merely from an arbitrary annihilating polynomial.

A second exact norm certificate at h=128 is

    F4(M^128) * 10000^256 < 8 (64*5548)^256.

The outward millionth bound on the squared Frobenius ratio
relative to rate (5548/10000)^128 is 1.318873, strictly below
two. By unitary triangularization of the invariant-space
matrix in its weighted orthonormal coordinates, the sum of the
squared moduli of its eigenvalues raised to the 128th power is
at most its squared Frobenius norm at that power. Thus at most
one eigenvalue, counted with algebraic multiplicity, has modulus
at least 0.5548. The genuine pole found above belongs to that
eigenvalue. It is real, positive and algebraically simple.

All other eigenvalues have strictly smaller modulus than 0.5548.
In finite dimension their polynomial Jordan factors can be
absorbed into an O(0.5548^L) remainder, since the inequality of
moduli is strict. Equation (1), coprimality, and positivity
of every p_L imply

    p_L = c lambda^L + O(0.5548^L), c>0.          (4)

Indeed the pole residue produces a nonzero coefficient c;
a negative real coefficient would make large-L purities
negative. Homogeneous subtraction has the same moments by
the transpose identity.

It follows that the homogeneous local collision entropy
S_2(rho_L)=-log2 p_L satisfies S_2(rho_L)/L -> -log2 lambda.
The same proof shows that lambda is the unique dominant
eigenvalue of the restricted transfer. It does not claim that
this is the growth exponent of the rank itself, since higher
Rényi entropies and support size need not have the same rate.

## 5. Robust rank lower bounds

For a PSD unit-trace density matrix with squared eigenvalue
sum p, the sum of its largest r eigenvalues is at most
sqrt(r p), by Cauchy-Schwarz.

Let a rank-r matrix X approximate F_L in relative Frobenius norm:

    ||F_L-X||_F <= epsilon ||F_L||_F.

The singular-value variational principle then requires the
top r squared normalized singular values of F_L to have sum
at least 1-epsilon^2. Consequently

    r >= (1-epsilon^2)^2 / p_L.

For any fixed 0<=epsilon<1, (2) and (3) give respectively

    r >= (100/101) (1-epsilon^2)^2 (10000/5549)^L
        (homogeneous signs),

    r >= (1-epsilon^2)^2 (100/57)^L
        (arbitrary signs).

This is an exponential obstruction to low-rank approximation of
the **local temporal carry contraction**, at fixed relative error.
It is stronger than an exact rank lower bound alone.
At epsilon=0 the homogeneous certified lower counts are:

| L | Local quotient rank lower bound |
|---:|---:|
| 16 | 12,254 |
| 32 | 151,637,786 |
| 64 | 23,223,958,037,331,612 |

The degree-64 bound exceeds the preceding rank-one-reset count
by over two orders of magnitude, primarily through the improved
finite-size prefactor rather than a large change in asymptotic rate.
At depths where the reset certificate is stronger (for example L=10),
retain the maximum of the two rigorous lower bounds.
For the fixed all-addition quotient, (4) and the already established
existence of mu imply mu>=1/lambda. The forbidden-word upper bound
remains 1.98664. No exact identification of mu or the Hilbert
series is asserted here.

## 6. Operational lower bound with an exposed record interface

This section prices a specified local coherent process, rather
than the original closed-history adder circuit.

For each incoming-history computational word c, the physical
partial matrices D_(c,d)=B_(c,d)/2 form a complete two-outcome
Kraus family. Their products across L layers give a complete
history instrument. Retain every record coherently to define
the isometry

    |c> |psi> -> |c> sum_d |d> D(c,d)|psi>,

where D(c,d) is the chronological physical product.
The incoming control register and physical system initially
belong to Alice. Bob must receive the full outgoing record
as a quantum system; the other output systems stay with Alice.
No shared entanglement or free nonlocal quantum operation is
allowed. Classical communication is free, and count every
transmitted binary quantum wire in either direction.

Test this channel on the uniform coherent incoming register
and a local maximally entangled physical input/reference pair.
The target pure state's reduced density on Bob's record is
rho_L up to the local outgoing basis change. Indeed its
amplitudes are the normalized local carry tensor, and the
Kraus completeness gives the required unit norm.

Any implementation with hard crossing cap b produces, after
refinement of local instruments and discarded environments,
a mixture of pure outputs of Schmidt rank at most 2^b.
Each binary crossing can multiply Schmidt rank by at most two.
If the half diamond distance of the implemented channel is
at most delta, the target projection accepts its output with
probability at least 1-delta. The preceding spectral estimate
therefore gives

    2^b >= (1-delta)^2 / p_L.

For example at delta=0.1 the following are certified lower
bounds on the number of binary crossings:

| L | Homogeneous signs | Arbitrary signs |
|---:|---:|---:|
| 16 | 14 | 13 |
| 32 | 27 | 26 |
| 64 | 55 | 52 |
| 128 | 109 | 104 |
| 256 | 218 | 208 |

The exact channel has an upper bound L crossings by forming
the record locally and sending it to Bob. These lower bounds
are uniform in depth. They permit arbitrary adaptive LOCC
within the declared contract.

For variable-length protocols let B be the branch crossing
count, and let p_star be either applicable upper bound from
(2) or (3). For L>=1 put s=log2(1/p_star)>0 and x=sqrt(p_star).
The branch acceptance is at most min(1,x 2^(B/2)).
Convexity on [0,s], and the trivial bound one beyond s,
give the affine upper envelope

    min(1,x 2^(B/2)) <= x + (1-x) B/s.

Taking expectations proves on the tested input

    E B >= s max(0,(1-delta-x)/(1-x)).

This also lower-bounds worst-input mean cost. For fixed
delta<1 the homogeneous lower rate is asymptotically
(1-delta) log2(10000/5549) crossings per layer and the
arbitrary-sign rate is at least
(1-delta) log2(100/57). The square-root correction vanishes
exponentially and the homogeneous constant prefactor costs
only a constant in s.

Exposing an outgoing history is an additional quantum
interface condition. The actual closed-history paired-cut
circuit sums histories over space and may have unreachable
or unobservable virtual directions. An operational claim
for that different channel needs an independent spatial
reachability argument.

## 7. Verification and next mathematics

Python 3.10+ and NumPy suffice:

    OPENBLAS_NUM_THREADS=1 python carry_local_entropy_checks.py > regenerated_entropy.json
    cmp carry_local_entropy_receipt.json regenerated_entropy.json

The polynomial coefficients were proposed by an exact rational
Krylov solve; the committed checker verifies their full vector
annihilator directly, uses exact modular coprimality and rational
sign evaluation, and needs no symbolic algebra package.
The independent small contraction test computes all 30 sign words
at depths 1,...,4 using the original partial-permutation basis,
then compares their exact Gram purities against (1), covering
74,880 integer tensor entries. It checks the local signed
orthogonality and subtraction transpose identities. All 1024
homogeneous residue checks, 256 mixed blocks and 255 mixed
residues pass. The largest transfer matrix has dimension 76
after the exact orbit reduction; the initial matrix dimension
is 256. The full local CPU replay took about 5.1 seconds and
100 MiB peak memory in the execution environment.

The main remaining question is whether the same exponential
entropy survives contraction with the actual spatial stationary
Gram supports. This result separates the already certified
temporal local-map complexity from the missing spatial
reachability/observability step. It also motivates investigating
primitive dual growth using matrix-valued boundary memory with
a valid two-way closure condition. The exact dominant local
pole and mixed-sign bound do not solve either problem.

No GPU/QPU, growing-depth rank or stationary Gram sweep,
compiler rerun, or additional Astra campaign is used.
The finite certificates and analytic arguments await
independent proof review and Lean formalization.
