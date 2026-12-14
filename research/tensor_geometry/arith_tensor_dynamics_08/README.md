# ATD-08: Certified finite Weil positivity and deweighted canonical products

2026-12-14 | Exact outward arithmetic, finite positivity certificates, conditional product theorem

Parent: b09c08a0e774636c622a8a5c332198108d9727df. This phase replaces the binary64 arithmetic trace samples and numerical sign decisions in a subset of ATD-07 with exact integer interval enclosures and a fraction-free Sylvester test. It also tests the stability of clustered, deweighted spectral nodes from the earlier quadratures and gives a conditional route from their weighted weak limit to the centered xi canonical product. The exact finite certificates require only the classical explicit formula and the elementary remainder estimates detailed below. They do not assume RH, but their scope is limited to the ten finite matrices. No claim of a new global zero-free region or geometric proof of RH.

## 1. Exact arithmetic contract

Use a=1/8, b=1/4, L=4a=1/2, h(z)=sinc^4(a z), g=b_a^{*4} and pole-free B=L_b C from ATD-03/06. Here C is the full smoothed zero trace. The classical Guinand-Weil explicit formula, in those normalizations, is

    C(t)=2 h(i/2) cosh(t/2)+A(t)-S(t),
    S(t)=sum_(p,m>=1) (log p)/sqrt(p^m) [g(log(p^m)-t)+g(log(p^m)+t)].

For t>=0 the second g term vanishes since log 2>L. The test spline in x=4|u| is

    g(u)=(2/3)(4-6x^2+3x^3)   for 0<=x<=1,
         (2/3)(2-x)^3         for 1<=x<=2,
         0                    otherwise.

It is even, nonnegative and decreasing on the positive half-line. Exact evaluation of the rational cubic at interval endpoints therefore bounds g for an interval argument, including at its support boundary.

Every elementary numerical value is represented by a closed interval [l/S,u/S] with integer endpoints, S=10^32. Addition, subtraction, multiplication and division use integer floor/ceiling on the appropriate extremal endpoint expressions. Division requires a strictly positive denominator interval. Logs of positive integers, exponentials, pi, Euler's constant, spline values and inverse square roots of prime powers are computed without binary64 transcendental functions or quadrature. Bounded integer array dimensions, loop indices and bit lengths use Number; the sieve's small integer operations are exact. Integer square roots use Newton iteration starting at a power of two at least the square root, and enclose the true value with adjacent fixed-point endpoints.

Elementary function remainder contract:

- For exp, halve the argument interval until |x|<=1/2. Sum terms 0 through 40 of the Taylor series with outward arithmetic. Taylor's remainder is <=exp(1/2)(1/2)^41/41! < 10^-32. Widen by one fixed-point unit in both directions and square the interval repeatedly.
- For log, reduce the positive argument by powers of two, and use log x=2 atanh((x-1)/(x+1)). The implementation checks that the reduced argument of atanh has absolute value <=1/2. For 64 terms (powers 1 through 127), the omitted magnitude is <=2(1/2)^129/[129(1-1/4)] < 10^-32. The same routine encloses log 2. Evaluate the two endpoints monotonically for interval log.
- Machin's identity pi=16 arctan(1/5)-4 arctan(1/239) and 32 alternating terms for each arctan give remainder <=(1/5)^65/65 < 10^-32 individually. Widen the arctan intervals before combination.
- For Euler's constant use n=256 and gamma=H_(n-1)-log n+1/(2n)+sum_(j=1)^6 B_(2j)/(2j n^(2j)) plus remainder. The first-neglected-term bound for this harmonic expansion (NIST DLMF 2.10.8) gives remainder <=1/(12 n^14)<10^-32; the six rational coefficients are in the verifier. All summands and the remainder are enclosed.
- The support cutoff is an upward-rounded enclosure of exp(6+b+L)=exp(6.75). It is 855. Ordinary exact integer sieve and powers enumerate every required prime power, 171 entries. Each log(p^m)=m log p and log(p)/sqrt(p^m) receives an outward interval. Dropping a spline term is permitted only when its entire argument interval is outside the support (including zero-valued endpoints).

The initial implementation stopped on an unnecessarily tight constant-width sanity assertion of 1000 fixed-point units: gamma's enclosure width was 1285. We relaxed that diagnostic cap to 100000 units, retaining every outward endpoint and analytic remainder. It has no role in the subsequent Sylvester error budget. The final maximum enclosure width is tested separately against 10^-18.

## 2. Certified archimedean term, including the cusp at the origin

For 0<=t<=L use the exact real-space gamma formula from ATD-03:

    A(t)=(-gamma_E-pi/2-3log 2-log pi) g(t)
      + integral_0^infty e^(-v/2)/(1-e^(-2v))
                   [2g(t)-g(v-t)-g(v+t)] dv.

