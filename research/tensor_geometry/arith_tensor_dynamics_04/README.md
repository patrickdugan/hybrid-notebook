# ATD-04: Exact damping frontier and semilocal prime-cutoff obstruction

2026-12-14 | Classical explicit-formula mathematics, CPU numerical controls

Parent ATD-03: de91a577ac6925ddc0dcc38e06a07c135170124c. We construct positive arithmetic Hilbert kernels in the zero-free half-plane, identify their exact damping frontier, and quantify a direct prime-cutoff obstruction. The classical Lagarias logarithmic-derivative positivity criterion is the closest antecedent. These are reformulations and elementary consequences of existing analytic number theory; priority for the particular formulation is unassessed. No RH proof, stronger zero-free region, actual Sonin compression, or comparison functor to absolute shtukas is claimed.

## 1. An exact damping frontier

Fix the probability spline g=b_a^{*4}, b_a=(2a)^(-1) 1_[-a,a], L=4a, and h(z)=sinc^4(a z), as in ATD-03. Write d_rho=Re rho-1/2, gamma_rho=Im rho, delta=sup_rho d_rho in [0,1/2], with zeros counted with multiplicity. For c>=0 define

    w_rho=c-d_rho,
    K_c(t)=sum_rho integral_R g(u)
              exp(-w_rho |t-u|) exp(i gamma_rho(t-u)) du.

Damping precedes smoothing. This is a different construction from multiplying the ATD-03 kernel C_a(t) by exp(-c|t|).

On any compact t interval the function v -> g(t-v) exp(-w_rho |v|) has bounded support, uniformly bounded piecewise integrated second derivative and bounded first-derivative jump at zero, since |w_rho|<=c+1/2. Integrate by parts twice retaining the jump. Its Fourier transform is O((1+|gamma_rho|)^(-2)), uniformly in that interval. The standard zero counting bound N(T)=O(T log(2+T)) proves absolute locally uniform convergence after the individual integrations. Conjugation makes K real; replacing gamma by -gamma makes it even. At c=0 use finite symmetric truncations and replace rho by 1-conj(rho) on the negative-v half of the integral; symmetry changes exp(d_rho |v|) to exp(d_rho v). Taking the locally uniform limit gives K_0=C_a.

**Theorem 1.** For every fixed a>0,

    K_c positive definite on R  <=>  c>=delta,
    limsup_(t->infty) log^+|K_c(t)|/t=max(0,delta-c).

Proof of sufficiency: for c>=delta, w_rho>=0. For w>0 the Cauchy probability measure

    dnu_(gamma,w)(r) = (1/pi) w/[(r-gamma)^2+w^2] dr

has characteristic function exp(-w|t|)exp(i gamma t); for w=0 use a point mass at gamma. Convolution by g multiplies the spectral measure by h(r)>=0. Each summand is positive definite. Its mass equals its value at zero, so the convergence estimate shows that the masses are summable. Hence

    mu_c = h(r) sum_rho nu_(gamma_rho,w_rho),
    K_c(t)=integral exp(i r t) dmu_c(r).

This is a finite positive measure. The cyclic Hilbert space L^2(mu_c) with vector 1 and strongly continuous unitary translations U(t)f(r)=exp(i r t)f(r) realizes the kernel. Cyclicity follows from Fourier uniqueness of finite measures and Cauchy-Schwarz. This is a vector state, not a trace-class multiplication operator on unweighted L^2(R). Endpoint c=delta permits atomic contributions from widths equal to zero.

Proof of necessity and growth: for t>L, t-u>0 and evenness of g gives

    K_c(t)=sum_rho h(gamma_rho+i w_rho)
                      exp((-w_rho+i gamma_rho)t).

The weights are absolutely summable by fourth-power decay in a horizontal strip, giving the upper growth bound. If c<delta and ell=limsup log^+|K_c(t)|/t<delta-c, the one-sided Laplace transform from L to infinity is holomorphic for Re s>ell. Initially for Re s>delta-c it equals

    sum_rho h(gamma_rho+i w_rho)
         exp(-(s+w_rho-i gamma_rho)L)/(s+w_rho-i gamma_rho).

