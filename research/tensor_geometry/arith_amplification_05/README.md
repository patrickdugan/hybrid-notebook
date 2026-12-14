# ARITH-AMPLIFICATION-05: graded ray countermodels and an angular decoding lower bound

2026-12-14. Parent b3cc63c185a5c6aa2c797f5ca32e16d38d48df5d (PR #125, push and PR offline replay CI passed). This campaign proves a new necessary condition for the actual universal tag test, by constructing a tag-graded, truncated virtual spectral algebra. It yields an angular-budget lower bound for conditional output alphabets and rules out a power-subquadratic direct tagged-controller strategy at the information capacity targeted in ARITH-AMPLIFICATION-04. The full circuit joint gate (growing excess and subquadratic budget) remains open.

## 1. Primary source, notation and scope

OpenAI, *The extended Riemann hypothesis for Dedekind zeta functions*, December 11 edition, pinned TeX:
https://github.com/openai/math/blob/0a7d702ba75db81ba09de7600adeefcd637588c1/preprints/The-extended-Riemann-hypothesis-for-Dedekind-zeta-functions-December-11-2026/build/main.tex
Blob d2783a3cb8cda729d9eec750c3a06c4036ba12ce. Relevant source labels: r:budget, r:axioms, r:admissible (and the example immediately following it), r:weightedbudget, t:reveal, t:prop, t:knowledge. The source definitions and series example were inspected directly. The new results below use those axioms, and do not claim independent verification of the whole ERH proof.

Let T be a finite centered label tensor with label set E and its original exact basis indices at the specified sites. At O the full label is present. In the test m>=2, G=3/4, l in L^circ, p an allowed prime and k its residue field. Low signals x_i have holding polytopes K_i containing O, frequency bands S_i with floor s_i>0, copy points V_i=v_i D, v_i>0, D=(1,0), and log-width bounds h_i>=0. Write H_i(P)=h_{K_i}(P) for their support functions. Write s(P) for horizontal momentum and dmu for half arc measure on the unit circle, normalized by integral s_+ dmu=1. The actual angular budget is
    C = sum_i (1+h_i)/s_i * integral_{s>0, 2 v_i s>=H_i(P)} s dmu.
A signal passes tag j if its momentum is absent from its jth spectrum. The universal test quantifies over all allowed virtual spectral algebras, not just one construction.

## 2. Graded ray algebra: construction and proof of every axiom

Fix any finite target P_star with s(P_star)=sigma>0, a desired tag j in {1,...,m}, and any real 0<a<j. Use the source's nonnegative-exponent series ring R over k, whose exponents r belong to Z[1/p] and whose support has bounded base-p digit sum (bound allowed to depend on the element). For completeness, any exponent r has a finite base-p expansion, and any multiset of at most B powers of p summing to r can be obtained by reverse carries from that expansion. Each reverse carry increases the number of terms by p-1. At bounded term count there are only finitely many choices of splits, and hence finitely many representations. For support elements of two series with digit-sum bounds B1,B2, this gives finitely many contributing pairs at each coefficient by partitioning a multiset of at most B1+B2 powers. The same argument for any finite number of factors proves associativity, and digit-sum subadditivity proves closure. Coefficientwise Frobenius holds in characteristic p: non-diagonal ordered p-tuples cancel in cyclic orbits of size p. In particular
    z = sum_{b in Z} t^(p^b),    z^p=z.
Then eta=z^(p-1) is idempotent, including p=2.

Put L=m/a>1. Quotient R by the ideal of series supported at r >= (p-1)L. This is an ideal since exponents are nonnegative; each class has a unique representative truncated below that cutoff. In that quotient A, write u=r/(p-1), so all nonzero support points have 0<=u<L. For each element x and tag index b=1,...,m define
    spec_b(x) = closure{ u P_star : coefficient at r=(p-1)u is nonzero, a u < b }.
Closures can be taken on the compact ordinary line segment [0,L] P_star; its image in the compactified momentum plane is closed. The last spectrum is exactly the closure of the whole retained support and is empty iff x=0.

Axioms:
* Nesting, the origin condition for 1, scalar invariance and the sum inclusion follow from the definition and coefficientwise addition. For a nonconstant affine cut, split the series coefficients according to the closed sides, assigning boundary coefficients to one side. These are linear maps summing to the identity, with the required spectral inclusions after closure.
* Product rule: if xy fails tag b at P, take support points u_n P_star tending to P with a u_n<b. A nonzero product coefficient at u_n has a nonzero contributing pair u_n=v_n+w_n in the retained supports. Their normalized exponents are nonnegative and bounded by L. Pass to a convergent subsequence, also making floor(a v_n)=d1 and floor(a w_n)=d2 constant. Since a(v_n+w_n)<b, d1+d2<=b-1, and both d_i lie in [0,m-1]. The limiting momenta P1,P2 belong to spec_(d1+1)(x), spec_(d2+1)(y) respectively and sum to P. Thus tau(x,P1)<=d1 and tau(y,P2)<=d2. The exceptional operation max at 0+0 is at most their sum. The minimum in r:axioms is therefore <=b-1. Taking b=tau(xy,P)+1 when tau<m proves the rule; tau=m is immediate. The proof explicitly handles accumulation at tag boundaries; replacing closed spectra by unclosed supports would not suffice.

For any two label assignments e0,e1, the unital map
    f in k^E -> f(e0)(1-eta)+f(e1)eta in A
exists by idempotence. The coefficient of eta at r=p-1 is exactly 1: in its p-1 factors no exponent p^b>1 can contribute, and if any exponent is <1 the sum is too small. All exponents must equal 1. This coefficient survives the quotient since L>1. Consequently a function with f(e0)!=f(e1) fails tag j at P_star, since a<j. Meanwhile its tag-one spectrum is contained in the short interval [0,1/a] P_star. This is a graded strengthening of the ungraded ray in the primary example and ARITH-AMPLIFICATION-04. The finite polynomial approximants in check.mjs have a nonzero boundary defect and are never used as exact idempotent models.

## 3. Directional decoding theorem

Fix l,p,k and the target as above. Define
    I(a,sigma,l) = { i : exists 0<t<=1/a,
                         l sigma t in int S_i and v_i sigma t>G }.
For every index in this set,
    s_i < l sigma/a,   v_i > G a/sigma.                 (1)

Theorem. If a signal y is universally forced to pass tag j at P_star, then its reduced conjugate h(y) is a function of the following data:
  - all original exact basis indices at sites x with x.P_star > G a/m;
  - the reduced conjugate h(x_i) for i in I(a,sigma,l).
The statement holds jointly for any finite list of signals forced to pass that tag, with the same data.

Proof. If a pair e0,e1 agrees on the stated data but differs on h(y), use the graded ray algebra above with that pair. Any k-valued function held on a polytope U in T that differs on e0,e1 must have every vertex x satisfying x.P_star<=G a/m: a larger vertex would hold identical indices at both assignments. Its spectrum is contained in [0,L] P_star, where h_U(t P_star)<=L G a/m=G. The holding premise only applies above G, so it is satisfied. For any function constant on the pair the image is a scalar with spectrum contained in {0}, which also satisfies the holding premise.

If i belongs to I(a,sigma,l), its reduced low value is constant on the pair, so its tag-one condition is satisfied. Otherwise every possible nonzero point in its tag-one spectrum has 0<t<=1/a, and by definition of I it cannot meet both low-premise inequalities. The origin also cannot meet them. Hence every low constraint holds, and all remaining virtual algebra axioms hold by Section 2. Yet h(y) fails tag j at the target. Contradiction. For multiple signals the same counterexample applies to any differing coordinate. Inequalities (1) follow from strict interior and reach conditions at the witnessing t.

Exact outputs version. For finite label sets of integral outputs, take a sufficiently large allowed prime p for which the output alphabets inject after conjugation and reduction. There are only finitely many excluded primes (divide norms of nonzero differences); for regular Galois data the allowed Frobenius class supplies infinitely many primes by Chebotarev, and for Q simply use any sufficiently large prime. The same p works for all directions at this fixed finite instance. Equality of exact low values implies equality after conjugation/reduction. Thus the exact output tuple is a function of the original far-side indices and exact low values in I. Alternatively, the theorem for reduced outputs requires no assumption on availability of arbitrarily large primes beyond the particular test prime used.

At sigma=1, j=m and a=m-1, only low signals with frequency floor below l/(m-1) and copy distance greater than G(m-1) can be needed to distinguish outputs in this witness. Larger-floor or shorter-reach pads cannot exclude this countermodel even in arbitrary number, if the required far-side data and relevant low values agree. More generally at degree j and sigma=j/m choose a=j/2 (also valid for j=1); then a/sigma=m/2 and the far-side threshold in horizontal units is G/2. Thus the necessary frequency scale is of order 1/m at every degree under that normalization. These are necessary information constraints, not a sufficient test for universal tagging.

## 4. Integrated angular conditional-alphabet lower bound

Fix a,j,sigma,l, and let U be any measurable set of unit directions u with s(u)>0 where the desired signal tuple is universally tagged at P_star=sigma u/s(u). Define the horizontal cutoff d0=G a/(m sigma). For each direction u let M_a(u) be the maximum number of distinct exact output tuples on a fibre of the joint original indices at sites
    x.u > d0 s(u).
Use the reduced tuple instead if working at just one fixed test prime. These are finite piecewise-constant functions of direction (with possible isolated boundary changes). All original low signals are exact functions of the indices at every vertex of their specified holding polytopes, as in the primary definition.

For i in I(a,sigma,l), if H_i(u)>d0 s(u), at least one holding vertex is among the far-side sites and x_i is constant on each such fibre. By the decoding theorem the output tuple on a fibre is determined by the low signals in I with H_i(u)<=d0 s(u). Let A_i be the size of the exact alphabet of x_i. Then
    log M_a(u) <= sum_{i in I, H_i(u)<=d0 s(u)} log A_i.         (2)

Fix a constant B_K such that log A_i<=B_K(1+h_i). Such a constant depends only on the field: in a fixed integral basis, the integer coefficients of an element whose embeddings have magnitudes <=exp(h_i) are bounded by B0 exp(h_i) for a fixed B0>=1. Thus A_i<=(2 B0+1)^d exp(d h_i), and one can use B_K=d max(1,log(2 B0+1)). For Q one may use B_K=log 3. This counts arbitrary encodings, including packed digits, independent pads or non-injective codebooks.

Theorem. The actual source angular budget obeys
    C >= a/(l sigma B_K) * integral_U s(u) log M_a(u) dmu(u).   (3)
Indeed for i in I, (1) gives 1/s_i>a/(l sigma) and v_i>m d0. Whenever H_i(u)<=d0 s(u), this direction is in the actual exposure region H_i<=2v_i s. Multiply (2) by s, integrate and sum, using nonnegativity. No shape regularity, independence of low sources, bounded reuse or lower bound on individual angular apertures is needed.

The strengthened weighted budget in r:weightedbudget is
    C_tau=sum_i (1+h_i)/(s_i v_i) * integral (tau v_i s-H_i)_+ dmu.
For fixed tau>1/m, the same proof gives
    C_tau >= (tau-1/m) a/(l sigma B_K)
                       * integral_U s log M_a dmu.            (4)
On the relevant directions H_i<=d0 s< v_i s/m, so the support-increment integrand is at least (tau-1/m)v_i s. The result is robust to switching from angular indicator costs to the manuscript's deeper-read weighted costs.

This yields a direct necessary connection between tag multiplicity and observable conditional alphabet, even when narrow sectors or reuse defeat earlier source-count lower bounds. The conditional alphabet is a property of the entire original context; auxiliary packet copies at far-side sites can reduce it.

## 5. Controller-only obstruction and mirror-gain tradeoff

Consider the relocated controller seed of ARITH-AMPLIFICATION-04: n lanes, k independent q-ary vectors (a joint lane alphabet Q=q^k), Y on the transformed input holding set K, full controller pi in S_n, controller-only dependent original indices confined to the left cone S_minus={ (x,y): x<=0, |y|<=lambda(-x) }, 0<lambda<=1. Precisely, assume fixing all noncontroller labels leaves every pi allowed and fixes all original indices outside S_minus. This covers padded low-signal encodings of controller bits held within S_minus with fixed pads. The assertion need not hold for a circuit with additional controller-dependent copies outside that cone.

In the new unit momentum cone U={s>=lambda |r|, s>0}, all those controller-dependent sites have support <=0. Thus fixing the other labels and choosing Y of largest type yields M_a(u)>=M uniformly on U, where M is the largest number of different permuted joint vectors pi Y for a fixed Y. It is at least Q^n/(n+1)^Q, by the multinomial type-class argument. The directional mass integral_U s dmu=1/sqrt(1+lambda^2). If all components of the transported tuple are universally tagged at the required degree-frequency ratio sigma=j/m (choose a=j/2), (3) becomes
    C/n >= m/(2 l B_K sqrt(1+lambda^2))
               * [log Q - (Q/n) log(n+1)]_+.                  (5)
In fact one can replace the bracket by (log M)/n.

There is a stronger mirror-gain formulation that needs no type asymptotic. The read point V=(3/2,lambda) lies in the transformed K when W>=3 (the original point (-1,1) is in the triangle K0). Thus Y is already held there. Let J be any allowed geometric tensor functional and G_mirror be the increment from adding the permuted tuple at V, in the seed context or that context with additional low residues. At the center encode pi Y by its index among the possible outputs for the given Y; the index has alphabet size at most M. Copying that index from O to V costs at most ||V|| log M by t:reveal; local decoding using Y at V supplies the new tuple. Discarding the auxiliary index gives
    G_mirror <= ||V|| log M.
Hence under the stated controller-only assumption and direct universal tagging of the tuple,
    C >= m G_mirror / (2 l B_K ||V|| sqrt(1+lambda^2)).         (6)
The weighted variant follows with the factor tau-1/m.

In particular if G_mirror>=c n k log q for fixed c>0, k comparable to N=m^(1+2xi), fixed K,q, lambda<=1 and regular l<=m^xi, then
    C/n = Omega(m^(2+xi)).
This excludes power-subquadratic budget for the proposed direct arithmetic tagging of the shared-controller tuple while retaining its near-full per-digit seed mirror gain. It applies also to arbitrary padded scalar encodings or switch networks satisfying the controller-only assumption, provided their transported outputs are themselves required to pass the tags at the stated normalized frequency. If one demands that all switch bits encoding the entire controller be tagged instead, the exact tuple orbit can be replaced by the n! possibilities of pi, giving the corresponding log(n!) lower bound.

The proof does not exclude filtered circuits in which intermediate copies supply controller-dependent information on the far side, only selected combinations are tagged, or tag propagation bypasses the direct tagged tuple. Such circuits need their actual M_a(u) audited. The source's low-digit propagation tests at sigma~j/m motivate the normalization but do not make direct tagging of the controller itself mandatory in every possible redesign.

## 6. Cut-rank diagnostic and limits of a universal converse

For the official outputs with j=m and sigma=1, fix 0<theta<min(G,v) where final copies are at vD. Choose a=m theta/G, so d0=theta. For each positive-horizontal direction, partition sites by x.u>theta s(u) versus its complement (the latter includes O). A centered label tensor has flattening rank across this cut exactly the number of distinct tuples of its far-side indices: the rows for these tuples have disjoint support on the complement because it includes the full central label. This is valid over any coefficient field. Adding final exact output copies on the far side, after any low residue copies, multiplies this rank by at most M_a(u), since fixing extra low residues can only shrink a fibre of the original far-side indices. Low copies on the complement do not alter the argument.

Consequently the integrated log flattening-rank jump across those cuts, weighted by s dmu, is at most G l B_K C/(m theta). This is a useful finite semantic diagnostic for modified digit circuits. It is not an upper bound on the actual Euclidean spectral increment J(T^+)-J(T_low), since an average of cut log ranks is not in general a spectral functional respecting direct sums (the source's Euclidean geometry introduction gives this obstruction). Nor does positive e(T) alone currently imply conditional alphabet of order nm. Deriving such a bridge, or finding a construction that evades it through far-side auxiliary information, remains open.

## 7. Gate and next obligation

PASS: graded truncated virtual algebra with all axioms checked mathematically; exact directional decoding theorem for arbitrary finite instances; lower bounds for both source angular budgets; quantitative obstruction for a direct arithmetically tagged shared controller.
OPEN: full admissible family with growing e(T) and power-subquadratic C. No universal lower bound in terms of e(T) alone is proved. The direct tagged-controller strategy under the stated assumptions cannot meet both gates. We did not run the complete filtered circuit or its spectral functional.

Next campaign: test whether the independent-digit sharing lemma can be strengthened to force large conditional alphabets on a positive-mass set of directions, including all auxiliary packet copies, or design a filtered transport whose intermediate far-side information makes M_a small while preserving the J/H cancellation. The exact directional decoding theorem provides an adversarial necessary gate for each candidate. A valid proof must address the difference between cut-based observability and spectral price; simply integrating flattening ranks would be invalid.

## Reproduction

Run node check.mjs. Exact finite tests cover rational-grid truncated polynomial ring tag axioms, affine cuts, finite approximants' Frobenius boundary identities, normalized frequency/reach arithmetic, and conditional permutation-orbit alphabet capacity. Infinite-series algebra and integrated inequality proofs are in Sections 2–5; finite tests are regressions, not a proof of the infinite construction or a measurement of J. Lean/lake were unavailable in the local runtime; no Lean formalization. No GPU/QPU/Colab used.
