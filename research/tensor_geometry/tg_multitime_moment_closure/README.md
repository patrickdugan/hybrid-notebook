# TGB-MT09: Exact closure of the MT07 three-cut grid by coupled angle moments

**Result:** the last independent residual of MT08 is certified exactly. Its unrestricted quantum retained numerator is 126, and its all-pass acceptance is 14/27. The repeated profile has numerator 252 and the same acceptance. Thus all 17,681 profiles of the specified MT07 grid have matching rigorous upper and coordinate-support lower bounds. The proof bypasses the stronger conjectured global rank-five nuclear-overlap inequality: it couples nuclear and squared overlap budgets to the same marginal leakage, then proves a scalar moment inequality by exact rational arithmetic on a finite interval cover. This is a computer-assisted inequality proof, not an optimizer sweep, and not a proof of general three-cut coordinate optimality.

## 1. Contract and target

Use MT06--08's ideal independent private Bell-reference audit, prescribed arrival and delivery times, full residence-memory accounting, no verifier feedback or postselection, and free instantaneous event operations. The three-binding-cut incidence classes have dimensions (a,b,c,d,e,f). The retained numerator is the maximum Ky Fan T-sum of the positive product from MT07, and the physical acceptance is that numerator divided by abcdef. All operations in this proof concern this interface, not a gate-level ECDLP or Shor implementation.

The final independent case has (a,b,c,d,e,f)=(3,3,3,1,3,3) and (U,T,W)=(16,16,16). By the exact MT07 reduction, both local Gram spectra on BC and CE can be chosen as (3,3,3,3,3,1,0,0,0). Thus write

    X = 2P + P',   Y = 2Q + Q',

where P,Q are rank-five projections, P',Q' are rank-six projections containing the corresponding rank-five ranges. In this note an overbar means extension to BCE by the missing identity; the central Hilbert dimension is 27. Let K(X,Y) denote the top-sixteen eigenvalue sum of Xbar^(1/2) Ybar Xbar^(1/2). The repeated d=2,T=32 case simply repeats every eigenvalue twice.

The lower witness is diagonal. On the first common C label use all three exclusive coordinates as high eigenvalues (weight 3) on each side. On the second common label use two high coordinates and one low coordinate (weight 1) on each side. On the third label use zeros. The central product spectrum is thirteen 9s, four 3s, one 1 and nine zeros. Its top sixteen sum to 126. MT04's causal translated-support construction realizes the corresponding coordinate solution. Equivalently MT06's universal realization applies. The remainder proves the upper for all complex orientations.

## 2. Marginal leakage and a sharpened nuclear estimate

Set L=Tr_B P, R=Tr_E Q, positive matrices on the common three-dimensional C factor. They obey 0<=L,R<=3I and Tr L=Tr R=5. Write

    delta = 13 - Tr(L R) = 13 - Tr(Pbar Qbar),
    m = lambda_min(L+R).

By the capped-simplex eigenvalue bound, Tr L^2,Tr R^2<=13, so delta>=0. Also

    Tr(L R) <= (1/4)Tr (L+R)^2,

by positivity of Tr(L-R)^2. The sum L+R has trace 10 and eigenvalues in [0,6]. At fixed smallest eigenvalue m in [0,2], its squared trace is maximized by (6,4-m,m). For 2<=m<=10/3 it is maximized by (10-2m,m,m), whose squared trace is at most 44 on that range. Consequently

    delta >= 2m - m^2/2   if 0<=m<=2,
    delta >= 2            if 2<=m<=10/3.                   (1)

We next prove

    ||Pbar Qbar||_1 <= 13 + 3m/2.                        (2)

Choose a unit vector w in C with (L+R) expectation m. Let C0 be its orthogonal two-dimensional complement. Write V:C^5 -> B tensor C and W:C^5 -> C tensor E for isometries onto P and Q. In the overlap matrix

    M=(V^* tensor I_E)(I_B tensor W)

split the contraction on C as M=M0+M1, through C0 and span(w). The singular values of M are the nonzero singular values of Pbar Qbar.

The restricted column maps of V,W into B tensor C0 and C0 tensor E are contractions. By polar decomposition, each is an isometry from C^5 to the six-dimensional restricted space followed (on the input) by a positive contraction; if necessary extend a partial isometry to an isometry. Hence M0 is a left/right contraction of the overlap matrix of two rank-five projections on the restricted 3-by-2 and 2-by-3 spaces. Extended to B C0 E, these have ranks 15 in dimension 18; their complements are extensions of rank-one local projections. The two-projection complement identity from MT08 gives

    ||M0||_1 <= 12 + 1 = 13.

Indeed the nuclear overlap of those rank-one local projections, extended by the missing factors, is at most one: their overlap matrix is a contraction of two normalized coefficient matrices over C0, and Schatten Cauchy--Schwarz applies. Left/right multiplication by contractions cannot increase trace norm.

