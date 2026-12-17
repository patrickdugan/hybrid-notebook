# Independent adversarial audit of the numerical argument

An independent model reviewer inspected the ATD-19 implementation and the ATD-20 and ATD-21 numerical paths. This is a source and proof review with small independent controls. It is not external peer review, a formal proof of the software, or a second large-horizon run. The arithmetic argument below uses no zero list or premise about the horizontal location of zeta zeros.

## Findings affecting scope

1. The short prime-tail expression used in the ATD-19 and ATD-21 calculations drops a factor \(\pi/R\) after Cauchy–Schwarz. This makes the bound weaker and remains valid for the reported horizons, all with \(R>\pi\). A generalization to integer \(T=1,2\) would need the factor restored, or a different bound. I found this restriction by following the units in the primitive Parseval identity. A command accepting a parameter is not evidence of a theorem at that parameter.
2. For the high exponential aliases, pointwise bounds on the squared cardinal weights alone do **not** justify the stated uniform residual. The missing argument is a convolution contraction on the whole sample lattice, given below. This needs padding and the common translated stencil on every cell. The precise constants allow the implemented charge.
3. A completed sequence of rounded rotations by itself cannot establish positivity of the original sample matrix. Some small inputs in the controls below pass the rotation steps and are not strictly positive definite. The displacement residual, scaled and added to the correction, is essential. The continuum calculation includes it.
4. A content digest detects altered payload bytes against a trusted identifier. A mutable cache index is a hint, not a proof that the content corresponds to the intended parameters. To verify an experiment, recompute from an empty cache and compare with the pinned digests. An overlap test between two implementations sharing elementary functions is evidence against transcription errors. It cannot replace the analytic enclosure proof.

The following audit applies to the reported finite parameter range and correctly generated artifacts. I found no remaining failure of the one-sided bound on that range.

## Arithmetic and Fourier construction

**Enumeration.** For each half-open segment with upper endpoint \(b\), every composite below \(b\) has a prime divisor \(p\) with \(p^2<b\). Crossing out multiples from the larger of \(p^2\) and the first multiple in the segment preserves the prime itself. Reinsertion of \(p^j\), \(j\ge2\), is unique by unique factorization. Powers on the right endpoint are assigned to the next segment. The segment logic uses only small exact integer indices in the supported range. At \(T\le17\) even a final product above the segment in the power loop is below \(2^{53}\). The physical cutoff is decided by enclosures of logarithms and a strict separation test. The ceiling of the upper exponential enclosure suffices for the sieve. The order check on successive logarithms must precede primitive integration.

**Elementary errors.** The decimal scale is \(S=10^q\) with \(32\le q\le40\) in ATD-21. Negative products use floor and ceiling, including the arithmetic right shift where the scale is a power of two. The point of departure for the exponential is a polynomial of degree 44 on \([-1/2,1/2]\). Its omitted tail is at most \(2/(2^{45}45!)\). For the logarithm, after the standard \(\operatorname{atanh}\) substitution, the first omitted exponent is 161, with its geometric quotient bounded by \(1/4\). The Machin arctangent remainder is at most \(5^{-81}/81\) before the signed combination. For the Euler constant the first omitted asymptotic term is \(3617/(8160\cdot512^{16})\) in absolute value. The enveloping property follows by integrating the alternating geometric expansion of the denominator \(1+(t/512)^2\) in the positive-weight integral for the digamma remainder. Each error fits in one lattice unit. For trig the largest first omitted Taylor term on \([-4,4]\) is at most \(4^{98}/98!\), with the remaining terms alternating and decreasing. For real and hyperbolic sinc on \([-1,1]\) the first omitted absolute term is at most \(1/43!\), and twice this bound covers both series. Machin scaling, interval squaring, and all argument reductions propagate these errors. The ATD-19 shorter expansions apply at its fixed 32-digit scale only.

