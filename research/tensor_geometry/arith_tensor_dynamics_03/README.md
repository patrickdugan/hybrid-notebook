# ATD-03: A fixed compact arithmetic trace and a growth criterion for RH

2026-12-14 | Number-field trace formula, conditional spectral representation, numerical controls

This note continues ATD-01/02. It moves to an actual infinite zero spectrum, using the classical Guinand–Weil explicit formula rather than extrapolating finite tensor matrices. The new derivation here selects one compact smoothing and reduces its entire translation-positive-definiteness test to a scalar growth exponent. It is an elementary reformulation of classical RH criteria; priority is unassessed. No proof of RH, of the new AI ERH manuscript, of absolute-shtuka compatibility, or of an arithmetic tensor trace construction is claimed.

## 1. One fixed test object

For a>0 let b_a be the probability density (2a)^(-1) on [-a,a], zero elsewhere, and g=b_a*b_a*b_a*b_a (ordinary convolution). Write L=4a. Then g is an even nonnegative C^2 cubic spline supported in [-L,L] of integral 1. The Fourier convention is h(z)=integral g(u) exp(i z u) du. Thus

    h(z) = (sin(a z)/(a z))^4,    h(0)=1.

It is entire, has zeros only on the nonzero real lattice pi Z/a, is nonnegative on the real line, and is O((1+|Re z|)^(-4)) uniformly in any fixed horizontal strip. These properties hold for every fixed a>0, not just the numerical fixture a=1/8.

For each nontrivial zeta zero rho=beta+i gamma, with multiplicity, put z_rho=(rho-1/2)/i. Define the real even continuous kernel

    C_a(t) = sum_rho h(z_rho) exp(i z_rho t),    t real.

The standard zero-counting bound N(T)=O(T log(2+T)) and |Im z_rho|<=1/2 imply absolute locally uniform convergence. Pairing zeros under complex conjugation and the functional equation gives the reality and evenness. In the following we use no assumption about where the zeros lie. This is a smoothed trace, not an ordinary trace of a finite-rank operator.

## 2. Main theorem: one scalar kernel suffices

Let delta = sup_rho (Re rho - 1/2). The symmetry of the zeros gives 0<=delta<=1/2. Define log^+ x=max(0,log x), with log^+(0)=0.

**Theorem.** For every fixed a>0,

    limsup_(t->+infty) log^+ |C_a(t)| / t = delta.

Consequently the following are equivalent:

(i) RH for the classical Riemann zeta function.
(ii) C_a is positive definite on R: all translation Gram matrices [C_a(t_j-t_i)] are PSD.
(iii) All 2-by-2 translation Gram matrices at rational t are PSD.
(iv) C_a is bounded on [0,infty).
(v) C_a has subexponential growth on [0,infty).

Proof: if RH holds, all z_rho are real and h(z_rho)>=0. For arbitrary finite complex coefficients c_j, the translation form is sum_rho h(z_rho)|sum_j c_j exp(i z_rho t_j)|^2, hence PSD. Positivity implies the 2-by-2 conditions. Their principal minors give |C_a(t)|<=C_a(0) at every rational t, extending to real t by continuity. Boundedness implies subexponential growth.

For the growth identity, absolute summability gives |C_a(t)|<=M exp(delta t) for t>=0. Let ell be the limsup in the theorem. Suppose ell<delta. For Re s>ell the one-sided Laplace transform F(s)=integral_0^infty exp(-st) C_a(t) dt is holomorphic, by the defining limsup and dominated convergence locally in s. For Re s>delta one can exchange sum and integral to obtain

    F(s) = sum_rho h(z_rho)/(s-(rho-1/2)).

The right-hand side defines a meromorphic function on the entire plane: on compact sets away from the discrete poles, terms with large |gamma| are O(|gamma|^(-5)), and the zero counting bound ensures normal convergence. At s=rho-1/2 its residue is m_rho h(z_rho), where m_rho is the positive multiplicity. If Re rho !=1/2 then z_rho is nonreal and h(z_rho) cannot vanish. Choose a zero with Re rho-1/2>ell, which exists by the supremum property. Its nonzero pole contradicts holomorphy of F on Re s>ell by uniqueness of meromorphic continuation in that half-plane. Thus ell>=delta. This proves the theorem and (v)->(i). It does not require a rightmost zero to exist.

The pole argument avoids a potentially invalid inference from cancellation in an infinite oscillatory sum. It also establishes why all rational translations of a SINGLE fixed compact bump suffice. A fixed finite interval or fixed finite collection of translations is not covered by the equivalence; in particular a positive numerical Gram matrix cannot establish RH.

