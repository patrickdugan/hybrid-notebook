# TGB-MT07: Three-bottleneck quantum compression and the search for non-diagonal advantage

**Status:** exact two-matrix variational reduction for any timeline with at most three binding cuts; exact coordinate-support optimum; new rigorous spectral-layer upper bound and an all-dimensional divisibility theorem. In a small binary-cap grid, 17,618 of 17,681 profiles are certified exact. The remaining 63 admit no detected advantage in the real and complex numerical search, but their global quantum optima are unresolved. This is a negative search result, not a proof of the general coordinate-support conjecture.

## 1. Contract and six incidence classes

Retain MT01–06's independent private reference pairs, fixed arrival/delivery schedule, ideal zero-duration endpoint operations, complete accounting of quantum systems crossing each positive-duration cut, unrestricted classical history, deferred all-pass Bell test, no verifier feedback and no postselection. Known independent local target unitaries may be undone. The acceptance is unconditional. MT06 proves the exact tensor-train overlap characterization and the equivalent positive-Gram recursion, and permits grouping ports by their incidence with binding cuts. Read that theorem before using the present result.

Suppose three binding cuts remain (the formulas also accept redundant caps). Group each nonempty consecutive subset of {1,2,3} into one mixed-radix port. Their dimensions are

    a: {1}; b: {1,2}; c: {1,2,3};
    d: {2}; e: {2,3}; f: {3}.

An absent class has dimension 1. In grouped chronological order, A,B,C arrive in the first block. A departs and D,E arrive in the second. B,D depart and F arrives in the third. C,E,F depart in the last block. The active sets at the three cuts are ABC, BCDE, CEF. Write U,T,W for the dimension caps, and N=abcdef for the joint label dimension. Thus the grouped geometry represents arbitrarily many original ports, including arbitrary nonbinary dimensions. In the formulas one can clip U,T,W to abc,bcde,cef respectively. All cut caps are residence-time caps, not gate synthesis limits.

## 2. Exact quantum variational reduction

The exact retained-overlap numerator Q=N f_max is

    Q = max Phi_T(X,Y),
    X on B C, 0<=X<=a I, Tr X<=U;
    Y on C E, 0<=Y<=f I, Tr Y<=W,                         (1)

where K_T(H) denotes the sum of the largest min(T,dim H) eigenvalues of positive H and

    A0 = X_BC tensor I_E,
    B0 = I_B tensor Y_CE,
    Phi_T(X,Y) = K_T(A0^(1/2) B0 A0^(1/2) tensor I_d).

Proof: after the first cap, the exact Gram recursion can take a rank<=U projection P on ABC (the initial Gram is identity). Its partial trace X=Tr_A P obeys the first pair of inequalities. After D,E arrive, the Gram on BCDE is X tensored with I_D and I_E. At the final cap, for a fixed earlier history, maximize the scalar trace over rank<=W projections R on CEF. Moving the last compression and partial traces back into the objective gives Y=Tr_F R and a linear objective Tr[(I_BD tensor Y) Z] at the middle compression, with 0<=Z<=X tensor I_DE and rank Z<=T. As in MT05, writing Z=G^(1/2) H G^(1/2), 0<=H<=I, gives the top-T eigenvalue sum by Ky Fan's principle. This proves the upper in (1). Permuting the independent D factor to the end does not change the spectrum.

The displayed relaxed domains of X,Y are exact for maximization. For fixed Y, Phi_T is convex in X: the nonzero spectrum is the same with A0 and B0 interchanged in the sandwich, and K_T of a positive affine matrix is convex by Ky Fan's variational principle. Likewise it is convex in Y for fixed X. It is monotone in each Loewner argument. For any fixed eigenbasis of X, maximize over its eigenvalues in [0,a] with trace at most U; by monotonicity one can fill the clipped trace, then choose an extreme point of the capped simplex. Its eigenvalues consist of p=floor(U/a) entries a, one remainder r=U mod a if nonzero, and zeros. Every such extreme spectrum in every orientation is the partial trace of an actual rank-U projection on A tensor BC: choose all a coordinates in each full eigendirection of BC and r coordinates in the partial one. The same construction applies to Y with f,W. Optimizing one argument then the other replaces a global optimum by one with both extreme spectra without reducing it. This proves equality in (1), including for complex matrices. The result inherits physical attainability from MT06; the maximizing middle projection and both outer projections are actual choices in the exact Gram problem.

The optimization now uses just two eigenspace orientations of sizes bc and ce; it does not use the full external tensor space of dimension N^2. The independent d factor repeats every central eigenvalue d times. This is a substantial finite reduction; it remains a continuous, nonconvex global optimization.

## 3. Exact coordinate-support benchmark

Let x_(j,i) count the A labels paired with B=i,C=j in the first allowed relation. Let y_(j,k) count F labels paired with C=j,E=k in the last. Then

    0<=x_(j,i)<=a, sum x<=U;
    0<=y_(j,k)<=f, sum y<=W,