**Compensation.** In an interval \((u,v)\) free of events with constant \(c=W+\kappa/2\), the squared primitive has integral
\[
 c^2(v-u)-8c(e^{v/2}-e^{u/2})+4(e^v-e^u).
\]
Using the one-sided terminal value gives the boundary mass \(-2d_0(R-)\), whose Fourier sign alternates. Direct integration of the even density yields \(((-1)^k e^{R/2}-1)/(1/4+\omega_k^2)\). Together these terms give zero mass at frequency zero. In the code the identity justifies using exact zero after checking the interval. The period used for the padded \(T=12\) construction is the one for \(T=13\), so the compensation remains invisible at every needed lag up to 13.

**Blocked transform.** For \(k\ge0\) and a real residual phase, the integral Taylor remainder is bounded by \((|\phi|k/K)^{D+1}/(D+1)!\). The adaptive majorant \(8/5\) for the residual is checked. A nearest-bin tie cannot invalidate the identity with its computed residual. For a packed transform \(Z\) of real arrays \(A+iB\), half the sum of the real parts at \(k,-k\) is \(\Re\widehat A(k)\). Half the reverse difference is \(\Im\widehat B(k)\); the factor \(i^m\) supplies the additional alternating signs. In particular the odd part vanishes at the two self-conjugate frequencies. The input radius of each component enters only after extraction because the reference transform of the chosen midpoints is exact. Between anchors, multiplication by the exact unit root preserves the preceding Euclidean error, the approximate twiddle has norm at most twice the scale, and two floors cost less than two units. Likewise the butterfly error is bounded by the sum of both input errors, the error in the twiddle times the magnitude bound on the approximate odd input, and two lattice units. No accuracy of a floating-point FFT is assumed.

**Infinite factors and tails.** The digamma difference is evaluated by Euler–Maclaurin, intersected with a monotone integral enclosure. At order \(E=12\), the periodic Bernoulli kernel divided by \((2E)!\) is bounded by \(4/6^{2E}\) by its Fourier series. Integrating the absolute derivative of order \(2E\) gives at most \(2(2E-1)!/X^{2E}\), \(X=32+5/4\), for the digamma difference. For the scaled power sum the derivative integral is \((s)_{2E-1}J^{1-2E}\). The two remainders match the two distinct factors in the implementation. The logarithmic sinc tail uses
\(0<\ell_m=2\zeta(2m)/(m\pi^{2m})\le4/(m9^m)\).
With \(x=\omega/(64J^2)\), the logarithm remainder bound follows from
\(\sum_{j>J}(J/j)^{4m}\le J/(4m-1)\) and a geometric sum with ratio \(x^2/9<1\). The same absolute estimate applies when \(x^2\) changes sign for imaginary arguments.

Write \(E_K=\sum_{|k|>K}|v_k|^2/\omega_k^2\), \(\omega_k=\pi k/R\), and use \(H(\omega_k)\le C_4/k^4\) and \(S(\omega_k)\le F_m(K)(K/|k|)^{2m}\). Cauchy–Schwarz gives
\[
 \sum_{|k|>K} H(\omega_k)S(\omega_k)|v_k|
 \le \frac{\pi}{R} F_m(K)
 \sqrt{\frac{2 E_K C_4^2}{(5+4m)K^5}} .
\]
The first finding follows. For the background, isolate the first summand of the positive digamma difference and dominate the rest by the integral from zero. This gives \(p(\omega_k)\le C+\log(k/K)\), where \(C=4/5+\log(1+\omega_K/(5/2))\). The product of that envelope and \(k^{-4-2m}\) decreases for \(k\ge K\), so integration is valid. Minimizing each tail over its own set of certified bounds is allowed. The omitted background modes are positive semidefinite, so only the omitted prime tail is needed in the negative-trace estimate.

**Finite tests.** Symmetric row sums include the diagonal once, with distinct partial sums on either side. The dyadic Schur update uses the old common radius for both polynomials, divides only after a positive denominator bound, and charges both the multiplier uncertainty and one product rounding. The reflection test must succeed at all steps. The diagonal lift on the centered truncated kernel and the row allowance have opposite signs in the attempted Schur input. A successful full test subtracts the extra strict margin before the recursion. Failure of that sufficient test does not witness a negative eigenvalue. The lattice weighting of a tail is \(n\Delta/L\), including the additional endpoint when present.

