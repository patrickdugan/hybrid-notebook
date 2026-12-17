# ATD-06: Pole-free arithmetic spectral concentration and a quantitative positivity defect

2026-12-14 | Classical explicit-formula mathematics; numerical prime-only spectral reconstruction

Parent: 6e2c3c1e99a84b377d6bd0a5d47da63228a8ba65. ATD-05 showed that a fixed normal finite-mass trace in the regular scaling representation cannot converge uniformly to the atomic zeta trace, even conditionally on RH. This phase constructs a singular-limit approximation from compact arithmetic tests, with an exact criterion for when the positive mass can stay bounded. It also annihilates both pole terms before the spectral reconstruction. The construction is Fourier/Fejer analysis of the explicit formula, not a new independent positivity theorem or an implementation of the full semilocal geometric trace.

A particularly relevant contemporary antecedent is Connes–Consani–Moscovici, Zeta Spectral Triples (arXiv:2511.22755, November 2025): their rank-one perturbations of a periodic scaling operator use finite Weil forms and achieve striking numerical approximations to zeta ordinates. Their missing convergence theorem is distinct from our explicit-formula Fejer reconstruction. We do not claim priority over classical Weil positivity, Fejer summation, or spectral-triple constructions.

## 1. Remove the pole terms without losing any off-line zero

Use the ATD-03 spline g=b_a^{*4}, h(z)=sinc^4(a z), support [-L,L], L=4a. Let b>0 and define a real, even finite-difference operator

    (L_b f)(t)=2 cosh(b/2) f(t)-f(t+b)-f(t-b),
    B(t)=L_b C_a(t).

The multiplier of the exponential exp(i z t) is

    m_b(z)=2 cosh(b/2)-2 cos(b z).

It is strictly positive on the real line. Its complex zeros are exactly z=2 pi k/b +/- i/2, k integer: solve the quadratic in exp(i b z). Hence m_b has no zeros anywhere in the open strip |Im z|<1/2. For z_rho=(rho-1/2)/i, every nontrivial zeta zero belongs to that strip. Consequently

    B(t)=sum_rho H(z_rho) exp(i z_rho t),  H=h*m_b,

where H(z_rho) is nonzero for every hypothetical off-line zero. Here h*m_b means pointwise multiplication, not convolution. H>=0 on the real line and has the same fourth-power decay as h in any fixed horizontal strip. In particular, the spectral series and its first two derivatives converge absolutely and locally uniformly, since N(R)=O(R log(2+R)) and sum_rho |H(z_rho)|(1+|z_rho|)^2<infinity.

By ATD-03's meromorphic Laplace-transform argument, which uses only this decay and the nonvanishing of off-line weights,

    limsup_(t->infty) log^+ |B(t)|/t=delta,
    delta=sup_rho(Re rho-1/2).

RH is equivalent to B being positive definite; under RH the spectral weights are nonnegative, and any positive-definite B is bounded. The statement does not require a rightmost zero.

In the Guinand-Weil formula C_a=P+A-S (pole, archimedean and prime terms), P(t)=2 h(i/2) cosh(t/2). Direct substitution gives L_b P=0 identically, so

    B(t)=L_b A(t)-L_b S(t).

All arithmetic samples of B up to |t|<=T involve only prime powers n<=exp(T+b+L) and the archimedean integral. This is an exact pole-annihilating family of tests of the local explicit-formula distribution. It neither establishes positivity of that distribution nor removes its archimedean contribution. The prime part alone is still not asserted positive.

## 2. Continuous Fejer regularization: the exact negative-mass growth theorem

For T>0 define W_T(t)=(1-|t|/T)_+ and the real signed spectral density

    F_T(r)=(1/(2 pi)) integral_-T^T W_T(t) B(t) exp(-i r t) dt,
    N(T)=integral_R max(-F_T(r),0) dr.

