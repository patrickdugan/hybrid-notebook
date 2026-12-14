# ATD-18: Certified infinite compact smoothing, correlated finite repair, and boundary reconstruction

Date: 2026-12-15. Parent phase: ATD-17 at 17516263cee1654e657502dd97003b891aa8f1e4. No previous phase files were changed.

ATD-17 introduced a fixed compact smoothing measure whose entire multiplier preserves every nonreal spectral location and whose Fourier decay permits a polynomial-size mesh criterion for the original spectral growth exponent. ATD-18 computes the new smoothed arithmetic kernel directly, including the infinite-product tail. The T=12 numerical campaign produces rigorous enclosures on 1537 lags and certified upper bounds on both the weighted finite negative trace and the continuum negative trace. The full infinite-kernel matrices at T=12 have not been certified strictly positive. The global arithmetic trace-growth estimate is still open.

The best continuum repair bound for the NEW smoothed kernel is 0.000044729645942. This is not a new bound on the original unsmoothed kernel and the true smoothed negative trace could be zero.

## 1. Arithmetic period for the infinite compact smoother

Use the fixed a=1/16, b=1/4 filter and ATD-13's pole-free arithmetic representation B=P-G*nu0, with ell=1/2. Let

    alpha_j = 1/(64 j^2)
    S(z) = product_(j>=1) sinc(alpha_j z)^2
    mu = convolution_(j>=1) (U_j*U_j)
    B_S = B*mu

where U_j is the uniform probability on [-alpha_j,alpha_j] and sinc(x)=sin(x)/x. The support radius of mu is 2 sum alpha_j=pi^2/192<1/16 (ATD-17). Thus G*mu has support radius at most ell'=9/16. Fix T=12 and choose

    R = T+ell' = 201/16,
    L=2R=201/8,
    w_k=2 pi k/L.

As in ATD-13, periodize the prime discrepancy with the compensating boundary atom. Because the support of the convolved filter is contained in [-ell',ell'], this transport is exact on |t|<=T, even after smoothing. Write

    v_k = integral exp(-i w_k u) dnu_R(u),
    H(w) = sinc^4(w/16) [2 cosh(1/8)-2 cos(w/4)],
    p(w) = Re psi(5/4+i w/2)-psi(5/4),
    c_0=0,
    c_k = 2 H(w_k)(p(w_k)-v_k), k>=1,
    b_k = c_k S(w_k).

Here c_k includes both signed Fourier modes; the zero mode vanishes by the compensated mass identity. The exact real kernel is

    B_S(t) = (1/L) sum_(k>=1) b_k cos(w_k t) - Alias_S(t).

The background alias is given below. The coefficient series converges absolutely.

coefficients.cjs evaluates the prime cosine coefficients on the enlarged period through K=8192 using the inherited rounded Chebyshev recurrence and its accumulated error bound. It enumerates 25047 prime powers through sieve ceiling 285644, checks selected coefficients against direct trigonometric interval evaluation, and evaluates the primitive energy and its residual after each cutoff. No numerical zero data enter this construction. The changed period means the previous ATD-13 coefficient intervals are not for the same frequencies; the comparison here is against direct arithmetic sums.

### High-precision archimedean symbol

The old monotone digamma-tail interval was deliberately coarse. With x=j+5/4 and y=w/2,

    p(w)=sum_(j>=0) f(j),
    f(j)=1/x-Re(1/(x+i y)).

Sum the first J=32 terms and apply Euler-Maclaurin through order E=12. At X=J+5/4, the integral is log(1+y^2/X^2)/2, the endpoint term is f(J)/2, and the correction at order m is

    B_(2m)/(2m) * [ X^(-2m)-Re (X+i y)^(-2m) ].

The periodic Bernoulli polynomial bound |B_(2E)(u)|/(2E)! <= 4/6^(2E) follows from its Fourier series, zeta(2E)<=2 and pi>3. The derivative integral satisfies

    integral_J^infty |f^(2E)(u)| du <= 2 (2E-1)! / X^(2E).

The absolute remainder is therefore at most 8(2E-1)!/(6X)^(2E). Every new digamma interval intersects the old finite-sum plus monotone-integral enclosure. All operations are outward integer interval operations on the inherited scale 10^32. The maximum new p interval width is 23539/10^32 (about 2.354e-28).