For a hypothetical off-line zero with displacement epsilon>0, the growth theorem implies arbitrarily late times with |C_a(t)|>=exp((epsilon-eta)t) for every 0<eta<epsilon. This is an existential statement without a usable first-witness bound.

## 3. Exact arithmetic representation and finite prime support

Apply the Guinand–Weil formula (Chirre–Goncalves, Proposition 5) to the even function h(z)cos(tz), whose inverse transform is (g(u-t)+g(u+t))/2. With psi the digamma function and gamma_E Euler's constant, we get

    C_a(t) = 2 h(i/2) cosh(t/2) + A_a(t) - S_a(t),
    S_a(t) = sum_(n>=2) Lambda(n)/sqrt(n) [g(log n-t)+g(log n+t)],
    A_a(t) = (1/(2pi)) integral_R h(r)cos(tr)
                       [Re psi(1/4+i r/2)-log pi] dr.

Each arithmetic sum is finite because log n<=|t|+L. The archimedean term admits the equivalent convergent real-space formulas, for t>=0 and g0=g(t):

    A_a(t)=(-gamma_E-log pi)g0
        + integral_0^infty [2e^(-2v)g0-e^(-v/2)(g(v-t)+g(v+t))]
                             /(1-e^(-2v)) dv
          = (psi(1/4)-log pi)g0
        + integral_0^infty e^(-v/2)[2g0-g(v-t)-g(v+t)]
                             /(1-e^(-2v)) dv.

Derive the first using the integral representation psi(z)=-gamma_E+integral_0^infty (e^(-u)-e^(-zu))/(1-e^(-u))du, and Fourier inversion with v=u/2. Fubini can first be applied away from u=0 and then the cutoff removed: near zero the digamma numerator after absolute integration is bounded by O(u) times an integrable (1+|r|)|h(r)|; at infinity exponential decay controls both terms. Subtract the digamma formula at z=1/4 to get the second. The constant psi(1/4)=-gamma_E-pi/2-3log 2 is used for the numerical evaluation. The first integrand tends to -3g0/2 as v->0, the second to zero (g is C^2). These limits matter in quadrature.

In a finite translation window 0<=t_j<=T, the entire matrix is therefore given by the prime powers n<=exp(T+L), plus known continuous terms. No unknown zero needs to be inserted into that calculation. This is an upper bound on direct prime support, not a computational lower bound.

## 4. Smoothed prime-count error and an explicit trivial-zero tail

For t>L, g0=0 and g(v+t)=0 for v>=0. Expand 1/(1-e^(-2v)) geometrically in the first archimedean integral. All terms before the minus sign are nonnegative. Change variables u=v-t, obtaining

    A_a(t) = -sum_(k>=0) h(i(2k+1/2)) exp(-(2k+1/2)t).

The k=0 term cancels the decaying half of the pole contribution, leaving the exact identity

    C_a(t) = h(i/2) exp(t/2) - S_a(t)
             - sum_(k>=1) h(i(2k+1/2)) exp(-(2k+1/2)t).

Here S_a(t)=sum_n Lambda(n)/sqrt(n) g(log n-t), a local log-prime window. The last sum is the trivial-zero correction. Since g is a probability density supported in [-L,L], h(i r)<=exp(r L) for r>=0. After retaining k=1,...,K, the remaining positive series is bounded by

    exp(-(2K+5/2)(t-L)) / (1-exp(-2(t-L))).

Thus the correction tends to zero exponentially in t-L. Applying the main theorem and this exact tail estimate gives, unconditionally,

    limsup_(t->infty) log^+ |h(i/2)e^(t/2)-S_a(t)| / t = delta.

In multiplicative coordinate x=e^t, RH is equivalent to uniform boundedness of this one fixed relative-window prime error after normalizing by sqrt(n), or equivalently to error O_epsilon(x^epsilon) for every epsilon>0. The growth identity identifies the exact exponent even if off-line zeros approach the supremum without attaining it. This is a smoothed prime-number-theorem formulation, not a new error estimate. Exact boundedness requires arbitrarily large windows; cancellation between quantities of order sqrt(x) makes floating-point evaluation unreliable for very large t.

## 5. Canonical conditional Hilbert space; tensor and geometry gate