Write N(T) here for negative mass, not the earlier zero counting function. By the C^2 bound on B, W_T B is compactly supported continuous with distributional second derivative a finite measure. In fact, for T>=1, the sum of its L^1 norm and the total variation of that second derivative is O((1+T) exp(delta T)): use |B^(j)(t)|<=M_j exp(delta |t|), j=0,1,2, and retain the finite derivative jumps of W_T at -T,0,T. Integration by parts in the distributional sense gives an integrable bound of the same order times min(1,1/r^2). Fourier inversion therefore yields the exact identities

    integral F_T=B(0),
    integral exp(i r t) F_T(r) dr=W_T(t) B(t),
    integral |F_T|=B(0)+2 N(T).

**Theorem 1 (negativity exponent).**

    limsup_(T->infty) log(1+N(T))/T=delta.

Proof: the L^1 estimate gives the upper bound. For any real t with |t|<T,

    2 N(T) >= W_T(t)|B(t)|-B(0),

by the triangle inequality for the signed Fourier measure. If delta>0, choose a sequence t_j->infty with |B(t_j)|>=exp((delta-epsilon)t_j), for any fixed 0<epsilon<delta. Put T_j=(1+eta)t_j with arbitrary eta>0. The preceding inequality has W_T(t_j)=eta/(1+eta), a positive constant. The lower limsup is at least (delta-epsilon)/(1+eta). Let epsilon and eta decrease to zero. When delta=0 the upper bound already implies equality since the expression is nonnegative. In fact under RH F_T is nonnegative for every T, as shown below. This proves the theorem.

The mass N(T) is precisely the minimum total variation distance (norm of a signed measure, with no factor 1/2) from F_T(r)dr to any positive finite measure. Restricting to the set F_T<0 proves the lower bound; choosing the positive part attains it. The positive part thus realizes an unconditional finite positive spectral measure whose Fourier kernel differs from W_T B by at most N(T) at every t. If a positive measure of prescribed total mass B(0)>=0 is required, the optimal TV cost is 2 N(T): remove the negative part, then remove mass N(T) from the positive part, for example by scaling. For B(0)=0 the zero measure suffices. This is an exact error budget, not an a priori uniform bound on it.

Consequences: RH is equivalent to N(T)=0 for all T, equivalent to uniformly bounded N(T), and equivalent to subexponential N(T). Establishing any of the global bounds would be a genuine RH proof; a finite set of numerical windows is insufficient. The theorem gives a measure-theoretic version of the damping frontier and identifies the exponent of the unavoidable positivity repair.

## 3. Conditional singular limit and spectral concentration

Under RH let mu_B=sum_gamma m_gamma H(gamma) delta_gamma, counting multiplicity and omitting zero weights. Then

    F_T=mu_B * k_T,
    k_T(r)=T/(2 pi) sinc^2(r T/2).

The positive approximate identity k_T has integral one, and its mass outside each fixed neighborhood of zero tends to zero. Thus F_T dr converges weakly to mu_B and its Fourier transform W_T B converges uniformly on each compact time interval to B. This is the non-nested singular limit identified as necessary by ATD-05. Under RH it is a classical Fejer approximation, not a proof of RH from positive geometry.

For a visible atom gamma of mass w>0, dominated convergence over the summable atomic weights gives

    lim_(T->infty) (2 pi/T) F_T(gamma)=w.

More quantitatively for fixed K>0,

    lim_(T->infty) integral_(gamma-K/T)^(gamma+K/T) F_T(r) dr
        = w/pi integral_(-K/2)^(K/2) sinc^2(u) du.

The other atoms' contributions tend to zero by dominated convergence; for each fixed distinct atom, its distance from gamma is nonzero. This is an exact conditional concentration law, stronger than merely locating a maximum. The mass and narrowing scales explain why the fixed normal compression from ATD-05 could not work.

## 4. Finite self-adjoint operators from arithmetic samples, without assuming RH

Use a uniform time mesh Delta>0, T=N Delta for integer N>=2, and a frequency grid of M>=2N points on the circle with coordinates

    r_j = 2 pi j/(M Delta) reduced to [-pi/Delta,pi/Delta),  0<=j<M.
    v_k = (1-|k|/N) B(k Delta),  |k|<N.
    w_j = (1/M) sum_(|k|<N) v_k exp(-2 pi i j k/M).

