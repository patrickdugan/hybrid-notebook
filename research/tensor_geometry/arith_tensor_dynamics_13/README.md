# ATD-13: Periodic spectral transport and cancellation-aware positive repair

2026-12-14 | Direct arithmetic-input trace-class construction; exact interval certificates

Parent: bb391a050684e36bfb48bd2da066e6579d884f48 (ATD-12). We replace absolute integration of the translated smoothing tensors by a periodic Fourier representation that combines the signed prime transport with the positive archimedean background before charging for repair. A boundary compensation makes the periodic prime discrepancy a derivative of the odd renormalized primitive; its atom lies outside the observable convolution window. Parseval and subtraction of the already evaluated Fourier energy then control the unevaluated tail. An additional invisible boundary mass supplies a small convex optimization problem.

For T=12 the certified upper bound on minimum positive trace repair falls from 5872.15682 in ATD-12 to 49.32349, an improvement of about 119-fold. These numbers are upper bounds on the same repair, not measurements of negative eigenvalues or the actual correction norm. The new construction and all numerical certificates use no zero list, global RH, or published finite-height verification. The asymptotic identification of the growth exponent uses the spectral theorems of ATD-11/12. No independent all-time subexponential bound, new zero-free region, or priority claim for classical Fourier, Parseval, or circulant compression methods is made.

## 1. Setup inherited from ATD-12

Fix a,b>0, the uniform probability density b_a on [-a,a], f=b_a*b_a, and

    F(x)=exp(b/4) f(x)-exp(-b/4) f(x-b),
    G=F*F^vee,
    ell=b+4a,
    H(r)=|Fhat(r)|^2=sinc^4(a r)[2 cosh(b/2)-2 cos(b r)].

The real G is even and supported in [-ell,ell], with zero endpoint values. The pole-free explicit-formula operator Q_T on L^2([0,T]) has kernel B(x-y). ATD-12 proves

    B=P-G*nu0,
    P_hat(r)=H(r) p(r),
    p(r)=Re psi(5/4+i r/2)-psi(5/4)>=0,
    nu0=pi_log-exp(|u|/2) du-2c0 delta_0,

where pi_log puts mass log(p)/p^(m/2) at both +/-m log(p), and

    kappa=log pi-psi(1/4),
    c0=2-kappa/2,
    d0(u)=sum_(log n<=u) Lambda(n)/sqrt(n)-2 exp(u/2)+kappa/2, u>0,
    E(u)=int_0^u d0(v)dv.

Extend d0 oddly, with one-sided values at jumps, and E evenly. Distributionally E'=d0 and d0'=nu0. All these objects are specified by arithmetic and elementary analytic functions. In particular P is positive definite by its digamma shift-energy integral.

Write A(T)=Tr(Q_T)_-, the minimum trace of a positive correction established in ATD-11. The preceding phase charged the full trace norm of D_T, the operator with kernel (G*nu0)(x-y), using absolute norms of each translate and its first or second derivative. We seek a smaller correction by retaining the phase correlation between the translates and P.

## 2. A compensated periodic prime measure

Let R>=T+ell and L=2R. Work on the circle R/LZ with frequencies omega_k=2 pi k/L. Denote the projection of a point onto this circle by [u]. Define the finite periodic signed measure

    nu_R = pushforward(nu0 restricted to (-R,R))
           -2 d0(R-) delta_[R].

Equivalently nu_R is the distributional derivative of d0 periodically extended from (-R,R). Indeed its interior derivative is nu0, and its one additional jump at the identified endpoints is d0(-R+)-d0(R-)=-2d0(R-). Thus its total mass is zero. The periodically extended even E is continuous at the endpoint identification and has derivative d0, so nu_R is also its second distributional derivative. If a prime lies exactly at an endpoint, the excluded atom has no effect on the convolution identity below; use the indicated one-sided value. No such coincidence occurs in the numerical horizons.

Let G_per(t)=sum_j G(t+jL). For |t|<=T and |u|<R, every noncentral term has |t-u+jL|>=R-T>=ell for j!=0, and vanishes. The boundary atom at [R] also has G_per(t-R)=0 throughout this window. The restriction omits only atoms or continuous values where the original convolution vanishes. Consequently

    (G_per*nu_R)(t)=(G*nu0)(t), |t|<=T.

