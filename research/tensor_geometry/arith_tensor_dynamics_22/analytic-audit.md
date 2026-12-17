# Independent analytical audit and alternative reductions

Review of the mathematical notes ATD-01 through ATD-19 at commit
`5ff0657f8816bf9cb0b2e6b9b147c253ccd06865` of patrickdugan/hybrid-notebook.
An independent model reviewer read the lineage and checked the mathematical
dependencies below. The review covers handwritten arguments. It does not
constitute human peer review, a source-code audit or a formal proof.
The extensions below are deductive arguments. No priority claim is intended.

## 1. Findings and scope

I found no fatal gap in the analytic implication from the stated
ATD-17 estimate to RH or its converse. The conclusion requires a bound for
arbitrarily large horizons. Neither the successful finite tests nor failed
strict-margin tests imply that bound. Section 3 strengthens the asymptotic
conclusion to a limit. Sections 4–6 give smaller tests. They shift the same
obstruction into other arithmetic quantities.

The logical path from the early papers is short.

* ATD-01 and 02 give finite analogies. The factorization by a Vandermonde
  matrix uses distinct spectral locations. The Galois symmetry and positive
  polarization needed for the finite metric do not produce a positive metric
  on the zero spectrum. In particular the fixed-temperature height criterion
  is too strong, even for the ordinary elliptic-curve examples. I use none
  of the claims about arithmetic tensor theory or purported solutions of
  other conjectures.
* ATD-03, 06, 07 and 11 give the explicit formula, the filter, the two
  separated intervals and the trace-class expansion. ATD-04 and 05 identify
  why damping or normal finite-mass compressions alone do not continue the
  positivity claim to zero damping.
* ATD-08 through 10 separate moment calculations from low-zero counting.
  Any conclusion that the truncated zero measure is positive needs a
  separate input about those zeros. The finite-height result is used only
  in the explicitly designated control below.
* ATD-12 and 13 give the central subtraction and compensation. The lower
  bounds in ATD-14 constrain a periodic extension objective. Its unrestricted
  finite-frequency truncation can be made zero by signed interpolation on
  a collar, a direct counterexample to using that objective without a tail.
* ATD-15 through 17 give compression, mass matrix bounds, Schur tests and
  high-order reconstruction. ATD-18 and 19 evaluate the further smoothed
  trace, including its alias. The 193-node test and the continuum bound
  refer to different operators.

## 2. Attempts to break the inherited proof

### Explicit formula and signs

