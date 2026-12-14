# TGB-MT10: Certified non-diagonal advantage in four-cut temporal compression

**Result.** The coordinate-support optimality conjecture is false in the ideal deferred Bell-reference memory model. A six-port timeline with four binding cuts and binary width caps (3,2,2,3) has exact coordinate optimum 1/3. An explicit feasible non-diagonal compression attains at least 11/32, a strict relative advantage of 33/32. The proof uses small matrices over the real quadratic field Q(sqrt(2)), exact finite coordinate enumeration, and the universal causal realization theorem of MT06. No numerical assumption is needed for the separation.

We also establish an exact symmetric bridge reduction for arbitrary four-cut schedules, an exact coordinate dynamic program, new upper bounds, and a dimension-independent three-cut leakage certificate for a symmetric one-hole family. The four-cut quantum optimum of the separating instance is not yet proved to equal the exhibited value. The theorem concerns the specified observable and memory contract; it is not a separation of complexity classes or a hardware speedup.

## 1. Contract and four-cut geometry

Use the MT01–09 model: independent private maximally entangled reference pairs, prescribed arrival and delivery times, complete accounting of every quantum system crossing a positive-duration cut, unrestricted classical records, deferred all-pass Bell tests, no verifier feedback, and no postselection. Independent known local target unitaries may be undone by the verifier. Ideal instantaneous endpoint processing is allowed; its gate cost and peak during a zero-duration endpoint are not priced.

By MT06, one may group the ports by their incidence with four retained cuts. Every nonempty incidence is consecutive. Label the ten classes and their dimensions as follows; absent classes have dimension one.

    A {1}        a       B {1,2}       b
    C {1,2,3}    c       D {1,2,3,4}   d
    E {2}        e       F {2,3}       f
    G {2,3,4}    g       H {3}         h
    I {3,4}      i       J {4}         j

The active sets at the four cuts are ABCD, BCDEFG, CDFGHI, DGIJ. Let their memory dimension caps be U,V,W,Z0. Their full active dimensions are abcd,bcdefg,cdfghi,dgij; caps may be clipped at these values. The joint input dimension is N=abcdefghij. The common middle factor is K=CDFG. The acceptance equals the unnormalized retained numerator divided by N. Empty-incidence ports can be removed as in MT06.

## 2. Exact symmetric bridge variational theorem

Let X act on BCD and Y on DGI. Define the two middle operators L2 and R3 on BCDEFG and CDFGHI respectively. Extend X by identities on EFG, and Y by identities on CFH, with tensor factors placed in the indicated order. Then the exact unrestricted quantum retained numerator is

    Q4 = max Tr[(Tr_BE L2)(Tr_HI R3)],                      (1)

over

    0 <= X <= a I, Tr X <= U;
    0 <= Y <= j I, Tr Y <= Z0;
    0 <= L2 <= X tensor I_EFG, rank L2 <= V;
    0 <= R3 <= I_CFH tensor Y, rank R3 <= W.

The two partial traces in (1) are positive matrices on the same core K.

Proof. In MT06's exact forward positive-Gram formulation, the first cut can choose a projection of rank <=U on ABCD. Its marginal after A departs is X on BCD; this obeys the displayed constraints. The next arrivals E,F,G tensor it with identities. The second cut is a compression L2 of rank <=V, followed by departure of B,E. The surviving Gram operator on K is M=Tr_BE L2. Append H,I and compress at the third cut with rank <=W. Fix a last-cut projection of rank <=Z0 on DGIJ and let Y be its partial trace over J. Moving the fourth-cut objective backward through the intervening partial traces and arrival of J gives the linear payoff of the third compression against B3=I_CFH tensor Y.

For any positive A,B and integer cap w, the rank-constrained maximum

    max {Tr(B S): 0<=S<=A, rank S<=w}
      = K_w(A^(1/2) B A^(1/2))
      = max {Tr(A R): 0<=R<=B, rank R<=w}

