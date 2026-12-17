# ATD-05: Sonin finite sections, semilocal transport, and a spectral concentration barrier

2026-12-14 | Analytical projection formulas; CPU numerical negative result

Parent: 246ce0566152d73a14ee5e44f425635b23ff03ca. This phase implements finite sections of the Sonin compression in the continuous scaling representation, using a numerical solution for each projected test vector. It transports these vectors by the actual finite-place multiplier of Connes–Consani–Moscovici (CCM), Proposition 4.6, equations (57)–(58). The target is the full undamped smoothed trace C_a of ATD-03, not just the local Weil distribution. We prove that an exact realization of that full trace by a fixed normal finite-mass compression of the regular scaling representation is impossible even under RH. The analytic obstruction is independent of the numerical method. No novelty or RH proof is claimed.

## 1. An explicit continuous Sonin projection

Work on L^2(R_+,dx), identified with the even subspace on the whole line by the usual square-root-of-two normalization. Its unitary involutive cosine transform is

    (F f)(x)=2 integral_0^infty cos(2 pi x y) f(y) dy.

Let P be multiplication by 1_[0,1], and define H_out=ker P. The Sonin space at cutoff 1 is V=ker P intersect ker(PF). Set R=(I-P)FP, with domain PH. The operator K=PFP on PH is compact (continuous kernel on a compact square). Its norm is strictly less than one: if norm one were attained, a nonzero function supported on [0,1] would have cosine transform supported there too; the entire extension of the transform of the compactly supported even function and the identity theorem rule that out. Thus

    R*R = I_(PH) - K^2

is boundedly invertible and R has closed range. The Sonin projection of any e in H_out is exactly

    f = e - R (I-K^2)^(-1) P F e.

Indeed f remains in H_out and R*f=0; the subtracted vector is in the orthogonal complement of V within H_out. This is the standard closed-range projection identity.

For tent seeds e_j(x)=max(0,1-|x-c_j|/w_j), with disjoint supports strictly outside [0,1], let b_j=PF e_j and v_j=(I-K^2)^(-1)b_j. Then

    b_j(y) = 2 w_j sinc^2(pi w_j y) cos(2 pi c_j y),
    (K^2)(y,z)=2[sinc(2 pi(y-z))+sinc(2 pi(y+z))],
    f_j(x)=0 for x<1,
    f_j(x)=e_j(x)-2 integral_0^1 cos(2 pi x y) v_j(y) dy for x>1.

Here sinc(x)=sin(x)/x. The continuous Gram has a separate core formula,

    G_ij=<f_i,f_j>=<e_i,e_j>-<b_i,v_j>,

where <e_i,e_j>=delta_ij (2 w_i/3). This identity is an independent check on Mellin-space norm calculations. The analytic projection formula is exact; its Nystrom discretization and integration of the projected functions are approximate.

## 2. Actual semilocal transport and compressed scaling trace

In log coordinates y=log x, send f to u(y)=e^(y/2)f(e^y), an isometry to L^2(R,dy). In unitary Fourier coordinates let D be multiplication by r, generating the regular scaling action U(t)=exp(i t D). Reversing the sign convention for scaling merely reverses t; the real traces here are even.

For a finite set of primes S, CCM Proposition 4.6 and Theorem 4.6 identify the semilocal Sonin vectors with the archimedean Sonin vectors transported by multiplication in Mellin space by

    m_S(r) = product_(p in S) (1-p^(-1/2-ir)).

CCM's isomorphism of Hilbertian spaces is bounded with bounded inverse for each fixed finite S; it does not identify their inner products. The weight |m_S(r)|^2 must be retained before orthonormalization. For the chosen finite span V_R of archimedean Sonin vectors, let P_(S,R) be the orthogonal projection onto m_S V_R in the regular Mellin representation.

For h(r)=sinc^4(a r), a=1/8, define

    T_(S,R)(t)=Tr[h(D) U(t) P_(S,R)].

If the orthonormal basis of m_S V_R is phi_1,...,phi_R, then

    T_(S,R)(t)=integral_R e^(irt) h(r) sum_j |phi_j(r)|^2 dr.

This is the compressed scaling action, not the exponential of a finite Galerkin matrix of the generator. It yields a positive-definite function without assuming RH. The spectral density is integrable, its mass is at most R since 0<=h<=1, and the function vanishes at infinity by Riemann–Lebesgue. There is no free fit parameter or zero data in the construction.

In particular semilocal transport does not replace the local cutoff problem by a different invariant finite spectrum. It changes the measure in which the basis must be orthonormalized. Exact bounds

    product_p(1-p^-1/2)^2 <= |m_S(r)|^2 <= product_p(1+p^-1/2)^2

yield a relative Gram conditioning budget. The ratio of these bounds grows unboundedly over all primes; the crude comparison cannot certify uniform conditioning with the number of places. This does not assert that the observed Gram condition numbers equal that ratio.

