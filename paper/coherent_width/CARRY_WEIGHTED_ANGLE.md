# Weighted shift angle and an improved quantitative history rate

Continuation of [Quantitative upper-history concentration](https://github.com/patrickdugan/hybrid-notebook/blob/a7065d0731b38f1bcaab2f6960f88512c89ac633/paper/coherent_width/CARRY_QUANTITATIVE_UPPER.md).
Baseline a7065d0731b38f1bcaab2f6960f88512c89ac633.
All preceding arithmetic, spectral, and primitive-kernel certificates are retained.
This note improves the quantitative regular-test estimate for the actual
upper-half-chain history channels, uniformly over changing arithmetic signs.

## 1. Results

Use the upper-half-chain increment S on y, its Walsh conjugate W(S),
the signed arithmetic automorphisms a_s=Ad_(A_s W), and the channels

    Psi_s=(I+Ad_(S^s)) a_s/2.

Use the previous dyadic regularity norm on the paired spatial chain:

    R(Y)=sum_(m>=0) 2^(m/4) ||Delta_m Y||_2,
    Delta_m=E_m-E_(m-1) for m>=1, Delta_0=E_0.

For a four-step product P_w of these channels write D_w=I-P_w*P_w.
The following uniform estimate supersedes the earlier power 1/128:

    |<Y,X>| <= 4200000 R(Y) <X,D_w X>^(1/12),

for centered Y of finite R and centered ||X||_2<=1.
The prefactor is deliberately conservative. This implies

    ||1_[0,t](D_w)Y||_2^2 <= min(||Y||_2^2,
                                 4200000^2 R(Y)^2 t^(1/6)),
    Y in ran(D_w^s) for every 0<s<1/12.

The uniform averaged correlation rate, the upper-history typical-test
error, and the actual spatial approximate-rank-fraction upper bound
all improve from O(L^(-1/128)) to O(L^(-1/12)). In particular, with
sigma_L the physical stationary Schmidt density and any fixed 0<delta<1,

    r_delta(sigma_L)/2^L = O_delta(L^(-1/12)),

uniformly in the sign word. There is also the physical entropy upper
bound

    S_(1/2)(sigma_L) <= L-(1/12)log2 L+O(1),

where S_(1/2)=2 log2 tr(sigma_L^(1/2)). These are compression bounds.
The essential-spectrum obstruction in the preceding note remains
valid. This calculation does not give physical Schmidt-rank growth
or an upper bound on physical purity. The weighted J_L condition
remains open.

The new ingredient is an exact *weighted* shift-algebra angle in the
infinite-width limit. It avoids repeated multiplication of the full
spatial regularity norm by 20 during the alternating projection
argument.

## 2. Absolute weighted rows of the infinite overlap

Let B be the closed Hilbert span of S^k, k in Z, on the y chain.
As before the centered subspaces B and W(B) have orthonormal bases
indexed by nonzero integers. Their real overlap is

    C(k,l)=tau(S^(-k) W(S^l)).

Here W is an automorphism, not a formal limit of an infinite Walsh
matrix. The finite shift wrap estimate implies convergence of the
finite-width trace for every fixed pair of signed integer indices.
Consequently the exact finite recurrence of CARRY_UPPER_CONCENTRATION
passes to C, without modular reduction of the indices:

    C(2a,2b)=C(a,b),
    C(2a,2b+1)=C(2a+1,2b)=0,
    C(2a+1,2b+1)=-(C(a+1,b+1)-C(a+1,b)
                     -C(a,b+1)+C(a,b))/4.

The zero row and column vanish away from (0,0), whose entry is 1.
Also C(k,l)=C(l,k)=C(-k,-l). The previous exact exceptional
finite-width values give

    C(1,1)=-1/5, C(1,-1)=1/3.

We prove for every real 0<=beta<1 the bound

    sum_(l!=0) |C(k,l)| |l|^beta <= c_beta |k|^beta (k!=0),
    c_beta=(2/5)/(1-2^(beta-1)).                          (1)

Only beta=0 and beta=2/5 are needed for the main theorem.

### 2.1 The exceptional row as a weighted binary tree

Row 1 vanishes at all even l. For odd |l|>=3, write l=2b+1.
The row-zero terms in the recurrence vanish and precisely one
of b,b+1 is odd. If that odd integer is p, then

    |C(1,l)|=|C(1,p)|/4,       0<|p|<|l|.

The two roots 1 and -1 have absolute weights 1/5 and 1/3.
Each odd parent p gives children 2p-1 and 2p+1, except that the
self-child at each root is omitted. Thus every nonroot odd
integer has exactly one parent.

To avoid presupposing summability, let R_M be the sum of
|C(1,l)| |l|^beta over 0<|l|<=M, M>=1. Each included
nonroot has its parent in the same finite range. Bound its
contribution by the sum over both children of all included
parents, subtracting the two root self-children. Concavity
of x^beta on the positive reals gives

    ((2|p|-1)^beta+(2|p|+1)^beta)/2 <= (2|p|)^beta.

It follows that

    R_M <= (3/4)(1/5+1/3) + 2^(beta-1) R_M
         = 2/5 + 2^(beta-1) R_M.

As 2^(beta-1)<1, taking the monotone limit proves (1)
for k=1. Simultaneous negation gives k=-1.

### 2.2 Induction over the remaining rows

For even k=2a!=0, the parity rule multiplies the weighted
row sum for a by 2^beta. For positive odd k=2a+1>=3,
both a and a+1 are nonzero. Bound the four-term recurrence
by the triangle inequality. Every lower-column coefficient
with index b!=0 contributes to two possible odd l, namely
2b-1 and 2b+1, with the factor 1/4. The zero-column
coefficients are zero. Summing and using the same concavity
bound shows

    row_beta(2a+1)
        <= 2^(beta-1) [row_beta(a)+row_beta(a+1)]
        <= c_beta 2^beta [a^beta+(a+1)^beta]/2
        <= c_beta (2a+1)^beta.

This induction is over strictly smaller positive indices.
Negative indices follow by negation symmetry. The sums
are nonnegative so the rearrangements of their absolute
majorants are justified. This proves (1).

## 3. A weighted Hilbert-space contraction

Choose alpha=1/5. A vector in the centered part of either
shift space on the paired chain has the coefficient
representation

    Z=sum_(k!=0) X_k tensor S^k

or the same expansion with W(S^k). The x-coefficients
X_k lie in L2(M_x). Give either representation the norm

    M_alpha(Z)^2 = sum_(k!=0) |k|^(2 alpha) ||X_k||_2^2.

The Hilbert projection between the two spaces acts by C
on these coefficients. The conjugated scalar matrix for
the weighted norm has entries

    A(k,l)=|k|^alpha C(k,l) |l|^(-alpha).

Apply the weighted Schur test to its entrywise absolute
values, with the positive Schur vector h_k=|k|^alpha.
The row inequality is

    sum_l |A(k,l)| h_l
       = |k|^alpha sum_l |C(k,l)|
       <= (4/5) h_k,

by (1) at beta=0. Symmetry and (1) at beta=2 alpha give

    sum_k |A(k,l)| h_k
       = |l|^(-alpha) sum_k |C(k,l)| |k|^(2 alpha)
       <= c_(2 alpha) h_l.

At beta=2/5, 2^(-3/5)<2/3, as seen by taking fifth powers.
Hence c_(2/5)<6/5. The squared Schur norm is at most 24/25,
and sqrt(24/25)<49/50. This argument holds for finite
restrictions and then by density on the infinite weighted
space. It also holds for Hilbert-valued coefficients:
replace coefficient vectors by their norms in the
pointwise triangle inequality and use the same scalar
nonnegative matrix bound.

Thus every alternating projection between the two
centered shift spaces contracts M_alpha by at most 49/50.
It is important that this is an estimate on the weighted
space of *shift coefficients*, rather than on R for
arbitrary paired-chain vectors.

There is a useful general range of exponents. For
0<alpha<1/4, the same proof gives a weighted contraction
whenever (4/5)c_(2 alpha)<1, equivalently

    2^(2 alpha-1)<17/25.

All the steps below then give a defect exponent
alpha/(2(1+alpha)), with alpha-dependent constants.
The supremum of that interval is about 0.0907, compared
with 1/12=0.0833 used in the explicit rational certificate.
This does not assert optimality of the weighted-angle
approach or of the true decay exponent.

## 4. Pairing a regular shift test against a near-fixed vector

Use the same P,Q,E_x,D_x as in CARRY_QUANTITATIVE_UPPER:
P and Q project to L2(M_x) tensor B and
L2(M_x) tensor W(B), E_x projects to the x-only
space, and D_x is computational dephasing on x.
We retain its proved R(a_s^±1) bound 20 and R
bound 32 for each left or right shift multiplier.

For the four-step sequence put X_j=Psi_(s_j)X_(j-1) and

    d=sqrt(||X_0||_2^2-||X_4||_2^2).

In particular 0<=d<=1. The exact averaged-unitary norm-loss
identity established earlier gives for j=1,2,3

    ||(I-Ad_S) X_j||_2 <= 2d,
    ||(I-Ad_(W(S))) X_j||_2 <= 2d.

The deterministic replacement at each of the four steps
costs at most d.

### 4.1 First projection of a spatially regular test

For any test Z with y support in its lowest m sites,
the earlier exact finite-cycle twirl for P gives

    |<(I-P)Z,X_j>| <= ||Z||_2 min(1,2^m d).

The same holds for Q. This only needs locality on y;
tensor density extends it to arbitrary L2 x-coefficients.
Decomposing a general test Y into its dyadic components
and using min(1,u)<=u^(1/4) gives

    |<(I-P)Y,X_j>| <= R(Y) d^(1/4).

If Y is orthogonal to the x-only space, its P projection
has no zero shift component. For a local component
Delta_m Y the exact twirl gives support |k|<2^m in
the shift expansion and hence

    M_alpha(P Delta_m Y) <= 2^(alpha m)||Delta_m Y||_2.

As alpha<=1/4, summing the components proves

    M_alpha(P Y) <= R(Y).

No weighted projection claim for non-shift vectors is
needed beyond this first entry into the shift space.

### 4.2 Controlled cutoff for subsequent projections

Let Z lie in either centered shift space with finite
M=M_alpha(Z). Take r=2^n>=2 and discard all modes
|k|>=r/2. Their ordinary Hilbert norm is at most
(2/r)^alpha M by orthogonality of the exact powers.
Replace each remaining S^k by S_n^k on the lowest n
bits; for the Walsh-shift expansion conjugate this
replacement by W.

The exact squared wrap norm is 2|k|/r. The errors for
distinct retained k are orthogonal because they change
the low-n residue by distinct amounts modulo r. This
orthogonality persists after Walsh conjugation and
tensoring arbitrary x-coefficients. Since 2alpha<=1
and 2|k|/r<1, the squared norm of the low-mode error
is bounded by

    sum_(|k|<r/2) (2|k|/r) ||X_k||_2^2
       <= (2/r)^(2 alpha) M^2.

The total error in the approximant Z_n is therefore
at most 2(2/r)^alpha M by the triangle inequality.
We make no assumption of orthogonality between the
discarded high modes and the low-mode errors.
The retained truncated powers are orthonormal, so
||Z_n||_2<=M. It is local on y (possibly nonlocal
on x), and we can apply either finite-cycle twirl.

For P or Q, denoted here by T,

    |<(I-T)Z,X_j>| <= [2(2/r)^alpha+r d] M.

When 0<d<=1 choose a dyadic r with

    d^(-5/6) <= r <= 2 d^(-5/6),   r>=2.

This is always possible. Since 2*2^(1/5)<3, the bracket
is at most 5 d^(1/6). At d=0 take r arbitrarily large.
Thus

    |<(I-T)Z,X_j>| <= 5 M_alpha(Z) d^(1/6).        (2)

This cutoff uses only the true spatial wrap law and the
coefficient moment, rather than exponential growth of
a regularity norm under many alternating projections.

### 4.3 The alternating series

For Y orthogonal to the x-only space, start with Y and
project successively by P,Q,P,Q,... . The first loss
has pairing at most R(Y)d^(1/4). Its residual has
M_alpha at most R(Y). For every following loss use
(2), and for each residual use the weighted angle of
Section 3. All residuals are still orthogonal to the
x-only space, so the angle applies at every step.
They converge to zero in ordinary Hilbert norm.
Summing the telescoping series of pairings gives

    |<Y,X_j>| <= R(Y)[d^(1/4)+5 sum_(k>=0)(49/50)^k d^(1/6)]
                <= 251 R(Y) d^(1/6).                (3)

This proves the improved non-x test inequality uniformly
in j=1,2,3 and the sign word. For the general alpha range
of Section 3, choose r of order d^(-1/(1+alpha));
the analogous bound has the power alpha/(1+alpha)
of d and a finite Schur-geometric prefactor.

## 5. Four-step defect and its spectral tail

For centered Y at X_2, decompose Y into non-x,
x-only off-diagonal, and x-only diagonal components
exactly as in CARRY_QUANTITATIVE_UPPER. Their individual
R norms are at most R(Y). Apply (3) directly to
the first. Move the off-diagonal component backwards
through a_(s_2) to X_1, and the centered diagonal
component forwards through a_(s_3) to X_3. Both moved
tests are orthogonal to the x-only space by the
earlier exact adder dephasing and Walsh identities.
Each move costs at most d||Y||_2 and gives an R norm
at most 20 R(Y). Therefore

    |<Y,X_2>| <= (251+2(20*251+1)) R(Y) d^(1/6).

Finally move the initial test forward two deterministic
steps, with R inflation at most 400 and cumulative
error at most 2d||Y||_2. The resulting bound is

    |<Y,X_0>| <= [(251+2(20*251+1))*400+2] R(Y) d^(1/6)
               <= 4200000 R(Y) d^(1/6).

Since d^2=<X_0,D_w X_0>, this is the 1/12 power in
Section 1. The scalar mode is removed, as in the
previous defect theorem. Taking the supremum over
centered unit vectors in the spectral range of D_w
on [0,t] proves the new squared spectral-tail bound.
For 0<s<1/12, integration of that bound gives

    ||D_w^(-s)Y||_2^2 <= ||Y||_2^2
       +4200000^2 R(Y)^2 * 2s/(1/6-2s).

This explicitly proves the source condition for every
regular centered test. The exact no-gap result from
the previous paper is unchanged; the rate has improved
by estimating the regular-test projection, not by
discarding the essential spectrum.

## 6. Concentration and the physical compression consequence

For successive centered norm-at-most-one iterates with
arbitrary signs, the sum of four-step squared defects at
positions 0,...,N-1 is at most four, by telescoping in
four residue classes. Extend the finite word by four
arbitrary signs when necessary. Concavity of x^(1/12)
therefore proves

    (1/N) sum_(j<N) |<Y_j,X_j>|
       <= 4200000 R_max (4/N)^(1/12),

for centered tests with R(Y_j)<=R_max. This result
uses the same fixed-size insertion maps as the preceding
concentration theorem. In particular their earlier
R_m=(4*65536)^m regularity bound remains valid.
Summing the covariance estimate over disjoint windows
and using the trivial bound for overlapping windows
gives, for a fixed m-bit effect frequency f,

    Var(f) <= (2m-1)/N + 8400000 R_m (4/N)^(1/12).

The same summation for disjoint regularly spaced
spectral-block measurements applies to the earlier
triple spectral typical subspace. The constants remain
far too large to make this a finite-depth prediction.
Chebyshev and fixed-tolerance type counting now give

    1-tr(omega_L Q_L)=O_epsilon(L^(-1/12)),
    tr(G_L Q_L)=rank(Q_L)/2^L
                 <=2^(-(1-h_W-epsilon)L),

where omega_L=H_L/2^L and Q_L is the earlier common
Walsh-diagonal triple typical projector. Here
h_W=0.9966581113... and 0<epsilon<1-h_W is fixed.
No change in the entropy exponent or typical set is
necessary. The first equality for the lower state uses
its exact flat Walsh diagonal.

For A=G_L^(1/2) H_L^(1/2), the previous nuclear-norm
split across Q_L gives ||A||_1^2/2^L=O(L^(-1/12)).
It follows directly that

    S_(1/2)(sigma_L)=2 log2 ||A||_1
                   <= L-(1/12)log2 L+O(1).

Also the squared singular-value tail after r terms
is at most ||A||_1^2/(r+1), so for every fixed positive
discarded weight delta,

    r_delta(sigma_L)/2^L=O_delta(L^(-1/12)).

All sign-uniform claims are asymptotic for fixed
tolerance and fixed test size. For homogeneous
all-addition the earlier forbidden-word exact rank
upper bound is much stronger. None of these
compression statements supplies a lower bound on
spatial Schmidt rank, and none proves the desired
growth control of J_L. Exponential type-I concentration
and the joint spatial entropy lower bound still need
a different estimate.

## 7. Verification and reproduction

Node.js >=18, standard library:

    node carry_weighted_angle_checks.js > regenerated_weighted_angle.json
    cmp carry_weighted_angle_receipt.json regenerated_weighted_angle.json

The checker independently evaluates the infinite
overlap recurrence on 60 sampled rows (46,140 entries
and symmetry checks), verifies 1,022 odd-parent
identities, and checks finite-to-infinite trace bounds
at 3,672 pairs of integer indices over eight widths.
It computes certified rational lower and upper fifth
roots of integer powers, so all sampled weighted-row
bounds use outward rational rounding. Direct shift
permutation columns in a larger ambient finite
register verify 4,980 orthogonal low-mode wrap
pairings. Forty-two cutoff fixtures check the sum
of the separate squared errors against the weighted
norm. The proof uses their triangle bound, not
orthogonality between the high-mode removal and the
low-mode errors. The constant inequalities in the
Schur argument and four-step bound are checked
exactly. The first checker attempt caught a JavaScript
Number/BigInt multiplication mismatch; the committed
source corrects it. All committed checks passed and
the exact checker was fetched and replayed remotely
with an identical receipt.

These are finite regressions of the all-index row
induction and Hilbert-space proof above, not empirical
extrapolation of a finite spectral gap. No stationary
Gram solve, repeated temporal rank sweep, compiler
benchmark, GPU/QPU, or external-model campaign is
used. The new analytic results await independent
review and Lean formalization.
