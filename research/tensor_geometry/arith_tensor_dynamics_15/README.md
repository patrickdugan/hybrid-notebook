# ATD-15: Positive cardinal interpolation and one-sided trace repair

2026-12-14 | Exact finite arithmetic positivity, nonorthogonal compression, continuum repair upper bounds

Parent: 9f0bfa84fcdff37eaaeac7ec8d7f222e1a5fdf59 (ATD-14). This phase uses the actual compressed arithmetic operator rather than requiring its periodic extension to be positive mode by mode. Exact arithmetic samples yield positive cardinal interpolation operators. The residual between the true operator and its interpolant has an explicitly bounded negative trace, using the rank-two spectrum of the difference between a plane wave and its cardinal interpolant. A contractive quadratic interpolant improves the residual without increasing the high-frequency tail cost.

At T=12 the best certified upper bound on minimum trace repair falls from 35.7237437896 to 0.3246521221, about 110-fold. This is an upper bound, not a measured negative trace or a positive lower bound. No zero list, global RH, or published finite-height RH theorem enters the new certificates. All analytical ingredients use the classical explicit formula, standard operator inequalities and elementary Fourier interpolation. No independent global subexponential estimate, priority claim, or RH proof is made.

## 1. Exact finite arithmetic Toeplitz matrices

The inherited pole-free arithmetic kernel is

    B(t)=L_b C_a(t),
    L_b C(t)=2 cosh(b/2) C(t)-C(t+b)-C(t-b),

where C_a is the full compact-spline smoothed explicit-formula trace from ATD-03, and a=1/16, b=1/4. This is the same trace used in ATD-09 and ATD-12–14. The exact signed arithmetic construction is

    B=P-G*nu0,

with compact autocorrelation G supported on [-ell,ell], ell=b+4a=1/2, and nonnegative Fourier transform

    H(r)=sinc^4(a r)[2 cosh(b/2)-2 cos(b r)].

The archimedean background has Fourier symbol H(r)p(r), where p(r)=Re psi(5/4+i r/2)-psi(5/4)>=0. See ATD-12 for the central subtraction and full prime transport identity.

sample.cjs vendors the outward BigInt interval sampler of ATD-08/09, with the exact sparse prime-support accumulation from ATD-10. It evaluates the full B(j/64), j=0,...,768, up to T=12. To evaluate the pole filter, the underlying full C and archimedean and prime pieces are computed through 12+b=12.25. The exact sieve ceiling exp(12.25+1/4) is 268338, enumerating 23661 prime powers. The compact support leaves 612844 candidate prime/lag visits. Direct full-prime-sum overlap is checked at eight lags. All 769 pole-free intervals independently overlap the filtered full-trace intervals. Their maximum width is 1.037450286542e-20, with fixed-point scale 10^32. The spline polynomial integration, constant enclosures, and trivial-zero tails use the prior analytic remainder proofs. The arithmetic sampler does not assume RH.

The finite Gram matrix on a uniform grid is

    M_Delta(T) = [B((i-j) Delta)]_(0<=i,j<=T/Delta).

The two maximal grids used here are Delta=1/32 and 1/64, of dimensions 385 and 769. Since all integer horizons in the campaign are leading principal sections, two maximal positivity proofs suffice for all fourteen horizon/mesh pairs.

## 2. Exact fraction-free Toeplitz prediction recurrence

The standard Levinson–Durbin recurrence permits a quadratic-in-dimension number of exact integer operations rather than the cubic elimination of a dense Bareiss matrix. We derive the particular fraction-free form used here.

For real symmetric Toeplitz data t_0,...,t_(N-1), let T_m=(t_|i-j|)_(1<=i,j<=m), D_m=det T_m, D_0=1. As long as the earlier leading sections are positive definite, define the order-m predictor a^(m) by

    T_m a^(m)=-(t_1,...,t_m)^T,