The full explicit formula C_a has both cohomological pole terms and the signed local distributions. Our T is the actual Sonin finite-span compression, not an operator formula that also produces those pole terms. CCM's local comparison framework includes corrections and restrictions on the test functions. Comparing T directly with C_a is a deliberately stringent diagnostic for the proposed global realization, not an attempted replication or refutation of their archimedean positivity theorem.

## 3. A normal-trace obstruction, including infinite rank

The following applies to every positive finite-mass normal spectral trace in the regular Mellin representation, not merely to our six vectors.

Let A be positive trace-class on L^2(R,dr), and let T_A(t)=Tr[U(t)A]. By spectral decomposition A=sum_j a_j |psi_j><psi_j|, with a_j>=0 and sum a_j<infty. Then

    T_A(t)=integral e^(irt) F_A(r) dr,
    F_A(r)=sum_j a_j |psi_j(r)|^2 in L^1,
    T_A(t)->0 as |t|->infty.

For a fixed infinite-rank projection P with finite smoothed mass, apply this to A=h(D)^(1/2) P h(D)^(1/2). In the finite-rank case cyclicity of the trace identifies T_A with the compression above. The conclusion for infinite rank concerns the trace of this positive sandwich with U(t), and needs its trace-class hypothesis; an arbitrary unsmoothed infinite-rank trace is not claimed to exist.

**Theorem 1.** For every such A, if RH holds, then

    limsup_(t->+infty) |C_a(t)-T_A(t)|=C_a(0)>0.

If RH fails, the limsup of log^+ of the absolute difference divided by t equals delta>0, the maximal off-line displacement of ATD-03.

Proof under RH: C_a(t)=sum_gamma m_gamma h(gamma) exp(i gamma t) with nonnegative absolutely summable weights; it is uniformly almost periodic. For every finite selection of frequencies, simultaneous recurrence on its compact torus gives arbitrarily late t with all phases arbitrarily close to 1. For example the closure of the integer-step orbit is a compact group, so the identity is recurrent, or the orbit is periodic. Control the remaining tail by its absolute weight. Thus limsup |C_a(t)|=C_a(0), and the Riemann–Lebesgue conclusion for T_A yields the stated equality. The mass is positive for this width (the first positive ordinate is not on the nonzero zero lattice); for other widths where the mass is positive the same result applies. If RH fails, ATD-03 gives positive exponential growth along a subsequence. Subtracting a bounded function does not change a positive limsup exponential growth rate: apply the triangle inequality for the upper bound and to the growing subsequence for the lower bound.

Thus even conditional on RH, no sequence of individually normal finite-mass compressions can converge to C_a in the uniform norm on the whole line. An O(1) all-time defect would still imply RH by ATD-03, but that bound is the unresolved part, and arbitrarily small all-time error is too strong for this representation. The theorem does not preclude local uniform convergence on expanding finite windows, or a singular limit of positive measures. Under RH the smoothed spectral measure of C_a is atomic.

**Corollary (nested normal sections).** If P_n increase as orthogonal projections on the same regular representation, and sup_n Tr[h(D)^(1/2) P_n h(D)^(1/2)]<infty, the positive sandwiches increase and converge in trace norm to the positive trace-class sandwich of their strong limit. To see this, use monotone convergence of diagonal sums in an orthonormal basis, then use positivity of the difference to identify trace norm with its trace. Consequently their kernels converge uniformly to an absolutely continuous Fourier transform. They cannot converge pointwise to C_a under RH for this width, much less prove such a realization unconditionally. A successful approach using a normal scaling space needs a non-nested or singular limiting construction, renormalization, or additional spectral structure.

## 4. Quantitative spectral concentration for finite windows

Assume RH for the following necessary condition on convergence. Let gamma be a visible zero ordinate with atom weight w=m_gamma h(gamma)>0 in the finite positive measure mu of C_a. Let B(t)=integral exp(irt) dnu(r), nu positive finite of mass M. Suppose |B(t)-C_a(t)|<=epsilon for |t|<=T.

Use the triangular average

    F_T[B](gamma)=(1/T) integral_-T^T (1-|t|/T) e^(-i gamma t) B(t) dt
                 = integral sinc^2((r-gamma)T/2) dnu(r).

The averaging weight integrates to one. Under RH, F_T[C_a](gamma)>=w, so F_T[B](gamma)>=w-epsilon. Since the sinc square is at most 1 everywhere and at most 4/(T eta)^2 outside |r-gamma|<=eta, we obtain

    nu([gamma-eta,gamma+eta]) >= w-epsilon-4M/(T^2 eta^2).

In particular if epsilon<w and eta=k/T for fixed k>sqrt(8M/(w-epsilon)), at least (w-epsilon)/2 mass is required in a band of width 2k/T. If nu has a globally bounded density F, integrating the sinc square over the real line gives

    ||F||_infty >= T (w-epsilon)/(2 pi).