This is an exact equality on the compression interval, not a periodic approximation of the prime input. The extra compensating atom is invisible there. The same holds after adding any real mass q delta_[R]. Such a mass changes the periodic extension but leaves D_T unchanged.

With the unnormalized Fourier transform of a finite circle measure,

    v_k=int exp(-i omega_k u) dnu_R(u),

evenness makes v_k real and v_-k=v_k. Since G is an autocorrelation, its transform is H>=0 on the real axis. The exact kernel expansion is

    (G*nu0)(t)=(1/L) sum_(k in Z) H(omega_k) v_k exp(i omega_k t),
    |t|<=T.

The coefficients are absolutely summable: v_k is bounded by finite total variation and H(omega_k)=O(|k|^-4) for fixed R. For e_k(x)=exp(i omega_k x) on [0,T], each positive rank-one operator |e_k><e_k| has trace T. This gives a trace-norm convergent operator identity. Compression does not preserve orthogonality of these circle modes; the trace norm bound uses their rank-one norms, so no orthogonality in L^2([0,T]) is assumed.

For the selected numerical periods R=T+ell, write W_R=sum_(log n<R) Lambda(n)/sqrt(n). All prime events are strictly separated from R. Direct integration of the exponential density yields

    v_k=2 sum_(log n<R) Lambda(n)/sqrt(n) cos(omega_k log n)
         -(exp(R/2)(-1)^k-1)/(1/4+omega_k^2)
         -2c0-2d0(R-)(-1)^k.

The k=0 expression vanishes by the mass identity. Adding q delta_[R] replaces v_k by v_k+q(-1)^k for all integers k, including zero. This formula supplies the spectral transport coefficients directly from finitely many primes.

## 3. Periodic background and a certified repair theorem

The archimedean factor has the absolutely convergent positive series for each real r

    p(r)=2 sum_(j>=0) r^2/[r_j(r_j^2+r^2)],
    r_j=2j+5/2.

It follows from the digamma integral in ATD-12 by expanding alpha(v)=sum_j exp(-r_j v) and integrating 2(1-cos(rv)). In particular p(r)>=0 and p(0)=0.

Let P_per(t)=sum_(j in Z) P(t+jL). Its circle Fourier series has coefficients H(omega_k)p(omega_k)/L, which are nonnegative and absolutely summable. To see the latter, the series for p has growth O(1+log(1+|r|)) by splitting at r_j near |r|. The integral defining P and the compact support of G also give exponential decay outside [-ell,ell]. Thus both periodization and the Fourier coefficient identity are justified. P_per is a positive-definite circle kernel.

The periodization differs from P on the target window. We control this difference explicitly. For t>ell, the shift-energy formula gives

    P(t)=sum_(j>=0) c_j exp(-r_j t),
    c_j=-H(i r_j)=h(i r_j)[2 cosh(b r_j)-2 cosh(b/2)]>=0.

Here h(z)=sinc^4(a z). The probability support bound h(i r)<=exp(4a r) and exp(-b r)<=2 cosh(b/2) imply c_j<=exp(ell r_j). Therefore on |t|<=T,

    P_per(t)-P(t)
       =2 sum_(j>=0) c_j exp(-r_j L)/(1-exp(-r_j L)) cosh(r_j t).

The operator on [0,T] with kernel cosh(r(x-y)) is the sum of two rank-one operators with coefficient 1/2. Its trace norm is at most ||exp(r x)||_2 ||exp(-r x)||_2=sinh(rT)/r. It follows by summing their trace norms that, with g=L-T-ell>0,

    ||Alias_T||_1 <= eta(T,R)
      := exp(-r_0 g)/
         [r_0(1-exp(-r_0 L))(1-exp(-2g))],
    r_0=5/2.

The numerator and denominator result from the geometric series and the bounds 2 sinh(r_j T)<=exp(r_j T), r_j>=r_0. This is independent of RH. For R=T+ell, g=R.

**Theorem (periodic positive repair).** For every R>=T+ell and q in R,

    A(T) <= T/L sum_(k in Z) H(omega_k)
                 max(v_k+q(-1)^k-p(omega_k),0)
              + eta(T,R).