## Padded interpolation

Let \(w_j(v)\) be the Lagrange weights at \(v\in[0,1]\) for \(j=1-d,\ldots,d\), where \(d\ge1\). Put
\[
 g(\theta)=\sum_j w_j(v)e^{ij\theta},\quad H_0=e^{-i\theta/2}g,\quad a=v-1/2.
\]
For \(0\le\theta\le\pi\), expand \((e^{i\theta}-1)^{2d-1}\) after multiplying the weights by \(j-v\). This yields
\[
 H_0'=iaH_0-f,\qquad
 f=\frac{|\prod_j(v-j)|}{(2d-1)!}(2\sin(\theta/2))^{2d-1}\ge0.
\]
At \(\theta=0\) the value is 1. At \(\pi\) it is purely imaginary since the unshifted sum is real. For \(0<a<1/2\), variation of constants gives
\[
 \cos(a\pi)=\int_0^\pi f(s)\cos(a(\pi-s))\,ds .
\]
Multiplying by \(\tan(a\pi)\) dominates the same integral with the cosine replaced by a sine. Thus \(\Im H_0(\pi)\ge0\). Reflection deals with \(a<0\), and \(a=0\) is immediate. At either endpoint of the cell the interpolation is exact. Solving the differential equation backwards now gives
\[
 \Re H_0(t)=\Im H_0(\pi)\sin(a(\pi-t))+
 \int_t^\pi f(s)\cos(a(s-t))\,ds\ge0 .
\]
Consequently \((|H_0|^2)'=-2f\Re H_0\le0\). Conjugation and periodicity give \(|g|\le1\) at every real frequency. Parseval in \(\theta\) gives \(\sum_j w_j(v)^2\le1\), so the trace of the reconstruction of the identity is at most \(T\).

Pairing nodes about \(1/2\) maximizes the absolute nodal product there. Its maximum is \(((2d)!/(4^d d!))^2\le (2d)!/4^d\). The forward differential equation then bounds the plane-wave error by \(4d\sin^{2d-1}(\theta/2)\) on \([0,\pi]\). The implementation's constant \(8d\) is conservative. For each sign, the negative trace of the difference of two rank-one operators is bounded by the larger squared norm, or by the product of the sum of norms and the difference norm. This justifies the minimum of the unit cap and twice the relative error. The coefficient already represents a cosine pair. No further doubling is needed. For \(2k\ge P\) the uniform cap still applies, so high modes folded onto low sample frequencies never acquire a spurious small interpolation error.

**Exponential aliases.** Write \(h=L/P\), \(L=217/8\), \(W=(n-1)h\le13\). Position the padded nodes at \((j-d)h\). Every cell on \([0,12]\), including the final partial cell, has its full stencil in the array. For any zero-extended array \(b\) and fixed \(v\), the sequence \(\sum_j w_j(v)b_{i+j}\) is a convolution with symbol of modulus at most one. Parseval on the integer lattice and integration over \(v\) give
\[
 \|\Phi b\|_2^2\le h\sum_j |b_j|^2.
\]
For \(b_j=e^{\pm r x_j}\) on the grid, the right hand side is at most its squared maximum times \(h/(1-e^{-2rh})\). Since \(h\le1/(2d)\le1/2\) and \(r\ge5/2\),
\[
 h/(1-e^{-2rh})\le h+1/(2r)<T.
\]
This simultaneously bounds the ordinary and reconstructed vector norms by \(\sqrt T\) times the padded maximum. Their opposite-sign maxima multiply to \(e^{rW}\).

For each of the first three rates \(r=5/2,9/2,13/2\), the real interpolation remainder gives vector error at most \(\sqrt T(rh)^{2d}\) times the corresponding maximum. Each signed outer-product residual thus costs at most \(2T(7h)^{2d}e^{rW}\). Multiplication by the coefficient, including the geometric denominator, cancels the growth factor because
\(e^{-r(L-W-9/16)}/(1-e^{-rL})<1\).
There are six such products, so \(18T(7h)^{2d}\) suffices. For the remaining rates use the two outer-product norms directly. The coefficient sum with growth factors is bounded by the pointwise alias envelope evaluated with span 13. This proves the \(2T\) multiple of that envelope without treating a pointwise bound on an arbitrary kernel as a trace-norm bound.

## Gram certificate and rounding

Let \(t\) be the dyadic integer lags after the chosen correction and \(F=2^{160}\) in the main run. Write \(D(X)=X-ZXZ^\top\), where \(Z\) is the down shift. Start with \(u_0=t\), \(v_0=(0,t_1,\ldots)\). Then \(D(\mathrm{Toeplitz}(t))=(u_0u_0^\top-v_0v_0^\top)/t_0\). In one stage the active columns are \(x=Zu_{i-1}\) and \(y=v_{i-1}\). The descending in-place traversal reads these old values before replacement.

Let \(A=F^2\), with integer rotation parameters \(a,b\) as computed. Before the coordinate floors the signed Gram difference of \((ax-by)/A,(ay-bx)/A\) equals
\((a^2-b^2)(xx^\top-yy^\top)/A^2\).
This identity holds even with rounded parameters. With \(M\) the old maximum, the deviation per entry is at most
\(2M^2|a^2-b^2-A^2|/A^2\).
Each new coordinate is within one unit of the unrounded value. This includes the forced zero at the pivot because the implementation checks \(|ae-bd|\le A\) there. If the new maximum is \(N\), expansion about the rounded columns adds at most \(4N+2\) per entry to the signed Gram error. These are exactly the two charges in the stage budget.

Let \(E\) sum the upward-rounded stage bounds. The last \(v\) vanishes and \(Zu_{n-1}=0\). Summing the stages therefore gives
\[
 \left\|D\left(\sum_{i=0}^{n-1}u_i u_i^\top-t_0\,\mathrm{Toeplitz}(t)\right)\right\|_{\max}\le E .
\]
The inverse displacement sums at most \(n\) shifts. Passing from a maximum entry to a spectral norm costs a second \(n\). Hence the required additional diagonal correction is bounded by \(n^2 E/(t_0 F)\). The remaining grid lag uncertainty costs at most \(n\) times its maximum entry. After reconstruction, a diagonal correction \(\alpha\) costs at most \(T\alpha\). No orthogonality of restricted plane waves or lower bound on the smallest Gram factor pivot is needed.

In midpoint mode the sum of coefficient radii is included in the FFT entry allowance. In upper-endpoint mode the selected coefficients specify their own polynomial. The exact polynomial differs by cosine coefficients of magnitude at most their full widths. Charging those once at \(T/L\) times their sum directly in the continuum is valid. The interpolation bound uses the larger endpoint magnitude in either case. It would be invalid to drop both the grid allowance and this continuum charge.

## Reproducible falsification attempts

Run the accompanying Python script with one argument, the path to the repository's research/tensor_geometry directory. It calls Node for the production Gram and interval routines. A separate Python implementation materializes the columns, checks the full integer Gram residual and applies dense fraction-free elimination to the lifted matrix. Low precision is intentional. An additional lattice unit makes the lifted test strict even at equality.

The review run tried 5,339 matrices. The algorithm returned 1,006 certificates and stopped on 4,333 unresolved pivots. Every returned spectral allowance covered the direct residual and passed dense elimination after the extra unit. Two inputs with a returned certificate failed strict positivity before repair. These counts are control outcomes, not evidence of any negative zeta eigenvalue.

For the decimal lattices at 32, 36 and 40 digits the script also checked every complex bin of a 512-point packed transform by direct summation and compared 144 scalar values to independent 100-digit approximations, including a separate digamma recurrence to a larger real argument. All 1,536 complex comparisons and all scalar comparisons passed. These last tests use non-interval high-precision references. They are diagnostic only. The large-run correctness claim rests on exact error propagation and the analytic estimates above.
