# ATD-10: Certified spectral refinement and two-resolvent Xi product bounds

2026-12-14 | Exact outward arithmetic, arithmetic moment certificates, finite spectral reconstruction

Parent: a81d8e3a48927b212376c0a5bcdfce8202f01797 (ATD-09). This phase extends the complete count to height 64.5, encloses the first fourteen positive ordinates individually by a new phase-ratio moment method, and improves the full imaginary-axis Xi product error budget using two independent resolvent moments. All new arithmetic certificates use BigInt interval endpoints. The spectral count/refinement/product certificates rely on the published Platt–Trudgian finite RH verification through 3*10^12; that computation is not independently replayed here. No global RH assumption, independent global positivity proof, or new zero-free region is claimed.

## 1. A third smoothing width and sparse certified sampling

We use the full smoothed explicit-formula trace C_a from ATD-03, with a=1/32, L=4a=1/8, and h_a(z)=sinc^4(a z). The uniform time lattice is Delta=1/128, t=j Delta for j=0,...,1280 (horizon 10). The inverse Fourier transform spline is

    g(u)=(8/3)(4-6x^2+3x^3), x=16|u|<=1,
         (8/3)(2-x)^3,         1<=x<=2,
         0,                   otherwise.

It equals 4g_(a=1/8)(4u). Thus the earlier conservative derivative bound 32 scales to 512. In the real-space archimedean formula of ATD-08, the quotient of 2g(t)-g(v-t)-g(v+t) by v is bounded by 1024. The degree-80 expansion of w(v)=v exp(-v/2)/(1-exp(-2v)) has the same remainder 12/2^81 on [0,1], so integrated padding 12288/2^81 suffices. The spline knots and exterior trivial-zero expansion are rescaled exactly, with 2a=1/16 in the stable expression for h_a(i r) exp(-r t). All other constant/transcendental enclosures and polynomial integration routines are those proved and implemented in ATD-08/09. The factor g(log n+t) vanishes for t>=0 since log 2>L.

The sieve endpoint is the outward integer ceiling of exp(10+L), namely 24960. It enumerates 2827 prime powers. Instead of scanning every prime power at every lag, a prime power with enclosed log n in [l,u] contributes only at integer j satisfying j Delta in [l-L,u+L]. Endpoints are rounded outward by integer floor and ceiling. This is an exact support rule, not a prime approximation. The verifier checks overlap with a full interval sum at eight lags, including the endpoint; the support proof supplies correctness at the other lags. The number of candidate prime-power/lag visits drops from 3,621,387 to 81,556 (44.4-fold fewer visits, not a measured wall-clock speedup).

The fixed-point scale is 10^32. The 1281 full trace intervals have maximum width 1.035852189260e-20. The exact sample endpoints are in samples.json; no numerical zero ordinates are used. We do not add a new finite Toeplitz matrix test in this phase; the twenty certificates of ATD-08/09 remain intact.

### Verified-height moment tail

As in ATD-09, Platt and Trudgian (BLMS 2021) establish beta=1/2 for all 0<gamma<=H=3*10^12; conjugation supplies the negative ordinates. Their result also establishes simplicity in this range. Let mu_H be the finite positive measure with weights h_a(gamma) at these ordinates, counted with multiplicity. The arithmetic sampler itself does not require that theorem, but the positive-measure inference below does.

The classical Hadamard log-derivative identity at 2 gives

    sum_rho 1/(4+gamma^2) <= D(2)=xi'(2)/xi(2)<2.

Hence sum_(|gamma|>H) gamma^-4 <4/H^2. For all zeros, |Im z_rho|<1/2, where z_rho=(rho-1/2)/i, and |sin(a z_rho)|^4<=cosh(a/2)^4<2. On |t|<=10, |exp(i z_rho t)|<=exp(5)<150. The high-zero contribution to every sampled moment is bounded by

    8*a^-4*150/H^2 < 2*10^-16.