Put E=t+L<=1. For v>=E the shifted splines vanish; their endpoint values at E are zero. Split the integral there. On [0,E], write

    w(v)=v e^(-v/2)/(1-e^(-2v))=exp(v/2)/(2 sinh(v)/v).

This is analytic on |v|<pi. On the complex circle |z|=2, write z=x+iy. If |x|>=1 then |sinh z|>=sinh 1>1/2. Otherwise sqrt(3)<|y|<=2 and |sin y|>1/2, giving the same lower bound by |sinh z|^2=sinh^2 x+sin^2 y. Hence |w(z)|=|z exp(z/2)/(2 sinh z)|<2e<6. Cauchy's coefficient estimate bounds the uniform remainder after degree 80 on [0,1] by 12/2^81.

The numerator 2g(t)-g(v-t)-g(v+t) vanishes at v=0, and |g'|<=32 everywhere, directly by the cubic formulas. Its quotient by v therefore has absolute value <=64. The integrated Taylor error is at most 768/2^81, approximately 3.1764e-22, because E<=1. The implementation adds this explicit interval padding. It computes the Taylor coefficients by formal power-series division exp(v/2)/(2 sinh(v)/v) using the exact rational coefficients of numerator and denominator, enclosing each recurrence.

Split [0,E] at every dyadic spline knot of g(v-t), g(v+t). On each open subinterval the numerator is a cubic polynomial in v. Its constant coefficient at the origin interval is exactly zero; use this analytic identity, checked against the calculated interval, to avoid dividing a nonzero interval by v at zero. Multiply the cubic by the Taylor polynomial of w and integrate termwise after division by v. Moments are (r^k-l^k)/k for k>=1, or log(r/l) for k=0 and l>0, all enclosed with the same fixed-point arithmetic. There is no numerical quadrature.

The tail for v>=E is

    2g(t) sum_(k>=0) exp(-(2k+1/2)E)/(2k+1/2).

Retain terms until a geometric upper bound for the omitted sum is below 10^-23. After the first term the omitted denominators are >=1, so the next exponential divided by 1-exp(-2E) is a valid upper bound. Multiply this interval by 2g(t) before adding.

For t>L the exact ATD-03 exterior-support formula is

    C(t)=h(i/2) exp(t/2)-S(t)-R(t),
    R(t)=sum_(k>=1) h(i(2k+1/2)) exp(-(2k+1/2)t).

For r=2k+1/2, rewrite each term stably as

    exp(-r(t-L)) [(1-exp(-2ar))/(2ar)]^4.

The omitted tail after any k>=1 is bounded by the next exp(-r(t-L))/(1-exp(-2(t-L))), using h(i r)<=exp(rL) from the nonnegative probability spline. Evaluate until the upper bound is below 10^-23, with all exponentials and quotients enclosed. This also yields A(t)=-h(i/2) exp(-t/2)-R(t). The two real-space treatments agree with the same explicit formula at their respective domains.

For every t=j/32, 0<=j<=200, compute C(t), A(t), S(t). For j<=192 independently filter A-S by L_b (b=8/32), exploiting evenness and the exact annihilation of the pole term. The resulting B interval overlaps the alternative L_b C enclosure in all 193 cases. The direct pole-free calculation is the one used for the certificates. Overlap is a consistency check, not the proof of enclosure; the formula and error bounds supply that proof.

## 3. Exact positive lower bounds for ten finite Weil matrices

For either trace, let T_N have entries at lag |i-j| Delta. The sample intervals from Section 2 contain the exact real values. Quantize to Q=10^16: take the outward integer enclosure of each sample in Q units, choose an integer center m_k, and let e_k be the maximum distance from that center to either endpoint in Q units. Thus the matrix M_N with entries m_|i-j|/Q satisfies

    ||T_N-M_N||_op <= (1/Q) max_i sum_j e_|i-j| = E_N.

This follows from the absolute row-sum bound for symmetric matrices. It includes sample uncertainty and quantization error.

Choose ell=10^-8 for every section. The verifier tests the integer matrix

    Z_ij = m_|i-j| - delta_ij Q(ell+E_N)

using fraction-free Bareiss elimination without pivoting. All divisions are checked exact. The nonzero leading pivots are exactly the successive leading principal determinants (the standard Bareiss determinant identity). If all are strictly positive, Sylvester's criterion gives Z positive definite. By the row-norm inequality this proves

    T_N > ell I.

No numerical eigenvalue, interval Cholesky heuristic, or floating-point sign enters the certificate. The deliberate indefinite integer matrix [[Q,2Q],[2Q,Q]] fails at its second pivot as expected.

Results (each row covers BOTH C and B):

