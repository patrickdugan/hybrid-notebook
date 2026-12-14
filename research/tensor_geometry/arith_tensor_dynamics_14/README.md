# ATD-14: Convex spectral extension on an invisible collar

2026-12-14 | Exact arithmetic certificates, convex duality, and continuous-collar bounds

Parent: 1bd4ac7872e8d0c2f0aeae0a5994fcc47f17746a (ATD-13). We enlarge the period of the signed arithmetic transport construction and allow arbitrary signed symmetric measures on an invisible collar. This yields a convex extension problem with a strong infinite-dimensional dual. Finite unpenalized truncations are provably degenerate; a total variation budget or a certified Fourier-tail penalty is necessary to interpret the optimization. We implement both the finite penalized problem and a dual certificate valid on the entire continuous collar.

At T=12 the certified upper bound on minimum positive trace repair improves from 49.323485 (ATD-13) to 35.723744. The new continuous-collar dual gives a certified interval [28.906221,35.723744] for the *spectral extension objective* at total variation cap 10. Its lower endpoint is NOT a lower bound on the actual minimum repair of Q_T. This distinction is essential. No zero list, RH, published finite-height verification, or independent global positivity assumption enters any new numerical certificate. The proofs use the signed construction and interval contracts of ATD-12/13, and classical convex duality. No priority claim or RH proof is made.

## 1. Zero-extended primitive and the invisible collar

Retain ATD-12/13 notation. The pole-annihilating filter G=F*F^vee is even, supported in [-ell,ell], zero at the endpoints, with nonnegative Fourier transform

    H(r)=sinc^4(a r)[2 cosh(b/2)-2 cos(b r)].

The full arithmetic kernel satisfies B=P-G*nu0, with positive archimedean symbol P_hat(r)=H(r)p(r),

    p(r)=Re psi(5/4+i r/2)-psi(5/4)>=0.

The symmetric signed prime discrepancy is

    nu0=pi_log-exp(|u|/2)du-2c0 delta_0,
    c0=(psi(5/4)-log pi)/2.

Its odd primitive d0 is specified in ATD-12; for u>0 it equals W(u)-2exp(u/2)+kappa/2, where W(u)=sum_(log n<=u) Lambda(n)/sqrt(n) and kappa=log pi-psi(1/4). The even second primitive E satisfies E'=d0 and E''=nu0 distributionally.

Fix observation horizon T>0 and set R0=T+ell. Choose R>R0 and L=2R, circle frequencies omega_k=2 pi k/L. Define d_R by keeping d0 on (-R0,R0), setting it to zero on the two collars, and extending periodically. Its derivative is the finite symmetric measure

    nu_R = nu0 restricted to (-R0,R0)
            -d0(R0-) (delta_[R0]+delta_[-R0]).

The two compensating atoms have equal coefficient because the primitive is odd. The total mass of nu_R is zero. If a prime event lies at a boundary, the one-sided convention in this formula is used. The omitted boundary event would make no difference to the observed convolution.

Let C=[R0,R] be the positive half of the invisible collar; a signed real finite measure sigma on C lifts to a symmetric circle measure by giving half its mass to each reflected point (with the two copies at R identified). This lift preserves total variation. Its Fourier coefficients are

    s_k=int_C cos(omega_k u) d sigma(u).

For |t|<=T every collar atom has circular distance at least ell from t. The same is true of noncentral images of the central arithmetic measure. Compact support therefore gives the exact identity

    G_per*(nu_R+sigma_sym)(t)=(G*nu0)(t),   |t|<=T,

where G_per is the periodization. No tail approximation of the prime input is involved. Arbitrary real signed sigma, including at the collar endpoints, is allowed.

For v_k=int exp(-i omega_k u) dnu_R(u), direct integration gives

    v_k = 2 sum_(log n<R0) Lambda(n)/sqrt(n) cos(omega_k log n)
       - [exp(R0/2)(cos(omega_k R0)+2 omega_k sin(omega_k R0))-1]
           /(1/4+omega_k^2)
       - 2c0 - 2d0(R0-) cos(omega_k R0).

