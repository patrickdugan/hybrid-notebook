# ATD-07: Minimal-mass arithmetic Toeplitz quadrature and the operator negativity frontier

2026-12-14 | Analytical theorems and reproducible CPU diagnostics

Parent: 8d2bf0196add2f93959f022afd043ae876758e9c. ATD-06 obtained finite positive spectral measures by clipping the Fejer-smoothed signed density. The taper introduces sidelobes and changes the moments. Here we construct a finite spectral measure with exactly the original off-diagonal moments in exact arithmetic. The method is the classical Caratheodory-Fejer-Pisarenko decomposition of a singular positive Toeplitz matrix; the specific application to our arithmetic trace, convergence/error budget, and continuous-operator exponent are the scope of this note. No claim of a new RH proof or priority for the classical decomposition.

## 1. Unique minimum-mass positive extension

Let B be the real even pole-free arithmetic trace of ATD-06, or any real even continuous function for the finite construction. Fix Delta>0, N>=2, and put

    b_k=B(k Delta),  k=0,...,N-1,
    T_N=(b_|i-j|)_(0<=i,j<N),
    l_N=lambda_min(T_N),
    m_N=b_0-l_N,
    G_N=T_N-l_N I.

**Theorem 1.** Among all positive finite measures on the unit circle with the prescribed moments b_k for 1<=|k|<N, the least possible total mass is m_N. It is attained by a unique positive measure with rank(G_N) atoms (the zero measure in rank zero). In particular m_N>=max_(1<=k<N)|b_k|. The least nonnegative addition to the originally specified diagonal b_0 that makes T_N positive semidefinite is max(0,-l_N). If l_N>0, the minimum-mass procedure removes l_N from the diagonal instead.

Necessity: a positive measure of mass m has PSD Gram matrix T_N+(m-b_0)I, by integrating squares of trigonometric polynomials. Thus m>=b_0-l_N. At that bound G_N is PSD and singular. Its two-by-two minors give the pair bound.

For sufficiency and uniqueness, here is a proof of the singular case of the classical Caratheodory-Fejer theorem. Realize G_N as the Gram of vectors v_0,...,v_(N-1) in their span of dimension r<N. The map v_j -> v_(j+1), j<N-1, defines an isometry between their corresponding spans, by the Toeplitz identity. These spans are the whole r-dimensional space: the first linear dependence expresses v_k as a combination of its predecessors, and shifting that relation repeatedly expresses all later vectors in the span of v_0,...,v_(k-1). If v_0=0 the matrix is zero. Otherwise the dependence must occur with k<N and the first k vectors are independent, so k=r. In particular the partial isometry is a unique unitary U, with v_j=U^j v_0. Its spectral measure in vector v_0 is positive and reproduces all the prescribed moments. Cyclicity means there are exactly r distinct spectral points with positive weights.

To see uniqueness among all positive measures, the same first dependence defines a monic degree-r polynomial p with p(U)v_0=0. Any measure of the prescribed moments must integrate |p|^2 to zero, so it is supported on the r distinct roots of p (the cyclic unitary supplies r distinct roots on the circle). Its weights are determined uniquely by the Vandermonde system of the first r moments. This proves the theorem. The general full-rank case can be obtained by adding uniform Haar mass l_N when l_N>=0.

Thus exact untapered finite quadrature is always possible after the diagonal change, including for an indefinite arithmetic input. Self-adjointness alone is not evidence of RH; the diagonal repair is the relevant budget. The signed part of this budget is distinct from the Fejer clipping mass of ATD-06; one must not equate their finite-window values.

## 2. Real symmetric realization without roots on a grid

All our data are real and even. In a real Gram realization U is orthogonal. Its symmetric part

    S=(U+U^T)/2

has spectrum in [-1,1]. The moments are

    b_k = <v_0, T_k(S) v_0>,  1<=k<N,
    m_N = ||v_0||^2,

where T_k is the kth Chebyshev polynomial. This follows from T_k((U+U^{-1})/2)=(U^k+U^{-k})/2 and the reality of the moments. Each cosine eigenvalue x corresponds to a reflected pair of circle nodes exp(+/- i arccos(x)), with equal weights except at endpoints +/-1. The total pair weight is the squared length of the projection of v_0 onto the eigenspace of S. Consequently a diagonal real generator on the reflected frequencies +/- arccos(x)/Delta gives the required untapered samples. This is a finite vector-state realization, not the specific rank-one periodic Dirac perturbation of Connes-Consani-Moscovici.

