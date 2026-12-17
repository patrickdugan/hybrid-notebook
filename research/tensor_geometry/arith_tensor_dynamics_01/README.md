# ATD-01: Adelic pencil pressure and finite Weil positivity

2026-12-14 | Research note, finite-dimensional model | CPU-only, exact integer audit

## Scope

This independent study extends the Hybrid Notebook arithmetic tensor research in a new directory. It uses the two-leg, unit-separation local Smith formula from Eto, Example 5.2 (extended to arbitrary positive exchange rate by the scalar and direct-sum axioms). It does not assume an arithmetic dynamical realization of the Riemann zeros. The matrix result is elementary spectral algebra; novelty relative to the literature on Hermite forms and moment matrices has not been established.

## 1. Adelic reconstruction of a dynamical zeta polynomial

Let A be a d-by-d integer endomorphism, retaining the identification between its source and target. For an invertible rational matrix M, let a_{p,i} be the integer exponents of its local Smith factors over Q_p. The local two-leg pressure, at exchange rate lambda > 0, is

    P_p(lambda,M) = log(sum_i p^(-lambda a_{p,i})).

This follows by local integral equivalence, scalar scaling and direct sums, and extends continuously and analytically to lambda=0 for a fixed matrix. Hence

    d P'_p(0,M) = -log(p) sum_i a_{p,i}
                 = -log(p) v_p(det M).
    d sum_p P'_p(0,M) = -log |det M|.

Only finitely many primes contribute for a fixed rational M. In particular, for sufficiently small rational z, det(I-zA)>0 and

    d sum_p P'_p(0,I-zA) = -log det(I-zA)
                         = sum_{n>=1} z^n tr(A^n)/n.

The last series converges for |z| rho(A)<1, with the usual interpretation for nilpotent A. This is the finite transfer-operator identity; for a finite directed graph the traces count closed walks and the exponential is its dynamical zeta function.

Exact finite sampling: use M=kI-A at d+1 distinct integers k>||A||_infty (maximum absolute row sum). Every eigenvalue has modulus <= that bound; real factors k-alpha are positive and nonreal factors occur in conjugate pairs. Thus the determinant is positive. Recover it by multiplying p^sum_i a_{p,i} over every prime with nonzero valuation, then interpolate the monic characteristic polynomial chi_A(k). Newton identities recover tr(A^n). Our implementation gets the valuations by factoring integer Smith factors obtained from determinantal divisors; this is a reference implementation, with no claimed speedup or cheap access to all primes.

The second derivative of P_p is the variance of a_{p,i} log p under its Gibbs weights. This curvature is nonnegative for every M. It therefore cannot itself be a spectral-stability criterion.

## 2. Finite Weil form and exact inertia

Let q>0 be an integer, A invertible, and assume the multiset of eigenvalues alpha is invariant under alpha -> q/conj(alpha), with multiplicities. For a real matrix, invariance under q/alpha suffices. This is the normalized reciprocal symmetry familiar from the functional equation for the middle Frobenius polynomial of a smooth projective curve. We assume this symmetry and do not derive it from ATG.

Write beta=alpha/sqrt(q), let beta_1,...,beta_r be the distinct normalized eigenvalues, and w_l their positive integer algebraic multiplicities. Put t_n=sum_l w_l beta_l^n for all integer n. The involution sigma(beta)=1/conj(beta) preserves multiplicity and implies t_-n=conj(t_n). Define a d-by-d Hermitian matrix T by T_ij=t_(j-i), 0<=i,j<d.

**Theorem.** If f is the number of distinct beta fixed by sigma and b is the number of two-element sigma-orbits, then T has inertia

    (positive, negative, zero) = (f+b, b, d-r).

In particular T is positive semidefinite precisely when every alpha has modulus sqrt(q). Its negative index counts distinct reciprocal-conjugate pairs off the circle, irrespective of their positive multiplicities.

Proof: Let V_lj=beta_l^j, W=diag(w_l), and P be the permutation matrix for sigma. Direct multiplication gives T=V* W P V, since conj(beta_sigma(l))=beta_l^(-1). V has full row rank (its first r columns form a Vandermonde matrix). Consequently T is congruent to W P direct-summed with a zero matrix of dimension d-r. A fixed point contributes a positive w; a two-element orbit contributes the symmetric block [[0,w],[w,0]], with one positive and one negative eigenvalue. This proves the inertia formula, including repeated eigenvalues and defective A. A negative polynomial witness can also be made by interpolation: give it values 1 and -1 on one nonfixed pair and zero at every other distinct root; then its Weil form is -2w. Degree <=r-1 suffices.

For real integer A, avoid algebraic square roots and floating point entirely. Set s_n=tr(A^n), n>=0, and D=diag(q^(i/2)). Since t_-n=t_n is real,

    K = D T D,   K_ij = q^min(i,j) s_|i-j|.

K is integral and has exactly the same inertia. The verifier tests the reciprocal identity x^d chi_A(q/x)=chi_A(0) chi_A(x), reconstructs chi_A from local pencil data, and computes K by Newton identities. Independent direct matrix powers check the traces, and exhaustive principal minors check the PSD verdict for these small fixtures. A negative principal minor is an exact integer certificate of failed positivity. The degree-d truncation is sufficient under the stated finite spectral and reciprocal symmetry hypotheses; it need not be sufficient without those hypotheses.