The w_j are real by evenness. Finite Fourier orthogonality gives sum_j w_j=B(0) and sum_j w_j exp(i r_j k Delta)=v_k for |k|<N. The no-alias condition M>=2N ensures that distinct relevant moment indices cannot differ by a multiple of M.

Define n_(N,Delta,M)=sum_j max(-w_j,0). The diagonal self-adjoint matrix D_grid=diag(r_j) together with vector u_j=sqrt(max(w_j,0)) gives a positive kernel

    <u,exp(i t D_grid)u>,

whose error relative to the tapered arithmetic samples v_k is <= n_(N,Delta,M) for every |k|<N. The cost is again the exact minimum TV distance on this discrete grid to a positive measure. In computations the signed weights are obtained by one FFT. Positive clipping is allowed for every finite grid, regardless of RH. It is important to account for the mass added by clipping.

**Theorem 2 (discrete bounded-defect criterion).** Take any sequence with Delta_j->0, T_j=N_j Delta_j->infinity, M_j>=2N_j. RH is equivalent to the boundedness of n_(N_j,Delta_j,M_j) along the sequence. Under RH all these negative masses are zero and the grid measures converge weakly to mu_B.

Proof of positivity under RH: for each true ordinate gamma, substitute its exponential moments into the sum for w_j. The resulting factor is a Fejer square,

    (1/(M N)) |sum_(l=0)^(N-1) exp(i l Delta (gamma-r_j))|^2.

It is nonnegative, and summation against the finite positive mu_B gives w_j>=0. Conversely bounded negative mass gives a uniform bound on total variation B(0)+2n, hence on every tapered moment. For any fixed real t choose nearest lattice lags k_j Delta_j->t; for large j they lie inside the horizon and W_T tends to one there. Continuity of B gives a uniform bound on B(t) for all real t, and section 1 gives RH.

For weak convergence under RH, the discrete measures are positive of mass B(0), supported in [-pi/Delta,pi/Delta). They are tight: choose a small fixed s>0 and average cos(k Delta r) for k=1,...,n=floor(s/Delta), eventually n<N. On the support, the absolute average is bounded by min(1, pi/(n Delta |r|)) via the geometric sum and |sin(x)|>=2|x|/pi for |x|<=pi/2. Thus for |r|>=2 pi/(n Delta), one minus the average is >=1/2. Its integral against the grid measure is B(0)-(1/n)sum_(k=1)^n W_T(k Delta)B(k Delta), arbitrarily small for small s and large j by continuity at zero. This proves tightness. On any weakly convergent subsequence, choose lattice lags approaching a fixed t. Tightness controls the error between the Fourier integrals at these lags and at t (uniform continuity on a compact r interval, bounded tails). The exact tapered moment identity then identifies the limiting characteristic function as B(t), which uniquely determines mu_B. Every subsequence has the same limit.

This construction supplies explicit finite-dimensional positive operators with controlled discrete moments, but it does not bound their mass independently of the zero-location problem. Its input is the classical arithmetic trace itself. It is not the rank-one perturbed Dirac construction in the CCM spectral-triple paper, nor a replacement for the geometric positivity mechanism sought in earlier ATD phases.

## 5. Numerical experiment: spectrum from primes and archimedean data

Run

    node verify.cjs > replay.json
    cmp replay.json receipt.json

Parameters fixed before peak extraction: a=1/8, b=2a=1/4, L=1/2, T=4,8,12,14; meshes Delta=1/64 and a refinement Delta=1/128 at T=14; M=32768 and 65536 respectively. Prime powers enumerated once by sieve up to 2,545,914 (186,522 entries). The code accumulates local prime contributions with compensated summation, uses the real-space digamma integral near the support and the analytic trivial-zero series outside, and evaluates B directly from the archimedean and prime parts. It independently compares that result with the difference of full arithmetic traces and with pinned ATD-04 values. No zero ordinates are used in generating samples or spectral weights. The reference ordinates appear solely after the spectra and local-maximum lists have been produced.

