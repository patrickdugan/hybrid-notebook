# TGB-MT08: Coupled principal-angle certificates for three binding cuts

**Result:** two-projection geometry, a nuclear-overlap budget and an individual-eigenvalue tail bound certify 61 of the 63 previously unresolved MT07 grid profiles. The cumulative certificate count is 17,679/17,681. The two remaining profiles are repetitions of a single underlying optimization. Its rigorously certified retained numerator lies in [126,128], and the targeted numerical search again finds 126. General three-cut coordinate optimality is not proved.

## 1. Setup and scope

Use MT06/07's independent private Bell-reference inputs, fixed deadlines, full residence-memory accounting, deferred all-pass measurement, unrestricted classical history, ideal instantaneous event operations, and no verifier feedback or postselection. Group three binding cuts into incidence classes a,b,c,d,e,f with active sets ABC, BCDE, CEF. Let U,T,W be the three dimension caps, clipped to abc,bcde,cef. The exact retained numerator Q = abcdef times the optimal all-pass probability is the maximum of

    K_T[(X^(1/2) tensor I_e)(I_b tensor Y)
        (X^(1/2) tensor I_e) tensor I_d],

where X is positive on BC, bounded by aI with trace <=U, and Y is positive on CE, bounded by fI with trace <=W. K_T sums the T largest eigenvalues. MT07 proves that both outer operators can be chosen with extreme capped-simplex spectra. Write U=ap+r, W=fq+s, 0<=r<a, 0<=s<f. The spectrum of X has p entries a, one entry r if r>0, and zeros. The spectrum of Y has q entries f, one entry s if s>0, and zeros. MT07's exact integer coordinate benchmark L and earlier upper bounds remain applicable.

## 2. Nuclear-overlap budget

Let P be the rank-p high spectral projection on BC, Q be the rank-q high spectral projection on CE. Extend them to the common BCE space by the missing identity factors; denote the extensions Pbar,Qbar. Set n=bce, Pn=pe, Qn=qb. Then

    ||Pbar Qbar||_1 <= R,
    R=min(Pn,Qn,pq,
          Pn+Qn-n+min(n-Pn,n-Qn,(bc-p)(ce-q))).                (1)

The subscript 1 denotes the sum of singular values, not the sum of squared singular values.

Proof. Choose isometries V:C^p -> B tensor C and W:C^q -> C tensor E with these projection ranges. The nonzero singular values of Pbar Qbar are those of

    M=(V^* tensor I_e)(I_b tensor W),

of shape pe by bq. Its (i,j) block, indexed by the isometry columns, contracts their normalized BC and CE vectors over C, hence is a product of two matrices with Frobenius norm one, up to reshaping/conjugation. The Schatten Holder inequality bounds the block trace norm by one. Embed each block into the full rectangular matrix and use the trace norm triangle inequality to obtain pq. The projection product is a contraction of rank <=min(Pn,Qn). This proves the first three bounds.

The canonical two-projection decomposition gives

    ||Pbar Qbar||_1 - ||(I-Pbar)(I-Qbar)||_1 = Pn+Qn-n.

The nontrivial two-dimensional angle blocks contribute the same cosine to both sides; the difference of the common-range and common-null dimensions is Pn+Qn-n. Applying the three direct bounds to the two complementary projections proves the last term in (1). All terms are integers. With the independent d-fold repeat factor, the extended ranks, common dimension, and nuclear budget multiply by d.

The coordinate intersection construction in MT07 reaches the nuclear numerator

    J(p,q)=sum_(i=0)^(c-1) min(b,max(0,p-bi)) min(e,max(0,q-ei)).

Its overlap singular values are all zero or one. Thus J <= maximum nuclear overlap <= R. Equality follows whenever J=R. For instance, p divisible by b or q divisible by e saturates the direct rank bound; if p<=b and q<=e, J=pq saturates the block bound. The general stronger inequality maximum nuclear overlap <=J remains a conjecture.

## 3. Two-projection principal-angle majorization lemma

Let E,F be orthogonal projections of ranks Pn,Qn on an n-dimensional Hilbert space and suppose ||EF||_1<=R, with integer R between max(0,Pn+Qn-n) and min(Pn,Qn). Take nonnegative numbers a>=r and f>=s, and the two-level operators

    A=rI+(a-r)E, B=sI+(f-s)F.

The decreasing spectrum of A^(1/2) B A^(1/2) is weakly majorized by the decreasing rearrangement of the following vector:

    af repeated R times,
    as repeated Pn-R times,
    rf repeated Qn-R times,
    rs repeated n-Pn-Qn+R times.                              (2)

The lemma also holds when both contrasts are reversed, a<=r and f<=s. This latter form is useful for low spectral projections.