For the one-dimensional slice, the overlap matrix is, up to factor permutations, a tensor product of the two restricted column maps (one adjointed). Both have rank at most 3. Their squared Frobenius norms are v=<w,Lw> and z=<w,Rw>. The nuclear norm of their tensor product is at most 3 sqrt(vz)<=3(v+z)/2=3m/2. The triangle inequality proves (2). More generally the argument gives 13+3 sqrt(vz) for any choice of w. In particular, **if either rank-five projection is supported on a two-dimensional common-factor subspace, the conjectured nuclear bound 13 holds**, regardless of the other projection's orientation. The unconditional bound 13 is not established here.

## 3. Two coupled bounds on the retained numerator

First, separate convexity and positive homogeneity of the MT07 Ky Fan product functional allow expansion of X=2P+P',Y=2Q+Q'. Its high-high term is at most Tr Pbar Qbar=13-delta. Each mixed high/support term is at most 15 because one extended projection has rank 15. The support/support term is at most 16. Therefore

    K(X,Y) <= 128 - 4 delta.                           (3)

If m>=27/100, (1) gives delta>=1/2, and (3) already implies 126.

For the remaining case inflate the low and zero eigenvalues, so that

    Xbar <= I+2Pbar,   Ybar <= I+2Qbar.

Ky Fan product monotonicity gives an upper bound by the corresponding inflated product. The two extended high projections have rank 15 in dimension 27. Their canonical two-projection decomposition can be arranged as three mandatory common directions and twelve two-dimensional angle blocks with cosines t_i in [0,1], including degenerate blocks. It follows that

    sum t_i <= 10+3m/2,
    sum t_i^2 = 10-delta <= 10-2m+m^2/2.                (4)

The first bound follows from (2); the second uses the exact squared-overlap identity and (1). In each two-dimensional block the two product eigenvalues have trace 6+4t^2 and determinant 9. Its larger eigenvalue is

    lambda_+(t)=3+g(t),
    g(t)=2t^2+2t sqrt(3+t^2),

and the smaller is at most 3. The three mandatory directions give eigenvalue 9. The top sixteen therefore sum to at most

    66 + sum_(i=1)^12 g(t_i).                          (5)

It suffices to prove sum g(t_i)<=60 on (4) for 0<=m<=27/100.

## 4. Exact cubic majorant

Let B0=97/28, A0=29/14=9-2B0, C0'=13/28=B0-3 and put

    p(t)=B0*t + A0*t^2 + C0'*t^3.

