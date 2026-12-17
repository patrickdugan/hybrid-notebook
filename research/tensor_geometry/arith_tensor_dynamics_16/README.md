# ATD-16: Indefinite Toeplitz trace certificates and contractive cubic repair

2026-12-14 | Partial campaign, exact arithmetic and analytical reduction

ATD-15 parent: `6f9a34df13b9bd78dd5ba4d8732da8e5b549a602`. ATD-16 keeps the 769-node certified positive grid at T=12 and changes its cardinal operator. It also makes the finite negative-trace calculation work on indefinite sections and proves an explicit expanding-window mesh reduction. The latter leaves the actual global arithmetic estimate open. No zeros, verified RH height, GPU or QPU enter these calculations.

## 1. Exact shifted inertia, including singular leading sections

Use ATD-15 notation D_m = det T_m, D_0=1, A_j^(m)=D_m a_j^(m). Its fraction-free prediction recurrence is algebraic wherever preceding determinants are nonzero; it does not require them to be positive:

    K_m = -t_m D_(m-1) - sum_(j=1)^(m-1) A_j^(m-1) t_(m-j)
    D_(m+1) = (D_m^2 - K_m^2)/D_(m-1)
    A_j^(m) = (D_m A_j^(m-1) + K_m A_(m-j)^(m-1))/D_(m-1)
    A_m^(m) = K_m.

This follows from the same Toeplitz reversal and Schur complement identities: invertibility alone suffices to solve the prediction equation and Cramer's rule gives the integer numerators. Check every division. With nonzero leading minors, symmetric elimination gives a congruence to the diagonal D_1/D_0,...,D_n/D_(n-1). Thus strict negative inertia equals the number of sign changes of D_0,...,D_n, computed in O(n^2) integer operations. This is an arithmetic-operation count, not a bit-complexity or wall-clock claim.

A zero leading minor is not an inertia answer. The verifier falls back to exact dense symmetric congruence. If a nonzero diagonal d exists, permute it to the front and remove its pivot with the positive-scaled Schur complement sign(d)(d B-vv^T). Count its sign. If all diagonals vanish but an off-diagonal d is nonzero, permute that pair forward. Its [[0,d],[d,0]] block contributes one positive and one negative eigenvalue; the remaining scaled Schur complement is sign(d)(d B-uv^T-vu^T). If the remaining matrix is zero, count its dimension as nullity. Dividing the remaining entries by their positive common gcd preserves inertia. The fallback has dense cubic elimination structure with additional gcd/bit costs; the quadratic fast path applies only to nonzero leading determinant chains.

### Certified negative-trace brackets

For a real symmetric section M define N(x)=n_-(M+xI), counting strict negative eigenvalues. Then

    Tr(M)_- = integral_0^U N(x) dx,

where U is any nonnegative upper bound on max(0,-lambda_min(M)). Use exact Gershgorin row sums for U. N is decreasing. Every panel [a,b] gives the rigorous contribution interval [(b-a)N(b),(b-a)N(a)], including when an endpoint is an eigenvalue. Bisect the integer-lattice panel with largest reducible gap. Stop on tolerance, a query budget, or irreducible unit-width panels; retain the actual bracket. It remains rigorous at any stop. Shift all diagonal entries by an integer x in the common lattice; this preserves Toeplitz structure. Positive scaling by Q converts the result to physical units by division by Q.

For arithmetic intervals, center all lags in a rational lattice, and bound the symmetric row uncertainty by E. If M0 is the center matrix, then

    M0-E I <= M <= M0+E I
    Tr(M0+EI)_- <= Tr(M)_- <= Tr(M0-EI)_-.

Evaluate the two end matrices with outward count integration. This encloses the exact arithmetic negative trace, including genuinely indefinite sections. It never assumes the centered matrix has the same inertia as the interval-valued matrix.

### Tests and controls

625 exhaustive four-dimensional signed integer Toeplitz cases agree with dense congruence; 548 have both positive and negative eigenvalues and 449 trigger the zero-leading-minor fallback. In fallback cases the dense reference is the same algorithm, so those comparisons are not independent. Six known-spectrum trace examples and one irrational-eigenvalue example check the bracket. The irrational case encloses sqrt(8)-1 in [1.828427,1.828430] at scale 10^6.