This inequality is also checked by integer cross multiplication. Widen the raw C intervals by that amount to enclose the Fourier moments of mu_H. It includes all possible off-line zeros above the verified height. No global RH premise enters the tail estimate.

## 2. Count filters on a finer circle

Let P=2*pi/Delta=256*pi, and for a band I=[c-d,c+d], theta=Delta(r-c). Reuse the positive polynomial

    K_(m,q)(theta)=|(1/m) sum_(l=0)^(m-1) exp(i l theta)|^(2q).

Its degree is q(m-1); its symmetric nonnegative coefficients are the convolution of 2q integer box vectors of length m divided by m^(2q). A sliding window computes each convolution in linear time in its length. The coefficient normalization is checked exactly.

Let E=int K dmu_H and E_cos=int cos(theta)K dmu_H. For I subset [0,65], 0<d<=1, w_min=h_a(c+d), w_max=h_a(c-d) are positive because 65<32*pi. When m Delta d/2<pi, the kernel on I is at least k_min=sinc(m Delta d/2)^(2q). Therefore

    count(I) <= E/(w_min*k_min).

The polynomial (cos(theta)-cos(Delta d))*K is nonpositive outside the repeated circle arcs and bounded above by gap=1-cos(Delta d) inside them. It supplies the lower bound

    count(I) >= [(E_cos-cos(Delta d)*E)/gap - A_alias]/w_max,

whenever the numerator is positive; use zero as the trivial lower bound otherwise. These are the ATD-09 moment inequalities, with a new uniform alias budget.

### Alias bound at the new lattice

For a noncentral translate of any interval J subset [-65,65] of length <=2, with center c+kP and k nonzero, each verified real zero in J+kP contributes at least 6/13 to D(2+i(c+kP)). The elementary bound from ATD-09,

    D(2+i t) <= 4.25+0.5 log(1+|t|/2),

follows from the digamma series and absolute Euler product at 2. Since 804<P<806, 1+|c+kP|/2<=440|k|, log(440)<7, and log|k|<=|k|, the count in each translate is at most 20+2|k|. Each translated ordinate has absolute value >=735|k|. Also aP=8*pi, so

    h_a(r+kP)=h_a(r) (r/(r+kP))^4

(with the continuous interpretation at r=0). Integral comparison of the sums of k^-4 and k^-3 gives

    sum_(k!=0) (20+2|k|)/|k|^4
       <= 2(20*4/3+2*3/2)<60.

Thus for a positive band I the explicit upper alias budget is

    A_alias=60*w_max*((c+d)/735)^4.

All aliases are covered. The upper count filter needs no subtraction, since the verified-height measure is positive. The same argument gives a useful uniform alias mass bound for any tile J of length <=2 within [-65,65]:

    A(J) <= 60*(32/735)^4 * min(1,(max_(r in J)|r|/32)^4).

This last version uses the elementary bound |sin(a r)|<=min(1,|a r|). It is used for phase refinement.

### Interval phase recurrence

To evaluate shifted trigonometric polynomials, first enclose cos(c Delta), sin(c Delta) with the outward degree-96/97 Taylor polynomials on [-4,4], padded by one fixed-point unit as in ATD-09. Let an integer complex midpoint approximate the unit complex number with component errors <=e/S, S=10^32. Repeated complex multiplication of this midpoint uses floor rounding of each real component. Its Euclidean error at step j obeys

    error_(j+1) <= (1+2e/S)*error_j+(2e+2)/S.

The code checks 4eN<S, N=1280, so (1+2e/S)^N<2. Starting at 1, the error at step j is at most 4j(e+1)/S. This gives independent outward real and imaginary intervals for each phase, without exponentially widening naive recursive interval products. Products with the already widened C moments are enclosed and summed with exact integer Fourier coefficients. Signed sine moments use conjugation symmetry of mu_H.

## 3. Complete count through 64.5