## 2. Evaluating the infinite product without a large finite convolution

Use a prefix of J=16 exact interval sinc factors, then evaluate the remaining product in logarithmic form. Put

    h(y)=sinc(sqrt(y))=sum_(m>=0) (-1)^m y^m/(2m+1)!,
    -2 log h(y)=sum_(m>=1) l_m y^m.

The identity h L'=-2h' yields the rational recurrence

    l_m=-2 h_m - (1/m) sum_(j=1)^(m-1) (m-j) h_j l_(m-j).

Euler's sine product yields l_m=2 zeta(2m)/(m pi^(2m))>0, so |l_m|<=4/(m 3^(2m)). This provides an elementary analytic remainder bound without needing to evaluate zeta at these even integers.

Define scaled power sums

    Z_s(J)=sum_(j>J) (J/j)^s.

The order-E Euler-Maclaurin formula gives

    Z_s(J)=J/(s-1)-1/2
      + sum_(k=1)^E B_(2k)/(2k)! * (s)_(2k-1)/J^(2k-1)
      + R_E,

where (s)_q is the rising factorial and

    |R_E| <= 4 (s)_(2E-1)/(6^(2E) J^(2E-1)).

Scaling the power sums before evaluation is important: it avoids losing tiny unscaled tail coefficients to fixed-point underflow. For x=w/(64 J^2), q=x^2/9<1 and M=12, the log of the omitted product is the negative of

    sum_(m=1)^M l_m x^(2m) Z_(4m)(J)

with absolute error at most

    4 J q^(M+1)/[(M+1)(4M+3)(1-q)].

This follows from the sine-product coefficient bound and the integral comparison Z_(4m)(J)<=J/(4m-1). For imaginary z=i w, replace x^2 by -x^2 and use the same absolute remainder. Prefix sinc factors use interval sine, or the Taylor series for sinc on |x|<=1; imaginary factors use sinh/small-argument Taylor evaluation. The exponential of the interval log tail completes the infinite product.

This method is independent of the huge number of spline knots that direct convolution of many finite uniform factors would produce. The independent J=32 prefix checks at ten selected real modes (including zero) and the three imaginary background exponents agree by interval overlap. The real multiplier is confined to [0,1] by its probability-transform identity. Maximum real multiplier enclosure width over all 8193 modes: 10922873/10^32 (about 1.093e-25).

## 3. Correlated Fourier tails and exact arithmetic lag intervals

For any positive integer m, the first m product factors and the bound |sinc x|<=min(1,1/|x|) imply for k>K

    S(w_k) <= F_m(K) (K/k)^(2m),
    F_m(K)=product_(j=1)^m (64 j^2/w_K)^2.

Allow m=0 with F_0=1. Let C4=(2 cosh(1/8)+2)(16R/pi)^4, so H(w_k)<=C4/k^4. If E_K is the residual primitive Parseval energy of ATD-13, Cauchy-Schwarz and integral comparison give

    sum_(|k|>K) H(w_k)|v_k|S(w_k)
      <= F_m(K) sqrt[2 E_K C4^2 / ((5+4m)K^5)].

For the archimedean term use p(w_k)<=C+log(k/K) with C=4/5+log(1+w_K/(5/2)). The resulting two-sided tail bound is

    2 F_m(K) C4/K^3 *
       [ C/(3+2m)+1/(3+2m)^2 ].

Minimize these two valid upper bounds separately over m=0,...,12. Their sum is denoted U_K. The pointwise Fourier tail is at most U_K/L; the operator trace norm of that tail is at most T U_K/L because each restricted Fourier mode has squared L^2 norm T. The displayed upper bounds are rounded upward.

| K | Prime factors m | Background factors m | Point tail upper | Trace tail upper |
|---:|---:|---:|---:|---:|
| 512 | 1 | 1 | 0.132583719760160 | 1.591004637121913 |
| 1024 | 2 | 2 | 0.003643580421133 | 0.043722965053595 |
| 2048 | 2 | 3 | 0.000030080237032 | 0.000360962844382 |
| 4096 | 4 | 4 | 0.000000060338668 | 0.000000724064013 |
| 8192 | 5 | 5 | 0.000000000017009 | 0.000000000204097 |

