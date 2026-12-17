# ATD-11: Cyclic indefinite geometry, exact negative index, and adelic Fredholm determinants

2026-12-14 | Analytical trace-class realization; exact finite inertia experiments

Parent: ea61f015d0be5ac5acbcaffc9809c1d9ccc08c16 (ATD-10). We return from finite zero-count certificates to the structural positivity problem. For the fixed compact, pole-annihilating arithmetic trace of ATD-06, we construct an explicit cyclic indefinite metric realization. Its minimal negative index is exactly the number of distinct off-line conjugate spectral pairs, even if that number is infinite. We prove exhaustion of this index for continuous time sections and arbitrary exhausting Toeplitz meshes, identify the optimal trace-class repair, and relate its Fredholm determinant to the marked two-leg arithmetic tensor pressure of ATD-01.

Important classical precedent: Bombieri's "Remarks on Weil's quadratic functional in the theory of prime numbers, I" (2000), abstract, already states a negative-eigenvalue count for sufficiently large truncations when only finitely many zeros fail RH. Suzuki's 2023 screw-function paper and 2026 follow-up develop related operator realizations of the Weil distribution. We claim no priority for the underlying negative-index principle. Our scope is the fixed absolutely summable spline trace, the explicit cyclic signature dilation with multiplicities aggregated, exhausting meshes, trace-class determinant connection, and certified synthetic injection tests. The realization uses the zero spectrum in its proof; constructing its positive form independently from adelic geometry remains unresolved.

## 1. Signed cyclic realization of the fixed smoothed trace

Fix a,b>0. Let

    h(z)=sinc^4(a z),
    m(z)=2 cosh(b/2)-2 cos(b z),
    H(z)=h(z)m(z),
    z_rho=(rho-1/2)/i.

ATD-06 proves that the pole-free explicit-formula kernel is

    B(t)=sum_rho H(z_rho) exp(i z_rho t),

counting multiplicity. It is real, even and C^2 on the real line. We use only the classical explicit formula, zero symmetries, zero counting, and the compact-test properties established earlier. No RH premise is made.

Aggregate identical spectral locations: let Z be the set of distinct z_rho with W_z=multiplicity(z)*H(z) nonzero. Then sum_Z |W_z|(1+|z|^2)<infinity. The set is closed under z -> conjugate(z), z -> -z; W_conjugate(z)=conjugate(W_z), and W_z>0 at visible real z. Every nonreal z is visible, since h has only real zeros and m has zeros only on the boundary of the open critical strip |Im z|<1/2. Let

    b_* = number of unordered pairs {z,conjugate(z)} in Z with Im z !=0.

This is a count of DISTINCT conjugate pairs, not a zero count with multiplicities. For zeta, a distinct nonreal symmetric quartet supplies two such pairs, one at each sign of the ordinate. Multiple zeros at the same complex location change the nonzero coefficient, not the index of this particular trace kernel.

Define the spectral Hilbert space E=ell^2(Z) with a bounded Hermitian involution J by

    J_(z,conjugate(z))=W_z/|W_z|,
    all other entries zero.

Real visible locations have J_zz=1. A nonreal pair has block [[0,e^(i theta)],[e^(-i theta),0]], whose two eigenvalues are +1,-1. Thus the negative dimension of J is b_*.

Let v_z=sqrt(|W_z|), a vector in E, and D(t)=diag(exp(i z t)). D is a strongly continuous bounded group at each fixed t, since |Im z|<=1/2 and dominated convergence applies to each ell^2 vector. Directly,

    D(t) J D(t)^* = J,
    D(t)^* J D(t) = J,
    <D(x)^* v, J D(y)^* v> = B(x-y)

with the Hilbert inner product conjugate-linear in its first argument. This is a cyclic scaling representation on a Krein space (a Pontryagin space if b_* is finite), and becomes a positive Hilbert representation if all nonreal locations are absent. This is an explicit abstract spectral construction; it is not a claimed arithmetic construction of E or J independent of the zeta zeros.

## 2. Cyclicity and the exact negative-index theorem

The key infinite-dimensional step is a uniqueness statement for the exponential series. If a=(a_z) in ell^2(Z) is orthogonal to all D(t)^*v, t>=0, then

    sum_z a_z sqrt(|W_z|) exp(i z t)=0, t>=0.