These are exact necessary conditions. The finite-window error at t=0 itself gives M<=C_a(0)+epsilon, so fixed accuracy and increasing T force increasingly narrow concentration with bounded total mass. For gamma_1 approximately 14.134725 and a=1/8, h(gamma_1) is approximately 0.0949755; even using only multiplicity one, epsilon=0.01 requires a density maximum at least approximately 1.352 at T=100 and 13.524 at T=1000. Those numerical values illustrate the formula; they are not interval-certified estimates. This gives a quantitative target for the singular limit, beyond simply showing finite Gram positivity.

## 5. Numerical implementation and negative result

    node verify.cjs > replay.json
    cmp replay.json receipt.json

Six tents at fixed centers and widths specified in the source are projected via Gauss-Legendre Nystrom on [0,1], with the analytic K^2 kernel, then extended by the integral equation. An independent quadrature checks the residual v-b-K^2v at 41 points for every seed; this is a diagnostic, not a uniform bound. The initial 24-node quadrature was underresolved: its Gram differed from the refined reference by 0.11747. It is retained as a negative control. Core sizes 48 and 64 give residuals about 1.78e-14 at sampled points. The inverse core operator is poorly conditioned (not certified), so small sampled residual alone would not guarantee correct projection.

Truncate x at 64 and 256, sample log x with steps 1/512 and 1/2048, and use composite Simpson for the inverse cosine correction. An independent continuous Gram formula and Parseval check the norms. The max absolute Gram disagreement decreases from 0.000121216 to 0.0000318316. Mellin transforms use a zero-padded FFT on a log period of 64, with real frequency spacing 2 pi/64. Apply the exact semilocal weights at these frequency samples and use a Cholesky factor of the weighted Gram to orthonormalize the basis. Evaluate the compressed trace by quadrature of its nonnegative density. The discrete quadrature is itself a positive atomic measure, so positivity checks do not certify the accuracy of the underlying continuous trace. Only lags <=24 are reported. The periodic FFT approximation must not be used as evidence about t->infty: the actual continuum trace is absolutely continuous and decays. In log space a finite x truncation has support in [0,log X]; multiplication by m_S shifts that support by subsets of the sum of log primes. Before periodization its smoothed correlation vanishes outside |t|>log X+sum_p log p+4a. This explains many of the extremely small numerical long-lag values, independently of zeta.

Two grids, five prime sets and ranks 2,4,6 give 30 finite sections; 108 numerical and structural assertions pass. Every section has positive smoothed mass and satisfies all sampled 2x2 inequalities; Parseval and weighted orthonormalization are checked. Coarse-to-fine maximum change over all reported values is 0.000130600. The 14 common C_a(t) reference values are copied from the pinned ATD-04 receipt (independent arithmetic calculation, itself not certified). No zeros are used to construct the compression. At rank six:

| Finite primes | Mass T(0) | RMSE to C_a over 14 lags |
|---|---:|---:|
| none | 0.03977497 | 0.13457605 |
| 2 | 0.05593509 | 0.12781881 |
| 2,3 | 0.05925347 | 0.12519795 |
| 2,3,5 | 0.06608162 | 0.12086256 |
| 2,3,5,7,11 | 0.07116362 | 0.11719276 |

C_a(0) is approximately 0.20693106. The best tested finite section has insufficient mass and large shape error. At t=12 it is about -4.86e-8, versus C_a(12) approximately 0.19718989. Increasing rank and primes in these small grids improves the RMSE but does not deliver the required trace. This is a useful negative result for these selected sections. No general finite-window impossibility is inferred from the experiment.

All computations use binary64, no certified quadrature, no certified convergence of the discretized projector, no Lean, GPU, QPU or Colab. The theorem in Sections 3–4 is analytical and independent of those numerical checks. The actual global semilocal trace formula with its pole/cohomological correction is not implemented, and the full infinite Sonin projector trace is not evaluated.

## 6. Next gate

Develop a test of a singular spectral limit: expand the Sonin basis in a controlled way, use continuous Mellin quadrature or increase the log period with the target time window, and check Fejer-extracted mass in shrinking bands without fitting to zero ordinates. Compare a renormalized trace on pole-annihilating test functions to the actual semilocal Weil distribution, rather than requiring the local trace by itself to equal the full C_a. Control the semilocal trace corrections and the order of the place, rank, time and spectral limits. A density concentration mechanism independent of known zeta zeros and a rigorous error bound are still absent. This phase does not establish a bound on delta or a new zero-free region. Random-matrix correlations require additional two-point spectral information.

## References

- A. Connes, C. Consani, H. Moscovici, Zeta zeros and prolate wave operators: Semilocal adelic operators, arXiv:2310.18423v2, pp. 21–24, Proposition 4.6, equations (57)–(59), Theorem 4.6. https://arxiv.org/abs/2310.18423
- A. Connes, C. Consani, Weil positivity and Trace formula, the archimedean place, arXiv:2006.13771v1, introduction and Section 4. https://arxiv.org/abs/2006.13771
- ATD-03 (compact trace growth theorem) and ATD-04 (damped arithmetic trace) in this repository.