Using actual ATD-15 lag intervals with scale 10^12, deliberate diagonal shifts test the indefinite arithmetic path:

| Mesh | n | Diagonal subtraction | Certified trace lower | Certified trace upper |
|---|---:|---:|---:|---:|
| 1/64 | 65 | 0 | 0 | 0 |
| 1/64 | 65 | 0.1 | 3.291287 | 3.302188 |
| 1/32 | 65 | 1 | 49.089930 | 49.147672 |
| 1/64 | 129 | 0.1 | 7.623652 | 7.653577 |

The shifted controls are deliberately indefinite and say nothing about the original kernel's negativity. The three indefinite brackets exhausted the 128-query budget on each side before the requested 0.0001 trace width. All bounds remain valid. A faster eigenvalue-cluster integration scheme and a large indefinite arithmetic section remain future tests.

## 2. Contractive centered cubic cardinal interpolation

On an interior cell x=(j+v)Delta with 0<=v<=1, use the cubic Lagrange polynomial from nodes j-1,j,j+1,j+2. At the leftmost and rightmost two cells use the quadratic panels of ATD-15. The resulting continuous piecewise polynomial is cardinal on all N+1 grid nodes (N even, N>=4). Its interpolation map Phi therefore produces a positive C=Phi M Phi* on the certified PSD grid. More generally it works on indefinite M.

For e(x)=exp(i omega x), theta=omega Delta, c=cos(theta), and the interior pure-mode interpolant g, direct expansion of the four real cardinal weights gives the polynomial identity

    1-|g(v)|^2 =
      v(v-2)(v-1)(v+1)(c-1)^2
        [3+2(c-1)v(v-1)]/9 >= 0.

Here the two negative factors in the product cancel and the bracket is at least 3. Thus this cubic is contractive at EVERY frequency. The sum of absolute cardinal weights is 1+v(1-v)<=5/4, because the outer weights are nonpositive and sum to -v(1-v)/2. Quadratic boundary panels have the same Lebesgue bound and the known ATD-15 contraction. The maximum stencil diameter is 3Delta; the ATD-15 alias proof consequently works with

    eta(T,R)+(25/16) eta(T+6Delta,R).

The cubic moment formulas use the centered half-cell coordinate u=2v-1 and t=theta/2; after removal of the midpoint phase,

    g(u)=A+B u^2 + i(C u+D u^3),
    B=(cos(3t)-cos(t))/8,   A=cos(t)-B,
    D=(sin(3t)-3sin(t))/24, C=sin(t)-D.

The averages a_3=||g||^2/cell_length and s_3=<e,g>/cell_length are real:

    a_3=A^2+(2AB+C^2)/3+(B^2+2CD)/5+D^2/7,
    s_3=A I0+B I2+C I1+D I3,
    I0=sin(t)/t,
    I1=(sin(t)-t cos(t))/t^2,
    I2=(t^2 sin(t)+2t cos(t)-2sin(t))/t^3,
    I3=(-t^3 cos(t)+3t^2 sin(t)+6t cos(t)-6sin(t))/t^4.

The last identity follows by integration by parts for the average of u^3 sin(tu) on [-1,1]. Each moment is combined with its quadratic counterpart evaluated at theta: a=((N-4)a_3+4a_2)/N, and similarly s. This is a whole-window average; the rank-two residual formula is applied once to the resulting a,s, not independently to cells. With d=sqrt((1+a)^2-4|s|^2), the one-sided weights are (d-(1-a))/2 and (d+(1-a))/2. Both are <=1 because the mode is contractive. The zero mode is exact. The same certified prime and archimedean tails apply.

### Mass matrix bound for indefinite samples

For the cubic cell, the exact local mass matrix divided by Delta is

    1/15120 * [[32,-369,-324,31],
               [-369,5832,3051,-324],
               [-324,3051,5832,-369],
               [31,-324,-369,32]].

Assemble this and the ATD-15 quadratic panel mass matrix at their stencil nodes. For every even N>=4 the assembled matrix W satisfies

    (Delta/15) I <= W <= (1121 Delta/840) I.

