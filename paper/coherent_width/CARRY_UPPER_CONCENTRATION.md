# Uniform upper-history concentration from the shift-algebra angle

Continuation of [the exact three-time lower-history law](https://github.com/patrickdugan/hybrid-notebook/blob/a98eeee0140f7df74bdb3b6ca8c5b2e865bee63c/paper/coherent_width/CARRY_THREE_TIME.md).
Baseline a98eeee0140f7df74bdb3b6ca8c5b2e865bee63c.
All preceding certificates remain intact.

## 1. Results

Write D=2^L, omega_L=H_L/D for the normalized stationary upper
incoming-history Gram, and G_L for the normalized lower record
Gram. Both are the actual arithmetic history states. Use the
same paired spatial order and fixed-H interleavers as before.

The following results hold uniformly over every arithmetic
sign word of length L.

1. For the y-register increment S and its Walsh conjugate,
   the normalized Hilbert-Schmidt angle between the centered
   shift algebras is at most 4/5, at every finite width and
   in the infinite upper half-chain.
2. Every four-step product of the infinite upper nonselective
   history channels has only scalar norm-preserving vectors.
   This proves uniform vanishing of time-averaged centered
   correlations against any finite set of fixed tests,
   including under arbitrary changing signs. The homogeneous
   upper history process is consequently ergodic.
3. The exact upper three-record density is calculated below.
   Its entropy is approximately 2.884573184 bits. Its
   von Neumann conditional entropy rate has the uniform
   upper ceiling approximately 0.939949969 bits/layer.
4. For every epsilon>0 there exist Walsh-diagonal projectors
   Q_L, independent of the sign word, such that

       tr(omega_L Q_L) -> 1 uniformly,
       rank Q_L <= 2^((h_W+epsilon)L) eventually,
       h_W = 0.9966581113... .

   In particular tr(G_L Q_L)=rank(Q_L)/D. This is an
   exponential hypothesis-testing separation in the direction
   omega_L versus G_L, with vanishing type-I error. It
   strengthens the earlier constant-positive-mass tests.
5. Product eigenbasis measurements on disjoint three-bit
   upper-history blocks give another high-confidence
   subspace of dimension at most
   2^((0.9615243946...+epsilon)L). These projectors may depend
   on the signs. The exponent is exactly S(omega_3)/3.

For the actual physical stationary spatial Schmidt density
sigma_L=H_L^(1/2) G_L H_L^(1/2), this also proves

    r_delta(sigma_L)/2^L -> 0

uniformly for every fixed 0<delta<1. This is a compression
upper bound, and for homogeneous addition the previous exact
kernel upper bound is stronger. We obtain no exponential
rate of convergence for the high-confidence tests and no
spatial Schmidt-rank lower bound or physical purity upper
bound from this argument. The weighted J_L growth condition
and the lower-history ergodicity problem remain open.

## 2. Exact angle of the cyclic-shift algebras

For this section W_n denotes the normalized Walsh on the n
bits of the y register alone. Let R=2^n, S_n|i>=|i+1 mod R>.
In normalized trace inner product both

    {S_n^k : k mod R},
    {W_n S_n^l W_n : l mod R}

are orthonormal bases of their respective operator subspaces.
Their overlap matrix is real:

    C_n(k,l) = tau_R(S_n^(-k) W_n S_n^l W_n).

It is symmetric, invariant under simultaneous negation of
the indices, with C_n(0,0)=1 and every other entry of row
or column zero equal to zero. Transposition and cyclicity
of trace give the symmetries.

Separate the least significant bit, put d=R/2, T=S_(n-1).
In its computational basis the even and odd powers are

    S_n^(2a)   = diag(T^a,T^a),
    S_n^(2a+1) = [[0,T^(a+1)],[T^a,0]].

The least-bit Hadamard sends a block off-diagonal matrix
[[0,A],[B,0]] to [[A+B,B-A],[A-B,-A-B]]/2.
Multiplying the two block matrices and tracing gives

    C_n(2a,2b)=C_(n-1)(a,b),
    C_n(2a,2b+1)=C_n(2a+1,2b)=0,

    C_n(2a+1,2b+1)=-(1/4)[
       C_(n-1)(a+1,b+1)-C_(n-1)(a+1,b)
       -C_(n-1)(a,b+1)+C_(n-1)(a,b)].

All lower indices are modulo d. Start at C_0=[1].
These are exact scalar recurrences at arbitrary width.

For n>=1 set gamma_n=C_n(1,1), eta_n=C_n(1,-1), and
r_n=sum_l |C_n(1,l)|. The initial three values at n=1
are zero. Row zero and the parity rule give

    gamma_(n+1)=-(1+gamma_n)/4,
    eta_(n+1)=(1+eta_n)/4.

Thus gamma_n<=0 and eta_n>=0, with

    gamma_n=-1/5+(-1/4)^(n-1)/5,
    eta_n=(1-4^(-(n-1)))/3.

For the exceptional odd row k=1, each nonzero term of
the previous row 1 occurs twice with magnitude scaled by
1/4, except the two terms combined with row zero. Those
two combinations are 1+gamma_n and 1+eta_n, respectively,
up to signs and the same factor 1/4. They are nonnegative.
Consequently

    r_(n+1)=(1+r_n+gamma_n)/2,
    r_n=4/5-(2/3)2^(-(n-1))-(2/15)(-1/4)^(n-1)<4/5.

Simultaneous negation gives the same bound for k=-1.
For every other odd row 2a+1 both a,a+1 are nonzero.
The triangle inequality on the four-term recurrence
bounds its absolute row sum by half the sum of the two
corresponding lower row sums. Even nonzero rows inherit
their previous row sum. Induction starting at n=1
therefore proves

    max_(k!=0) sum_l |C_n(k,l)| <= 4/5.

Symmetry gives the same column bound. The induced
Euclidean operator norm of the centered block is
bounded by the geometric mean of these row and column
bounds. This proves the claimed 4/5 angle without a
spectral approximation. The checker directly verifies
the recurrence and exceptional-row formulas, and
independently evaluates the physical Walsh traces.

## 3. Infinite upper half-chain and scalar equality space

Take the tracial infinite tensor product of the x and y
qubit chains indexed by nonnegative bit significance.
Let M_x,M_y denote their von Neumann algebras and use the
Hilbert space L^2(M_x tensor M_y,tau). We use Schrödinger
conjugation Ad_U(X)=UXU* throughout this note.

The finite increments S_n, embedded with identities on
the remaining sites, converge in normalized L^2 to a
unitary S. Indeed two widths at least n differ only
on the residue consisting of n low ones, which has
probability 2^-n. The same estimate holds for their
adjoints, proving that the limit and its adjoint
multiply to identity. Its trace moments satisfy
tau(S^k)=0 for every nonzero integer k by taking widths
larger than the divisibility of k.

The product Walsh defines a trace-preserving automorphism
W on each half-chain. Addition A_s on the two upper
half-chains defines an automorphism by strong L^2 limit
of its finite-width conjugations. To see this, separate
a fixed finite low block from the rest. The signed
adder factors into base block adders and a carry-
controlled shift of the high y block. Conjugation of
a local operator is a finite sum of local matrix
entries tensored with powers of that high shift. The
high shifts have the preceding L^2 limits, and the
base high adder commutes with them. The inverse
conjugations use the reverse sign and have the same
convergence. Density, trace-norm boundedness and the
inverse identities extend the resulting maps to
trace-preserving automorphisms. This is the open upper
boundary version of the earlier local arithmetic
limit; there is no lower exterior in this construction.

Write a_s=Ad_(A_s W) for the resulting Schrödinger
automorphism, and use S_y for S on the y chain.
As all finite signed adders commute with the y
increment, the limiting identity is

    a_s^(-1)(S_y)=W(S_y).

### 3.1 Fixed vectors of shift conjugation

Let B be the closed Hilbert span of all powers S^k
in L^2(M_y). The fixed space of Ad_S on this Hilbert
space is exactly B. This can be shown directly,
without a structural theorem about maximal abelian
subalgebras.

For a matrix unit E_(a,b) on the lowest n y bits,
let P_b be the diagonal projector onto residue b.
In the infinite chain E_(a,b)=S^(a-b)P_b: the shift
from b to a has no net change of the higher bits.
Conjugation by S rotates the residue projectors.
Averaging the conjugates of E_(a,b) over a full
cycle of 2^n shifts gives S^(a-b)/2^n. The same
limit follows from Cesaro averaging over growing
time. The mean ergodic projection of Ad_S therefore
has image in B on every local matrix unit. Such
units are dense, and every S^k is fixed. This proves
the claim. On the paired chain the fixed space is
L^2(M_x) tensor B. The analogous fixed space of
conjugation by W(S_y) is L^2(M_x) tensor W(B).

The finite angle bound passes to the infinite chain
on finite linear combinations of nonzero powers,
because their L^2 norms and overlaps converge, and
then on the centered closed spans by density.
Hence B and W(B) have only the scalars in common.
The corresponding intersection on the paired chain
is precisely the x-only Hilbert space.

### 3.2 Scalar equality for four arbitrary steps

The upper nonselective history channel is the
contraction on L^2

    Psi_s = (I+Ad_(S_y^s))/2 composed with a_s.

It preserves the trace and fixes identity. Its two
summands are isometries. If X'=Psi_s X and the
norm is preserved, the Hilbert-space parallelogram
identity implies that the summands agree:

    X'=a_s X,   Ad_(S_y) X'=X'.

Suppose a product of four such channels (any signs)
preserves the norm of X_0, and let X_j be the vector
after step j. All four individual steps preserve
norm, so X_1,...,X_4 commute with S_y and the step
relations are deterministic a_s relations. For
j=1,2,3, X_j and X_(j+1) commute with S_y. The
inverse identity for a_s implies that X_j also
commutes with W(S_y). Section 3.1 therefore makes
X_1,X_2,X_3 x-only vectors.

For an x-only local matrix unit E_(a,b), conjugation
by A_s acts as

    Ad_(A_s)(E_(a,b) tensor I)
        = E_(a,b) tensor S_y^(s(a-b)).

Taking the trace on y gives zero unless a=b.
By density the x conditional expectation of
Ad_(A_s) on all x-only L^2 is the computational
diagonal projection D_x.

If two successive deterministic states X_j and
X_(j+1)=a_s X_j are x-only, then

    X_(j+1)=D_x(W(X_j)).

The norm of the right side equals the norm of X_j
by unitarity and the x-only condition. Equality
for the orthogonal projection D_x implies that
W(X_j) is diagonal, and X_(j+1)=W(X_j) is diagonal.
Applying this twice to X_1,X_2,X_3 proves that
both X_2 and W(X_2) are diagonal in x. The
computational diagonal Hilbert space is spanned
by finite tensor products of Z's and identities;
its Walsh image is spanned by X's and identities.
Their centered parts are orthogonal. Thus X_2 is
scalar, and the deterministic unitary relations
force X_0 to be scalar as well.

This proves that for each of the sixteen sign
words w of length four, with P_w their channel
product,

    D_w = I-P_w* P_w >=0,
    ker D_w = C I.

The proof applies in the infinite tracial Hilbert
space, not just to bounded operators. At finite
width the same argument works with finite shift
algebras. The committed checker also directly
certifies the finite equality-space dimension one
using exact commutator equations and modular
rank, including all sixteen signs at n=1 and two
sign patterns at n=2. A uniform positive lower
spectral gap of D_w on centered vectors is not
claimed.

## 4. Uniform averaged correlation theorem

For any centered finite family of test vectors Y
in L^2, fix eta>0. Since ker D_w consists of the
scalars, the closure of the range of sqrt(D_w)
is the centered Hilbert space. For every test y
and every length-four sign word w, choose a
vector z_(w,y) with

    ||y-sqrt(D_w) z_(w,y)||_2 <= eta.

Only finitely many choices are needed. Let C_eta
be the maximum of their norms. If X_j are the
successive centered iterates of any sequence of
upper channels, let w_j be the next four signs.
Then

    |<y_j,X_j>| <= eta ||X_0||_2
       + C_eta sqrt(||X_j||_2^2-||X_(j+4)||_2^2)

for any choice y_j from the finite test family.
Extend a finite sign string by any four extra
signs if necessary. Summing the norm losses
telescopes in four residue classes, so the sum
over j=0,...,N-1 is at most 4||X_0||_2^2.
Cauchy-Schwarz now proves

    (1/N) sum_(j<N) |<y_j,X_j>|
       <= ||X_0||_2 (eta+2 C_eta/sqrt(N)).

In particular the mean absolute correlation tends
to zero uniformly over the sign word and the
centered initial vectors of norm at most one.
First choose eta small and then N large. This is
a weak averaged mixing statement for a finite
family of tests, and does not bound operator norm
contraction uniformly over all tests.

### 4.1 Application to temporal history observables

At finite width the two upper controlled-history
Kraus operators are S_y^(s c) A_s W /sqrt(2),
c=0,1. For a one-qubit history observable B the
insertion map on the physical memory is

    I_(s,B)(X)=(1/2) sum_(c,d) B_(d,c)
                       S_y^(s c) a_s(X) S_y^(-s d).

The convention for history Gram entries is the
one in CARRY_STATIONARY; all tested observables
and matrices in this note are real. Contracting
these maps in chronological order and taking
the memory trace with initial vector identity
gives the history expectation. Inserting B=I
gives Psi_s. For a general multi-qubit block
observable use linear extension of the product
insertions; its map is a finite sum of bounded
L^2 maps. The finite-width formula passes to the
infinite half-chain by the strong limits above
at each fixed number of insertions. This yields
the actual stationary spatial limit omega_L.

For two disjoint fixed-size history observables
at separated temporal blocks, their covariance
is a matrix coefficient of the intervening
product of Psi's on a centered vector, against
a centered test vector from the final insertion.
This follows by subtracting the scalar part of
the initial inserted vector and the scalar
part of the final adjoint test on identity.
For a fixed block size and a finite collection
of observables, varying the sign word introduces
only finitely many possible starting vectors
and tests, all of bounded norm. Section 4 then
bounds the mean absolute covariance of all
later positions with a given starting position,
uniformly over the signs.

For any fixed collection of commuting history
measurements made along the temporal chain,
the variance of each empirical frequency is
the sum of these covariances divided by the
square of the number of positions. Overlapping
blocks contribute only linearly many bounded
terms. For disjoint pairs use the displayed
average bound, and sum over initial positions.
With eta fixed the resulting upper bound is
O(eta)+O(C_eta/sqrt(N))+O(1/N), with fixed
constants for the finite measurement collection.
Letting eta decrease proves uniform convergence
of the variance to zero. Chebyshev and the
union bound yield convergence in probability
of all the frequencies to their mean frequencies.

For constant signs this is also the usual
ergodicity criterion for the upper stationary
quantum spin process: finite local observables
have vanishing centered Cesaro correlations.
No independence of the history outcomes,
irreducibility of the lower record instrument,
or mixing of the closed spatial circuit is
assumed.

## 5. Exact upper three-history law

Let c=0,...,7 index histories chronologically
in little-endian order. At homogeneous addition
the stationary H_3 is the matrix below divided
by 945:

    945    0    0  315    0 -119  315    0
      0  945 -189    0  153    0    0  315
      0 -189  945    0 -189    0    0 -119
    315    0    0  945    0 -189  153    0
      0  153 -189    0  945    0    0  315
   -119    0    0 -189    0  945 -189    0
    315    0    0  153    0 -189  945    0
      0  315 -119    0  315    0    0  945

For any other three-sign word conjugate this
matrix by the permutation that flips its
negative-sign history bits.

Here is an exact width certificate. Construct
the sixteen local integral carry matrices T_alpha
as in the fixed-H tensor, including the extra
rightmost integer Walsh. At L=3 the transfer
on matrices is F_int(X)=sum_alpha T_alpha X T_alpha^T
and the normalized transfer is F_int/256.
For J the all-ones boundary matrix, the integer
checker verifies for each of the eight sign words

    F_int(F_int-256)(F_int^2-64^2)(F_int^2-32^2) J=0.

All factors refer to polynomials of the linear
map, with constants multiplying identity. The
six roots of this polynomial are distinct; thus
on the cyclic space generated by J the powers
of the normalized map converge to the spectral
projection at eigenvalue one. Evaluate that
projection as

    [F_int^5-5120 F_int^3+4194304 F_int] J
         / [256(256^2-64^2)(256^2-32^2)].

The checker verifies precisely the matrix above
and its sign permutations. It also compares
the finite-width history Gram independently to
physical controlled-unitary products at widths
one through three. This is an exact polynomial
boundary certificate, with no stationary
fixed-point solve.

The two parity sectors of the normalized
omega_3=H_3/8 are unitarily equivalent.
Each has eigenvalue 11/105 and the three roots
of

    7654500 x^3-3025350 x^2+359490 x-13079=0.

These are isolated respectively in the rational
intervals (72524,72525), (111596,111597),
(211117,211118), divided by one million.
Each eigenvalue has multiplicity two in the
full eight-dimensional density. The exact
normalized purity is 261689/1786050.

The two adjacent history marginals have spectrum
{1/3,1/6,3/10,1/5}, consistent with the prior
two-time stationary certificate. Denote their
entropy by S_2 and the triple entropy by S_3,
using base-two logarithms. The exact spectra
give S_2 approximately 1.944623214, S_3
approximately 2.884573184. Strong subadditivity
and contiguous marginal consistency therefore
imply for every sign word and L>=2

    S(omega_L) <= S_2+(L-2)(S_3-S_2).

The conditional ceiling is approximately
0.939949969 bits per layer. Numerical entropy
values here describe exact spectral formulas;
the root brackets and purities are checked
using rational arithmetic. The entropy ceiling
does not determine the actual entropy rate.

### 5.1 Exact Walsh measurement distribution

The stationary three-history Walsh probabilities,
in the same little-endian order, are

    p = (272,232,209,232,232,209,232,272)/1890.

Conjugation by computational bit flips becomes
diagonal signs in the Walsh basis. Hence p is
the same for all sign words. Its two-bit
marginals are

    p_2=(4/15,7/30,7/30,4/15).

In particular the adjacent Walsh sign parity
has mean 1/15, and the lag-two parity has mean
17/945. The conditional classical entropy

    h_W = H(p)-H(p_2)

is approximately 0.9966581113 bits.
Here H denotes Shannon entropy in bits.
It is strictly below one, for example because
the conditional entropy is no larger than
the adjacent conditional entropy H_binary(8/15).

## 6. High-confidence subspaces

Measure all L upper history bits in the Walsh
basis. The triple projectors are commuting
three-bit observables, even at overlapping
positions. Section 4.1 proves uniform convergence
in probability of their empirical distribution
to the p of Section 5.1 for arbitrary sign words.

For any epsilon>0 choose a sufficiently small
fixed neighborhood of p so that the classical
conditional entropy on that neighborhood is
at most h_W+epsilon/2. Define Q_L to project
onto Walsh words with empirical triples in this
neighborhood. The preceding variance argument
gives tr(omega_L Q_L)->1 uniformly over signs.

For clarity, count the words without assuming
a Markov probability model. A word with
prescribed triple counts N_abc is specified by
its initial two bits and, for each context ab,
the ordered list of its successive third bits.
Reconstruct by visiting the context of the
last two decoded bits and taking its next
unused successor. Thus the number of words
of this type is at most

    4 product_(ab) binom(N_ab0+N_ab1,N_ab1)
      <= 4 * 2^((L-2) H_emp(3|1,2)).

There are at most (L-1)^8 possible types.
Absorbing this polynomial factor eventually
proves rank Q_L<=2^((h_W+epsilon)L).

The actual lower Gram has flat Walsh diagonal
1/D: at every layer, the outgoing-record
Walsh transform replaces the projected
Kraus operators by the unitary or its signed
carry reflection times 1/sqrt(2). Every
full transformed history is thus a common
scalar times a unitary, and the diagonal is
exactly flat at finite spatial width and in
the limit. It follows that

    tr(G_L Q_L)=rank(Q_L)/D
           <=2^(-(1-h_W-epsilon)L).

For any fixed type-I error tolerance, the
upper state can therefore be distinguished
from the lower state with type-II error at
most this exponentially small number.
These are actual stationary history states
and a single explicit Walsh-type test, not
abstract normalized Gram examples.

The earlier lower-history computational
parity projector P_L also has exactly
tr(omega_L P_L)=rank(P_L)/D, since upper
controlled unitaries have normalized norm
one and H_L has diagonal one. That lower
test currently has only a constant positive
lower-state mass certificate.

### 6.1 A smaller upper spectral subspace

Partition the history into disjoint triples.
On each triple choose a rank-one eigenbasis
of its exact omega_3, permuted according to
its three signs. All outcome probability lists
are the same eight eigenvalues (ordered
consistently). This is a finite set of
fixed three-bit observables, so Section 4.1
also gives concentration of their empirical
outcome counts. Standard multinomial type
counting, or the same elementary binomial
bound applied successively, shows that the
product eigenbasis span of the typical words
has rank at most

    2^((S_3/3+epsilon)L)

eventually, with probability tending to one
uniformly over sign words. The last zero,
one, or two bits contribute at most a factor
four. The exponent S_3/3 is approximately
0.9615243946. This is a high-confidence
approximate support bound on omega_L.
No flat lower-state diagonal in these
eigenbases is asserted.

## 7. Physical joint spectrum: implication and limitation

Let A=G_L^(1/2) H_L^(1/2), so its squared singular
values are the actual physical stationary
Schmidt spectrum and ||A||_F=1. Split A using
the Walsh projector Q_L and its complement.
The Schatten product inequality gives

    ||A||_1/sqrt(D)
      <= sqrt(tr(G_L Q_L) tr(omega_L Q_L))
       + sqrt(tr(G_L (I-Q_L)) tr(omega_L (I-Q_L))).

The first term tends to zero exponentially
and the second tends to zero uniformly by
Section 6. Hence ||A||_1^2=o(D). For any
matrix with singular values s_i and nuclear
norm T, the squared singular-value tail
after r terms is at most T^2/(r+1):
s_(r+1)<=T/(r+1) and sum of the tail
singular values is at most T. Thus for each
fixed 0<delta<1,

    r_delta(sigma_L)/D -> 0

uniformly over the sign word, by choosing
r large enough that T^2/(r+1)<=delta.
Equivalently D tr(sigma_L^2) diverges
by Cauchy-Schwarz on the retained mass.
This bound concerns the original physical
Schmidt spectrum and yields a submaximal
ambient-rank fraction for mixed signs. It
does not give an exponential compression
rate because no rate for the type-I error
has been established. In the all-addition
case the earlier exact local-kernel upper
bound is much stronger.

The upper concentration and discrimination
are compatible with a large physical purity.
For instance, abstract normalized pairs
G=I_a/a tensor |0><0|_b and
omega=|+><+|_a tensor I_b/b, where the two
register dimensions a,b grow and D=ab, have
the two complementary flat diagonals.
Both one-sided ranks diverge, but H=D omega
satisfies tr(GH)=1 and H^(1/2) G H^(1/2)
is pure. This simple fixture is not an
arithmetic stationary history state. It
explains why high-confidence one-sided
compression alone cannot resolve the
actual weighted-moment lower-complexity
question.

The next structural task is to estimate the
spectral measure of the four-step defects
D_w at the fixed local insertion vectors,
or prove a comparable arithmetic-specific
bound on the joint products G_L H_L.
An exponential large-deviation rate and an
upper bound on physical purity remain
unproved. The exact angle and scalar equality
space exclude a true invariant obstruction
for the upper averaged history channel;
they do not exclude arbitrarily slow
near-invariant directions.

## 8. Verification and reproduction

Node.js >=18, standard library only:

    node carry_upper_concentration_checks.js > regenerated_upper.json
    cmp carry_upper_concentration_receipt.json regenerated_upper.json

Local exact replay passed in 0.92 seconds
(about 100 MiB peak RSS). The checker verifies
349524 recurrence entries, 1364 independent
physical Walsh-shift traces, all exceptional
row formulas, the eight exact upper triple
boundary projections and 1536 independent
physical Gram entries, 64 Walsh measurement
probabilities, 680 x-dephasing identities,
18 scalar finite equality-space rank
certificates, 4088 successor reconstructions
and 1481 type-count bounds. Integer modular
rank gives the lower rank of the integer
commutator system; the scalar identity
gives the matching upper rank. The general
infinite-dimensional angle, equality,
averaging and counting arguments are given
above; finite tests are regressions.

Discovery used small floating finite-width
probes and symbolic polynomial calculation.
The committed certificate uses exact
integer and rational arithmetic. No deep
stationary solve, repeated dense rank sweep,
compiler benchmark, GPU or QPU was used.
External review and Lean formalization of
the new analytic results remain open.