Also

    ||D_T||_1 <= T/L sum_(k in Z) H(omega_k)|v_k|.

Proof: the exact prime convolution identity gives Q_T=(P_per-D_T)-Alias_T. The periodic Fourier expansion of the first term is the sum of real scalar multiples of |e_k><e_k|. Add their negative-coefficient magnitudes as a positive correction, and add (Alias_T)_+ as another positive correction. The resulting operator is positive. Trace of the former correction is exactly T/L times the indicated sum, and the latter is bounded by eta. Theorem 3 of ATD-11's repair characterization gives the bound; alternatively the minimum repair trace inequality follows immediately by taking its negative eigenvectors. The absolute-coefficient estimate for D_T is the trace-norm triangle inequality. All series converge absolutely.

This changes the cost substantially: the positive archimedean symbol is subtracted mode by mode before the positive part is taken. Charging the entire signed defect norm, as in ATD-12, can miss that cancellation. We do not claim the displayed bound is the optimum over positive corrections on [0,T], since compression can produce additional cancellations among nonorthogonal circle modes.

## 4. Residual Parseval tail and invisible boundary optimization

For the compensated measure q=0, let d_k=int_(-R)^R d0(u) exp(-i omega_k u)du. Distributional differentiation gives v_k=i omega_k d_k. The oddness of d0 gives d_0=0, where the subscript here denotes the zeroth Fourier coefficient. With our unnormalized transform,

    sum_k |d_k|^2 = L int_(-R)^R |d0(u)|^2 du = M.

For a positive integer K define

    M_K = M-2 sum_(k=1)^K v_k^2/omega_k^2 >=0.

This is the exact unevaluated Fourier energy. Subtraction of already enclosed coefficients tightens the tail relative to using the full M. Write C_H=2 cosh(b/2)+2. Since H(r)<=C_H/(a r)^4 for r!=0, Cauchy-Schwarz and the integral bound on sum_(k>K) k^-6 yield

    sum_(|k|>K) H(omega_k)|v_k|
       <= [M_K * 2 C_H^2 a^-8 (R/pi)^6/(5 K^5)]^(1/2).

One may take the smaller of this bound and the total-variation bound

    ||nu_R||_TV * 2 C_H a^-4 (R/pi)^4/(3 K^3).

The latter uses the k^-4 sum. A safe upper bound on ||nu_R||_TV is

    2W_R+4(exp(R/2)-1)+2|c0|+2|d0(R-)|.

For positive repair the same absolute tail bounds apply because p>=0. When an additional q delta_[R] is used, add

    |q| * 2 C_H a^-4 (R/pi)^4/(3 K^3)

to the tail. This avoids requiring the changed measure to remain a periodic derivative.

The finite spectral repair sum as a function of q is convex piecewise linear. It is possible to use exact breakpoint methods with interval data, but any finite trial set of rational q gives valid upper bounds. The experiment tries all q=j/20 with -20<=j<=20. Every candidate includes its own additional atom tail budget; we choose the smallest certified upper bound. The chosen q depends only on the finite arithmetic data and never alters the underlying operator on [0,T].

## 5. All-time mathematical frontier and the remaining obstruction

Let S(T) be the exact infinite-series upper budget of Section 3 at R=T+ell and q=0 (including eta). It is defined without invoking any zeta zero information. The ATD-12 arithmetic primitive E and its continuous periodic extension permit a second Parseval bound. Indeed

    v_k=-omega_k^2 Ehat_k, k!=0,

so for any real c,

    sum_k H(omega_k)|v_k|
      <= [ L int_(-R)^R |E(u)-c|^2 du
            * sum_k H(omega_k)^2 omega_k^4 ]^(1/2).

The subtraction of c is allowed because the derivative kills the zeroth Fourier coefficient. For fixed a,b and R>=1 the discrete sum on the right is O(R): bound H^2 r^4 on |r|<=1 by a constant and on |r|>1 by a constant times |r|^-4, then use the frequency spacing pi/R and an elementary integral comparison.

