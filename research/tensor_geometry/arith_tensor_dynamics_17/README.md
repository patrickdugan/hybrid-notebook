# ATD-17: High-order cardinal repair, certified Schur positivity, and a polynomial-size mesh criterion

Date: 2026-12-15. Parent: 6f58f1f2a2ed4dc70f72f4a7c21648ec178a3c02 (ATD-16). All prior phase files are unchanged.

For the original ATD-15/16 kernel, the T=12 certified upper bound on minimum trace repair decreases from 0.08709067766032541... to 0.009204096329009603... . The new finite positive matrix has 1537 nodes at spacing 1/128. Centered odd-degree interpolation through degree 11 is certified contractive, and the compensated Fourier campaign reaches 8192 modes. This remains an upper bound; it does not detect any genuine negative eigenvalue.

A separate analytical result changes the compact smoothing filter by a fixed convolution that preserves every nonreal spectral location. For that kernel, a polynomial-size family of uniformly sampled Toeplitz matrices has exactly the original trace-repair growth exponent. This is a reduction of the global question, not the arithmetic bound needed to settle it. No zeros or finite-height RH verification are used in the numerical certificates.

## 1. Exact contraction certificates through degree 11

For an interior cell parameter v in [0,1], let m>=0 and d=2m+1. Use the centered consecutive nodes -m,...,m+1 and Lagrange weights w_i(v). Set

    g(v)=sum_i w_i(v) exp(i theta i),
    z=sin(theta/2)^2.

The squared modulus is the exact polynomial

    |g(v)|^2 = sum_(i,j) w_i(v) w_j(v) T_|i-j|(1-2z),

where T_j is the Chebyshev polynomial. Multiplying by (d!)^2 clears the Lagrange denominators. Write the resulting contraction gap as

    (d!)^2 (1-|g(v)|^2) = sum_(k=0)^d Q_k(v) z^k.

For degrees 1,3,5,7,9,11, stencils.cjs computes all the integer coefficients Q_k using polynomial multiplication and the Chebyshev recurrence. It checks that Q_k=0 for k<m+1. To certify positivity of each other Q_k on [0,1], it converts to Bernstein degree 2d: if Q_k=sum_h a_h v^h, its Bernstein coefficient at index j is sum_(h<=j) a_h binom(j,h)/binom(2d,h). Multiplication by (2d)! makes that number an integer. All these numerators are nonnegative. Since every Bernstein basis function and z^k is nonnegative on the specified domain,

    |g(v)| <= 1     for every real theta.

This is a finite exact polynomial certificate, not a sampled frequency test. It covers the six specified degrees only. A separate Bernstein computation certifies the common absolute-cardinal-weight bound sum_i |w_i(v)|<=3; the sign of each weight is constant in the open cell, determined at v=1/2. A one-sided cubic control at theta=pi/2 and v=1/2 has weights (5,15,-5,1)/16 and squared modulus 37/32, so the contraction property cannot be presumed for arbitrary stencils.

For a grid with an even number N of cells, the first and last two cells use the ATD-15 quadratic panels. On each remaining cell k (zero-based), use m'=min(m,k,N-1-k), so the maximum stencil fits inside the sample grid. All adjacent pieces agree at their shared node. The map is cardinal, and interpolation of the two kernel arguments is C=Phi M Phi*. The mixed stencil is contractive at every frequency by the above certificate and the quadratic identity of ATD-15. Its Lebesgue bound is 3, and each stencil diameter is at most d Delta. Thus the inherited alias bound is

    eta(T,R) + 9 eta(T+2d Delta,R).

### Certified whole-window moments

Write u=2v-1 and t=theta/2. Centered nodes become the odd integers -d,-d+2,...,d. The paired half-cell polynomial has real even coefficients and purely imaginary odd coefficients. Store their real amplitudes b_i, obtained exactly as interval sums of the rational half-cell weights times cos(jt) or sin(jt). The local normalized squared norm and overlap are

    a = sum_(i,j same parity) b_i b_j/(i+j+1),
    s = sum_i b_i J_i(t),

where J_i is the average of u^i cos(tu) for even i, or u^i sin(tu) for odd i, on [-1,1]. For |t|<=1 the code integrates 24 Taylor terms and encloses the omitted remainder by one unit at scale 10^32. For larger t the exact integration-by-parts relations are

    J_0=sin(t)/t,
    J_i=(i J_(i-1)-cos(t))/t   for odd i,
    J_i=(sin(t)-i J_(i-1))/t   for even i.