In particular v_0=0. This is the ATD-13 coefficient formula with the observation support cut at R0 rather than at the end of the enlarged period. Keeping the primitive zero in the collar avoids needing any primes beyond the original support cutoff.

## 2. Infinite collar problem and its strong dual

Set d_k=1 for k=0 and d_k=2 for k>=1, accounting for the two frequency signs. Define in real ell^1(N_0)

    a_k=d_k H(omega_k)[v_k-p(omega_k)],
    (A sigma)_k=d_k H(omega_k) int_C cos(omega_k u) d sigma(u),
    f(x)=sum_(k>=0) (x_k)_+.

The sequences are absolutely summable: v_k and each s_k are bounded by total variation, p(omega)=O(log(2+|omega|)), and H=O(|omega|^-4) at large frequency. A is a bounded linear map from signed measures with their total variation norm into ell^1. The exact repair upper-bound construction of ATD-13 gives

    A_min(T)=Tr(Q_T)_-
       <= (T/L) f(a+A sigma) + eta(T,R),

where eta is the upper bound on the trace norm of the background periodization alias:

    eta(T,R)=exp(-r0 g)/
      [r0(1-exp(-r0 L))(1-exp(-2g))],
    g=L-T-ell, r0=5/2.

The proof uses the positive part of each circle coefficient, a sum of positive rank-one repairs with trace T times its coefficient, and the separately controlled alias. Compressed circle modes need not be orthogonal. Hence optimizing this expression minimizes a sufficient repair budget, not necessarily the true compressed operator repair.

Define the infinite spectral extension objective with total variation cap M>=0 by

    J_M(T,R)=(T/L) inf_(||sigma||_TV<=M) f(a+A sigma).

Write J_infty for the infimum over all finite signed measures, with no cap. For any sequence z in [0,1]^N_0 set

    g_z(u)=sum_(k>=0) d_k H(omega_k) z_k cos(omega_k u).

The series converges uniformly on C, so g_z is continuous. The pairing with sigma is exactly z dot A sigma.

**Theorem 1 (continuous-collar duality).**

    (L/T) J_M = max_(0<=z<=1)
                    [ z dot a - M ||g_z||_(infty,C) ],

for finite M. In addition,

    (L/T) J_infty
       = max_(0<=z<=1, g_z|_C=0) z dot a.

Proof for finite M: the TV ball of signed measures is compact in the weak-* topology (dual of C(C)); z belongs to the compact product [0,1]^N_0. Since H is summable, A is continuous from the weak-* ball to ell^1 by uniform tail control, and the bilinear pairing is jointly continuous on these compact sets. For fixed sigma, f(a+A sigma)=max_(0<=z<=1) z dot (a+A sigma). The compact convex minimax theorem interchanges min and max. The inner minimum over the TV ball equals -M ||g_z||_(infty,C), attained by a signed point mass at a point of maximal absolute value. This proves the first formula, including attainment of both optima for finite M.

For the unbounded problem, let V=closure(A(M(C))) in ell^1, a closed linear subspace. On the quotient ell^1/V the function q([x])=inf_(v in V) f(x+v) is a finite continuous nonnegative sublinear functional: it is bounded above by the quotient norm, and sublinearity follows from the corresponding property of f. Taking the closure does not change the infimum by continuity. Hahn-Banach gives a continuous real linear functional dominated by q and attaining q([a]) at [a] (if [a]=0 choose zero). Lifting it to ell^1 gives a sequence z in ell^infty, annihilating V. The domination z dot x<=f(x) for every x forces 0<=z_k<=1 by testing +/- the coordinate vectors. Annihilating V is equivalent to g_z(u)=0 for every u in C, by testing signed point masses. Conversely every such z gives a lower bound z dot a. This proves the second formula and attainment of its dual optimum. It does not imply attainment by a finite measure in the unrestricted primal.

### Finite truncation is intrinsically degenerate without a budget

For any finite K, choose K+1 distinct points in the interior of C. Their cos(omega_1 u) values are distinct since C is a positive arc strictly inside (0,R), and cos(k theta)=T_k(cos theta), the Chebyshev polynomial of degree k. The resulting square cosine matrix for k=0,...,K is invertible by the polynomial Vandermonde determinant. Signed point masses at those points can solve all K+1 equations

    s_k=p(omega_k)-v_k,  0<=k<=K.