ATD-12 proves by its integrated explicit formula that E(u)=O(1+exp(delta |u|)), delta=sup(Re rho-1/2). Hence S(T)=O(T^(3/2) exp(delta T)) for T>=1. In particular if RH holds, the exact periodic upper budget is O(T^(3/2)), an improvement on the O(T^2) second-primitive absolute-transport estimate. This is a conditional rate derived from a spectral identity, not a new unconditional prime discrepancy estimate.

Combining A(T)<=S(T) with ATD-11's sharp trace-repair growth exponent proves

    limsup_(T->infinity) log(1+S(T))/T = delta.

The same exponent conclusion applies if we take an infimum over q including zero, because every candidate still bounds A(T). Thus this alternative periodic construction preserves exactly the missing global RH criterion. Its advantage is a much smaller finite budget, not a proof that the exponent is zero.

## 6. Exact interval verifier

The verifier vendors the outward BigInt arithmetic and event construction from ATD-12. Fix a=1/16, b=1/4, ell=1/2, R=T+1/2, and T in {1,2,4,6,8,10,12}. Use the same prime sieve through 268338 and 23661 prime powers, with fixed-point scale S=10^32. The support cutoff, log, exp, square-root, Machin pi, and Euler constant enclosures use the analytic remainder contracts in ATD-08/09/12. The code checks exact event ordering and that the endpoint R is separated from any prime event.

### Primitive energy

On an event-free interval [l,r], d0(u)=C-2exp(u/2), with C equal to the preceding cumulative weight plus kappa/2. Its squared integral is exactly

    C^2(r-l)-8 C[exp(r/2)-exp(l/2)]+4[exp(r)-exp(l)].

We evaluate this in outward intervals using the event endpoints, doubling the positive-half sum. A coarse endpoint-range squared bound provides an overlap check. The result encloses int_(-R)^R |d0|^2 without numerical quadrature.

### Spectral coefficients

At each prime event compute an interval for cos(pi log n/R) using range reduction by an integer multiple of enclosed 2 pi and Taylor polynomial of degree 96 on [-4,4], padded by 10^-32 (remainder <10^-32). Sine is treated by the corresponding degree-97 polynomial. Intersect with the known real range [-1,1].

To avoid a transcendental evaluation for every prime-mode pair, choose exact midpoint fixed-point rational c,w for the cosine and prime weight. Calculate the weighted Chebyshev recurrence

    y_0=w, y_1=floor_S(w c),
    y_k=floor_S(2 c y_(k-1))-y_(k-2),

where floor_S rounds down to the lattice 1/S. Compare it to w T_k(c). Each local rounding error is <=1/S; propagation uses the Chebyshev polynomial of the second kind with |U_j(c)|<=j+1 for |c|<=1. Thus the accumulated error at step k is <=k^2/S. If the true base cosine and weight differ from c,w by at most e_c/S,e_w/S, respectively, the exact weighted cosine differs from w T_k(c) by at most e_w/S + |w| k^2 e_c/S, since |T'_k|<=k^2. Sum those budgets over the primes using integer arithmetic. The resulting coefficient intervals are rigorously enclosed. Independently evaluate selected lags k=0,1,7,31,127,512 by direct trigonometric intervals and check overlap with the recurrence.

The periodic zero-mass identity is also checked before replacing v_0 by exact zero. The digamma symbol p is enclosed by the first 32 series terms plus a monotone-integral remainder. If r_J=2J+5/2 and f(s)=2 omega^2/[s(s^2+omega^2)], then

    (1/2)int_(r_J)^infty f(s)ds = (1/2)log(1+omega^2/r_J^2)
       <= sum_(j>=J) f(r_j)
       <= (1/2)log(1+omega^2/r_J^2)+f(r_J).

This gives both endpoints with the same arithmetic engine. All H factors, absolute values, and positive parts have outward intervals. The first verifier records coefficients through K=512 and complete bounds for cutoffs 64,128,256,512. Its initial Parseval tail uses M without low-mode subtraction; the second verifier subtracts the interval-enclosed low-mode energy, checks the improvement, and tries the boundary ladder.

### Independent signed-kernel comparison

The second verifier also reconstructs the signed convolution at 71 admissible (T,t) pairs using the finite Fourier expansion at K=512 and the residual-energy tail divided by L. Each interval overlaps the corresponding independently evaluated defect kernel from ATD-12's background.json. That earlier receipt uses direct prime shifts, polynomial integration of the continuous density, and the central atom. These are consistency checks with a tail allowance, not narrow equality tests or a replacement for the exact periodization proof.