The quadratic boundary panels use the same moment routines at theta. Combine all local moments by their physical lengths before applying the ATD-15 rank-two formula once to the entire plane-wave residual. The unit tail bound survives contraction. The existing 513 low-mode coefficient overlaps are checked against ATD-13. The 1/64 cubic control also overlaps the ATD-16 evaluated interval at each of its four cutoffs.

## 2. Refined arithmetic grid and certified fixed-precision Schur recursion

The original exact compact-trace sampler is evaluated at 1537 lags j/128, j=0,...,1536, with the same a=1/16, b=1/4 filter and sieve ceiling 268338. All 769 shared lags overlap the pinned ATD-15 enclosures. The widest interval is 1037450286542 units at scale 10^32, about 1.0375e-20. Sparse prime/lag visits: 1221355.

The first attempt to extend the ATD-15 fraction-free determinant chain to the full 1537-dimensional matrix reached the execution limit before returning a receipt. That timeout does not indicate matrix indefiniteness. We replaced it with a bounded-precision Schur certificate. This is a different algorithm for the same strict positivity claim and requires neither huge exact determinants nor an approximate eigensolver.

### Formal coefficient-kernel criterion

For real symmetric Toeplitz lags t_0,...,t_(n-1), put

    F(z)=t_0+2 sum_(j=1)^(n-1) t_j z^j,
    A(z)=(F(z)+t_0)/(2t_0),
    z g(z)=(F(z)-t_0)/(F(z)+t_0).

When t_0>0, A(0)=1. The coefficient matrix of the formal kernel (F(z)+F(w)^*)/[2(1-z w*)], truncated to powers below n in each argument, is the Toeplitz matrix. Algebra gives

    K_T(z,w)=t_0 A(z) A(w)^* [1+z w* K_g(z,w)],
    K_g(z,w)=(1-g(z)g(w)^*)/(1-z w*).

Multiplication by an invertible lower-triangular power-series coefficient matrix gives a congruence. Strict positivity is therefore equivalent to strict positivity of the size n-1 coefficient matrix of K_g. If k=g(0) and h=(g-k)/(z(1-k g)), then for |k|<1,

    K_g(z,w)=(1-k^2)[1+z w* K_h(z,w)]/
                 [(1+k z h(z))(1+k w* h(w)^*)].

Again the denominators have constant term one. The necessary and sufficient strict positivity test is that each of the n-1 successive reflection coefficients lies inside (-1,1). This uses only formal truncated power series and triangular congruence; no boundary analyticity premise is needed.

Represent g=N/D, initially N_j=t_(j+1), D_j=t_j for 0<=j<n-1. The exact update is

    k=N_0/D_0,
    N'=(N-kD)/z,
    D'=D-kN.

The constant in N-kD is exactly zero and is dropped. Both arrays shorten by one. The next denominator constant is D_0(1-k^2)>0.

### Rigorous dyadic error radius

Choose F_0=2^3072. Store integer midpoints n_j,d_j and a common integer radius E such that each true numerator/denominator coefficient, multiplied by F_0, lies within E of the midpoint. Initially all coefficients are exactly represented (E=0). If d_0>E, choose k_hat=trunc(n_0 F_0/d_0). A rigorous bound on the error in F_0 k is

    e_k=ceil((|n_0 F_0-k_hat d_0|+E(F_0+|k_hat|))/(d_0-E)).

Certify |k_hat|+e_k<F_0. Each updated midpoint uses one integer multiply followed by a dyadic right shift for the product; the rounding error is less than one. If M is the maximum absolute old midpoint, then

    E' = ceil((E(F_0+|k_hat|)+(M+E)e_k)/F_0)+1

encloses every updated coefficient. This follows by expanding the product with the old multiplier error and the old coefficient error, using M+E to bound the true coefficient. The recursion proves every strict reflection inequality at fixed precision while recording a rigorous radius, rather than treating roundoff as negligible.

Center each input interval on the 10^18 lattice. Its symmetric row-error upper bound is 1537 lattice units. Subtract row error plus 10000 units from the diagonal before the Schur test. All 1536 reflection steps pass. Weyl ordering yields

    lambda_min(M_(1/128)(12)) > 10^(-14).

The maximum radius bit length is 2501; the minimum reflection gap is at least 0.012027101600, and the minimum certified unnormalized denominator lower bound in lag-lattice units is 5378603729279. There were 2357760 midpoint coefficient updates. The certificate checks 750 exhaustive signed four-dimensional controls against independent exact dense Sylvester elimination (83 positive, 667 rejected). The 769 inherited overlaps and scale/contract checks are included. Operation count is quadratic in n at the chosen precision; the proof does not assert fixed precision works at all horizons or a wall-clock complexity theorem. It is a strict positivity test, with the ATD-16 exact inertia path retained for indefinite sections.