Under RH, take the atomic positive measure mu_a=sum_rho h(z_rho) delta_(z_rho) on R, counting multiplicity. The Hilbert space generated by translation symbols e_t with Gram C_a(t_j-t_i) identifies with L^2(mu_a) by e_t -> exp(i z t). The span is dense: a vector orthogonal to all characters yields a finite complex measure (Cauchy-Schwarz, mu_a finite) with zero Fourier transform, hence zero by Fourier uniqueness. U(s)e_t=e_(t+s) is a strongly continuous unitary group; multiplication by z is its self-adjoint generator in this realization. It sees only zeros with nonzero h. Taking a second incommensurable width would remove real-lattice blind spots, but the one-width RH test already detects every off-line zero.

Conversely the arithmetic kernel in section 3 defines the same Hilbert space if and only if its translation form is positive. As a proof strategy, constructing the space merely by postulating positivity is circular. An independent geometric positive trace is required. The construction is related to the classical Weil positivity framework and to Connes–Consani's attempt to explain it by compression of a scaling action.

ATG connection at present: a marked one-dimensional rational endomorphism [p] has local derivative P'_p(0,[p])=-log p. Its iterates encode the primitive length log p and repetition lengths m log p. These are exactly the prime orbit parameters in S_a, with weights log(p)/p^(m/2). This is a scalar encoding of the data, not a constructed functor whose tensor trace has these weights. The arithmetic pressure identities of ATD-01/02 alone do not supply the pole terms or the archimedean distribution.

There is an immediate obstruction to a prime-only Gram construction. If L<log 2 then S_a(0)=0, while S_a(log 2)>0 because of the p=2 term. The matrix with diagonal zero and off-diagonal -S_a(log 2) has negative determinant. The same obstruction holds with the opposite sign of the prime sum. Any positive arithmetic geometry needs other contributions; direct sums of positive orbit blocks cannot be identified with the signed prime distribution by itself. This is an exact no-go for that restricted ansatz, not for all adelic constructions.

An infinite-dimensional trace theorem would need to produce the full explicit formula, including the archimedean subtraction and both cohomological pole terms, with positivity coming from a structure independent of the spectral-location conjecture. Candidate cyclic tensor or shtuka models must meet that test.

## 6. Numerical controls and reproducibility

    node verify.cjs > replay.json
    cmp replay.json receipt.json

The verifier fixes a=1/8 and tests 101 lags on [0,10], selected knot/boundary cases, and five finite translation Gram matrices using LDL pivots. It compares two digamma real-space integral formulas, independently enumerates prime powers by sieve and trial division, and checks the outside-support trivial-zero expansion with the stated analytic truncation bound. The archimedean integrations use adaptive Simpson quadrature with heuristic tolerances; floating-point rounding and quadrature errors are NOT certified. The analytic trivial-zero tail bound does not certify the other numerical terms.

As a separate diagnostic, the first 40 positive ordinates were generated with mpmath.zetazero at 22 decimal digits and rounded to binary64. Their paired spectral sum is compared to the prime formula; no rigorous zero-count or tail bound is inferred from that comparison. A synthetic off-axis quartet illustrates growth and is not a claim about zeta zeros. The reported numerical Gram positivity applies only to the sampled matrices. No Lean, QPU, GPU or Colab.

## 7. Next gate (ATD-04)

Seek a candidate geometric operator whose trace of translated compact spline tests produces C_a directly. Require independently justified Hilbert positivity, with controlled trace regularization for the infinite spectrum. Compare Connes–Consani's semi-local compression and the full real-space gamma kernel above. Explore a trace defect budget for finite-place cutoffs, including whether bounded error in the scalar kernel is sufficient (yes, by the growth theorem) and how a geometry could provide such a uniform estimate (open). An approximate construction with errors growing exp(c t) would bound delta<=c if the approximate kernel itself were subexponential. Such an estimate must hold for all t, rather than a finite set. The pair-correlation/GUE question requires additional two-point structure; the present trace is a one-point spectral test.

## References

- A. Chirre, F. Goncalves, Bounding the log-derivative of the zeta-function, Math. Z. 300 (2022), Proposition 5. https://doi.org/10.1007/s00209-021-02820-9
- E. Bombieri, The Riemann Hypothesis, Clay Mathematics Institute problem description (classical explicit formula and Weil criterion). https://www.claymath.org/wp-content/uploads/2022/05/riemann.pdf
- A. Connes, C. Consani, Weil positivity and Trace formula, the archimedean place, Selecta Math. 27 (2021). https://arxiv.org/abs/2006.13771
- C. Deninger, Primes, knots and periodic orbits (2023). https://arxiv.org/abs/2301.11643
- T. Eto, Reading OpenAI's Proof of the Extended Riemann Hypothesis: An Introduction to Arithmetic Tensor Geometry (2026). https://hexagonmath.org/pdf/2612.01637v1