Thus the unpenalized truncated objective has minimum ZERO for every finite K, for any arithmetic kernel. Equivalently the only finite-frequency dual function g_z that vanishes on a nonempty open collar is the zero trigonometric polynomial. Visible frequencies with H>0 cannot contribute to that witness.

This is a strict obstruction to interpreting a vanishing finite objective as global positivity. If one insists on the displayed exact equalities for larger and larger K at fixed T,R, the total variation of the matching measures diverges: |s_k|<=||sigma||_TV, v_k stays bounded and p(omega_k) tends to infinity (from the digamma series, or sum its terms with r_j<=|omega|). This particular interpolation construction cannot have uniformly bounded variation. The weaker goal of vanishing positive part alone need not force this exact-matching divergence, and we do not claim it does. Under a fixed TV cap, the tails of the Fourier objective converge uniformly, so the truncated optima converge to J_M. The cap is a legitimate way to avoid the artificial interpolation freedom.

### Connection to Weil quadratic forms

There is a concrete class of admissible unrestricted dual witnesses. Given t_i in [0,T] and real c_i with s=sum_i |c_i|>0, put

    z_k = |sum_i c_i exp(i omega_k t_i)|^2/s^2.

Then z is in the box and g_z is L/s^2 times the sum of translated G_per kernels with coefficients c_i c_j and shifts t_i-t_j. The shifts have magnitude at most T, so g_z vanishes on C by the same support rule. Its dual objective, multiplied by T/L, is

    -(T/s^2) sum_(i,j) c_i c_j
                   [P_per(t_i-t_j)-(G*nu0)(t_i-t_j)].

Thus negative quadratic forms of the periodized arithmetic kernel give lower witnesses for the extension budget. This class connects the dual to the original signed cyclic form. The full dual is allowed to be larger; we do not assert that every admissible g_z has this finite-test representation, or that the extension objective equals A_min(T).

## 3. Finite dictionaries and certified primal/dual optimization

The numerical configuration uses a=1/16, b=1/4, ell=1/2, R0=T+1/2, R=R0+1, and modes k=0,...,512. There are two families of probability measures on the positive collar C:

- nine point masses at u_j=R0+j/8, j=0,...,8;
- seven triangular probability densities centered at u_j=R0+j/8, j=1,...,7, with support radius w=1/8, each the convolution of two uniform probabilities of half-width w/2.

We lift these symmetrically to the circle. For real signed amplitudes q_j, their Fourier coefficient factors are respectively

    phi_j(k)=cos(omega_k u_j),
    phi_j(k)=cos(omega_k u_j) sinc^2(w omega_k/2).

All supports lie in the collar; the total variation of the resulting correction is at most sum_j |q_j|. Cancellation between overlapping measures can reduce the actual TV. The latter inequality is sufficient for the certified cap.

For finite K, let C4=(2 cosh(b/2)+2)a^-4(R/pi)^4. The absolute tails of the two probability families weighted by H obey

    lambda_atom = 2 C4/(3K^3),
    lambda_tent <= min(lambda_atom,
                       2 C4 (2R/(w pi))^2/(5K^5)).

The bounds follow by integral comparison of sums of k^-4 and k^-6; the tent adds two powers of Fourier decay. We choose the outward upper endpoint of each lambda as an exact positive rational penalty. The compensated base measure has a separate tail bound tau_0 independent of q, as described in Section 4 below.

Set A_jk=d_k H(omega_k) phi_j(k) (on the finite mode set). The penalized finite optimization is

    F_K(q)=sum_(k=0)^K [a_k+sum_j A_jk q_j]_+
                +sum_j lambda_j |q_j|.

For every rational candidate q this supplies the certified full-series bound

    A_min(T) <= (T/L)(F_K(q)+tau_0)+eta(T,R).

The associated finite linear-program dual is

    max z dot a,  0<=z_k<=1,
                  |sum_k A_jk z_k|<=lambda_j for every j.