## 3. Certified arithmetic repair results

The new evaluated Fourier campaign uses the already-certified original kernel at T=12, not the smoother introduced in section 4. All errors, coefficients, primitive Parseval energy, alias pads and tails are outward BigInt intervals. The 1/64 grid uses K=4096 and the new 1/128 grid uses K=8192.

| Maximum interior degree | 1/64, K=4096 upper | 1/128, K=8192 upper | 1/128 symmetric trace-norm upper |
|---:|---:|---:|---:|
| 3 | 0.087090678 | 0.012709626 | 0.041317789 |
| 5 | 0.070713589 | 0.009963656 | 0.027137472 |
| 7 | 0.067536296 | 0.009469115 | 0.023908523 |
| 9 | 0.066265515 | 0.009290676 | 0.022513236 |
| 11 | 0.065605304 | 0.009204097 | 0.021731386 |

For degree eleven on the refined grid:

| K | Evaluated one-sided upper | Tail upper | Total repair upper |
|---:|---:|---:|---:|
| 512 | 0.001665589 | 2.741609426 | 2.743275014 |
| 1024 | 0.002219195 | 0.372110668 | 0.374329862 |
| 2048 | 0.005428767 | 0.049916618 | 0.055345385 |
| 4096 | 0.008033783 | 0.006632567 | 0.014666350 |
| 8192 | 0.008329784 | 0.000874313 | 0.009204097 |

All displayed decimals are rounded upward independently. The best exact total upper is

    920409632900960380884359462087 / 10^32
    = 0.00920409632900960380884359462087.

This is approximately 9.46-fold below the ATD-16 best and 35.27-fold below ATD-15. At K=512 on the refined grid the degree-five evaluated residual is smaller than degree eleven; the higher degree is not universally preferable at every cutoff. The final evaluated contribution is about 90.5% of the total. The higher-degree stencil gives diminishing improvement on a fixed mesh because the filter's inverse fourth-power tail and unresolved frequencies remain. The true negative trace could still be zero.

## 4. Polynomial-size growth criterion after fixed compact smoothing

This section is a separate analytical result. It changes the kernel by a fixed extra compact smoothing. The smoothing is arithmetic-compatible and preserves the spectral obstruction, but no refined-grid numerical receipt in this phase evaluates it. It does not give a subexponential prime-power enumeration algorithm.

Let z_rho=(rho-1/2)/i and let W_z be the aggregated nonzero weights of ATD-11. Put

    B(t)=sum_z W_z exp(i z t),
    M_0=sum_z |W_z| < infinity,
    delta=sup_rho |Im z_rho| <= 1/2.

The fixed spline multiplier has nonzero weight at every nonreal spectral location in the open strip. This is the unconditional ATD-11 spectral representation, not a zero list.

### A compact Gevrey-type multiplier

Set alpha_j=1/(64 j^2), and let U_j be the uniform probability measure on [-alpha_j,alpha_j]. Define the probability measure mu by the infinite convolution of U_j*U_j, j>=1. This exists as the distribution of an absolutely convergent sum of bounded independent variables. Its support radius is 2 sum_j alpha_j<1/16. The entire transform is

    S(z)=prod_(j>=1) sinc(alpha_j z)^2.

The product converges uniformly on complex compacts because each factor is 1+O(alpha_j^2 |z|^2) there and sum alpha_j^2 is finite. At a nonreal z every individual factor is nonzero, and the summable deviations prove the product is nonzero. On the real axis S>=0. Thus the new kernel

    B_S=B*mu = sum_z W_z S(z) exp(i z t)

retains every off-line location and preserves nonnegativity of the visible real weights. Convolution uses a symmetric measure, so the sign convention for the transform is immaterial. The kernel is real and even. The infinite convolution can also be defined by finite compact arithmetic convolutions; the omitted displacement after J factors is at most 1/(32J). On a fixed compact time interval the error is bounded by the modulus of continuity of B on that interval enlarged by the support radius. An efficient certified evaluation algorithm for these new samples is still absent.

For |Im z|<=1/2, the integral formula for sinc and the elementary bound on sin give

    |sinc(alpha_j z)| <= exp(alpha_j/2) min(1,1/(alpha_j |z|)).

Consequently |S(z)|<=exp(sum_j alpha_j), and for an integer T>=1 and cutoff

    Lambda(T)=128 (T+1)^2,