with integer entries. A middle tuple (B=i,C=j,D=l,E=k) has exactly x_(j,i)y_(j,k) compatible outer completions, independent of l. Consequently the exact maximum global coordinate-support size L is the maximum top-T sum of the multiset

    { x_(j,i) y_(j,k) : i in B, j in C, k in E }, repeated d times.   (2)

Proof: any global support projects to feasible first and last relations, and contains at most all compatible outer completions of its at most T middle tuples. Conversely choose a set of T middle tuples with the largest completion counts and take every compatible outer completion. The projections meet all three caps. MT04's translated-support lemma realizes this support causally with all outcomes included. As in (1), the top-T sum is convex separately in the bounded count arrays, so one need only enumerate extreme arrays: p full entries, at most one partial entry, remaining zero. Their coordinates can be sorted inside each fixed common label j without changing the product multiset. The code enumerates numbers of full entries per j and the position of the partial entry. It checks every such pattern pair; no floating point optimizer is used for L. This integer benchmark is the exact optimum over all coordinate-support protocols, not just greedy or independent codes. The unrestricted quantum optimum always obeys Q>=L.

## 4. Rigorous spectral certificates

Let x_* and y_* denote the extreme spectra just described. A simple upper S is the top-T sum of the elementwise products of the decreasing spectra of A0 and B0, including their identity-factor repetitions. To prove it, use the variational principle on A0^(1/2) B0 A0^(1/2): for a rank-T projection P, the positive operator A0^(1/2) P A0^(1/2) is bounded by A0 and has rank <=T. Its eigenvalues are bounded by the corresponding eigenvalues of A0, with zeros after T. Apply von Neumann's trace inequality with B0. This gives S.

The following layer bound is sharper. Write the extreme X as a sum of at most two weighted nested projections. For U=ap+r with 0<r<a, X=(a-r)P_p+r P_(p+1), where the projections have the indicated ranks and are nested. If r=0 there is only a rank-p projection of weight a. Similarly write Y as weighted projections of ranks q or q+1. A rank-zero layer is harmless. For ranks p,q define

    J(p,q)=d sum_(j=0)^(c-1)
                min(b,max(0,p-bj)) min(e,max(0,q-ej)).             (3)

For a pair of projections P on BC and R on CE, extended to the middle space with identities, the product's sandwiched eigenvalues are at most one, and their total trace is at most J(p,q). Indeed the trace equals d Tr[(Tr_B P)(Tr_E R)]. The two partial traces have eigenvalue caps b,e and traces p,q, respectively. Von Neumann rearrangement and greedy fill of the capped spectra give (3). Aligned coordinate projections attain that trace bound: fill common labels j in increasing order, taking b or e exclusive values before the next common label. Thus for that projection pair the maximum K_T is exactly min(T,J(p,q)).

The function Phi_T is separately convex and positively homogeneous on the positive cone, hence separately subadditive. Expanding the two spectral layers gives the rigorous upper

    Q <= H_layer = sum_(p,q) alpha_p beta_q min(T,J(p,q)).           (4)

All quantities are integers. This includes any non-diagonal and any complex orientation. The uncapped trace bound H_trace replaces min(T,J) by J. Combine the layer and spectral bounds with the prior multicut and forward/reverse spectral bounds by taking their minimum H. If L=H the unrestricted optimum is exactly L/N with a causal support witness. No numerical search contributes to this equality certificate.

### Divisibility theorem

If at least one clipped outer cap is divisible by its departing exclusive dimension (a divides U or f divides W), equation (4) is itself exact. For instance if a divides U, X has just one projection layer. Choose the coordinate projections for X and the one or two Y layers using the same increasing common-label order, and nested prefixes for each Y layer. This attains J(p,q) for each layer simultaneously. Their diagonal middle intersection supports are nested because the X projection is fixed and the Y projections are nested. For nonnegative sums of indicators of nested sets, the top-T sum equals the weighted sum of min(T, size) of each set: all sets can be simultaneously filled in one ordering. Therefore the coordinate value reaches (4); the proof with f dividing W is symmetric. It holds for arbitrary integer dimensions, including missing incidence classes, without a restriction to the small grid. If both outer caps have partial spectral layers, the two mixed intersections can be incomparable; the separate subadditivity bound need not be sharp. The divisibility theorem does not assert otherwise.

## 5. Exhaustive finite grid

The exact scan uses a,b,c,e,f in {2,3}, d in {1,2,3}, and independently for each cap all powers of two from one through the smallest power that contains its full active dimension. Thus it includes redundant last caps, and counts profiles, not distinct quantum problems modulo symmetries. All counts and certificates on this grid use bounded exact integer NumPy operations; the small integral fill spectra are represented exactly before conversion to integer arrays. There is no large-dimension machine-integer safety guarantee for this implementation.

    total profiles                          17681
    exact by previous combined bounds       17381
    exact by new combined bounds            17618
    newly certified                          237
    profiles with strictly improved upper    300
    strict layer improvements over
      all other bounds                       183
    profiles covered by divisibility       12662
    residual gaps                             63