follows by writing S=A^(1/2) P A^(1/2) with a positive contraction P on the support of A and using the leading spectral projection. K_w denotes the sum of the w largest eigenvalues (clipped to the dimension). The two positive sandwiches have the same nonzero spectrum. Set A=M tensor I_HI and B=B3. This yields (1) for fixed outer marginals. It also shows how a chosen feasible R3 gives a lower bound to the forward optimum at the third cut.

It remains to justify the relaxed domains of X,Y. For fixed Y and R3, maximizing L2 gives K_V of a positive sandwich; by swapping the sandwich order it is a convex function of X. Taking maxima over R3 preserves convexity. The corresponding argument in reverse proves separate convexity in Y. The optimized function is also positively homogeneous and monotone in either outer argument. Thus a global maximum can take each outer spectrum at an extreme point of its capped simplex: full entries a (or j), at most one partial entry, then zeros. Every such spectrum in every eigenbasis is the partial trace of a projection of the required rank. For X with U=ap+r, take all a exclusive A coordinates for each of the first p BCD eigenvectors and r coordinates for the next; similarly for Y. Hence no relaxation gap is introduced by the displayed outer domains. MT06's exact Gram and causal tensor realization theorems supply physical attainability.

Equation (1) is an exact nonconvex reduction, not a global efficient algorithm. It reduces the numerical problem to two outer operators and two rank-constrained compressions with a shared middle pairing.

## 3. Exact coordinate-support benchmark

A coordinate-support protocol here means one whose refined branch is supported on matched product labels of the independent reference ports, as in MT04/07. A nonzero active tuple of a diagonal branch requires its own orthogonal temporal slot, so every active projection of its support obeys the corresponding cap. The squared Bell overlap of a normalized branch is at most its support cardinality divided by N by Cauchy–Schwarz. The bound is attained by uniform support amplitudes and the translated-support realization. Mixtures cannot exceed the largest feasible support. Independent fixed local basis changes leave the same counting problem.

For the outer cuts let x_{BCD} count A labels in the first relation, and y_{DGI} count J labels in the last. Their entries lie in [0,a] and [0,j], with total budgets U and Z0. For each core tuple z=(C,D,F,G), choose k_z tuples on BE at cut two and l_z tuples on HI at cut three. Conditional on z, the maximum left completion count is the sum L_z(k_z) of the k_z largest x-weights on BE (each B weight repeated e times). The right completion count R_z(l_z) is the sum of the l_z largest y-weights on HI (each I weight repeated h times). Therefore the exact largest support is

    C4 = max sum_z L_z(k_z) R_z(l_z),
    sum_z k_z <= V, sum_z l_z <= W.                        (2)

For fixed x,y this is a two-budget finite dynamic program, with one group of choices per core tuple. Conversely the chosen middle relations and every compatible outer label completion form a global support of precisely the objective size. This proves both directions, including constructive achievability. The support maximum is separately convex in the outer counts (maximum of finitely many linear functions with the other side fixed), and nondecreasing. It suffices to enumerate their integer extreme spectra. Within each fixed (C,D) row one can sort the B weights; within each (D,G) row sort the I weights. Permutations within these rows do not affect any of the conditional completion counts. The implementation enumerates the distribution of full and partial entries across rows and solves (2). It is exact but can be exponential in the outer dimensions.

## 4. Explicit strict separation with six ports

Take A,J qutrits and B,C,G,I qubits. All other classes have dimension one. A concrete schedule on integer event times is

    A: [0,1]    B: [0,2]    C: [0,3]
    G: [1,4]    I: [2,4]    J: [3,4]

with the four dimension caps (8,4,4,8), that is binary widths (3,2,2,3). The active dimensions are (12,8,8,12), so every cut is binding. The joint dimension is 144. For unit-duration segments the full reserved volume is ten qubit-ticks.

### 4.1 Exact coordinate upper and matching support