The finite dual equality follows from ordinary LP duality, or the hinge representation f=max z dot x and the conjugate of lambda |q|. Feasibility of the dual box and coupling inequalities alone suffices to prove weak duality: for any q the primal hinge sum is at least z dot (a+Aq), and the penalty dominates its signed correction term.

For each of the atom-only, tent-only and combined dictionaries, a bounded-variable revised simplex generates a binary64 candidate dual and candidate primal. Two coordinate-descent searches (initialized from the simplex primal and from zero) give independent candidate upper bounds. The coordinate search uses the ordered hinge and absolute-value breakpoints along one coordinate. These optimizers are *only* proposal generators. The final proof does not require the simplex to terminate at an optimum, or its basis or gradients to be correct. Numerical amplitudes are clipped to a generous finite magnitude and rounded to multiples of 10^-8. The exact interval evaluator includes the original zero correction as a fallback. All primal values and tail penalties are re-evaluated with outward BigInt intervals.

For the dual, round box entries to multiples of 10^-12. Compute a common downward-rounded scaling factor alpha<=1 that enforces every coupling bound using interval upper endpoints (also include a small safety margin). All final box and coupling inequalities are explicitly checked. The certified objective lower endpoint is then compared to the chosen exact-rational primal upper endpoint. Their gap bounds optimization error **for F_K**, not for the unrestricted infinite objective or for A_min(T). Numerical convergence claims are therefore replaced by finite primal/dual certificates.

## 4. Exact coefficient enclosures and residual Parseval tail

The first verifier extends ATD-13's exact arithmetic. The maximum required prime support is still exp(12.5), ceiling 268338; it enumerates 23661 prime powers. Seven horizons T=1,2,4,6,8,10,12 use the same fixed-point scale S=10^32 and the same certified log, exp, pi, Euler constant, square root and Taylor remainder contracts as ATD-08/09/12/13. All event locations and relevant horizon endpoints are separated by interval checks. Small integer indices and sieve operations are exact Number values. No zero ordinates or finite RH-height theorem enter the arithmetic.

The signed base period has primitive d_R=d0 on the observed central region and zero on the collar. Parseval gives

    M=L int_(-R0)^R0 |d0(u)|^2du,
    M_K=M-2 sum_(k=1)^K v_k^2/omega_k^2>=0.

The integral of d0 squared is evaluated exactly on each event-free interval via the antiderivative of (W+kappa/2-2exp(u/2))^2, as in ATD-13. For the enlarged period the Fourier coefficients use the general endpoint expression of Section 1, and the same rounded Chebyshev recurrence with certified k^2 error propagates the prime cosine sums. Selected direct interval cosine sums check the recurrence by overlap.

We retain the full interval coefficient arrays. The digamma background p is enclosed by its first 32 positive terms and the monotone-integral bounds proved in ATD-13. The resulting p interval width contributes to the finite primal/dual gap; we do not claim the rounded optimizer alone accounts for that gap.

The base tail uses the smaller of the residual-energy bound

    tau_L2 = [ M_K * 2(2cosh(b/2)+2)^2 a^-8 (R/pi)^6/(5K^5) ]^(1/2)

and the total variation bound

    tau_TV <= ||nu_R||_TV * 2 C4/(3K^3),

with ||nu_R||_TV bounded by 2W(R0)+4(exp(R0/2)-1)+2|c0|+2|d0(R0-)|. These estimates follow exactly as in ATD-13, now using the zero-extended primitive and enlarged period. The separately bounded correction tails are the chosen lambda_j. The outward coefficient enclosures, residual energy, base tail and alias are retained in receipt.json; none depends on the optimizer.

## 5. A dual lower certificate on the ENTIRE continuous collar

The finite dictionary dual does not constrain arbitrary measures outside that dictionary. To quantify this limitation, take the three certified box sequences from Section 3, extend each by zero for k>K, and apply Theorem 1 at finite TV cap M. Their functions g_z are finite trigonometric polynomials. Independently bound ||g_z||_(infty,C) using 1024 subdivisions of the whole interval C (not just the dictionary centers).