This follows from exact diagonal-minus-absolute-off-diagonal and absolute-row-sum bounds. The only special cases are N=4 and N=6; for N>=8 each row is either a boundary type (distance at most 3 from an endpoint) or the full interior type. The structure verifier checks the local polynomial identity by a 7x4 distinct-point polynomial certificate, the cardinal node values and local mass integrals, and assembled rows for N=4,6,8,10,12,768. These are exact integer checks. Since Phi is injective, C's finite nonzero spectrum agrees with W^(1/2) M W^(1/2). For any Hermitian M,

    (Delta/15) Tr(M)_- <= Tr(C)_- <= (1121 Delta/840) Tr(M)_-.

The upper inequality follows by adding W^(1/2) M_- W^(1/2) as a positive repair. Apply the same inequality to the inverse congruence to obtain the lower inequality. Combine these with the two-sided residual estimate or the one-sided upper estimate of ATD-15 to obtain certified continuum brackets even when M is indefinite.

## 3. T=12 certified arithmetic campaign

The inherited 1/64 grid remains certified PSD. cubic.cjs forks the ATD-15 focus arithmetic engine, replaces the quadratic moments by the mixed cubic/quadratic ones and extends the compensated Fourier coefficients to K=4096. It retains the 513 coefficient interval overlap checks against ATD-13 and directly checks selected cosine sums. No sample matrix was changed or recomputed. Tail and alias terms are outward intervals.

| K | Evaluated one-sided upper | Tail upper | Total repair upper |
|---:|---:|---:|---:|
| 512 | 0.035813 | 2.741610 | 2.777422 |
| 1024 | 0.062081 | 0.372111 | 0.434191 |
| 2048 | 0.078496 | 0.049917 | 0.128412 |
| 4096 | 0.080459 | 0.006633 | 0.087091 |

All entries rounded upward independently, so displayed components may not sum to the displayed total. The exact final bound is 0.08709067766032541... and the symmetric trace-norm residual is below 0.273720. At the same cutoff 2048, cubic improves the total by approximately 2.53-fold; including the extension to 4096, the improvement over ATD-15's best is approximately 3.73-fold. Relative to ATD-14 it is about 410-fold. This is an upper bound on minimum repair; the true negative trace can be zero.

The evaluated modes now dominate the bound; merely increasing K cannot eliminate them. Adaptive finer-grid sample certification, or higher-order contractive stencils, is the next numerical target.

## 4. Explicit expanding-window mesh reduction

This is a uniform interpolation estimate with a potentially exponential mesh, not a global repair bound.

Let integer T>=1, R=T+ell, ell=1/2, L=2R, and use the ordinary compensated ATD-13 period. Write V(T) for its prime-measure total variation. From the explicit prime-power weights and compensating density and atoms,

    V(T)=O((1+T)e^(T/2)).

Indeed sum_(p^m<=exp R) (log p)/sqrt(p^m) is at most R sum_(n<=exp R) n^(-1/2) <= 2R exp(R/2). The compensation and boundary atom are bounded by the same order using their explicit mass formulas (ATD-13 and the focus engine). No cancellation of primes is needed.

For the fixed filter H and background p, the bounds H(w)<=C(1+|w|)^(-4) and p(w)<=C log(e+|w|) hold with absolute constants depending only on a,b. The compensated signed coefficient obeys |c_k|<=H(w_k)(V(T)+p(w_k)). The pure-mode cubic pointwise error is bounded by C min(1,|w Delta|^4) on an interior cell: the divided-difference integral for real nodes gives the fourth derivative remainder times the product of the four node distances divided by 4!, also for a complex exponential by the integral formula. Contraction supplies the uniform cap. On the quadratic boundary panels the analogous bound is C min(1,|w Delta|^3). Their total length is 4Delta. Thus

    ||e-g||_2 / sqrt(T)
      <= C [min(1,|w Delta|^4)
             + sqrt(Delta/T) min(1,|w Delta|^3)].

