# Exact carry-reflection spectral decimation and one-sided history entropy

Continuation of [Direct spatial moment bounds](https://github.com/patrickdugan/hybrid-notebook/blob/2c9262ce6c558674f78a7d8e4ecd04144c0e623c/paper/coherent_width/CARRY_DIRECT_MOMENTS.md).
Baseline 2c9262ce6c558674f78a7d8e4ecd04144c0e623c.
All earlier results are retained. We study the actual binary modular
adder with all-wire Hadamards, including arbitrary addition/subtraction
sign strings. This is an arithmetic-specific result, rather than a
generic transfer inequality.

## 1. Results and scope

Let n be the spatial bit width of a one-sided register. Write R=2^n
and q=4^n for its radix and physical Hilbert-space dimension.
Define the two diagonal reflections

    R_out |x,y> = (-1)^[y<x] |x,y>,
    R_in  |x,y> = (-1)^[x+y>=R] |x,y>.

These are the output carry and input carry reflections for addition
with incoming carry zero. For subtraction their roles are reversed.
Let H_n be the normalized Walsh-Hadamard on all 2n physical bits.
For a,b independently chosen from {out,in}, put

    W_n(a,b)=R_a H_n R_b H_n.

**Spectral decimation theorem.** For every n>=0 and every choice
of a,b, the eigenvalue multiset is obtained from the multiset at
n-1 by retaining one copy of each eigenvalue and adjoining its
three cube roots, all with multiplicities. Start at W_0=[1].
In particular W_n has exact order 3^n. Its normalized trace
moments, independent of the two types, are

    t_n(0)=1,
    t_n(k)=4^(-n) sum_(j=0..min(n,v_3(|k|))) binom(n,j) 3^j
        (nonzero integer k).

Thus the normalized spectral probability measures converge weakly
to Haar measure on the circle. The corresponding limiting pair
of trace-zero carry reflections has the tracial distribution of
two free symmetries. This is a result about adjacent reflections,
not a claim of freeness of all temporal translates.

**History entropy theorem.** For the actual stationary lower
outgoing-history Gram G_L and upper incoming-history Gram H_L
(use the established convention tr G_L=1, tr H_L=D=2^L), put

    b_m=binom(2m,m)/4^m.

For every L>=1 and every arithmetic sign sequence,

    tr(G_L^2) <= (1/2) b_floor(L/2),
    tr((H_L/D)^2) <= b_L.

Consequently both stationary one-sided history densities have
unbounded collision entropy and unbounded exact and fixed-error
approximate rank. The lower bound on either entropy is of order
(log L)/2. The bounds hold also for finite spatial widths, with
explicit finite corrections given below.

This rules out bounded-size support for either actual stationary
history Gram. It does not prove that the two supports overlap in
many well-weighted directions. In particular it does not prove
a bound on J_L=D tr(G_L^2 H_L^2) with exponential growth exponent
below one, nor temporal decay of the physical half-cut purity.
Section 5 gives an elementary obstruction to that inference
using only the individual history purities and flat diagonals.

## 2. Exact decimation of the two-reflection product

Work in increasing paired-bit significance and separate the
most significant paired site from the remaining n-1 sites.
The one-site physical order is 00,10,01,11, where the first
bit denotes x. Define the normalized Bell basis of the site

    E+ = (00+11)/sqrt(2), E- = (00-11)/sqrt(2),
    O+ = (10+01)/sqrt(2), O- = (10-01)/sqrt(2).

Use the index order (E+,E-,O+,O-)=(0,1,2,3).

A comparison y<x is decided at the most significant unequal
pair. At the equal pairs its reflection is the lower-width
reflection of the same type. A carry comparison x+y>=R is
decided at the most significant equal pair, with the unequal
pairs passing the lower-width reflection. These statements
follow by splitting x and y into their high bit and their
remaining n-1-bit integers.

Put P=R_a^(n-1), Q=H_(n-1) R_b^(n-1) H_(n-1). Then the first
reflection R_a in this Bell basis is a block-monomial operator,
with the following action on the local labels:

| First type a | Local permutation | Nontrivial fixed blocks | Swap blocks |
|---|---|---|---|
| out | (2 3) | P on 0,1 | -I on 2,3 |
| in | (0 1) | P on 2,3 | +I on 0,1 |

Here a block attached to a source label maps the lower physical
space into the lower physical space at the target label.

The local paired Hadamard fixes E+, swaps E- and O+, and
negates O-. Thus the second reflection H_n R_b H_n, after the
same Bell change of basis, has action

| Second type b | Local permutation | Nontrivial fixed blocks | Swap blocks |
|---|---|---|---|
| out | (1 3) | Q on 0,2 | +I on 1,3 |
| in | (0 2) | Q on 1,3 | +I on 0,2 |

In particular the two transpositions share exactly one label
in every case. Their product has a three-cycle and a single
fixed label. The fixed-label block of W_n is P Q. Around
the three-cycle there is exactly one occurrence each of P
and Q, with the other factors signed identities. The product
of signs is positive: the two negative swap blocks, if present,
both occur on the cycle. Thus the holonomy of the three-cycle
is P Q or Q P, depending on the chosen starting point. Both
have the same eigenvalues.

An invertible change of lower-space coordinates at the three
vertices moves all the cycle's blocks to its last edge. The
resulting cyclic operator has the three cube roots of each
holonomy eigenvalue, with its multiplicity. One can see this
directly on each holonomy eigenspace, since P Q is unitary.
This proves the stated spectrum recursion, including n=1
where the zero-site reflections are the scalar 1.

At every n the eigenvalues are 3^n-th roots of unity and every
such root occurs. The latter assertion follows by induction
from the cubic-root part of the recursion. Hence the order
is exactly 3^n, not just a divisor of 3^n.

Normalize physical traces by q=4^n. The fixed block accounts
for one quarter of the spectrum and the cyclic block for
three quarters. Summing a kth power over the three cubic
roots of any eigenvalue gives zero unless 3 divides k.
Consequently

    t_n(k) = (1/4)t_(n-1)(k)
             + (3/4) 1[3 divides k] t_(n-1)(k/3).

Expanding this recurrence, each use of the second term
requires one factor of 3 in k. Thus for k!=0

    t_n(k) = sum_(j=0..min(n,v_3(|k|)))
                binom(n,j) (1/4)^(n-j) (3/4)^j.

This tends to zero for every fixed nonzero k. The limiting
spectral measure is Haar by uniqueness of Fourier moments
on the circle. The proof does not rely on a numerical
eigenvalue calculation.

There is another useful exact trace identity. Set
R=R_a, S=H_n R_b H_n, W=RS. Both R,S are involutions with
normalized trace 2^-n, because both carry comparisons select
exactly (2^n-1)2^(n-1) of the 4^n words. For any integer k,
R W^k is conjugate to R for even k and to S for odd k:

    R W^(2j) = W^(-j) R W^j,
    R W^(2j+1) = W^(-j) S W^j.

Hence

    tau_q(R W^k)=2^-n.

The nonempty reduced words in R,S are alternating. Their
normalized traces vanish in the spatial limit by the two
trace identities above. This is exactly the tracial word
distribution of two free trace-zero involutions. For a
realization on the semi-infinite lower register, compare
finite truncations with their common most significant end:
they disagree only when all included pairs tie in the
corresponding comparison, an event of probability 2^-n.
The reflections and their Hadamard conjugates therefore
converge in normalized trace 2-norm and have these limiting
mixed moments. Nothing in this argument implies a free
family of three or more consecutive carry reflections.

## 3. History Grams as channel Hilbert-Schmidt norms

For this section q denotes the physical Hilbert-space
dimension of an n-site register, D=2^L the temporal history
dimension, and tau_q the normalized physical trace. Write
tau_HS=Tr_HS/q^2 for the normalized trace on the physical
operator Hilbert space (dimension q^2).

If a completely positive map Lambda has Kraus operators K_w,
its superoperator is the sum of K_w tensor conjugate(K_w),
in a consistent vectorization convention. The normalized
superoperator Hilbert-Schmidt norm squared is

    ||Lambda||_(2,tau_HS)^2
         = sum_(v,w) |tau_q(K_v^* K_w)|^2.

The Gram on the right has trace one when the channel is
trace preserving. Thus the expression is exactly the
purity of the normalized history density. This identity
is valid for arbitrary Kraus families, even when they are
linearly dependent.

### 3.1 Lower outgoing-history process

At temporal layer j let the signed modular adder be A_s
with incoming carry zero. Include the harmless rightmost
Hadamard at the first layer and write V_s=A_s H_n. Its
two record Kraus operators are P_(s,d) V_s, where P_(s,d)
are the two output carry/borrow projectors. The initial
extra Hadamard does not change any Choi Gram: it is a
common right unitary in every history operator.

The nonselective channel is

    Phi_s = P_s Ad_(V_s),
    P_s = (I+Ad_(R_out,s))/2.

Here P_s is an orthogonal projection on physical operator
Hilbert space (a dephasing channel), and Ad_(V_s) is unitary
there. The output reflection R_out,s is R_out for addition
and R_in for subtraction. Its conjugate by V_s is

    V_s^* R_out,s V_s = H_n R_in,s H_n,

where R_in,s is R_in for addition and R_out for subtraction.
This follows by changing from input to output coordinates
in the reversible modular adder. It includes both carry
and borrow conventions.

Consider any two consecutive temporal signs s,t. The
singular values of Phi_t Phi_s coincide with those of the
product of two projections

    Q P = (I+Ad_S)/2 (I+Ad_R)/2,

where R=R_out,s and S=H_n R_in,t H_n. Indeed strip the
unitary Ad_(V_t) on the left and Ad_(V_s) on the right.
The two physical reflection types are one of the four
pairs in Section 2, regardless of the sign pattern.

Write r=Ad_R, u=Ad_S, W_HS=r u=Ad_(RS), and

    C=(2I+W_HS+W_HS^*)/4.

The operator C commutes with r and u, since conjugating
W_HS by either involution inverts it. With P=(I+r)/2 and
Q=(I+u)/2, direct multiplication gives

    P Q P = P C.

Consequently for every positive integer m,

    tau_HS((P Q P)^m)
      = (1/2) [tau_HS(C^m) + tau_HS(r C^m)].

Expand C^m in powers of W_HS. Its Laurent coefficients are

    c_(m,k) = 4^(-m) binom(2m,m+k),  -m<=k<=m.

These nonnegative coefficients sum to one. The normalized
trace of Ad_U equals |tau_q(U)|^2. By Section 2,

    tau_HS(W_HS^k)=t_n(k)^2,
    tau_HS(r W_HS^k)=4^-n.

Therefore the exact normalized squared-singular-value
moment of any two consecutive nonselective record channels
is

    B_(n,m) = (1/2) [4^-n + sum_(k=-m..m) c_(m,k) t_n(k)^2].

For m>=1 this is tau_HS((P Q P)^m).
For m=0 the same expression is tau_HS(P), useful for the
single-step case; it is not tau_HS((P Q P)^0).

Now let L=2m. Apply normalized Schatten Holder to the
product of m consecutive two-layer blocks B_j:

    ||B_m ... B_1||_(2,tau_HS)
        <= product_j ||B_j||_(2m,tau_HS).

The normalization constants cancel since the inverse
Schatten exponents sum to 1/2. Each block has the same
2m-norm moment B_(n,m), by the exact reflection theorem.
Squaring the inequality gives

    tr(G_(n,L)^2) <= B_(n,floor(L/2)).                (1)

For odd L>=3 drop the remaining leftmost channel using its
operator norm at most one; the same bound holds. At L=1
the purity is (1+4^-n)/2 exactly, the m=0 formula. For L=2
the bound is equality at every n and every two-sign word.
The normalization of the physical history Gram is the
one used in CARRY_STATIONARY.md.

At fixed L the stationary Gram is the trace-norm limit
of these finite-width Grams. Every k!=0 term in (1) tends
to zero by Section 2. The k=0 coefficient is b_m, proving

    tr(G_L^2) <= (1/2) b_floor(L/2).

The use of Holder rather than a product of individual
operator norms is essential. The earlier carry-projector
obstruction rules out a width-uniform worst-direction
contraction. Here the full distribution of singular
values enters the estimate.

### 3.2 Upper incoming-history process

The upper boundary is controlled by the incoming bit c.
The controlled unitary is S_y^(s c) V_s, where S_y is the
cyclic increment of the n-bit y register. The normalized
history Gram H_(n,L)/D is the Kraus Gram of the repeated
random-unitary channel with Kraus operators

    (1/sqrt(2)) S_y^(s c) V_s,   c=0,1.

One temporal step has superoperator

    Psi_s = [(I+Ad_(S_y^s))/2] Ad_(V_s).

The cyclic shift has the R-th roots of unity as eigenvalues,
each with multiplicity R on the paired physical Hilbert
space. Therefore Ad_(S_y) has every R-th root with equal
multiplicity on the physical operator space. The singular
values of the averaged step are exactly

    |cos(pi j/R)|, j=0,...,R-1,

with equal multiplicities. Reversing the shift sign does
not change the singular-value distribution.

Apply normalized Schatten Holder to all L factors with
exponent 2L and square. This gives

    tr((H_(n,L)/D)^2)
       <= (1/R) sum_(j=0..R-1) cos^(2L)(pi j/R)
       = sum_(k=-L..L, R divides k) c_(L,k).          (2)

The last equality follows from the same Laurent binomial
expansion and the finite root-of-unity sum. When R>L the
right-hand side is already exactly b_L. Passing to the
stationary trace-norm limit proves the second inequality
of Section 1. No assumption of commuting consecutive
random-unitary steps is used.

## 4. Consequences, finite-width guarantees and examples

The central-binomial ratio satisfies b_0=1 and

    b_(m+1)=b_m (2m+1)/(2m+2),
    b_m <= 1/sqrt(m+1).

The inequality follows by induction after squaring
(2m+1)/(2m+2)<=sqrt((m+1)/(m+2)). Its familiar asymptotic
is 1/sqrt(pi m). Thus the stationary one-sided collision
entropies obey the explicit uniform bounds

    S_2(G_L) >= 1 + (1/2) log2(floor(L/2)+1),
    S_2(H_L/D) >= (1/2) log2(L+1).

Both also bound their ordinary von Neumann entropies from
below, by monotonicity of Renyi entropy. For any fixed
tail tolerance delta<1, the minimum number of eigenvalues
capturing probability 1-delta is at least

    r_delta(G_L) >= 2(1-delta)^2/b_floor(L/2),
    r_delta(H_L/D) >= (1-delta)^2/b_L.

These follow from Cauchy-Schwarz on the captured weights;
round upward and use the trivial rank-one minimum. At
delta=0, for example:

| L | Certified exact rank lower, G_L | Certified exact rank lower, H_L |
|---:|---:|---:|
| 16 | 11 | 8 |
| 32 | 15 | 11 |
| 64 | 21 | 15 |
| 128 | 29 | 21 |
| 256 | 41 | 29 |
| 1024 | 81 | 57 |

These are one-sided history ranks, not paired spatial
operator Schmidt ranks. In particular the result excludes
the rank-two stationary lower Gram of the previous clock
counterexample as a model of the actual arithmetic chain.

The finite-width correction of (1) is explicit. If
0<|k|<=m<3^(n/2), then v_3(|k|)<=n/2. The trace moment
t_n(k) is the probability that a Binomial(n,3/4) variable
X is at most v_3(|k|). Applying Markov to 3^(-X) gives

    t_n(k) <= 3^(n/2) E[3^(-X)] = (sqrt(3)/2)^n.

Therefore under that width condition,

    tr(G_(n,L)^2) <= (b_m + (3/4)^n + 4^-n)/2.

For instance n>=ceil(2 log_3(L+1)) makes m<3^(n/2)
and yields an O(L^(-1/2)) bound. Indeed
2 log_3(4/3)>1/2, equivalently (4/3)^4>3.
The upper finite-width estimate already has its stationary
right-hand side as soon as 2^n>L. The rank obstruction for
the one-sided processes thus applies with only logarithmic
physical widths. It does not require a deep stationary
fixed-point computation or a uniform-in-time convergence
claim for the full closed spatial circuit.

## 5. Why the joint spatial estimate is still necessary

The new arithmetic-specific bounds do not control the
weighted product of the Grams. Even exponential decay of
the individual normalized purities can be consistent with
rank-one physical density under the trace and flat-diagonal
constraints alone.

Take D=4^m, r=2^m, m>=1. In a common eigenbasis let G be
uniform on r coordinates. Let H have eigenvalue r on just
one of those coordinates, zero on the other r-1, and
eigenvalue (D-r)/r on r further coordinates disjoint from
the support of G. Put H=0 on remaining coordinates.
There is room for this construction since 2r<=D. Then

    tr G=1, tr H=D, tr(GH)=1,
    tr(G^2)=1/r,
    tr((H/D)^2)=(r/D)^2+(D-r)^2/(r D^2).

Both purities vanish exponentially with L=log2(D).
Nevertheless H^(1/2) G H^(1/2) has exactly one nonzero
eigenvalue, namely one. Moreover

    g=D/r, h=r, gh=D, J=D.

The common real orthogonal basis can be taken as E W_D
from CARRY_DIRECT_MOMENTS.md: W_D is the normalized binary
Walsh, and E has quadratic signs on disjoint bit pairs.
Its entries and the entries after the Walsh change of basis
are both flat in absolute value. Thus diag H=1 and
diag(W_D G W_D^*)=1/D hold as well.

These fixtures are not stationary Grams of the arithmetic
tensor and make no claim to satisfy all its temporal
marginal or fixed-point constraints. They show why the
separate purity bounds, even strengthened to an exponential
rate of this size, cannot simply be substituted for the
weighted J estimate. Actual control of the joint spectral
overlaps remains necessary. A promising new structural
ingredient is the exact dihedral tracial law of adjacent
carry reflections; extending the spectral decimation to
longer reflection words or bounding their weighted
correlations would address the missing arithmetic step.
The pair law alone does not justify an independence
assumption on subsequent temporal reflections.

## 6. Verification and reproducibility

Node.js >=18, standard library:

    node carry_reflection_checks.js > regenerated_reflection.json
    cmp carry_reflection_receipt.json regenerated_reflection.json

The checker uses exact BigInt matrices and rational
arithmetic. It independently constructs the two comparison
reflections and the physical Walsh, verifies all twelve Bell
block decompositions and cycle holonomies at n=1,2,3,
checks 88 direct physical power traces and 88 reflection
power traces, and checks the exact order identities. It
also constructs the actual recorded and controlled Kraus
products independently for all 60 sign-word/width fixtures
(n=1,2 and L=1,...,4), checks both finite-width entropy
bounds and the two-step lower equality, and verifies 1025
central-binomial inequalities. The all-depth result is
proved by the block recursion and Schatten Holder, not
by extrapolation of those finite fixtures.

A small floating-point eigenvalue probe on widths through
five suggested the decimation law. No floating-point
quantity is used by the exact certificate. The committed
source and receipt were fetched again and the exact
checker replayed in the available JavaScript execution
environment, producing identical bytes. No stationary
fixed-point solve, GPU/QPU or compiler benchmark was
performed for this continuation. Prior small-width and
stationary certificates remain unchanged. External
review and Lean formalization of the new arguments remain
open.
