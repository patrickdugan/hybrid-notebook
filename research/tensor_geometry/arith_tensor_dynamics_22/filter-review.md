# Independent check of the finite-filter corollary

I checked the finite-filter argument against the normalization of the local isolation lemma, the endpoint convention for \(M_{T,m}\), and the tilted arithmetic evaluator. No counterexample or missing uniformity assumption emerged. This is a mathematical review by a second model, with no formalization or numerical execution of the proposed evaluator.

## Spectral estimate

Let \(S_T(z)=\operatorname{sinc}^{2T}(z/(8T))\). On \(|\Im z|\le1/2\) the uniform-probability transform gives \(|S_T|\le e^{1/8}\). If \(|\Re z|>64T\), each factor has modulus at most \(e^{1/(16T)}/8<1/4\). For any fixed \(z_0\), \(S_T(z_0)=1+O_{z_0}(T^{-1})\) by the Taylor expansion at zero. These facts give a uniform absolute spectral mass bound, a bounded diagonal and no loss of a fixed nonreal target. When \(\delta=0\), the upper bound and logarithmic nonnegativity suffice.

For \(\delta>0\), fix a nonreal \(z_0\) with \(d_0>0\) before increasing \(T\). At \(h=1/(256T)\) and \(Y=64T\), \(hY=1/4\), so the quotient \((e^v-1)/v\) with the removable value at zero has modulus bounded below on the whole needed disk \(|v|\le1\). Thus every normalization denominator for the polynomial is at least \(c_{z_0}h\). The bound needs only separation from the fixed target, irrespective of clustering among the other zeros. The fixed-line density exponent is less than one, so \(D=O_{z_0}(T^\theta\log^5 T)=o(T/\log T)\). This eventually fits the prescribed last index. The coefficient norm grows by at most \(\exp(O_{z_0}(D\log T))=\exp(o(T))\).

The phase \(e^{-ijhz}\) eliminates exactly the nominated frequencies. All lags are nonnegative and at most \(T\). The high-frequency and low-displacement remainders are therefore negligible compared to the target \(e^{d_0T+o(T)}\). Taking the lower limit before the supremum over fixed targets is essential. The procedure does not need the polynomial or the zeros to evaluate the lags.

The lag \(T-j/m\) is realized by the distinct indices \(0,Tm-j\) of the endpoint-including matrix, including \(j=0\). Its two-point lower bound survives division by \(m\), since \(\log m=o(T)\). The upper bound uses \((Tm+1)/m=T+1/m\). Under RH the sample modulus is at most the diagonal by the nonnegative real spectral weights. The two rounding errors of \(1/8\) cost at most \(1/4\) in the comparison. Acceptance implies a true maximum at most \(F_T(0)+3/4\), uniformly bounded. Consequently, if RH fails, all sufficiently large horizons reject. No particular rejecting horizon is established.

## Arithmetic cost

The convolution adds exactly \(1/4\) to the original support radius \(1/2\) and does not increase the real-space \(L^1\) or sup norm. At \(\ell=3/4\), the multiplier on \(|\Im z|\le3/2\) is bounded by \(5e^{9/8}<16\) including the spline. The prime image prefactor for one sign is at most \(80e^{5\ell/2}\), so summing both signs and the geometric first moment still fits \(10^4(T+M+1)e^{T/2-M}\). The gamma image starts at \(5/2\) because the pole filter is unchanged. Both image bounds are below \(2^{-9}\) at \(M=32(T+5)\).

The cutoff gives \(\omega_{K_0}=2\pi\,2^{16}T<2^{20}T\), hence \(8T/\omega_{K_0}<2^{-15}\). The stated tail estimate is bounded by
\[
 \frac{2^{-2}}{(2\pi)^3T^2}\left(e^{3/2}2^{-30}\right)^T<2^{-9}.
\]
A finite power needs at most \(2T\) multiplications with polynomial logarithmic size on this strip. Its nonzero sinc denominators are at least \(1/(8TM)\) in modulus. The zero case is recognized from the frequency index and shift. The same polynomial precision argument therefore applies. The three errors below \(2^{-9}\), retained-series error \(2^{-6}\) and rounding error \(2^{-7}\) sum to less than \(1/8\). The \(O(T^2)\) count is the number of shared frequencies, separate from total bit operations and per-lag summation cost.

## Trading support for samples

I also checked the extension with integer \(1\le l\le T\), \(l\to\infty\), and \(2T\) uniform factors of radius \(1/(8l)\). This extension changes the arithmetic support to \(\ell=1/2+T/(4l)\). No comparison of the numerical values of two such filters is required. At a fixed nonreal target the new multiplier may decay to zero. Its **log modulus** is \(O_z(T/l^2)=o(T)\) by the local expansion of \(\log\operatorname{sinc}\), which suffices. The strip mass and diagonal grow by at most \(e^{T/(8l)}=e^{o(T)}\). The high-frequency suppression \(4^{-2T}\) still holds above \(64l\).

With \(h=1/(256l)\), the separation argument remains valid. The number of eliminated frequencies is at most \(O_{z_0}(l^\theta\log^5(2l))=o(l/\log l)\), enough to fit \(J_l\). This is an upper bound only. The log coefficient norm is \(o(l)\), hence \(o(T)\), even for very slowly growing \(l\). The target dominates both the low-displacement remainder \(e^{d_0T/2+o(T)}\) and the high-frequency remainder. Since the diagonal is at most subexponential and \(\log m=o(T)\), the same matrix and rounded decision conclusions hold.

The enlarged support preserves the sup norm bound of 40 by probability convolution. With \(M=32(T+5)\), \(M-T-\ell\ge30.75T+159.5\), so negative images vanish and the gamma image estimate has ample margin. The positive prime images are bounded by \(10^4(T+M+1)e^{T/2-M+5\ell/2}\), below \(2^{-9}\) even at \(l=1\). The frequency tail in the corollary is at most
\[
 2^{-2}(2\pi)^{-3}l^{-2}(e^{15/8}2^{-30})^T<2^{-9}.
\]
The retained symbol growth \(e^{3T/(8l)}\) also has only \(O(T)\) bits of logarithmic magnitude, covered by the precision budget. Nonzero extra sinc arguments are bounded below in modulus by \(1/(8Ml)\), and one may retain \(\Omega=2^{20}T\). Thus \(O(Tl)\) frequencies suffice at constant output accuracy. The complexity statement takes \(T,l\) as inputs. For a single algorithm taking \(T\) alone one should specify a computable schedule, as in the given \(l=1+\lfloor\log_2 T\rfloor\) example.