The coefficients are absolutely summable by Cauchy-Schwarz. The series converges uniformly on compact real intervals and has exponential growth at most exp(t/2). Take its one-sided Laplace transform for Re s>1/2:

    0=sum_z a_z sqrt(|W_z|)/(s-i z).

The right side extends meromorphically to C: the locations are discrete with no finite accumulation point, and the series converges normally on compacts away from the poles, using absolute summability and the lower denominator bound for large |z|. By the identity theorem, every residue must vanish. Each retained W_z is nonzero, so all a_z=0. Thus the nonnegative-time feature vectors have dense linear span. The same proof applies if the exponential series vanishes almost everywhere on every finite positive-time interval, by its continuity.

For T>0 define Q_T on L^2([0,T]) with kernel B(x-y). Set

    V_T a(x)=sum_z a_z sqrt(|W_z|) exp(i z x).

This is a Hilbert-Schmidt map E -> L^2([0,T]), since sum_z |W_z| int_0^T |exp(i z x)|^2 dx<infinity. The factorization is exact:

    Q_T=V_T J V_T^*.

In particular Q_T is compact self-adjoint and trace class. Its quadratic form has at most b_* negative directions, because the image under V_T^* of a strictly negative subspace must be a strictly negative subspace for J. Write n_-(Q_T) for the number of strictly negative eigenvalues with multiplicity (possibly infinite).

**Theorem 1.**

    n_-(Q_T) is nondecreasing in T,
    lim_(T->infinity) n_-(Q_T)=b_*.

Moreover, for every sequence Delta_j ->0, (N_j-1)Delta_j ->infinity,

    lim_j n_-([B((i-k)Delta_j)]_(0<=i,k<N_j))=b_*.

The limits are in the extended nonnegative integers. If b_* is finite, the integer index of the continuous sections equals it for all sufficiently large T, and the same is true eventually along every exhausting lattice sequence.

Proof for the continuous sections: zero extension identifies the shorter L^2 space with a closed subspace of the longer one, and their compressed forms agree. Monotonicity follows. The ranges of V_T^* are nested under that zero extension. Their union is dense in E, since a vector orthogonal to every range has V_T a=0 for every T, so vanishes by the Laplace argument. Select any finite number k<=b_* of orthonormal vectors in the negative eigenspace of J. Approximate them simultaneously in norm by images of vectors in one L^2([0,T]). Since J is bounded, their k-by-k form matrix can be made arbitrarily close to -I_k, hence strictly negative definite. The source vectors are independent and give k negative directions for Q_T. Thus the limiting index is at least every finite k<=b_*. The upper bound was already proved.

For sampled matrices use the same factorization with V replaced by the finite evaluation map, giving the same upper bound. The dense span of D(t)^*v, t>=0, permits approximation of any k orthonormal negative directions of J by linear combinations of finitely many such vectors. Their coefficient subspace has a strictly negative Gram form. Replace the finitely many fixed times by their nearest nonnegative lattice points along any exhausting sequence. They eventually lie in the sampled window, and distinct selected times eventually remain distinct. Continuity of B preserves strict negativity on that fixed finite coefficient subspace. Thus eventually the lattice matrix has at least k negative eigenvalues. This proves the claim without requiring a bound on how long a window must be.

For a finite visible spectrum with r distinct locations, a lattice with distinct nodes exp(i z Delta) and N>=r gives the exact inertia (r-b_*,b_*,N-r) by Vandermonde row/column rank and Sylvester's law of inertia. This is the finite counterpart of ATD-01. Aliasing or repeated locations change the count of independent features. In the actual infinite spectrum the saturation proof uses density and avoids any finite Vandermonde assumption.

### Minimal index of a geometric realization

Any proposed realization of B(x-y) as a form of feature vectors in a Hilbert space equipped with a bounded indefinite metric having k negative dimensions gives n_- of every finite sampled Gram <=k. Theorem 1 therefore forces k>=b_*. Our explicit J realizes equality. In particular a proof that a geometric realization has a uniformly finite negative index would imply that only finitely many distinct zeros lie off the line, but would not establish RH. A proof of zero index would establish RH. This distinguishes the cost of a signed geometric correction from its magnitude, analyzed next.

## 3. Optimal positive repair in trace norm and its growth exponent

For a trace-class self-adjoint operator Q define Q_-=(-Q)_+ by spectral calculus. Then

    min_(P>=0, Q+P>=0) rank(P)=n_-(Q),
    min_(P>=0, Q+P>=0, P trace class) Tr P=Tr Q_-.