## 7. Results

All quantities below are outward-rounded **upper bounds**, displayed to three decimals. The first column of bounds is the best ATD-12 estimate of the same A(T). The periodic defect column bounds ||D_T||_1 after residual Parseval at q=0. The last three columns concern positive repair.

| T | ATD-12 best | Periodic defect norm | Periodic repair, full energy | Residual-energy repair | Boundary-optimized repair |
|---:|---:|---:|---:|---:|---:|
| 1 | 58.211 | 16.671 | 1.211 | 1.211 | 1.076 |
| 2 | 208.428 | 38.869 | 3.973 | 3.969 | 3.801 |
| 4 | 721.250 | 91.195 | 9.931 | 9.867 | 9.397 |
| 6 | 1539.089 | 147.251 | 18.837 | 18.585 | 16.930 |
| 8 | 2696.160 | 203.116 | 26.880 | 26.199 | 25.117 |
| 10 | 4157.049 | 260.934 | 40.017 | 38.526 | 37.445 |
| 12 | 5872.157 | 318.943 | 52.793 | 50.009 | 49.324 |

At T=12, the exact bound from the final receipt is approximately 49.32348459, against the previous best 5872.156818 and raw variation bound 87847.295732. The improvement factors are about 119.05 and 1781.04, respectively. The periodic defect norm itself is reduced by about 18.4-fold relative to the previous best defect-norm budget. None of these comparisons estimates the actual amount of positivity repair.

At T=12 the full first-primitive Fourier energy is approximately 30.99981315. The certified upper bound on residual energy after 512 modes is about 5.23172211 (about 16.9% of the original). The unscaled Parseval tail falls from about 9.841252 to 4.042902; the raw variation tail at this cutoff was about 1355.29. The positive-background alias trace budget is less than 1.073e-14. The selected extra boundary mass is q=0.05. The main improvement comes from treating the combined periodic symbol rather than charging the absolute prime transport; the residual tail and boundary freedom provide further gains.

The final upper bounds for the defect and repair increase across the tested horizons. A finite ladder with these values does not establish any asymptotic rate. In particular these experiments do not certify that A(T)>0, or establish that it vanishes for any of the continuous intervals. The twenty finite Toeplitz positivity certificates from earlier phases remain unchanged.

## 8. Reproduction, audit and next gate

From this directory:

    node verify.cjs > /tmp/atd13-replay.json
    cmp /tmp/atd13-replay.json receipt.json
    node tighten.cjs > /tmp/atd13-tightened.json
    cmp /tmp/atd13-tightened.json tightened.json

The second script reads receipt.json and ../arith_tensor_dynamics_12/background.json. The main verifier executes 133917 assertions, largely event order, interval energy, recurrence and coefficient checks; the tightening verifier executes 158. The proofs supply the rigorous bounds subject to the earlier analytic interval contracts; the assertion count is not a count of independent theorems. No GPU, QPU, paid compute, numerical zero data, finite-height RH premise, Lean proof or independent external audit. The period lengths, mode cutoff, and trial boundary ladder are design choices. Exact arithmetic uses BigInt with small integer loop indices. Both receipts retain all computed coefficients and tail budgets.

The next mathematical direction is a larger periodic extension with a nonempty invisible collar outside [-T-ell,T+ell]. Its signed boundary/collar measures can be varied to reduce the positive spectral part while preserving the exact observed kernel. This suggests a convex spectral-extension problem with explicit tails and a dual lower-bound formulation. A useful next gate is to derive that duality, determine whether controlled collar corrections give an independently subexponential cost, and identify the obstruction to passing to arbitrarily long windows. An actual higher-order arithmetic tensor or absolute-shtuka functor, independent positivity proof, and two-point random-matrix statistics remain outstanding.

## References

- ATD-08/09, ATD-11 and ATD-12 in this repository: outward arithmetic, trace repair, renormalized primitive, positive archimedean shift representation.
- Classical Fourier and Parseval identities, Chebyshev polynomial recurrence, trace-class rank-one estimates and elementary integral comparison; their specific normalizations and bounds are derived above.