Proof. Use the orthogonal canonical decomposition for a pair of projections. A two-dimensional block contains rank-one projections with principal cosine t in [0,1]. The two eigenvalues lambda_+,lambda_- of the sandwiched product have sum and product

    tau=as+rf+(a-r)(f-s)t^2,   delta=afrs.

In particular

    sqrt(lambda_+) =
       ( sqrt((sqrt(as)+sqrt(rf))^2 + (a-r)(f-s)t^2)
       + sqrt((sqrt(as)-sqrt(rf))^2 + (a-r)(f-s)t^2) )/2.

Each square root is convex and nonnegative in t since the contrast product is nonnegative. Squaring their nonnegative convex sum preserves convexity. Both lambda_+ and tau are convex and nondecreasing in t. A top-k sum of eigenvalues of the full block-diagonal operator is the maximum over allocations of k eigenvalues among its blocks. A two-dimensional block contributes either zero, lambda_+, or tau, all convex and nondecreasing. The same reasoning handles repeated identical blocks: selecting h out of 2d repeated eigenvalues contributes h lambda_+ for h<=d, or (2d-h)lambda_+ +(h-d)tau otherwise. The resulting Ky Fan objective is convex and coordinatewise nondecreasing in all principal cosines.

Use a canonical representation with i0=max(0,Pn+Qn-n) mandatory intersection directions, min(Pn,Qn,n-Pn,n-Qn) angle pairs (including degenerate zero and one cosines), and fixed one-dimensional exclusive/null directions. In this representation ||EF||_1=i0+sum t_i. The feasible cosine polytope 0<=t_i<=1, sum t_i<=R-i0 has binary vertices because its budget is integral. A convex maximum occurs at a vertex. Monotonicity permits R-i0 ones. At a binary vertex the projections commute and their common range has dimension R; their eigenvalue products give (2). This bounds every Ky Fan sum for the original projections. No simultaneous optimization of incompatible angle blocks is assumed.

A useful scalar version is the secant estimate for a>=r,f>=s:

    lambda_+(t) <= m+(af-m)t,    m=max(as,rf).

All other eigenvalues in the pair or exclusive directions are at most m. Consequently K_T <= m T+(af-m)min(T,R), with the d factor included in R when working in BCDE.

## 4. Applying the lemma to the actual extreme spectra

Let Xbar,Ybar be the extended actual extreme-spectrum operators, including the d repeat factor. Their high projections have ranks Pn=ped,Qn=qbd in n=bced dimensions. Since the remaining nonzero eigenvalue of X is r and the rest are zero,

    Xbar <= rI+(a-r)Pbar,    Ybar <= sI+(f-s)Qbar.

The top eigenvalue sums of the positive sandwich are monotone in either positive argument: to vary the first, use the other sandwich with identical nonzero spectrum, then apply Loewner monotonicity. Thus (2), with the budget from (1) multiplied by d, is an upper weak-majorization vector v for the actual product. This step enlarges the actual supports; it is not an assertion that X and Y are full two-level operators.

Let alpha_j,beta_j be the decreasing actual spectra of Xbar,Ybar, including zeros. For every eigenvalue lambda_j of the sandwich, monotonicity also gives

    lambda_j <= min(f alpha_j, a beta_j) = ell_j.

Indeed Ybar<=fI and Xbar<=aI. Combining the first k eigenvalues from the principal-angle majorization and the remaining individual bounds yields

    Q <= H_coupled =
        min_(0<=k<=T) [sum_(j<=k) v_j + sum_(k<j<=T) ell_j].     (3)

This is an integer, all-orientation bound. Its proof uses no floating point search or diagonalization assumption. It combines with the previous multicut, directional spectral and layer bounds by taking their minimum. The coordinate benchmark L remains a physically attainable lower bound by the MT04 translated-support construction.

For example, (a,b,c,d,e,f)=(3,2,2,1,3,3), (U,T,W)=(4,4,8). The previous upper is 28; the scalar angle bound alone is 30. Here p=1,r=1,q=2,s=2, nuclear budget R=2, and the first three majorant eigenvalues are 9,9,6. The fourth actual eigenvalue is at most 3 because the high Xbar rank is three. Equation (3) gives 27, matching L. This is an exact certificate for the unrestricted quantum value rather than evidence from alternating optimization.

## 5. Exact full-spectrum theorem

Suppose p=bc-1,q=ce-1, both r,s>0, and b,e>=2. Both actual operators now have full support, with a single low eigendirection on each outer space. Apply the lemma to the rank-one low projections extended into BCE, of ranks e,b. Their nuclear overlap is at most one by the direct block inequality. Coordinate product vectors sharing a C label attain one. Use both reversed contrasts in (2). The exact central spectrum at the maximizing commuting choice consists of

    af repeated bce-b-e+1 times,
    as repeated b-1 times,
    rf repeated e-1 times,
    rs once.