Set \(a=1/16,\ b=1/4\), \(g=b_a^{*4}\) for the uniform probability
density \(b_a\) on \([-a,a]\), and
\(G=2\cosh(b/2)g-g(\cdot+b)-g(\cdot-b)\). Its transform for the
positive exponential convention is
\(H(z)=\mathrm{sinc}^4(az)(2\cosh(b/2)-2\cos(bz))\).
[Chirre and Gonçalves, Proposition 5](https://arxiv.org/pdf/2103.06237#page=3)
applies to \(h_t(z)=H(z)\cos(tz)\). For fixed real \(t\) this is even,
entire and \(O_t((1+|\Re z|)^{-4})\) in any fixed horizontal strip.
The paper's Fourier transform of this test at \(u/(2\pi)\) equals
\(\pi[G(u-t)+G(u+t)]\). Hence the prime term is
\(-G*\pi_{\log}\) where the logarithmic prime measure has both signs
and weight \(\Lambda(n)/\sqrt n\) per sign. The \(\log\pi\) term equals
\(-G(t)\log\pi\), and the pole term vanishes as \(H(i/2)=0\).
The sum of cosines equals the sum of exponentials by zero symmetry.
The use of the explicit formula is unconditional even though other
results in that source assume RH.

For \(\nu_0=\pi_{\log}-e^{|u|/2}du-2c_0\delta_0\) and
\(2c_0=\psi(5/4)-\log\pi\), note
\(G*e^{|u|/2}=-G*e^{-|u|/2}\) because their sum is a convolution
against the two annihilated exponentials. The transform of the decaying
density is \(1/(1/4+r^2)\), precisely the real correction in the
digamma recurrence at \(1/4+ir/2\). Thus the symbol of the background
in \(B=P-G*\nu_0\) is \(H(r)[\Re\psi(5/4+ir/2)-\psi(5/4)]\),
nonnegative on the real line by the digamma series.
This checks the factor of two, the sign of the compensating density and
the central subtraction.

The jump of the periodically extended odd primitive is \(-2d_0(R-)\).
In particular its derivative has mass zero. With the extra compact
smoothing, radius \(2\sum 1/(64j^2)=\pi^2/192<1/16\), the support of
\(G*\mu\) lies strictly inside \([-9/16,9/16]\). Thus at
\(R=T+9/16\) the endpoint atom cannot leak into an observed lag.
For \(r_j=2j+5/2\) the exterior coefficient of the background exponential
is \(-H(i r_j)S(i r_j)>0\) by the shift integral. Periodization adds
the corresponding cosh series, which must be **subtracted** from the
periodic answer. Pointwise nonnegativity of the alias cannot justify
dropping it. The kernel \(\cosh(r(x-y))\) on two distinct points has
determinant \(1-\cosh^2(r(x-y))<0\). By contrast the real-frequency
background tail is positive as a sum of nonnegative rank-one terms.
This verifies the one-sided distinction in ATD-19.

### Multiplicities, visibility and summability

Write \(z=(\rho-1/2)/i=\gamma-i d\). The open strip
\(|\Im z|<1/2\) uses the classical zero-free boundary at \(\Re\rho=1\)
and symmetry. The roots of the difference factor are
\(2\pi k/b\pm i/2\), all on the excluded boundary. Sinc zeros are
real. Repeated zeros at the same point all contribute identical weights,
so aggregation multiplies by a positive integer. Complex conjugate
locations are kept separate. For the infinite smoothing product the
deviation of the \(j\)-th factor from one is \(O_K(j^{-4})\) on each
compact set \(K\). Taking a logarithm only on the eventually small
deviations proves that the product has no extra zeros. Thus every
nonreal location survives. The real locations with zero weight may
simply be removed. Other real weights are positive.

Take \(c_z\) to be either the aggregated \(H\) or \(HS\) weight.
Classical \(N(X)=O(X\log(2+X))\) and strip decay give
\(\sum |c_z|(1+|z|^2)<\infty\). In particular each series
\(F(t)=\sum c_z e^{izt}\) converges normally on compact **real**
time intervals. This does not imply analyticity in complex time.
The rank-one kernel at \(z\) uses the vectors \(e_z,e_{\bar z}\)
in that order. Their \(L^2[0,T]\) norm product is at most
\(T e^{|d|T}\). Using two copies of a single complex-frequency vector
would give the wrong kernel and potentially double the exponent.
The trace series converges absolutely in trace norm and its diagonal
trace is \(T F(0)\). The same argument gives
\(\Delta\|M\|_1\le n\Delta e^{\delta T}\sum|c_z|\)
on an \(n\)-point grid in \([0,T]\), where \(\delta=\sup d\).

The ATD-11 uniqueness argument only needs absolute summability of the
coefficients of a putative null vector's exponential series, which follows
by Cauchy–Schwarz. Its Laplace transform continues normally off the
discrete poles. Removing repeated locations before taking residues is
essential. Density yields every fixed finite number of negative directions
eventually. It provides neither an effective horizon nor a trace lower
bound by itself. The variational identity
\(\operatorname{Tr}Q_-=\sup_{0\le A\le I}-\operatorname{Tr}(AQ)\)
follows by testing the negative spectral projection and bounding any
positive contraction against the two parts. It implies compression
monotonicity and the trace-norm Lipschitz bound, including infinite rank.

### Sampling, stability and uniformity

For the shifted orthonormal Legendre basis the sum of squared derivative
norms through degree \(p\) telescopes to \(p(p+1)^2(p+2)\).
Cauchy–Schwarz and the left sum error bounded by the total variation
of \(|P|^2\) divided by \(q\) give relative error at most
\(2(p+1)^2/q\). Thus \(q=4(p+1)^2\) gives the stated lower frame
bound. This is the key place one cannot replace oversampling by an
uncontrolled equispaced polynomial fit. The least-squares reconstruction
has squared operator norm at most \(2\Delta\), by projection in the
discrete norm and rescaling by the panel length.

On a panel of length \(h=1/[1536(T+1)]\), the integral Taylor
remainder of order \(T\) at frequency \(|z|\le128(T+1)^2\) is
at most \(4^{-(T+1)}e^{\max(0,d)T}\) by \(n!\ge(n/e)^n\).
The integral remainder avoids applying a real mean-value equality to
a complex function. Above this frequency threshold the first \(T+1\)
paired sinc factors in \(S\) give at most \(2\cdot4^{-(T+1)}\)
uniformly in the strip. Multiplication of the two rank-one errors uses
\(\max(0,d)+\max(0,-d)=|d|\). This gives a trace-norm discrepancy
\(O(T e^{T/2}4^{-(T+1)})\) with a constant independent of \(T\).
On the left-endpoint schedule \(n\Delta=T\). The experiments including
the right endpoint have \(n\Delta=T+\Delta\). The arithmetic inputs
still extend to exponentially large integers. Polynomial matrix size
alone makes no assertion about bit complexity.

Two small editorial corrections affect no reported theorem in this path.

* ATD-13 §3 refers to “Theorem 3” of ATD-11. The repair result is in
  **section 3**, without that theorem label.
* ATD-17 §1 states that each stencil has diameter at most \(d\Delta\).
  For \(d=1\), its two quadratic end panels have diameter \(2\Delta\).
  The alias envelope should use \(\max(d,2)\Delta\). The tabulated
  mixed-stencil runs start at \(d=3\). This issue is independent of the
  polynomial-mesh argument in §4.

## 3. Strengthening the exponent from a limsup to a limit

**Claim.** For the continuum operators of both \(B\) and \(B_S\),
the limit of \(T^{-1}\log(1+\operatorname{Tr}(Q_T)_-)\) as real
\(T\to\infty\) exists and equals \(\delta\). The analogous limit holds
on ATD-17's integer, left-endpoint grid for \(B_S\). No zero at maximal
displacement needs to exist.

Here is a proof independent of Laplace-transform Tauberian arguments.
For a series \(F\) as in §2 and a fixed integer \(q\ge2\), put
\[
 \lambda_z(q)=e^{iqz}\mathrm{sinc}(z)/2,\qquad
 r_q=\max_z|\lambda_z(q)|.
\]
If \(\delta=0\) the upper bound suffices. Otherwise nonreal locations
survive this extra sinc and \(r_q>0\). The maximum is attained on a
finite nonempty set \(E_q\) since for fixed \(q\) the moduli go to
zero at infinity. The remaining supremum \(r'_q\) is strictly smaller.
Let \(U\) be uniform probability on \([-1,1]\). For all \(s\in[0,1]\),
\[
 2^{-n}(F*U^{*n})(qn+s)
   =\sum_{z\in E_q} c_z e^{izs}\lambda_z(q)^n
       + O((r'_q)^n).
\]
The bound is uniform in \(s,n\) since the residual absolute coefficient
sum is at most \(e^{1/2}\sum|c_z|\). Distinct exponentials on \([0,1]\)
are linearly independent, as differentiation at an interior point gives
a Vandermonde system. Their finite Gram matrix is strictly positive.
Consequently the leading sum has \(L^2[0,1]\) norm at least
\(C_q r_q^n\) for some \(C_q>0\), uniformly over every choice of phases.
The supremum norm is at least as large. The norm of the averaging measure
is at most one, so for all large \(n\),
\[
 \sup_{(q-1)n\le t\le(q+1)n+1}|F(t)|\ge (C_q/2)r_q^n .
\]
The finite Gram lower bound can be arbitrarily small as \(q\) grows.
All limits in \(n\) here are taken **first**, at fixed \(q\).

Apply this to the indicator cross term
\(L(t)=\int_0^1\int_0^1 F(t+v-u)\,du\,dv\),
which inserts a further \(\mathrm{sinc}^2(z/2)\) in each coefficient
and loses no nonreal point. For \(1<t\le T-1\), disjoint unit-interval
indicators compress \(Q_T\) to a matrix with equal diagonal \(L(0)\)
and off-diagonal \(L(t)\). The negative trace therefore dominates
\((|L(t)|-L(0))_+\). Set \(n=\lfloor(T-2)/(q+1)\rfloor\).
For each \(q\) with \(r_q>1\) this proves the liminf is at least
\(\log r_q/(q+1)\), taking \(r_q\) over the support of \(L\).
For each fixed location with \(d>0\) this is at least
\([qd+\log|\mathrm{sinc}(z)/2|]/(q+1)\), eventually positive.
Send \(q\) to infinity, then take the supremum in \(d\).
The trace upper bound in §2 gives the reverse inequality. Applying the
validated transfer inequality
\(\operatorname{Tr}(Q_T^S)_-\le2\Delta\operatorname{Tr}(M^S)_-+o(1)\)
and its separate finite upper bound proves the last assertion.

In particular subexponential repair on **any unbounded subsequence**
of that prescribed schedule suffices. This is a statement about the
exact trace. Effective constants in the lower bound depend on the zero
spectrum, so the argument gives no finite decision procedure.

## 4. A smaller full uniform sampling matrix

For integer \(T\) let \(m=512(T+1)^2,\ \Delta=1/m\).
The endpoint-including matrix for \(B_S\) now has \(Tm+1=O(T^3)\)
nodes. The limit of its weighted log repair exponent is still \(\delta\).
One only needs the largest negative trace over the endpoint two-by-two
submatrices. To see this, interpolate a single lag \(t\in[1,T-1]\)
from the \(2T+2\) nodes with indices
\(\lfloor mt\rfloor+j,\ -T\le j\le T+1\).
Write \(v=mt-\lfloor mt\rfloor\), and let \(w_j(v)\) be the
cardinal weights. For the central indices 0 and 1 the absolute weights
are bounded by one. For index 0 this follows by pairing
\((1+v/k)(1-v/k)\) for \(1\le k\le T\), leaving \(1-v/(T+1)\).
Reflection gives index 1. For noncentral indices the ratio
\[
 \frac{|w_j(v)|}{|w_0(v)|}
   =\frac{v}{|v-j|}
      \frac{T!(T+1)!}{(T+j)!(T+1-j)!}
   \le\frac{1}{|v-j|}
\]
holds in the open cell. Thus the Lebesgue constant is at most
\(2+2\sum_{k=1}^T1/k\), including the endpoints by continuity.

For \(e^{izt}\), the integral divided-difference bound gives absolute
error at most
\[
 e^{T/2}(|z|\Delta)^{2T+2}
 \frac{\prod_{j=-T}^{T+1}|v-j|}{(2T+2)!}
 \le e^{T/2}(|z|\Delta)^{2T+2}.
\]
The numerator is bounded by \([(T+1)!]^2\) by pairing the left
and right factors. The divided-difference estimate follows by integrating
the derivative of order \(2T+2\) over the unit simplex of volume
\(1/(2T+2)!\), and also holds for complex functions.
For \(|z|\le128(T+1)^2\), \(|z|\Delta\le1/4\). Above this threshold
bound interpolation by the Lebesgue constant and use the tail of \(S\)
in §2. Absolute summation bounds the error on the entire interior by
\(O((1+\log T)e^{T/2}4^{-(T+1)})=o(1)\).

The proof in §3 applied directly to \(F=B_S\) gives the same lower
exponent for its supremum on \([1,T-1]\). Hence the sampled maximum of
\(|F|\) also has this exponent. A two-point compression has minimum
eigenvalue \(F(0)-|F(t)|\). Multiplying by \(\Delta\) costs
\(o(1)\) in the log exponent. The upper bound in §2 finishes the proof.
This method controls the asymptotic exponent without estimating the
entire continuum interpolation residual in trace norm.

## 5. One compactly supported scalar test per integer horizon

A question in the review was whether the averaging argument still works
with a single shift. A single fixed shift can hide ties among dominant
frequencies. The following explicit rational schedule avoids that issue.
Use \(F=B\) or \(B_S\). For each positive integer \(T\), let
\(j=v_2(T)\), take \(k=1+v_2(j)\) if \(j>0\), \(k=1\) if \(j=0\),
\(q=2^k,\ \tau_j=1/(j+1)\), and \(n=\lfloor T/q\rfloor\).
Define
\[
 a_T=2^{-n}(F*U^{*n})(T+\tau_j).
\]
Then \(\limsup_T T^{-1}\log(1+|a_T|)=\delta\). The value uses only
the arithmetic kernel on the indicated compact averaging interval,
with input cut off by \(e^{T+1+n+9/16}\) for \(B_S\). It is one
linear functional, not a bound on the cost of evaluating it.

For the upper bound \(|\mathrm{sinc}(z)|\le e^{1/2}<2\) suffices.
For the lower bound fix \(q=2^k\) with \(r_q>1\). Infinitely many
\(j\ge k\) give this \(k\). On \(T=2^j(2l+1)\) one has
\(n=s(2l+1)\), \(s=2^j/q\). The dominant contribution divided by
\(r_q^n\) is
\[
 \sum_{z\in E_q} c_z e^{iz\tau_j}
    (\lambda_z/r_q)^s((\lambda_z/r_q)^{2s})^l .
\]
Group equal bases raised to \(l\). Within any group the prefactors
\((\lambda_z/r_q)^s\) agree up to signs. There are only finitely
many nonempty subsets of the fixed finite \(E_q\) and sign patterns.
Each corresponding sum \(\sum\pm c_z e^{iz\tau}\) is a nonzero
entire function by exponential independence. Their zeros cannot
accumulate at 0. Consequently every group coefficient is nonzero for
all sufficiently large such \(j\), even when the grouping changes
with \(j\). Fix one such \(j\). The Cesàro mean square over \(l\)
tends to the sum of squared moduli of the group coefficients, by
the finite geometric sum for distinct unit bases. This is positive.
The residual divided by \(r_q^n\) tends to zero. This proves the lower
limsup \((\log r_q)/q\), and sending \(q\) along powers of two
to infinity proves the claim by the same fixed-location comparison.
I would not promote this scalar limsup to a limit using this proof.

## 6. Polylogarithmically many separated lag tests with a different filter

There is also a limit criterion for a fixed additional transform
\(D(z)=\exp(1-\cosh z)\). This is a **different** filtered trace.
For \(|\Im z|\le1/2\),
\[
 |D(z)|\le e\exp(-e^{|\Re z|}/4).
\]
It is positive on the real axis and has no zeros in the plane. Its
inverse Fourier transform \(d_*(u)\) is even, real, and bounded by
\(C e^{-|u|}\). Indeed shift the inverse transform contour by
\(-i\,\operatorname{sgn}u\). The vertical sides at \(\pm R\) tend
to zero as \(R\to\infty\) by the same double exponential decay with
\(\cos(1)>0\). Fourier inversion and analytic continuation on the
strip \(|\Im z|<1\) identify the transform of \(d_*\) there.
Termwise convolution of \(F=B\) or \(B_S\) is absolutely integrable,
since the series of moduli grows at most like \(M e^{|t|/2}\).
Write \(F_D=F*d_*\). It has coefficients \(c_zD(z)\). For all
\(|t|\le T\), truncation to \(|u|\le2T\) makes an error
\(O(e^{T/2}\int_{2T}^\infty e^{-u/2}du)=O(e^{-T/2})\).
Thus an equivalent arithmetic test can use only prime powers up to
\(e^{3T+9/16}\). The inverse kernel need not be a positive measure.
No positivity argument uses the sign of \(d_*\).

Let \(m=\lceil\log(16T)\rceil\) and \(h=1/m^2\). For large \(T\)
take only \(m^2+1\) lags \(T-jh,\ 0\le j\le m^2\), in the last unit
interval. Then
\[
 \lim_{T\to\infty}\frac1T
  \log\left(1+\max_{0\le j\le m^2}|F_D(T-jh)|\right)=\delta .
\]
The same is true with the indicated truncated integral, or with the
largest two-point negative trace. Only the limit exponent is claimed.
The proof constructs a polynomial for comparison, **without requiring**
its computation or any zero locations in the test.

For the lower bound fix a visible location \(z_0\) with \(d_0>0\).
Set \(x_z=e^{-ihz}\). For all sufficiently large \(T\), form
\[
 P(X)=\prod_{z\ne z_0,\ |\Re z|\le m}
               \frac{X-x_z}{x_{z_0}-x_z}=\sum_j p_j X^j
\]
over distinct visible locations. Its degree is \(O(m\log(2+m))\),
eventually at most \(m^2\). The separations in the denominators obey
\(|x_{z_0}-x_z|\ge c_{z_0}/m^2\): the function
\((e^w-1)/w\) is bounded away from zero for \(|w|\le1\),
\(|h(z-z_0)|\le1\) eventually, and discreteness separates the single
fixed \(z_0\) from all others. This needs no lower bound for mutual
spacings among the other locations. Since \(|x_z|\le e^{h/2}\),
\[
 \sum |p_j|\le(C_{z_0}m^2)^{\deg P}
             =\exp(O_{z_0}(m\log^2(2+m)))=\exp(o(T)).
\]
The weighted sum \(\sum_j p_j F_D(T-jh)\) therefore equals
\(c_{z_0}D(z_0)e^{iz_0T}\) up to an error of size
\(O(e^{o(T)}e^{T/2-e^m/4})=o(1)\), using \(0\le T-jh\le T\)
and summability on the omitted frequencies. Divide by the coefficient
norm to bound the maximum from below, then take the supremum over fixed
\(z_0\). The upper bound follows immediately from absolute summability.
The same proof permits \(h=1/m\) if the last \(m\) time units are
available. In that case \((e^w-1)/w\) can instead be bounded away
from zero on \(|w|\le3\), and the full uniform Toeplitz grid has
\(O(T\log T)\) nodes at integer horizons.

## 7. Independent bounds and obstructions

### Finite-height control using an external computation

[Platt and Trudgian, Theorem 1](https://doi.org/10.1112/blms.12460)
verify the critical line to at least \(Y=3\cdot10^{12}\).
The following is a distinct control for \(B_S\) relying on that
published computation. It does not establish positivity and does not
replace an arithmetic-only reconstruction. The high-zero tail includes
all possible nonreal locations. The centered Hadamard product gives
\[
 \sum_\rho\frac1{4+\gamma^2}
 \le \sum_\rho\frac{2-\beta}{(2-\beta)^2+\gamma^2}
 =\frac{\xi'(2)}{\xi(2)}
 =\frac32-\frac{\log\pi+\gamma_E}2+\frac{\zeta'(2)}{\zeta(2)}<2.
\]
Here zeros are counted with multiplicity. Pair the factors about
\(1/2\) before differentiating, using evenness and the usual order-one
product. Absolute convergence after taking real parts follows by
zero counting. Consequently \(\sum_{|\gamma|>Y}\gamma^{-4}<4/Y^2\).
The strip bound \(|H(z)|\le10\cdot16^4/|\gamma|^4\) follows from
\(\cosh(1/32)^4<2\) and \(4\cosh(1/8)<5\). For \(m=216000\)
we have \(64m^2\le Y\), so
\[
 |S(z)|\le 2(m!)^4(64/Y)^{2m}
       \le 2 e^4 m^4 e^{-4m}\qquad (|\gamma|>Y).
\]
Use the first \(m\) sinc factors, bound the remaining product by the
unused part of the common strip factor \(\exp(\sum\alpha_j)\), and use
\(\log(m!)\le\int_1^m\log x\,dx+\log m\).
The low frequencies form a positive operator. At \(0<T\le16\),
both the continuum repair and the weighted finite repair of the **full**
kernel on a uniform grid with \(0<\Delta\le1\) are bounded above by
\[
 17 e^8\cdot 10\cdot16^4(4/Y^2)
      \cdot2 e^4 m^4 e^{-4m}<10^{-375000}.
\]
For the last comparison \(m<e^{13}\), \(17\cdot80\cdot16^4<e^{20}\)
and \(\log 10<2.303\) suffice. This is an upper bound, with no claim
of sharpness or of independently rerunning the finite-height computation.
A very small nonzero norm error cannot prove positivity on the
orthogonal complement of a finite-rank positive operator.

### A uniform saving that still misses the target

Let \(V=128(T+1)^2\). The zero-free region of
[Mossinghoff, Trudgian and Yang, Theorem 1.1](https://doi.org/10.1007/s40993-023-00498-y)
and functional-equation symmetry imply, for all sufficiently large \(T\),
that at \(|\gamma|\le V\)
\[
 |d|\le \frac12-\eta(V),\qquad
 \eta(V)=[55.241(\log V)^{2/3}(\log\log V)^{1/3}]^{-1}.
\]
The finite set of ordinates below the region of validity is absorbed
by increasing \(T\), using the classical zero-free boundary.
Above \(V\), the compact smoother gives at most \(2\cdot4^{-(T+1)}\).
Summing the rank-one trace norms on both bands gives
\[
 \operatorname{Tr}(Q_T^S)_-,\quad
 \Delta\operatorname{Tr}(M^S(T))_-
       \ll T\exp(T/2-T\eta(V)).
\]
For the §6 filter the same bound holds for its corresponding trace
with \(V=\log(16T)\), by its stronger decay. Although the correction
to \(T/2\) tends to infinity, it is \(o(T)\). These estimates alone
give no exponent strictly below \(1/2\). This is a consequence of an
existing zero-free region and the filters, with no new zero-free claim.

### Why a natural doubling argument stalls

For any self-adjoint finite section split into two equal diagonal
blocks \(A\) and off-diagonal \(X\), the variational identity gives
\[
 2\operatorname{Tr}A_-\le
 \operatorname{Tr}\begin{pmatrix}A&X\\X^*&A\end{pmatrix}_-
 \le 2\operatorname{Tr}A_-+\|X\|_1.
\]
Use a block-diagonal test for the lower inequality and the singular
values of the off-diagonal matrix for the upper. In the continuum
take \(A=Q_T\), with \(X\) the cross operator between adjacent
length-\(T\) intervals. Its trace norm is itself of log exponent
\(\delta\) on scale \(2T\). The rank-one upper bound gives one
direction. If \(\delta>0\), the actual-limit result in §3 makes
the left-over quantity
\(\operatorname{Tr}(Q_{2T})_--2\operatorname{Tr}(Q_T)_-\)
grow with exponent \(\delta\) on that scale. If \(\delta=0\)
the upper bound already suffices. Thus a globally subexponential
estimate for this apparently local cross cost is itself equivalent
to the target.

Likewise any general positive majorant that dominates the signed
correction with subexponential excess trace would already provide
the missing estimate by testing the negative projection. Abstract
duality alone adds no such upper bound. A large lower bound on the
periodic, modewise extension objective cannot be read as a lower
bound on the actual trace repair. These distinctions prevent a
finite computational comparison from becoming an unsupported
asymptotic claim.

## 8. Compact scalar reduction with arbitrarily slow growth in the number of point tests

The preceding polynomial isolation argument does not require a fixed
double-exponential multiplier. One can instead keep the prime support
of the original horizon and vary a compact averaging kernel. This
produces a different test, valid even for the original \(B\) without
the extra fixed smoother \(S\).

Let \(T\) tend to infinity through any sequence diverging to infinity,
and take **any** integers \(2\le m=m(T)\le T^{1/3}\) tending to
infinity along that sequence. Set
\[
 n=2\left\lceil\frac{T}{2\log m}\right\rceil,\qquad
 A_T(t)=2^{-n}(F*U^{*n})(t),\qquad
 t_j=T-n-\frac{j}{2m^2},\quad j=0,\ldots,m^2
\]
with \(U\) uniform probability on \([-1,1]\) and \(F=B\) or \(B_S\).
Write \(I_T=[T-n-1,T-n]\). Then
\[
 \lim_{T\to\infty}\frac1T\log(1+\max_j|A_T(t_j)|)
 =\lim_{T\to\infty}\frac1{2T}\log\left(1+
      \int_{I_T} |A_T(t)|^2\,dt\right)=\delta .
\]
Only eventually large \(T\) matter. Since \(n=o(T)\), every convolution
argument for \(t\in I_T\) then belongs to \([T-2n-1,T]\).
The prime support ends at \(e^{T+1/2}\) for \(B\), or
\(e^{T+9/16}\) for \(B_S\). One can take \(m\) to diverge as slowly
as desired. This counts scalar tests, not the cost of evaluating the
averages or the integral.

The multiplier is \((\mathrm{sinc}(z)/2)^n\), of modulus at most
one. On \(|\Re z|>m\) it is at most \(m^{-n}\le e^{-T}\) by the sine
bound in the strip. On each fixed nonreal location it has modulus
\(\exp(-o(T))\), because that sinc is nonzero and fixed. Its real-axis
values are nonnegative by evenness of \(n\). More directly,
\(2^{-n}U^{*n}\) is the autocorrelation of
\(2^{-n/2}U^{*(n/2)}\), so applying the smoother to any globally
positive definite continuous \(F\) preserves positive definiteness.
For finite windows its quadratic forms are obtained by spreading each
point into the same translated measure of radius \(n/2\), then testing
\(F\) on the enlarged interval. This does not justify smoothing a
single finite positive grid without access to intermediate points.

Use the polynomial in §6 with \(h=1/(2m^2)\). The same separation
argument applies, and its coefficient norm is
\(\exp(O_{z_0}(m\log^2(2+m)))=\exp(o(T))\).
For every \(s\in[0,1/2]\),
\[
 \sum_j p_j A_T(t_j-s)
  =c_{z_0}(\mathrm{sinc}(z_0)/2)^n e^{iz_0(T-n-s)}
   + O\big(e^{-T/2+o(T)}\big).
\]
The residual estimate is uniform because every lag belongs to
\(I_T\), eventually inside \([0,T]\). The target modulus is
\(\exp(d_0 T-o(T))\) uniformly for fixed \(z_0\) with \(d_0>0\).
At \(s=0\), divide by the coefficient norm to obtain the sampled
maximum bound. Taking instead \(L^2[0,1/2]\) in \(s\), the left side
has norm at most
\((\sum_j|p_j|)\|A_T\|_{L^2(I_T)}\) by the triangle inequality.
The right side has norm at least \(\exp(d_0T-o(T))\).
This proves both lower exponents by taking the supremum over fixed
\(d_0>0\). The upper bounds follow from absolute summability.
The point-test limit also holds for the maximal two-point negative
trace at those lags because the common diagonal \(A_T(0)\) is bounded
uniformly. No off-line location is needed in the testing procedure.

The integral is a single nonnegative scalar at each horizon and works
on any diverging horizon sequence. It is already an arithmetic criterion
for the original fixed-spline \(B\). Uniform global subexponential
control of that energy would therefore be as strong as RH.

### A prime-only terminal energy

For \(F=B\), define \(J_n=2^{-n}G*U^{*n}\) and
\[
 P_T^{\rm prime}(t)=
 \sum_{\exp(T-2n-1-\ell)\le p\le\exp(T+\ell)}
       \frac{\log p}{\sqrt p}\,J_n(t-\log p),\qquad \ell=1/2 ,
\]
where \(p\) ranges over primes alone. Then
\[
 \lim_{T\to\infty}
 \frac1{2T}\log\left(1+\int_{I_T}|P_T^{\rm prime}(t)|^2\,dt\right)
 =\delta .
\]
The formula for the test contains no gamma terms, boundary corrections,
composite inputs, numerical zeros or infinite smoothing products.
The signed kernel \(G\) in it remains essential. All spline integrations
are over compact intervals. The width in log coordinate is \(o(T)\).
This does not imply subexponential work for direct enumeration.

Indeed, for \(x>\ell\) one has
\(B(x)=P(x)-(G*\pi_{\log})(x)\), since \(G(x)=0\) and
\(G*e^{|u|/2}\) vanishes there by \(H(i/2)=0\). The exterior background
is \(O(e^{-5(x-\ell)/2})\) for \(x\ge\ell+1\) by the geometric series
in §2. Its averaged contribution is
\(O(2^{-n}e^{-5(T-2n-1-\ell)/2})\). The reflected prime terms
vanish. All relevant exponents with \(p^r\) lie in the displayed
range for the argument \(p^r\). The entire higher-power contribution
has supremum on \(I_T\) bounded by
\[
 2^{-n}\|G\|_\infty\left[
   \sum_{2\le k\le e^{(T+\ell)/2}}\frac{\log k}{k}
   +\sum_{k\ge2}\frac{\log k}{k^{3/2}(1-k^{-1/2})}
 \right]=O(2^{-n}(1+T^2))=o(1).
\]
Here \(n\ge 3T/\log T\) eventually. Hence \(A_T+P_T^{\rm prime}=o(1)\)
uniformly on the entire terminal interval. The reverse triangle
inequality for its \(L^2\) norm transfers the limit. This argument
also transfers the sampled maximum exponent. It gives a precise
arithmetic obstruction, with no assertion that the prime-only scalar
is subexponential.

### Fixed test over a short terminal interval

An even simpler statistic uses no extra boxes in its definition.
Let \(D_T=[T-2n-1,T]\), retain the same range of primes, and write
\(P^{\rm fix}(x)=\sum_p (\log p)/\sqrt p\,G(x-\log p)\).
Then both \(P^{\rm fix}\) and \(F=B\) satisfy
\[
 \lim_{T\to\infty}\frac{1}{2T}
  \log\left(1+\int_{D_T}|F_*(x)|^2\,dx\right)=\delta,
 \qquad F_*\in\{B,P^{\rm fix}\}.
\]
Indeed the corresponding averaged function on \(I_T\) has \(L^2\)
norm at most \(2^{-n}\|F_*\|_{L^2(D_T)}\) by Minkowski and
\(I_T-u\subset D_T\) for \(|u|\le n\). This gives the lower bound.
On \(D_T\) the pointwise bound is \(O(e^{\delta T}+1+T^2)\)
by the spectral expansion and the preceding background and prime-power
bounds before averaging. Since \(|D_T|\le T\) eventually, this proves
the upper bound. With \(m=\lfloor T^{1/3}\rfloor\), the interval has
length \((6+o(1))T/\log T\).

For clarity, an unconditional Vinogradov–Korobov saving for this last
*unaveraged* statistic needs a different frequency threshold from §7.
The elementary zero-count bound and \(H(z)=O(|\Re z|^{-4})\) in
the strip give \(\sum_{|\gamma|>V}|c_z|\ll V^{-3}\log V\) for
\(V\ge3\) by dyadic summation. Set
\[
 X=T^{3/5}(\log T)^{-1/5},\qquad V=\exp X .
\]
Then \(\eta(V)T\gg X\) with \(\eta\) as in §7. Thus the low and high
frequency pointwise bounds on \(D_T\) are respectively
\(O(e^{T/2-\eta(V)T})\) and \(O(e^{T/2}X e^{-3X})\).
It follows that for some absolute \(c>0\),
\[
 \|B\|_{L^2(D_T)}+\|P^{\rm fix}\|_{L^2(D_T)}
 \ll \sqrt T\,e^{T/2-cT^{3/5}(\log T)^{-1/5}}.
\]
For the averaged test the stronger bound
\(O(e^{T/2-\eta(m)T})\) holds on \(I_T\) both for \(A_T\) and
\(P_T^{\rm prime}\), using the cutoff \(m\) already proved above.
All these exponent savings are sublinear in \(T\). The missing
global estimate would have to replace the coefficient \(1/2\)
by an arbitrarily small positive coefficient.

For any fixed \(a_*>0\) the fixed-test limit above already holds on
\([T-a_*T/\log T,T]\), without changing the zero-count input. In §8
use \(m=\lfloor T^{1/3}\rfloor\) and
\(n=2\lceil cT/(2\log m)\rceil\) with \(c=a_*/7\).
Then \(2n+1<a_*T/\log T\) eventually. The omitted spectrum contributes
\(O(\exp((\delta-c)T+o(T)))\) after applying the polynomial. Choose
\(d_0>\max(0,\delta-c)\) when \(\delta>0\). The residual is negligible
compared with the target. The same limiting supremum over fixed
\(d_0\) is available. The averaged Vinogradov–Korobov bound of §8
for this variant absorbs the additional \(e^{T/2-cT}\) residual.

## 9. Zero density and shrinking terminal intervals

A stronger localization uses extra unconditional information about
the **number** of zeros to the right of any fixed line strictly beyond
the critical line. It makes no assumption that such zeros are absent.
Use the [Ingham density estimate](https://doi.org/10.1093/qmath/os-11.1.201)
as recorded, with a modern explicit refinement, in
[Chourasiya and Simonič, §1 and Theorem 1](https://arxiv.org/pdf/2507.15184).
For fixed \(1/2<\sigma<1\),
\[
 N(\sigma,V)\ll_\sigma V^{\theta(\sigma)}\log^5(2V),
 \qquad \theta(\sigma)=3(1-\sigma)/(2-\sigma)<1.
\]
Here the count includes positive ordinates up to \(V\) with
\(\beta\ge\sigma\). Conjugation supplies equal negative ordinates.
The publisher metadata for Ingham was available. The formula and
hypotheses were checked against the modern paper.

**Claim.** For any \(0<w=w(T)\le1\) with
\(\log(1/w)=o(\log T)\),
\[
 \lim_{T\to\infty}
 \frac1{2T}\log\left(1+\int_{T-w}^T|F(x)|^2dx\right)=\delta .
\]
This applies to \(B\), \(B_S\), and to the sum over first powers
\(P^{\rm fix}\) with all primes that can contribute on this interval.
It also applies to a rescaled family that reduces the required range
of primes, as specified below. The additive one makes the assertion
about exponent zero when RH holds particularly weak. There is no
positive constant lower bound on the energy claimed in that case.

**Proof.** The upper bound is immediate from the series for \(B,B_S\).
The first-power claim follows from \(B+P^{\rm fix}=O(1+T^2)\) uniformly,
by the prime-power estimate of §8. In general, adding a term with
\(L^2\) norm \(\exp(o(T))\) or smaller preserves a positive limit
exponent by the triangle inequality. At exponent zero use just
nonnegativity of the log and the upper bound.

For \(\delta>0\), fix \(z_0\) with \(d_0=-\Im z_0>0\). Let
\(N=\lceil T\rceil,\ r=w/(8N),\ V=64N/w\) and let \(U_r\)
be uniform probability on \([-r,r]\). Average \(F\) by
\(U_r^{*2N}\), a probability measure of radius \(w/4\), and
denote the result by \(A\). The resulting multiplier
\(\mathrm{sinc}^{2N}(rz)\) has modulus at most \(e^{Nr}\) throughout
the strip. At \(z_0\) it tends to 1 since \(Nr^2\to0\). For
\(|\Re z|>V\) it is at most \(4^{-2N}\) in modulus since \(rV=8\)
and \(|\sin(rz)|\le e^{r/2}<2\).

Let \(h=w/(8N^2)\) and \(x_z=e^{-ihz}\). Form the polynomial of §6
over **only** the other distinct locations with
\(d\ge d_0/2\) and \(|\Re z|\le V\).
By the density estimate with \(\sigma=1/2+d_0/2\), its degree \(D\)
is \(O(V^{\theta(\sigma)}\log^5 V)=T^{\theta(\sigma)+o(1)}\)
as an upper bound. In particular \(D=o(T/\log T)\). The separation
argument uses \(h(V+|z_0|+1)\to0\) and discreteness at the fixed point.
The coefficient sum is
\(\sum_j|p_j|\le(C_{z_0}/h)^D=\exp(o(T))\).
The smallness of \(D\log T/T\) is exactly where the extra input
enters. The total count of all zeros up to this height would not
suffice for this proof.

For \(s\in[0,w/8]\) use \(t_j=T-w/2-jh\), \(0\le j\le D\).
Each \(t_j-s\) lies in \([T-3w/4,T-w/2]\) eventually because
\(D\le N\). Every averaging argument lies in \([T-w,T]\).
The combination \(\sum p_j A(t_j-s)\) leaves the target term of
modulus \(\exp(d_0 T+o(T))\) uniformly in \(s\). Before multiplying
by the coefficient sum, the high frequencies cost
\(O(e^{T/2}4^{-2N})\), and the remaining low frequencies with
\(d<d_0/2\) cost \(O(e^{d_0T/2})\). Both errors remain negligible
after multiplication. Taking \(L^2\) in \(s\) gives a lower bound
\(\exp(d_0T-o(T))\) since \(\log(1/w)=o(T)\). By Minkowski, each
translated average has norm at most \(\|F\|_{L^2[T-w,T]}\).
Dividing by the coefficient sum and taking the supremum over fixed
\(d_0>0\) proves the claim.

**Changing the scale.** One may also use \(a=w/16,\ b=w/4\)
in the original \(B\), with \(G,H\) changed accordingly. For fixed
\(z_0\) the weight has multiplier
\[
 H(z_0)=(w/4)^2(z_0^2+1/4)+O_{z_0}(w^4)\quad(w\to0).
\]
The leading constant is nonzero in the open strip, and continuity
and nonvanishing give a uniform lower bound \(c_{z_0}w^2\) for
all \(0<w\le1\). The absolute spectral mass is \(O(w^{-4})\)
by comparison with \((1+|\gamma|)^{-4}\), and \(\|G\|_\infty=O(w^{-1})\).
All of these costs are \(\exp(o(T))\). The exterior background remains
uniformly \(O(\exp(-5(x-w/2)/2))\) for \(x\ge1+w/2\), since the
coefficient bounds only use the support radius and bounded weights.
Thus the same proof applies. For \(w\to0\) the first-power statistic
uses primes only between \(e^{T-3w/2}\) and \(e^{T+w/2}\), with ratio
tending to one. Equivalently use \(w/2\) as the scale and apply the
result at horizon \(T-w/4\) on the middle half of \([T-w,T]\).
Then all contributing primes satisfy \(e^{T-w}\le p\le e^T\).
There is no requirement of regular variation of \(w\). The estimates
are uniform along any such sequence of pairs of horizons and widths.

**Power-width variant.** If \(w=T^{-\kappa}\) with \(\kappa>0\),
the same argument applies whenever
\(\delta>3\kappa/(4+6\kappa)\). Indeed choose fixed
\(3\kappa/(4+6\kappa)<d_*<d_0\le\delta\) with \(d_0\) attained,
and replace the threshold \(d_0/2\) in the polynomial by \(d_*\).
Then \((1+\kappa)\theta(1/2+d_*)<1\), which ensures
\(D=o(T/\log T)\). The residual \(e^{d_* T+o(T)}\) is still
negligible. Taking the supremum in \(d_0\) proves equality under this
hypothesis. Without it, the proof gives no matching lower bound at
those widths, except trivially when \(\delta=0\).

### Removing the filter altogether

Write \(\Theta(x)=\sum_{p\le x}\log p\), and let \(\Psi(x)\)
use all prime powers. For \(Z\in\{\Theta,\Psi\}\) set
\[
 \mathcal E_Z(T,w)=\inf_{C\in\mathbb R}
    \int_{T-w}^T |Z(e^u)-e^u-C|^2 e^{-u}\,du .
\]
On the widths of the main claim of §9,
\[
 \lim_{T\to\infty}\frac{\log(1+\mathcal E_Z(T,w))}{2T}=\delta .
\]
The same conclusion holds when fixing \(C=0\), or when fixing
\(C=Z(e^{T-w})-e^{T-w}\) so only increments within the interval are
needed. The point of minimizing over constants is to rule out an
explanation based solely on a large offset inherited from earlier primes.
For \(Z=\Theta\) the statistic with the infimum is unchanged if
\(Z(e^u)\) is replaced by the weighted count **within** the chosen
interval since the offset is absorbed into \(C\).

For the lower bound, use the scaled \(G\) from the middle-half
construction at the end of §9, of radius \(w/4\). The prime statistic at
\(x\) in the middle half is
\[
 \int G(x-u)e^{-u/2}\,d(Z(e^u)-e^u-C).
\]
The continuous main term drops out by \(H(i/2)=0\).
This statement works with \(Z=\Psi\) by restoring the polynomial-cost
higher powers. The test function vanishes at the endpoints. Integration
by parts changes the integral to
\[
 \int_{T-w}^T [G'(x-u)+G(x-u)/2]\,
     (Z(e^u)-e^u-C)e^{-u/2}\,du.
\]
Its \(L^2\) norm on the middle half is bounded by
\(O(1/w)\) times the \(L^2\) norm of the last weighted discrepancy
on the whole interval, since \(\|G'\|_1+\|G\|_1/2=O(1/w)\)
by scaling. This bound is uniform over \(C\). The lower exponent
from §9 transfers to the infimum, then to every fixed choice of \(C\).

For completeness, the upper bound can be deduced from the integrated
identity in ATD-12 §5 using only classical zero counting. Put
\(W(t)=\sum_{k\le e^t}\Lambda(k)/\sqrt k\),
\(d_0(t)=W(t)-2e^{t/2}+\kappa_0/2\) for
\(\kappa_0=\log\pi-\psi(1/4)\), and \(E(t)=\int_0^t d_0(v)dv\).
With \(\lambda=\rho-1/2\) one has
\[
 E(t)=-\sum_\rho\frac{e^{\lambda t}-1}{\lambda^2}
       +\int_0^\infty
        \frac{e^{-5v/2}}{1-e^{-2v}}\min(t,v)\,dv .
\]
To check this identity, for \(\Re s>1/2\) the Laplace transform of
\(E\), multiplied by \(s^2\), is
\(-\zeta'(1/2+s)/\zeta(1/2+s)-1/(s-1/2)-c_0\).
The digamma recurrence converts it to
\(-\xi'(1/2+s)/\xi(1/2+s)+
(\psi(5/4+s/2)-\psi(5/4))/2\).
Pair \(\lambda,-\lambda\) in the centered Hadamard expansion of
the first term. The second comes from the transform
\((1-e^{-sv})/s^2\) of \(\min(t,v)\). Absolute summability of
\(|\lambda|^{-2}\) and the strip bound justify the exchanges.
The center is nonzero by positivity of the alternating eta series
at \(1/2\). Uniqueness on continuous functions of exponential order
gives the identity.

At \(t\ge2\), take \(h=e^{-t}\). The monotonicity of \(W\)
sandwiches \(d_0(t)\) between left and right difference quotients
of \(E\), allowing errors \(O(h e^{t/2})\) for the smooth main term.
The integral term has bounded derivative on \([1,\infty)\).
For either difference quotient the zero sum is bounded by
\[
 O\left(e^{\delta t}\sum_\rho
    \min(|\lambda|^{-1},h^{-1}|\lambda|^{-2})\right)
       =O((1+t^2)e^{\delta t}).
\]
The first bound uses the integral of the derivative of the exponential
over the step, or the two endpoint moduli. The second follows from
dyadic summation on either side of \(1/h\).
Stieltjes integration of \(e^{u/2}\,d d_0(u)\) on \((0,t]\) and
integration by parts now give
\(\Psi(e^t)-e^t=O((1+t^2)e^{(1/2+\delta)t})\).
The same estimate holds for \(\Theta\) since the omitted powers
cost \(O((1+t^2)e^{t/2})\). Substituting the pointwise bounds in
the localized energy proves the desired upper exponent, including
for the increment version.

This last corollary is related to the local oscillation problem for
the prime number theorem. [Pintz, Theorem 2](https://personal.math.ubc.ca/~gerg/teaching/592-Fall2018/papers/1984.Pintz_0.pdf)
uses an absolute first moment over a larger interval.
[Brent, Platt and Trudgian](https://doi.org/10.1016/j.jnt.2021.09.016)
give an unconditional lower bound and RH-dependent upper bounds for
the dyadic mean square of \(\Psi(x)-x\), as well as nonconvergence
of the normalized dyadic statistic. A limit for its **logarithmic
exponent** is compatible with those oscillations. The scope here
is the shrinking log interval, including removal of a local constant,
and its connection to the trace criterion. The examples of earlier
work do not establish a priority claim.
