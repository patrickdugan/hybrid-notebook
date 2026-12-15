# Research ledger

Status on 15 December 2026. The independent program reached a quantitative reduction and arithmetic certificates. The target still missing from this approach is an independent estimate for an unbounded sequence of horizons. External results and experimental observations are classified in dependencies.md. The baseline is the unmodified ATD-01 through ATD-19 series at 5ff0657f8816bf9cb0b2e6b9b147c253ccd06865.

## Global arguments

Write \(A(T)=\operatorname{Tr}(Q_T)_-\), \(\delta=\sup(\Re\rho-1/2)\), and use \(x=e^T\). The paper identifies the actual log exponent on the continuum, the original left mesh, smaller grids, terminal lag tests and local prime variance. These identities supply rigorous tests for hidden assumptions in the following routes.

### 1. Positive majorants

Seek a decomposition \(Q_T=P_T-N_T\) with positive trace-class terms and \(\operatorname{Tr}N_T\le e^{o(T)}\). The exact minimum is \(A(T)\), attained by the negative part. Thus a majorant with unrestricted complexity already encodes the goal. A constructive upper bound follows by dropping the nonnegative real modes in the zero expansion and bounding the remaining trace norms by \(T\sum |c_z|e^{|d_z|T}\) over nonreal locations. The known zero-free region gives the saving in analytic-audit.md §7. The exponent of that upper bound still tends to 1/2. On the arithmetic side the shifted digamma part is a positive kernel. Dropping it throughout loses cancellation. A signed prime term with zero diagonal but a nonzero lag cannot itself have either sign as an operator on every grid, by the two-by-two determinant. The unreflected positive-location prime sum and its reflection in the unshifted formula illustrate this because the support radius is below log 2.

### 2. Dual variational tests

The supremum over positive contractions of minus the pairing is exact. For a matrix of polynomial size with maximum absolute entry \(b\), the elementary upper bound is \(n^2b\) by the row norm and dimension. A pair of coordinates gives the lower bound \((|c|-d)_+\) for diagonal \(d\). Although a single pair generally misses extensive negative mass, the maximum over terminal pairs already has the full exponent here. A uniform dual estimate would therefore have to bound those pairs. Conversely the local isolation theorem means a subexponential terminal maximum on an unbounded sequence implies all the stronger conclusions. This reduction relies on the analytic origin of the kernel.

### 3. Multiscale compensation

Parseval for the odd compensated primitive gives a positive residual energy after subtracting known squares. It is effective at finite height. The paper also decomposes the prime-only variance into weighted differences of means on a dyadic tree. The final level contributes \(O(T^2 e^{-T})\). All levels with cell length at most \(\sqrt x\) have individual bound \(O(T^2)\) by counting integers. The maximum over the remaining \(O(T)\) levels carries exponent \(\delta\) after division of its logarithm by \(2T\). A subexponential estimate uniform on those coarser levels is exactly sufficient. Controlling each fixed level with constants depending arbitrarily on level cannot be substituted. For example a triangular array with its only nonzero element \(e^T\) at level \(\lfloor T/4\rfloor\) passes every fixed-level asymptotic test.

### 4. Local sections and extension

For a positive definite block \(C\) the extension with last column \(v\) and diagonal \(d\) is positive precisely when \(v^*C^{-1}v\le d\), by completing the square. A positive old block supplies no such bound on the prescribed new lags. Identity Toeplitz sections up to size \(n\) extend to an indefinite matrix if lag \(n\) is 2. The same issue affects positive-definite interval extension. The generalized Schur step and the backward displacement test overcome finite precision, leaving the global pivot condition undetermined. On the actual schedule a subexponential sequence of total positive lifts would imply the target, while strict success at every horizon is more than the reduction needs.

### 5. Doubling

The dual formula gives \(2A(T)\le A(2T)\le2A(T)+\|X_T\|_1\). The off-diagonal cost has log exponent \(\delta\) on scale \(2T\), by the upper expansion and the actual limit for \(A\). An independent subexponential cross estimate would suffice but has the same content as the objective. Even a recurrence \(A(2T)\le C A(T)+e^{o(T)}\) with fixed \(C\) would be decisive, because for positive exponent the left side would outgrow the right. Nothing in Toeplitz displacement bounds the newly exposed long lags in this way.

### 6. Keeping cancellation

After pole cancellation the main density has zero convolution in the exterior. Integration by parts turns the filtered sum into a test of the local prime discrepancy modulo constants. This avoids an exponentially expensive triangle inequality. In fact on a fixed width window the uncentered main term alone has squared weighted size of order \(x\), and even its variance modulo constants has that order by scaling \(v=xu\). The desired bound is subexponential in \(\log x\). The exact pair-increment formula in the paper retains the subtraction before squaring. An estimate discarding the cross term cannot reach the goal. The periodic archimedean image has positive values but its individual hyperbolic cosine kernels have a negative determinant on two points, so it cannot be dropped by an order argument.