At K=8192 the tail trace allowance is below 2.0410e-10. This large reduction of Fourier-tail uncertainty is a consequence of evaluating the fixed smoothing multiplier; no prime cancellation estimate beyond the certified finite Parseval residual is assumed.

### Background alias

With r_j=2j+5/2 and c_j=-H(i r_j)>=0, ATD-13's periodization gives

    Alias_S(t)=2 sum_(j>=0)
       c_j S(i r_j) exp(-r_j L)/(1-exp(-r_j L)) cosh(r_j t).

The support estimate gives c_j S(i r_j)<=exp(ell' r_j). The alias trace bound eta is the ATD-13 bound with ell replaced by ell':

    eta=exp(-r_0 g)/[r_0 (1-exp(-r_0 L))(1-exp(-2g))],
    g=L-T-ell'.

The certified eta is 917273652331359070/10^32 (<9.173e-15). For pointwise arithmetic samples we evaluate the first three alias terms by the exact imaginary multiplier and bound the remaining geometric tail with r_3=17/2. Its upper bound is 3/10^32.

### Integer-phase synthesis

At mesh 1/128, L/Delta=3216 is integral. Group the signed coefficients b_k by k modulo 3216 and by reflection before synthesizing each cosine sample. This is exact alias grouping for the truncated periodic Fourier polynomial; it is not a claim of alias-free sampling of the infinite function. Check selected lags against the direct ungrouped sum. Subtract the enclosed background alias and widen by the pointwise Fourier tail. smoother.json retains the multiplier intervals, truncated periodic samples, alias intervals and full B_S sample intervals for all lags j/128, j=0,...,1536.

Maximum truncated periodic sample interval width: 547254581931/10^32 (<5.473e-21).
Maximum full smoothed arithmetic sample interval width: 3401608301358025344653/10^32 (<3.402e-11).
The latter is dominated by the rigorous unevaluated Fourier tail. Padding samples at lags beyond the target interval are recorded separately and represent only the periodic polynomial.

## 4. Finite negative-trace bounds without an entrywise-tail penalty

The strict positivity test on the entire infinite smoothed arithmetic sample matrix remains unresolved. Subtracting its full interval row uncertainty and a 1e-14 margin certifies only leading sections. Instead, certify the truncated periodic Toeplitz matrix P_K, then treat the unevaluated Fourier tail in its rank-one representation. Using the ATD-17 exact error-enclosed dyadic Schur recursion, the verifier centers the periodic sample intervals at scale 10^20, includes the exact row error, and certifies

    P_K+alpha I >= 0

on each of four grids. Here alpha is a diagonal repair for the periodic matrix, not a claimed lower eigenvalue bound for the full infinite smoothed matrix.

| Mesh | Periodic dimension | alpha | Full-kernel strict-margin leading dimension | Padded periodic control (alpha=1e-9) |
|---|---:|---:|---:|---|
| 1/16 | 193 | 0 | 112/193 | failed (130 steps) |
| 1/32 | 385 | 0 | 52/385 | failed (125 steps) |
| 1/64 | 769 | 1e-13 | 66/769 | failed (260 steps) |
| 1/128 | 1537 | 1e-13 | 84/1537 | failed (535 steps) |

Zero-correction attempts on the finer periodic grids fail; the tiny 1e-13 correction passes. The full-kernel strict-margin failures do not assert that the actual smoothed matrices are indefinite. The padded periodic tests fail at the chosen correction; they cannot serve as positive extended grids. The initial all-padded campaign was abandoned after the positivity gate failed. Beyond the observable interval the periodized kernel need not equal B_S, so padding is not automatically safe.

For n=T/Delta+1 samples, each finite Fourier vector has squared Euclidean norm n. Thus the sampled Fourier-tail trace norm is at most n U_K/L. For each sampled cosh alias term, the rank-two decomposition into products of exp(+r x_i) and exp(-r x_i) gives trace norm at most n exp(r T) for cosh(r(x_i-x_j)). Summing the weighted alias terms gives at most 2 n r_0 eta = 5 n eta. It follows from the explicit diagonal correction and trace-norm triangle inequality that the actual full infinite sample matrix satisfies

    Delta Tr(M^S_Delta(T))_-
      <= (T+Delta) [alpha+U_K/L+5 eta].

This charges each correlated omitted Fourier mode once rather than converting every lag interval into a row-norm diagonal penalty.

| Mesh | n | Weighted full-kernel negative-trace upper |
|---|---:|---:|
| 1/16 | 193 | 0.000000000205713 |
| 1/32 | 385 | 0.000000000205180 |
| 1/64 | 769 | 0.000000000206115 |
| 1/128 | 1537 | 0.000000000205981 |

These are bounds on the actual sampled smoothed kernel, even without a strict full-matrix positivity certificate. The 1/128 result is below 2.060e-10 at T=12. These four grids are finite controls, not the explicit asymptotic polynomial mesh schedule of ATD-17.

## 5. Continuum repair for the infinite smoothed kernel

Let P_K be the truncated periodic continuum operator, M_K its sample matrix on the unpadded grid and C_K=Phi M_K Phi* its reconstructed operator. If M_K+alpha I>=0, then C_K+alpha Phi Phi*>=0. The minimal repair trace of C_K is at most alpha Tr(Phi Phi*). On a contractive cardinal cell, the bound |sum_i w_i(v) exp(i theta i)|<=1 for all theta and Parseval on theta imply sum_i |w_i(v)|^2<=1. Hence the original graded contractive reconstruction has Tr(Phi Phi*)<=T.

For each signed Fourier mode let e(x)=exp(i w x), g=Phi(e sampled), a=||g||_2^2/T and s=<e,g>/T. The exact rank-two formula of ATD-15 gives the normalized negative traces of |e><e|-|g><g| and its negative:

    d=sqrt((1+a)^2-4|s|^2),
    r_+=(d-(1-a))/2,
    r_-=(d+(1-a))/2.

Thus the low-mode repair cost is bounded by T/L times the sum of (b_k)_+ r_+ + (b_k)_- r_-. Charge the un-interpolated Fourier tail and alias directly, rather than using a difference of their interpolated versions. This construction does not require a positivity claim about the full infinite sampled matrix.

On the 1/128 grid, the initial graded reconstruction with quadratic endpoint panels yields:

| Maximum interior degree | Continuum smoothed repair upper |
|---:|---:|
| 3 | 0.002347793232 |
| 5 | 0.001493319246 |
| 7 | 0.001511297324 |
| 9 | 0.001513644341 |
| 11 | 0.001511803517 |

The best of these arms is degree five. This is an example where increasing the maximum interior degree alone is insufficient: the low-degree endpoint panels dominate the residual.

### Replacing the four low-order boundary cells

Retain centered degree eleven in the interior, with the necessary centered degree five, seven and nine transitions. Replace the first and last two quadratic cells by high-order one-sided Lagrange stencils that fit inside the same certified unpadded grid. The right stencils are reflections of the left. No assertion of contraction is made for the one-sided polynomials.

For each boundary cell and degree d, form its rational cardinal polynomials exactly. Their signs are constant on the open cell, and the Bernstein coefficients of the signed sum of their absolute values bound the local Lebesgue constant Lambda_j. This yields a global cap on normalized squared mode norm and integrated squared cardinal weights,

    cap=[(N-4)+2 Lambda_0^2+2 Lambda_1^2]/N >= 1.

For a half-cell coordinate u in [-1,1] write the local interpolation polynomial as sum_i (A_i+i B_i) u^i. Exact interval integrations give

    a_local = sum_(i,j same parity) (A_i A_j+B_i B_j)/(i+j+1),
    Re s_local = sum_(i even) A_i J_i(t)+sum_(i odd) B_i J_i(t),

where J_i is the sine or cosine average defined in ATD-17. The reflection symmetry cancels the imaginary parts of the two endpoint overlaps. Assemble the complete window moments before using the exact rank-two formula. For unevaluated modes the positive and negative residual costs are bounded respectively by cap and 1, via their rank-one decomposition. The same cap bounds Tr(Phi Phi*)/T.

Evaluate the residual through K'=4096 while retaining the K=8192 certified periodic sample matrix. For K'<k<=K use the capped residual bound; for k>K use the direct Fourier tail. Since cap>=1, cap times the single tail bound at K' covers both disjoint frequency ranges. The final repair budget is

    evaluated one-sided residual + cap T U_K'/L + alpha cap T + eta.

| Boundary degree | cap upper | Evaluated upper | Capped tail upper | Total repair upper |
|---:|---:|---:|---:|---:|
| 3 | 1.004918982 | 0.000261411497 | 0.000000727626 | 0.000262139124 |
| 5 | 1.019481518 | 0.000058997038 | 0.000000738170 | 0.000059735209 |
| 7 | 1.098321014 | 0.000043934390 | 0.000000795255 | 0.000044729646 |
| 9 | 1.584914535 | 0.000059906833 | 0.000001147580 | 0.000061054415 |
| 11 | 5.732689624 | 0.000136398223 | 0.000004150835 | 0.000140549064 |

All decimals are outward rounded independently. Degree seven at the boundary is best in this tested family. It gives

    Tr(Q^S_12)_- <= 4472964594192016225842883084/10^32
                 < 0.000044729646.

This is approximately 33.4 times below the initial best graded repair on the same smoothed kernel, with the same grid and periodic Gram certificate. Larger endpoint degrees have increased Lebesgue caps and empirically worse bounds. The earlier ATD-17 bound 0.009204097 is for a different kernel; it is not valid to label the ratio to that number as improvement of the original kernel's repair.

## 6. Reproduction and remaining work

Run these scripts from this directory with the pinned ATD-17 stencils.json present:

    node coefficients.cjs > /tmp/coefficients.json
    cmp /tmp/coefficients.json coefficients.json
    node smoother.cjs > /tmp/smoother.json
    cmp /tmp/smoother.json smoother.json
    node padding.cjs > /tmp/padding.json
    cmp /tmp/padding.json padding.json
    node positivity.cjs > /tmp/positivity.json
    cmp /tmp/positivity.json positivity.json
    node repair.cjs > /tmp/repair.json
    cmp /tmp/repair.json repair.json
    node boundary.cjs > /tmp/boundary.json
    cmp /tmp/boundary.json boundary.json
    node finite.cjs > /tmp/finite.json
    cmp /tmp/finite.json finite.json

All seven receipts were fetched and replayed byte-for-byte from commit b16517497246cbb9fae372835aa39ad7b17c3483, executing their entry functions in V8. The Node commands are for standalone reproduction; the replay did not independently launch the Node CLI. The 603,388 new counted assertions include inherited analytic interval sanity checks, exact polynomial/cardinal checks, event ordering, recurrence overlaps and per-mode structural checks. Cumulative ATD counted assertions: 1,895,650. These counts are not independent theorems. Remote source and receipt blob identities are in replay.json. GPU/QPU consumption: zero.

Design choices: R=201/16, K=8192, fixed interval scale 10^32, J=16/32 and 12 log terms, order-12 Euler-Maclaurin, four meshes, diagonal correction ladder, dyadic precisions and a boundary-degree sweep through eleven. The first smoother implementation hit a missing helper definition and was corrected before generating the receipt. The padded periodic route failed its strict positivity gate and was replaced by unpadded one-sided stencils; the failed controls are retained. The full smoothed arithmetic positivity margin tests at T=12 fail, so the finite repair bounds are based on correlated Fourier and alias tails. Applicable AGENTS.md paths returned 404.

The new smoother evaluator uses the ATD-13 arithmetic periodization, analytic remainder contracts and elementary identities stated here; the complete infinite-product, alias, interpolation and asymptotic arguments have not been independently reviewed or formalized in Lean. The enlarged prime enumeration still scales exponentially in T, and no asymptotic bound for the true negative trace is proved. ATD-19 should focus on replacing the per-prime per-mode Chebyshev accumulation with certified hierarchical or blocked Fourier synthesis, tightening the correlated tail and studying the repair estimates over a horizon ladder with a practical polynomial mesh. Improving finite-window certificates alone cannot establish the asymptotic criterion.