every |z|>=Lambda(T) obeys

    |S(z)| <= exp(sum_j alpha_j) 4^(-(T+1)).

Indeed alpha_j |z|>=2 for j<=T+1. This stretched-exponential decay is uniform in the strip and does not require arithmetic cancellation.

### The spectral growth exponent survives smoothing

Write Q^S_T for the integral operator with kernel B_S(x-y). Its trace norm is at most T exp(delta T) sum_z |W_z S(z)| by the rank-one representation. For the lower bound, compress it to the two orthonormal unit-interval indicators on [0,1] and [t,t+1], for t>1. Their diagonal entries coincide, and the cross term is

    L(t)=sum_z W_z S(z) sinc(z/2)^2 exp(i z t).

The coefficients are absolutely summable and nonzero at every nonreal spectral location. The one-sided Laplace transform initially equals sum_z W_z S(z) sinc(z/2)^2/(s-i z) for Re s>delta. This sum extends meromorphically by normal convergence on compacts away from the discrete poles. If delta>0 and the limsup exponential growth rate of 1+|L(t)| were less than delta, the transform would be analytic in a half-plane containing a pole with nonzero residue. The identity theorem excludes that possibility. Hence the limsup growth rate equals delta. The compression has negative trace at least max(0,|L(t)|-L(0)), which supplies the lower bound for Q^S_(t+1). Trace repair is nondecreasing under window enlargement. Taking integer horizons gives

    limsup_(T in N, T->infinity) log(1+Tr(Q^S_T)_-)/T = delta.

When delta=0, all visible weights are nonnegative and Q^S_T is PSD. This establishes the same obstruction exponent as the original kernel.

### Stable polynomial least-squares reconstruction

To avoid an exponentially large norm from high-degree equispaced cardinal interpolation, use a local least-squares projection with oversampling. For degree p and any complex polynomial P on [0,1], expand in normalized shifted Legendre polynomials. The derivative norms satisfy

    ||(sqrt(2n+1) P_n(2x-1))'||_2^2 = 2(2n+1)n(n+1).

For completeness, on [-1,1] integration by parts against lower-degree Legendre polynomials shows P_n'=sum_(k<n,n-k odd)(2k+1)P_k. Orthogonality then gives ||P_n'||_2^2=n(n+1); shifting to [0,1] yields the displayed formula. Cauchy-Schwarz in the normalized expansion and the exact sum

    sum_(n=0)^p 2(2n+1)n(n+1) = p(p+1)^2(p+2)

give ||P'||_2 <= (p+1)^2 ||P||_2. Apply the fundamental theorem of calculus to each cell of the left-endpoint quadrature of |P|^2. Its difference from the integral is bounded in absolute value by (1/q) integral_0^1 |(|P|^2)'| <= 2(p+1)^2 ||P||_2^2/q. Hence for q=4(p+1)^2,

    (1/2)||P||_2^2 <= (1/q) sum_(j=0)^(q-1) |P(j/q)|^2
                   <= (3/2)||P||_2^2.

On each physical panel of length h, fit a degree-p polynomial by ordinary unweighted least squares to its q left-endpoint samples. Let Phi denote this linear reconstruction on the whole interval, with mesh Delta=h/q. The discrete fit is an orthogonal projection in the q-dimensional sample space. The lower sampling inequality gives

    ||Phi||^2 <= 2 Delta.

Reconstruction need not be cardinal or continuous across panels. It reproduces all degree-p polynomials on each panel, and positivity transfer C=Phi M Phi* remains valid. The upper norm bound also gives Tr(C)_- <= 2 Delta Tr(M)_-, by using Phi M_- Phi* as an explicit positive repair.

### Explicit polynomial grid and error

At integer T>=1 take

    p=T,
    Lambda=128(T+1)^2,
    m=1536(T+1) panels per unit length,
    h=1/m, q=4(T+1)^2,
    Delta=1/(m q),
    N=T m q=6144 T(T+1)^3.

The samples lie at j Delta, j=0,...,N-1. Let M^S be the Toeplitz matrix of B_S on this mesh and C^S=Phi M^S Phi*. For e_z(x)=exp(i z x) and g_z=Phi(e_z sampled), put b_+=max(0,-Im z). If |z|<=Lambda, Taylor approximation of degree p on a panel has pointwise remainder at most exp(b_+ T)(Lambda h)^(p+1)/(p+1)! <= exp(b_+ T) 4^(-(p+1)), because Lambda h=(p+1)/12 and e<3. Summing the squared bounds and using polynomial reproduction and ||Phi||^2<=2 Delta gives

    ||g_z-e_z||_2 <= (1+sqrt(2)) sqrt(T) exp(b_+ T) 4^(-(T+1)).

