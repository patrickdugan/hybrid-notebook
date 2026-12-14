# Shell fluctuation identity and positive shifted-cut transfer

Companion to [CARRY_SHIFTED_TRANSPORT.md](https://github.com/patrickdugan/hybrid-notebook/blob/f971b29127efa2bac757d6f47b8d4f2fecf24f25/paper/coherent_width/CARRY_SHIFTED_TRANSPORT.md)
and [CARRY_SCALAR_RETURN.md](https://github.com/patrickdugan/hybrid-notebook/blob/83d570939ddc82b1d27e5bf06ff4c323ebc80785/paper/coherent_width/CARRY_SCALAR_RETURN.md).
Baseline f971b29127efa2bac757d6f47b8d4f2fecf24f25.
All earlier results and certificates are retained. We use the
homogeneous fixed-H adder, with integer time k and paired-site
offset j. The temporal purity conjecture remains open.

## 1. Results

Let p_(k,j) be the stationary shifted-cut purity and let
F_k(j)=4^j p_(k,j) be the cumulative law of the averaged
operator right edge from CARRY_SHIFTED_TRANSPORT. We obtain
a second probability distribution q_k on the integers,
corresponding to evolution from a single *input shell*
rather than a whole input prefix. It obeys the exact
time-reversal fluctuation relation

    q_(-k)(-j) = 16^(-j) q_k(j).                         (1)

Writing q'_k(j)=q_(-k)(-j), the physical purity and
zero-momentum moment have the exact interpretations

    P_|k| = sum_j min(q_k(j),q'_k(j))
           = 1 - TV(q_k,q'_k),
    M_k = sum_j sqrt(q_k(j) q'_k(j)).                   (2)

Here TV is half the l1 distance. Thus the minimum error
probability in a classical test with equal prior probabilities
for these two displacement laws is P_|k|/2. The optimal
decision boundary is j=0, with arbitrary tie handling at
zero. This is a mathematical test of the derived operator
distributions, not an assumption about a measurement of
the arithmetic circuit.

In particular the prior momentum bound strengthens to

    P_|k| <= M_k <= sqrt(P_|k| (2-P_|k|)).               (3)

No independence of shell displacements at different times
is assumed. In fact the exact two-layer law below rules
out their interpretation as independent identically
distributed increments.

There is also an exact positive four-replica transfer for
the full shifted-cut profile at any fixed arithmetic depth.
Its Bell Kraus operator fixes a distinguished vector.
Consequently the cumulative profile has a positive
increment source, whose reachable transient space has
spectral radius at most 1/2, including singular lower
stationary Grams. The complete zero-momentum moment can
be computed by a finite rational resolvent on this
transient space, without an infinite spatial sum or an
assumption of primitivity on the full transfer space.

At depths k=1,2 the exact all-offset profiles for j>=0 are

    F_1(j)=1-2^(-(j+1)),
    F_2(j)=1-(1033/1350+j/6)2^(-j)+(23/675)8^(-j).

Both offset orientations have these same profiles at
these two depths. In particular

    M_2=454361/1139250 = 0.39882466535...,
    M_2-M_1^2=6991/325500 > 0.

The exact mean shell displacements at depths one and
two are respectively 63/62 and 713046091/384448050.
The latter is smaller than twice the first. These are
exact finite-time arithmetic laws, not a proof of
positive asymptotic front velocity.

## 2. Shell law and fluctuation identity

Work first on a finite register of m paired sites.
In its normalized-trace operator Hilbert space let E_l
project onto the first l paired sites, and set

    Delta_l=E_l-E_(l-1), l>=1.

The scalar projection E_0 is fixed by conjugation. The
rank of Delta_l is 16^l-16^(l-1)=(15/16)16^l.
Let a be conjugation by the arithmetic step with its
preceding local Hadamard. Define the finite shell law

    q^(m)_(k,l)(r-l)
       = Tr_op(Delta_r a^k Delta_l a^(-k))
                         / rank(Delta_l), r>=1.

Here Tr_op is the ordinary operator-space trace.
It is a probability distribution: the overlap of
orthogonal projections has nonnegative trace, and
the sum over r is one because the centered space
is invariant. No scalar leakage occurs. This identity
uses only a unitary conjugation on operator space.

Cyclicity of the trace and the rank ratio give exactly

    q^(m)_(-k,r)(l-r)
       = 16^(l-r) q^(m)_(k,l)(r-l).                    (4)

The finite-prefix transport identity already proved
in CARRY_SHIFTED_TRANSPORT is

    F^(m)_(k,l)(j)
        = 16^(-l) Tr_op(E_(l+j) a^k E_l a^(-k)).

Subtract the value at j-1 and then subtract the
contribution of E_(l-1) in the input. Taking the
stationary limit with l and m-l tending to infinity
at fixed k,j gives, with d_k(j)=F_k(j)-F_k(j-1),

    q_k(j) = (16/15)[d_k(j)-(1/16)d_k(j+1)].           (5)

This formula proves existence of each limiting shell
coefficient, using the prior fixed-offset purity limit.
The shift by one in the second term is indispensable:
its input prefix ends one site earlier. Translation
invariance gives the same limit in (4) for the displaced
input prefix r=l+j. This proves (1).
Nonnegativity follows from the finite shell formula.
Since d_k is a probability distribution, summing
(5) absolutely gives sum_j q_k(j)=1. In particular
no additional shell mass escapes to infinity in this
limit.

The same formula can be inverted:

    d_k(j) = (15/16) sum_(h>=0) 16^(-h) q_k(j+h).

Indeed iterate (5), using boundedness of d_k to make
the residual vanish. Equivalently, on an auxiliary
probability space choose K_k with law q_k and choose
independently a nonnegative integer B with geometric
law Pr(B=h)=(15/16)16^(-h). Then the previously
defined prefix-edge variable J_k has the marginal law

    J_k distributed as K_k-B.                         (6)

This independent B just implements the choice of
an input shell inside the maximally mixed prefix
operator space. It does not split the temporal
evolution into independent steps.

## 3. Purity as exact overlap and direction discrimination

By definition P_|k|=Pr(J_k<=0). Conditional on K_k=j,
the probability that B>=j is 1 for j<=0 and 16^(-j)
for j>0. Therefore (6) and (1) give

    P_|k|
       = sum_(j<=0) q_k(j)+sum_(j>0)16^(-j)q_k(j)
       = sum_j min(q_k(j),q'_k(j)).

The last step uses the likelihood ratio 16^j on
the common support. It also gives the optimal
equal-prior test by choosing the forward law at
positive j and the reflected reverse law at negative
j. In particular P=1-TV exactly, not just a bound.

For the zero-momentum moment the previous transform
formula gives M_k=(4/5) E[4^(-J_k)]. The expectation
of 4^B under the geometric law in (6) is 5/4.
Consequently

    M_k=E[4^(-K_k)]
       =sum_j sqrt(q_k(j)q'_k(j)).

This proves (2). For each term the square root
dominates the minimum, proving the lower bound in
(3). Also write the square root as sqrt(min times
max). Cauchy-Schwarz bounds its sum by the square
root of the product of the two sums, namely
sqrt(P(2-P)). This proves (3), including singular
distributions. Both inequalities improve the
earlier general momentum estimates.

One consequence is a formulation of the conjecture
in terms of directional discrimination: exponential
purity decay is equivalent to exponentially small
Bayes error for the shell law versus its reflected
reverse. The corresponding Chernoff overlaps are

    C_k(s)=sum_j q_k(j)^(1-s) q'_k(j)^s
           = E[16^(-s K_k)], 0<=s<=1.

Their endpoints are one, C_k(1/2)=M_k, and
C_k(s)=C_(-k)(1-s), by (1). We use the continuous
endpoint convention on their common support.
Convexity in s follows from Holder or the
positive exponential series. In general the
minimum need not occur at s=1/2; it does for a
pair of equal forward and backward shell laws.
We do not assume that such equality holds at
every depth of the arithmetic evolution.

The one-sided propagation estimate of
CARRY_SHIFTED_TRANSPORT also gives finite first
absolute moments of K_k. Indeed (5) gives
q_k(j)<=(16/15)d_k(j), and the tail of d_k
at positive offsets has exponential decay for
fixed k. Negative offsets are bounded by the
earlier dimension bound on F, or by (1).
With natural-log relative entropy we therefore
have the exact identity

    D_KL(q_k || q'_k) = log(16) E[K_k] >=0.

Jensen's inequality applied to E[4^(-K_k)]
then gives the lower bound

    E[K_k] >= -log_2 M_k/2
             >= -(1/4)log_2(P_|k|(2-P_|k|)).

This is a relation between mean transport
and the actual purity; the unproved temporal
purity decay cannot be inferred from it.
A lower bound on the mean alone would also
not supply the required exponentially small
negative tail.

## 4. A positive spatial transfer for shifted purities

Fix an arithmetic depth k>=1 and D=2^k. Use the
sixteen real local carry matrices M_(o,i) of
CARRY_TENSOR, normalized for the physical Choi
coefficient at one paired site. We may include the
extra rightmost local Hadamard as in CARRY_TRACE_NORM;
with integral physical products C_(o,i) including
all k integer Walsh matrices,

    M_(o,i)=C_(o,i)/2^(k+1).

Let Phi(X)=sum_(o,i) M_(o,i) X M_(o,i)^T.
Let G,H be its stationary Grams, with
Phi*(G)=G, Phi(H)=H, tr G=1, tr H=D and tr(GH)=1.
They are real PSD matrices. The left and right
boundary Choi vectors have these Gram matrices in
the stationary limit. At finite widths the analogous
boundary factors are the ordinary prefix and suffix
Grams of the chosen widths.

Define Kraus matrices on C^D tensor C^D by

    L^+_(o,p)=2 sum_i M_(o,i) tensor M_(p,i),
    L^-_(o,p)=2 sum_i M_(i,o) tensor M_(i,p),

and completely positive maps on D^2 by D^2 matrices

    C_±(X)=sum_(o,p) L^±_(o,p) X (L^±_(o,p))^T.

Let R=G tensor G and v=vec(H), with vectorization
in the paired carry-index order, and X_0=vv^T.
Then for j>=0,

    F_k(±;j) := 4^j p_(k,±j)
        = Tr[R C_±^j(X_0)].                            (7)

In this notation F_k(+;j)=F_k(j). By cut reversal
the negative orientation is F_(-k)(j), so each is
nondecreasing from P_k to one.

### 4.1 Contraction identity and its normalization

For j>=0 split the physical chain into the left
block, j middle sites, and the right block. In the
positive-offset Choi coefficient, both physical
indices of the left block belong to the left
subsystem, and both indices of the right block
belong to the right subsystem. The middle output
indices belong to the left subsystem while the
middle input indices belong to the right one.

Expand the trace of the squared reduced Choi
density as four copies of this real coefficient
matrix. Before reordering the copies, its left
boundary coefficient is G_(c1,c4)G_(c2,c3) and
right boundary coefficient is H_(d1,d2)H_(d3,d4).
At each middle site the corresponding four factors
are M_(o,i), M_(p,i), M_(p,i'), M_(o,i'), summed
over o,p,i,i'. Exchange copies three and four.
The left boundary is now R_(c1 c2,c3 c4);
the right boundary is v_(d1 d2) v_(d3 d4).
The middle contraction is the superoperator
sum_(o,p) [sum_i M_(o,i) tensor M_(p,i)] (.)
[sum_i M_(o,i) tensor M_(p,i)]^T. Multiplying
its Kraus matrices by two supplies precisely the
factor 4^j from the asymmetric dimension ratio.
This proves (7) by iterating the middle contraction.
The same proof for the negative-offset Choi
coefficient exchanges the input and output physical
indices in the middle tensors, giving C_-.
For j=0 its trace reduces to tr(GHGH)=P_k.
This argument works before taking spatial limits;
the stationary statement follows by taking the
two boundary widths to infinity at fixed j.

### 4.2 The fixed Bell vector and positive source

In the four-dimensional physical Kraus-label
matrix space use the normalized identity vector
with entries delta_(o,p)/2. Its associated
linear combination of Kraus matrices is the same
for either orientation:

    K_I=(1/2) sum_o L^±_(o,o)
        =sum_(o,i) M_(o,i) tensor M_(o,i).

Thus K_I v=vec(Phi(H))=v. Complete the identity
label to an orthonormal basis of the label space.
Orthogonal change of Kraus basis preserves the
CP map. It follows that

    Z_±=C_±(X_0)-X_0
        = sum_(a != I) K_a X_0 K_a^T >=0.

Consequently C_±^j(X_0) is increasing in positive
order with j, and

    F_k(±;j+1)-F_k(±;j)=Tr[R C_±^j(Z_±)]>=0.         (8)

In contrast to the temporal signed renewal,
this spatial increment formula has a genuinely
nonnegative CP representation.

### 4.3 Stable cyclic transient at singular G

Let P be the support projector of G and put
Q=P tensor P. Positivity of the ordinary
stationary equation Phi*(G)=G implies
M_(o,i) ker G subset ker G for every o,i.
In particular P M_(o,i)=P M_(o,i) P.
The Kraus matrices of C_± thus satisfy
Q L=Q L Q, so all of (7)-(8) can be compressed
to Q. Replace v by Qv and restrict R and the
Kraus matrices to that support. We use the same
letters below. The Bell Kraus still fixes v.
Now R is strictly positive.

Since F_k(±;j)<=1, the increasing positive
sequence X_j=C_±^j(X_0) is uniformly bounded
in norm on this finite-dimensional support:
Tr(R X_j)<=1 implies
||X_j||<=1/lambda_min(R). Hence it converges
to a positive fixed point X_inf of C_± on
this support. Its trace against R is one by
the propagation result in CARRY_SHIFTED_TRANSPORT.
This statement does not assert uniqueness of
fixed points on the full matrix space.

For Y_j=C_±^j(Z_±)>=0, that previous propagation
estimate gives, for every 1<w<sqrt(2),

    Tr(R Y_j) <= 1-F_k(±;j)
              <= C(w)^(2k) w^(-2(j+1)),

where C(w) is its one-step tilt constant.
Strict positivity of R on the compressed
space gives the same exponential bound on
||Y_j||, with a fixed additional factor.
Let V_± be the finite-dimensional invariant
linear span of all Y_j. Choose a basis from
finitely many of these iterates. Applying a
further n powers of the map to each basis
vector gives a bound O_(k,w)(w^(-2n)) on
the norm of C_±^n restricted to V_±. Therefore

    rho(C_± restricted to V_±) <= 1/2

by letting w increase to sqrt(2). If Z_±=0
the transient span is zero and the cumulative
profile is already constant. All inverses
below are on the transient span, avoiding
peripheral modes in the unused space.

In particular the limiting increment is
summable in norm and

    X_inf-X_0 = (I-C_±)^(-1) Z_±.

This gives a constructive exact rational
procedure at every fixed k: the ordinary
stationary Grams are rational by the
simple-eigenvalue theorem, their support
compression can be represented in a rational
basis, and the finite Krylov span can be
computed by rational elimination. No claim
of favorable complexity as k grows is made.

For a scalar variable v_0 near zero, sum (8)
to obtain the generating function

    sum_(j>=0) v_0^j F_k(±;j)
      = [P_k+v_0 Tr(R (I-v_0 C_±)^(-1) Z_±)]/(1-v_0).

The transient resolvent has no poles at |v_0|<2.
This is a finite rational version of the prior
analytic spatial-deficit theorem. In particular
the desired zero-momentum scalar has the exact
resolvent representation

    M_k = P_k + (1/5) sum_(s in {+,-})
                     Tr[R (I-C_s/4)^(-1) Z_s].       (9)

It follows by summing the positive increments
with weights 4^-j and using M=(3/5) sum_j p.
The factor 1/5 includes both the geometric
spatial weighting and the normalization by
g_0(1)=5/3. Equation (9) is an exact transfer
target for the zero-momentum criterion. The
fixed-k transient radius does not bound its
source or resolvent uniformly as k increases.

## 5. Exact two-layer spatial profile

For k=1,2 use the pinned stationary Grams
from CARRY_FIRST_RETURN and CARRY_DIRECT_MOMENTS.
In both cases G=I/D. At k=1 H=I; at k=2,

    H=(1/15) [[15,0,0,5],[0,15,-3,0],
              [0,-3,15,0],[5,0,0,15]].

The checker reconstructs the integer local
physical products C_(o,i), verifies both
stationary equations, and forms the integral
mixed map L_int(X)=sum_(o,p) A_(o,p) X A_(o,p)^T
where A_(o,p)=sum_i C_(o,i) tensor C_(p,i),
or the same expression with physical input and
output exchanged. Its normalization is

    C_± = L_int / h, h=2^(4k+2).

At k=1 the integer cyclic annihilator of the
seed X_0 (with denominators removed) is

    (L_int-h I)(L_int-(h/2)I).

At k=2 an annihilator is

    L_int^2 (L_int-h I)(L_int-(h/2)I)^2
        (L_int^2-(h/4)^2 I)(L_int^2-(h/8)^2 I).

Both identities are verified on the full seed
matrix in both orientations, not fitted from
a few scalar coefficients. The proposed
closed forms

    F_1(j)=1-2^(-(j+1)),
    F_2(j)=1-(1033/1350+j/6)2^(-j)+(23/675)8^(-j)

satisfy the same normalized recurrences
by direct substitution. In each case the
first degree-many values agree exactly,
so the formulas hold for every integer
j>=0. The repeated root at 1/2 in the
second profile gives the linear polynomial
in its deficit; it is not a slower
exponential spatial eigenvalue.

The scalar shell laws derived by (5) have
q_k(-j)=16^(-j)q_k(j) for j>=1 at these
two depths, and the positive coefficients are

    q_1(j)=(31/60)2^(-j),
    q_2(j)=(4462/10125+(31/180)j)2^(-j)
                              -(20447/81000)8^(-j),

with q_1(0)=7/15 and q_2(0)=629/2700.
They follow by subtracting consecutive
closed profile values and applying (5).
The negative-offset values use (1) and the
proved equality of the two orientations.

Summing the geometric series and their first
and second derivatives yields

| k | P_k | M_k | E[K_k] |
|---:|---:|---:|---:|
| 1 | 1/2 | 43/70 | 63/62 |
| 2 | 121/450 | 454361/1139250 | 713046091/384448050 |

In particular M_2-M_1^2=6991/325500, about
0.0214777. If the shell displacements were
the convolution powers of the single-step
shell law, the multiplicative exponential
test 4^-j would instead give M_2=M_1^2.
This rigorously excludes that proposed
independent-increment model. The unequal
mean drift also excludes simple additivity
of the actual mean shell displacement.
Neither fact establishes a general
obstruction to exponential spreading.

## 6. Reproduction and scope

Node.js >=18, standard library:

    node carry_shell_fluctuation_checks.js > regenerated_shell.json
    cmp carry_shell_fluctuation_receipt.json regenerated_shell.json

The exact checker reconstructs the one-site
physical carry matrices independently and
verifies four ordinary stationary equations,
544 entries of the Bell-remainder identities,
544 vector-annihilator entries and 22 initial
cyclic profile values. It independently builds
full finite-register arithmetic and Hadamard
matrices for both signs, depths one and two,
and widths two and three. It compares 16
shifted Choi contractions to the mixed CP
transfer, checks 72 shell probabilities,
52 adjoint reciprocity equations and 20
normalizations. It also checks 162 stationary
shell coefficients and the exact rational
geometric moment sums.

Small CPU exploratory Krylov calculations
suggested the profile recurrence; the final
certificate checks the integer vector
identities directly. A depth-three exploratory
calculation initially had a copied upper-Gram
entry wrong, corrected during exploration;
no depth-three profile or recurrence is
claimed or used. The exact profile
certificates are deliberately restricted
to depths one and two. No new stationary
fixed-point solve, growing-depth rank
sweep, compiler benchmark, GPU/QPU or
external-model campaign was used.

The main analytic advance is the exact
overlap/fluctuation theorem and the positive
increment transfer with a controlled cyclic
transient. The remaining arithmetic target
is exponential separation of the forward and
reflected reverse shell laws as time grows,
or an equivalent estimate of (9). No
temporal decay theorem is claimed. The
proofs await independent mathematical
review and Lean formalization.