| Delta | N | Largest lag | Certified lambda_min lower bound | Maximum row error |
|---:|---:|---:|---:|---:|
| 1/16 | 33 | 2 | >1e-8 | 3.3e-15 |
| 1/16 | 65 | 4 | >1e-8 | 6.5e-15 |
| 1/16 | 97 | 6 | >1e-8 | 9.7e-15 |
| 1/32 | 65 | 2 | >1e-8 | 6.5e-15 |
| 1/32 | 129 | 4 | >1e-8 | 1.29e-14 |

The largest interval width over all 394 trace samples (201 C and 193 B) is 267567030303/S=2.67567030303e-21. For example the enclosures for C(0) and B(0), respectively, are

    [20693106356016236965446063750410,
     20693106356016236965511912492053] / 10^32
    [78247368740345684965722977288505,
     78247368740345684965983593349185] / 10^32.

All ten matrix certificates pass. Each finite Toeplitz minimum-mass positivity repair in the sense of ATD-07 is rigorously zero. The bound is for these matrices only; finite sample positivity does not establish the infinite Weil criterion. In particular it does not certify every point of a continuous translation interval.

A useful improved discretization lemma: on [0,T] with endpoints sampled at Delta, let phi_i(x) be the usual piecewise-linear interpolation hat functions. If the sampled Gram T_N is PSD, the bilinearly interpolated kernel sum_ij phi_i(x) B((i-j)Delta) phi_j(y) is PSD as an integral operator. Since B is C^2 (ATD-06), successive one-variable linear interpolation errors give a uniform kernel error <=(Delta^2/4) sup_|u|<=T |B''(u)|. Each one-variable error is at most Delta^2 sup|B''|/8, and interpolation in the other variable is a convex combination. Therefore the continuous negativity defect obeys

    R(T) <= (T Delta^2/4) sup_|u|<=T |B''(u)|.

This improves the first-order step-kernel error from ATD-07 whenever a controlled second derivative bound is available. The present code does not certify that derivative supremum, nor claim R(T)=0 or a useful numerical continuum bound.

## 4. Weighted quadratures and conditional canonical products

The ATD-07 minimum-mass measures are weighted spectral measures, with weights h_a(gamma) or h_a(gamma)m_b(gamma) at each real zero ordinate gamma under RH. Their quadrature nodes can alias or split, and their weights do not equal integer multiplicities. A raw determinant treating every node as one zero can therefore count artificial zeros. A fractional-power product with the weights themselves also generally fails to be an entire function with the required integer zero orders.