Then g(t)<=p(t) for 0<=t<=1. To prove this, first form the cubic Hermite interpolant of g at 0 and 1, matching g(0)=0, g'(0)=2sqrt(3), g(1)=6, g'(1)=9. Its coefficients are B*=2sqrt(3), A*=9-2B*, C*=B*-3. The fourth derivative of g is

    g''''(t)=-270t/(3+t^2)^(7/2) <= 0.

The Hermite error has sign g(t)-p_*(t)<=0, by the usual repeated-node interpolation remainder (or repeated Rolle). Increasing B* to the rational B0 adds (B0-B*) t(1-t)^2>=0; B0^2>12 is an exact rational check. Thus p majorizes g, with equality at endpoints. All three rational coefficients are positive.

### Small-leakage range 0<=m<=1/8

Put Dm=2m-m^2/2. For twelve numbers in [0,1] with sum of squares at most 10-Dm, convexity of u^(3/2) over the capped simplex bounds the sum of cubes by 9+(1-Dm)^(3/2). This follows by moving mass between two fractional u=t^2 until one reaches a boundary. Also sqrt(1-Dm)<=1-Dm/2. Using (4) and the cubic coefficients gives

    sum p(t_i)-60
      <= (5B0/2-9)m + [(9-B0)/4 + (C0'/2)(2-m/2)^2]m^2
      <= -(45/896)m <=0.                                (6)

The final inequality replaces (2-m/2)^2 by 4 and m by 1/8 in the nonnegative coefficient after dividing by m. The endpoint m=0 follows without division. All constants are verified by exact fractions.

### Middle range 1/8<=m<=27/100

Cover this entire closed interval with the 2900 intervals [i/20000,(i+1)/20000], i=2500,...,5399. On one interval [l,h] relax (4) to independent upper bounds

    S1 = 10+3h/2,  S2 = 10-2l+l^2/2.

The objective sum p(t_i) is maximized over 0<=t_i<=1 with sum t_i<=S1 and sum t_i^2<=S2. The following finite candidate theorem verifies the maximum; no angle discretization is used.

Both budgets must be active at any maximum. If both were slack, increase a coordinate below one. If only the sum budget were active, strict convexity of p gives at most one fractional coordinate: varying two fractional coordinates in opposite directions increases the objective at one endpoint of a small feasible interval. Since S1>10, at least ten coordinates would then equal one, contradicting S2<10. If only the square budget were active, change variables to u_i=t_i^2. The summand B0 sqrt(u)+A0 u+C0' u^(3/2) is strictly concave on [0,1], since B0>3C0'. The unique maximum on the square-budget simplex is the equal vector by Jensen; movement towards it improves every other candidate while the slack sum constraint remains satisfied for a sufficiently small movement. The equal vector has sum sqrt(12 S2)>S1, again impossible. These strict inequalities are checked on each interval.

With both budgets active, maximizing the cubic reduces to maximizing sum t_i^3. There are k<=9 ones, z<=1 zeros (since S1>10), and n=12-k-z interior coordinates. When there are at least two distinct interior values, the gradients of the two constraints on that face are linearly independent. The Lagrange equation 3t^2=lambda+2mu*t has at most two roots x<y. The larger value occurs at most once: if it occurred twice, the tangent vector increasing one and decreasing the other would have a positive second variation of the Lagrangian, 6y-2mu=3(y-x)>0 on both coordinates, contradicting a constrained local maximum. The tangent vector lies in the tangent space of the smooth equality constraints; the usual second-order necessary condition applies. If all interior values are equal, the formula below includes that case with D=0.

Write s=S1-k, q=S2-k, D=nq-s^2. All possible maximum patterns therefore have n-1 occurrences of x and one occurrence of y, where

    x=(s-sqrt(D/(n-1)))/n,
    y=(s+(n-1)sqrt(D/(n-1)))/n.

Here n>=2. Enumerate k=0,...,9 and z=0,1. Exact feasibility checks are D>=0, 0<=s<=n, D<=(n-1)s^2, and (n-1)D<=(n-s)^2. Boundary coincidences can only enlarge the candidate set, which is safe for an upper bound. For a valid pattern its third moment is

    S3 = k + [s^3+3sD+(n-2)D sqrt(D/(n-1))]/n^2.

All radicands are nonnegative and coefficients on the square root are nonnegative. The verifier rounds each square root **up** to a multiple of 10^-12 using integer square roots, checks the rational comparison to the radicand, and evaluates B0 S1 + A0 S2 + C0' S3 with exact fractions. Every candidate in every interval has rational upper bound strictly below 60. The largest bound is

    12087560345212306228175929 / 201600000000000000000000,

with a positive margin below 60 of

    8439654787693771824071 / 201600000000000000000000.

The 2900 intervals cover the middle range, and the 4293 feasible stationary patterns include all maximizers of their relaxed problems by the preceding theorem. There is no floating-point calculation, numerical optimizer, unverified solver result, or unbounded search in the certificate.

Combining (3), (5), (6) and the finite certificate gives K(X,Y)<=126 for all m. The diagonal lower witness attains 126. Thus the exact quantum result is

    retained numerator = 126, all-pass acceptance = 126/243=14/27.

Repeating the independent D factor twice and the top-index cap twice gives retained numerator 252 and unchanged acceptance. The two missing MT08 rows are closed, and all 17681 profiles in the pinned MT07 grid are now rigorously certified. This conclusion uses the previously proved certificates for the other 17679; it does not claim the new argument alone covers arbitrary dimensions.

## 5. Reproduction and scope

From this directory, Python 3 with standard library only:

    python -I verify.py > replay.json
    cmp replay.json receipt.json

The exact checker uses Fraction and isqrt. The receipt was reproduced byte for byte by an isolated Python invocation. The prior MT08 full scan, including its algebra checks, was also replayed from the local extracted pinned archive, and matched its exact receipt byte for byte. The new checked source and receipt are included in this directory. The report gives the analytic reduction and the exhaustive candidate proof underlying the arithmetic certificate; the verifier does not mechanize those analytic theorems. No QPU/GPU or floating point optimizer is required or used for the new result.

Parent MT08: d4d4ca457242a78a090de2d4fb94afaa7c515214. Inherited results: ../tg_multitime_principal_angles/README.md, ../tg_multitime_three_cuts/README.md, ../tg_multitime_realization/README.md. Standard mathematical ingredients include the two-projection canonical decomposition, Schatten Cauchy--Schwarz, Hermite interpolation with remainder, and constrained second-order optimization. No external novelty assessment is asserted.

The rank-five global nuclear inequality <=13 remains open for arbitrary orientations with leakage into all three common dimensions; the proof above does not need it. Likewise general coordinate-support optimality beyond the specified finite grid, general higher-dimensional or more-than-three-cut solvers, Lean formalization, arithmetic workspace accounting and physical synthesis remain open. The result pertains to the ideal audit interface; it is not an unconditional lower bound for classical sampling, quantum circuit gate count, or hardware runtime.
