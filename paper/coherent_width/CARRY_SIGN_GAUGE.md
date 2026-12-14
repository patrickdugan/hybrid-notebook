# Exact carry sign gauge, self-reversed shell transport, and real-relaxation obstruction

Continuation of [CARRY_SHELL_FLUCTUATION.md](https://github.com/patrickdugan/hybrid-notebook/blob/abd07f81017ed2760aed494b9d6b280221980a94/paper/coherent_width/CARRY_SHELL_FLUCTUATION.md)
and [CARRY_SCALAR_RETURN.md](https://github.com/patrickdugan/hybrid-notebook/blob/83d570939ddc82b1d27e5bf06ff4c323ebc80785/paper/coherent_width/CARRY_SCALAR_RETURN.md).
Baseline abd07f81017ed2760aed494b9d6b280221980a94.
All earlier certificates and their scope are retained.

## 1. Results

For any fixed arithmetic depth k, the following statements hold
for the fixed-H binary adder with arbitrary add/subtract signs.

* Flipping the signs on either temporal parity is an exact local
  carry-tensor gauge. It conjugates both ordinary stationary
  Grams by the same permutation of their history bits. The
  equality also holds for finite-width upper Grams. For the
  lower Gram at finite width the incoming boundary word must
  be changed by that permutation.
* Both positive shifted-cut transfers transform by the same
  doubled-history permutation. For the homogeneous chain the
  two orientations are exactly similar by temporal reversal
  followed by complement of all history bits. In particular
  p_(k,j)=p_(k,-j) at every depth and offset, including depths
  with singular Grams. The two spatial resolvents needed for
  the zero-momentum moment reduce to one.
* The homogeneous shell laws are self-reversed in time:
  q_(-k)(j)=q_k(j). The previous fluctuation relation becomes

      q_k(-j)=16^(-j)q_k(j).

  The Chernoff coefficient of forward and reflected reverse
  transport attains its minimum exactly at s=1/2, unless all
  the mass is at zero. Its value is the zero-momentum moment.
* For every nonnegative integer r,

      16^(-r) Pr(K_k<=r) <= P_k
           <= Pr(K_k<=r)+16^(-(r+1)).

  Thus exponential purity decay is equivalent to exponential
  suppression of the probability of being to the left of some
  strictly positive linear displacement vk. Pointwise purity
  decay is equivalent to K_k tending to +infinity in
  probability. These are equivalences, not an established
  estimate of the displacement law.
* The exact first five physical moments P_0,...,P_4 have a
  strictly indefinite 3-by-3 Hankel matrix. The polynomial
  10-54x+63x^2 gives an explicit negative square functional.
  Consequently a positive mixture of real relaxation modes,
  or a self-adjoint scalar autocorrelation model, cannot
  reproduce even this finite arithmetic moment prefix.
  Every such model differs from the exact prefix by more
  than 0.00019 in at least one entry.

The first four results use exact local arithmetic and the
previous all-depth stationary spatial limit. The last is
an exact rational obstruction using existing moments.
No temporal decay theorem, positivity of all scalar renewal
coefficients, or new large-depth stationary estimate is
claimed.

## 2. Exact local carry gauge

Use one paired physical site with index x+2y. Let W be the
unnormalized 4-by-4 Walsh matrix, so W^2=4I, and let X,Z
denote the bit flip and phase flip on x. Use the local
partial permutations A^s_(d,c), where s in {+1,-1},
c is the incoming carry/borrow and d the outgoing one:

    z=y+s(x+c),
    A^s_(d,c)|x,y> =
          1[floor(z/2) mod 2=d] |x,z mod 2>.

For negative s, the floor convention is the ordinary
borrow. All arithmetic here is integer. The local
identities are

    X A^s_(d,c) X = A^(-s)_(1-d,1-c),
    Z A^s_(d,c) Z = A^s_(d,c),
    (A^s_(d,c))^T = A^(-s)_(d,c).                     (1)

For the first, complementing x replaces x by 1-x.
On the radix-two register the two integers before
reduction modulo two differ by 2s:
y+s(1-x+c)=y-s(x+1-c)+2s.
Their low bits agree and their outgoing carry/borrow
bits are complementary. The second identity follows
from preservation of x. For the third, reverse a
column-to-row partial permutation. Solving the addition
or subtraction for its old y gives the other sign with
the same incoming and outgoing bits.

Define B^s_(c,d)=A^s_(d,c) W. Walsh exchanges X and Z,
so

    X B^s_(c,d) Z = B^(-s)_(1-c,1-d),
    Z B^s_(c,d) X = B^s_(c,d).                       (2)

The extra rightmost W is included at every temporal
layer, as in the earlier trace-transfer convention.
It changes neither the relevant ordinary Grams nor
the shifted spectra, after normalization.

For a sign word s=(s_1,...,s_k) and histories c,d,
put

    U_s(c,d)=B^(s_k)_(c_k,d_k)...B^(s_1)_(c_1,d_1).

Let m be the k-bit mask selecting odd or even temporal
positions. At each flipped layer take its output
frame R_j=X, its input frame R_(j-1)=Z; at the other
layers take the exchanged pair. These assignments
agree on every intermediate boundary because the
mask alternates. At both ends retain the indicated
orthogonal frames R_0,R_k. Equation (2) telescopes:

    U_(s^m)(c xor m,d xor m)
       = R_k U_s(c,d) R_0^T.                        (3)

Here s^m means negate each sign selected by m.
The masks for neither or both parities also satisfy
(3), by taking the identity transformation or
composing the two transformations. All statements
use exact real orthogonal frames, including any
overall sign generated by their composition.

This proof works at a single physical site and
extends immediately to any spatial carry contraction.
For a finite register, choose its incoming history a
at the bottom, sum all internal histories and leave
the final outgoing history unrecorded. The change
of variables c,d -> c xor m,d xor m at every virtual
bond is bijective, including the top sum. The
resulting exact finite circuit relation is

    U_(s^m,a xor m) =
        (tensor_sites R_k) U_(s,a)
                 (tensor_sites R_0)^T.              (4)

Normalization by the Walsh powers is unchanged.
Both endpoint frames factor site by site, so on
the normalized Choi vector they are local across
any input and output paired cuts, including unequal
cuts. The corresponding full reduced spectra agree.

The incoming history in (4) is prescribed for all
k time steps of the finite register. A sign flip
with the original zero incoming history held fixed
is not asserted to give an exact finite-volume
equivalence.

## 3. Exact ordinary and mixed spatial transfer covariance

Let M^s_(o,i) denote the normalized local carry
matrices, with incoming row history and outgoing
column history. For the gauge m let P_m be the
permutation matrix of xor by m. Equation (3) gives

    M^(s^m)_(o,i)
      = sum_(o',i') R_k[o,o'] R_0[i,i']
                     P_m M^s_(o',i') P_m^T.

Since the endpoint frames are orthogonal, the
ordinary CP map Phi_s(X)=sum_(o,i) M^s_(o,i)
X (M^s_(o,i))^T satisfies

    Phi_(s^m)(P_m X P_m^T)=P_m Phi_s(X) P_m^T.      (5)

The same identity holds for the adjoint maps.
In particular the finite upper Gram, obtained
by iterating Phi from the all-ones matrix, is
conjugated exactly. For the lower Gram the
seed E_aa must be conjugated to E_(a xor m,a xor m).

By the proven rank-one spatial limit,

    Phi_s^n(X) -> H_s tr(G_s X),
    (Phi_s*)^n(X) -> G_s tr(H_s X),

where tr G_s=1, diag H_s=1 and tr(G_s H_s)=1.
Both stationary Grams are uniquely normalized
fixed points. Consequently

    G_(s^m)=P_m G_s P_m^T,
    H_(s^m)=P_m H_s P_m^T.                          (6)

In particular every fixed computational incoming
history seed gives the same stationary lower Gram.
This replaces the approximate global-shift argument
formerly used for stationary parity sign symmetry
with an exact local tensor identity. It also gives
the Gram-level statement even when either Gram is
singular.

Recall the mixed Kraus matrices from
CARRY_SHELL_FLUCTUATION:

    L^+_(o,p)=2 sum_i M_(o,i) tensor M_(p,i),
    L^-_(o,p)=2 sum_i M_(i,o) tensor M_(i,p).

Let C_+ and C_- be their respective CP maps.
In the plus case the orthogonal input frame cancels
in the sum over i, leaving the orthogonal output
pair frame R_k tensor R_k acting on the Kraus labels.
In the minus case the roles are reversed. Writing
Q_m=P_m tensor P_m, we therefore have exactly

    C_(s^m,±)(Q_m X Q_m^T)
          =Q_m C_(s,±)(X) Q_m^T.                   (7)

The seed v v^T, v=vec(H_s), and the readout
G_s tensor G_s transform by this same conjugation.
The positive increment source, the compressed
transient span, its resolvent and all the scalar
shifted profiles are therefore covariant under
(7). There is no finite-width or large-depth
approximation in these map identities.

For completeness the local kernel relations are
also transported by P_m: the common right kernel
at sign word s^m is P_m times the common right
kernel at s. This follows by applying the invertible
orthogonal change of physical Kraus labels in the
tensor identity. Thus local quotient dimensions
are constant on these parity-gauge orbits. This
does not prove equality between the local quotient
and actual spatial operator Schmidt rank.

## 4. Adjoint reversal and homogeneous shell symmetry

Write s^dagger for reverse(s) with every sign
negated, and let P_rev reverse the chronological
history bits. By (1), with the normalized paired
Hadamard H_0=W/2,

    U_(s^dagger)(rev(c),rev(d))
          = H_0 U_s(c,d)^T H_0.                     (8)

Indeed H_0 (B^s)^T H_0=B^(-s), and transposition
reverses the temporal order. Although U uses
integer Walsh matrices, conjugation in (8) is
by the normalized H_0; the common temporal
scale is unchanged. As in (5), (8) conjugates
the ordinary CP maps by P_rev. It also exchanges
the two physical indices and therefore interchanges
the mixed CP orientations by P_rev tensor P_rev.

For homogeneous all-addition or all-subtraction,
s^dagger is the all-sign flip. Comparing (3) and
(8), the ordinary map commutes with the history
permutation

    P_cr=P_all P_rev.

The two permutations commute and are involutions.
Both G and H are invariant under P_cr by uniqueness.
Put Q_cr=P_cr tensor P_cr. The two mixed maps for
the *same* homogeneous sign word satisfy

    C_-(Q_cr X Q_cr^T)=Q_cr C_+(X) Q_cr^T.          (9)

The seed and readout are invariant. Therefore all
nonnegative-offset cumulative profiles of the
two orientations agree at every k and j. This
also intertwines their compressed transient
spans even at singular stationary Grams.

As a consequence p_(k,-j)=p_(k,j) for all integer
offsets. Exchanging input/output cuts under the
adjoint as in CARRY_SHIFTED_TRANSPORT gives
p_(-k,j)=p_(k,-j)=p_(k,j).
The shell formula in terms of adjacent differences
then gives q_(-k)(j)=q_k(j). The original
time-reversal fluctuation identity

    q_(-k)(-j)=16^(-j) q_k(j)

thus becomes the self-reversed relation

    q_k(-j)=16^(-j) q_k(j), all integer j.           (10)

For nonhomogeneous sign words the proven statement
is the more general covariance under (7) and (8).
Equality of orientations follows whenever the
adjoint sign word belongs to the parity-gauge
orbit of the original. It is not assumed for
arbitrary sign patterns.

There is a practical algebraic consequence of (9).
The exact stationary momentum formula of the
previous paper becomes

    M_k=P_k+(2/5) tr[(G tensor G)
                        (I-C_+/4)^(-1) Z_+].       (11)

The inverse is still taken on the compressed
cyclic transient span generated by Z_+; its
spectral radius bound of 1/2 remains in force.
Only one orientation is needed, with no assumption
of a simple or invertible full mixed transfer.
This is a reduction of the fixed-depth computation;
it supplies no uniform temporal bound on (11).

## 5. Radial law, Chernoff optimum, and front lower tail

For a homogeneous sign let K_k have probability law q_k.
Write a_k(r)=Pr(|K_k|=r) for integer r>=0. By (10),
conditional on a nonzero radius r the probabilities
of positive and negative displacement are

    1/(1+16^(-r)), 16^(-r)/(1+16^(-r)),

respectively. This conditional sign law is independent
of k. The physical purity and momentum affinity
therefore have the exact radial formulas

    P_k = sum_(r>=0) a_k(r) 2/(1+16^r),
    M_k = sum_(r>=0) a_k(r) /cosh(r log 4).           (12)

At r=0 both factors equal one. The same identities
follow by pairing the min-overlap and square-root
overlap terms in the preceding shell theorem.

The Chernoff overlap of q_k and its reflected reverse
q'_k(j)=q_k(-j) at any 0<=s<=1 is

    C_k(s)=sum_j q_k(j)^(1-s) q'_k(j)^s
          =sum_(r>=0) a_k(r)
             cosh((1/2-s)r log 16)/cosh(r log 4).

Every summand is minimized at s=1/2, strictly
for r>0. Thus M_k is precisely the minimum
Chernoff overlap. This makes the likelihood
discrimination formulation symmetric at all
homogeneous depths, rather than just the first
two exact profiles. No independent-increment
assumption is made.

The spatial exponential tail from
CARRY_SHIFTED_TRANSPORT and the shell-difference
formula imply, for each fixed k and every
1<w<sqrt(2),

    q_k(j) <= C_(k,w) w^(-2j), j>0.

Equation (10) gives the corresponding negative tail.
Thus the generating function
S_k(z)=sum_j q_k(j) z^j is holomorphic in the
annulus 1/32<|z|<2 and satisfies

    S_k(z)=S_k(1/(16 z)).

The annulus is mapped to itself. All bounds here
are for fixed k. This analytic symmetry in space
does not provide a time-domain continuation.

For a nonnegative integer r, the exact overlap
formula of CARRY_SHELL_FLUCTUATION gives

    P_k = E[min(1,16^(-K_k))].

On K_k<=r the integrand is at least 16^(-r).
On K_k>r it is at most 16^(-(r+1)). Hence

    16^(-r) Pr(K_k<=r) <= P_k
             <= Pr(K_k<=r)+16^(-(r+1)).              (13)

This argument in fact only needs the original
time-reversal reciprocity, rather than (10).
For fixed r, the left inequality implies that
P_k tending to zero forces K_k to escape to
positive infinity in probability. Conversely
take a large r in the right inequality and
then the time limit. This proves the stated
pointwise equivalence.

There is also the precise exponential equivalence

    limsup_(k->infinity) P_k^(1/k) < 1

if and only if there exist v,c>0 and a finite
constant B such that for all sufficiently large k

    Pr(K_k<=floor(v k)) <= B exp(-c k).              (14)

For necessity write P_k<=B rho^k for some rho<1,
and choose 0<v<-log(rho)/log(16); apply the first
inequality of (13). For sufficiency apply the second
with r=floor(vk), whose remainder is bounded by
exp(-v k log 16). This produces a strictly
subunit exponential base. Averaging (13) first
in time also gives an equivalence of vanishing
Cesaro purity and vanishing Cesaro mass in every
fixed left half-line. Neither (13) nor (14)
establishes that such a front lower-tail estimate
holds for the actual arithmetic.

## 6. Exact obstruction to positive real relaxation

The preceding replica spectral theorem realizes
P_k as moments of a unitary, with a probability
measure on the circle. A tempting stronger model
would use positive weights on real relaxation
factors, for example a self-adjoint contraction
or a reversible Markov autocorrelation. The first
four nontrivial arithmetic moments already exclude
this entire class.

Use the certified P_0,...,P_4 from the stationary
carry receipts, pinned again in
carry_scalar_return_inputs.json. In particular

    P_0=1,
    P_1=1/2,
    P_2=121/450,
    P_3=12152089/80372250,
    P_4=981933827139674665437065177821
              /11373191280506686890248738437500.

Suppose these moments were p_n=int x^n dmu(x)
for a nonnegative measure on the real line with
finite fourth moment. Necessarily the Hankel
matrix H_3=[p_(i+j)]_(0<=i,j<=2) is positive
semidefinite, since its quadratic form integrates
the square of a polynomial. This applies even
if the allowed real factors include negative
values or values outside [-1,1].

Exact rational evaluation gives the leading
two-by-two principal determinant 17/900>0, and

    det H_3 =
      -2273153841094760700720099577747
        /146312760767459554288082299781250000
      < -15/1000000.

In particular the first three moment directions
already have one negative inertia direction.
An explicit integer polynomial witness uses
v=(10,-54,63):

    v^T H_3 v =
      -9153613257976960089477657179
        /2865505487656005767258437500
      < -319/100.

For a candidate real positive spectral model with
entrywise errors at most epsilon on P_0,...,P_4,
the change in this quadratic form is at most
epsilon (sum_i |v_i|)^2 = 127^2 epsilon.
Nonnegativity thus requires

    epsilon >=
      9153613257976960089477657179
        /46217738010403717020111338437500
      > 19/100000.

This proves a quantitative obstruction even
to approximate moment matching within that
uniform tolerance. In particular no self-adjoint
operator K and vector e can have P_n=<e,K^n e>
at all those times: the witness is the squared
norm of (10I-54K+63K^2)e in that model.

The excluded Markov model must have a reversible
transition operator and use the same vector in
its scalar correlation, as required for
self-adjointness in its stationary Hilbert space.
The theorem does not exclude nonreversible models,
complex-conjugate spectral pairs, a signed real
measure, or the established unitary spectral
representation. It also does not imply a negative
scalar first-detection coefficient at any depth.
In particular it is an obstruction to reducing
the temporal problem to positive mixtures of
real decays, not to the conjecture of exponential
decay itself.

## 7. Reproduction and scope

Node.js >=18, standard library:

    node carry_sign_gauge_checks.js > regenerated_sign_gauge.json
    cmp carry_sign_gauge_receipt.json regenerated_sign_gauge.json

The input JSON pins the source blob of the existing
exact purity prefix. No new Gram fixed-point solve
is required. The checker verifies 27 local
permutation/Walsh identities, 299520 entries of
parity-gauged products (18720 whole physical
products), and 74880 adjoint-reversal entries
for all sign words through depth four. It checks
140 ordinary transfer identities, 60 mixed-map
identities and 12 homogeneous orientation
identities on the bounded test spaces. Independent
full finite-register arithmetic products verify
120 prescribed-incoming-history gauges, 324
unequal-cut purity equalities and 108 adjoint
cut reversals. The rational radial and quantile
formulas are checked on 60 synthetic shell-law
fixtures. Exact rational arithmetic verifies the
Hankel determinant and explicit polynomial
witness. The finite tests corroborate the
analytic all-depth identities and do not
extrapolate a time-dependent spectrum.

Exact replay from fetched remote bytes passed.
The Hankel witness was selected using a small
floating exploratory search and then checked
entirely over the rationals. No growing-depth
rank sweep, additional stationary solve, compiler
benchmark, GPU/QPU computation or external-model
campaign was used.

The sign gauge gives exact control of the
stationary orientations, and (14) is the remaining
transport formulation of the central conjecture.
No lower-tail rate, temporal atomlessness or
scalar renewal envelope is proved. Independent
mathematical review and Lean formalization
remain outstanding.
