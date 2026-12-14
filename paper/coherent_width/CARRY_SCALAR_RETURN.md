# Signed scalar first returns of the physical replica defect

Companion to [CARRY_FIRST_RETURN.md](https://github.com/patrickdugan/hybrid-notebook/blob/d3df4c69e5b81914f9677b3f50b2d0cbace2cfb9/paper/coherent_width/CARRY_FIRST_RETURN.md),
[CARRY_PULSE_RENEWAL.md](https://github.com/patrickdugan/hybrid-notebook/blob/2580612dd6150417b5bfa5a43dcb4162af08587a/paper/coherent_width/CARRY_PULSE_RENEWAL.md),
and [CARRY_RETURN_TAIL.md](https://github.com/patrickdugan/hybrid-notebook/blob/87a3bdc129a5b5defe208ac508054d78e5c5b6ef/paper/coherent_width/CARRY_RETURN_TAIL.md).
Baseline 87a3bdc129a5b5defe208ac508054d78e5c5b6ef.
Throughout, use the homogeneous all-addition fixed-H circuit.
The central temporal purity conjecture remains open.

## 1. Results and new target

Let P_n be the stationary physical paired-cut purity, P_0=1.
The replica-defect unitary T of CARRY_SPECTRAL satisfies
P_n=<e,T^n e>, with e=I of normalized tracial norm one.
Put Q=I-|e><e| on this Hilbert space. Define the *scalar*
first-detection amplitudes

    f_n=<e,T(QT)^(n-1)e>, n>=1.

These are distinct from the one-copy centered echo amplitudes
b(w) and their nonnegative energies E_(m,k). In particular,
they retain the signs and interference of the physical purity.

We establish the following results.

* The scalar renewal coefficient f_n has an exact expression
  as a sum over two echo parses having no common interior
  renewal cut, with the Pauli sign of their common word.
  Consequently the actual purity admits a signed renewal
  directly, without a sufficient bound on J_n.
* Exponential physical purity decay is equivalent to the two
  scalar conditions

      limsup_(n->infinity) |f_n|^(1/n)<1,
      sum_(n>=1) f_n <1.                              (S)

  The second sum is absolutely convergent under the first.
  Neither condition is inferred from the finite prefix.
* For f_n^[N] formed at the *same* finite spatial width N on
  each shore through every moment of order <=n, the exact
  coupling bound of CARRY_FIRST_RETURN yields

      |f_n^[N]-f_n| <=16 sqrt(n) p_n(N),               (C)

  with p_n(N)=Pr[Bin(N,1/2)<n]. In particular at N=4n the
  error is at most 16 sqrt(n)(16/27)^n. Thus the exponential
  decay part of (S) is equivalent for stationary coefficients
  and coefficients on this growing-width diagonal.
* All first ten scalar coefficients are strictly positive,
  using the existing certified physical moments alone.
  No new stationary transfer solve is used.
* The following alternative infinite-tail hypothesis would
  imply the same conditional purity rate as Astra's (A):

      |f_n^[4n]| <= (3/125)(9/10)^(n-11), every n>=11. (T)

  Then P_L<=(39/40)^L for every L. The width here is 4n per
  shore, instead of 10n in the previous return-energy test.
  The bound on the entire width correction beyond n=10 is
  less than 0.041 when discounted by (40/39)^n.

Condition (T) concerns one real scalar at each depth and
preserves replica interference before imposing an absolute
bound. It is an alternative target, not asserted to be
logically implied by the previous sufficient tests. It is
unproved. There is also a fixed-width obstruction: at each
finite box the scalar coefficients decay exponentially, but
their sum equals one. Thus fixed-width convergence alone
cannot establish (S) or the uniform-in-n envelope (T).

## 2. Direct physical renewal

At finite width the two-copy swap identity gives a unitary
T with normalized return vector e. At infinite width use
the explicitly constructed unitary of CARRY_SPECTRAL
(commit f35424fd3ab25dd79072f7da866c126cfadd51e6).
All fixed-order moments converge to P_n. We work in the
cyclic Hilbert space of this unitary; no assumption about
the rank of a stationary carry Gram is needed.

Inserting Q+|e><e| between successive steps until the first
return projection gives

    P_n = sum_(j=1..n) f_j P_(n-j).                   (1)

In particular f_n is also the unique triangular scalar
function of the first n physical moments:

    f_n=P_n-sum_(j=1..n-1) f_j P_(n-j).

This identity holds at every finite width and in the limit.
All amplitudes are real, as the moments P_n are real.
No sign of f_n is assumed.

For |z|<1 define the analytic functions

    A(z)=sum_(n>=0) P_n z^n
        =<e,(I-zT)^(-1)e>,
    F(z)=sum_(n>=1) f_n z^n.

The spectral representation of a unitary gives
Re A(z)>1/2: integrate the real part of (1-z w)^(-1)
against its unit probability measure on |w|=1.
Equivalently

    2 Re A(z)-1=(1-|z|^2)||(I-zT)^(-1)e||^2.

In particular A has no zeros in the disk. The recurrence
gives the exact analytic identity

    F(z)=1-1/A(z),   |F(z)|<1.                        (2)

The strict contraction also follows directly from
|A-1|^2<|A|^2 when Re A>1/2. This identifies F as a
Schur function without any finite-order extrapolation.
There is an independent probability bound:

    sum_(n>=1) |f_n|^2 <=1.                          (3)

Indeed the squared norm of the surviving vector
(QT)^n e equals its previous norm squared minus |f_n|^2,
by orthogonality of Q and the return projection. Sum
and take the monotone limit. This is a bound on squared
detection amplitudes, not on their absolute sum or their
exponential rate. At n=10 the known detected probability
is already at least 0.250414. The unobserved complement
of (3) can still carry slowly decaying amplitudes.

## 3. Exactly retaining the signed echo interference

Use the pulse convention in CARRY_FIRST_RETURN. For a word
w of length n, let chi(w)=(-1)^(number of letters 3 in w).
The exact real-Pauli Parseval identity is

    P_n=2^(-n) sum_(|w|=n) chi(w) a(w)^2.             (4)

The stationary first-return amplitudes b(w) satisfy the
pulse renewal and endpoint constraints

    b(0)=1,
    b(p)=0 for other singleton letters,
    b(w)=0 for length>=2 when either endpoint is zero,
    a(w)=sum_(w=uv, |u|>=1) b(u)a(v).

Call a parse of w a tiling into singleton zeros and longer
tiles with both endpoints nonzero. Zero-amplitude tiles
may be included. Let B(P) be the product of its b amplitudes.
Then a(w)=sum_P B(P). Cut positions are the strictly
interior ends of the tiles.

For n>=1 define the real signed cluster coefficient

    C_n=2^(-n) sum_(|w|=n) chi(w)
              sum_(P,P' having no common interior cut)
                       B(P) B(P').

In the sum, P and P' are ordered parses of the same word.
Expand (4) into ordered pairs of parses, then split a pair
at its first common cut, or at its final endpoint if it
has no common interior cut. This uniquely splits the pair
into one cluster and an unrestricted suffix pair. The
factors B(P)B(P'), chi(w) and 2^(-n) are multiplicative
at every common cut. Conversely any cluster and any
suffix pair concatenate uniquely in this decomposition.
Therefore

    P_n=sum_(j=1..n) C_j P_(n-j).

By triangular uniqueness, C_n=f_n. This proves the stated
exact signed-cluster interpretation. Taking absolute values
of individual signed terms before forming C_n generally
loses interference from both the Pauli character and the
distinct parses. The present reduction only takes absolute
values after forming the scalar cluster, when used in (T).

At n=2,3 any nonzero parse with both endpoints nonzero is
a single excursion, because distinct nonzero-length
excursions each require at least two nonzero letters.
Thus

    f_2=2^(-2) sum_(|w|=2) chi(w)b(w)^2=17/900,
    f_3=2^(-3) sum_(|w|=3) chi(w)b(w)^2
       =2349661/321489000.

For example the signed length-three return sum is
2349661/40186125, strictly smaller than the unsigned
13470851/200930625. From length four onward there can
also be pairs of distinct parses within a cluster.
The certificate checks these interference terms on a
signed synthetic renewal fixture, including negative
cluster coefficients. It is a regression for the
algebraic identity, not a replacement physical circuit.
No nonnegativity conjecture for the full arithmetic
sequence f_n is needed or established.

## 4. Exact equivalence for exponential decay

We prove (S) is necessary and sufficient for exponential
decay of the actual nonnegative purity sequence.

Suppose first limsup P_n^(1/n)<1. Then A(z) is holomorphic
on a disk of radius strictly greater than one. The boundary
values of Re A on the unit circle are at least 1/2 by
continuity from the open unit disk. Thus A has no zeros
on the closed unit disk. Compactness and holomorphy on
a larger disk give a zero-free disk of radius >1.
Equation (2) now extends F holomorphically to that disk,
so limsup |f_n|^(1/n)<1. Also

    F(1)=1-1/A(1)<1,

since A(1) is a finite real positive number. This proves
necessity.

Conversely, assume the first condition in (S).
The series for F is holomorphic in a disk of radius >1.
The second condition implies 1-F(1)>0. Hence 1/(1-F)
extends A holomorphically to a disk centered at 1 of some
positive radius. We recall the elementary positive-series
argument for why this suffices. Choose real x<1 sufficiently
close to 1 that the Taylor disk about x supplied by this
extension contains a real point y>1. At x all derivatives
of A are nonnegative by termwise differentiation of its
power series with P_n>=0. Its Taylor series at x converges
at y. Expand the derivatives there by the original series;
all resulting terms are nonnegative, allowing the order
of summation to be interchanged. The binomial theorem
then identifies the finite Taylor sum with sum_n P_n y^n.
Thus the original power series has radius at least y>1.
This is the usual positive-coefficient singularity
argument written explicitly for the present setting.
It proves sufficiency.

This theorem uses the nonnegativity of physical P_n.
The analogous assertion for an arbitrary signed sequence
of synthetic moments would require additional
information about possible complex singularities.

For any rho<1 an explicit stronger condition is

    sum_(n>=1) |f_n| rho^(-n) <=1.                   (5)

If (5) holds, induction in (1) gives |P_n|<=rho^n for
all n, using P_0=1. This is the version used below for
the numerical conditional base 39/40. It is sufficient
and is not claimed necessary for that particular base.

## 5. A linear-width error for the scalar coefficients

Let A_N,F_N denote the finite-width functions at widths
N,N. At each fixed n, the earlier common positive
summand theorem of CARRY_FIRST_RETURN, Sections 4.2-4.3,
gives

    |sqrt(P_k^[N])-sqrt(P_k)| <= 1-(1-p_k(N))^2
                                 <=2 p_k(N).

Both purities lie in [0,1]. Hence for k<=n,

    |P_k^[N]-P_k|<=4 p_k(N)<=4 p_n(N).

This uses the same width for every moment in the finite
recurrence. We do not replace the sequence of moments
inside one recurrence by moments at changing widths.

For |z|<1, equation (2) gives

    F_N(z)-F(z)=(A_N(z)-A(z))(1-F(z))(1-F_N(z)).

Set H(z)=(1-F(z))(1-F_N(z)). Each F is strictly bounded
by one in the unit disk, so |H(z)|<=4. For its coefficients
h_j, Parseval on circles of radius r<1, followed by
monotone convergence as r increases to one, gives

    sum_(j>=0) |h_j|^2 <=16.

The constant terms of A_N and A are both one. Taking
the coefficient of order n in the difference identity
and using Cauchy-Schwarz therefore proves

    |f_n^[N]-f_n|
        <=4 (sum_(k=1..n)|P_k^[N]-P_k|^2)^(1/2)
        <=16 sqrt(n) p_n(N).

This avoids the exponential amplification from expanding
all centered intermediate projections word by word.
In particular N=4n gives p_n(4n)<=(16/27)^n by the
previous binomial estimate. The nth-root exponential
decay condition on |f_n| is thus exactly equivalent to
that on |f_n^[4n]|. Their signed sums differ by an
absolutely convergent, exponentially controlled
correction. The sum condition in (S) cannot be dropped.

More generally for any fixed epsilon>0, N>= (2+epsilon)n
gives an error with exponential rate strictly below one
by the earlier optimized binomial Chernoff argument.
The proof uses normalized scalar resolvents only; it
does not bound the norm of a full high-dimensional
carry return operator.

### 5.1 Why a fixed finite box is not enough

At fixed t,u the spectral measure of the finite-dimensional
unitary T is a finite atomic probability measure. Write

    A(z)=sum_i w_i/(1-z lambda_i),

combining any equal eigenvalues so that all w_i>0 and
|lambda_i|=1. It is a rational function. At every point
of the unit circle away from its poles Re A=1/2,
as can be checked separately for each summand. At its
poles, A has a nonzero simple principal part. Hence 1/A,
and therefore F, is holomorphic across the entire circle:
away from poles A is nonzero, and at poles 1/A has a
removable singularity with value zero. It follows that
the coefficients f_n decay exponentially for each fixed
finite box.

However finite-width P_n is bounded below by the inverse
of the maximal operator Schmidt rank allowed by the
finite physical dimensions, a strictly positive constant
depending on t,u. Its Cesaro mean is therefore positive.
By the finite spectral representation this mean equals
the mass at lambda=1. Consequently A has a pole at z=1,
so F(1)=1 and

    sum_(n>=1) f_n=1

at each fixed finite box. The strict sum condition in
(S) necessarily fails. This distinguishes the scalar
obstruction from the divergence of the nonnegative
E_m series at fixed width. Finite-width exponential
decay of these scalar returns is automatic; a uniform
estimate in the expanding spatial regime plus a
strict return budget is the missing arithmetic input.

## 6. The new certified conditional budget

Use the previously certified P_1,...,P_10 intervals from
carry_spectral_receipt.json and replace P_1,...,P_5 by
their exact rational values from carry_stationary_receipt.json.
The inputs file pins the source blob identifiers and
copies only the required numbers. The triangular
renewal recurrence gives the following outward
millionth intervals by exact rational interval arithmetic:

| n | Lower | Upper |
|---:|---:|---:|
| 1 | 500000 | 500000 |
| 2 | 18888 | 18889 |
| 3 | 7308 | 7309 |
| 4 | 2005 | 2006 |
| 5 | 653 | 654 |
| 6 | 324 | 327 |
| 7 | 331 | 348 |
| 8 | 177 | 196 |
| 9 | 56 | 73 |
| 10 | 32 | 60 |

The checker uses the unrounded rational interval endpoints
for its arithmetic. For R=40/39 it verifies

    sum_(n=1..10) |f_n| R^n < 545/1000.

For the width correction over all later depths, (C) gives

    sum_(n>=11) R^n |f_n^[4n]-f_n|
      <= sum_(n>=11) 16 sqrt(n) R^n p_n(4n).

The terms n=11,...,40 are bounded using exact binomial
probabilities and ceil(sqrt(n)). For n>=41 let v=R*16/27.
Since sqrt(n)<=n and p_n(4n)<=(16/27)^n, the remaining
series is at most

    16 v^41(41-40v)/(1-v)^2,

obtained by differentiating the geometric tail.
The combined bound is less than 41/1000.
These are unconditional rational bounds on the entire
growing-width correction.

Finally suppose the finite-width scalar hypothesis (T)
holds. Its weighted absolute sum is bounded by

    (3/125) R^11/(1-(9/10)R).

Combining these three bounds gives

    sum_(n>=1) |f_n| R^n
      < 545/1000 + 41/1000
        + (3/125) R^11/(1-(9/10)R)
      < 1.

The final rational upper bound is less than 0.998197.
Use (5) to conclude P_L<=(39/40)^L for every L.
This hypothesis bounds one scalar rather than all
positive first-return energies. It still concerns an
infinite time tail and is not a finite-prefix test.
No proof of its validity is supplied here.

## 7. Reproduction and scope

Node.js >=18, standard library:

    node carry_scalar_return_checks.js > regenerated_scalar.json
    cmp carry_scalar_return_receipt.json regenerated_scalar.json

The exact checker propagates all ten physical moment
intervals, verifies the actual two- and three-time
signed cluster coefficients against the earlier pinned
echo data, and checks the full growing-width error
budget and conditional envelope by rational arithmetic.
It checks the common-cut renewal on 5460 words of a
synthetic signed fixture, expanding 41604 ordered parse
pairs, including 23644 irreducible pairs and 4818
nonzero distinct-parse contributions. An independent
rational orthogonal three-dimensional unitary fixture
checks both the first-detection recurrence and probability
loss at 20 steps. The synthetic fixtures test the
general algebra, not the asymptotics of the arithmetic
system. The entire checker and receipt replayed
byte-identically from the remote source.

The previous arithmetic-specific sparse positive
return estimates and all exact rank and spatial
theorems are retained. We chose the scalar signed
return route because it keeps the cancellations lost
by a positive J_L majorant; its new sufficient tail
condition is not asserted to dominate every earlier
criterion. The finite calculations reuse existing
purities and echo data, and require no new stationary
fixed-point solve, growing-depth rank sweep,
compiler benchmark, GPU/QPU or Astra run.
The exact interval and constant certificates are
finite, and the analytic arguments await independent
review and Lean formalization. Exponential physical
purity decay remains open.
