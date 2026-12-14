# Finite return budget and an unconditional sparse-pulse tail

Companion to [CARRY_PULSE_RENEWAL.md](https://github.com/patrickdugan/hybrid-notebook/blob/2580612dd6150417b5bfa5a43dcb4162af08587a/paper/coherent_width/CARRY_PULSE_RENEWAL.md)
and [CARRY_FIRST_RETURN.md](https://github.com/patrickdugan/hybrid-notebook/blob/d3df4c69e5b81914f9677b3f50b2d0cbace2cfb9/paper/coherent_width/CARRY_FIRST_RETURN.md).
Baseline 2580612dd6150417b5bfa5a43dcb4162af08587a.
All previous results and their assumptions remain unchanged.

## 1. Results

For the homogeneous fixed-H adder, let E_(m,k) denote
the centered return energy on words of length m+2,
where k of the m interior steps are nonzero modifications.
The superscript [N] means finite physical widths N on
both shores. Set

    q=3/2, lambda=39/20, z=1/lambda=20/39,
    alpha=q/lambda=10/13,
    W_m^[N]=sum_(k=0..m) alpha^(m-k) E_(m,k)^[N],
    N_m=10(m+2).

Recall the pulse-renewal sufficient test (A'):

    sum_(m>=2) q^(-(m-2)) W_m^[N_m] <= 7/10.

If this holds then the physical stationary purity
satisfies P_L<=(39/40)^L for every L.

We establish two pieces of this test rigorously:

* Its finite prefix m=2,3,4,5 has weight in
  [698141/6750000, 2792819/27000000], approximately
  [0.103428296, 0.103437741].
* For all m>=80 the portion with k<=floor(m/8)
  has total weight at most 81(8/9)^80 < 7/1000.

Thus the remaining sufficient arithmetic estimate is

    sum_(m=6..79) q^(-(m-2)) W_m^[N_m]
    + sum_(m>=80) q^(-(m-2))
          sum_(k>m/8) alpha^(m-k) E_(m,k)^[N_m]
       <= 589/1000.                                  (T)

The same conditional purity rate 39/40 follows.
The sparse, arbitrarily long excursions no longer
need to be estimated in (T). The finite intermediate
range and the dense infinite tail remain unproved.

Independently, the complete stationary zero-interior-
pulse contribution in the optimized criterion (O) obeys

    28137/10^6 <= V_0(20/39) <= 57593/10^6,

where V_k(z)=sum_(m>=k) z^(m+2) E_(m,k).
All fixed-k groups have an unconditional, effectively
summable tail bound. No estimate closing the sum over
unbounded k is obtained.

## 2. Counting sparse excursions

Use the centered operator-space contractions B_p,
injection vectors d_p and detection vectors f_p from
CARRY_FIRST_RETURN, Section 3. For finite lower width
t>=1 write mu=2^(-t). By the exact injection Gram of
Section 5 of that note,

    D_0=sum_(p!=0) |d_p><d_p|,
    tr(D_0)=3-mu^2.

The detection Gram has the same eigenvalues as the
injection Gram: f_p=Q U_p^* U, and the adjoint
operation followed by conjugation by U takes d_p
to f_p. This is an antiunitary transformation on
the centered tracial Hilbert space. Consequently

    F=sum_(p!=0) |f_p><f_p|,   ||F||_op=1+mu.

Fix any particular interior word v of length m.
Its centered product B_v is a contraction. Summing
the squared endpoint amplitudes, without grouping
different interior words coherently, gives

    sum_(p,r!=0) |<f_r,B_v d_p>|^2
       = tr(F B_v D_0 B_v^*) <= (1+mu)(3-mu^2).

There are binom(m,k) 3^k interior words with k nonzero
modifications. We obtain the unconditional bound

    E_(m,k)^[t,u] <= 3(1+2^(-t)) binom(m,k) 3^k.       (1)

In the stationary limit the prefactor is 3. At the
width N_m>=20 it is less than 4. These estimates
do not use an operator gap for the entire centered
space, nor do they take the temporal limit at fixed
physical width.

### 2.1 All sparse, sufficiently long returns

For each m>=2 use (1) at width N_m and substitute
the weights in (A'). The contribution with k<=m/8
is at most

    9 z^m sum_(k<=m/8) binom(m,k) (3/alpha)^k.

For any 0<xi<1, each term with k<=m/8 is bounded
after multiplication by xi^(k-m/8), which is at
least one. The entire sum is therefore at most

    9 [z xi^(-1/8) (1+(3/alpha)xi)]^m.

Take xi=1/32. The bracket is

    (359/624) 32^(1/8) < 8/9,

the last inequality being equivalent to a strict
integer inequality after raising to the eighth
power. Thus

    sum_(m>=M) q^(-(m-2))
        sum_(k<=m/8) alpha^(m-k) E_(m,k)^[N_m]
       <= 81 (8/9)^M, M>=2.                           (2)

At M=80 this is approximately 0.006550633, which
the exact checker encloses by 6551/10^6. The bound
holds for the actual finite-width energies appearing
in the prior sufficient condition. It is not a
claim that the dense sector satisfies the same rate.

### 2.2 Each fixed pulse count

For any fixed nonnegative k, at 0<z<1 the stationary
energy obeys

    V_k(z) <= 3^(k+1) z^(k+2)/(1-z)^(k+1).

Indeed sum (1) using the negative-binomial generating
function sum_(m>=k) binom(m,k) z^m=z^k/(1-z)^(k+1),
obtained from the geometric series by k derivatives.
A finite-width sequence N_m obeys the corresponding
bound with the prefactor 3 replaced by 4.

The same reasoning gives explicit errors for truncating
the m sum at fixed k: subtract the finite prefix of
the binomial series from its closed sum. Thus the
infinite duration of excursions with any fixed number
of pulses causes no convergence problem in isolation.
The bound grows rapidly with k and does not establish
the optimal-weight renewal condition (O).

For k=0 we use the exact m=0,1 values from the previous
note, the new intervals in Section 3, and the bound
E_(m,0)<=3 for m>=6. The remaining contribution is
at most 3 z^8/(1-z). This proves the stated two-sided
enclosure on V_0(20/39) using only integer rational
arithmetic.

## 3. Certified finite prefix

We compute only four new finite-width return vectors,
at temporal lengths n=m+2=4,5,6,7 and paired widths
N=10n. The shorter stationary echoes are taken from
the exact two- and three-time formulas already pinned
in CARRY_FIRST_RETURN, Section 3.2. We do not solve
a stationary fixed-point system or evaluate a new
large-depth purity table.

The following intervals are outward rounded. W_m
is the weighted sum before multiplying by q^(-(m-2)).

| n | N | W_(n-2)^[N] lower | W_(n-2)^[N] upper |
|---:|---:|---:|---:|
| 4 | 40 | 0.046368 | 0.046373 |
| 5 | 50 | 0.039188 | 0.039190 |
| 6 | 60 | 0.032369 | 0.032372 |
| 7 | 70 | 0.055852 | 0.055858 |

For the individual stationary pulse groups the
enclosures are in millionths, ordered by k=0,...,m:

| m | Lower endpoints | Upper endpoints |
|---:|---|---|
| 2 | 18186,22904,17990 | 18188,22905,17991 |
| 3 | 2472,5119,14718,23711 | 2474,5121,14720,23712 |
| 4 | 722,1697,9248,15532,13923 | 723,1698,9250,15534,13925 |
| 5 | 289,2847,14797,23053,29825,11456 | 291,2849,14800,23057,29829,11459 |

These values certify the short part of (A') and the
two-sided V_0 enclosure. They do not certify an
asymptotic slope, or an upper bound for all remaining
return energies.

### 3.1 Integer transfer and rounding

The checker reuses the carry-local contraction
mechanism of CARRY_SPECTRUM. At each temporal layer,
the outgoing bit replaces the incoming bit in
the virtual history, leaving the local physical
output bits. There are at most two preimages of
each new local/virtual state. A forward doubled
transfer is therefore evaluated by two sparse
gathers and the two unnormalized paired Walsh
transforms; its adjoint uses the reverse order.
Trace out the local physical index at the end.
The normalization is 4^n, using the convention
with n-1 interleaved Walsh gates. The optional
rightmost unitary Walsh cancels in the Gram.

Use Q=2^56 and store each entry as an integer
divided by Q. Split integer operands into signed
high and nonnegative low 24-bit limbs; apply the
integer transfer to each limb; divide and
recombine with exact rounding to the nearest
grid value, ties toward positive infinity.
Every int64 sum and multiplication in the
contraction and recombination has a checked
range guard. The output is symmetric.

In the exact transfer, every power has Hermitian
operator-norm bound D=2^n, established in
CARRY_SPECTRUM, Section 4. Each entry rounding
is at most 1/(2Q), hence its operator error is
at most D/(2Q). Telescoping N iterations from
the exact boundary seeds gives

    ||G_hat-G^[N]||_op, ||H_hat-H^[N]||_op
        <= e=N D^2/(2Q).

Using tr G^[N]=1, tr H^[N]=D and positivity gives
the following error for their product:

    ||G_hat H_hat-G^[N] H^[N]||_F
        <= sqrt(D) D e + e + sqrt(D) e^2.

The first term bounds (G_hat-G)H; the second
uses ||G||_F<=1 for G(H_hat-H); the third
bounds the cross-error. We use conservative
sqrt(D)<=D when forming the echo norm bound.

### 3.2 Echo and return enclosures

In the real Pauli matrix basis, the echo vector
of length n has D^2 components. Parseval multiplies
matrix Frobenius norm by sqrt(D). The checker
calculates the Pauli coefficients of G_hat H_hat
by an integer Walsh transform of its XOR diagonals,
using unbounded integer products for the matrix
multiplication and then rounding to the Q grid.
That final rounding adds at most D/(2Q) to the
Euclidean echo-vector error.

The fresh-block width comparison of CARRY_FIRST_RETURN,
Section 4.4, bounds each finite echo's error relative
to the stationary echo by 4 p_n(N), with

    p_n(N)=2^(-N) sum_(j<n) binom(N,j).

Thus the total stationary echo-vector error at each
new n is at most the rational number

    e_a(n)=D^2 e+D e+D e^2+D/(2Q)+4 D p_n(N).

For n<=3 use the pinned stationary marginal matrices
and just their echo rounding errors. This combines
different reference widths without identifying
their finite-box renewal series.

Now compute the stationary centered returns by the
triangular recursion a_n=b_n+sum_(j=1..n-1) b_j
tensor a_(n-j), with earliest letter first.
Every vector product is evaluated as an integer
outer product followed by Q-grid rounding. The
total error e_b(n) is bounded inductively by

    e_b(n) <= e_a(n)+sum_(j=1..n-1) [
      e_b(j)||a_hat_(n-j)||_2
       + (||b_hat_j||_2+e_b(j)) e_a(n-j)+D/(2Q)].

This follows by adding and subtracting the product
b_j tensor a_hat_(n-j). We may project the approximate
stationary b vectors to the exact endpoint support,
since all the true first returns of length at least
two vanish at zero endpoints. The length-one
stationary b vector is exactly the identity letter.
The computed norm estimates are rational upper
bounds using integer square roots with outward
dyadic rounding.

For finite-width W_(n-2)^[N] use the full first-return
amplitude-vector bound of equation (13) in
CARRY_FIRST_RETURN:

    ||b_n^[N]-b_n||_2 <= 2 D^2 p_n(N).

This follows by multiplying its component bound
2^(n+1)p_n(N) by the square root D of the number
D^2 of words. Thus no independence between
individual finite-width echo errors is assumed.
The diagonal weighting alpha^((m-k)/2) is a
contraction, so the same norm bound applies to
the weighted return vectors. Apply the triangle
inequality before squaring, together with the
outward square root of the exactly summed
weighted approximate energy. This yields the
finite-width intervals above.

For stationary E_(m,k) the projection onto its
pulse-count group is also a contraction. We use
e_b(n) directly, together with the same outward
square root enclosure. All displayed intervals
are certified by these inequalities.

## 4. The remaining budget

Summing the four finite intervals with weights
1,2/3,4/9,8/27 gives the exact rational prefix
bounds in Section 1. The certified prefix upper
bound and the sparse tail (2) at M=80 satisfy

    2792819/27000000 + 81(8/9)^80 + 589/1000 < 7/10.

Consequently (T) suffices for the earlier pulse
renewal test, which implies P_L<=(39/40)^L.
The proof reduces its arithmetic work to a
finite intermediate region and a genuinely
dense infinite tail. In particular a large
return contributed exclusively by extremely
long identity gaps cannot by itself obstruct
(T). The previously proved fixed-width
divergence is unchanged.

It remains possible that (T) or the original
first-return sufficient tests are false. That
would not disprove exponential physical purity
decay, because the renewal majorants discard
cancellations. The complete density-dependent
tail estimate is still a new mathematical
problem, not a finite benchmark objective.

## 5. Reproduction and resource scope

Python 3.10+ and NumPy:

    OPENBLAS_NUM_THREADS=1 python carry_return_tail_checks.py --verify

Without --verify, the script emits its deterministic
JSON receipt. The integer transfer is checked
against independently constructed dense local
tensors in 12 small oracle cases. The production
calculation uses finite-width Gram contractions
only at lengths 4 through 7, with the explicit
norm-error propagation above. The entire successful
local run took 11.51 s and approximately 105 MiB
peak RSS in the available CPU environment.
No floating rank proposal is used in the
certificate.

Exploratory floating contractions through length
eight suggested where to put the finite cutoff.
A first exact attempt including length eight
hit the 200-second execution limit; the length
eight result is excluded from the receipt and
from every certified inequality. The successful
bounded run uses lengths four through seven.
The pinned short stationary formulas are reused,
with no new stationary fixed-point solve. No
GPU/QPU work or compiler benchmark was performed.

External mathematical review and Lean formalization
remain outstanding. The new finite prefix and
analytic sparse tail do not establish (T) or
the central temporal purity conjecture.
