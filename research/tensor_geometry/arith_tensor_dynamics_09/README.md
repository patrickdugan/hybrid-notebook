# ATD-09: Effective band counts from arithmetic moments and a certified Xi product ladder

2026-12-14 | Outward BigInt arithmetic, finite matrix and spectral-count certificates

Parent: e6ca0e9227e8ba3b03b001339a96b755c0d8947b. ATD-08 gave ten finite PSD certificates and a conditional existence theorem for deweighting spectral measures. ATD-09 adds a second rational width, uses trigonometric polynomial majorants and minorants to count zeros directly from certified arithmetic moments, and controls the omitted canonical-product factors. The count certificates depend on the published Platt–Trudgian verification of RH through height 3*10^12, but not on RH above that height or on any numerical zero list. This is a new implementation within our study of classical explicit-formula and moment methods; no priority claim or independent re-verification of the Platt–Trudgian computation.

## 1. Second smoothing width and exact arithmetic

Use a=1/16, b=1/4, Delta=1/32, L=4a=1/4. The second width's spline is g(u)=(4/3)(4-6x^2+3x^3) for x=8|u|<=1 and (4/3)(2-x)^3 for 1<=x<=2, zero outside. It is g_new(u)=2g_old(2u) for the ATD-08 width 1/8. The maximum first derivative is <=128, by scaling the previous bound 32. The Cauchy remainder of the same degree-80 expansion of w(v)=v exp(-v/2)/(1-exp(-2v)) is <=12/2^81 on [0,1]; the quotient of the spline difference by v is now bounded by 256, giving integrated padding 3072/2^81. All dyadic knots and the exterior trivial-zero series are rescaled exactly (the latter uses 2a=1/8 in the stable exponential representation). The other interval routines, constants and fraction-free Sylvester proof are those detailed in ATD-08.

The upper sieve endpoint is 666, enclosing exp(6+b+L)=exp(6.5); it supplies 143 prime powers. All samples C(j Delta), 0<=j<=200, and B(j Delta), 0<=j<=192, are enclosed with exact fixed-point scale 10^32. The largest interval width is 1.037450286542e-20. The independent pole-filter evaluation overlaps the full-trace filter at every common lag. Ten new matrices, using precisely the five ATD-08 (mesh,dimension) pairs and both traces, satisfy lambda_min>10^-8 by the same exact Bareiss/Sylvester test. This brings the cumulative finite certificates to twenty across the two widths. No zero information is used for these matrix tests.

The pair of rational widths 1/8,1/16 has common real sinc zeros at nonzero multiples of 16*pi, so it only removes blindness on the intended band below 16*pi, rather than on the whole real line. For any finite band [-R,R], a dyadic a with a R<=1 gives h_a(r)>=(sin 1)^4 there; this provides a finite-band route to stable deweighting without irrational widths. The cost of the high-ordinate moment tail grows as a^-4. No uniform bound for a varying-width infinite construction is asserted.

## 2. Truncating the actual zero measure without global RH