The eight singleton bands and the certified gaps through 43.75 are inherited from the pinned, replayed ATD-09 certificate. The new filter ladder uses q in {2,3,4,5,6} and time-degree targets 4,6,8,10 (m=floor((128T-1)/q)+1). The lower filter retains one extra lag. Coarse new proposals were informed by the earlier exploratory spectral campaign. No reference ordinate list enters the filters.

The six new singleton bands are:

| Closed band | Integer lower | Integer upper |
|---|---:|---:|
| [47.5,48.5] | 1 | 1 |
| [49.25,50.25] | 1 | 1 |
| [52.5,53.5] | 1 | 1 |
| [56,57] | 1 | 1 |
| [59,60] | 1 | 1 |
| [60.5,61.25] | 1 | 1 |

The 32 new gap tiles, of length <=1/2, all have upper integer count zero. They cover the complement of the six new bands between 43.75 and 64.5, including the previously unresolved [43.75,44] region. Closed gap intervals exclude zeros at shared boundaries. The verifier checks the ordered, contiguous coverage before accepting a new cutoff. In particular,

    N(64.5)=14

for positive ordinates, with multiplicity. No missing positive ordinate lies between the first fourteen below this cutoff. This result depends on the published finite-height verification and the arithmetic-moment certificates, not on an independent computation of zeta zeros by an argument-principle method.

## 4. Phase-ratio refinement of singleton bands

Here is a direct method to turn coarse integer counts into narrow ordinate enclosures, without diagonalizing a moment matrix. Suppose disjoint bands J_i contain exactly one real zero each and cover all positive ordinates through R, and their negatives supply the other known atoms. In this phase R=64.5. Fix a target band J_i=[l,u], midpoint c, radius d, and a kernel K. Write

    E=int K(Delta(r-c)) dmu_H,
    J=int sin(s Delta(r-c))*K(Delta(r-c)) dmu_H,

where s is an integer shift and the kernel degree plus s does not exceed 1280. These integrals are computable exactly from the interval moment data.

For each known atom other than the target (including all reflected negative atoms), enclose its contribution to E and J by evaluating h_a, K and sine on its certified band. The spline weight decreases with |r| throughout [-65,65], so its range follows from the endpoints. For K on a known other band, the denominator in

    K=[sin(m theta/2)/(m sin(theta/2))]^(2q)

is bounded away from zero; the absolute angular distance is less than pi since all known ordinate differences are <130<P/2. The numerator and sine multiplier receive interval bounds by evaluating the sine at an exact midpoint after reduction by 2*pi, then extending with the global Lipschitz constant 1. Intersect with the elementary range bounds and with

    K <= k_max(d_min)=min(1,[m sin(Delta*d_min/2)]^(-2q)),

valid for any circular distance at least d_min in [0,P/2]. For d_min=0 use one. Thus the sum of all known non-target contributions is enclosed separately in E_known,J_known.

A uniform bound for all unknown contributions follows from positive mass and alias accounting. The residual total mass is at most

    M_unknown=mu_H(R) - 2 sum_j inf_(r in J_j) h_a(r),

using the outward upper endpoint of the total trace moment C(0). Here mu_H(R) denotes total mass on the real line, not a frequency cutoff. Choose d0=min(10,R-|c|)>d. Every central ordinate in [c-d0,c+d0] is already known. For unknown ordinates with circular distance at least d0, their total kernel contribution is <=M_unknown*k_max(d0). For the remaining ones, they must lie in noncentral alias arcs. Tile [c-d0,c+d0] into closed intervals of length <=2 (central tile centered at c, other tiles extending outward); use A(J) above and the maximum K bound for each tile. Summing the tile bounds covers every such alias, even if some boundary is counted twice. The unknown contribution to E is nonnegative and at most

    epsilon=min(M_unknown, M_unknown*k_max(d0)
                            + sum_tiles A(tile)*k_max(tile_distance)),

and the absolute unknown contribution to J is also at most epsilon. All terms are rounded outward.