The independent standalone checker enumerates every length-four integer count array x with entries 0 through 3 and sum eight. There are 31 arrays. Every outer relation is represented by such counts up to adding tuples, which cannot lower the largest compatible join. At each middle cut there are exactly 70 subsets of size four out of eight tuples. Again one may fill unused slots. For the left side, accumulate each possible marginal count vector on the four CG tuples by summing x over its selected B labels. For the right side do the analogous calculation over I. Deduplication gives 355 vectors on each side. Enumerating their Cartesian product, the largest dot product is exactly 48. This enumeration covers all coordinate relations, not merely extremal or greedily ordered ones. The general dynamic program independently gives 48.

One matching explicit support uses x=(3,3,0,2) in BC order and y=(3,3,2,0) in GI order. Choose the BCG tuples with zero-based lexicographic indices {0,2,5,6} (bit mask 101), and the CGI tuples with indices {0,1,4,5} (bit mask 51). Outer allowed labels are the leading x or y exclusive labels. The two central completion vectors in CG order are (3,0,5,0) and (6,0,6,0). Their dot product is 48. Enumerating all 144 assignments verifies exactly 48 full tuples satisfying every relation, with their active projections within (8,4,4,8). Hence

    f_coordinate = 48/144 = 1/3.                           (3)

### 4.2 Exact non-diagonal witness

Use X=diag(2,3,0,3) on BC and Y=diag(2,0,3,3) on GI. Each has trace eight and entries bounded by three, and is an actual marginal of a rank-eight outer coordinate projection. In BCG order define L2 by its diagonal, scaled by four:

    4 diag(L2) = (0,6,3,12,0,0,12,12).

The only off-diagonal entries of 4 L2 are +3 sqrt(2) in positions (1,2) and (2,1), using zero-based indices. In CGI order define R3 by

    4 diag(R3) = (0,0,3,12,6,0,12,12),

with only off-diagonals +3 sqrt(2) in positions (2,4) and (4,2). Both are real symmetric.

Their nontrivial blocks have positive diagonals 6,3 (or reversed) and determinant 18-18=0 in units of 1/16. The complements in X tensor I_G and I_C tensor Y have diagonal numerators 2,9 (or reversed) and opposite off-diagonal sign, also determinant zero and nonnegative diagonals. Every remaining coordinate satisfies the scalar order constraints. Each compression has three positive scalar entries and one rank-one block. Thus both are positive, rank exactly four, and bounded in Loewner order by the appropriate outer extension. All constraints of (1) hold exactly. Equivalently each is an actual projected Gram compression.

Their CG marginals M=Tr_B L2 and R=Tr_I R3 have diagonals

    diag(M) = (0,3/2,15/4,6),
    diag(R) = (0,15/4,3/2,6).

Each has just the symmetric off-diagonal pair (1,2),(2,1) equal to 3 sqrt(2)/4. Direct contraction gives

    Tr(M R) = 36 + 2*(3/2)*(15/4) + 2*(3 sqrt(2)/4)^2
            = 99/2.

The exact integer/radical checker represents each entry by its rational numerator and sqrt(2) numerator, with common denominator four. The final trace numerator at denominator sixteen is (792,0), with no residual irrational term. Consequently (1) and MT06 imply a physically realizable quantum all-pass probability at least

    f_quantum >= (99/2)/144 = 11/32.

Together with (3) this is a strict separation: an absolute improvement of 1/96 and relative factor 33/32 at the same four hard width caps. Both outer Gram operators were diagonal; the improvement comes from coherently mixing two live-label tuples at each middle bottleneck, retaining off-diagonal contributions in the middle pairing. All events can be realized within the ideal causal model with no verifier feedback and all histories included, by MT06. We have not synthesized those isometries into a timed gate circuit.

The earlier coordinate conjecture was an unrestricted assertion for every timeline; this instance refutes it. It does not show that four is the smallest possible number of cuts for a separation: general three-cut optimality outside the previously certified grid remains open. It also does not establish that 99/2 is the exact unrestricted optimum. The current rigorous numerator upper is 56, giving

    11/32 <= f_quantum,max <= 7/18.