An implementation can avoid explicit construction of U. On the first N-1 columns write

    H_ij = <v_i,v_j> = G_ij,
    J_ij = (<v_i,v_(j+1)>+<v_(i+1),v_j>)/2,
    H = Q diag(s) Q^T  (on the positive range).

In the orthonormal basis given by the columns of X Q diag(s^-1/2), where X has columns v_i, the matrix of S is

    diag(s^-1/2) Q^T J Q diag(s^-1/2).

The coordinate vector of v_0 has entries sqrt(s_j) Q_(0,j). Diagonalizing this symmetric matrix yields the nodes and weights. The proof uses the full positive range of H. The numerical implementation uses a relative eigenvalue threshold, checks contraction and reproduces all fitted moments independently. A threshold-induced approximation must be assessed by these residuals and cannot itself prove exact rank.

Uniformly sampled frequencies are aliased modulo 2 pi/Delta. The reported nonnegative frequencies are representatives in [0,pi/Delta]; reflection has been combined into the weight. Matching a representative with a known zeta ordinate is only a diagnostic.

## 3. Exhausting meshes: exact repair criterion and conditional weak limit

Consider ANY sequence Delta_j->0 and (N_j-1)Delta_j->infinity. Use the minimum masses and measures of Theorem 1, interpreting their circle frequencies in [-pi/Delta_j,pi/Delta_j). Then

    RH <=> sup_j max(0,-l_j)<infinity
       <=> sup_j m_j<infinity.

In fact if RH holds, each T_N is PSD and max(0,-l_N)=0. The two-dimensional vector (1,-1)/sqrt(2) on the first two coordinates yields 0<=l_N<=B(0)-B(Delta), so m_j->B(0). Conversely if the masses remain bounded, for any fixed t choose the nearest lattice lag k_j Delta_j->t, eventually inside the sampled window. The pair bound gives a global bound on |B(t)| by continuity. ATD-06 proves that bounded B is equivalent to RH. If RH fails, B is unbounded, and the same argument with a single arbitrarily large |B(t)| gives m_j->infinity along every exhausting sequence, not merely along a subsequence.

Under RH, the minimum measures converge weakly to the atomic measure of B. For detail, the mass m_j tends to B(0) and the nonzero sampled moments are untapered. Average cos(k Delta_j r) over k=1,...,n=floor(s/Delta_j), with s>0 fixed small. On the principal frequency interval the magnitude of this average is at most min(1,pi/(n Delta_j |r|)) by a geometric sum and the elementary sine lower bound. Thus the integral of one minus this average controls half the measure outside |r|>=2pi/(n Delta_j). Its value is m_j-(1/n)sum_k B(k Delta_j), arbitrarily small for small s and large j by continuity at zero. This proves tightness. On any convergent subsequence choose lattice lags approaching each fixed t. Tightness makes the difference between Fourier integrals at those lags and t tend to zero, so the limiting characteristic function is B(t). Fourier uniqueness identifies the limit. The same reasoning applies to the full trace C_a with its positive real-line weights and off-axis nonvanishing.

No convergence rate or individual node identification follows from weak convergence alone. In particular a cluster of nearby quadrature nodes can converge collectively to one atom. The finite data do not distinguish aliased spectral mass.

## 4. A continuous operator positivity-defect exponent

For T>0 let Q_T be the compact self-adjoint integral operator on L^2([0,T]) with kernel B(x-y). Put

    R(T)=max(0,-inf spec(Q_T)).

The finite matrix unscaled smallest eigenvalue depends on mesh density. This continuous definition isolates a normalization independent of that choice.

**Theorem 2.** For the pole-free trace of ATD-06,

    limsup_(T->infty) log(1+R(T))/T=delta,
    delta=sup_rho(Re rho-1/2).

Also R(T) is nondecreasing and RH is equivalent to bounded R(T).

Proof: compression to nested intervals gives monotonicity by the variational principle. The kernel bound |B(t)|<=M exp(delta |t|) from the absolutely convergent weighted zero sum gives ||Q_T||<=MT exp(delta T). If delta=0, RH holds and the integral operators are PSD (integrate squared Fourier integrals against the positive measure). Hence R=0.

For delta>0 fix any ell>0. Use two disjoint normalized indicator vectors on [0,ell] and [t,t+ell], t>ell. Their two-by-two compression has constant diagonal D_ell and off-diagonal

    B_ell(t)=(1/ell) integral_0^ell integral_0^ell B(t+v-u) du dv.

