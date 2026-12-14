# Quantitative upper-history concentration without a uniform gap

Continuation of [Uniform upper-history concentration](https://github.com/patrickdugan/hybrid-notebook/blob/9d027eae017b5ee07783125eb188aab8186ecbcf/paper/coherent_width/CARRY_UPPER_CONCENTRATION.md).
Baseline: 9d027eae017b5ee07783125eb188aab8186ecbcf.
We retain every earlier certificate. All estimates below concern
the actual upper-half-chain controlled modular arithmetic and
fixed all-wire Hadamards, with arbitrary changing arithmetic signs.

## 1. Results

Let S be the infinite y-register increment, W the product Walsh
automorphism, a_s=Ad_(A_s W), and

    Psi_s = (I+Ad_(S^s)) a_s / 2.

Use the normalized tracial Hilbert space of the two upper
half-chains. Let E_m denote the trace-preserving conditional
expectation onto their lowest m paired sites, with E_0 the
scalar projection. Define the regularity norm

    R(Y)=sum_(m>=0) 2^(m/4) ||Delta_m Y||_2,
    Delta_0=E_0, Delta_m=E_m-E_(m-1) for m>=1.

Every local observable has finite R. The insertion vectors for
any fixed-size upper-history observable also have finite R,
with a uniform explicit constant independent of the sign word.

For a centered test Y of finite R, any centered X of norm at
most one, and every four-step product P_w of upper channels,
we prove the dual defect inequality

    |<Y,X>| <= 51000 R(Y) (||X||_2^2-||P_w X||_2^2)^(1/128).

Equivalently the power of the square-root defect is 1/64.
Consequently, for D_w=I-P_w*P_w,

    ||1_[0,t](D_w) Y||_2^2
          <= min(||Y||_2^2, 51000^2 R(Y)^2 t^(1/64))

for 0<t<=1. This is an explicit spectral-tail estimate on
the actual infinite-dimensional defect, at any regular test.
The estimate implies a uniform polynomial rate of averaged
correlation decay:

    (1/N) sum_(j<N) |<Y_j,X_j>|
           <= 51000 R_max (4/N)^(1/128),

where X_j are successive centered iterates of arbitrary signs,
||X_0||_2<=1, and R(Y_j)<=R_max for centered tests.

For every fixed Walsh-type tolerance epsilon>0 the previous
common upper-history typical projector Q_L can now be chosen
with type-I error O_epsilon(L^(-1/128)), uniformly over signs.
The exponential type-II exponent is unchanged. The previous
qualitative mixed-sign compression result strengthens to

    r_delta(sigma_L)/2^L = O_delta(L^(-1/128))

at each fixed discarded Schmidt weight 0<delta<1.

There is an important complementary negative result:
every nonempty finite product of upper channels has centered
operator norm exactly one. In particular zero belongs to
the essential spectrum of every four-step defect D_w.
The regularity bound is necessary to obtain a quantitative
correlation estimate by this approach. It is not a spectral
gap estimate on the whole operator Hilbert space.

The polynomial exponent is deliberately conservative, and
the explicit prefactors for multi-bit history tests are very
large. This is an all-depth asymptotic theorem, not a practical
finite-depth compression estimate. The new theorem gives no
physical spatial Schmidt-rank lower bound, no upper bound
on the physical spatial purity, and no exponential type-I
large-deviation estimate. The arithmetic-specific weighted
J_L condition remains open.

## 2. Uniform spatial regularity of the basic maps

All Hilbert norms in this note are normalized trace 2-norms.
Let B be the closed span of powers S^k on the y chain.
Write P and Q for the orthogonal projections onto the paired
Hilbert spaces

    L2(M_x) tensor B,
    L2(M_x) tensor W(B),

respectively. Write E_x for the projection onto x-only
vectors and D_x for the computational-diagonal projection
on x-only vectors. We use the exact 4/5 centered angle
bound of CARRY_UPPER_CONCENTRATION, Section 2.

### 2.1 Localized projection estimates

Take Y on the lowest m paired sites, r=2^m. The y part
of its matrix-unit expansion uses E_ab for 0<=a,b<r.
Exactly on the infinite chain,

    E_ab=S^(a-b) P_b,

where P_b selects low residue b. Averaging its conjugates
by S over r consecutive powers gives S^(a-b)/r.
Thus on the local Y,

    P Y = (1/r) sum_(j=0..r-1) Ad_(S^j)(Y).

In particular P Y is a sum of terms X_k tensor S^k,
with |k|<r and x-only low-m coefficients X_k. Orthogonality
of the shift powers gives

    sum_k ||X_k||_2^2 = ||P Y||_2^2 <= ||Y||_2^2.

Let S_n increment just the lowest n y bits. For |k|<2^n,
the exact wrap probability gives

    ||S^k-S_n^k||_2^2 = 2 |k|/2^n.

For n>=m+1 the integers k with |k|<r are distinct modulo
2^n. The errors S^k-S_n^k are mutually orthogonal:
both summands change the low-n residue by k. Equivalently
they lie in distinct eigenspaces of conjugation by the
low-n diagonal root-of-unity phase operator.
Replacing each shift by S_n^k therefore gives a local
approximation and the bound

    ||(I-E_n) P Y||_2 <= sqrt(2) 2^(-(n-m)/2) ||Y||_2

for n>=m+1. At n=m use the trivial bound ||Y||_2.
Walsh preserves low-site support and commutes with E_n,
so the identical statement holds for Q. The twirl identity
for Q uses the conjugate shift W(S).

### 2.2 Localized automorphism estimates

Split the adder after the lowest m paired sites. In its
low output coordinates u,v, conjugation of a local matrix
unit by A_s is a low matrix unit tensored with a high-y
shift of exponent s(d(u)-d(v)), where d is the low
outgoing carry or borrow. This exponent is in {-1,0,1}.
This follows directly by comparing the two high
permutations controlled by the two low columns.
The high base adder cancels on the input identity.

Replacing the high shift by its truncation to n-m
high bits gives the same squared wrap probability.
Different low matrix units remain orthogonal, hence
for any local Y (not necessarily bounded in a uniform
operator norm as m grows),

    ||(I-E_n) Ad_(A_s)(Y)||_2
          <= sqrt(2) 2^(-(n-m)/2) ||Y||_2

when n>=m. The formula extends to n=m using the
trivial truncation of a high shift to identity.
The inverse adder has the opposite sign, so the same
estimate applies to a_s and its inverse. This is a
low-boundary localization estimate relative to the
2-norm of Y; no dimension-dependent operator-norm
estimate has been used.

### 2.3 Localized multipliers

For multiplication on the left by S^s, the difference
S^s-S_n^s is supported on the input projector onto
low-n wrap residues (all ones or all zeros).
Its operator norm is at most two. With Y supported
on the lowest m sites, independence of the intervening
n-m bits in the product trace yields

    ||(S^s-S_n^s)Y||_2
       <= 2 2^(-(n-m)/2) ||Y||_2.

The same bound for right multiplication follows by
adjoint and reversal of the shift sign. The truncated
products are local, so these also bound their E_n tails.

### 2.4 The regularity norm

For local Y on m sites and T=P,Q,a_s,a_s^(-1), all
terms with j<=m in R(TY) are bounded by
2^(j/4)||Y||_2. For j>=m+1, bound the dyadic
increment by the tail after j-1, using the estimates
above (at j=m+1 the trivial bound suffices for P,Q).
This gives

    ||Delta_j T Y||_2 <= 2 2^(-(j-m)/2)||Y||_2.

For left or right multiplication by S^s the same
formula holds with coefficient 3. Put t=2^(-1/4).
Summing the geometric series shows

    R(T Y) <= 2^(m/4)||Y||_2 [
          1/(1-t)+2 t/(1-t)].

For the multiplier replace 2 by 3.
Since t<6/7, the bracket is less than 19 or 25,
respectively. Applying these bounds to each local
dyadic component of an arbitrary finite-R vector and
summing proves

    R(PY), R(QY), R(a_s^±1 Y) <= 20 R(Y),
    R(S^s Y), R(Y S^s)        <= 32 R(Y).

The sum of dyadic components converges absolutely in
L2. The argument can first be applied to finite sums
and then extended using the component estimates and
monotone convergence of the regularity sum.
The projections E_x, D_x E_x and their orthogonal
complements commute with E_m and are contractions
on each dyadic component. They therefore do not
increase R. The scalar subtraction I-E_0 also does
not increase R.

## 3. Quantitative dual inequality

Write X_0=X and X_j=Psi_(s_j) X_(j-1) for the four
steps, and put

    d = sqrt(||X_0||_2^2-||X_4||_2^2),   0<=d<=1.

The averaged-unitary parallelogram identity gives
at every step

    ||X_j-a_(s_j) X_(j-1)||_2 <= d,
    ||(I-Ad_S)X_j||_2 <= 2d,
    ||(I-Ad_(W(S))) X_(j-1)||_2 <= 2d.

The sign of the shift does not affect the norm of
its difference from identity. For the last relation
use a_s^(-1)(S)=W(S), established earlier from the
adder commuting with S. In particular X_1,X_2,X_3
each satisfy both approximate commutation bounds.

### 3.1 Tests orthogonal to the x-only space

For a local test Z on m sites, the exact finite-cycle
twirl in Section 2.1 gives, for j in {1,2,3},

    |< (I-P)Z, X_j >|
       <= ||Z||_2 min(1, 2^m d).

Indeed telescope the successive conjugations in the
twirl. The mean of the distances from the original
X_j is at most (2^m-1)d. The independent trivial
bound follows because I-P is an orthogonal projection.
The same inequality holds for I-Q. On a general
finite-R vector decompose into local dyadic components
and use min(1,u)<=u^(1/4). Thus

    |< (I-P)Z, X_j >|, |< (I-Q)Z, X_j >|
       <= d^(1/4) R(Z).

For Y orthogonal to the x-only space, telescope Y
through r consecutive alternating projections P,Q:
write Y as the sum of its r successive losses
(I-P)Y, (I-Q)P Y, and so on, plus the residual.
All projected vectors remain orthogonal to the x-only
space. Their R norm increases by at most 20 per step,
whereas the residual norm is bounded by
(4/5)^(r-1)||Y||_2 by the earlier uniform angle.
Therefore

    |<Y,X_j>| <= R(Y) [
       d^(1/4) sum_(k=0..r-1) 20^k + (4/5)^(r-1)].

For d>0 take r-1=floor(log_25(d^(-1/4))).
Then d^(1/4)20^(r-1)<=(4/5)^(r-1).
Put beta=log(5/4)/(4 log(25)). The bracket is
at most (39/19)(5/4)d^beta <3 d^beta.
The exact inequality (5/4)^16>25 proves beta>1/64.
We obtain

    |<Y,X_j>| <= 3 R(Y) d^(1/64).                 (1)

At d=0 take the limit in the same argument with an
arbitrary positive upper bound in place of d.

### 3.2 Centered x-only tests and the initial vector

For a centered Y decompose it into the three orthogonal
test components

    (I-E_x)Y, (I-D_x)E_x Y, D_x E_x Y.

Each has R at most R(Y). Pair the first with X_2 and
apply (1). Let Y_o be the second, x-only off-diagonal
component. Move it backwards across the deterministic
step a_(s_2), at error at most d||Y_o||_2. The x
projection of a_s^(-1)Y_o is zero: inverse addition
has the same x-dephasing partial trace as addition,
and the outer Walsh preserves the x-only space.
Apply (1) at X_1 to a_s^(-1)Y_o. Its R norm is
at most 20 R(Y). Hence this contribution is at
most 61 R(Y) d^(1/64).

For the centered diagonal component Y_d, instead move
it forward across a_(s_3) to X_3. The x projection
of a_s Y_d equals D_x W(Y_d)=0, since computational
and Walsh diagonals have orthogonal centered parts.
The identical estimate bounds its contribution.
Consequently

    |<Y,X_2>| <= 125 R(Y) d^(1/64).

Finally ||X_2-a_(s_2)a_(s_1)X_0||_2<=2d.
Moving a centered test forward by the two
automorphisms multiplies its R norm by at most 400.
It follows that

    |<Y,X_0>| <= (125*400+2) R(Y) d^(1/64)
              <= 51000 R(Y) d^(1/64).

This is the asserted defect inequality for all
sixteen four-step sign words. All steps use the
actual arithmetic identities and the infinite-shift
angle bound, not finite-dimensional gap extrapolation.

### 3.3 Spectral and source consequences

For the positive contraction D_w, any norm-one X in
its spectral subspace [0,t] has d^2=<X,D_w X><=t.
The dual inequality, taking the supremum over such
X, gives the stated bound on the squared projected
norm of every centered regular Y. If X has a scalar
part, subtract it before applying the centered result;
this does not increase its norm or change the pairing
or the defect. In particular Y has no mass at zero.
Alternatively the scalar equality result of the
previous note already gives this fact.

For every 0<s<1/128 the spectral measure is integrable
against lambda^(-2s). In particular Y belongs to the
range of D_w^s on the centered space, with

    ||D_w^(-s)Y||_2^2 <= ||Y||_2^2
          +51000^2 R(Y)^2 * 2s/(1/64-2s).

This follows from integrating the tail bound using
lambda^(-2s)=1+2s integral_(lambda..1) t^(-2s-1) dt.
This is a quantitative source condition for the exact
defect spectral measures of the prior concentration
argument.

## 4. No uniform centered spectral gap

The upper half-chain has near-invariant directions
arbitrarily far above its boundary. Fix any sign word
w of k>=1 steps, and any integer b>=1. Start with a
centered norm-one Pauli on the x register at site
m=2kb, so its operator norm is also one.

Suppose a bounded test is supported entirely above
site ell+b-1. Factor the adder into base adders on
the lowest ell bits and the remaining tail, with
the incoming controlled tail shift placed before
the base adders. This order is possible because
the high base adder commutes with its y increment,
and the control can be computed in the low input
coordinates. Truncating this tail shift to its
lowest b bits gives a unitary at normalized
Hilbert-Schmidt distance at most sqrt(2) 2^(-b/2)
from the full controlled correction. The truncated
correction commutes with the high test and its
Walsh image.

Thus a_s on a bounded test supported above
ell+b-1 differs in L2 by at most
2 sqrt(2) 2^(-b/2)||Y||_op from a conjugation
entirely on the tail starting at ell. This
conjugation preserves the operator norm, trace
and 2-norm. Also S differs from its truncation
to the lowest ell sites by normalized 2-norm
sqrt(2) 2^(-ell/2), while that truncation commutes
with every test on the tail. Therefore the averaged
shift in Psi_s costs at most another
sqrt(2) 2^(-ell/2)||Y||_op compared with identity
on that tail.

After j approximating steps choose
ell=2kb-jb>=kb>=b. Each approximate deterministic
step has a norm-one centered output on that tail;
each replacement has error at most 5 2^(-b/2).
Telescoping the contractions shows

    ||P_w Y_b||_2 >= 1-5k 2^(-b/2).

The bounds pass from finite truncations to the
upper half-chain by the established strong L2
limits; all approximating tests remain bounded.
As b tends to infinity these input Pauli vectors
are orthonormal and hence weakly null. Thus every
finite product has norm exactly one on the centered
space. For D_w the expectation on Y_b tends to
zero, and 0<=D_w<=I implies
||D_w Y_b||_2^2<=<Y_b,D_w Y_b> ->0.
This is a Weyl sequence at zero. It proves the
essential-spectrum obstruction despite the scalar
exact equality space at four steps.

The regularity R(Y_b) grows exponentially with the
site index, so this does not contradict Section 3.
No width-independent operator-norm contraction of a
fixed number of upper channels can replace the
regularity estimate.

## 5. Quantitative concentration for actual history observables

### 5.1 Averaged correlation bound

For successive arbitrary-sign iterates X_j with
centered initial norm at most one, apply the four-step
inequality at each position j. Extend any finite
sign string by four signs when necessary. The
squared four-step defects satisfy

    sum_(j<N) (||X_j||_2^2-||X_(j+4)||_2^2) <=4

by telescoping in the four residue classes.
Concavity of the power 1/128 proves the uniform
averaged correlation bound of Section 1. This bound
allows Y_j to vary arbitrarily in a common regularity
ball; no finite test-family approximation is needed.

### 5.2 Fixed-size insertion tests

The one-qubit history insertion map is as in
CARRY_UPPER_CONCENTRATION:

    I_(s,B)(X) = (1/2) sum_(c,d) B_(d,c)
                    S^(sc) a_s(X) S^(-sd).

For an operator norm at most one on the history
qubit, each of the four coefficients has magnitude
at most one. By Section 2 the regularity operator
norm of this insertion or its Hilbert adjoint is
at most 2*32^2*20 < K=65536. A general m-qubit
effect with 0<=B<=I expands in 4^m tensor matrix
units with coefficients of absolute value at most
one. Its block insertion or adjoint therefore has
R operator bound (4K)^m.

In particular the centered final test on identity
has R norm at most R_m=(4K)^m. The initial
inserted vector on identity, after subtracting
its scalar trace, has Hilbert norm at most one.
Indeed the insertion of an effect into a block
of a quantum instrument is completely positive
and dominated in positive order by the
nonselective unital channel. Hence its value
on identity lies between zero and identity.
These identities hold at finite width and pass
to the actual infinite upper history by the
strong limits. Centering costs no factor in the
regularity norm.

For a frequency of a fixed m-bit outcome in a
commuting collection of local history measurements,
use the covariance expression of the earlier note:
disjoint-block covariance is a matrix coefficient
of the intervening product of Psi's at the centered
initial and final insertion vectors. Given the
starting position, the final tests have R<=R_m
uniformly over every sign word and all later
positions. Thus their mean absolute covariance
has the bound of Section 5.1.

For N sliding windows, overlapping pairs and
individual variances contribute at most
(2m-1)/N. Summing the disjoint-pair bound first
over later positions for each initial position
and then over initial positions gives, for the
empirical frequency f,

    Var(f) <= (2m-1)/N
           + 102000 R_m (4/N)^(1/128).           (2)

Here we use sum_(k=1..N) k^(1-1/128)<=
N^(2-1/128); covariance terms are counted twice.
The same argument applies to disjoint regularly
spaced blocks: the loss sum for their subset of
time positions is at most the full telescoping
sum. In particular both the Walsh triple tests
and the sign-permuted triple spectral measurements
of the previous note have polynomially vanishing
error. These universal constants are very loose.
Even at moderate sizes (2) is worse than the
trivial variance bound, so it is an asymptotic
guarantee rather than a numerical prediction.

### 5.3 Type-I rate and spatial compression

Use the previous exact sign-independent Walsh
triple probabilities p and the conditional entropy
h_W=0.9966581113... . For every epsilon>0 choose
a fixed neighborhood of p on which the empirical
conditional entropy is <=h_W+epsilon/2.
The successor-list type-counting proof is unchanged.
The associated Walsh-diagonal projector Q_L
has eventually

    rank Q_L <= 2^((h_W+epsilon)L).

Equation (2), Chebyshev, and the union bound over
the eight outcomes now give

    1-tr(omega_L Q_L) = O_epsilon(L^(-1/128))

uniformly in the signs, where omega_L=H_L/D.
The exact flat Walsh diagonal of G_L gives
tr(G_L Q_L)=rank(Q_L)/D. Thus for fixed sufficiently
small epsilon the type-II error stays exponentially
small with the earlier exponent, while type-I
now has an explicit polynomial bound. The disjoint
spectral triple subspaces likewise have polynomial
error and retain their previous entropy ceiling
on the dimension exponent.

For the normalized actual spatial Choi matrix
A=G_L^(1/2) H_L^(1/2), ||A||_F=1. As in the prior
proof, split A through Q_L and its complement:

    ||A||_1/sqrt(D)
       <= sqrt(tr(G_L Q_L) tr(omega_L Q_L))
          +sqrt(tr(G_L(I-Q_L)) tr(omega_L(I-Q_L))).

The squared right side is at most twice the sum
of the two small error terms. Hence

    ||A||_1^2/D = O(L^(-1/128)).

The squared singular-value tail after r terms is
at most ||A||_1^2/(r+1), by monotonicity of the
singular values. Taking r of order ||A||_1^2/delta
gives the announced uniform polynomial bound on
r_delta(sigma_L)/D. By Cauchy-Schwarz on the
retained mass this also gives a lower bound
D tr(sigma_L^2) >= c_delta L^(1/128) eventually.
This last lower bound is in the direction of
compression, not entanglement growth. For the
homogeneous all-addition chain the earlier exact
kernel upper bound gives a much stronger
exponential rank-fraction saving.

The polynomial estimate supplies neither an
upper bound on physical purity nor a lower bound
on the actual spatial approximate rank. The joint
weighted arithmetic moment remains a distinct
question.

## 6. Verification

Node.js >=18, standard library only:

    node carry_quantitative_checks.js > regenerated_quantitative.json
    cmp carry_quantitative_receipt.json regenerated_quantitative.json

The exact checker verifies 112 shift wrap norms,
100440 disjoint-entry orthogonality cases,
56160 finite-cycle twirl entries, 8160 local
multiplier entries, 1632 matrix-unit conjugation
cases with 45696 direct arithmetic columns,
3360 controlled-shift factorizations, 128 exact
averaged-unitary norm-loss equations, 132 shift
commutator equations, and eight x-dephasing
identities. All arithmetic signs are included.
The integer constant checks certify the quoted
regularity and defect exponents. The uniform
angle theorem is used from the pinned previous
proof, not rebenchmarked.

The local replay passed in 0.33 seconds (about
53 MiB peak RSS); the committed source and
receipt were fetched again and replayed exactly
in the available JavaScript execution environment.
The new infinite-dimensional inequalities, the
essential-spectrum argument and the polynomial
rate are analytic proofs; the finite checks
are independent regressions on their local
ingredients, not numerical tests of asymptotic
mixing.

No deep stationary solve, repeated carry rank
sweep, compiler benchmark, GPU/QPU computation
or external-model campaign was used. Independent
mathematical review and Lean formalization
remain open.

The next focused problem is stronger control of
the joint G_L H_L spectrum. For exponential
type-I errors a different large-deviation
mechanism is required; the new essential-spectrum
obstruction rules out proving this merely by a
uniform operator-norm gap for a bounded number
of the unconditioned upper channels.