Example: dimensions (2,2,2,3,2,3), caps (1,4,4). N=144. Coordinate optimum L=10; the old combined, spectral and trace upper numerators are all 12, but the new layer bound is 10. Hence the exact acceptance is 10/144=5/72. An explicit outer/middle support can be read from the pattern formula: first relation one ABC tuple (with its chosen B,C labels); last relation four CEF tuples allocating all three F values to one E label and one F value to another E label for that same C. The compatible central tuple weights are 3,3,3,1,1,1 (D has three values), so the top four sum to 10. The translated instrument realizes it. The old bound overestimates this exact value by 20% relative to the exact value.

A residual example with worst grid ratio H/L=7/6 has dimensions (3,2,2,1,2,3) and caps (4,2,4). N=72. The exact coordinate numerator is 12; old combined upper is 16; new layer upper is 14. Thus

    1/6 <= f_max <= 7/36.

This remains a rigorous interval, not an exact value for the quantum optimum. The construction allowing two middle tuples of weights 9 and 3 gives L=12. All 63 residual rows have both outer exclusive dimensions equal to three in this grid. This is useful targeting information, not a universal necessary condition for an advantage.

## 6. Real and complex search on all remaining gaps

For each of the 63 residual profiles, optimize the exact two-matrix objective (1) over the fixed extreme spectra with a seeded alternating spectral ascent, once in the real orthogonal domain and once in the full complex unitary domain. For fixed Y, select the leading eigenspace of B0^(1/2) A0 B0^(1/2) with the correct multiplicities for the repeated D factor. This gives a supporting linear functional of X. Partially trace its matrix over E; align the prescribed eigenvalues of X with its leading eigenvectors. Then perform the symmetric step for Y. The supporting-functional argument guarantees nondecrease in exact arithmetic; floating point roundoff is possible. The method may converge to local maxima or stationary points. Each initialization is drawn from a Gaussian QR orientation with the prescribed spectrum. The archived completed campaign uses 10 starts per profile per field and 30 rounds per start, with NumPy 2.3.5, one OpenBLAS thread, seed 20261214.

    real starts:               630
    complex starts:            630
    real profiles matching L within 1e-7:       63
    complex profiles matching L within 1e-7:    63
    candidates exceeding L by 1e-6:             0 (both fields)
    maximum observed excess over L:             3.979039320256561e-13 (both fields)

The excess is at roundoff scale. These experiments provide no certified separation and do not rule out one. The complete numerical receipts include the best observed values for each residual profile. An attempted larger unified 40-start real-plus-complex run hit the execution timeout; it is not counted as completed. The selected completed run uses explicit 10/30 flags. Exploratory earlier real-only runs are also excluded from the reported archived counts.

If a later numerical candidate exceeds L, a way to certify it is to rationally approximate the two extremal subspace orientations (or use exact rational isometries) and a rank-T middle projection; directly evaluate the resulting feasible Gram contraction by exact arithmetic. For a repeated identity factor one may keep the full projection in the expanded central space. Because a strictly positive margin is open under perturbation and rational complex unitary matrices are dense (e.g. Cayley transforms with rational real/imaginary entries, with nearby choices avoiding the exceptional eigenvalue), exact rational feasible witnesses suffice in principle for a strict separation. The present code does not implement a general witness rationalizer, nor certify the floating point search as exhaustive.

## 7. Reproduction and scope

The archive mt07_repro.tar.gz contains the tested verify.py, receipt.json and numerical.json, with every residual profile. It was extracted into a fresh directory and the exact receipt reproduced byte-for-byte. From this directory:

    tar -xzf mt07_repro.tar.gz
    OPENBLAS_NUM_THREADS=1 python verify.py > replay.json
    cmp replay.json receipt.json
    OPENBLAS_NUM_THREADS=1 python verify.py --search --starts 10 --rounds 30 > numerical-replay.json

The exact result is deterministic and independent of the eigensolver. Numerical replay values and final digits can vary with NumPy/BLAS and architecture; compare profiles and tolerance counts rather than requiring byte identity. The code requires NumPy; the original execution used 2.3.5. The all-profile integer bounds do not rely on numerical output. The archive and source were checked against local Git blob hashes before publication; the remote commit and archive blob are verified separately.

Parent MT06: ab1fb111bfb1a4c174fd0a9f94746ce3650a25f1. Inherited proofs: ../tg_multitime_realization/README.md sections 2,3,5; ../tg_multitime_laminar/README.md translated-support and spectral bounds; ../tg_multitime_interval/README.md multi-cut lemma. Original note: *From tensor price to coherent qubit-time*, 13 Dec 2026, reported local 8b3ba26 unavailable. Standard ingredients: Ky Fan variational principle, von Neumann trace inequality, capped-simplex extreme points. No independent priority claim.

The remaining problem is global noncommutative optimization when both outer caps have a partial layer, or more than three binding cuts. The layered bound may permit stronger coupled projection constraints. Higher-depth arbitrary nonbinary crossing, feedback, entangling target channels, arithmetic workspace, hardware gate synthesis, Lean and repository CI remain open. The present work is CPU-only and applies to the ideal Bell-reference memory task; it makes no computational complexity separation or ECDLP arithmetic claim.