### 4.3 Repetition

Take n disjoint copies of this complete episode with the same per-episode caps. The coordinate support of a global branch projects to a valid support on each episode; its total cardinality is at most 48^n, attained by the product support. Thus the coordinate optimum is (1/3)^n. Independently running the physical non-diagonal witness attains at least (11/32)^n. The relative advantage is at least (33/32)^n. These are unconditional joint all-pass probabilities and both decay with n; the statement concerns relative feasibility for this audit. It does not assert a runtime or sample-complexity separation for arbitrary quantum computation.

## 5. Four-cut certificates and search

For any feasible L2, its decreasing spectrum is bounded in weak majorization by the first V entries of the spectrum of X tensor I_EFG with a zero tail. For a positive operator, the sum of the k leading eigenvalues after tracing out a factor of dimension m is at most the sum of the leading km eigenvalues before the trace, by Ky Fan's variational principle. Grouping the truncated spectrum into consecutive groups of be therefore gives a majorant for Tr_BE L2. In reverse, grouping the truncated spectrum of Y tensor I_CFH by hi majorizes Tr_HI R3. The dot product of these decreasing majorants upper-bounds (1) by von Neumann's trace inequality and weak-majorization monotonicity. This is the raw bridge bound.

Two other safe improvements are implemented. Drop each of the four cuts in turn, group its remaining incidence classes, and use MT07/08's three-cut spectral, layer and coupled principal-angle bounds, multiplied by the joint dimension of classes touching none of the retained cuts. Removing a constraint can only improve the optimum. Also decompose the two extreme outer operators into at most two weighted projection layers each. Separate convexity and positive homogeneity of (1) imply separate subadditivity. For each layer pair use the upper bounds for the same four-cut geometry with exclusive outer dimensions a=j=1 and outer caps equal to the corresponding projection ranks. Summing with the layer weights is a valid upper. Use the minimum of these certificates and the older multicut and forward/reverse spectral bounds.

The tested sample consists of complete binary-cap grids for four explicitly listed dimension vectors in verify.js, plus 48 seeded profiles with common D dimension two. The code uses bounded exact integer arithmetic for the small-grid DP and bounds. It obtains 2,373 evaluated profiles (some random draws repeat), of which 2,337 were certified by the old combined bounds and 2,365 are certified by the extended bounds. Twenty-eight are newly certified; there are eight residual intervals. The raw bridge majorant alone gives no strict improvement over the old combined bound on this sample; the triple-cut restriction is strictly better on 34 profiles and layering further improves two. The implementation independently compares the coordinate DP against exhaustive four-relation enumeration in 80 smaller profiles, binary packing in 80 binary profiles, and time reversal in 40 profiles. It checks all values lie below the rigorous upper certificates.

For the eight remaining rows, search.py uses complex orthogonal-eigenspace starts and alternating spectral best responses on the two sides of (1). For a fixed opposite marginal, the local Ky Fan objective is convex in its outer operator. Select its leading spectral projector, pull its positive supporting functional back to the outer factor by partial trace, and align the prescribed extreme eigenvalues with that functional. Recompute the optimal local rank compression. In exact arithmetic this is a nondecreasing ascent; it need not find a global optimum. With NumPy 2.3.5, seed 20261214, 20 starts per residual, 40 alternating rounds and two inner updates per side, 160 starts completed. Seven residuals matched the coordinate value within 1e-6. The remaining residual produced 49.50000000000018 against 48. The displayed algebraic witness in Section 4 certifies the strict candidate independently. The other seven remain unresolved as unrestricted quantum optimizations. Floating search does not certify the upper bound 56 or equality at 49.5.

## 6. Dimension-independent leakage bounds and an exact three-cut family