Let z_rho=(rho-1/2)/i=gamma-i d, d=beta-1/2. We use the classical centered Hadamard identity for the completed xi function,

    D(s)=Re(xi'(s)/xi(s))
        =sum_rho (sigma-beta)/((sigma-beta)^2+(Im s-gamma)^2), sigma>1.

All summands are positive. At s=2, since 1<2-beta<2,

    sum_rho 1/(4+gamma^2) <= D(2)<2.

For the last strict bound, use D(2)=3/2-(log pi+EulerGamma)/2+zeta'(2)/zeta(2), whose subtracted quantities are positive (the zeta log derivative is negative). No nontrivial real zeros occur: on 0<s<1 the alternating eta series is strictly positive and zeta(s)=eta(s)/(1-2^(1-s)) is negative; the critical strip contains no other real nontrivial zeros.

Use the published theorem of Platt and Trudgian, Bull. London Math. Soc. 53 (2021), 792–797, which verifies all zeros with 0<gamma<=H=3*10^12 on the critical line; conjugation supplies negative gamma. Their result is an established external input, not a result of our code. The finite positive measure

    mu_H = sum_(|gamma|<=H) h_a(gamma) delta_gamma

therefore counts those actual zeros with multiplicity. Its cosine moments differ from the arithmetic trace C(t) by at most 2*10^-18 for |t|<=6.25. Indeed |sin(a z_rho)|<=cosh(a/2), cosh(a/2)^4<2, and |exp(i z_rho t)|<=exp(|t|/2)<23. For |gamma|>H,

    sum gamma^-4 <= (1+4/H^2) D(2)/H^2 < 4/H^2.

Consequently the absolute contribution of all higher zeros, including any off-line ones, is <= 2*a^-4*23*4/H^2 < 2*10^-18. This bound is added outward to every moment interval used by the count filters. It depends only on the classical zero identity and the published finite verification, not on a global RH assumption. The original finite Toeplitz certificates use unpadded full trace intervals and need no Platt–Trudgian input.

## 3. Certified integer band bounds

Use the circle of period P=2*pi/Delta=64*pi, and for a closed positive-frequency interval I=[c-d,c+d] with 0<=c-d<c+d<=45 and 0<d<=1 define theta=Delta(r-c). For integers m>=2 and q>=1 the positive trigonometric polynomial

    K_(m,q)(theta)=| (1/m) sum_(l=0)^(m-1) exp(i l theta) |^(2q)

is bounded by one. It has degree D=q(m-1) and exact rational Fourier coefficients: the q-fold convolution of the integer triangle m-|k| divided by m^(2q). These coefficients sum to one. The code checks this normalization exactly. Since mu_H is real and even, any shifted Fourier polynomial integral is computable from the certified C(k Delta) intervals and cos(k Delta c). The verifier encloses cos by reducing the argument with an integer multiple of 2*pi (enclosed by the same Machin series), checking the reduced interval lies in [-4,4], and using the degree-96 Taylor polynomial padded by 10^-32. The sinc evaluation uses terms 0..48 of its even series on [-4,4], with the same padding. Taylor bounds 4^97/97! and 4^98/99! are both <10^-32, so the outward endpoints cover these functions. No floating-point trigonometric values occur in the certificates.

Let E=integral K dmu_H, and E_cos=integral cos(theta)K dmu_H. On I, with m Delta d/2<pi,

    K >= sinc(m Delta d/2)^(2q) = k_min.

This follows from the monotonicity of sinc on [0,pi] and |sin(theta/2)|<=|theta/2|. The weight h_a(r) decreases and is strictly positive on [0,45], as 45<16*pi. Write w_min=h_a(c+d), w_max=h_a(c-d). Positivity gives an upper bound on the number of actual zeros in I, independent of alias windows:

    count(I) <= E/(w_min*k_min).

For the lower bound use the sign-changing polynomial

    L(theta)=(cos(theta)-cos(Delta d)) K(theta).

Its positive support is exactly the union of open arcs I+kP up to zero endpoints, and its pointwise upper bound on these arcs is gap=1-cos(Delta d)>0. Thus

    mu_H(I) >= (E_cos - cos(Delta d)*E)/gap - alias_bound,
    count(I) >= [(E_cos - cos(Delta d)*E)/gap - alias_bound]/w_max.

The second inequality is useful when the right side is positive. The integer lower is the ceiling of an outward lower endpoint, clamped to zero; the upper is the floor of an outward upper endpoint. No assumption about endpoints is needed in these inequalities. This is direct positive-measure moment duality; no quadrature node, eigenvector, or prior zero ordinate is used as input.

### Uniform alias budget

All noncentral alias intervals are indexed by k !=0. On |gamma|<=H every zero has beta=1/2, so for centers t=c+kP, the local count within distance d<=1 is bounded by (13/6) D(2+i t), since each such zero contributes at least (3/2)/(9/4+1). From the Euler product and the digamma series,

    D(2+i t) <= 4.25 + 0.5 log(1+|t|/2).

For this deliberately loose constant: the two rational terms in xi'/xi contribute at most 1.5, -log(pi)/2 is negative, the absolute zeta log derivative is at most sum_(n>=2) log(n)/n^2 <2, and Re psi(1+i y) <=1.5+log(1+|y|). The latter follows from psi(1+i y)=-EulerGamma+sum_(n>=1)(1/n-n/(n^2+y^2)): split at m=max(1,ceil|y|), use H_m<=1+log m and bound the tail by y^2/(2m^2)<=1/2. The zeta log-derivative bound follows by monotone integral comparison starting at n=2. For k>=1, P lies between 200 and 202, so 1+|c+kP|/2<=125k, log(125)<5, log k<=k, and the local count is <=15+2k. This applies to negative alias indices with |k| as well. The frequency magnitude on any such alias window is >=155|k|.

Since aP=4*pi, h_a(r+kP)=h_a(r)*(r/(r+kP))^4 for r in I. All alias mass therefore satisfies

    alias_bound <= 2*w_max*((c+d)/155)^4 *
                   sum_(k>=1) (15+2k)/k^4
                <= 46*w_max*((c+d)/155)^4,

using sum k^-4<=4/3 and sum k^-3<=3/2 by integral comparison. The explicit upper endpoint of this expression is subtracted in the lower count. No alias correction is needed for the upper count, which uses only positivity. This controls *all* alias windows, not just the closest one. The high-ordinate complex tail was already handled separately in section 2.

The polynomial degrees used are <=192 for the upper filter, <=191 before multiplication by cosine in the lower filter. All required moments lie within |t|<=6. The code evaluates a fixed finite ladder of (m,q) values and chooses the strongest certified endpoints. Choosing among valid inequalities cannot invalidate the certificate; the trial windows and kernels were exploratory design choices based on previous research, including narrowing the eighth window after its wider version yielded count [1,2]. No known ordinates are supplied to the verifier.

## 4. Complete zero-count certificate up to 43.75

All eight intervals have lower and upper integer count 1, counting multiplicities. The displayed real-valued upper bounds are rounded upward for readability (the receipt retains exact endpoints):

| Closed band | Integer lower | Integer upper | Real upper bound (rounded up) |
|---|---:|---:|---:|
| [13,15] | 1 | 1 | 1.154396 |
| [20,22] | 1 | 1 | 1.374918 |
| [24,26] | 1 | 1 | 1.502813 |
| [29.75,31.25] | 1 | 1 | 1.538728 |
| [32.25,33.75] | 1 | 1 | 1.686646 |
| [36.75,38.25] | 1 | 1 | 1.493941 |
| [40.25,41.75] | 1 | 1 | 1.965461 |
| [42.75,43.75] | 1 | 1 | 1.632201 |

The complement in [0,44] is tiled by 63 closed intervals of length at most 1/2. The upper filters certify zero count on 62 of these, which cover every gap through 43.75. Thus the actual number of positive ordinates <=43.75 is exactly eight, with one simple zero in each band, relying on the external finite-height verification to justify the positive truncated measure. In particular the third zero, nearly suppressed by the first smoothing, is visible and counted with the second. The last gap [43.75,44] remains unresolved by these filters (best real upper bound about 1.02254); it is retained, so we do not claim completeness up to 44. Every individual band boundary that lies in a certified gap is excluded as a zero. The certificate does not produce narrow decimal root enclosures.

## 5. An effective canonical-product cutoff ladder without assuming global RH

Write Xi(z)=xi(1/2+i z). Evenness, order one and the absence of a real central zero give the paired product

    Xi(z)/Xi(0)=product_(gamma>0)(1-z^2/z_rho^2),

with all multiplicities included; sum |z_rho|^-2 converges. For real y the imaginary-axis value Xi(iy)/Xi(0) is positive, and its log is the sum of real parts of the principal log factors (for the high factors used below, |y^2/z_rho^2|<1; conjugation symmetry makes the product real). The verified low bands contain real z_rho, so their factors are positive and their interval logs are elementary.

For each of the eight right endpoints R in section 4, the complete initial set of zeros up to R is certified. Put

    D_rem = D(2)-sum_(0<gamma<=R) 3/(9/4+gamma^2).

It is the total xi log-derivative contribution of the remaining zeros (both signs of the ordinates). It is nonnegative. We obtain an interval for D(2) by zeta(2)=pi^2/6, -zeta'(2)=sum_(n>=2) log(n)/n^2 and the integral bounds on the monotone tail from N=666. The result, displayed rounded outwards, is

    0.06906177833334 < D(2) < 0.06907067651069.

Let S_R=sum_(gamma>R) gamma^-2, with multiplicity and positive ordinates. No global RH is needed. At every positive ordinate, the functional equation and conjugation give symmetry beta ->1-beta, so the average of a_rho=2-beta is 3/2. Since 1<a_rho<2 and both signs of gamma contribute to D_rem,

    D_rem/3 <= S_R <= (1+4/R^2)*D_rem/3.

For |y|<R/2 set q=y^2/R^2. For every remaining z_rho=gamma-i d with |d|<1/2,

    Re(y^2/z_rho^2) >= (1-3/(4R^2))*y^2/gamma^2,
    |y^2/z_rho^2| <= y^2/gamma^2 <= q.

The first inequality uses (1-u)/(1+u)^2 >=1-3u for u=d^2/gamma^2>=0. The elementary log series gives
    Re log(1+x) >= Re x - |x|^2/(2(1-|x|)),
    Re log(1+x) <= |x|.
Thus the total real log of the omitted canonical-product factors is bounded between

    c_lo*y^2*D_rem/3   and   c_hi*y^2*D_rem/3,
    c_lo=1-3/(4R^2)-q/[2(1-q)]>0, c_hi=1+4/R^2.

This accounts for the entire remaining spectrum, even if off-line zeros exist above the external verified height. Combining the certified finite-band product with these residual bounds gives an effective interval for the full Xi ratio on the imaginary axis. The exact receipt contains the eight-cutoff ladder; y=1,5,10,20 are used where 2|y|<R.

To sharpen the intervals, retain the dependence between each low factor and its subtraction from D_rem. For either c=c_lo or c_hi combine
    c*y^2*D(2)/3
      + sum_(0<gamma<=R) [log(1+y^2/gamma^2)-c*y^2/(9/4+gamma^2)].
Use the outward lower endpoint of c_lo and upper endpoint of c_hi as exact rational constants, valid because D_rem>=0. For u=gamma^2 and A=9/4, the derivative of the bracket is
    y^2[(c-1)u^2+(c*y^2-2A)u-A^2] /
        [u(u+y^2)(u+A)^2].
The verifier encloses this derivative on each band. If it has a fixed sign, evaluate the appropriate endpoints; otherwise evaluate at the midpoint and widen by the derivative absolute upper bound times the radius. All operations are outward BigInt intervals. Intersect this correlated enclosure with the direct independent-summand enclosure, and intersect the results across the admissible cutoff ladder. These intersections are checked nonempty, not used as assumptions.

Final common enclosures (display endpoints rounded outward from the exact receipt):

| y | log(Xi(iy)/Xi(0)) | Xi(iy)/Xi(0) |
|---:|---|---|
| 1 | [0.02306358, 0.02312475] | [1.02333160, 1.02339420] |
| 5 | [0.56278023, 0.56921126] | [1.75554654, 1.76687289] |
| 10 | [2.10412384, 2.19206174] | [8.19991544, 8.95365421] |
| 20 | [6.92596625, 7.94755385] | [1018.37780785, 2828.64716419] |

The high-y intervals are wide. This is a finite, rigorous product error budget for imaginary-axis values; it is not a proof of complex locally uniform convergence of real-rooted polynomials or RH. For y=1, retaining the correlation shrinks the full-log enclosure at R=43.75 from width about 0.00494 to 0.0000612. The bounding method has no dependence on whether the remaining high zeros are real.

## 6. Verification and remaining gate

    node verify.cjs > replay.json
    cmp replay.json receipt.json

The source vendors and rescales the ATD-08 sampler and exact integer matrix certificate code. The receipt records all 394 interval samples, ten matrix certificate centers and row budgets, trigonometric polynomial normalizations, all tried count bounds for the eight bands, the strongest gap inequalities on 63 tiles, and the complete product ladder including direct and correlated enclosures. Final verifier executes 584 assertions. Numeric array indexing and small integer sieve operations are exact; all certification arithmetic and transcendental endpoints use BigInt. Decimal summaries in this report are outward-rounded displays only. No GPU, QPU, paid compute, Lean proof-assistant replay, or independent audit of the interval engine. The bands were chosen using earlier exploratory spectral estimates; the verifier consumes no zero list. It relies on the published Platt–Trudgian theorem, classical xi log derivative and explicit formula, and the elementary remainder and alias bounds above.

The next step is to strengthen the filters or increase the certified time horizon so that all gap tiles close and the individual root brackets shrink, with a dyadic smoothing/cutoff schedule for larger bands. The major outstanding theoretical task is still an independent geometric positivity or subexponential repair bound at arbitrarily large times. These count certificates do not establish such a bound; indeed the external finite-height theorem already certifies the low zeros' locations on the critical line. Their value is an effective arithmetic-moment route to certified counts and tail-controlled products without fitting eigenvalues or assuming RH globally. GUE statistics and the absolute-shtuka comparison are separate research gates.

## References

- D. J. Platt and T. S. Trudgian, The Riemann hypothesis is true up to 3*10^12, Bull. London Math. Soc. 53 (2021), 792–797. https://doi.org/10.1112/blms.12460 ; https://arxiv.org/abs/2004.09765
- ATD-03/04/06/07/08 in this repository: Guinand–Weil formula, log-derivative identity, pole filter, Toeplitz and interval bounds.
- Classical paired Hadamard product and xi explicit formula; E. Bombieri, The Riemann Hypothesis, Clay Mathematics Institute. https://www.claymath.org/wp-content/uploads/2022/05/riemann.pdf