The right side is meromorphic on C by normal convergence away from its discrete poles (terms O(|gamma|^-5) on compacts). Choose a rho with d_rho-c>ell. The residue at s=d_rho-c+i gamma_rho is its multiplicity times h(gamma_rho+i w_rho), nonzero since h has only real zeros and w_rho<0. This contradicts holomorphy. No rightmost zero need exist. A positive-definite function obeys |K_c(t)|<=K_c(0), so cannot have this positive exponential rate. For c>=delta the rate is zero by boundedness. This proves both claims.

In particular c=1/2 is unconditionally permitted. RH is exactly the assertion that the frontier reaches c=0. For c>delta the measure is absolutely continuous, and the exterior-support expansion implies exponential decay at least exp(-(c-delta)t).

## 2. Completed xi-function and the residue defect

For c>delta and sigma=1/2+c the classical centered Hadamard product yields

    D(r)=Re[xi'(sigma+i r)/xi(sigma+i r)]
         = sum_rho w_rho/[(r-gamma_rho)^2+w_rho^2].

Indeed xi(1/2+z) is even of order one; pair zeros about its center to obtain product factors 1-z^2/(rho-1/2)^2. The exponential linear factor vanishes by evenness (a centered zero, if present, can be treated separately). Logarithmically differentiate and take real parts; the individual real parts are absolutely summable at any fixed r off the poles. This is the standard identity behind Lagarias's criterion. In the safe region,

    dmu_c(r) = h(r) D(r) dr/pi.

For sigma>1 it is computable without any list of zeros using

    D(r)=Re[1/s+1/(s-1)-(log pi)/2+psi(s/2)/2]
           -sum_(n>=2) Lambda(n)n^(-sigma) cos(r log n),
    s=sigma+i r.

The positive measure follows from the Hadamard identity and the known zero-free half-plane. The classical equivalence RH <=> Re xi'/xi>0 on Re s>1/2 is due to Lagarias; this compact-spline family gives a time-domain version, with an endpoint and a quantitative defect analysis.

At a vertical line c>=0 that contains no zeros, define J_c as the Fourier transform of the signed finite measure h(r) Re[xi'/xi]/pi. Negative widths in the log derivative give MINUS Cauchy measures with positive width -w, whose time functions are -exp(w|v|) exp(i gamma v). Positive widths agree with K_c. The total variation is finite by the mass estimate of Section 1 applied to widths |w|. Consequently the exact difference is

    K_c(t)-J_c(t)
       = 2 sum_(rho:d_rho>c) integral g(u)
           cosh((d_rho-c)(t-u)) exp(i gamma_rho(t-u)) du.

The sum converges absolutely locally uniformly after smoothing. This correction explains why naively continuing a real-line log-derivative density into the strip can lose the off-line obstruction. Moving a spectral construction toward c=0 must account for these residues.

## 3. An arithmetic trace formula for the family

Let phi(v)=exp(-c|v|)[g(v-t)+g(v+t)]/2 for t>=0 and g0=g(t). Its Fourier transform is even, entire, O((1+|Re z|)^-2) in bounded strips, by piecewise C^2 integration by parts with the derivative jump. Finite symmetric sums and then convergence as above identify K_c(t) with the sum of Fourier(phi)((rho-1/2)/i) over nontrivial zeros.

The Guinand-Weil explicit formula gives

    K_c(t)=P_c(t)+A_c(t)-S_c(t),
    P_c(t)=integral_R phi(v)[exp(v/2)+exp(-v/2)] dv,
    S_c(t)=sum_(n>=2) Lambda(n)n^(-1/2-c)[g(log n-t)+g(log n+t)],
    A_c(t)=(-gamma_E-log pi)g0
        + integral_0^infty [2e^(-2v)g0-2e^(-v/2)phi(v)]
                             /(1-e^(-2v)) dv
      = (psi(1/4)-log pi)g0
        + integral_0^infty 2e^(-v/2)[g0-phi(v)]/(1-e^(-2v)) dv.

The archimedean formulas follow by Fourier inversion of the digamma integral representation, as in ATD-03. The cusp does not prevent Fubini: the integral of |Fourier(phi)(r)| min(1,u(1+|r|)) is O(u log(2/u)) as u->0 and division by 1-e^-u is integrable there. Exponential decay controls the other endpoint. The two integrands tend to (c-3/2)g0 and c*g0 respectively. Prime support n<=exp(t+L) is independent of c.

For t>L expand the gamma term geometrically and cancel the decaying pole half against the k=0 term. This gives

    K_c(t)=h(i(c-1/2)) exp((1/2-c)t)
          -sum_n Lambda(n)n^(-1/2-c)g(log n-t)
          -sum_(k>=1) h(i(c+2k+1/2)) exp(-(c+2k+1/2)t).

After retaining k=1,...,M the remaining positive correction is bounded by

    exp(-(c+2M+5/2)(t-L))/(1-exp(-2(t-L))),

using h(i r)<=exp(r L). This is a classical arithmetic trace identity, still without a placed-tensor construction of the trace.

## 4. Positive finite Euler-product approximants

For sigma>1 and integer N>=3 let D_N truncate the prime-power sum in D at n<=N. Put

    B_N=N^(1-sigma)[log N/(sigma-1)+1/(sigma-1)^2].

Since Lambda(n)<=log n and log x*x^(-sigma) decreases for x>=N, an integral bounds |D_N-D|<=B_N uniformly in r. Since D>=0,

    dmu_(c,N)^+ = h(r)[D_N(r)+B_N] dr/pi >=0.

Its Fourier kernel is positive definite and the error measure mu_(c,N)^+-mu_c is positive with mass <=4g(0) B_N, by integral h(r) dr=2pi*g(0). In particular

    sup_t |K_(c,N)^+(t)-K_c(t)| <= 4g(0) B_N.

Only finitely many prime-power coefficients enter; the gamma density remains a continuous function and is retained exactly. The additive density offset changes the kernel by exactly 2B_N g(t). The unshifted density with prime terms truncated agrees exactly with the full time kernel for |t|+L<log N, by compact support. No numerical quadrature is required for the analytic bound.

For sigma<=1 the absolute Dirichlet-tail bound is unavailable. This certificate does not reach the critical line.

## 5. Sharp obstruction to simply dropping omitted primes

Fix c>=0, b in (-L,L), x=e^t. Let O_(c,b)(t) be the omitted mass of the prime sum when retaining n<=exp(t+b), for t>L. Then

    lim_(t->infty) exp(-(1/2-c)t) O_(c,b)(t)
         = integral_b^L exp((1/2-c)u) g(u) du >0.

Proof: the PNT psi(x)=sum_(n<=x) Lambda(n)~x implies weak convergence of x^-1 sum_n Lambda(n) delta_(n/x) to Lebesgue measure on each compact positive interval. Apply this to y^(-1/2-c)g(log y) 1_(y>exp b) supported in [exp(-L),exp L]. The single jump has limiting measure zero. Substitute y=exp u.

The same limit holds for a cutoff on base primes p<=exp(t+b) instead of n=p^m. Indeed the weighted contribution of all higher powers m>=2 in the window is O(poly(t) exp(-ct)): the sum of their log p weights up to exp(t+L) is O(poly(t) exp(t/2)). After normalization their contribution vanishes. For a cutoff p<=exp(kappa*t) with fixed kappa<1, eventually all first powers in the window are omitted, so the normalized limit is the entire integral h(i(c-1/2)). Fixed finite prime cutoffs are included.

At c=0 both types of cutoff therefore have error with exact growth exponent 1/2. They cannot meet the ATD-03 trace-defect target exp(eta*t) with eta<1/2. At 0<=c<1/2 the exponent is 1/2-c, and at c=1/2 the error tends to a positive constant. At c>1/2 this omitted weight decays.

This is a theorem about the direct truncation of the prime sum with all other explicit-formula terms held fixed. It is not a computational complexity lower bound, nor an obstruction to every semilocal adelic geometry. A genuine geometric compression could account for the omitted mass in other ways. A shrinking-window estimate with b approaching L is also outside this proof. The semilocal Sonin-space and prolate operators in Connes–Consani–Moscovici have additional projections and regularizations; their stability theorem does not establish the uniform defect needed here.

## 6. Reproducibility and results

    node verify.cjs > replay.json
    cmp replay.json receipt.json

The verifier fixes a=1/8 and runs 317 numerical or structural assertions. It cross-checks two real-space gamma integral formulas and the exterior-support expansion, recovers four ATD-03 values, tests sampled 2x2 bounds in the safe regime, and independently integrates the finite Euler-product density at sigma=2 with N=4096. The digamma function uses recurrence and an asymptotic Bernoulli expansion. The first frequency cross-check at radius 256 exceeded its 3e-5 tolerance (4.10435e-5 discrepancy); doubling the radius to 512 reduced the maximum discrepancy to 5.88996e-6. Radius 256 remains as a refinement control. The change is a numerical convergence repair, not a proof of certified quadrature error.

At sigma=2, B_N=0.00227484525555 and the rigorous uniform positive-offset error bound is 0.0242650160592, before any numerical evaluation. The sampled minimum of the raw D_N density is 0.0688722451; only the analytic offset guarantee is global.

The prime omission experiment runs at t=6,8,10,12 for n and p cutoffs exp(t+0.1) and base-prime cutoff exp(0.8t). At c=0,t=12 the normalized base-prime omission is 0.27575949 versus PNT limit 0.27589138, and for exp(0.8t) it is 1.00072024 versus limit 1.00260722. Finite numerical agreement is diagnostic. A separate synthetic symmetric quartet with gamma=14, displacement 0.2 has K_c(71.8078) about 262.54, 0.19991, 0.000152 for c=0.1,0.2,0.3 respectively, testing the frontier on a toy spectrum only.

Floating point, adaptive quadrature, digamma truncation and Fourier-frequency tails are not interval-certified. The Euler-product and trivial-zero tail bounds in the proofs are independent analytic estimates. No GPU, QPU, Lean or Colab used.

## 7. Next gate

Implement a finite-section compression of an actual semilocal scaling operator, with the prime, gamma and pole contributions kept in one trace contract. Compare the smoothed traces and spectral masses against K_c. Identify a uniform error bound in t independent of the place/spectral cutoff, including the residue correction above. Existing semilocal trace formulas are asymptotic at fixed test function; taking a growing translation parameter requires an additional estimate. Finite-window accuracy is not an all-time estimate. The precise frontier remains unknown, and separate two-point information is needed for random-matrix universality.

## References

- J. C. Lagarias, On a positivity property of the Riemann xi-function (1999), preprint https://websites.umich.edu/~lagarias/doc/positivity.pdf .
- A. Connes and C. Consani, Weil positivity and Trace formula, the archimedean place, Selecta Math. 27 (2021), https://arxiv.org/abs/2006.13771 .
- A. Connes, C. Consani, H. Moscovici, Zeta zeros and prolate wave operators: Semilocal adelic operators, Ann. Funct. Anal. 15 (2024), https://arxiv.org/abs/2310.18423 .
- A. Chirre and F. Goncalves, Bounding the log-derivative of the zeta-function, Math. Z. 300 (2022), Proposition 5, https://doi.org/10.1007/s00209-021-02820-9 .
- ATD-01/02/03 in this repository; spline and explicit-formula normalizations from ATD-03.