Indeed a correction of rank less than the dimension of the negative spectral subspace has a nonzero vector in that subspace on which it vanishes. For the trace claim, evaluate the inequality on an orthonormal family of negative eigenvectors and sum; positivity of P implies Tr P is at least their diagonal sum. The choices P=Q_- attain both bounds, with infinite rank permitted. The same reasoning applies to finite Hermitian matrices.

For our kernel, put M_0=sum_Z |W_z| and delta=sup_rho(Re rho-1/2). Zero symmetries give |Im z|<=delta. The rank-one expansion gives

    Q_T=sum_z W_z |e_z><e_conjugate(z)|, e_z(x)=exp(i z x),
    ||Q_T||_1 <= T M_0 exp(delta T),
    Tr Q_T = T B(0).

For the trace norm estimate the norm product of the two rank-one vectors is <=T exp(|Im z|T); the series is absolutely convergent in trace norm. Each rank-one trace is exactly T W_z, so the trace formula follows without any diagonal-evaluation assumption.

Define the trace repair A(T)=Tr (Q_T)_-. Then

    A(T)=(||Q_T||_1-T B(0))/2,
    R(T)=max(0,-inf spec(Q_T)) <= A(T).

By the operator negativity exponent proved in ATD-07 and the preceding upper norm bound,

    limsup_(T->infinity) log(1+A(T))/T=delta.

Under RH the repair is zero for all T; otherwise this equality forces positive exponential growth along a subsequence. A(T) is nondecreasing by the variational characterization as the supremum of -sum_i <f_i,Q_T f_i> over finite orthonormal families and zero extension. Thus a bounded trace repair, or even a subexponential trace repair, would suffice for RH. The rank criterion of Theorem 1 alone is weaker: finitely many off-line pairs can have bounded repair rank and exponentially growing repair trace. We do not obtain an independent estimate of either budget.

## 4. Adelic pencil reconstruction of the Fredholm determinant

For fixed T let F_T(z)=det(I+z Q_T), the ordinary trace-class Fredholm determinant. Since Q_T is self-adjoint, its factors are 1+z lambda_j, with sum |lambda_j|<infinity. Consequently:

    Q_T>=0
      iff every Taylor coefficient of F_T at zero is nonnegative
      iff F_T has no zero on the positive real axis.

If Q_T>=0, the product coefficients are nonnegative by absolute convergence. If Q_T has a negative eigenvalue, F_T has a positive real zero, impossible for a power series with nonnegative coefficients and constant term one. The remaining equivalence follows directly from the eigenvalue product. If R(T)>0, its reciprocal is the first positive zero; the number of positive zeros counted with multiplicity is n_-(Q_T). In particular the sign of one determinant at a large argument cannot suffice to detect an even number of negative eigenvalues.

Here is the exact connection to the finite marked arithmetic tensor pressure. Approximate the kernel on the N-by-N rectangles of a uniform partition of [0,T] with Delta=T/N by the left-endpoint values B((i-j)Delta). The corresponding finite matrix is Delta times the Toeplitz matrix. Let M_1=sum |W_z| |z|<infinity. The rank-one expansion gives a trace-norm error bound

    ||Q_T-Q_T^mesh||_1 <= 2 T Delta exp(delta T) M_1.

For each exponential e_z the piecewise-constant approximation differs by at most Delta |z| exp(max(0,-Im z)T) pointwise, by integrating its derivative. The product estimate for each rank-one term (expand the difference of the two outer products) and summation give the bound. It is at fixed T and does not give a uniform estimate as T increases. If each unscaled Toeplitz entry is then approximated by a rational number with absolute error <=epsilon, the additional trace-norm error is <=sqrt(N) T epsilon by the Frobenius bound and the rank bound N. Thus for fixed T, with Delta->0 and sqrt(N)epsilon->0, the rational matrices embedded as step operators converge in trace norm.

The classical continuity estimate for trace-class determinants yields locally uniform convergence of their ordinary determinants det(I+z M_N) to F_T(z). For each finite rational symmetric M_N, use a marked endomorphism pencil k I+M_N with sufficiently large positive rational k. Its determinant is positive. ATD-01's two-leg local pressure derivative gives

    -d sum_p P'_p(0,k I+M_N)=log det(k I+M_N),

