# Direct spatial entropy from Gram moments, joint spectral tails, and carry-projector rigidity

Continuation of [the weighted spatial bridge](https://github.com/patrickdugan/hybrid-notebook/blob/1a046aea7e656a446c789f9ad6992d5748be732d/paper/coherent_width/CARRY_SPATIAL_BRIDGE.md).
Baseline: 1a046aea7e656a446c789f9ad6992d5748be732d.
All earlier local entropy, stationary transfer, and primitive-kernel results
remain intact.

## 1. Results

Let G,H be the positive carry Grams at temporal depth L, with
D=2^L, tr G=1, tr H=D and tr(GH)=1. Their physical squared Schmidt
coefficients form the spectrum of sigma=H^(1/2) G H^(1/2).
These statements hold for the stationary Grams and for matching
finite spatial widths. No Gram inverse is required.

Write g=D tr(G^2 H), h=tr(G H^2), and J=D tr(G^2 H^2).
We prove the stronger direct bounds

    Tr(sigma^(3/2)) <= sqrt(gh/D),
    r_delta(sigma) >= D(1-delta)^3/(gh),
    Tr(sigma^2) <= min(1,(gh/D)^(2/3)).

The mixed moment supplies the alternative bounds

    Tr(sigma^2) <= J/D,
    r_delta(sigma) >= D(1-delta)^2/J.

Thus the sufficient exponent for the product gh is now **one**,
rather than the approximately 0.42485 threshold obtained from
the earlier local-entropy bridge. A bound gh<=C 2^(gamma L)
for any gamma<1 establishes exponential approximate spatial rank
and exponential stationary purity decay directly. The same
conclusion follows from such a bound on J. The old local entropy
p_L is not needed for these implications.

There is a further dimension-independent joint-tail criterion,
using the overlap probabilities of the two Gram eigenbases. It
allows rare large eigenvalue products and can succeed even when
the separate product gh is of order D. An explicit real commuting
family, with the required trace normalizations and both flat
diagonal conditions, separates the criteria.

For the actual arithmetic chain we obtain exact nonnegative
temporal increment identities for all three quantities g,h,J.
We also rule out a possible worst-direction approach to controlling
those increments: the norm of every two-consecutive-record
projection through the physical Hadamard tends to one as spatial
width grows. This last theorem concerns the original modular
adder, not the clock transducer of the previous companion.

The arbitrary-depth arithmetic-specific moment or joint-tail
estimate remains open. None of the new sufficient criteria
asserts that the actual stationary spectrum already decays
exponentially.

## 2. A direct singular-vector inequality

For arbitrary finite-dimensional positive G,H with tr(GH)=1,
let A=G^(1/2) H^(1/2). Choose singular vector pairs u_i,v_i
with positive squared singular values lambda_i, so

    A v_i=sqrt(lambda_i) u_i,
    sum_i lambda_i=1.

Define a_i=<u_i,G u_i>, b_i=<v_i,H v_i>. By Cauchy-Schwarz
applied to G^(1/2)u_i and H^(1/2)v_i,

    lambda_i <= a_i b_i.

The same singular vector decomposition gives the exact weighted
averages

    sum_i lambda_i a_i = tr(G^2 H),
    sum_i lambda_i b_i = tr(G H^2).

Consequently

    sum_i lambda_i^(3/2)
       <= sum_i lambda_i sqrt(a_i b_i)
       <= sqrt(tr(G^2 H) tr(G H^2)).                 (1)

This is an elementary noncommutative inequality: the two
singular bases are generally different, and G,H need not commute.
Zero eigenvalues cause no problem.

For the declared carry normalizations the right side of (1)
is sqrt(gh/D). If the largest r weights sum to at least
s=1-delta, Holder's inequality on those r weights gives

    s <= r^(1/3) (sum_i lambda_i^(3/2))^(2/3),
    r >= D s^3/(gh).

Also the l^2 norm is at most the l^(3/2) norm, giving

    P=tr(sigma^2) <= (sum_i lambda_i^(3/2))^(4/3)
                  <= (gh/D)^(2/3).

In entropy notation S_(3/2)(sigma)>=L-log2(gh).
The new criterion supersedes the earlier separate weighted
moment bridge in CARRY_SPATIAL_BRIDGE.md. In fact g,h>=1
by trace Cauchy-Schwarz and the stated normalizations, and the
local purity p_L>=1/D. The ratio of the new rank lower
bound to the old bound s^6/[729(gh)^2 p_L] is

    729 D gh p_L/s^3 >=729.

The previous local-entropy theorem remains valid and of
independent interest for the exposed local record contract.

### 2.1 Asymmetric higher moments

For real p,q>=1 define

    g_p=D^p tr(G^(1+p) H),
    h_q=tr(G H^(1+q)),
    t=(1/p+1/q)^(-1).

Jensen's inequality in each singular vector yields

    sum_i lambda_i a_i^p <= tr(G^(1+p) H),
    sum_i lambda_i b_i^q <= tr(G H^(1+q)).

Apply Holder with exponents p/t and q/t under the probability
weights lambda_i. The same argument as above proves

    tr(sigma^(1+t)) <= (g_p^(1/p) h_q^(1/q)/D)^t,
    S_(1+t)(sigma) >= L-log2(g_p)/p-log2(h_q)/q,
    r_delta(sigma) >= D s^(1+1/t)/(g_p^(1/p) h_q^(1/q)).

This is a family of sufficient certificates using the actual
weighted boundary states, not a claim about their growth.
At p=q=2 it gives the direct purity bound sqrt(g_2 h_2)/D.

## 3. One mixed moment and exact temporal increments

For real or complex positive G,H,

    tr(G^2 H^2)-tr(GHGH) = (1/2)||GH-HG||_F^2.       (2)

Expand the squared commutator and cyclically permute each
trace. It follows that P<=J/D, and Cauchy-Schwarz on the
largest r Schmidt weights gives r_delta>=D s^2/J.

There is a useful additional unweighted formulation. With
normalized matrix trace tau=tr/D and Ghat=DG, we have

    gh <= tau(Ghat^3) tau(H^3),
    J <= sqrt(tau(Ghat^4) tau(H^4)).

The first follows from trace Holder separately for g and h;
the second is Hilbert-Schmidt Cauchy-Schwarz. In terms of
the normalized history densities G and H/D, sufficient
conditions for exponential decay include either

    liminf_L [S_3(G)+S_3(H/D)]/L > 3/2,
    liminf_L [S_4(G)+S_4(H/D)]/L > 4/3.

These are alternatives to evaluating noncommuting weighted
moments. They require high Renyi entropies of the stationary
one-sided history states; the earlier local carry entropy
does not automatically give those entropies.

### 3.1 Temporal increment formulas for the actual arithmetic

Use the exact last-history block identities already established
in CARRY_TEMPORAL.md. For an extension by one arithmetic layer,
write d=2^(L-1), let G,H denote the prefix Grams, and write

    G_L = diag(A,B),    A+B=G,
    H_L = [[H,C],[C*,H]].

Here the capital letters A,B in this subsection are the two
positive final-record Gram blocks. They are unrelated to the
singular-vector product matrix of Section 2. Put X=A-B.
Direct block multiplication gives

    g_L = g_(L-1) + d tr(X^2 H),
    h_L = h_(L-1) + tr(A C C* + B C* C),
    J_L = J_(L-1) + d tr(X^2 H^2)
             + 2d tr(A^2 C C* + B^2 C* C).

For the first and third identities use
2(A^2+B^2)=G^2+X^2, which is valid without AB=BA.
All displayed increments are nonnegative, since each is the
trace of a product of positive matrices. The identities hold
in the stationary limit for every signed history sequence and
also with the finite prefix Grams of the same spatial widths.

For example, define the relative increments u_L,v_L,w_L by

    g_L/g_(L-1)=1+u_L,
    h_L/h_(L-1)=1+v_L,
    J_L/J_(L-1)=1+w_L.

They are nonnegative and have explicit trace expressions from
the formulas above. Starting from the empty history all three
moments equal one. Thus it suffices to prove either

    limsup (1/L) sum_(j=1..L) [log2(1+u_j)+log2(1+v_j)] < 1,

or

    limsup (1/L) sum_(j=1..L) log2(1+w_j) < 1.

By concavity of log, simpler sufficient average-increment
conditions are

    limsup (1/L) sum_j (u_j+v_j) < 2(sqrt(2)-1),
    limsup (1/L) sum_j w_j < 1,

respectively. These are precise weaker targets than the previous
0.42485 weighted exponent requirement. They remain arithmetic
estimates to be proved, not consequences of positivity alone.
The published depth-one and depth-two fixed points give
g_1=h_1=J_1=1 and

    g_2=1, h_2=J_2=242/225,
    u_2=0, v_2=w_2=17/225.

These checks establish the normalizations of the recurrences.

## 4. A dimension-free joint spectral-tail bridge

Let x_i and y_j be the eigenvalues of G and H, and let U
be the unitary change of their orthonormal eigenbases. In these
bases the matrix of G^(1/2) H^(1/2) is

    A_ij=sqrt(x_i y_j) U_ij.

Write z_ij=x_i y_j and p_ij=z_ij |U_ij|^2. The latter is
a probability distribution because tr(GH)=1. It includes the
actual overlap of the two eigenbases, rather than taking
independent upper bounds on their spectra.

For a positive threshold theta define the soft-clipped matrix

    C_theta,ij = U_ij min(sqrt(z_ij), theta/sqrt(z_ij)),

with zero for z_ij=0. Define its squared approximation error

    e_theta = sum_(z_ij>theta) p_ij (1-theta/z_ij)^2.

We claim, with no dimension factor,

    ||C_theta||_op <= sqrt(theta),
    ||A-C_theta||_F^2 = e_theta.

The second identity follows entry by entry. For the first,
restrict to positive spectral coordinates and put
a_i=log(x_i/theta), b_j=-log(y_j), with natural log. The
scalar multiplier in C_theta/sqrt(theta) is

    exp(-|a_i-b_j|/2).

For every real a the function
f_a(t)=1[t>=a] exp(-(t-a)/2) is a unit vector of L2(R).
Its inner product with f_b is exp(-|a-b|/2), by integration.
Introduce isometries V,W taking the row and column basis
vectors to their tensor products with f_(a_i) and f_(b_j),
respectively. Thus

    C_theta/sqrt(theta) = V* (U tensor I) W.

The restricted U is a contraction, proving the norm claim.
Zero coordinates can simply be omitted and restored as zero
rows or columns. This argument is a direct factorization of a
positive definite scalar kernel and requires no numerical
eigenvalue estimate.

Let P_r project onto the top r left singular vectors of A.
The triangle inequality in Frobenius norm gives

    ||P_r A||_F <= sqrt(r theta)+sqrt(e_theta).

It follows that

    r_delta(sigma) >=
       [sqrt(1-delta)-sqrt(e_theta)]_+^2/theta,       (3)

and taking r=1 also gives

    lambda_max(sigma) <= (sqrt(theta)+sqrt(e_theta))^2.

The purity is at most this maximum eigenvalue. The method
therefore yields robust exponential rank from a fixed small
joint-tail weight and theta=2^(-kappa L), even when some
individual Gram eigenvalues are large. Exponential decay of
e_theta at such a threshold also gives exponential purity
decay. The proof of (3) uses projection of the approximating
matrix and the Frobenius error; it does not assume that a
row-dependent truncation of an arbitrary rank-r approximation
preserves its rank.

For simpler certificates,

    e_theta <= Pr_(p)[z>theta]
            <= theta^(-a) tr(G^(1+a) H^(1+a))   (a>0).

The exact mixed-moment case a=1 is the J of Section 3.
Direct evaluation of the joint weighted tail permits rare
large products for which even that moment bound is expensive.
These conditions are sufficient, not necessary.

## 5. Sharpness and separation under the carry normalizations

The direct moment inequality is sharp among normalized
positive Gram pairs, even with real matrices and the flat
diagonal constraints occurring in the earlier carry notes.

For a probability list lambda supported on r<D entries, set
S=sum_i sqrt(lambda_i) and choose commuting positive matrices
with eigenvalues on that support

    x_i=sqrt(lambda_i)/S, y_i=S sqrt(lambda_i).

Pad G by zero and H by nonnegative eigenvalues on the
unused coordinates to make tr H=D. This is possible since
the used trace S^2 is at most r. Then tr G=tr GH=1, the
physical Schmidt density has eigenvalues lambda, and

    gh/D = (sum_i lambda_i^(3/2))^2.

Thus (1) is attained. In particular for uniform lambda
on r entries, gh=D/r and the exact rank bound is equality.
Constant r as D grows proves that the exponent threshold
one cannot be replaced by a weak inequality gamma<=1
in a general normalized-moment theorem.

These matrices can also be made flat in the relevant
bases. At D=4^m let W_D be the normalized binary Walsh
matrix, and let E be the diagonal sign with sign
(-1)^(sum_j x_(2j) x_(2j+1)) on word x. The orthogonal
matrix O=E W_D is entrywise flat, and W_D O is also
entrywise flat. Indeed, the unnormalized Walsh transform
of the quadratic sign on a two-bit pair has entries of
absolute value two, and the signs factor over pairs.
Choose this common eigenbasis for the two matrices. Then
diag H=1 in the computational basis and
diag(W_D G W_D*)=1/D. These are abstract Gram fixtures,
not assertions that the fixed-H adder produces them.

The power 2/3 in the direct purity inequality is also
sharp. Use one unnormalized square-root weight n^3 and
n^8 unit weights in the construction above, with
N=n^6+n^8. Then

    P=(n^12+n^8)/N^2,
    m0=gh/D=(n^9+n^8)^2/N^3,
    P^3/m0^2=(n^4+1)^3/[n^8(n+1)^4] -> 1,

while m0 tends to zero. Hence a strictly larger power
of m0 cannot hold with a dimension-independent constant
under only these normalizations. D may be chosen as the
next power of four exceeding the support size.

### 5.1 The joint-tail criterion is strictly broader

Take r a power of two and D=r^2. On r common eigenvectors
choose G with eigenvalues

    x_1=1-(r-1)/D, x_i=1/D for 2<=i<=r,

and choose H there by y_i=1/(r x_i). Pad H on the zero
support of G to trace D, as above. The support trace is

    T=r(r-1)+1/(r x_1)<D.

Then sigma is exactly uniform on r eigenvectors, whereas

    gh/D=T/D ->1.

The direct product-moment exponent is one and that
sufficient test fails. But all nonzero p_ij have
z_ij=1/r. At theta=1/r the clipping error is zero,
and (3) gives r_delta>=r(1-delta), the exact rank-tail
bound up to integer rounding. In this example J=r, so
the mixed-moment test also succeeds. The construction
can use the same real flat basis, showing that separate
weighted moment growth can be too conservative even
with the additional diagonal normalizations.

## 6. An actual arithmetic obstruction to worst-direction control

A tempting alternative would bound every conditional
carry-transition operator norm away from one, uniformly
in the size of the lower register. This is false even
for two consecutive records of the fixed-H addition chain.

On an n-bit lower register, let R=2^n. In computational
coordinates the input carry-one projector P_in,1 selects
x+y>=R, and the output carry-one projector P_out,1
selects y<x. Their complementary projectors have label
zero. The modular adder A obeys

    P_out,d A = A P_in,d.

Thus the physical two-record transition (after an arbitrary
state in the previous record subspace) has operator norm

    ||P_out,d A H P_out,c||_op
       = ||P_in,d H P_out,c||_op,

where H is the tensor Walsh on the paired sites. Here
c,d are consecutive recorded outcomes, not incoming
carry controls from the previous spatial site. We use
zero incoming carry at the lower external boundary.

Use the single-site vectors below in the basis x+2y.
Their norms are sqrt(6); divide by sqrt(6) for a unit
state. Their paired Hadamard images are also displayed.

| Previous record c | Next record d | psi | (H tensor H)psi |
|---:|---:|---|---|
| 1 | 1 | (1,-2,0,1) | (0,1,-1,2) |
| 0 | 1 | (1,0,-2,1) | (0,-1,1,2) |
| 1 | 0 | (1,2,0,1) | (2,-1,1,0) |
| 0 | 0 | (1,0,2,1) | (2,1,-1,0) |

For y<x the most significant unequal pair decides the
outcome; ties are allowed for its complement. For the
input carry x+y>=R the most significant equal pair
decides the outcome (11 produces a carry, 00 kills it);
a word consisting solely of unequal pairs gives x+y=R-1.
The vectors exclude the losing pair for the corresponding
projectors and assign probability 2/3 to the winning pair.
Let epsilon=3^(-n). On their n-fold tensor products the
two omitted squared norms are exactly c epsilon and
d epsilon. Indeed, only the all-tied case is omitted
for a strict outcome one, and it has probability epsilon.

When c=d=1 the two omitted normalized tensor vectors
are proportional to tensor powers of (1,0,0,1) and
(0,1,-1,0), respectively. The first is fixed by the
paired Hadamard and orthogonal to the second, so their
cross overlap through H vanishes. In the other cases at
least one omitted vector is zero. Consequently the
normalized projected overlap is exactly

    [1-(c+d)epsilon]/sqrt((1-c epsilon)(1-d epsilon)).

It lower-bounds the corresponding operator norm. For
c=d=0 the norm equals one; for mixed labels the lower
bound is sqrt(1-epsilon), and for c=d=1 it is
(1-2epsilon)/(1-epsilon). Thus every pair approaches
norm one at increasing spatial width.

An arbitrary input before the first adder can produce
any desired vector in its output record subspace, since
that adder maps the corresponding input subspace onto
it unitarily. Hence the result genuinely obstructs a
uniform two-step worst-input conditional measurement
gap. It does not imply that the stationary weighted
history ensemble has substantial mass on these directions.
This reinforces the need for the weighted or joint-tail
estimates in the preceding sections.

## 7. Operational implications under the unknown-input contract

For the actual closed circuit's ideal normalized Choi state,
a refined implementation branch with B binary quantum
crossings has Schmidt rank at most 2^B under the earlier
product-start, no-free-nonlocal-gate contract. Its squared
overlap with the ideal is at most the sum of that many
largest squared Schmidt weights. Half diamond error delta
guarantees mean ideal-projector acceptance at least s=1-delta.

Let q=gh/D. If q<1, (1) bounds branch acceptance by

    min(1,(q 2^B)^(1/3)).

A hard cap b therefore requires

    b >= log2(1/q)+3 log2(s),

rounded upward and clipped at zero. For variable-length
implementations set ell=log2(1/q) and a=q^(1/3). Convexity
on [0,ell] gives the global upper envelope

    min(1,a 2^(B/3)) <= a+(1-a) B/ell.

Averaging proves

    E B >= ell max(0,(s-a)/(1-a)).

These implications are conditional on an actual bound on
q, valid also for matching finite-width Grams. They require
no Schmidt eigenvalue computation once the moment is
certified. If gh<=C 2^(gamma L) for gamma<1, they give
asymptotic hard and worst-input mean crossing rates at
least 1-gamma and s(1-gamma), respectively.

The mixed-moment J/D analog uses branch acceptance
min(1,sqrt(2^B J/D)), and the joint-tail bound follows
from the top-r inequality in Section 4. The local-to-spatial
problem is now to establish an arithmetic-specific moment
rate or a joint spectral-tail estimate. None of these
conditional communication inequalities is a lower bound
on unrestricted classical simulation or a complexity-class
separation.

## 8. Verification

Node.js >=18, standard library:

    node carry_direct_moment_checks.js > regenerated_direct.json
    cmp carry_direct_moment_receipt.json regenerated_direct.json

The checker uses rational BigInt arithmetic. It verifies 54
positive-matrix fixtures, including 53 noncommuting cases,
18 exact two-dimensional Renyi-3/2 inequalities (using
the trace and determinant identity), all 54 mixed-moment
commutator identities, 270 exact PSD soft-clip norm checks,
162 positive kernel Gram checks and 1287 kernel entries.
It checks the real flat basis construction at dimensions
4,16,64 and 12 normalized flat-rank fixtures, seven
asymptotically sharp purity examples and six joint-tail
separation examples. Twenty-four exact positive-block
fixtures check all three temporal increment formulas.
Finally, 24 actual modular-adder projector fixtures through
n=6 (21,840 physical basis entries) check the product
Hadamard amplitudes, the two record masses and the exact
projected overlap. All formulas are proved above at
arbitrary dimension; the bounded checks are regressions.

The committed exact verifier uses the previously published
depth-one/two Gram information and performs no stationary
solve. Small exploratory floating-point stationary iterations
at depths one through six and a carry-projector singular-value
probe were used during development for intuition. No numerical
results of those probes enter the theorems or receipts.
No deep stationary Gram sweep, native compiler replay,
GPU or QPU computation was required. The new analytic
inequalities await independent review and Lean formalization;
the earlier Lean pumping certificate is unchanged.
