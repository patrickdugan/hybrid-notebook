# ATD-02: Temporal adelic pressure, projective height, and Frobenius polarization

2026-12-14 | Finite-dimensional theorem and exact CPU verification

Follow-up to ATD-01 (commit 14a342d1de9ce1386765692bb0e17ce55908dac4). We derive a temporal interpretation of the genuine two-leg ATG comparison slack. It is an arithmetic height and distinguishes projective periodicity from generic polarized dynamics. A renormalized slack recovers the archimedean stability condition. This is a classical matrix/height-theoretic derivation using the new ATG formalism, with no priority claim.

## 1. Exact decomposition of the two-leg slack

Let A be an invertible d-by-d rational matrix, d>=1, and retain its marked domain/codomain identification. Place the two legs one unit apart. Let a_{p,i}(n) be the ascending local Smith exponents of A^n, and lambda>0. For this placement the ATG local functional is fixed by the scalar and direct-sum rules (Eto, Example 5.2):

    H(A^n)=log d
    P_p(lambda,A^n)=log sum_i exp(-lambda a_{p,i}(n) log p).

For rational A, only primes dividing the denominators of A or A^{-1} can contribute, independently of n. For integral A this is just the support of det A. Set

    R_n(lambda)=log(||A^n||_F/sqrt(d))
                  - (1/lambda) sum_p [log d-P_p(lambda,A^n)]
    G_n=log(||A^n||_F/sqrt(d)) - (n/d) log|det A|
    C_{p,n}(lambda)=log[(1/d) sum_i exp(-lambda(a_{p,i}(n)-mean_p(n))log p)]
    mean_p(n)=(n/d) v_p(det A).

R is the comparison slack of Eto Theorem 5.3, divided by lambda and centered by (log d)/2. Here the local functional on two legs agrees with the supremum B_p because it is uniquely determined on full-rank matrices by Smith reduction. The Frobenius norm is the Euclidean coefficient norm.

**Theorem 1.** Exactly,

    R_n(lambda)=G_n+(1/lambda) sum_p C_{p,n}(lambda),
    G_n>=0, C_{p,n}(lambda)>=0.

Proof: The scalar product formula converts the sum of local mean exponents times log p into (n/d)log|det A|. Jensen gives C>=0. The singular-value arithmetic-geometric mean inequality gives ||A^n||_F/sqrt(d)>=|det A^n|^(1/d), even for rational A. This proves the decomposition. For each fixed n, C/lambda ->0 as lambda->0 by differentiability and centering; hence G_n=lim_{lambda->0}R_n(lambda). Both R and G are invariant under scalar rescaling A -> cA, c nonzero rational.

## 2. The fixed-temperature dynamical invariant is a projective height

Let alpha_1,...,alpha_d be the eigenvalues with multiplicity in a splitting field K. At each place v of K use normalized absolute values and local-degree weights n_v summing to one over each rational place. Put r_v=max_i |alpha_i|_v. These maxima are independent of the choice of v over a rational place: Galois permutes the entire eigenvalue multiset. Write rho_p for the common finite-place maximum and rho_inf for the complex spectral radius.

**Theorem 2.** For every fixed lambda>0,

    lim_{n->infty} R_n(lambda)/n
       = log rho_inf + sum_p log rho_p
       = sum_v n_v log max_i |alpha_i|_v
       = h([alpha_1:...:alpha_d]).

This is the absolute logarithmic projective height of the eigenvalue vector. It is nonnegative, similarity-invariant, independent of lambda, and is zero precisely when every ratio alpha_i/alpha_j is a root of unity.

Proof: The largest p-adic norm of the entries of A^n is p^(-a_{p,1}(n)), by unimodular Smith invariance. The softmax local term differs from -lambda a_{p,1}(n) log p by a number in [0,log d]. The p-adic spectral-radius formula gives the limit of (1/n)log||A^n||_p as log rho_p. The archimedean spectral-radius formula gives the same for the Frobenius norm. The prime support is finite and fixed. For the height assertion, choose alpha_1 as a projective denominator and apply the product formula. Every place contributes log max(1,|alpha_2/alpha_1|_v,...), which is nonnegative. If the sum is zero, all ratios have height zero; by Kronecker's theorem they are roots of unity. Conversely roots of unity have unit absolute value everywhere. If the eigenvalues satisfy this ratio condition, some integer m>0 has alpha_i^m=c for all i, with c nonzero rational by Galois invariance. Thus A^m/c is unipotent; when A is semisimple it is the identity.

More precisely at fixed lambda,

    R_n(lambda)=n h([alpha])+ (j-1)log n + O(1),