Subtract the known contributions from the moment intervals, leaving E*,J*. The single target atom has strictly positive kernel-weight E_i whenever the lower bound below is positive, with

    E_i in [max(E*_lo-epsilon, inf_J_i h_a * k_min(d)), E*_hi],
    J_i in [J*_lo-epsilon, J*_hi+epsilon],
    J_i/E_i = sin(s Delta (gamma_i-c)).

This gives a rigorously enclosed sine of the target's displacement, independent of its unknown multiplicity weight (here the band has count one). A kernel yielding a nonpositive denominator lower bound is skipped. Intersect the sine intervals across kernels for a fixed shift. When s Delta d<=1, sine is strictly increasing on the whole target band; outward interval bisection in the original frequency coordinate gives a new enclosing band. In the bisection, only discard a region if an upper sine endpoint is strictly below the target lower endpoint or a lower endpoint is strictly above the target upper endpoint. Exact integer endpoints and a 10^-10 stopping width are used for each inversion search, not as a claimed final root width. Intersect the resulting brackets across shifts.

This is a general positive-moment refinement principle. It retains the phase, accounts for all the known atom contributions, and quantifies the remaining unknown spectral mass. It avoids interpreting finite quadrature nodes or their multiplicities as exact eigenvalues. The external finite-height theorem and the previous integer count certificate are required for the positive measure and singleton hypothesis.

### Campaign

Run three synchronous passes, taking all non-target bands from the previous pass to avoid circular reliance on simultaneous updates. Try shifts s=128,256,384,512 whenever s Delta d<=1, with q=2,3,4,6 and m=floor((1280-s)/q)+1. The receipt records the per-pass residual mass bound, all accepted shift brackets and their best single-filter diagnostics, plus the final exact intervals. The residual weighted mass upper bound falls from 0.670761 (coarse bands) to 0.345917 before the third pass. Every interval shrinks. The third pass shows diminishing returns; finite bandwidth and the conservative alias bound remain limiting factors.

Outward-rounded displays of the final brackets:

| Index | Lower ordinate | Upper ordinate |
|---:|---:|---:|
| 1 | 14.134718783 | 14.134731504 |
| 2 | 21.022014469 | 21.022064902 |
| 3 | 25.010804915 | 25.010910784 |
| 4 | 30.424744694 | 30.425006434 |
| 5 | 32.934901924 | 32.935222299 |
| 6 | 37.585975932 | 37.586381843 |
| 7 | 40.918471550 | 40.918962708 |
| 8 | 43.326790687 | 43.327359899 |
| 9 | 48.004755803 | 48.005546787 |
| 10 | 49.773382607 | 49.774289889 |
| 11 | 52.969739884 | 52.970919412 |
| 12 | 56.445408236 | 56.447081427 |
| 13 | 59.345568388 | 59.348489148 |
| 14 | 60.829244961 | 60.834325805 |

The exact first width is <1.273e-5 and the largest width is <0.005081. The two previously almost invisible early modes are recovered by reducing the smoothing width. None of these is an independent new verification that a low zero lies on the critical line; that is an external input to the positive measure. No decimal reference ordinates or eigenvectors enter the refinement.

## 5. Two-resolvent tail bound for the full Xi product

ATD-09 used one value D(2) to control the omitted product. We now use D(2) and D(3) to constrain a second positive resolvent moment.

### Accurate Dirichlet tail enclosures

At sigma=2,3 the logarithmic derivative of xi is

    D(s)=1/s+1/(s-1)-(log pi)/2+psi(s/2)/2+zeta'(s)/zeta(s).

