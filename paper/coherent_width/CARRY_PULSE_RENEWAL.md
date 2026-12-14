# Pulse-count renewal: a weaker first-return criterion

Companion to [CARRY_FIRST_RETURN.md](https://github.com/patrickdugan/hybrid-notebook/blob/d3df4c69e5b81914f9677b3f50b2d0cbace2cfb9/paper/coherent_width/CARRY_FIRST_RETURN.md).
Baseline: d3df4c69e5b81914f9677b3f50b2d0cbace2cfb9.
The central temporal purity conjecture remains open. We retain
the sharp spatial radius, linear-width coupling and all earlier
conditional criteria. This note improves the first-return
sufficient condition by exploiting the support of excursions.

## 1. Results

Use the stationary real echo amplitudes a(w), centered
first-return amplitudes b(w), and J_L=sum_(|w|=L) a(w)^2
from CARRY_FIRST_RETURN. The alphabet is {0,1,2,3}, with
0 denoting the unmodified arithmetic step (identity Pauli
on the carry). For m>=0 and 0<=k<=m let

    E_(m,k) = sum |b(w)|^2,

where the sum runs over length m+2 words whose two endpoints
are nonzero and exactly k of their m interior letters are
nonzero. Thus E_m=sum_k E_(m,k). Use the same definition at
finite widths, with the centered finite echo amplitudes.

For every 1<q<lambda<2, the following **pulse-discounted**
criterion suffices for J_L<=lambda^L at every depth:

    sum_(m>=0) q^(-m) sum_(k=0..m)
          (q/lambda)^(m-k) E_(m,k)
       <= (lambda-1)(lambda-q).                       (R)

In particular P_L<= (lambda/2)^L. The first-return condition
(6) of CARRY_FIRST_RETURN implies (R). Every identity step
inside an excursion receives an extra discount, rather than
being charged at the same rate as a nonzero modification.

There is a general optimization over pulse-count weights.
For z=1/lambda and

    V_k(z)=sum_(m>=k) z^(m+2) E_(m,k),

it suffices that

    z + (sum_(k>=0) sqrt(V_k(z)))^2 <= 1.              (O)

Both results follow from the unique partition of the nonzero
positions of a word into its successive excursions. They
use no independence or random-phase assumption on amplitudes.

For the original conditional rate lambda=39/20, q=3/2,
the exact initial terms are

    E_(0,0)=17/225,
    E_(1,0)=210002/4100625,
    E_(1,1)=353417/22325625.

Consequently the following weaker finite-width arithmetic
estimate would also prove P_L<=(39/40)^L:

    sum_(m>=2) (2/3)^(m-2) sum_(k=0..m)
         (10/13)^(m-k) E_(m,k)^[10(m+2)] <= 7/10.      (A')

The old condition (A) has the unrefined E_m in the sum
and a budget 2/3. It therefore implies (A'). No proof
of (A'), (O), or any other infinite tail bound is claimed.
The fixed-width obstruction still applies. The remainder
of this note proves these implications and gives exact
finite certificates for their initial terms and constants.

## 2. Parsing excursions by pulse count

The stationary first-return recurrence is

    a(empty)=1,
    a(w)=sum_(w=uv, |u|>=1) b(u)a(v).

Its stationary endpoint properties are

    b(0)=1,
    b(p)=0 for each nonzero single letter p,
    b(w)=0 if |w|>=2 and either endpoint is zero.

They follow from the identity being fixed by T_0 and T_0*,
and the stationary vanishing of the three nonzero one-step
echoes. Expanding the recurrence at each successive first
return expresses a(w) as a sum over all parses into tiles.
A tile is either the singleton 0 or an excursion of length
at least two with both endpoints nonzero. Terms with zero
amplitude can be included.

Write K(w) for the number of nonzero positions of w.
Every parse is uniquely determined by an ordered composition
of K(w) into integers r_i>=2. The i-th excursion must start
at the next unassigned nonzero position and end at the
r_i-th such position. It contains all intervening zeros.
Zeros before the first excursion, between excursions, and
after the last excursion are singleton tiles. Conversely
every such ordered composition gives exactly one parse.
For K=0 the parse consists entirely of singleton zeros;
for K=1 there is no nonzero-amplitude parse.

Choose nonnegative numbers pi_r for r>=2 with sum<=1,
positive whenever excursions of that pulse count have
nonzero energy. Give each excursion tile with r nonzero
positions weight pi_r and each singleton zero weight one.
For a parse P let p(P) be the product of its tile weights.
We may discard parses of weight zero whose amplitudes vanish.

The sum of these weights for a word with K nonzero
positions is bounded by s_K, where

    s_0=1, s_1=0,
    s_K=sum_(r=2..K) pi_r s_(K-r).

Induction gives s_K<=1. Thus for B(P)=product of its
tile amplitudes, weighted Cauchy-Schwarz proves

    |a(w)|^2 = |sum_P B(P)|^2
      <= (sum_P p(P)) sum_P |B(P)|^2/p(P)
      <= sum_P |B(P)|^2/p(P).                         (1)

This retains interference within the exact amplitudes;
it bounds the coherent sum by a positive majorant and
does not identify alternative parses with disjoint
probability events.

Define the total positive tile masses

    c_1=1,
    c_(m+2)=sum_(k=0..m) E_(m,k)/pi_(k+2).

In a tile with m interior letters, k+2 is its total
number of nonzero letters. Summing (1) over all words
of length n gives

    J_n <= R_n,
    R_0=1,
    R_n=sum_(j=1..n) c_j R_(n-j).

Indeed concatenation of all ordered tile sequences
of total length n is exactly the counted set of
word/parse pairs. No assumption that different parses
of the same word are orthogonal is needed.

If sum_j c_j lambda^(-j)<=1, induction yields R_n<=lambda^n
for every n. Equivalently, for z=1/lambda it suffices that

    z + sum_(k>=0) V_k(z)/pi_(k+2) <= 1.               (2)

All series in this criterion are nonnegative; grouping
them uses monotone summation. This establishes the
finite-depth consequence even if equality holds in
the condition.

### 2.1 Optimizing the pulse weights

For any nonnegative list V_k,

    inf_(pi>=0, sum pi<=1) sum_k V_k/pi_(k+2)
       = (sum_k sqrt(V_k))^2.

For the lower bound apply Cauchy-Schwarz to every finite
subset and then pass to the limit. When the sum of square
roots is finite and positive, take pi_(k+2) proportional
to sqrt(V_k); omit zero-energy groups. If all V_k are zero
the majorant has singleton tiles only. When the sum
diverges, the inequality gives an infinite infimum.
Substituting into (2) proves (O).

In this optimum the count r is the number of nonzero
letters in a tile, not its full length. This distinction
is useful when long gaps of unmodified arithmetic occur
between modifications.

### 2.2 Geometric pulse weights

Choose alpha=q/lambda and pi_(k+2)=(1-alpha) alpha^k.
These sum to one. Condition (2) then becomes

    lambda^(-1) +
       lambda^(-2)/(1-alpha)
         sum_(m>=0) lambda^(-m) sum_k alpha^(-k) E_(m,k)
       <= 1.

Since lambda^(-m) alpha^(-k)=q^(-m) alpha^(m-k),
this is precisely (R).

The left side in (R) is at most A(q)=sum_m q^(-m) E_m
from the earlier criterion, with exact savings for every
nonzero return contribution containing an internal zero.
For instance the length-three initial term below already
has such savings. This is a relaxation of that sufficient
condition, not evidence by itself that the new tail holds.

## 3. Explicit finite-width target

Use lambda=39/20 and q=3/2, so alpha=10/13. Reconstruct
the stationary echo amplitudes through length three from
the pinned three-time lower and upper Grams in Section 3.2
of CARRY_FIRST_RETURN. No stationary transfer is solved.
Applying the triangular return recursion yields the
following exact decomposition:

| Interior length m | Nonzero interior count k | E_(m,k) |
|---:|---:|---:|
| 0 | 0 | 17/225 |
| 1 | 0 | 210002/4100625 |
| 1 | 1 | 353417/22325625 |

Their length-three sum equals the previously published
E_1=13470851/200930625. In particular more than three
quarters of E_1 lies in the internal-zero group.
The exact contribution of m=0,1 to (R) is

    I_ref = E_(0,0)+(2/3)[(10/13) E_(1,0)+E_(1,1)]
          = 67736701/602791875
          = 0.11237162246... .

Define W_m=sum_k alpha^(m-k) E_(m,k), and define W_m^[N]
by the same formula at finite width. The weighting of
the b-amplitude vector is the diagonal multiplier
alpha^((m-k)/2), a contraction in Euclidean norm.
Therefore the earlier width comparison (Section 4.4)
implies

    |sqrt(W_m^[10(m+2)])-sqrt(W_m)| <= 6^(-(m+2)).

This uses the established bound on the full vector of
first-return amplitude errors, not a bound only on the
difference of its two norms. Applying the weighted
sequence triangle inequality gives

    sqrt(sum_(m>=2) (2/3)^(m-2) W_m)
      <= sqrt(sum_(m>=2) (2/3)^(m-2) W_m^[10(m+2)])
            +6^(-4) sqrt(54/53).

The added error is less than 1/1000. Thus if (A') holds,
the entire left side in (R) is at most

    I_ref + (4/9)(sqrt(7/10)+1/1000)^2
      < I_ref+(4/9)(838/1000)^2
      = 25587313543/60279187500
      < 171/400
      = (39/20-1)(39/20-3/2).

All strict inequalities follow by rational arithmetic
using sqrt(7/10)<837/1000. This proves the conditional
rate P_L<=(39/40)^L with the weakened tail target.

For example an elementary sufficient pointwise envelope
for (A') is

    W_m^[10(m+2)] <= (7/60)(5/4)^(m-2), m>=2,

by summing the geometric ratio 5/6. The old pointwise
test bounded the entire E_m with coefficient 1/9.
These targets are alternatives for future proof work;
the present checker does not evaluate their infinite tails.

## 4. Zero-gap resummation and the fixed-box obstruction

Retain the finite-width centered operator-space maps
and endpoint density operators of CARRY_FIRST_RETURN:

    R_0(Y)=B_0 Y B_0*,
    R_1(Y)=sum_(p!=0) B_p Y B_p*,
    D_0=sum_(p!=0) |d_p><d_p|,
    F=sum_(p!=0) |f_p><f_p|.

The subscript 1 on R_1 denotes all three nonzero pulses,
rather than the single alphabet symbol 1. At every
fixed width, B_0 is unitary on the centered space,
since T_0 fixes identity. The weighted sum in (R) is
exactly the nonnegative return series for

    T = lambda^(-1) R_0 + q^(-1) R_1.

Here we are referring to that weighted sum formed from
the finite-width E_(m,k); the stationary version uses
their termwise limits. Group by the number k of nonzero
interior letters and then by the k+1 intervening zero
gaps. With

    Z_lambda = sum_(j>=0) lambda^(-j) R_0^j,

the exact zero-gap resummation is

    sum_(m>=0) sum_(k=0..m)
         lambda^(-(m-k)) q^(-k) E_(m,k)
      = sum_(k>=0) q^(-k)
           Tr_op[F Z_lambda (R_1 Z_lambda)^k(D_0)].   (3)

At finite width Z_lambda is a norm-convergent positive
map on trace class, with norm at most lambda/(lambda-1).
The two sides of (3) agree as extended nonnegative
scalars, by expanding every ordered zero-gap pattern;
finiteness of the outer sum is not assumed. The same
formula applies in an infinite-volume operator-Hilbert
realization of the stationary echo maps. Alternatively
one can work with the coefficientwise stationary
limits in each fixed length without interchanging the
spatial limit and the infinite series.

This resummation supplies a smaller target for a proof
based on nonzero modification events and ordinary
unmodified arithmetic between them. A bound on the
full operator norm of Z_lambda alone does not suffice;
the endpoint-weighted pulse propagation remains
arithmetic-specific.

### 4.1 A width-independent form of the finite-box warning

Restrict at fixed finite t,u to the reachable centered
space K used in Section 5 of CARRY_FIRST_RETURN.
Its injection density satisfies ||D_0||=1+mu,
mu=2^(-t). There B_0 is still unitary. The compressed
unitarity identities therefore give

    R_0(I_K)=I_K,
    R_1(I_K)=3I_K-D_0 >= (2-mu) I_K.

It follows that

    T(I_K) >= c I_K,
    c=lambda^(-1)+(2-mu)/q > 1

for 1<q<lambda<2 and t>=1. Indeed
lambda^(-1)>1/2 and (2-mu)/q>= (3/2)/q>3/4.
As all weights are positive, T has exactly the same
reachable span from the injections as the unweighted
return map. Finite dimension and the reachability
definition give some M,epsilon>0 with

    sum_(j=0..M) T^j(D_0) >= epsilon I_K.

Apply T^m and take its positive pairing with F. Since
Tr_op F>0, the sum of the weighted return terms at
m,...,m+M is at least
epsilon c^m Tr_op F. This proves divergence of the
weighted series at every fixed width as well. The
constants M and epsilon need not be uniform in t,u.
In particular the pulse resummation has not bypassed
the prior order-of-limits obstruction.

## 5. Reproduction and scope

Node.js >=18, standard library:

    node carry_pulse_renewal_checks.js > regenerated_pulse.json
    cmp carry_pulse_renewal_receipt.json regenerated_pulse.json

The exact checker verifies the 84 initial echo and
centered return entries from the pinned marginals,
including both published purities and the new pulse
split. It enumerates 2,047 binary support masks through
length ten and 6,766 structural parses, checking the
partition-weight identity. It separately verifies the
weighted Cauchy-Schwarz and summed positive renewal
on 5,460 words of a signed synthetic series, covering
13,416 parses. Fifty-five exact noncommuting integer
matrix identities check the ordered zero-gap grouping.
The constant checks use rational arithmetic and the
pinned spatial coupling error. Committed code and
receipt replayed byte-identically from remote bytes.

The synthetic fixture is a regression of the general
renewal proof and not a substitute arithmetic model.
No additional stationary fixed-point solve, compiler
benchmark, GPU/QPU computation or large temporal
rank sweep is used. All existing first-return and
spatial theorems are preserved. The arithmetic-specific
infinite-tail inequality, temporal purity conjecture,
independent mathematical review and formal verification
remain open.