where d is its dimension and local Smith exponents determine the derivative. With complete prime support, recover the rational determinant exactly by the product formula. Values at d+1 distinct k above the row-norm bound interpolate the polynomial det(k I+M_N); reverse coefficients to obtain det(I+z M_N). Its coefficients are the cyclic exterior-power traces. The marked identification of domain and codomain is essential. This construction is one explicit finite-to-continuum bridge from two-leg ATG data to a spectral positivity diagnostic. It neither makes the local pressure evaluations computationally cheap nor proves a uniform bound on the Fredholm zeros as T increases. The zero-spectrum argument supplies convergence at each fixed window; an independent geometric construction of the signed trace and its repair budget remains the main gap.

## 5. Exact finite cyclic and arithmetic-background experiments

The verifier uses the pinned ATD-09 full pole-free trace B with a=1/16, b=1/4, mesh 1/32, including its rigorous sample intervals. The base finite sections are from that phase; no new assumption of a globally positive zeta trace enters the finite tests.

### Rational synthetic spectral controls

Use circle nodes with rational real and imaginary components. The normalized real quartet at discrete lag k is

    q_k=cos(k theta)*(r^k+r^(-k))/2,

with exp(i theta)=(3+4i)/5 and r=129/128 for quartet A, and (5+12i)/13, r=65/64 for quartet B. On the physical lattice Delta=1/32 the displacements are 32 log(r), both strictly below 1/2. The quartet includes four distinct nodes of respective radii r and 1/r, with phases +/-theta; each has coefficient 1/4 in the moment expression. The moments are exact rational numbers calculated with integer powers and rational complex multiplication. These synthetic controls are not zeros of zeta. No actual off-line zeros are asserted.

The pure finite examples add positive atoms at the two real circle nodes +/-1 and at the reflected unit pair (3+/-4i)/5. We audit exact inertia by integer congruence elimination, including a zero-diagonal pivot control. For a large enough N (here N=16):

| Synthetic spectrum | Distinct nodes | Positive | Negative | Zero |
|---|---:|---:|---:|---:|
| Positive only | 4 | 4 | 0 | 12 |
| One quartet added | 8 | 6 | 2 | 8 |
| Two quartets added | 12 | 8 | 4 | 4 |
| One quartet with doubled coefficient | 8 | 6 | 2 | 8 |

The doubled coefficient control shows why the theorem counts distinct locations, not repeated mass. Shorter sections can miss negative directions even in a finite exactly known model; the one-quartet example has no negative eigenvalue at N=4, and the two-quartet example has none at N=6.

### Certified detection limits on the actual arithmetic background

For each amplitude arm add the synthetic quartet moment (or two) to the exact interval for B(k/32). Quantize to 10^16 units; include all sample and injection rounding errors in the absolute row-sum budget E. If the centered rational matrix is M, Weyl ordering gives

    n_-(M+E I) <= n_-(exact) <= n_-(M-E I).

We compute inertia of both shifted integer matrices by fraction-free Bareiss elimination. When all leading determinants are nonzero, the sign changes of their sequence beginning with +1 give the negative index (the signs of successive LDL pivots). Exact division is checked at every elimination, and both shifted determinant signs are recorded. Agreement of the two counts certifies the exact negative index. We separately check the algorithm against congruence elimination on nonsingular positive and indefinite small matrices.

Eight arms, six mesh/window configurations, 48 exact index certificates. The columns give the exact number of negative eigenvalues:

| Synthetic addition | N=17, Delta=1/16 | N=33, 1/16 | N=65, 1/16 | N=97, 1/16 | N=65, 1/32 | N=129, 1/32 |
|---|---:|---:|---:|---:|---:|---:|
| None | 0 | 0 | 0 | 0 | 0 | 0 |
| One, amplitude 1e-8 | 0 | 0 | 0 | 0 | 0 | 0 |
| One, amplitude 1e-6 | 0 | 0 | 0 | 0 | 0 | 0 |
| One, amplitude 1e-4 | 0 | 0 | 0 | 0 | 0 | 0 |
| One, amplitude 1e-2 | 0 | 0 | 0 | 2 | 0 | 2 |
| Two, each amplitude 1e-4 | 0 | 0 | 0 | 0 | 0 | 0 |
| Two, each amplitude 1e-2 | 0 | 0 | 2 | 4 | 2 | 4 |
| Two, each amplitude 1e-1 | 0 | 1 | 2 | 4 | 2 | 4 |