For each grid point the same outward cosine Taylor and rounded Chebyshev recurrence bounds the finite series. Let U_grid be the maximum upper absolute value at the nodes. Since

    ||g_z''||_infty <= sum_(k=0)^K d_k H(omega_k) z_k omega_k^2,

linear interpolation gives

    ||g_z||_(infty,C) <= U_grid + h_grid^2 ||g_z''||_infty/8,
    h_grid=1/1024.

This is an all-collar bound including the intervals between grid points. The cosine recurrence is enclosed by k^2 times the base cosine error plus local rounding errors, as in ATD-13. Every term is evaluated outward; the coefficient z is the actual fixed-point certificate, not a floating point approximation. For any such box witness,

    J_M >= (T/L) max(0, lower(z dot a)-M upper(||g_z||_infty,C)).

Taking the best of three witnesses gives a rigorous lower bound on the *full infinite-series* continuous-collar objective, not just the truncated or dictionary problem. For the corresponding upper bound, use any earlier exact primal candidate whose sum of absolute amplitudes is at most M, including zero. Its tail budget is included. All weak-duality checks pass. The upper bound here omits eta, which must be added if one uses it as an upper bound on A_min(T).

For T=12, outward-rounded bounds on J_M (not on A_min(T)):

| TV cap M | Certified lower | Certified upper |
|---:|---:|---:|
| 1 | 32.914480 | 47.293835 |
| 5 | 31.065040 | 36.601283 |
| 10 | 28.906221 | 35.723744 |
| 100 | 0 | 35.723744 |

The cap-10 upper uses the combined candidate with amplitude sum less than 6.717958. At cap 100 these witnesses do not yield a positive lower bound. This is retained as a limitation, not evidence that a zero-cost extension exists. These lower bounds show that, for this fixed period and moderate total variation, the specified extension objective itself cannot be made arbitrarily small. A true continuum positive repair can still be smaller than all these bounds because mode-by-mode extension is only a sufficient repair strategy. No measured negative eigenvalue or positive lower bound on A_min(T) is obtained.

## 6. Numerical results

Seven observation windows, three dictionaries per window, 21 finite primal/dual optimization sections. All simplex runs stop at the chosen numerical reduced-cost tolerance; the reported guarantee is the independent exact primal/dual interval, not that stop code. The combined dictionary gives the lowest tested upper bound in all seven cases. The following are outward-rounded upper bounds on minimum repair, including the positive-background alias:

| T | ATD-13 optimized | Enlarged period, no collar correction | ATD-14 optimized |
|---:|---:|---:|---:|
| 1 | 1.075511 | 1.160005 | 0.391972 |
| 2 | 3.800002 | 3.486802 | 1.702459 |
| 4 | 9.396527 | 10.198449 | 5.705691 |
| 6 | 16.929996 | 17.438850 | 12.349670 |
| 8 | 25.116419 | 26.988227 | 19.986380 |
| 10 | 37.444080 | 37.037136 | 27.081311 |
| 12 | 49.323485 | 47.293835 | 35.723744 |

At T=12 this is a reduction of about 27.6% relative to the prior ATD-13 upper bound and about 164-fold relative to ATD-12's 5872.156818. The alias upper bound is less than 7.226e-17. The selected combined finite penalized objective has scaled (T/L) primal/dual gap less than 0.072350; the remaining base Fourier tail contributes about 2.42754 to the repair budget. The continuous-collar cap-10 interval at T=12 is considerably wider than this finite-dictionary penalized gap, as expected from the different optimization domains and penalties.

The corresponding combined-dictionary amplitude sums at T=1,2,4,6 are respectively about 70.8671, 13.6500, 12.7642, 23.5118; at T=8,10,12 they are about 6.1033, 6.5620, 6.7180. The small-window optimum can exploit large cancellation between tent and atom measures. These amplitude costs motivate the separate TV-cap test. We do not infer a uniform bound on the correction measures from these seven finite cases.

The cap-10 continuous-collar intervals for the full infinite extension objective across the campaign are:

