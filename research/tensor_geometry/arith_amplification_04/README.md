# ARITH-AMPLIFICATION-04: relocated controllers, type-class gain and a transport obstruction

2026-12-14. Parent 16d6a656968bdb414ffc634487b67ca22741b762 (PR #122, push and PR offline replay CI passed). This campaign obtains constant mirror gain for a tilted controller and proves a geometric obstruction to retaining the published permutation-propagation certificate at the same time. It also gives an explicit virtual spectral algebra counterexample for the unassisted tilted-controller seed. Full digit assembly with growing e and subquadratic budget remains open.

## 1. Sources and setup

OpenAI, *The extended Riemann hypothesis for Dedekind zeta functions*, December 11 edition, primary TeX pinned at:
https://github.com/openai/math/blob/0a7d702ba75db81ba09de7600adeefcd637588c1/preprints/The-extended-Riemann-hypothesis-for-Dedekind-zeta-functions-December-11-2026/build/main.tex
Blob d2783a3cb8cda729d9eec750c3a06c4036ba12ce.
Relevant labels: t:reveal (copying bound), r:axioms, r:admissible (virtual tag test and following formal series example), t:mirrorbound, t:reflected, t:params, t:gates, t:born, t:prop (permutation induction), t:controller-affine (tangent proof). We use the published reveal lemma and virtual-algebra example as inputs; no independent certification of the entire primary proof.

Retain the map A_lambda(x,y)=(x+b y,lambda y), b=5/2, 0<lambda<=1, from ARITH-AMPLIFICATION-03. The digit input holding polytope in the new coordinates is
    K=conv{O,(-W,0),((1+b)W,lambda W),(-(T0+b)W,-lambda W)}.
Here W=W0 and T0 are the primary circuit scales, large for m. Set V=(v,lambda), v=b-1=3/2; this is the image of the primary mirror-read point (-1,1). Write Wp for planar half perimeter, to distinguish it from the circuit parameter W. Let S be any finite controller holding polytope containing O. All labels are centered; Y in [q]^n is independent of the full permutation pi in S_n. The seed is Y on K, pi on S; let C_n be the increment in any allowed J from adding pi Y at V. The same notation applies with alphabet Q instead of q. Throughout, n tends to infinity with each finite geometry and alphabet fixed.

## 2. Type-class mirror theorem (independent of unfolding)

For any K,S containing O, any point V, and any alphabet size Q>=2, put
    g=Wp(S union {V})-Wp(S),  L=||V||.
For the independent-label seed described above,
    0<=C_n<= n log(Q) L,
    C_n >= n log(Q) g - (Wp(K union S)+g) Q log(n+1).
In particular liminf C_n/(n log Q) >= g.

Proof. First add Y copies to S, using the source reveal lemma at cost at most
    n log Q [Wp(K union S)-Wp(K)].
Choose a largest type class of vectors Y, of size M. There are at most (n+1)^Q types, so M>=Q^n/(n+1)^Q. Restrict the full central label to this type. For each Y of this type, pi Y ranges over all M vectors of the same type, with exactly n!/M permutations for each output. Choose a canonical enumeration of each fibre. At every site of S, both pi and Y are now held, so an invertible relabeling on the occupied coordinates replaces pi by (bvec=pi Y,sigma), where sigma runs from 1 to n!/M. At other Y sites and the final bvec site use the corresponding type-class indices. The central full label becomes (Y,bvec,sigma). These coordinates range independently. Thus the restricted augmented tensor is equivalent by local maps to a product of independent diagonals:
    Y on K union S, of size M;
    bvec on S union {V}, of size M;
    sigma on S, of size n!/M.
Its price is Wp(K union S) log M + Wp(S) log(n!) + g log M. Monotonicity bounds the augmented tensor below by this price. Subtract the reveal cost and the original baseline Wp(K)n log Q + Wp(S) log(n!) to get the claimed finite-n inequality. The upper bound follows by revealing bvec from O to V, and nonnegativity follows by forgetting the extra copy (the full central label is retained). The proof does not assume Euclidean unfolding or an entropy formula for an arbitrary spectral functional.

The statement applies also to a list of k independent q-ary vectors per lane with one common controller. Regard the k entries in a lane as a single alphabet Q=q^k. A read of all k permuted vectors then satisfies the same lower bound. For any subset A of these vectors, with the complementary outputs already copied at V, their conditional joint increment C(A|A^c) satisfies
    C(A|A^c)/n >= |A| log q L - k log q (L-g)
                 - (Wp(K union S)+g) q^k log(n+1)/n.
Indeed subtract the upper reveal bound for the complementary outputs from the lower bound for the full tuple. This establishes a simultaneous information capacity guarantee in the independent seed. It does not establish the stronger conditional read-profile estimates inside the digit and carry circuits.

## 3. A tilted controller with constant gain and shared-controller saturation

Let S_minus be the convex hull of the transformed common holding set K_com together with the transformed up-tip (3 B^10,-B^210) of the primary gap split. Include O. This contains the controller locations used for the local gate computations in the filtered circuit (see t:gates). It satisfies
    S_minus subset { (x,y): x<=0, |y|<=lambda(-x) }
for B>=2, T0>=1. For the up-tip this follows from
    (b-1)B^210 >= 3 B^10;
the other generators satisfy the cone inequality directly. The seam is the new vertical axis, or x+b y=0 in the old plane. The construction is valid even if the controller touches the seam only at O. A short vertical seam segment can be included, at the cost of at most its additional support integral in the lower bound; no seam interval is needed by the type-class theorem.

On unit momenta satisfying s>=lambda |r| (s>=0), h_{S_minus}=0 and V.P=v s+lambda r>=0 since v>1. Integrate over this symmetric cone:
    g >= v / sqrt(1+lambda^2).
The upper bound g<=||V|| follows from Wp(S union V)-Wp(S)<=Wp({O,V}). Hence
    0<= L-g <= (1/(2v)+v/2) lambda^2 = (13/12) lambda^2,
by the elementary square-root bounds. The type-class theorem therefore gives
    lim_{lambda->0} liminf_{n->infinity} C_n/(n log q)
    = lim_{lambda->0} limsup_{n->infinity} C_n/(n log q) = 3/2.
For each fixed geometry and tolerance, the displayed explicit finite-n bound gives a finite admissible lane count; no unknown convergence rate for the mirror theorem is used.

A single controller can supply near-full mirror gain for k digit vectors simultaneously at the seed level. For example k=floor(m^(1+2xi)), lambda=m^-1 yields k lambda^2=o(1), and n can be chosen after m to make the finite type-class loss per lane o(1), despite the large q^k. Every subset conditional bound then has o(1) absolute defect per lane. This addresses a possible controller-sharing bottleneck. It preserves independent source vectors (unlike reusing one residue digit at many positions) and places no bound on the permutation alphabet or lane count. We have not installed that shared controller into a valid high/low digit circuit; the clock seed's additional controller requirements, independent triangular reads and tag test must be revisited.

## 4. Horizontal reach forces the old mirror collapse

The following upper bound requires very little of the controller geometry. Assume W>=4 and 4D=(4,0) belongs to S (or its convex hull, since copies there are free). Let E=[O,4D]. First reveal Y to E, then compute pi Y there, then reveal it to V. The reveal inequality gives for all finite n:
    C_n/(n log q) <= Wp(K union E)-Wp(K)+Wp(E union V)-Wp(E).
The first increment only concerns 4D. A positive support gap at unit momentum (s,r) requires s>0, r<0, and
    [(1+b)-4/W]s < lambda |r|.
Since W>=4, the bracket is at least b. The gap is at most 4s. The angular integral over 0<s<lambda |r|/b, r<0, is
    integral s dmu = (1-1/sqrt(1+(lambda/b)^2))/2 <= lambda^2/(4b^2).
Hence the first increment is at most (4/25)lambda^2. The second increment is the half perimeter of a triangle minus its base length 4:
    [sqrt(v^2+lambda^2)+sqrt((4-v)^2+lambda^2)-4]/2
    <= lambda^2/4 [1/v+1/(4-v)] = (4/15)lambda^2.
Consequently
    C_n <= (32/75) n log(q) lambda^2.
This is independent of the seam angle, controller shape, remaining sites and number of lanes. The same proof works for any fixed a>v with aD in S and W>=a, with constant a/(4b^2)+(1/v+1/(a-v))/4.

## 5. Exact duality with the source permutation transport step

For a compact convex S containing O, threshold H>0 and tolerance eps>0, the following are equivalent:
    for all finite P, h_S(P)<=H implies |s(P)|<=eps;
    [-H/eps D,H/eps D] subset S.
For the one-sided shift condition s(P)<=eps, the equivalent segment is [O,H/eps D].

Proof: scale each P with h_S(P)>0 by H/h_S(P). If h_S(P)=0 and the relevant horizontal coordinate is nonzero (positive for the one-sided case), arbitrary positive scaling contradicts the shift condition. This gives h_S(P)>=(H/eps)|s(P)|, or h_S(P)>=(H/eps)s(P)_+, exactly the support function of the indicated segment. Support-function ordering characterizes inclusion of compact convex bodies. The reverse implication is immediate.

The primary propagation lemma t:prop uses precisely the uniform small horizontal shift certificate: h_S(P0)<=B^4 implies |s(P0)|<=B^-5996. Its displayed controller support h_S=B^6000 (|s|+(-r)_+) supplies it. Affine deformation preserves the horizontal coordinate, so the same certificate after deformation still requires the horizontal segment with reach B^6000. Even any fixed-threshold one-sided version with eps tending to zero entails 4D in S eventually. Section 4 therefore rules out recovering a constant mirror gain by changing the seam while preserving this particular transport certificate. The tangent proof also uses a stronger affine-profile inequality t:controller-affine. The high-digit seed specifically holds the controller at ±1000D; it too requires a change of proof and construction.

## 6. An actual virtual spectral counterexample to unassisted permutation transport

There is a separate obstruction beyond failure of the quantitative certificate. Suppose S contains O and there is a finite momentum P*=(1,r*) with h_S(P*)=0. This holds for S_minus with P*=(1,0), and more generally whenever D lies outside the finitely generated cone of S, by convex separation and normalization.

Take K=Q as number field in the tag test, p a sufficiently large allowed prime p>q, and two or more lanes. Fix the vector Y with first two entries 0 and 1, and fix every pad (if present). Choose two possible assignments of the independent controller, identity and swap of the first two lanes. Denote these assignments e0,e1. Use the formal-series algebra from the example immediately following r:admissible in the primary source: bounded-base-p-digit-sum supports in nonnegative Z[1/p], over F_p, and
    z=sum_{j in Z} t^(p^j), z^p=z.
Let eta=z^(p-1); eta^2=eta. Define the unital map from functions on the seed label set by
    f -> f(e0)(1-eta)+f(e1)eta.
Use the source's identical spectra at all tags, embedding the exponent ray r>=0 as r P*/(p-1) instead of the horizontal ray. This embedding extends to the compactification by a linear coordinate transformation, preserving addition and cuts. Thus the source's algebra, product and cut axioms continue to hold. The coefficient of t^(p-1) in eta is 1: no exponent p^j>1 can contribute, and with exactly p-1 positive summands each at most 1, all must equal 1. Hence P* belongs to every spectrum of eta.

All seed functions held at any point outside S evaluate as constants on e0,e1, because the only changing original label is the controller. A function held on a polytope U either evaluates constant (and then has spectrum contained in {O}) or every vertex is in S. In the second case h_U is zero or nonpositive on the exponent ray, so the strict holding premise h_U>3/4 never holds on a nonconstant spectrum. These facts also apply on the compactified closure. Low signals depending only on the fixed Y and fixed pads are scalar in this algebra; at their required positive horizontal momenta they pass all tags. Every initial seed constraint of r:admissible is therefore met. Local permutation copies inside S, including on K_com, do not change this conclusion.

Yet the first coordinate of pi Y maps to eta and fails even tag 1 at P*. The original Y coordinates pass all tags at every positive horizontal momentum, including throughout any input band. This falsifies the universal inference from the tagged input and the tilted controller's holding data alone to tagged permuted output. It is a counterexample for this seed/transport implication, not for the full modified filtered circuit with additional packet copies and corrections. Those later data could impose additional constraints on virtual algebras.

## 7. Gate and continuation

PASS: independent tilted-controller mirror lower bound, finite-n type-class certificate, near-saturation with a shared controller; retained subquadratic angular geometry from the parent when considered independently.
PROVED OBSTRUCTION: any controller preserving the original uniform horizontal-shift certificate has O(lambda^2) mirror gain; a genuinely left-cone controller has a virtual-algebra witness defeating unassisted permutation propagation.
OPEN: one actual admissible family simultaneously achieves power-subquadratic C and growing e. The tilted seed itself supplies no such result, and no claim is made about all possible controller circuits.

Suggested next: replace the uniform transport certificate with a filtered controller gadget that constrains only the splittings reaching the retained output sectors, or supply independent arithmetic tags on controller entries. A new proof must defeat the explicit eta countermodel (by adding constraints or changing the permute mechanism) without creating a fixed positive horizontal controller reach. The type-class result permits using independent data with one shared controller, but a joint mask/carry estimate and QP low-signal accounting remain necessary.

## Reproduction

Run node check.mjs. Exact finite checks cover orbit and stabilizer fibre enumeration, type counts, both directional cones, square-root inequalities, the formal-series coefficient at p-1 and monomial idempotence, and one-sided support shift arithmetic. These are regression checks of components of the arguments, not a numerical computation of J, a Lean proof, or a test of full admissibility. No GPU/QPU/Colab used.