and let E_m=t_0+sum_(j=1)^m a_j^(m)t_j. The Schur complement of T_m in T_(m+1) is E_m, hence E_m=D_(m+1)/D_m. Starting with the empty order-zero predictor, E_0=t_0.

For m>=1 set

    k_m = -(t_m+sum_(j=1)^(m-1) a_j^(m-1)t_(m-j))/E_(m-1).

Toeplitz reversal symmetry gives

    a_j^(m)=a_j^(m-1)+k_m a_(m-j)^(m-1), 1<=j<m,
    a_m^(m)=k_m,
    E_m=E_(m-1)(1-k_m^2).

These follow by substituting the update into the Toeplitz linear equations. The first m-1 equations cancel by the previous predictor and its reversal; the last equation is precisely the definition of k_m. Substitution in the formula for E_m gives the last equality. This is the ordinary symmetric prediction recursion.

Write A_j^(m)=D_m a_j^(m) for its integer numerators (Cramer's rule). With

    K_m=-t_m D_(m-1)-sum_(j=1)^(m-1) A_j^(m-1)t_(m-j),

we have k_m=K_m/D_m. Thus

    D_(m+1)=(D_m^2-K_m^2)/D_(m-1),
    A_j^(m)=[D_m A_j^(m-1)+K_m A_(m-j)^(m-1)]/D_(m-1),
    A_m^(m)=K_m.

The divisions are exact on integer data before a failed pivot, by the determinant and predictor identities. The implementation checks every division exactly. It stops at the first nonpositive leading determinant. A complete positive chain proves positive definiteness by Sylvester's criterion. This is an exact integer certificate, not a numerical eigenvalue estimate. The operation count is O(N^2) BigInt operations; their bit complexity grows with determinant size. No wall-clock advantage over a competing certified implementation is asserted.

### Interval-to-integer certification

For each lag interval, choose a rational midpoint on the lattice 1/Q with Q=10^16, and enclose its absolute error by e_k/Q. For the maximum Toeplitz section, a row error bound is

    E=(1/Q) max_i sum_j e_|i-j|.

The symmetric operator-norm difference between the true and centered matrices is at most E. Subtract E+lambda from the diagonal of the centered rational matrix before applying the integer certificate (multiply by Q to get integer entries). If the shifted matrix is positive definite, the exact arithmetic matrix satisfies lambda_min>lambda. All leading sections inherit that bound.

The initial trial lambda=10^-10 fails for both maximal grids, at leading dimension 287 for stride 2 and 498 for stride 1. Those failures are retained. They do not assert negative eigenvalues of the original matrix; they concern a matrix shifted by a requested positive margin and the row error. Reducing the requested margin to lambda=10^-12 passes both chains.

| Mesh | Max dimension | Row uncertainty upper | Positive leading determinants | Exact recurrence divisions | Last determinant bits |
|---:|---:|---:|---:|---:|---:|
| 1/32 | 385 | 3.85e-14 | 385 | 73537 | 16710 |
| 1/64 | 769 | 7.69e-14 | 769 | 294529 | 31803 |

Therefore all leading sections of both exact arithmetic Gram matrices are positive with the certified strict lower eigenvalue bound 10^-12. This result extends the finite PSD tests of ATD-08/09 to substantially longer horizons and finer meshes. It does not certify the full continuous operator as PSD.

The verifier independently compares the recurrence to dense Bareiss elimination on four explicit small matrices and all 125 signed inputs (3,t1,t2,t3) with t_i in {-2,-1,0,1,2}. It checks the exact final determinant when all leading determinants are positive, and the first failure index for singular or nonpositive chains. The maximal receipts retain the determinant signs, bit lengths, and pivot-energy data (the prediction energies are not eigenvalue bounds), both margin attempts, and the complete interval-to-integer centers and errors. The analytic interval contract and the fraction-free recurrence prove the certificate; no numeric eigensolver is involved.

## 3. Positive cardinal interpolation of a nonorthogonal kernel

For a grid on [0,T], let I_Delta denote interpolation of a continuous function from its grid values, either by piecewise linear cardinal functions or by piecewise quadratic cardinal functions on disjoint two-cell panels. The latter uses the nodes -1,0,1 in local normalized coordinates; adjacent panels share endpoints. All tested integer horizons and meshes have an even number of cells.

Let phi_i be the real cardinal functions, Phi the linear map from grid-value vectors to the interpolated L^2 function, and

    C_T^I(x,y)=sum_(i,j) phi_i(x) B((i-j)Delta) phi_j(y).

Then C_T^I=Phi M_Delta(T) Phi^*. Consequently exact positivity of the sample matrix implies exact positivity of the entire finite-rank interpolated operator, regardless of the signs of individual cardinal functions. This operation mixes the nonorthogonal restricted Fourier modes; it need not correspond to a positive periodic extension. In particular the ATD-14 lower bound on its cap-constrained extension objective supplies no lower bound on the residual or repair studied here.

For an arbitrary Hermitian sample matrix, the nonzero eigenvalues of C_T^I are those of the mass-matrix congruence W^(1/2) M_Delta(T) W^(1/2), where W=Phi^*Phi>0. This follows from the polar factorization of the injective map Phi. Its inertia on the cardinal span agrees with the matrix inertia. Also

    Tr (C_T^I)_- <= ||W|| Tr (M_Delta(T))_-.

Indeed the negative part of the matrix yields an explicit positive correction Phi (M_Delta(T))_- Phi^* to C_T^I, whose trace is at most the displayed bound. For linear hats ||W||<=Delta by convex interpolation and integration. For quadratic panels the local mass matrix is Delta/15 times

    [[4, 2,-1],
     [2,16, 2],
     [-1,2, 4]].

Assembling panels and taking the absolute row-sum bound gives ||W||<=4Delta/3. Thus the method also applies to indefinite finite sections, if their finite negative trace can be bounded.

In this phase the two sample grids are certified positive, so the entire cardinal correction term is zero. The remaining question is how much trace repair the interpolation error could require.

## 4. An exact one-sided plane-wave residual formula

Fix a nonzero frequency omega and let e(x)=exp(i omega x) on [0,T], g=I_Delta e. Write theta=omega Delta. Define

    a(theta)=||g||_2^2/T,
    s(theta)=<e,g>/T,
    d(theta)=sqrt((1+a(theta))^2-4|s(theta)|^2),
    t(theta)=1-a(theta).

Here <.,.> is conjugate-linear in its first argument. The difference of rank-one operators

    X=|e><e|-|g><g|

has rank at most two, trace T t(theta), and trace norm T d(theta). Indeed the product of the two possibly nonzero eigenvalues is -||e||^2||g||^2+|<e,g>|^2<=0 by Cauchy–Schwarz, while their sum is the trace. Solving the quadratic gives the formula, also valid for collinear vectors after adjoining a zero eigenvalue. In particular

    Tr X_- = T (d-t)/2,
    Tr (-X)_- = T (d+t)/2.

Thus the sign of a Fourier coefficient matters. Charging its absolute trace norm discards the known trace of the rank-two residual and gives a weaker estimate.

### Linear interpolation

For a cell parameter v in [0,1], remove a common phase and write g(v)=(1-v)+v exp(i theta). Direct integration gives

    a_1(theta)=(2+cos(theta))/3,
    s_1(theta)=2(1-cos(theta))/theta^2.

In particular |g(v)|<=1 by convexity. Hence a_1<=1 and |s_1|<=1. The normalized negative traces for either sign of X are bounded by one: the negative part of X has trace at most ||g||^2, and that of -X at most ||e||^2. This also gives a uniform high-frequency error bound with no growth in theta.

For comparison, the elementary interpolation Peano-kernel estimate gives the pointwise complex error <=omega^2 Delta^2/8. Since ||g||<=sqrt(T), the trace norm is <=2T min(2,theta^2/8). The code computes this crude linear upper bound in addition to the exact rank-two expression.

### Contractive quadratic interpolation

On a panel of width 2Delta with normalized v in [-1,1], remove the midpoint phase. The quadratic interpolant of exp(i theta v) is exactly

    g(v)=1+i sin(theta) v-(1-cos(theta))v^2.

A direct polynomial identity gives

    |g(v)|^2=1-(1-cos(theta))^2 v^2(1-v^2)<=1.

This holds for EVERY real theta, not merely for well-resolved modes. The negative cardinal weights therefore do not inflate the high-frequency rank-one cost. Integrating the polynomial and its overlap with the plane wave yields

    a_2(theta)=1-(2/15)(1-cos(theta))^2,
    s_2(theta)=I0-(1-cos(theta)) I2+sin(theta) I1,

where the real elementary integrals are

    I0=sin(theta)/theta,
    I1=[sin(theta)-theta cos(theta)]/theta^2,
    I2=[theta^2 sin(theta)+2theta cos(theta)-2sin(theta)]/theta^3.

They are respectively the averages of cos(theta v), v sin(theta v), and v^2 cos(theta v) on [-1,1]. By symmetry the overlap is real. Again a_2<=1 and |s_2|<=1. These identities have continuous limits a=s=1, d=t=0 at theta=0; the zero mode is treated exactly by the code. The same unit upper bound for both one-sided negative traces applies. At fixed omega, the quadratic interpolation residual is O(Delta^3) in L^2, but the full infinite-series error requires the separate tail accounting below. No uniform cubic rate for the entire explicit-formula operator is asserted.

## 5. Apply the residual to the exact signed arithmetic periodization

Use any compensated ATD-13 period or ATD-14 collar extension at R>=T+ell, L=2R. On the observable window the signed prime convolution is exact, while the background is periodized with a separately bounded error Alias_T. If omega_k=2pi k/L and v_k is the compensated prime measure coefficient (including any invisible collar correction), then

    Q_T = (1/L) sum_(k in Z) H(omega_k)[p(omega_k)-v_k]
                              |e_k><e_k| - Alias_T.

The sum converges in trace norm: the coefficient sequence is absolutely summable by the compact filter and p's logarithmic growth. Alias_T has the explicit trace-norm upper bound eta(T,R) of ATD-13. This representation uses no assumption of orthogonality of the restricted e_k.

Interpolating the two kernel arguments gives

    C_T^I = (1/L) sum_k H(omega_k)[p(omega_k)-v_k]
                              |g_k><g_k| - Alias_T^I.

This equality follows from absolute Fourier convergence at the grid nodes and finiteness of the cardinal sum. By the contraction of both types of pure-mode interpolants, the interpolated Fourier series also converges in trace norm.

Put c_k=H(omega_k)[p(omega_k)-v_k]. For k>=1 incorporate the multiplicity of the two signs; equivalently write the uncollapsed sum over Z. Subtract the two operators. Since C_T^I>=0, the negative trace of Q_T is bounded by that of the residual (or by a sum of its termwise negative traces). The variational formula Tr X_- = sup_(0<=A<=I) -Tr(AX) for trace-class self-adjoint X proves this monotonicity and subadditivity. We obtain:

**Theorem (one-sided cardinal repair).**

    A_min(T)=Tr(Q_T)_-
       <= (T/L) sum_(k in Z)
            [ (c_k)_+ (d(theta_k)-t(theta_k))/2
              + (-c_k)_+ (d(theta_k)+t(theta_k))/2 ]
            + ||Alias_T-Alias_T^I||_1.

All terms are nonnegative. For a general not-necessarily-positive sample matrix, add Tr(C_T^I)_- to this upper bound. A symmetric two-sided error estimate uses instead

    ||Q_T-C_T^I||_1
       <= (T/L) sum_k |c_k| d(theta_k)
                      + ||Alias_T-Alias_T^I||_1.

It gives an absolute error bound for approximating Tr(Q_T)_- by the finite mass-matrix congruence's negative trace. This follows by applying the trace-class variational formula in both directions; a certified finite negative trace could thus yield an actual lower witness for continuum negativity after subtracting the error. No such witness is obtained in this phase.

### Certified Fourier tails

For the one-sided bound, each normalized sign weight is <=1, so beyond K the cost is at most T/L times sum_(|k|>K)|c_k|. For the symmetric norm bound d<=2, use twice this tail. Bound the tail by the sum of the absolute prime-measure tail and the positive archimedean-symbol tail, with the extra invisible-measure tail included whenever that extension is selected.

The base prime tail is the residual Parseval/variation bound already certified in ATD-13/14. Specifically for the compensated ATD-13 period, put

    M_K = L int_(-R)^R |d0(u)|^2 du
            -2 sum_(k=1)^K v_k^2/omega_k^2 >=0.

Using H(r)<=C_H/(a r)^4, C_H=2cosh(b/2)+2, gives

    sum_(|k|>K) H(omega_k)|v_k|
      <= sqrt[M_K * 2 C_H^2 a^-8 (R/pi)^6/(5K^5)].

The minimum with the raw variation tail is also valid. ATD-14 uses the zero-extended primitive instead, with its corresponding Parseval receipt. The tails of any added boundary mass, atoms or tents are precisely those certified in the parent receipts.

For the archimedean symbol, r0=5/2 and the positive digamma series from ATD-13 imply

    p(r)<=2/r0 + (1/2)log(1+r^2/r0^2)
         <=2/r0+log(1+|r|/r0).

Use the first term bound and the monotone integral comparison on the rest of the series (or start the integral at the first term and retain it as an additional upper bound). For k>=K, the latter is at most C+log(k/K) with C=2/r0+log(1+omega_K/r0). The function x^-4(C+log(x/K)) decreases for x>=K since C>1/4. Integrating it proves

    sum_(|k|>K) H(omega_k) p(omega_k)
      <= [2 C_H a^-4 (R/pi)^4/K^3] (C/3+1/9).

This explicit bound is included in both repair and symmetric trace-norm receipts. It avoids assuming positive high frequencies can be ignored in an interpolation difference.

### Background alias after interpolation

For t in the observable window the positive-periodization difference has the ATD-13 expansion

    Alias(t)=2 sum_(j>=0) c_j exp(-r_j L)/(1-exp(-r_j L)) cosh(r_j t),
    r_j=2j+5/2, 0<=c_j<=exp(ell r_j).

The rank-one terms of cosh(r(x-y)) use exp(+/-r x); their trace-norm sum is sinh(rT)/r. For interpolation, let Lambda be a bound on the absolute cardinal weight sum on a panel, and d_panel its width in units of Delta. For linear interpolation Lambda=1,d_panel=1; for quadratic interpolation Lambda=5/4,d_panel=2 because the cardinal absolute sum is 1+|v|-v^2<=5/4. For each real exponential,

    |I_Delta exp(+/-r x)| <= Lambda exp(r d_panel Delta) exp(+/-r x).

Thus the interpolated rank-one norm sum is at most Lambda^2 exp(2r d_panel Delta) sinh(rT)/r. The same geometric tail proof used for eta, with the increased T argument, yields

    ||Alias_T-Alias_T^I||_1
      <= eta(T,R)+Lambda^2 eta(T+2d_panel Delta,R).

The gap L-T-ell-2d_panel Delta remains positive in every tested configuration. This includes the background interpolation error without a sample-eigenvalue assumption.

### Fixed-window trace-class convergence

For fixed T,R and any fixed admissible extension, as Delta->0 along grids covering [0,T], each fixed Fourier mode converges in L^2 under either interpolator. The rank-two trace norm d therefore tends to zero modewise and is bounded by two. Absolute summability gives convergence of the periodic interpolation difference in trace norm by dominated convergence. The same argument applies to the alias exponential series using a fixed positive gap and the preceding exponential interpolation envelope for sufficiently small Delta. Hence C_T^I converges to Q_T in trace norm, and its finite mass-matrix negative traces converge to A_min(T). This is a fixed-window theorem; interchanging the expanding-horizon and refining-grid limits requires independent uniform estimates and is not justified here.

## 6. Exact evaluation campaign

interpolate.cjs evaluates the theorem with BigInt outward arithmetic using the pinned coefficient and tail receipts from ATD-13/14. It tries six period/extension choices: ATD-13 compensated, its optimized invisible boundary atom, ATD-14 compensated, and its three optimized atom/tent/combined dictionaries. At every horizon it evaluates both certified meshes and both interpolation degrees, giving 24 sections per horizon, 168 total. All selected extensions preserve the same target kernel. The earlier binary64 optimizers are not rerun or trusted here: their rounded rational candidates and certified tail budgets are used as input. Coefficients and actual trial correction transforms receive outward intervals. The seven horizons and all arms are retained, and the lowest certified upper bound is selected separately for each horizon.

All trigonometric intervals use the fixed-point range reduction and Taylor remainder contracts proved in ATD-08/09/13. The exact rank-two radicands are nonnegative; interval lower endpoints can be clamped to zero on that analytic basis, and the upper endpoint must be nonnegative. The unit one-sided bounds and trace-norm envelope are explicitly checked. Positive and negative coefficient parts are enclosed separately. Square roots use integer endpoints. The reported values below are rounded upward to six decimals.

| Horizon T | ATD-14 prior upper | Best linear upper | Best quadratic upper (K=512) |
|---:|---:|---:|---:|
| 1 | 0.391972 | 0.012786 | 0.012473 |
| 2 | 1.702459 | 0.041834 | 0.031566 |
| 4 | 5.705691 | 0.175807 | 0.098802 |
| 6 | 12.349670 | 0.414584 | 0.269631 |
| 8 | 19.986380 | 0.910879 | 0.679543 |
| 10 | 27.081311 | 1.850568 | 1.487428 |
| 12 | 35.723744 | 3.419300 | 2.960009 |

The best quadratic section in every case uses Delta=1/64. The tent extension is selected for T=1,2, whereas the unoptimized ATD-13 compensated period is selected for T>=4. Thus the extension that minimizes the old modewise repair objective need not minimize the interpolation residual. The coefficients and the tail budget jointly determine the latter. In particular the ATD-14 continuous-collar lower certificates and the new smaller operator upper bounds are fully consistent: they concern different objective functions.

### Focused Fourier-tail refinement at T=12

At K=512 most of the final bound is the unevaluated tail. focus.cjs independently extends the direct prime cosine sum through K=2048 for T=12, using the same certified interval recurrence and exact residual Parseval energy as ATD-13. It checks all 513 inherited v_k intervals against the pinned ATD-13 coefficient intervals by overlap. It retains cutoffs 512,1024,2048; it evaluates the same positive quadratic interpolation on the already certified 769-point grid without re-solving a collar optimization.

| K | Residual primitive energy upper | One-sided evaluated contribution | Scaled tail upper | Total repair upper |
|---:|---:|---:|---:|---:|
| 512 | 5.231723 | 0.218399 | 2.741610 | 2.960009 |
| 1024 | 2.971684 | 0.258142 | 0.372111 | 0.630253 |
| 2048 | 1.647378 | 0.274736 | 0.049917 | 0.324653 |

The alias interpolation allowance at this horizon is below 3.032e-14. At K=2048 the unscaled prime tail is below 0.070896 and the archimedean tail below 0.033098. The symmetric trace-norm residual upper bound is 0.744847. The exact one-sided upper bound is approximately 0.32465212209645994. Relative to ATD-14's 35.7237437895 this is about 110.04-fold smaller, and relative to ATD-12's 5872.156818 it is about 18087.5-fold smaller. All comparisons are of certified sufficient upper bounds; none determines the true negative trace. Increasing K alone does not remove the evaluated interpolation residual. Refining the positive cardinal grid is the next natural numerical control, with a separate finite positivity or inertia certificate.

## 7. What has and has not been established

The prior finite extension optimization paid independently for negative Fourier coefficients before compression. Positive cardinal interpolation instead combines all contributions at the actual arithmetic samples. The operator residual formula pays only for their change under interpolation. This addresses the nonorthogonality gap constructively and proves trace-class convergence at fixed T. The arithmetic samples and the two exact maximal finite matrices are certified independently of any spectral location hypothesis.

For the full expanding-window problem, positivity of every exhausting lattice sequence would imply RH by the ATD-11 index theorem. A uniform subexponential estimate of the actual repair A_min(T) also suffices by the trace repair growth frontier. Our new theorem gives a way to quantify a proposed certificate sequence: it needs both a controlled finite mass-matrix negative trace and a controlled interpolation/tail error. The present certificates establish positivity of two finite maximal matrices and upper bounds on seven finite continuous observation windows only. They supply no independent reason for sample positivity at unbounded horizons, and no uniform growth estimate for the remaining signed arithmetic terms.

A concrete next phase could make the finite matrix negativity certificate efficient even when the leading predictor becomes indefinite, by certified inertia via shifted Toeplitz prediction and bounding its weighted negative eigenvalue sum. It could also use a finer mesh and an adaptive frequency cutoff, with complexity and interval conditioning tracked explicitly. The key question remains whether there is a geometric or arithmetic bound on those certificates as T grows. A higher-order ATG or absolute-shtuka comparison functor and a two-point spectral mechanism for random-matrix statistics remain absent.

## 8. Reproduction and scope

From this directory, with the pinned ATD-13/14 files present:

    node sample.cjs > /tmp/atd15-samples.json
    cmp /tmp/atd15-samples.json samples.json
    node toeplitz.cjs > /tmp/atd15-toeplitz.json
    cmp /tmp/atd15-toeplitz.json toeplitz.json
    node interpolate.cjs > /tmp/atd15-interpolation.json
    cmp /tmp/atd15-interpolation.json interpolation.json
    node focus.cjs > /tmp/atd15-focus.json
    cmp /tmp/atd15-focus.json focus.json

The scripts execute respectively 1582, 1571, 172757 and 126187 exact arithmetic or structural assertions, for 302097 total. Most checks concern the arithmetic interval engine, recurrence, event order, or pointwise inequalities, rather than independent theorems. The two finite sample matrices' successful chains additionally check 368066 exact recurrence divisions (not counted as separate calls to the assertion counter). All numerical candidate choices, unsuccessful shift attempts, coefficient bounds and tail budgets are retained. The analytic remainder contracts and prior receipts are required inputs; this is an exact integer certificate conditional on those proved analytic identities, not an independent external audit or Lean kernel proof. Small loop bounds and sieve indices use exact Number values, while all enclosure and determinant arithmetic uses BigInt. No GPU, QPU, paid compute, numerical zero list, or finite-height verification is used for the new mathematics or experiments. Previous phase files remain unchanged.

## References

- ATD-03/06/08/09/10, ATD-11, ATD-12/13/14 in this repository: explicit formula, pole filter, outward interval arithmetic, finite and continuous positivity, trace repair, signed transport, periodic extensions and their certified tails.
- Classical Levinson–Durbin prediction, Schur complements, Sylvester's criterion, trace-class variational inequalities, and cardinal interpolation. The exact normalization and fraction-free identities used here are derived in Sections 2–5.