The corresponding horizons are 1,2,4,6,2,4. Both shifted matrices have nonzero leading determinants in every arm; the upper and lower index bounds agree in every case. The row uncertainty never exceeds 1.29e-14. The base itself is certified positive on these sections; since each synthetic quartet has two negative directions at most, adding the known finite positive base cannot produce more than two per quartet. This bound passes all tests.

The notable negative result is that amplitudes as large as 1e-4 can be invisible to every tested finite positivity section, even with two explicitly nonreal quartets added. The 1e-2 two-quartet injection eventually saturates the expected four negative directions at the tested larger sections. At horizon two, the finer mesh detects defects that a coarser one misses. These are tests of finite-window sensitivity on a specified fabricated modification of the arithmetic trace. They do not imply anything about the location, height or weight of any hypothetical actual off-line zero. Nor do they extend a finite positivity certificate to infinite windows.

### Local arithmetic tensor pencil controls

For two small integral 3-by-3 symmetric marked endomorphisms, compute all Smith factors at four positive shifts k above the row-norm bound; trial-divide their determinants' complete prime support and interpolate the determinant polynomial from the recovered finite valuations. The verifier independently checks exact determinants. The resulting coefficients of det(I+z M) are:

    positive control:       [1,9,25,21]
    two-negative control:   [1,3,-9,5].

The second matrix has inertia (1,2,0), positive determinant, and a negative exterior coefficient. Thus a parity-only determinant sign would miss its obstruction while the reconstructed full polynomial detects it. These tiny controls audit the exact ATG-pencil interface, not a large-scale factorization or continuum computation.

## 6. Reproduction and limitations

    node verify.cjs ../arith_tensor_dynamics_09/receipt.json > replay.json
    cmp replay.json receipt.json

All 236 assertions pass. The receipt contains the exact rational toy inertia results, leading determinant signs and row budgets for both shifts of all 48 arithmetic-background sections, and complete prime factor data for the small pencil controls. No GPU, QPU, paid compute, numeric eigensolver, Lean, or independent audit of the earlier interval sampler. The mathematical guarantees on the full arithmetic base are inherited from ATD-09's explicit-formula interval proof, not from the Platt-Trudgian verified-height theorem needed for the subsequent zero-count filters. This experiment does not use the published finite-height theorem to assert positivity of its perturbed matrices.

The analytic negative-index result is closely related to prior Weil-form spectral work, especially Bombieri. The fixed-spline setting permits a short direct proof, including infinite negative index and arbitrary exhausting meshes. The Fredholm determinant construction is a fixed-T convergence theorem with constants defined by the zero weights. We do not independently calculate those constants uniformly from the primes; nor do we derive a positive or bounded-index geometry directly from absolute shtukas, a tensor category, or semilocal arithmetic operators. The global RH question and GUE statistics remain open within this program.

## 7. Next gate: arithmetic rather than spectral input

A geometric construction should now be tested against the full *signed* cyclic form, including the exact minimal negative index and trace repair, rather than against only finite positive quadratures. Candidate semilocal or tensor-network realizations need either an independent geometric argument bounding the negative dimensions, which would imply finitely many off-line pairs, or a subexponential bound on the magnitude of their required corrections, which would imply RH. A proof that a finite collection of local error terms has uniformly bounded trace norm after all geometric limits would be a concrete target. Mere finite-window PSD or positive-definite compression after allowing a large repair does not meet that target.

The next practical study can use certified exterior coefficients or determinant bounds for rational Toeplitz sections under adversarial synthetic perturbations, and seek a noncircular estimate from prime/archimedean trace cancellation. A derivation of the complete trace from a marked cyclic tensor functor, including the signed local contributions and cohomological normalization, remains absent.

## References

- E. Bombieri, Remarks on Weil's quadratic functional in the theory of prime numbers, I, Rend. Mat. Acc. Lincei 9 (2000), 183–233. https://www.bdim.eu/item?id=RLIN_2000_9_11_3_183_0
- M. Suzuki, Aspects of the screw function corresponding to the Riemann zeta-function, J. London Math. Soc. 108 (2023), 1448–1487. https://doi.org/10.1112/jlms.12785
- M. Suzuki, Weil's quadratic form via the screw function (2026), https://arxiv.org/abs/2606.09096
- ATD-01 (local pencil pressure), ATD-03/06 (smoothed explicit formula and growth), ATD-07 (operator negativity exponent), ATD-08/09 (outward arithmetic and finite positivity) in this repository.
