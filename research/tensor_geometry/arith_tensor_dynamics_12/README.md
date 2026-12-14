# ATD-12: Positive shift geometry and a renormalized prime transport defect

2026-12-14 | Direct arithmetic construction, trace-class bounds, exact interval experiments

Parent: 8cb9313cc04d2c18faa16fdc62837b3e9bbfd (ATD-11). This phase gives an arithmetic-input construction of the complete pole-free trace on a regular translation space. A particular central counterterm makes the continuous archimedean background positive, with an explicit shift-energy representation; the remaining correction is a convolution of the compact test with a signed prime discrepancy measure. We derive three trace-norm bounds for that correction, including one based on the second primitive of the discrepancy after renormalization. The primitive has an absolutely convergent zero expansion and a sharp growth exponent. No knowledge of zero locations, finite-height RH verification, or global RH is required for the construction or its finite arithmetic certificates. The analytic growth theorem refers to the zero spectrum for its proof. A subexponential bound from an independent adelic tensor geometry is still missing.

These results use classical Guinand–Weil, Hadamard and digamma identities. The specific split and transport estimates are developed here as an operator-level continuation of ATD-01/03/06/11. No priority claim for integrated prime-error criteria, positive shift forms, or standard trace-class inequalities.

## 1. Compact cyclic filter and the signed arithmetic measure

Use the notation of ATD-06. For a,b>0 let b_a be the probability density uniform on [-a,a], f=b_a*b_a, g=f*f (f is real even), and

    F(x)=exp(b/4) f(x)-exp(-b/4) f(x-b),
    G=F*F^vee,    F^vee(x)=F(-x),
    G(t)=2 cosh(b/2) g(t)-g(t-b)-g(t+b).

The Fourier transform convention is h(r)=int g(t) exp(i r t) dt. Then

    H(r)=|Fhat(r)|^2
        =sinc^4(a r)[2 cosh(b/2)-2 cos(b r)].

On the real line H>=0. Its entire extension agrees with the multiplier of the pole-free trace B from ATD-06. The support of F lies in [-2a,b+2a], of length ell=b+4a; G is supported in [-ell,ell]. Also F is in H^1(R). The filter annihilates exp(+/- t/2) exactly, since H(+/- i/2)=0.

Define the symmetric locally finite prime measure and the signed discrepancy

    pi_log=sum_(p prime,m>=1) log(p)/p^(m/2)
                          [delta_(m log p)+delta_(-m log p)],
    nu=pi_log-exp(|u|/2) du.

The length log p is the negative local derivative of the marked scalar prime tensor pressure from ATD-01. Composition of translations gives the repetition lengths m log p. This encodes the prime input in an ordinary cyclic representation; it does not construct a functor from absolute shtukas or prove that the required form follows from higher-order ATG axioms.

The Guinand–Weil formula in ATD-03 is C=P+A-g*pi_log, where P=g*(exp(u/2)+exp(-u/2)) and the archimedean Fourier symbol of A is

    h(r) [Re psi(1/4+i r/2)-log pi].

Here psi is the digamma function, and inverse Fourier integrals include the factor 1/(2 pi). Consequently the pole-free trace B=L_b C, with L_b the centered difference in ATD-06, satisfies

    B=G*exp(-|u|/2)+L_b A-G*nu.

All convolutions with growing measures/densities are well-defined locally because G has compact support. The pole identity is exact, including near the origin.

## 2. A canonical central subtraction makes the archimedean part positive

Put

    kappa=log pi-psi(1/4)
         =EulerGamma+pi/2+3 log 2+log pi,
    c0=2-kappa/2=(psi(5/4)-log pi)/2,
    nu0=nu-2c0 delta_0.

The numerical value c0 is approximately -0.686091709612833. Define the positive-background candidate P by

    B=P-G*nu0,
    P=G*exp(-|u|/2)+L_b A-2c0 G.