Use zeta(2)=pi^2/6, psi(1)=-EulerGamma, and psi(3/2)=2-EulerGamma-2log 2. For zeta(3) and -zeta'(s) evaluate the Dirichlet series through n=2048. For either f(x)=x^-s or log(x)x^-s on x>=2048, f is positive, decreasing and convex, with f' tending to zero. The infinite trapezoidal error gives

    sum_(n>N) f(n) in
      [ integral_N^infty f - f(N)/2,
        integral_N^infty f - f(N)/2 - f'(N)/8 ].

Indeed on each unit interval the trapezoid minus integral equals the integral of f'' times (x-n)(n+1-x)/2, which is between zero and f''/8. Sum the error and integrate f''. The integrals and endpoint derivatives here have elementary formulas. Outward BigInt arithmetic yields the displayed intervals

    0.0690662314879 < D(2) < 0.0690662316141,
    0.1143906952395 < D(3) < 0.1143906952398.

### Resolve possible off-line high zeros

For x=sigma-1/2 in {3/2,5/2}, compare D(sigma)/(2x) with the real-ordinate proxy

    S_(x^2)=sum_(gamma>0) 1/(gamma^2+x^2).

For beta=1/2 they agree term by term after pairing positive and negative ordinates. For high zeros write d=beta-1/2, |d|<1/2. At each fixed positive ordinate, d and -d occur with equal multiplicities. The linear factor -d/x times 1/(gamma^2+x^2) cancels. The remaining individual difference is bounded by

    (1+1/(2x))*(x+1/4)/gamma^4 <4/gamma^4.

Only |gamma|>H can contribute such a discrepancy, so the total is <16/H^2. We pad both D(sigma)/(2x) proxies by 10^-22, which safely exceeds this bound. This use of the verified height is explicit; no global RH assumption is made.

Set A=9/4, B=25/4. For a complete low cutoff R, subtract the known contributions from these two moments, using the individually refined intervals. Define t=1/(gamma^2+A) for gamma>R and

    P_R=sum t,
    Q_R=sum t^2/(1+4t).

Since S_A-S_B=4 sum 1/[(gamma^2+A)(gamma^2+B)], both P_R and Q_R have rigorous intervals from D(2),D(3) and the low roots. If t_max=1/(R^2+A), the true second moment Z_R=sum t^2 satisfies

    Q_R <= Z_R <= (1+4t_max)*Q_R.

Both bounds use positivity of the real-ordinate proxy, which is valid even when a high ordinate corresponds to an off-line zero.

### Product estimate

For real y and |y|<R/2,

    log(1+y^2/gamma^2)
       = log(1+(y^2-A)t)-log(1-A t)
       = y^2 t + (A y^2-y^4/2)t^2 + error.

By the absolutely convergent logarithm series, the absolute sum of third and higher terms is bounded by

    t_max Z_R * [
        |y^2-A|^3/(3(1-|y^2-A|t_max))
        + A^3/(3(1-A t_max))
    ].

The code checks positive denominators. This bounds the full real-ordinate tail with two moment constraints, rather than the single coarse coefficient range of ATD-09.

For a genuinely complex high z_rho=gamma-i d, its real log factor differs from the proxy log(1+y^2/gamma^2) by at most (y^2+2y^4)/gamma^4. To see this, use |Re(1/z_rho^2)-1/gamma^2|<=3d^2/gamma^4, and bound both log-series remainders beyond the linear term by |y^2/z_rho^2|^2 or (y^2/gamma^2)^2 when |y^2/z_rho^2|<1/2. The high-ordinate sum is then <=4(y^2+2y^4)/H^2. Add that explicit outward padding to the final log. This accounts for the possible off-line spectrum above H.

The paired even Hadamard product of Xi is normalized by Xi(0). Symmetry and convergence of the squared-inverse zero sum identify the real log of Xi(iy)/Xi(0) with the sum of the real log factors. The low roots are real by the verified height theorem and enclosed by Section 4. The resulting product bounds are valid for the full Xi ratio on the imaginary axis.

### Results

At each of the fourteen initial band right endpoints (the final cutoff is increased to 64.5), the complete low-root set is known. Evaluate all admissible y=1,5,10,20 and intersect the rigorous full-log enclosures across the ladder. The receipt stores the resolvent budgets, second-order coefficients, explicit third-order remainder and off-axis padding, together with the complete product ladder. Final outward displays:

| y | log(Xi(iy)/Xi(0)) | Xi(iy)/Xi(0) |
|---:|---|---|
| 1 | [0.0230863692, 0.0230865263] | [1.0233549221, 1.0233550828] |
| 5 | [0.5666944501, 0.5667045111] | [1.7624316064, 1.7624493384] |
| 10 | [2.1605938349, 2.1607316111] | [8.6762884119, 8.6774838800] |
| 20 | [7.6263663346, 7.6328084346] | [2051.5816979938, 2064.8408548338] |

The full log interval widths are about 1.57e-7, 1.01e-5, 1.38e-4, and 6.44e-3 respectively. Relative to ATD-09's exact common log intervals, these are approximately 390-, 639-, 638-, and 159-fold reductions. The improvement combines the finer low-root brackets, the longer complete cutoff and the second resolvent moment, so it is not a controlled attribution to just one change.

The result concerns finite imaginary-axis value enclosures; it does not certify locally uniform convergence of real-rooted entire approximants or yield a global positivity bound.

## 6. Reproduction and scope

From this directory, with Node.js and the earlier ATD-09 receipt present:

    node sample.cjs > /tmp/atd10-samples.json
    cmp /tmp/atd10-samples.json samples.json
    node counts.cjs > /tmp/atd10-counts.json
    cmp /tmp/atd10-counts.json counts.json
    node refine.cjs > /tmp/atd10-refinement.json
    cmp /tmp/atd10-refinement.json refinement.json
    node product.cjs > /tmp/atd10-products.json
    cmp /tmp/atd10-products.json products.json

The source and receipts execute 1310 sampler, 252 count, 6302 phase-refinement and 72 product assertions (7936 total). The support pruning is exact. All certification arithmetic uses integer intervals; small loop bounds and exact dyadic proposal indices use Number. Earlier finite Toeplitz positivity certificates are unchanged. The two initial source construction attempts for counts/product failed at JavaScript parse time and were repaired before committing those scripts; no certificate was produced by the failing attempts.

No GPU, QPU, paid compute, reference zero list in the certification pipeline, Lean kernel replay, external finite-height re-verification, or independent audit of the interval code. The selected dyadic width, mesh, proposed bands and finite filter ladder are exploratory design choices. Phase refinement uses the known completeness of the low bands and conservative all-alias bounds. The product proof uses classical analytic number theory and the elementary estimates above.

## 7. Next research gate

The count and phase-refinement machinery can be moved to higher bands by decreasing the dyadic width and refining the mesh. The increasing arithmetic sample cost and the finite-height moment-tail cost must be tracked; a smaller width increases the latter as a^-4. The last phase pass is already alias-limited on many bands. A finer lattice or a rigorously controlled nonperiodic localization method may improve the resolution. Additional resolvent moments can bound higher product Taylor coefficients, provided their interval subtraction errors are controlled.

A useful next task is to separate these effective finite spectral certificates from the global arithmetic tensor geometry problem: ask whether a marked cyclic tensor construction gives the full signed trace or independently bounds its negativity/repair budget for arbitrarily long observation windows. The current certificates depend on a positive truncated measure from an established finite RH verification. They do not extend that verification or supply the missing global geometric mechanism. Two-point GUE statistics and an absolute-shtuka comparison remain separate gates.

## References

- D. J. Platt, T. S. Trudgian, The Riemann hypothesis is true up to 3*10^12, Bull. London Math. Soc. 53 (2021), 792–797. https://doi.org/10.1112/blms.12460 ; https://arxiv.org/abs/2004.09765
- Classical Guinand–Weil explicit formula and paired Hadamard product, as cited in ATD-03/04/06/08/09.
- ATD-08/09, pinned parent repository, for the outward interval sampler, finite-height moment tail, trigonometric count filters and single-resolvent product bounds.