The MT09 leakage argument also generalizes. For rank-p P on BC and rank-q Q on CE, write L=Tr_B P, R=Tr_E Q, so L<=bI, R<=eI, with traces p,q. For a rank-k common-factor subspace S, let v=Tr[(I-S)L], z=Tr[(I-S)R], p0=min(p,bk), q0=min(q,ek). Denote the MT08 complement-aware nuclear bound for local ranks p0,q0 and dimensions b,k,e by R0. Then

    ||(P tensor I_e)(I_b tensor Q)||_1
       <= R0 + sqrt(min(b,p) min(e,q) v z).                 (4)

To prove it, restrict the column isometries of P,Q to S. Factor each restricted map into an isometry with p0 or q0 columns times a contraction, extending its range when needed. Its overlap contribution is a left/right contraction of the corresponding rank-p0,q0 overlap and has norm <=R0. Split the remainder into one-dimensional slices of an orthonormal basis of S-perp. Each slice overlap is a reshuffled tensor product of two coefficient matrices, with trace norm at most sqrt(min(b,p) min(e,q)) times the geometric mean of their squared Frobenius norms. Sum and apply Cauchy–Schwarz to the slice masses. This proves (4), including zero-leakage cases. For any t>0 choose S spanned by the leading k eigenvectors of tL+t^(-1)R. Its leakage m=t v+t^(-1) z controls the second term in (4) by half its coefficient times m. Also Tr(LR)<=Tr[(tL+t^(-1)R)^2]/4. Bound the latter using the capped-simplex squared-trace maximum on the leading k and trailing c-k eigenvalues separately, with cap tb+t^(-1)e and traces tp+t^(-1)q-m and m. These are dimension-independent coupled nuclear and squared-overlap budgets.

Here is an exact family derived from them. In the three-cut notation of MT07, suppose b=e=s>=2, a=f, both outer caps are U=W=a(sk-1)+r with integer k>=1, c>=k, 0<r<a. The independent repeat dimension d is arbitrary. Assume either s>=3 and a>=4r, or s=2 and a>=9r. Put

    p=sk-1, H=sp, J0=s^2 k-2s+1.

Then the exact product spectrum majorant, attained by coordinate projections, consists of

    a^2 repeated J0 times,
    ar repeated 2(s-1) times,
    r^2 once,
    zeros to the full central dimension,

with every entry repeated d times. The exact retained numerator at every middle cap T is its top-T sum.

Proof for d=1. The high spectral projections have ranks p and their extensions have ranks H. Choose a k-dimensional S from the leading eigenspace of L+R, and let m=Tr[(I-S)(L+R)]. If c=k then m=0. The restricted local dimensions sk are one larger than p; the complement identity and the rank-one overlap bound give R0=J0. Thus (4) yields nuclear overlap <=J0+sm/2. Define delta=J0-Tr(LR)>=0 by the separate capped-simplex squared-trace bounds. If c>k, for u=min(m,s-1), the spectrum of L+R is majorized by

    (2s repeated k-1 times, 2(s-1)-u, u, zeros).

The first k-1 prefixes follow from its cap 2s, the kth from its total trace minus leakage, and later ones from its total trace. The vector is decreasing. The resulting squared-trace bound is delta >= (s-1)u-u^2/2. This also holds at m=0.

Inflate the low and zero spectra to rI+(a-r)P and rI+(a-r)Q. For each principal cosine t of the extended projections, the larger product eigenvalue exceeds ar by

    g(t) = (a-r)^2 t^2/2 + (a-r)t sqrt(ar+(a-r)^2 t^2/4).

The smaller eigenvalues and exclusive directions do not exceed ar. Include common directions as t=1 and pad with zeros. Their cosines obey sum t<=J0+sm/2 and sum t^2=J0-delta. The square root in g is convex in t, so its endpoint chord is an upper bound. If G0=a(a-r), and theta is any number in [sqrt(r/a),1], it follows that

    g(t) <= G0[theta t+(1-theta)t^2].

For any T the inflated top-T sum is bounded by arT+sum g(t). Therefore it is at most the desired J0 G0+arT whenever theta sm/2<=(1-theta)delta. For s>=3 use theta=1/2 and m0=s-2; for s=2 use theta=1/3 and m0=1. The respective contrast conditions ensure theta>=sqrt(r/a). The squared leakage inequality gives the required relation for 0<=m<=m0.