The Fourier symbol of P is

    H(r)[1/(r^2+1/4)+Re psi(1/4+i r/2)-log pi-2c0]
       = H(r)[Re psi(5/4+i r/2)-psi(5/4)].

The equality uses the digamma recurrence psi(z+1)=psi(z)+1/z, and the chosen central subtraction. The bracket is nonnegative for every real r, zero at r=0, and strictly positive for r!=0. In fact, with

    alpha(v)=exp(-5v/2)/(1-exp(-2v)), v>0,

the standard digamma integral gives

    Re psi(5/4+i r/2)-psi(5/4)
       =2 int_0^infty alpha(v)(1-cos(r v)) dv.

Thus there is a direct positive energy representation, with no use of zeta zeros:

    P(t)=int_0^infty alpha(v)[2G(t)-G(t-v)-G(t+v)] dv.

The cancellation at v=0 is important, since alpha(v)~1/(2v).

**Sharpness of the counterterm.** For an arbitrary real c, replace nu0 by nu-2c delta_0. Its complementary background symbol equals the positive bracket above plus 2(c0-c), all multiplied by H(r). Hence that background is positive definite on the whole real line iff c<=c0: sufficiency follows from the nonnegative symbol, and for c>c0 its continuous symbol is negative on a neighborhood of zero (H(0)>0 for b>0). Fourier uniqueness/Bochner's theorem excludes positivity in the latter case. Thus c0 is the largest permissible central shift and the unique one giving a vanishing background bracket at zero.

## 3. Exact regular-space factorization

Fix T>0, let the target Hilbert space be L^2([0,T]), and define A_T:L^2(R)->L^2([0,T]) by kernel F(x-v). The translation S_u on L^2(R) sends f(v) to f(v-u). Write

    K_u=A_T S_u A_T^*,
    K_u(x,y)=G(x-y-u).

A_T is Hilbert-Schmidt, with ||A_T||_2^2=T ||F||_2^2. Define

    P_T=int_0^infty alpha(v) A_T(I-S_v)(I-S_v)^* A_T^* dv,
    D_T=int_R K_u dnu0(u).