For arbitrary z, ||g_z||_2 <= sqrt(2T) exp(b_+ T) and ||e_z||_2 <= sqrt(T) exp(b_+ T). The original rank-one series is absolutely trace-class, and the discrete congruence of its sampled series is also absolutely trace-class. For each pair |e_z><e_conjugate(z)|, the difference from |g_z><g_conjugate(z)| has trace norm bounded by the sum of the two product-norm errors. The two growth factors multiply to exp(|Im z| T). For low modes the above approximation supplies 4^(-(T+1)); for high modes use the crude rank-one sum bound and the transform tail for S(z). Summation against the absolutely summable |W_z| gives, with a constant independent of T,

    ||Q^S_T-C^S_T||_1 <= C M_0 T exp(T/2) 4^(-(T+1)) -> 0.

No cancellation assumption or exchange of uncontrolled limits occurs here.

Since negative trace is 1-Lipschitz in trace norm for self-adjoint operators,

    Tr(Q^S_T)_- <= 2 Delta Tr(M^S)_- + o(1).

The sampled rank-one expansion separately gives Delta ||M^S||_1 <= T exp(delta T) sum_z |W_z S(z)|. Combine this upper bound with the preceding lower bound and the established exponent for Q^S_T. We obtain the exact polynomial-size criterion

    limsup_(T in N, T->infinity)
      log(1 + Delta(T) Tr(M^S(T))_-)/T = delta.

In particular, subexponential weighted finite Toeplitz repair on this explicit O(T^4)-node family is equivalent to RH. The smoother must be retained; this proof does not establish the polynomial mesh claim for the original fixed spline kernel. The large constants in the schedule are deliberate elementary bounds (N=161980416 at T=12); the result is theoretical, not a practical new evaluation campaign. Nor does it make the arithmetic input cheap: finite prime support still extends exponentially with T, the infinite compact smoothing needs an outward evaluation method, and the finite Toeplitz repair growth bound is open. No independent Lean or external review of the argument is claimed.

mesh.cjs checks the exact Legendre derivative sum for p=0,...,12, the two Gram matrix inequalities for the oversampled grids by integer Bareiss elimination, and six undersampling failures. It also verifies the explicit schedule for T=1,...,64. These controls test finite identities and inequalities, not the analytic spectral argument or actual values of B_S.

## 5. Reproduction

With the pinned ATD-13, ATD-15 and ATD-16 input files present, from this directory:

    node stencils.cjs > /tmp/atd17-stencils.json
    cmp /tmp/atd17-stencils.json stencils.json
    node sample.cjs > /tmp/atd17-samples.json
    cmp /tmp/atd17-samples.json samples.json
    node schur.cjs > /tmp/atd17-schur.json
    cmp /tmp/atd17-schur.json schur.json
    node graded.cjs > /tmp/atd17-graded.json
    cmp /tmp/atd17-graded.json graded.json
    node refined.cjs > /tmp/atd17-refined.json
    cmp /tmp/atd17-refined.json refined.json
    node mesh.cjs > /tmp/atd17-mesh.json
    cmp /tmp/atd17-mesh.json mesh.json

The six receipts were independently replayed by fetching their source and pinned inputs from commit bbd396782f19387995a2dc756780de80dfa13797 and executing their entry functions in V8. All matched the remote receipt byte for byte. The Node CLI commands above are provided for local reproduction; the remote replay used the same functions rather than a separately launched Node process. The new counted assertions total 455,384, giving 1,292,262 across ATD-01 through ATD-17 under the earlier counting convention. Most are arithmetic or structural checks, not independent mathematical statements. The new Schur midpoint updates are reported separately. No GPU or QPU was used. No zero data or verified finite RH height entered the new numerical campaign.

Decisions and open gates: chose centered degrees up to eleven, a 1/128 grid, 8192 modes, a dyadic precision of 3072 bits, a 10^-14 strict eigenvalue margin, and the compact product smoother and polynomial least-squares schedule. The earlier full fraction-free determinant attempt timed out; no result was obtained from it. Applicable AGENTS.md paths returned 404. Independent review, Lean formalization, large indefinite Schur-path certification, efficient certified sampling of the new kernel and a global arithmetic trace-repair estimate remain outstanding. The mathematical goal for ATD-18 is to make the new smoothed kernel arithmetically evaluable and determine whether its polynomial mesh can be made practical, without importing the desired global spectral statement.