| T | Lower | Upper |
|---:|---:|---:|
| 1 | 0.293489 | 0.433018 |
| 2 | 1.528902 | 1.832623 |
| 4 | 5.079829 | 6.061129 |
| 6 | 9.924016 | 12.608991 |
| 8 | 16.041878 | 19.986380 |
| 10 | 17.310658 | 27.081311 |
| 12 | 28.906221 | 35.723744 |

These intervals omit the archimedean alias as stated in Section 5. All exact endpoints, dual witness coefficients, coupling inequalities, rational amplitudes, interpolation pads and alternative arm results are in the receipts.

## 7. What the optimized all-time problem would establish

For a fixed positive collar width c=R-R0 (e.g. c=1), consider J_M(T,R)+eta(T,R), allowing M=M(T)>=0 or no cap. The zero correction is feasible. The renormalized second primitive E has a periodic extension that is constant on the collar, continuous at all joins, and whose second distributional derivative is nu_R. The same second-primitive Parseval argument as ATD-13 therefore bounds the zero-correction spectral objective by

    O(T^(3/2) exp(delta T)),

where delta=sup(Re rho-1/2), using ATD-12's spectral expansion of E. The sum of H(omega_k)^2 omega_k^4 is O(R) for fixed a,b, and the enlarged period is O(T); the constant extension on the fixed-width collar has the same bound as the central interval. This upper bound is conditional on the value of delta, not an independent estimate of the prime discrepancy.

On the other hand A_min(T)<=J_M+eta for every cap, also for the unrestricted infimum. By the sharp trace-repair growth theorem of ATD-11,

    limsup_(T->infty) log(1+J_M(T,R)+eta(T,R))/T = delta.

This holds for any nonnegative cap schedule at fixed collar width, including M=0 and M=infty. The optimization therefore preserves the precise asymptotic RH criterion while potentially improving finite budgets. The finite duality theorem does not prove delta=0. Nor do the finite certificates identify the asymptotic cost exponent empirically.

A possible next step is an analytic construction of dual or primal functions with controlled norm in the larger class of collar extensions, or a less restrictive positive extension that exploits nonorthogonality after compression. An independent subexponential upper bound in T, with all variation and Fourier tails accounted for, remains the real missing estimate. Extending the collar or changing the smoothing width must preserve these bounds and the full signed explicit formula. We still have no higher-order ATG or absolute-shtuka comparison functor, and no derived mechanism for two-point GUE statistics.

## 8. Reproduction and verification

From this directory, using Node.js:

    node verify.cjs > /tmp/atd14-replay.json
    cmp /tmp/atd14-replay.json receipt.json
    node optimize.cjs > /tmp/atd14-optimized.json
    cmp /tmp/atd14-optimized.json optimized.json
    node tv_dual.cjs > /tmp/atd14-tv-dual.json
    cmp /tmp/atd14-tv-dual.json tv_dual.json

The verifier executes 133889 exact arithmetic/structural assertions, mainly event ordering, interval operations and coefficient checks. The optimizer executes 388 exact certificate checks, and the continuous-collar dual evaluator executes 7234; the total is 141511. The first script is zero-list-free exact outward arithmetic. The second uses binary64 only for proposing candidate amplitudes and box witnesses, then certifies their values with BigInt. The third uses exact outward arithmetic for the entire collar bound. The parameter choices (one-unit collar, 512-mode cutoff, the dictionary spacing, tent radius, optimizer tolerances, and cap ladder) are exploratory. No GPU, QPU, paid compute, Lean proof, independent audit, finite-height RH assumption, or new zero-free region. Earlier finite Toeplitz and spectral-count certificates are unchanged. The analytical proof uses standard compact convex minimax, Hahn-Banach, and Fourier series with the stated explicit-formula input.

## References

- ATD-11, ATD-12, ATD-13 in this repository: trace-class repair theorem, signed arithmetic transport and renormalized primitive, exact periodic compensation and Fourier tail estimates.
- ATD-08/09: outward integer transcendental enclosures and remainder contracts.
- Classical compact convex minimax (Sion), Hahn-Banach dominated extension, Chebyshev/Vandermonde interpolation, and linear-program duality; the particular objective and normalizations are proved above.