The integrals converge in trace norm. For the first one, the Hilbert-Schmidt square of A_T(I-S_v) is T||F-F(.+v)||_2^2, bounded by T min(v^2||F'||_2^2,4||F||_2^2). This is integrable against alpha, both at zero and infinity. The second integral uses only |u|<=T+ell because K_u vanishes beyond that range. It is a finite signed measure integral of a trace-norm continuous compactly supported function. The operators are self-adjoint (nu0 is symmetric), and

    Q_T=P_T-D_T,
    P_T>=0,
    Tr P_T=T P(0),

where Q_T has kernel B(x-y). This reproduces the *full* pole-free explicit formula on the regular translation space. The background positivity is independent of RH, and every signed correction is specified directly by prime powers, a continuous density and one constant at the origin. It does not assert Q_T>=0.

From ATD-11, A(T)=Tr(Q_T)_- is the minimum trace of a positive repair. Since Q_T+(D_T)_+=P_T+(D_T)_- >=0,

    A(T)<=Tr(D_T)_+<=||D_T||_1.

This makes the signed transport defect a quantitative geometry target. The construction is different from requiring a positive normal compression to realize the atomic spectrum, which ATD-05 showed was impossible in uniform norm. The signed term is essential.

## 4. Three bounds through integration by parts

Define a compact support-overlap factor

    W_T(u)=max(0,min(T,T+ell-|u|)).

Using phi_v(x)=F(x-v) on [0,T], the rank-one representation is

    K_u=int |phi_v><phi_(v-u)| dv.

Both vectors can be nonzero only over an intersection of two intervals in v of length at most (T+ell-|u|)_+. Their individual norms are at most ||F||_2. Alternatively Cauchy-Schwarz in v bounds the integral of their norm product by T||F||_2^2. Thus

    ||K_u||_1 <= W_T(u)||F||_2^2.

The same argument, with one F replaced by F', gives ||K'_u||_1<=W_T(u)||F||_2||F'||_2. Differentiate the translation on either factor by changing the integration variable; one integration by parts in v moves the derivative with a minus sign. Hence

    K''_u=-int |phi'_v><phi'_(v-u)| dv,
    ||K''_u||_1<=W_T(u)||F'||_2^2,

where phi'_v denotes the vector with F' in place of F, not the derivative with respect to v. These differentiations hold in trace norm: approximate F in H^1 by smooth compactly supported functions, or use the H^1 translation difference quotient in L^2 and the trace-norm product bound for Hilbert-Schmidt factors. The second derivative requires only F' in L^2, not F'' in L^2. The resulting functions K_u,K'_u,K''_u are trace-norm continuous. Compact support gives vanishing boundary values for K_u and K'_u.

For u>0 set

    d(u)=sum_(log n<=u) Lambda(n)/sqrt(n) - 2(exp(u/2)-1),
    d0(u)=d(u)-c0,
    E(u)=int_0^u d0(v) dv
        =sum_(log n<=u) Lambda(n)/sqrt(n)*(u-log n)
           -4(exp(u/2)-1)+(kappa/2)u.

Extend d0 oddly and E evenly to R. Distributionally d0'=nu0 and E'=d0, including the jump -2c0 at the origin. These primitives are locally BV and locally absolutely continuous, respectively. Trace-norm integration by parts gives

    D_T=int K_u dnu0(u)
        =-int K'_u d0(u) du
        =int K''_u [E(u)-c] du    (any constant c in R).

The boundary terms vanish and the subtracted constant integrates to zero because int K''=0. All integrals are over |u|<=T+ell. We obtain:

**Theorem 1 (arithmetic transport budget).**

    A(T)<=||D_T||_1
       <= min(
           ||F||_2^2 int W_T d|nu0|,
           ||F||_2||F'||_2 int W_T |d0(u)| du,
           ||F'||_2^2 inf_c int W_T |E(u)-c| du
          ).

All three right-hand expressions are directly expressible from the finite prime-power measure at the required observation window. The weighted median of E for W_T du minimizes the last absolute-deviation integral; any chosen real constant gives a valid upper bound, so approximate minimization is optional. This bound applies without a zero-location hypothesis.

The first bound charges the entire raw local mass. The next two exploit signed cancellation after one and two integrations, respectively. They are estimates of trace norm rather than estimates of the number of negative eigenvalues, and are generally loose. In particular, a numerical upper bound does not measure the actual repair.

## 5. The renormalized primitive has an exact spectral expansion

Although the construction above is entirely arithmetic-input, the spectral expansion explains the chosen subtraction and its asymptotic significance.

Use s for a Laplace variable and lambda_rho=rho-1/2, with all nontrivial zeros counted with multiplicity. The centered xi function is even, nonzero at its center, of order one. Its centered Hadamard log derivative, paired under lambda -> -lambda, is

    xi'(1/2+s)/xi(1/2+s)=sum_pairs [1/(s-lambda)+1/(s+lambda)].

Here the prime on xi denotes derivative of its complex argument. The paired expression converges normally away from its poles by the classical zero-count bound and sum |lambda|^-2<infinity. For Re s>1/2 the absolutely convergent Euler product gives

    L[E](s)=[-zeta'(1/2+s)/zeta(1/2+s)-1/(s-1/2)-c0]/s^2
       =[-xi'(1/2+s)/xi(1/2+s)
          +(psi(5/4+s/2)-psi(5/4))/2]/s^2.

The last equality follows directly from the completed xi log derivative and the digamma recurrence. In particular the numerator's continuous archimedean offset at s=0 is exactly canceled by c0.

Define for u>=0

    A_gamma(u)=int_0^infty alpha(v) min(u,v) dv.

It is bounded, continuous, increasing, with limit int v alpha(v)dv=(1/4)psi'(5/4). This follows from alpha(v)=sum_(k>=0) exp(-(2k+5/2)v). The Laplace transform of min(u,v) is (1-exp(-s v))/s^2 for Re s>0. The digamma integral gives

    L[A_gamma](s)=[psi(5/4+s/2)-psi(5/4)]/(2s^2).

For each centered zero pair, the sum of the Laplace transforms of -(exp(lambda u)-1)/lambda^2 and its negative-lambda counterpart equals -(1/(s-lambda)+1/(s+lambda))/s^2. The series of the original functions is absolutely locally uniformly convergent, and its exponential bound permits termwise Laplace transformation for Re s>1/2. The elementary bound Lambda(n)<=log n gives at most polynomial times exp(u/2) growth for the arithmetic primitive. Uniqueness of Laplace transformation for continuous functions of exponential order therefore proves the exact identity

    E(u)=-sum_rho [exp(lambda_rho u)-1]/lambda_rho^2
         +A_gamma(u), u>=0.

This is an integrated explicit formula with an absolutely summable zero weight. It is not a new prime error estimate. Under RH it becomes

    E(u)=sum_rho (cos(gamma_rho u)-1)/gamma_rho^2+A_gamma(u).

In the latter case E is bounded on the entire half-line. Its oscillatory part is uniformly almost periodic, and its smooth part tends to the fixed archimedean constant.

Let delta=sup Re lambda_rho>=0. The expansion proves E(u)=O(1+exp(delta u)). If delta>0, any smaller positive exponential growth exponent would make L[E] holomorphic in a right half-plane containing a pole at a zero with Re lambda exceeding that exponent. The expression for L[E] above has a nonzero residue -multiplicity/lambda^2 at every such point; the digamma term is holomorphic on Re s>0. Meromorphic uniqueness gives a contradiction. As in ATD-03, no rightmost zero need be attained.

**Theorem 2 (primitive frontier).**

    limsup_(u->infinity) log(1+|E(u)|)/u = delta.

In particular RH is equivalent to boundedness of E, or to its subexponential growth. For the unrenormalized primitive associated with any c!=c0, E_c(u)=E(u)+(c0-c)u for u>=0. Under RH it grows linearly, so c0 is also the unique central shift that produces a bounded primitive under RH. Its role is thus both archimedean-positive and asymptotically canonical. This equivalence is a reformulation of RH, not an independent proof of the boundedness.

## 6. Exact growth rate of the operator transport cost

Put

    J_2(T)=inf_c int_R W_T(u)|E(u)-c| du.

The upper bound in Theorem 2, with c=0, yields J_2(T)=O(T^2 exp(delta T)) for T>=1 (ell fixed). By Theorem 1 and the trace negativity frontier of ATD-11,

    A(T)<=||D_T||_1<=||F'||_2^2 J_2(T),
    limsup_(T->infinity) log(1+A(T))/T=delta.

It follows that both of the following limsup exponents equal delta:

    limsup log(1+||D_T||_1)/T,
    limsup log(1+J_2(T))/T.

Under RH the latter cost is O(T^2). In fact then Q_T>=0 and Tr Q_T=T B(0), so the exact signed defect satisfies the stronger ||D_T||_1<=T(P(0)+B(0)) by its difference of two positive trace-class operators. The latter estimate uses RH through positivity of Q_T. The first and second primitive estimates are unconditional inequalities; the asymptotic improvement depends on proving the corresponding discrepancy bound.

This isolates an arithmetic, zero-list-free geometric task: establish a subexponential bound on the optimized second-primitive transport integral (or any sharper valid trace repair bound) directly from the prime or adelic structure. Even a polynomial estimate would suffice. The spectral argument establishes the equivalence, not that independent estimate. Absolute bounds charging the entire prime density do not give it.

## 7. Exact finite arithmetic experiment

We use a=1/16 and b=1/4 (same trace as ATD-09) and ell=1/2. The two tents making F have disjoint interiors, so

    ||F||_2^2=2 cosh(1/8)*(16/3),
    ||F'||_2^2=2 cosh(1/8)*1024.

These constants and their norm product are enclosed exactly. All arithmetic in verify.cjs uses outward BigInt intervals with scale 10^32, reusing the transcendental remainder contracts proved in ATD-08/09. The sieve uses integer enumeration through ceil(exp(12.5))=268338 and yields 23661 prime powers. We include every support-relevant prime logarithm and a fixed dyadic grid of step 1/32, including the weight break at ell and all horizon endpoints. Interval separation is checked for all adjacent events. At a prime event exp(log n/2)=sqrt(n) is bounded by integer square root. Maintain cumulative weight and cumulative weight*log n, allowing direct evaluation of d0 and E by Section 4, with both one-sided d0 values.

On every event-free interval d0 decreases and E is concave. Thus d0 is enclosed by its two one-sided endpoints. E is at least the minimum endpoint value and at most the maximum endpoint value plus half the interval length times the upper bound on |d0| (every point is within half the length of one endpoint). The verifier checks continuity of E across each event by overlap of its independently calculated left/right enclosures. The geometric weight W_T is affine on each such interval, and its integral is enclosed by the trapezoid formula exactly. The total positive-half weighted area is checked against T*ell+T^2/2. Multiply the interval area by the upper absolute bound of the primitive on that interval and sum over both signs. We also enclose the raw weighted variation, with continuous term on the positive half given by

    int_0^(T+ell) W_T(u) exp(u/2) du
       =4[exp((T+ell)/2)-exp(ell/2)]-2T.

The central atom's variation is 2|c0| W_T(0). The weighted-median trial constant is a fixed-point rational selected from enclosure midpoints and approximate interval weights; any constant is valid, so the selection heuristic cannot compromise the upper bound. We compute both centered and uncentered second-primitive estimates.

All table entries are outward-rounded **upper bounds on ||D_T||_1 and hence on the minimum trace repair**, not lower bounds or observations of actual negative eigenvalues:

| T | Raw variation | First primitive | Second primitive, c=0 | Second primitive, centered | Best |
|---:|---:|---:|---:|---:|---:|
| 1 | 58.211 | 87.284 | 767.156 | 228.894 | 58.211 |
| 2 | 208.428 | 229.669 | 2571.816 | 616.569 | 208.428 |
| 4 | 1068.314 | 721.250 | 9375.480 | 1532.376 | 721.250 |
| 6 | 3699.998 | 1539.089 | 20433.559 | 2619.705 | 1539.089 |
| 8 | 11150.442 | 2696.160 | 35706.843 | 3844.676 | 2696.160 |
| 10 | 31697.810 | 4157.049 | 55170.752 | 5200.372 | 4157.049 |
| 12 | 87847.296 | 5872.157 | 78815.637 | 6677.936 | 5872.157 |

The first primitive is the strongest of the tested estimators at T>=4. The second primitive has a larger derivative-norm constant, but centering reduces its T=12 budget by roughly 11.8-fold compared with c=0. At T=12 the best bound is about 14.96-fold below the raw variation bound. Every event-wise enclosure for E over [0,12.5] lies in absolute value below 0.279820667. This is a certified finite-interval supremum bound, not evidence of an all-time bound. The chosen finite horizons are exploratory. There is no new computation of continuum negative eigenvalues; the twenty earlier finite PSD certificates remain unchanged.

## 8. Independent verification of the positive background and full trace

A second verifier, background.cjs, computes P by the positive shift-energy formula independently of the earlier explicit-formula trace samples. For t<=ell use

    v alpha(v)=exp(-3v/2)/(2 sinh(v)/v).

On |z|=2, |sinh z|>1/2 by the elementary estimate in ATD-08, so the supremum of this analytic function is <2e^3<42. Its degree-80 Taylor remainder on [0,1] is bounded by 84/2^81. Since g's derivative is bounded by 128 and 2 cosh(1/8)<3, the quotient [2G(t)-G(v-t)-G(v+t)]/v is bounded by 1280. The integrated error on [0,t+ell] is thus <=107520/2^81. Split at all translated dyadic spline knots and integrate each polynomial term exactly with outward endpoints, using the analytic zero constant at v=0. The remaining alpha tail is a positive geometric series times 2G(t) and is bounded explicitly.

For t>ell the constant and G(v+t) vanish, and geometric expansion yields the convergent expression

    P(t)=sum_(k>=0) exp(-r_k(t-ell))
         [(1-exp(-2a r_k))/(2a r_k)]^4
         [1+exp(-2b r_k)-2 cosh(b/2) exp(-b r_k)],
    r_k=2k+5/2.

Use an absolute tail bound of 5 times the next exponential divided by 1-exp(-2(t-ell)). This follows from the bracket's absolute bound <=5 and the fourth-power factor <=1.

The continuous density convolution G*exp(|u|/2) is evaluated independently by splitting its compact domain at the spline knots and u=0, integrating the degree-40 Taylor expansion of each signed exponential times a cubic with outward endpoints. Its Taylor padding is at most 10*10^-32: |v|<=ell, exp(|t|/2)<2 on the near interval, and int |G|<=2 cosh(b/2)+2<5. On t>=ell it is identically zero by the pole-annihilation identity. Prime shift masses and central atom are then evaluated directly using the same exact prime weights.

For eleven lags 0,1/32,1/8,1/4,3/8,1/2,3/4,1,2,4,6, the independently evaluated P-G*nu0 intervals overlap the corresponding pinned ATD-09 B intervals. The largest reconstruction interval width is <8.896e-20. These consistency checks do not supply the operator identity, which was proved in Sections 1–3. They test its signs, central subtraction, constants and local contributions with an independent numerical route. No zero ordinates, finite RH verification or spectral eigensolver enter either script.

In particular, P(0) has the exact outward display

    20.583199759909380748 <= P(0) <= 20.583199759909380749.

Hence the positive background trace grows at precisely T P(0), even though the full signed trace's positivity remains unresolved.

## 9. Reproduction and next gate

    node verify.cjs > /tmp/atd12-replay.json
    cmp /tmp/atd12-replay.json receipt.json
    node background.cjs ../arith_tensor_dynamics_09/receipt.json > /tmp/atd12-background.json
    cmp /tmp/atd12-background.json background.json

The budget verifier executes 101779 exact outward-arithmetic or structural assertions; the independent background verifier executes 33. Most of the large assertion count is event ordering, continuity and interval monotonicity checks, rather than separate mathematical theorems. Receipt endpoints and all chosen constants are retained. The certificates rely on the previously stated analytic interval remainder contracts and classical explicit formula, not on Lean or external independent audit. Small integer sieve operations and array indices use exact Number values; all interval arithmetic is BigInt. No GPU, QPU or paid compute.

The next task is to seek a trace bound sharper than charging |E-c| against the full support-overlap factor, potentially by exploiting correlations among the translated derivative tensors or an exact cancellation of spectral transport in a genuine adelic construction. One can also use higher-order compact convolution filters and higher primitives, but their growing derivative constants and their counterterms require explicit accounting. Any such improvement needs an independently proved uniform-in-T estimate. The present signed construction is exact; a positive arithmetic realization of the whole trace, an unconditional subexponential transport bound, a higher-order ATG/shtuka comparison functor and a two-point spectral theory for GUE remain open.

## References

- ATD-01, ATD-03, ATD-06, ATD-08/09 and ATD-11 in this repository (pencil pressure, explicit formula, pole filter, outward intervals, trace-class negative-index frontier).
- NIST DLMF §5.5, §5.7 and §5.9: digamma recurrence, series and integral representations, https://dlmf.nist.gov/5
- Classical centered Hadamard product and Guinand–Weil explicit formula; E. Bombieri, The Riemann Hypothesis, Clay Mathematics Institute, https://www.claymath.org/wp-content/uploads/2022/05/riemann.pdf