The direct pole-free expression and the difference of full traces agree to 6.57e-13 at the coarse resolution. The two meshes give identical B samples at common dyadic lags in this implementation (not an independent precision certification). The signed discrete Fourier moments are independently checked by direct sums at selected indices. All ten arithmetic spectra (four windows with two filters, two refinement spectra) have zero sampled negative mass; the smallest weights/densities are numerically positive. This is finite binary64 evidence only, not certified positivity of the continuous densities or of exact finite-grid weights.

First peak height and total mass for the pole-free spectrum:

| T | Maximum sampled density | Total mass | Sampled negative mass |
|---:|---:|---:|---:|
| 4 | 0.23362596 | 0.78247369 | 0 |
| 8 | 0.46723169 | 0.78247369 | 0 |
| 12 | 0.70081818 | 0.78247369 | 0 |
| 14 | 0.81760068 | 0.78247369 | 0 |

Peak height increases almost linearly, consistent with the conditional concentration law. The maximum is at r=14.13716694 on these grids. The exact reference ordinate is about 14.13472514, so the discrepancy is 0.00244180. The frequency grid spacing is 0.01227185, and no sub-grid peak fit was performed. These peak coordinates are diagnostics of concentration, not accurate eigenvalue determinations. The unfiltered refined top-eight peak list includes six peaks within 0.01 of reference ordinates (14.1347, 21.0220, 30.4249, 32.9351, 37.5862, 40.9187), as well as two sidelobes. The pole-free top-eight list has four within 0.01 and four sidelobes. The smoothing suppresses some ordinates and the fixed taper creates spurious maxima; counting all peaks as zeros would be erroneous. The acceptance gate was finite spectral concentration and reproducibility, not recovery of a complete consecutive zero spectrum.

Synthetic control B_toy(t)=cos(14t)cosh(d t), an even finite spectrum with known off-axis displacement d, was evaluated on six windows up to T=128. At d=0 every sampled negative mass is zero; at d=0.2 the masses are approximately 0.00862, 0.07667, 0.74688, 14.3401, 4492.33, 8.08447e8 for T=4,8,16,32,64,128. The corresponding log(1+negative mass)/T rises to 0.16024 at T=128, trending toward the continuous theorem's exponent 0.2. This is a finite discrete synthetic check, not a proof of a discrete exponent theorem or a statement about actual zeta zeros.

All 164 numerical and structural assertions pass. The quadrature error, floating-point prime sums, FFT sign checks and zero ordinate references are not interval certified. Analytic trivial-zero tail bounds are separate from the other numerical errors. No Lean, GPU, QPU, or paid compute. No fitting of a spectral basis to known zeros.

## 6. Next gate: remove the Fejer sidelobe ambiguity and test arithmetic geometry

The positive finite operator in section 4 is always available after clipping, and the mass of its clipping correction is the key unknown. A proof needs an independent global estimate of the negative mass, not merely tighter frequency grids. Promising follow-up: replace the window by a compact autocorrelation with faster spectral decay; compare mass growth with the explicit formula on pole-annihilating test functions, and investigate least-eigenvalue subtraction on the discrete Weil Toeplitz forms to obtain low-rank spectral quadrature with untapered off-diagonal moments. Compare this to the CCM rank-one spectral-triple construction, using its actual hypotheses and independent convergence diagnostics. For higher frequencies, arithmetic sample costs scale with exp(T+b+L), and stronger peak discrimination, interval certification and an independent geometric positivity argument remain open. Pair correlations and GUE are not established by these one-point measures.

## References

- Connes, Consani and Moscovici, Zeta Spectral Triples (2025), arXiv:2511.22755, especially Theorem 1.1 and the missing convergence steps. https://arxiv.org/abs/2511.22755
- Connes, Consani and Moscovici, Zeta zeros and prolate wave operators: Semilocal adelic operators (2024). https://arxiv.org/abs/2310.18423
- Connes and Consani, Spectral triples and zeta-cycles, Enseign. Math. 69 (2023), 93-148. https://doi.org/10.4171/LEM/1049
- Connes and Consani, Weil positivity and Trace formula, the archimedean place (2021). https://arxiv.org/abs/2006.13771
- ATD-03, ATD-04 and ATD-05 in this repository, with their stated explicit-formula conventions and limitations.