Its smaller eigenvalue is D_ell-|B_ell(t)|. By substituting the absolutely convergent zero sum, B_ell has the original spectral multiplier times ell*sinc^2(ell z/2). This multiplier has zeros only on the real axis and enhances large-real-frequency decay; it cannot suppress any off-line zero. The meromorphic Laplace-transform proof of ATD-03/06 therefore gives

    limsup_(t->infty) log^+ |B_ell(t)|/t=delta.

On a growing subsequence of such t, R(t+ell)>=|B_ell(t)|-D_ell. This proves the lower exponent and the theorem. No supposition that a rightmost zero exists is needed.

A precise connection to mesh repair is available at each fixed T: take Delta=T/N, partition [0,T] into N intervals and approximate the kernel by B((i-j)Delta) on each rectangle. In the normalized indicator basis the resulting operator is Delta*T_N, zero on the perpendicular complement. If omega_B is the modulus of continuity on [-T,T], the operator norm error is at most T omega_B(Delta), because (x-y)-(i-j)Delta has absolute value <=Delta. Therefore

    |R(T)-Delta*max(0,-lambda_min(T_N))| <= T omega_B(Delta).

If each arithmetic sample is itself uncertain by at most epsilon, the additional operator error is at most T epsilon (matrix row-sum bound). The unscaled matrix eigenvalue error is at most N epsilon by Weyl's inequality. These inequalities provide a route to certified positivity or negativity checks, but an interval sampler is required to invoke them numerically. Fixed-T convergence does not justify exchanging the limits T->infinity and Delta->0 without an additional error estimate. The same operator exponent proof works for the full trace C_a, with its corresponding weights.

This theorem converts the positivity problem into the norm of a negative part of a concrete integral operator. It remains a classical analytic reformulation. No independent upper bound below the known displacement range is supplied.

## 5. Reproducible numerical campaign

    node verify.cjs > replay.json
    cmp replay.json receipt.json

The verifier vendors the arithmetic sampler from ATD-06 at the parent commit (the prefix before the FFT code, with a new entry point). It evaluates the full and pole-free traces on step 1/64 through time 14 using 186,522 prime powers up to 2,545,914. There are 12 sampler checks including pole cancellation, a comparison with pinned trace values and independent direct prime sums. All sample and eigenvalue computations are binary64. The analytical trivial-zero tail estimate does not certify the other arithmetic errors.

For each of eight preselected (Delta,N) pairs, both C and B are fitted, 16 arithmetic sections in total. A dependency-free symmetric Jacobi eigensolver diagonalizes the original Toeplitz matrix, its shifted leading principal part, and the reduced cosine matrix. The solver checks eigenvector residuals and orthonormality. A fixed rank cutoff max(1e-14, 1e-11*largest leading eigenvalue) is used; eigenvalues of S are clipped to [-1,1] only for computing arccos, with contraction excursion recorded. All 16 sections pass the contraction and independent moment gates, and none has any measured excursion. The leading numerical rank is N-1 in all these sections. Maximum absolute moment error is 9.073e-10 relative to the **repaired sampled moments**. This does not bound their discrepancy from the exact explicit formula. All numerical original lambda_min values are positive, ranging from 1.413e-8 to 3.022e-5; therefore no positive diagonal addition is observed, and the minimum quadrature removes the indicated small mass. A certified sign is not established.

Out-of-window validation uses the next N-1 available lattice moments up to twice the training horizon, with no spectral refit. Across the 16 sections the RMSE ranges from 0.000172887 to 0.008691687. For a fixed Delta, increasing N often improves this error; the errors do not prove convergence of individual nodes.

Illustration: C with Delta=1/32, N=129, training horizon 4, holdout through 8, gives the lowest observed holdout RMSE 0.000172887. The eight largest reflected-pair weights yield:

| Positive frequency representative | Pair weight | Error to nearest listed reference ordinate |
|---:|---:|---:|
| 14.134702977 | 0.189959053 | 0.000022165 |
| 37.587189620 | 0.004115010 | 0.001011461 |
| 32.937683467 | 0.003261096 | 0.002621879 |
| 21.022027122 | 0.002448951 | 0.000012517 |
| 40.911059091 | 0.002072677 | 0.007659921 |
| 30.427813244 | 0.001349098 | 0.002937118 |
| 43.324865558 | 0.000792474 | 0.002207723 |
| 60.844442910 | 0.000546501 | 0.012664385 |