For curve Frobenius, the eigenvalues in H^1 occur in reciprocal pairs and the Weil Riemann hypothesis implies K>=0. The certificate is an equivalent finite spectral condition under reciprocity; this is not a new proof of the Weil conjectures. For the number-field setting, the spectrum is infinite, and neither the finite truncation nor determinant interpolation establishes the necessary trace formula or positivity.

## 3. What static pressure misses

Take q=4 and

    H = [[4,2],[2,2]],    E = [[-2,-2],[4,2]].

Both have determinant 4, Smith factors (2,2), and identical full archimedean Gram matrix A^T A=[[20,12],[12,8]]; E is H multiplied on the left by an integral orthogonal rotation. All finite-place pressures coincide for every exchange rate. Moreover H=2B and E=2C with B,C unimodular, so the finite-place pressures of every positive integer power coincide (Smith factors (2^n,2^n)). Even those observations together with the static singular spectrum cannot recover the spectral circle property.

Their characteristic polynomials are x^2-6x+4 and x^2+4. For H, K=[[2,6],[6,8]] has determinant -20. For E, K=[[2,0],[0,8]] has determinant 16. The integral inertia test distinguishes them exactly. At q=4 the reciprocal quartic (x^2-5x+4)(x+2)^2 passes the first-lag test, but fails at higher lag. Thus retaining the cyclic identity of an endomorphism across its powers and in the pencil is substantive.

The reason is categorical: ordinary two-leg tensor equivalence allows separate changes of basis on each leg, whereas a trace needs a marked identification and simultaneous conjugation. Any tensor-dynamical extension needs the latter structure or an equivalent cyclic contraction operation. The general adelic comparison inequality applies to both example matrices and does not imply stability on this class.

## 4. A finite spectral Hilbert space and its limitation

For PSD T, quotient the polynomial space by the null space of the form. Evaluation on the distinct beta identifies the quotient with a weighted C^r, inner product sum_l w_l conj(f(beta_l))g(beta_l). Multiplication by z modulo the squarefree spectral polynomial is unitary on this quotient and reproduces the normalized trace moments using the weights. On the original endomorphism space, unitarizability additionally needs semisimplicity. The Jordan example [[2,1],[0,2]] and 2I yield identical characteristic polynomials and trace forms but only the latter is diagonalizable. Thus trace positivity captures spectral location, and a cohomological realization on the original space needs more structure.

## 5. Reproducibility and gates

    node verify.cjs > replay.json
    cmp replay.json receipt.json

Ten fixed fixtures include two elliptic-curve point-count examples over F5 and F7, stable/unstable reciprocal examples at square and nonsquare q, multiple off-circle pairs, repeated roots, and a defective Jordan matrix. Point counts use y^2=x^3+x+1 with the point at infinity; for these primes the discriminant is nonzero. The code uses exact BigInt integer arithmetic, determinant interpolation, a congruence inertia calculation and independent principal-minor tests. Receipt contains the complete small pencil samples, valuations, recovered polynomials, traces, matrices and failures. No external packages, GPU, QPU, Colab, protected data or numerical root solver. Lean is not provided in this phase.

## 6. Next mathematical gates (ATD-02)

- Define a marked category of placed tensor endomorphisms with composition and trace. Prove which local maps preserve the pencil invariants; independent left/right equivalence alone fails by Section 3. Treat ordinary matrices as a required conservative test.
- Seek an adelic comparison for trace or cyclic-contraction test objects that produces a quadratic PSD inequality directly, rather than recovering a polynomial and checking its roots. Require an independent geometric hypothesis capable of excluding H. An inequality valid on all integer matrices cannot suffice.
- Compare that hypothesis with Frobenius/polarization for curve cohomology and the Weil explicit-formula quadratic form. Establish an actual limiting trace formula on compactly supported test functions before claiming a number-field result. Control omitted places and the archimedean term; interpolation over all prime factors is not a bounded-window theorem.
- Keep chaos as a separate gate. Positive spectral measures and unitary realizations permit equally spaced eigenangles, including cyclic permutation matrices. Deriving Montgomery/Dyson statistics needs an additional mechanism for correlations; a one-point moment positivity result alone does not supply it.
- Seek an absolute-shtuka comparison only once precise public definitions can be matched to the marked endomorphism category. No claimed functor here.

## References

1. Tokuhiro Eto, Reading OpenAI's Proof of the Extended Riemann Hypothesis: An Introduction to Arithmetic Tensor Geometry, 2026-12-13/14, Example 5.2 and Theorem 5.3. https://hexagonmath.org/pdf/2612.01637v1
2. OpenAI, December 12, 2026 mathematical release; source history and listed preprints. https://github.com/openai/math/blob/0a7d702ba75db81ba09de7600adeefcd637588c1/history.md
3. Christopher Deninger, Primes, knots and periodic orbits (2023). https://arxiv.org/abs/2301.11643
4. Alain Connes and Caterina Consani, Weil positivity and Trace formula, the archimedean place (2020). https://arxiv.org/abs/2006.13771
5. Michael Rubinstein, independent ERH Lean verification; distinguishes kernel checks from statement correspondence. https://www.math.uwaterloo.ca/~mrubinst/openai_erh/