By the rank-one difference inequality, the trace norm of |e><e|-|g><g| is at most 2 sqrt(T)||e-g||_2. Sum the resulting estimate over the signed Fourier series. For 0<Delta<=1/64 and omega_k=2pi k/L, the following elementary discrete estimates are uniform for L>=3:

    (1/L) sum_k (V+log(e+|omega_k|))/(1+|omega_k|)^4
                min(1,|omega_k Delta|^4)
       <= C Delta^3 [V+log(e/Delta)],

    (1/L) sum_k (V+log(e+|omega_k|))/(1+|omega_k|)^4
                min(1,|omega_k Delta|^3)
       <= C Delta^3 log(e/Delta) [V+log(e/Delta)].

To see these, split at |omega|=1 and |omega|=1/Delta. On the middle range the fourth-order summand is bounded by Delta^4 times V+log(e/Delta), with O(L/Delta) terms. The third-order summand is bounded by Delta^3 times that factor times 1/(1+|omega|); the normalized harmonic sum is O(log(e/Delta)). The low range contributes O(Delta^d(V+1)), d=3 or 4. Above 1/Delta, compare the inverse-fourth-power and logarithmic tails to their integrals (or dyadic shells), giving O(Delta^3[V+log(e/Delta)]). Spacing 2pi/L is bounded above uniformly, so the endpoint terms are absorbed into the same bounds.

Since sqrt(Delta) log(e/Delta) is bounded and T>=1, the quadratic boundary term does not change the final order. The alias error is O(exp(-5T/2)) uniformly for Delta<=1/64: substitute L=2(T+ell) and the stencil padding 6Delta into ATD-15's explicit geometric estimate, whose two denominator factors are bounded below by positive constants. We obtain

    ||Q_T-C_T^Delta||_1
       <= C T Delta^3 [V(T)+log(e/Delta)] + C exp(-5T/2).

Choose, for example,

    m(T)=2 ceil(32+(1+T) exp(T/6)),    Delta(T)=1/m(T).

This covers integer horizons with even N=T m(T), and Delta(T)<=1/64. Now T Delta(T)^3 V(T)=O(1) and T Delta(T)^3 log(e/Delta(T))=O(1); in fact both tend to zero as T->infinity. Hence the interpolation error is uniformly bounded (and tends to zero) along this explicit exhausting grid, independently of RH.

Using the mass inequalities and the trace-class Lipschitz bound for negative trace, we get the equivalence

    A_min(T) is subexponential on integer T
        iff Delta(T) Tr(M_Delta(T)(T))_- is subexponential on integer T.

Subexponential here means O(exp(epsilon T)) for every epsilon>0. Extending from integer windows uses monotonicity of A_min under compression. Thus the inherited ATD-11 repair-growth criterion is reduced to a fully specified family of weighted finite Toeplitz traces. It suffices to prove the desired uniform growth estimate for those matrices; there is no residual limit exchange left in this reduction. This does not show the required trace estimate. The mesh has about O(T^2 exp(T/6)) nodes; exact arithmetic prime enumeration remains exponential in T. A subexponential arithmetic certificate construction is still open. This analytical argument has not received independent formal review.

## 5. Reproduce

From this directory, with the pinned ATD-13 and ATD-15 inputs present:

    node inertia.cjs > /tmp/atd16-inertia.json
    cmp /tmp/atd16-inertia.json inertia.json
    node structure.cjs > /tmp/atd16-structure.json
    cmp /tmp/atd16-structure.json structure.json
    node cubic.cjs > /tmp/atd16-cubic.json
    cmp /tmp/atd16-cubic.json cubic.json

Input provenance: ATD-15 parent above, its samples.json and toeplitz.json, and ATD-13 receipt.json in the same tree. No external packages are needed. The scripts use BigInt for all enclosure arithmetic and determinant operations. The polynomial/structure verifier is separate from the inherited interval engine. No Lean formalization, independent external audit, new finer sample grid, actual negative arithmetic witness, global subexponential trace theorem, or RH proof is claimed.

Decisions: selected cubic interior with quadratic end panels to avoid extrapolation, K=4096 as the cutoff, 65/129-node shifted controls and a 128-query budget. These choices were exploratory and not pre-registered. The actual indefinite-control tolerances failed, as documented. No previous phase files were modified. Applicable AGENTS.md paths returned 404. 