**Theorem (conditional deweighting and product limit).** Suppose RH holds. Choose two widths a,a'>0 with irrational ratio, use the same b>0 in the pole-free filter, and construct the two minimum-mass quadrature sequences on arbitrary exhausting meshes as in ATD-07. Let nu_j be their sum, with frequencies placed in the principal symmetric intervals. Then nu_j converges weakly to

    mu=sum_gamma m_gamma W(gamma) delta_gamma,
    W(r)=m_b(r)[h_a(r)+h_(a')(r)].

W is strictly positive on all real r: m_b>0 and the two sinc zero lattices have no common nonzero real point, while h_a(0)=h_(a')(0)=1. The weak convergence follows separately for each sequence by ATD-07; this argument does not assume a new off-line nonvanishing property for the sum of complex multipliers.

On a fixed positive compact band [l,R] whose endpoints are not zero ordinates, dividing the restricted measure by W yields weak convergence to the integer zero counting measure on that band. This uses continuity of 1/W and the fact that the endpoints have zero limiting measure. In particular for y real,

    lim_j integral_[l,R] log(1+y^2/r^2) dnu_j(r)/W(r)
       = sum_(l<=gamma<=R) m_gamma log(1+y^2/gamma^2).

After l decreases to zero and R increases to infinity this equals log[xi(1/2-y)/xi(1/2)] by the even centered Hadamard product. The limits are iterated; no rate or unconditional simultaneous schedule is supplied. There is a positive gap at zero since xi(1/2) is nonzero.

For an entire-function version, fix a sequence of positive cutoffs tending to infinity and finite partitions of the corresponding bands into bins of maximum length tending to zero, choosing endpoints outside the zero ordinates. Such endpoints exist by discreteness; a generic offset is sufficient, but an effective bound on the distance to the ordinates is not given. For any one finite partition, the deweighted quadrature masses of its bins converge to integers. Round each bin mass to its nearest nonnegative integer after sufficiently large j; all bin counts then equal the true counts. Place that multiplicity at the bin midpoint. For fixed cutoff, refining the partition produces convergence of the corresponding finite products to the true product on that band, uniformly on compact z sets. One can choose a diagonal sequence with increasing cutoffs, finer bins and sufficiently late j to obtain entire polynomials

    P_j(z)=product_bins (1-z^2/r_bin^2)^(rounded deweighted count)

converging locally uniformly to Xi(z)/Xi(0), Xi(z)=xi(1/2+i z). To justify the final tail, the classical zero counting bound N(R)=O(R log R) gives sum_(gamma>R) m_gamma/gamma^2=O(log R/R) by partial summation. For |z|<=K and R>2K the log of the true product tail is bounded in magnitude by O(K^2 log R/R). The canonical product follows by pairing the genus-one factors of the even order-one Xi and using Xi(0) to fix the constant. The diagonal selection is existential under RH and may depend on unobserved spectral gaps and convergence speeds. It is not a certified root enumeration algorithm.

Conversely any locally uniform convergence of such real-rooted polynomials to Xi(z)/Xi(0) implies RH by Hurwitz on disks off the real axis (the limit is not identically zero). Thus a genuinely unconditional proof of that convergence would be substantive. ATD-08 establishes the forward conditional theorem and identifies the missing count/alias control. It does not claim a determinant convergence theorem for CCM's distinct rank-one perturbations.

## 5. Exploratory cluster and partial-product controls

A separate script analyzes the pinned ATD-07 binary64 atom data, including its split first-ordinate nodes. This is not certified by Section 3: those sign certificates alone do not validate the numerical eigenvectors, nodes or weights of a quadrature.

Use the band [10,45], require h_a>=0.0002, divide each reflected-pair weight by 2 h_a(r) (and additionally m_b(r) for B), join successive nodes separated by at most 0.05, and accept clusters whose deweighted mass is within 0.2 of one. Match across all sections at the same horizon with unique neighbors within 0.03 and a total spread at most 0.03. These thresholds are exploratory choices made after the previous campaign. They are fixed in the script before attaching numerical reference ordinates. The floor deliberately excludes nearly invisible modes, notably the ordinate near 25.0109; these are not complete zero-counting results.

At T=2, six sections (three meshes, both traces) agree on two clusters. At T=4, four sections (two meshes, both traces) agree on three:

| Consensus frequency at T=4 | Frequency spread | Deweighted mass range |
|---:|---:|---:|
| 14.134702851 | 0.000017566 | [1.000030,1.000210] |
| 21.022856090 | 0.002487433 | [0.999908,1.005953] |
| 37.587035310 | 0.000575796 | [1.002887,1.009235] |

At T=2 the two frequency centers are 14.135413219 and 21.023582250. At the finest T=2 mesh, the split first nodes merge to give masses 1.00000974 and 1.00000909 in C and B. Numerous other plausible nodes fail all-section consensus. The T=4 log of the partial product over its three accepted modes at imaginary argument 20 differs by approximately -4.4863e-5 from the product over the same three matched numerical reference ordinates. This compares only matched factors, not the full Xi, and provides no tail or missing-zero bound.

## 6. Reproduction and scope

    node verify.cjs > replay.json
    cmp replay.json receipt.json
    node clusters.cjs ../arith_tensor_dynamics_07/receipt.json > clusters_replay.json
    cmp clusters_replay.json clusters_receipt.json

The main verifier executes 425 assertions with BigInt intervals and exact integer determinant pivots; the exploratory cluster script executes two structural group checks. Receipt records all sample endpoints, integer centers/errors, row budgets and positive-pivot counts. No GPU/QPU, paid compute, reference zeros in the certified arithmetic sampler, or Lean proof. The certificate's mathematical soundness rests on the explicit formula and the stated Taylor/Cauchy/geometric/Euler-Maclaurin estimates. It is a transparent exact-arithmetic certificate, not a proof-assistant kernel replay or independent external audit. Prior ATD-07 numerical quadratures remain unmodified.

Next gate: implement the second incommensurable smoothing or an independently justified pair of rational-width tests with nonvanishing combined real spectrum; certify weighted mass and node stability using finite moment perturbation bounds; test effective band-count recovery and a canonical-product cutoff ladder with omitted-tail controls. The missing uniform positivity or repair bound remains the global problem. Two-point random-matrix statistics and the absolute-shtuka connection require further structure beyond this one-point trace.

## References

- NIST Digital Library of Mathematical Functions, 2.10(i), equation 2.10.8 and its first-neglected-term bound. https://dlmf.nist.gov/2.10
- Guinand-Weil explicit formula and classical zero counting; see E. Bombieri, The Riemann Hypothesis, Clay Mathematics Institute. https://www.claymath.org/wp-content/uploads/2022/05/riemann.pdf
- A. Voros, Zeta functions for the Riemann zeros, Ann. Inst. Fourier 53 (2003), 665–699, Section 3.1, Hadamard factorization and paired zeros. https://www.numdam.org/article/AIF_2003__53_3_665_0.pdf
- Connes, Consani and Moscovici, Zeta Spectral Triples (2025). https://arxiv.org/abs/2511.22755
- ATD-03, ATD-06 and ATD-07 in this repository, for the explicit formula, pole annihilation and singular Toeplitz measure convergence.