where j is the maximum size of a complex Jordan block belonging to an eigenvalue of modulus rho_inf. At finite places Jordan expansion gives ||A^n||_p <= const*rho_p^n because p-adic absolute values of integer binomial coefficients are <=1; the lower bound follows from the spectral radius of A^n. At infinity the matching polynomial factor follows from the highest binomial coefficient on a maximal Jordan block, with equivalence constants from a fixed similarity. Thus R_n is bounded iff A is semisimple with all eigenvalue ratios roots of unity (projectively finite order). For such A, R_n is exactly periodic by scalar invariance. A defective zero-height example still grows logarithmically.

This shows why fixed-temperature saturation cannot serve as a universal arithmetic RH criterion: height zero is substantially more restrictive than a common archimedean modulus.

## 3. Renormalized temporal pressure and an exact crossover

The centered determinant gap satisfies

    lim G_n/n = log rho_inf - (1/d)log|det A| >=0.

The limit vanishes iff all eigenvalues share their archimedean modulus; boundedness of G_n is equivalent to that condition plus semisimplicity, by the same Jordan estimate. If |det A|=q^(d/2), the equal-modulus condition is precisely |alpha_i|=sqrt(q). For reciprocal polynomials, this is the spectral condition of ATD-01. Thus the lambda->0 derivative subtracts finite-place slope dispersion and retains the desired archimedean information.

The limits in n and lambda need not commute. In fact the double scaling can be evaluated. Define ascending local slopes s_{p,i} by sorting -log|alpha_i|_p/log p. Then

    a_{p,i}(n)/n -> s_{p,i}.

Proof: The minimum Smith exponent of exterior^k(A^n) is the sum of the k smallest a's (Smith diagonalization commutes with exterior powers). Apply the p-adic spectral-radius formula to exterior^k A, whose eigenvalues are k-fold products, and subtract consecutive cumulative limits. This also proves that the entire local slope vector is recoverable from asymptotic exterior-power pressures.

For lambda_n=theta/n, fixed theta>0, continuity of finite softmax and fixed prime support give

    lim R_n(theta/n)/n
      = log rho_inf
        + (1/theta) sum_p log[(1/d) sum_i exp(-theta s_{p,i} log p)].

The right side is continuous as theta->0, approaching log rho_inf-(log|det A|)/d; as theta->infty it approaches the projective height. Each finite contribution after centering is a nondecreasing function of theta by convexity of the cumulant generating function. This explicitly exhibits the thermal crossover between average local slopes and extremal local slopes.

## 4. Exact geometric control: rational polarizations

Introduce marked rational endomorphisms (V,A,q,G), with G a positive-definite rational symmetric form and A^T G A=qG for positive rational q. Adjoint X^dagger=G^{-1} X^T G is defined on End(V); the normalization A/sqrt(q) is unitary after scalar extension to R. In the cyclic algebra generated by A and A^{-1}, dagger sends A to q A^{-1}. For a complex polynomial f, extend dagger conjugate-linearly, and obtain

    Tr(f(A/sqrt(q))^dagger f(A/sqrt(q))) >= 0.

Proof: conjugate by G^(1/2); the displayed trace is the sum of squared moduli of matrix entries. Its moment kernel is the finite Weil form of ATD-01. This positivity is derived directly from the polarization and requires no interpolation or spectral root solver. Tensor products preserve positive forms and multiply weights; direct sums preserve a common weight. Marked composition of similitudes on the same polarized space multiplies weights. Simultaneous basis changes transport G covariantly.

**Theorem 3.** For A over Q and q>0 rational with |det A|=q^(d/2), the following are equivalent: (i) G_n is bounded; (ii) A is semisimple with all |alpha|=sqrt(q); (iii) there exists rational SPD G with A^T G A=qG.

(i)<->(ii) follows above. (iii)->(ii) follows from orthogonal similarity. For (ii)->(iii), diagonalizability with unit-modulus normalized eigenvalues gives bounded powers and bounded inverse powers of B=A/sqrt(q). Average (B^n)^T B^n for n=0,...,N-1. These averages are uniformly bounded above and below in the SPD cone. A convergent subsequence has a positive limit G0 fixed by B^T G0 B, by telescoping. The symmetric solutions of A^T G A=qG are a rational linear subspace; rational points are dense in it, so approximate G0 within the open positive cone. Rescale to an integral SPD certificate if desired.

This parallels the established Rosati proof for abelian varieties: polarization supplies a positive trace form on the endomorphism algebra and Frobenius satisfies pi*pi^dagger=q. The Frobenius setting needs its algebraic geometric positivity theorem. A rational SPD matrix on a chosen representative is a finite analogue, not a constructed arithmetic cohomology theory or a new proof of Weil. Mere alternating similitude is insufficient: in dimension two every matrix of determinant q satisfies A^T J A=qJ for the standard symplectic J, including the unstable H in ATD-01.