### 7. Filters and schedules

A filter that vanishes at an off-line zero can hide the obstruction. Normal convergence and a nonvanishing infinite tail prove that this does not happen for the fixed smoother. For a varying filter, pointwise nonvanishing alone is insufficient. Multiplying all weights by \(e^{-T}\) is a counterexample to preserving the log exponent. The finite-filter corollaries supply the necessary lower bound at every fixed nonreal point, an upper bound on strip growth, and a high-frequency cutoff. At bounded support they need \(O(T/\log T)\) terminal lags. With widening support one can prescribe arbitrarily slow divergence of the scale parameter. The sample count and support trade off. The first horizon at which a given hypothetical zero must be visible is uncontrolled.

### 8. Alternative local inequality

For a concrete test take \(T=2^j\), \(w=1/\log T\), \(j\ge2\). Theorem 1 permits removal of any earlier prime count. Subexponential variance along even a subsequence would force \(\delta=0\). The upper estimate already proved is \(O((1+T)^4 e^{2\delta T})\). Substituting zero for the unknown exponent would be circular. The single missing arithmetic lemma may be phrased as a uniform \(x^{o(1)}\) bound on the weighted sums of squared contrasts on all the coarse levels above. A concrete next line of inquiry is to expand these contrasts with their exact signed weights before applying prime-pair estimates, checking the size of the main term and diagonal separately. No independence or unproved pair distribution has been used.

## Continuum reconstruction experiments

**Where the previous loss entered.** On a restricted interval the periodic waves are highly nonorthogonal. A signed pair of oppositely weighted frequencies 0 and \(2\pi/L\) costs at most \(4\pi T^2/L\) by the difference of rank-one factors, whereas dropping the positive wave costs \(T\). The ratio can be arbitrarily large. The older endpoint treatment also requires bounding one-sided basis norms. The new calculation pads the interval and keeps the entire signed polynomial and the image in a common Gram calculation. Only the interpolation differences use absolute weights. A single inequality works for all centered orders by the symbol proof in the paper.

**Concentration alternative.** Let \(W\) have columns \(L^{-1/2}e^{2\pi ikx/L}\) restricted to the interval, \(|k|\le K\), and \(C\) be diagonal with signed weights. Then \(G=W^*W\) lies between zero and identity and has trace \((2K+1)T/L\). Its leading spectral projection \(P\) of rank \(r\) gives a prolate compression. Write \(a=\operatorname{Tr}(PG)\), \(b=\operatorname{Tr}((I-P)G)\). Hilbert–Schmidt multiplication on the two cross terms and the discarded square gives
\[
 \|WCW^*-WPCPW^*\|_1\le\|C\|(2\sqrt{ab}+b).
\]
This is a certified inequality with no numerical eigenvalue assumption. But \(b\ge (2K+1)T/L-r\). For \(K=65536,\ T=12,\ L=217/8\), achieving \(b<1\) even requires rank at least 57,986 by this estimate. This is a limitation of this unweighted method. A frequency-dependent compression might do better. The actual padded calculation uses 29,378 nodes and a rank-two displacement, without computing a prolate eigensystem.

**Error accounting.** Table 2 and the integer receipts split the diagonal lift, coefficient widths, interpolation, low and high images, and omitted prime modes. The diagonal lift includes the chosen shift, a row sum of lag radii and the displacement backward error. In the stronger run the coefficient widths cost about \(8.34\,10^{-25}\) and the diagonal transfer \(6.91\,10^{-25}\) or less. Shrinking only the omitted prime bound cannot materially improve this result. The vector of 2,048-mode block charges in high.json is in coefficient units rounded upward before multiplication by \(T/L\). Its field named negative counts charges from intervals with a negative lower endpoint. It is diagnostic and never used to subtract error. In the grids, retaining residue classes and the sine numerators removed the last inconclusive test at \(T=16,m=128\).

**Why the result does not prove continuum positivity.** No positive lower spectral gap is available on the complement of a finite-dimensional approximation. For any mesh \(1/m\), the translation-invariant perturbation \(-\varepsilon(1-\cos(2\pi m t))\) is invisible on every sampled lag yet gives a negative quadratic form on constants for an integer horizon. Its trace norm is at most \(2\varepsilon T\). This is a counterexample to the general inference even at arbitrarily small error. For the particular arithmetic kernel an independent order bound on the remaining complement would be needed. The separate finite-height comparison gives a much smaller upper bound by importing additional information and still cannot prove a sign.

## Computational stopping rule

The certified ladder completed through 16 with a common final cutoff 65,536. A second path through 32,768 at 16 recovered the same high-cutoff output by cache reuse. Only the single high-cutoff run at 16 enters the timing summary. A larger direct run would increase the sieve range by a factor close to \(e\) per unit of horizon without addressing uniformity. The next numerical priority is an implementation of the tilted summatory method with practical constants and independent overlap against the sieve. The paper proves its polynomial bit cost but reports no implementation or empirical speedup for it.
