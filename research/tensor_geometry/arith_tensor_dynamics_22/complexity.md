# Polynomial bit cost of the compact smoothed arithmetic trace

This appendix gives a constructive complexity bound. The algorithm below
uses a different Fourier period and different symbols from the finite
prime-enumeration implementation. Its large deliberately conservative
constants are only for the proof. No execution time or numerical receipt
is inferred from this argument.

## Statement and conventions

Let \(T\ge1\) be an integer, \(|t|\le T\) a rational of input bit
length \(L_t\), and \(b\ge1\) the requested absolute accuracy in bits.
For the ATD-17 compact smoothed kernel there is a deterministic algorithm
returning a dyadic \(q\) with \(|B_S(t)-q|\le2^{-b}\) in a number of bit
operations polynomial in \(T+b+L_t\). Here **the horizon is measured by
its value**, as for unary input. This is not a polynomial bound in
\(\log T\). The procedure uses no zeta zeros or conjectural cancellation.

Write \(K=G*\mu\) and
\[
 D(z)=H(z)S(z)=\int K(u)e^{izu}\,du,\qquad
 H(z)=\mathrm{sinc}^4(z/16)(2\cosh(1/8)-2\cos(z/4)),\qquad
 S(z)=\prod_{j\ge1}\mathrm{sinc}^2(z/(64j^2)).
\]
Here \(\mathrm{sinc}(z)=\sin(z)/z\) with removable value 1.
The probability spline \(g\) is the convolution of four independent
uniform probabilities on \([-1/16,1/16]\), regarded as a density.
The signed filter is \(G=2\cosh(1/8)g-g(\cdot+1/4)-g(\cdot-1/4)\).
The measure \(\mu\) is the probability convolution of two independent
uniforms of radius \(1/(64j^2)\) for each \(j\ge1\).
In particular \(K\) is even, has support radius less than
\(\ell=9/16\), and satisfies \(\|K\|_1\le5\) and
\(\|K\|_\infty\le40\). The bounds follow by convolution contraction,
using the initial uniform density bound 8. Also \(D(\pm i/2)=0\).