## 5. Ordinary versus supersingular controls

For rank two let A=[[0,-q],[1,t]], so chi_A=x^2-tx+q. If t^2<4q then G=[[2,t],[t,2q]] is an explicit positive integral polarization.

For the elliptic curve y^2=x^3+x+1 over F5 there are 9 points, t=-3, q=5. The characteristic polynomial is x^2+3x+5; its complex roots have modulus sqrt(5). At p=5 the Newton slopes are (0,1). Directly, A^n mod 5 is nonzero (the nonzero eigenvalue survives), so Smith exponents are exactly (0,n) for every n. For all other primes the exponents vanish. Consequently

    R_n(lambda)=G_n+(1/lambda) log cosh(lambda*n*log(5)/2).

The same calculation for F7 gives t=3 and slopes (0,1) at 7. G_n is bounded by the exhibited SPD metric; R_n/n tends to log(5)/2 or log(7)/2 for every fixed lambda>0. At lambda=theta/n the asymptotic rate is log cosh(theta log(q)/2)/theta. In particular, lim_{lambda->0}lim_{n->infty}R_n(lambda)/n = log(q)/2, whereas lim_{n->infty}lim_{lambda->0}R_n(lambda)/n = 0.

For y^2=x^3+1 over F5, point count 6, t=0; the curve is supersingular, A^2=-5I, both slopes 1/2, and both gaps vanish for even powers. The test uses actual finite-field point counts. The matrices are companion realizations of the Frobenius polynomials, not a claim that point enumeration constructs a canonical cohomology basis.

The ATD-01 stable E and unstable H have equal finite Smith data for all powers; the difference is entirely G_n and its archimedean growth. The Jordan control A=[[2,1],[0,2]] has G_n=(1/2)log(1+n^2/8), and zero linear growth, but no positive polarization. Stable scalar and sign controls close the obvious degeneracies.

## 6. Verification

    node verify.cjs > replay.json
    cmp replay.json receipt.json

The verifier checks 8 deterministic rank-two fixtures, every power 1..64, exact determinant and Smith relations, exact positive metric equations, independent direct lambda=1 pressure products and the exact decomposition. It stores squared exponentials as reduced BigInt fractions, with selected rows at n=1,2,4,8,16,32,64. For d=2, q=|det A|, the centered squared exponential is ||A^n||_F^2/(2q^n); the local squared correction for exponents a<=b is (p^(b-a)+1)^2/(4p^(b-a)). Direct prime products and the centered-factor expression are calculated separately. It also checks an explicit tensor product of two positive certificates.

All arithmetic assertions are exact. The general theorems above are handwritten proofs, not Lean proofs. No GPU, QPU, data downloads or compute credits used.

## 7. Next gate: cyclic geometry and the number field

The finite result isolates two genuinely different conditions: arithmetic slope uniformity at every place (height zero), and archimedean normalized spectral stability (zero centered growth). The former excludes ordinary Frobenius; any proposed global geometry must preserve this distinction. A comparison proof for tensor families must justify exchange-rate scaling and cannot silently commute the temporal and lambda->0 limits.

The next research gate is to construct an intrinsic positive form from a geometric operation on cyclically marked arithmetic tensors. The finite polarization axiom is sufficient but its existence is already equivalent to bounded centered growth, so assuming it in a number-field analogue would be circular. Seek an independent geometric positivity argument analogous to Rosati or a trace-space compression as in Connes–Consani; establish the actual explicit-formula distribution before any infinite limit. Deninger's orbit flow and the absolute-shtuka program are possible sources of the missing cyclic structure; a functor is not constructed here. A separate mechanism would still be necessary for GUE correlations.

## References

- Tokuhiro Eto, Reading OpenAI's Proof of the Extended Riemann Hypothesis: An Introduction to Arithmetic Tensor Geometry, Example 5.2 and Theorem 5.3 (2026). https://hexagonmath.org/pdf/2612.01637v1
- Frans Oort, Abelian varieties over finite fields, section 3 (Rosati positivity and Frobenius). https://math.nyu.edu/~tschinke/books/finite-fields/final/05_oort.pdf
- J. S. Milne, The p Riemann Hypothesis, Theorem 1.30 (Frobenius and polarization). https://www.jmilne.org/math/xnotes/pRH.pdf
- Alain Connes and Caterina Consani, Weil positivity and Trace formula, the archimedean place (2020). https://arxiv.org/abs/2006.13771
- Christopher Deninger, Primes, knots and periodic orbits (2023). https://arxiv.org/abs/2301.11643