Repeat every entry d times and take K_T. It is both an upper bound by the lemma and a coordinate value by construction. This proves exactness for arbitrary positive dimensions and partial remainders in this class, without requiring a/r=f/s. In the small MT07 grid the complement-aware general certificate already covers these profiles; the separate theorem extends beyond it.

## 6. Exact scans and residual obstruction

Re-run the MT07 grid, a,b,c,e,f in {2,3}, d in {1,2,3}, powers-of-two caps up to the first power that contains each active dimension. The grid includes redundant caps and counts profiles, not inequivalent problems. The exact receipt records:

    profiles                                      17681
    previously certified                          17618
    certified with scalar angle bound             17663
    certified with coupled bound                  17679
    newly certified                                  61
    residual                                          2

The additional algebra checks evaluate 15,925 exact rational secant inequalities by the characteristic polynomial and test 240 larger, seeded, full-spectrum cases (including unequal contrasts) against the exact coordinate enumerator. The main grid contains 38 full-spectrum profiles. All exact assertions passed. The finite-grid integer calculations are safe at the tested sizes; the imported MT07 array implementation is not a general arbitrary-precision large-dimension implementation.

The only residual rows are the same optimization with d=1,T=16 and d=2,T=32. Both have a=b=c=e=f=3 and U=W=16. Repetition doubles the Ky Fan and coordinate numerators exactly, so there is one independent residual. For d=1,

    126 <= Q <= 128,
    14/27 <= f_max <= 128/243.

The coordinate choice uses two C labels in common support, with full high/low outer eigenvalues (3,3,3,3,3,1) on that six-dimensional subspace, and aligned low directions. On the central space it gives thirteen eigenvalues 9, four eigenvalues 3 and one eigenvalue 1, with the remaining zeros. The top sixteen sum to 126. The upper 128 is the best of the established combined bounds.

A sufficient missing inequality is now sharply isolated:

    ||(P_BC tensor I_E)(I_B tensor Q_CE)||_1 <= 13

for arbitrary rank-five projections P,Q on 3 tensor 3. The aligned coordinate projections attain 13, while (1) only proves 15 here. If the missing inequality holds, substituting 13 in (2) gives thirteen products 9, four products 3 and ten products 1 in the enlarged 27-dimensional majorant. Its top sixteen sum to 126. This would close both residual profiles. The nuclear inequality is sufficient for closure; no equivalence with coordinate optimality is claimed.

## 7. Numerical diagnostics and wider sample

The separate CPU numerical campaign maximizes the nuclear norm using complex isometric column bases and alternating polar updates. For fixed isometries the rectangular overlap trace norm is the maximum pairing with a polar partial isometry. At fixed dual polar factor, the other two updates maximize linear functionals over isometries. This supplies a multistart local ascent, not a certified global upper bound.

Across 11 selected rank/dimension shapes, with 100 starts and 80 rounds each (1,100 starts), every observed best matches the coordinate J to floating precision. In particular the rank-five 3x3 case reached 13.00000000000002; the largest excess anywhere was 2.1316282072803006e-14. No strict candidate was detected.

A broader seeded sample of 500 binary-cap profiles (a,f from 2..5, b,c,e from 2..4, d from 1..3, independently sampled caps) is entirely certified by the combined bounds and exact coordinate enumeration. This is a sample, not an exhaustive larger grid. The one independent unresolved MT07 profile was also searched with 12 complex starts and 40 alternating rounds per start, reaching 126.00000000000023. No detected advantage at threshold 1e-6. These floating observations do not close the remaining proof obligation.

## 8. Reproduction and limitations

Parent MT07 commit bfe0da6016b09da18cc6ebaa5020eeb97bba272f. The archive contains mt07.py (byte-identical to the pinned MT07 verify.py), scan.py, experiment.py, nuclear_explore.py, receipt.json, numerical.json. The exact receipt was reproduced byte-for-byte from a freshly extracted archive. NumPy 2.3.5, CPU only; use a single OpenBLAS thread.

    tar -xzf mt08_repro.tar.gz
    OPENBLAS_NUM_THREADS=1 python scan.py > replay.json
    cmp replay.json receipt.json
    OPENBLAS_NUM_THREADS=1 python experiment.py --profiles 500 --starts 12 --rounds 40 > numerical-replay.json

The exact scalar checks and integer bounds do not depend on eigensolver output. Numerical replay tolerances and final digits may vary with the BLAS implementation. No global optimization or formal Lean proof of the final nuclear inequality is provided. Neither the ideal Bell-audit model nor these finite certificates establish physical gate synthesis costs, reversible arithmetic workspace costs, or an unconditional classical simulation lower bound. GPU and QPU usage were zero. External novelty review and repository CI qualification remain separate.