The explicit formula in the paper, equivalently
[Chirre and Gonçalves, Proposition 5](https://arxiv.org/pdf/2103.06237#page=3)
applied to \(D(z)\cos(tz)\), gives
\[
 \begin{aligned}
 B_S(t)&=\mathcal A(t)-L(t)-L(-t),\\
 \mathcal A(t)&=\frac1{2\pi}\int_{\mathbb R}D(r)a(r)e^{-irt}\,dr,
 &a(r)&=\Re\psi(1/4+ir/2)-\log\pi,\\
 L(x)&=\sum_{n\ge2}\frac{\Lambda(n)}{\sqrt n}K(x-\log n).
 \end{aligned} \tag{1}
\]
The summation in (1) is formally finite by support. The algorithm does
not enumerate it. The raw gamma symbol \(a\) is used directly, so the
central subtraction and compensating density in the other representation
must **not** be inserted again. The sign of the inverse transform in
(1) fixes the sign of the zeta ordinate below.

## 1. A shifted periodic sum with controlled images

Put \(\lambda=3/2\), \(\phi(y)=e^{-\lambda y}K(y)\),
and periodize \(\phi\) with period \(M>T+3\).
For \(\omega_k=2\pi k/M\) the coefficient multiplying
\(e^{-i\omega_k y}\) is \(D(\omega_k+i\lambda)/M\).
Absolute convergence follows already from the fixed spline factor
and the bounded transform of the compact probability in this strip.
Substituting this series into
\[
 L_M(x)=e^{\lambda x}\sum_{n\ge2}
       \frac{\Lambda(n)}{n^2}\sum_{j\in\mathbb Z}\phi(x+jM-\log n)
\]
gives
\[
 L_M(x)=\frac{e^{\lambda x}}{M}
      \sum_{k\in\mathbb Z}D(\omega_k+i\lambda)
        \left(-\frac{\zeta'}{\zeta}(2-i\omega_k)\right)e^{-i\omega_k x}.
 \tag{2}
\]
Both series are absolutely summable after substitution, since
\(\sum_{n\ge2}\log(n)/n^2<2\). The identity for the logarithmic
derivative follows from the absolutely convergent Euler product at
real part 2. There is no movement through a zeta pole. The term \(j=0\)
recovers \(L(x)\) since \(n^{-2}e^{\lambda\log n}=n^{-1/2}\).
For \(|x|\le T\) terms with \(j<0\) vanish. A positive image requires
\(n\ge e^X\), \(X=x+jM-\ell>2\). Monotone integral comparison gives
\[
 \sum_{n\ge e^X}\frac{\log n}{n^2}
    \le Xe^{-2X}+(X+1)e^{-X}\le2(X+1)e^{-X}.
\]
Using \(\|\phi\|_\infty\le40e^{\lambda\ell}\) and summing the
geometric series and its first moment proves
\[
 |L_M(t)-L(t)|+|L_M(-t)-L(-t)|
   \le 10^4 (T+M+1)e^{T/2-M}. \tag{3}
\]
In particular the external factors at \(t\) and \(-t\) must be kept
separate. Simply replacing the ordinary prime series with an unweighted
periodic one would not converge.

For the gamma integral use the real periodization
\[
 \mathcal A_M(t)=\frac1M\sum_{k\in\mathbb Z}
            D(\omega_k)a(\omega_k)e^{-i\omega_k t}.
 \tag{4}
\]
For \(|x|>\ell\), the digamma integral gives
\[
 \mathcal A(x)=-\sum_{j\ge0}D(i r_j)e^{-r_j |x|},
                 \qquad r_j=2j+1/2.
\]
To see this, subtract \(\psi(1/4)\) inside the symbol. The resulting
integral over \(v>0\) has factor \(e^{-v/2}/(1-e^{-2v})\) multiplying
\(2K(x)-K(x+v)-K(x-v)\). The constant term is supported on the
support of \(K\). Outside that support expand the geometric series and
translate the surviving integral. The positive distance from the
singularity and \(\|K\|_1\le5\) justify absolute summation.
The \(j=0\) term vanishes by the pole filter. Thus
\[
 |\mathcal A(x)|\le
    5\,e^{-5(|x|-\ell)/2}/(1-e^{-2(|x|-\ell)}).
\]
Continuity and this exponential decay give a uniformly converging
periodization on compact intervals. Integrating it over a period
gives the coefficients in (4), absolutely summable by the bounds below.
Uniqueness of Fourier coefficients therefore identifies (4) with
\(\sum_j\mathcal A(t+jM)\). The noncentral images cost at most
\[
 \frac{10e^{-5(M-T-\ell)/2}}
 {(1-e^{-2(M-T-\ell)})(1-e^{-5M/2})}. \tag{5}
\]

## 2. A polynomial frequency budget

Use the following explicit schedule, in which \(d\) is a number of
sinc pairs and \(K_0\) is a Fourier cutoff, distinct from the kernel
\(K\).
\[
 B=T+b+2,\qquad M=d=32B,\qquad K_0=32Md^2,\qquad
 \Omega=256d^2.
\]
The right sides of (3) and (5) are each smaller than \(2^{-b-6}\).
All retained frequencies have \(|\omega_k|\le\Omega\).
For the omitted frequencies \(|\omega_k|\ge128d^2\).
The elementary bounds
\[
 |\mathrm{sinc}(\alpha z)|\le e^{\alpha|\Im z|}
       \min(1,1/(\alpha|z|))\qquad(\alpha>0)
\]
follow from the uniform probability transform and the sine formula.
Apply the second option to the four fixed spline factors and the first
\(d\) pairs, the first option to the remaining pairs. For \(z=\omega+iy\),
\(|y|\le3/2\), this yields
\[
 |D(z)|\le 5 e^{(3/2)\ell}16^4 |\omega|^{-4}4^{-d}
       \le 2^{21}|\omega|^{-4}4^{-d}
       \qquad (|\omega|\ge128d^2).
\]
At all retained frequencies \(|D(z)|\le 5e^{(3/2)\ell}<16\).
The series for \(\psi(u)-\psi(1/4)\) at \(u=1/4+i\omega/2\)
gives \(|a(\omega)|\le16(1+|\omega|)\), using
\(\sum_{j\ge0}(j+1/4)^{-2}\le20\) and
\(\psi(1/4)=-\gamma-\pi/2-3\log2\).
The logarithmic derivative in (2) has modulus below 2 by its series.
Since
\[
 \frac1M\sum_{|k|>K_0}|\omega_k|^{-3}
 \le\frac{M^2}{(2\pi)^3 K_0^2}\le1,
\]
the sum of the three Fourier tail errors is bounded by
\(2^{30} e^{3T/2}4^{-d}<2^{-b-6}\).
This proves an \(O((T+b)^3)\) bound on the number of terms before
accounting for the work per term. The \(k=0\) terms in (2) and (4)
must be retained. The zero-mass convention for a compensated prime
measure is not in effect here.

## 3. Values of the symbols at polynomial bit cost

Here are finite formulas and truncation bounds for each retained term.
All symbols use common evaluation lengths given by
\[
 R=4M+\lceil\log_2(\Omega+10)\rceil+64,\qquad
 J=64(R+\Omega+10).
\]
Thus \(R=O(B)\), \(J=O(B^2)\). In the following estimates
\(J<2^{R/2}\) and \(J\ge64R\). All Euler–Maclaurin applications
retain terms through \(B_{2R}\). The periodic Bernoulli polynomial
divided by \((2R)!\) has supremum at most \(4/6^{2R}\) by its
Fourier series. The error in the sum is therefore at most this
constant times the integral of the absolute \(2R\)-th derivative.
This usage allows complex summands. See also
[Johansson, §§2–3](https://arxiv.org/pdf/1309.2877)
for rigorous Euler–Maclaurin evaluation of zeta derivatives.
The explicit bounds here suffice without a black-box zeta evaluator.

### Zeta logarithmic derivative

For \(s=2-i\omega_k\) compute the finite expression
\[
 Z_R(s)=\sum_{n=1}^{J-1}n^{-s}
       +\frac{J^{1-s}}{s-1}+\frac{J^{-s}}2
       +\sum_{l=1}^R\frac{B_{2l}}{(2l)!}
             (s)_{2l-1}\,J^{1-s-2l},
\]
where \((s)_j\) is the rising factorial. Also compute its derivative
by the product rule, with \((n^{-s})'=-(\log n)n^{-s}\).
In the whole disk \(|v-s|\le1/2\), the remainder satisfies
\[
 |\zeta(v)-Z_R(v)|\le
 \frac{4|(v)_{2R}|J^{1-\Re v-2R}}
      {6^{2R}(\Re v+2R-1)}
 \le 4\cdot64^{-2R}.
\]
Indeed \(|v|\le\Omega+3\) and
\(|(v)_{2R}|\le(\Omega+3+2R)^{2R}\).
Cauchy's derivative estimate doubles that error for the derivative at
the center. The Euler product gives
\(|1/\zeta(s)|\le\sum_{n\ge1}n^{-2}<2\), while
\(|\zeta'(s)|\le\sum_{n\ge2}(\log n)/n^2<2\).
Consequently \(|Z_R(s)|>1/4\), and division to form
\(-Z_R'(s)/Z_R(s)\) introduces an analytic error below \(2^{-4R}\).
Thus possible zeros of zeta elsewhere have no bearing on the
conditioning of this division.

### Real part of the gamma symbol

For \(u=1/4+i\omega_k/2\), \(X=J+u\), use
\[
 \psi(u)=-\sum_{j=0}^{J-1}\frac1{j+u}
       +\log X-\frac1{2X}
       -\sum_{l=1}^R\frac{B_{2l}}{2l\,X^{2l}}+\mathcal R,
 \qquad
 |\mathcal R|\le\frac{4(2R-1)!}{6^{2R}(J+1/4)^{2R}}
       <2^{-4R}.
\]
This follows by Euler–Maclaurin applied to \(1/(x+u)\)
between \(J\) and infinity after subtracting the logarithmic
divergence. Explicitly use
\(\psi(u)=\lim_{N\to\infty}(\log N-\sum_{j=0}^{N-1}(j+u)^{-1})\).
The integrated derivative bound uses \(|x+u|\ge x+1/4\).
Only \(\Re\log X=\tfrac12\log((\Re X)^2+(\Im X)^2)\) is needed.
Subtract \(\log\pi\) as in (1).

### Complex compact multiplier

Evaluate the first \(J\) sinc pairs directly. For \(z=0\), set the
sinc factors to 1 symbolically. For every other argument used here
the nonzero size of \(z\) is at least \(1/M\).
Tiny sine values cause no division by a sine, and no logarithm of
any prefix factor is taken.

For the tail let \(Y=z/(64J^2)\), \(q=|Y|^2/9\), and
\(Z_p^*(J)=\sum_{j>J}(J/j)^p\).
The local branch at the origin satisfies
\[
 -2\log\mathrm{sinc}(v)=\sum_{l\ge1}c_l v^{2l},\qquad
 c_l=\frac{2\zeta(2l)}{l\pi^{2l}}
    =\frac{(-1)^{l+1}2^{2l}B_{2l}}{l(2l)!}.
\]
These are Taylor coefficients, obtained from the sine product or
the power series of its logarithmic derivative. They are positive
rationals and bounded by \(4/(l\,9^l)\).
The product after its prefix is the exponential of
\(-\sum_{l=1}^R c_lY^{2l}Z_{4l}^*(J)\) up to a log error at most
\[
 \frac{4J q^{R+1}}{(R+1)(4R+3)(1-q)} .
\]
This follows by absolute summation and
\(Z_{4l}^*(J)\le J/(4l-1)\). Here \(q\le 1/(9\cdot64^2 J^2)\)
since \(|z|\le\Omega+2<J\). The entire log-tail modulus is below
one and the omitted log terms have sum below \(2^{-8R}\).
The use of a local branch is valid even if a prefix factor vanishes.

For \(p=4l\), \(1\le l\le R\), use the scaled sum
\[
 Z_p^*(J)=\frac{J}{p-1}-\frac12+
 \sum_{a=1}^R\frac{B_{2a}}{(2a)!}
          \frac{(p)_{2a-1}}{J^{2a-1}}+\mathcal E_p,
 \qquad
 |\mathcal E_p|\le
 \frac{4(p)_{2R-1}}{6^{2R}J^{2R-1}} .
\]
This is the same Euler–Maclaurin bound on \((J/x)^p\) after removing
the \(j=J\) endpoint. Since \(p+2R\le6R\), the error is at most
\((4/6)64^{1-2R}\). The absolute sum of all coefficients multiplying
these errors is at most \(4q/(1-q)<1\).
After exponentiation and multiplication by the prefix and the fixed
filter, the absolute error in \(D\) is below \(2^{-4R}\).
For example, use the derivative bound \(e^2\) on the disk of radius 2
for the exponential and \(|H(z)\prod_{j\le J}\mathrm{sinc}^2(z/(64j^2))|
\le5e^{(3/2)\ell}<16\).

Combining these symbol errors, the total error in the three finite
series is bounded by
\[
 \frac{2K_0+1}{M}\, 2^{10}(1+\Omega)
       e^{3T/2} 2^{-4R}<2^{-b-6}.
\]
This uses the product difference inequality with the previously proved
symbol bounds. It accounts for analytic truncation only. Finite-precision
evaluation is treated next.

## 4. Bit operations and termination of outward evaluation

The preceding finite expressions can first be viewed as exact real
circuits made of arithmetic, logarithms of positive reals, complex
exponentials and sines. There are \(O(K_0(J+R^2))\) scalar gates
using direct products and a running derivative for the rising
factorials, or more generally a polynomial number for any literal
unrolling of the displayed sums. Moduli of **all** intermediate
quantities are bounded by \(2^{\mathrm{poly}(B+L_t)}\). Nonzero
denominators and positive log arguments are bounded below by
\(2^{-\mathrm{poly}(B+L_t)}\). Here are constructive checks on these
bounds.

* Bernoulli numbers can be formed exactly by the binomial recurrence
  \(\sum_{j=0}^{k}\binom{k+1}{j}B_j=0\) for \(k\ge1,\ B_0=1\).
  Their denominators divide \((k+1)!\) by induction. Their magnitudes
  are bounded by factorials up to an absolute factor from the
  Fourier bound, with \(B_1=-1/2\). These data and all factorials and
  integer powers have polynomial bit size. Exact rational sums for
  the scaled power tails also have polynomial bit size, even using
  the product of the polynomially many denominators.
* Every rising factorial has at most \(2R\) factors of modulus
  \(O(J+R)\), and product-rule derivatives have at most \(2R\) such
  products. Real and imaginary parts can be handled separately.
  Compute complex reciprocals by dividing by squared moduli. The
  denominators \(s-1,\ j+u,\ X,\ Z_R(s)\) have moduli at least
  \(1/4\). All nonzero sinc denominators have modulus at least
  \(1/(64MJ^2)\). The removable zero case is identified from the
  frequency index and choice of shift.
* The inputs to exponentials and sines have **polynomial absolute
  size**, e.g. \(\Omega T\) for phases, \(O((\Omega+R+1)\log J)\)
  for complex powers and at most 2 for the product tail log.
  The input \(t\) is read exactly or enclosed by adjacent dyadics.
  Its denominator need not be small. No gate divides by \(t\).
  Products of the \(J\) sinc factors have even their partial products
  bounded by strip estimates. Bounding each factor separately by
  its numerator bound times the reciprocal bound would also give
  polynomial bit size.

For an explicit rounding algorithm, enclose the **finite expressions**
by outward dyadic interval arithmetic, with \(p\) fractional bits,
doubling \(p\) until enclosure width is at most \(2^{-b-3}\).
Retry at higher precision if any denominator still encloses zero or
if an elementary function's domain check fails. Keep the analytic
error bounds above separate until the final step. Enclosing a real
or complex elementary value at a dyadic midpoint to error \(2^{-p}\)
takes polynomial bit cost. For example, for \(|z|\le A\) with
integer \(A\) polynomial in the input, the exponential series through
\(N-1\) has remainder bounded by
\(e^A(eA/N)^N\) for \(N\ge1\).
Taking \(N\ge 8(A+p+1)\) suffices. This also gives the sine by
the two complex exponentials. A positive logarithm can be reduced
by an integer power of two to an argument in \([1,2]\) and computed
by \(2\operatorname{atanh}((x-1)/(x+1))\), with ratio at most \(1/3\).
The same series computes \(\log 2\). Allow \(O(\log(2+|k|))\)
additional bits before scaling by a power index \(k\).
Machin's formula and the alternating arctangent series compute
\(\pi\). Polynomially many rational Taylor terms on dyadic or rational
data of polynomial bit length have polynomial bit cost even with
schoolbook arithmetic. For interval arguments, add a derivative
bound times the argument radius, using \(e^{A+1}\) or an integer
upper bound for the exponential and sine on a radius-one enlargement,
and the reciprocal lower endpoint for a positive logarithm.

To verify termination in polynomial time, let \(g\) be the polynomial
number of gates. Take \(P\) polynomial in \(B+L_t\) large enough
to dominate the binary lengths of the bounds in the three checks,
the modulus bounds on exponential and sine **arguments**, and
a fixed constant. Such a bound can be calculated by using
\(2R\log_2(2J+2R)\) for log sizes of rising factorials, adding
lengths along products, and adding the log of the number of terms
to the maximum length in each explicit sum. On neighborhoods of
radius \(2^{-P-3}\) of the exact intermediate values, the singular
denominators stay separated and the width amplification per gate
is at most \(2^{O(P)}\), by the product and reciprocal inequalities
and the derivative bounds just given. The added rounding and elementary
enclosure widths per gate are \(O(2^{-p})\). Induction thus bounds the
widths by \(2^{-p+O(gP)}\), remaining inside those neighborhoods
throughout for \(p\ge b+O(gP+P)\). To avoid pathological intermediate
sizes on early low-precision trials, abort a trial and double \(p\)
if an interval exceeds the crude magnitude caps by a factor two,
or if an elementary argument exceeds its preliminary bound by one.
No such abort occurs on sufficiently precise trials by the same
induction. All trials together cost polynomially many bit operations.
No decision about the sign of an arbitrarily small sine or eigenvalue
enters this termination argument.

Finally widen by the separately bounded analytic errors, take the
midpoint and round it to the nearest multiple of \(2^{-b}\).
The four errors bounded by \(2^{-b-6}\) each, plus finite evaluation
and this last rounding, give total absolute error below \(2^{-b}\).
An enclosing rational interval can instead be retained. This proves
the stated complexity claim.

## 5. Rational finite decisions and trace approximation

On the ATD-17 left-endpoint grid use
\[
 n=6144T(T+1)^3,\quad \Delta=T/n,\qquad
 M_{ij}=B_S((i-j)\Delta),\quad 0\le i,j<n.
\]
Here the symbol \(M\) denotes the exact matrix, not the Fourier period.
Compute one dyadic per absolute lag, reusing it in the symmetric
Toeplitz matrix \(A\). The lag bit lengths are \(O(\log(2T))\).
If entry error is at most \(\epsilon=2^{-b}\), the row bound and
trace Lipschitz inequality give
\[
 A-n\epsilon I\preceq M\preceq A+n\epsilon I,\qquad
 |\Delta\operatorname{Tr}M_- -
      \Delta\operatorname{Tr}A_-|
       \le n^2\Delta\epsilon=nT\epsilon .
 \tag{6}
\]
Choose \(b=\lceil\log_2(2nT)\rceil\). Then the rational decision
\[
              A+n\epsilon I\succeq0 \tag{7}
\]
is necessary if \(M\succeq0\), and acceptance implies
\(\Delta\operatorname{Tr}M_-\le 2nT\epsilon\le1\).
Rejection certifies a genuinely negative direction of \(M\).
Acceptance by itself leaves room for a small negative part.
The matrix in (7) can be cleared of powers of two and tested by
exact symmetric elimination. A nonzero diagonal pivots in one step.
If all diagonals vanish but an off-diagonal is nonzero, the corresponding
two-coordinate form is indefinite. An all-zero residual is semidefinite.
For general inertia queries use the invertible two-coordinate pivot
when necessary. The Schur entries are ratios of minors of the original
matrix, by the bordered determinant identity after permutation. With
fraction reduction at each step their bit lengths are polynomial
by the determinant bound \(k!U^k\) for entries of magnitude at most
\(U\). This also covers small pivots and exact zeros.

More generally, to give an interval of absolute width \(2^{-p}\)
for the weighted negative trace, take
\(b=p+\lceil\log_2(8nT)\rceil\).
Use a rational row bound \(U\ge1\) on \(\|A\|\).
The symbol estimates give \(\log U=\mathrm{poly}(T+b)\).
Bisect the interval \([-U,U]\) for each ordered eigenvalue down
to width \(2^{-p}/(2T)\). The count of eigenvalues strictly below
the midpoint is the exact negative inertia of the shifted matrix.
Closed bisection intervals handle equality and multiplicity without
a separation estimate. This needs at most
\(O(n(p+\log U+\log T))\) inertia queries, each at polynomial bit
cost. Apply \(x\mapsto\max(-x,0)\) to those intervals and sum with
weight \(\Delta\). The width is at most \(2^{-p}/2\).
Widen by (6) on both sides, still giving width below \(2^{-p}\).

Thus the universal validity of (7) is equivalent to RH via the
ATD-17 criterion. If one uses the separately proved actual-limit
strengthening, even acceptance along any unbounded subsequence
suffices. Under RH the positive real spectral weights ensure acceptance
at every horizon. Conversely bounded weighted negative trace on such a
sequence forces zero limiting exponent. A single decision has
polynomial bit cost in the horizon. No estimate here proves acceptance
at arbitrarily large horizons, and the argument does not give an exact
polynomial decision for singularity or positivity of the unrounded
transcendental matrix in the absence of a certified gap.