For m>=m0, expand X=(a-r)P+rP' and Y=(a-r)Q+rQ' with rank-(p+1) supports. Separate subadditivity bounds their top-T sum by

    (a-r)^2(J0-delta) + 2r(a-r)H + r^2 min(T,s^2 k).

For J0<=T<=J0+2(s-1)=2H-J0, the excess over the desired value is at most (a-r)[r(2H-J0-T)-(a-r)delta]. At m>=m0 the lower bound on delta is (s-1)m0-m0^2/2, which is >=2(s-1)r/(a-r) under the stated contrast conditions. This proves the desired bound for the rest of the leakage range. If T<=J0, the trivial a^2T bound suffices. If T>=J0+2(s-1), the same layer bound with delta>=0 and the support-rank cap s^2 k yields exactly the specified spectrum's top-T sum. The coordinate construction fills k-1 common levels completely and one common level with s-1 high coordinates and one low coordinate on each side; its product has precisely the displayed spectrum. All Ky Fan bounds are therefore tight simultaneously. Repeating eigenvalues d times preserves weak majorization, and the coordinate construction repeats as well. This proves the family for arbitrary d.

The finite verifier checks 22 exact scalar inequality instances and 116,820 formula-versus-explicit-coordinate-spectrum comparisons. A binary-cap example is s=3,k=2,a=25,r=3,c=3,d=1, U=W=128,T=16: the exact numerator is 8,350, while the simple separate-layer upper is 8,416. These checks supplement the analytic proof. The family does not cover the full three-cut conjecture or the general rank-five nuclear bound isolated in MT08.

## 7. Reproducibility, scope and next questions

Parent: MT09 commit fcc6a58ddf4f6db467dd811e3a2e21d7e9543c9b. Inherited results: ../tg_multitime_realization/README.md (exact Gram and causal realization), ../tg_multitime_three_cuts/README.md (three-cut reduction), ../tg_multitime_principal_angles/README.md and ../tg_multitime_moment_closure/README.md. The initial source is the supplied Spectral-spacetime.pdf, 13 Dec 2026. Its reported local commit 8b3ba26 remains unavailable. No claim of priority relative to external literature is made.

The standalone exact witness uses Node.js >=18, no external packages:

    node witness.js > witness_replay.json
    cmp witness_replay.json witness_receipt.json

The full archive contains verify.js, search.py, receipt.json, numerical.json, witness.js, and witness_receipt.json:

    tar -xzf mt10_repro.tar.gz
    node verify.js > replay.json
    cmp replay.json receipt.json
    OPENBLAS_NUM_THREADS=1 python search.py > numerical_replay.json

Node 22.16.0 and NumPy 2.3.5 were used locally. Both exact checks and the numerical run were reproduced byte-for-byte from a clean extracted archive in that environment; floating replay digits may vary elsewhere. The verifier validates the finite integer enumerations and exact radical feasibility and contraction; the analytical bridge and leakage proofs are presented in this note, not mechanized in Lean. No GPU or QPU was used. The originally attempted brute relation sampler could generate a 16-cell case beyond its declared 10-cell limit; it was restricted to at most three binary ports for the completed 80-case brute comparison, with no skipped cases in that final test. The raw bridge bound had no strict improvement on the four-cut sample; this negative result is preserved. The scope of the certified breakthrough is the strict lower witness above an exact coordinate optimum, not a global upper matching that witness.

Open targets: prove or refute exactness of 99/2 for the exhibited instance; determine the sharp general three-cut conjecture; exploit the symmetric bridge for additional non-diagonal constructions and bounded memory frontiers; derive arithmetic intermediate-interface requirements and gate-level resource costs. No conclusion about unconditional classical sampling, computational complexity separation, fault tolerance, ECDLP gate count, or hardware runtime follows.