Seven of these eight are within 0.01 of the listed references; the eight most prominent unfiltered Fejer peaks in ATD-06 included six within 0.01, at a longer horizon of 14. These are different estimators and configurations, so the comparison is illustrative and not a controlled performance theorem. There is no use of the reference ordinates in the moment matrices or eigensolvers: they are appended after all fits. The row was selected post hoc for best extrapolation RMSE. It is not an independent accuracy guarantee.

The closest first-frequency match among the 16 sections occurs for B, Delta=1/64, N=65 (training horizon 1): 14.1347253056, error 1.64e-7 against the rounded reference. This is post hoc and the same section has the worst extrapolation RMSE (0.008691687). Its higher-frequency errors are much larger. At the finer mesh N=129, the dominant first-ordinate mass actually splits into two close nodes: B has representatives 14.135455 and 14.122047, and C has 14.133780 and 14.146493. This is a useful negative control against interpreting every quadrature node as a true zero or reporting only the closest match. The full node/weight lists and residuals for every section are retained.

Synthetic controls:
- A known symmetric positive spectrum with a DC atom and two reflected pairs (rank 5) is reconstructed at rank 5 with absolute fit residual 6.36e-14; its known frequencies and weights pass the independent accuracy checks.
- Shifting every synthetic frequency by 2pi/Delta leaves all lattice samples numerically indistinguishable, demonstrating the alias ambiguity.
- A known off-axis quartet B_toy(t)=cos(14t)cosh(0.2t) also admits the repaired self-adjoint quadrature, with small fitted moment error. However at Delta=1/8 and horizons 2,4,8,16 the required added masses are 0.151678, 1.051673, 8.400277, 94.553094. Self-adjointness of the repaired model survives this deliberate off-line spectrum.
- Coarse scaled Toeplitz estimates of the continuous operator defect for the same toy at nominal horizons 4,8,16,32 and Delta=1/4 give 0.130133, 1.202817, 14.108424, 423.294950; log(1+repair)/horizon reaches 0.189076 at 32 against the theoretical exponent 0.2. These are finite discretizations with N=T/Delta+1 samples (effective interval T+Delta in the rectangle argument), not certified continuum eigenvalues.

241 numerical or structural assertions pass, including 229 linear algebra/control assertions and 12 arithmetic sampler assertions. All fits are finite; no GPU, QPU, paid compute, Lean, interval-certified eigenvalues or independent exact-arithmetic proof replay. The peak comparison is a one-point spectral diagnostic, not a test of GUE.

## 6. Relation to geometry and next gate

The Caratheodory-Fejer-Pisarenko decomposition is classical; the CCM zeta spectral triple program also uses extensions of the classical Toeplitz theorem in its actual rank-one scaling perturbation construction. We have implemented a different finite model directly from the compact arithmetic trace. It avoids Fejer taper bias in the fitted lags and gives an exact analytical minimum mass budget, but most sections have nearly full rank and the quadrature has finite-window aliases and splitting. Neither these results nor the CCM numerical spectra alone establish convergence of a determinant to Xi.

Proposed next gate: rigorous interval arithmetic for prime weights and archimedean samples, then certified lower and upper bounds on the operator defect via the mesh estimate of section 4; separately test a frequency-windowed cluster estimator with held-out lags and a predeclared resolution ladder. Investigate a trace-class Fredholm determinant or canonical product built from the quadrature, but require a zero-counting normalization, controls for aliases/split atoms, and tightness of the weighted tails before interpreting any determinant limit. The major open problem remains a noncircular geometric proof of a bounded repair budget. No higher-frequency universal spectral statistics or comparison functor to shtukas is claimed.

## References

- Z. Yang, L. Xie, Frequency-selective Vandermonde decomposition of Toeplitz matrices with applications, Signal Processing 142 (2018), 157-167. Classical Caratheodory-Fejer-Pisarenko theorem and numerical context. https://www.sciencedirect.com/science/article/pii/S0165168417302700
- A. Connes, W. D. van Suijlekom, Truncated geometry on the circle, Lett. Math. Phys. 112 (2022), Theorem 2.11 (singular Toeplitz Vandermonde decomposition). https://doi.org/10.1007/s11005-022-01514-5
- A. Connes, C. Consani, H. Moscovici, Zeta Spectral Triples (2025). https://arxiv.org/abs/2511.22755
- ATD-03, ATD-04, ATD-05 and ATD-06 in this repository, with their explicit formula conventions and limitations.
