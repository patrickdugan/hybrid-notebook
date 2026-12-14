# ARITH-AMPLIFICATION-20: dependent Frobenius orbits and halfspace regrading

2026-12-14. Parent 7c9e5c622b3e24b3955de0ca6ff0532117cc6010 (draft PR #189; push and pull-request offline replay CI passed).

We give an explicit dependent-coordinate virtual algebra in the actual endcap geometry, at arbitrarily large characteristic. Its output is determined by two held registers, yet no factor-momentum splitting can simultaneously respect the held-register and output/noise support constraints. Thus the intersection principle that would extend AA18's linear program to general decoders is false, even when *all* functions of each held register satisfy the holding premise. This example is a decoder surrogate, not a label map into the exact filtered assembly: the modular additive sharing identity is a missing condition.

Two general results go beyond the surrogate. Affine cuts and Frobenius force every finite nonzero spectral point of a finite-label function to have an infinite descending chain of low-tag spectral points. And a positive-halfspace held-only countermodel can be upgraded by an explicit quotient and tilted regrading to satisfy the actual primary low tag-one premises, under stated band and target conditions. The latter reduces a possible actual endcap rejection to constructing a held-only witness with a common halfspace property. We have not established such a witness for the exact assembly.

## 1. Primary source, dependencies and conventions

OpenAI, *The extended Riemann hypothesis for Dedekind zeta functions*, December 11 edition, pinned primary TeX inspected at commit 0a7d702ba75db81ba09de7600adeefcd637588c1 of openai/math, blob d2783a3cb8cda729d9eec750c3a06c4036ba12ce:

https://github.com/openai/math/blob/0a7d702ba75db81ba09de7600adeefcd637588c1/preprints/The-extended-Riemann-hypothesis-for-Dedekind-zeta-functions-December-11-2026/build/main.tex

Relevant definitions: a:regular (1619 onward); r:axioms, r:admissible and the series example (2790--2968); r:interface and r:cutmask (5502 onward); t:params, t:gates (8768 onward). We also use the endcap holding geometry and actual modular label relation of AA17--19, and distinguish the conditional held-only existence deduction of AA19 Section 6 from explicit virtual constructions. The new algebraic results below are direct deductions from the stated virtual axioms; they do not require the arithmetic transfer theorem, the mirror theorem, the primary positive spectral theorem or the prime-excess hypothesis. No independent certification of those published results is claimed.

Fix m>=1 and a finite field k of characteristic p. Write Sigma_j(x) for spec_j(x), and S(x)=Sigma_m(x) for last spectrum. For a nonzero finite momentum P write tau(x,P) as in r:axioms. All spectra are closed in the source compactification. Addition of momenta there means the closure of the ordinary addition graph. In the ordinary plane write P=(s,r), D=(1,0), and G=3/4. The primary tag test is at s=1, with strict holding premise h_K(P)>G and strict low premises l s(P) in int S_i, V_i.P>G.

For the active-only endcap candidate of AA18--19, m=q^u, A=floor(sqrt(log m)), M=m+A, L0=m^10, a=L0(2,-1), b=L0(-3,1). The exact output is the fixed injective section Y(g) of G_M=O_K/(alpha^M). The holding sets are
    K_y=conv{O,a,b},
    U_L=conv{O,a+L D,b+L D},
    E1=D, E2=2D-a, E3=2D-b.
The genuine high noise c=beta_M u and exact carry beta_R C are multiples of alpha^M; the genuine assembly satisfies
    y=z+c+U1+U2+U3+beta_R C.
The original exact raw circuit label determines z. Therefore, on the actual finite label space, y is the injective section of z+sum U_i modulo alpha^M. The latter congruence is at the fixed digit ideal, **not** at the large test characteristic p. We use the strengthened gap walls from AA19 when referring to that candidate. We make no new change to its spectral construction.

## 2. Frobenius concentration in every virtual algebra

### 2.1. Halfspace support and power bounds

The last-spectrum part of the product rule implies: if P belongs to S(xy), there must be at least one allowed decomposition P=P1+P2 with P1 in S(x), P2 in S(y). Otherwise the minimum is empty and all m tags pass. We need only existence; a reverse product-support inclusion is not available.

For an ordinary linear form lambda and finite real c, if both last spectra lie in closed halfspaces lambda<=c_x, lambda<=c_y, the product spectrum lies in lambda<=c_x+c_y. Indeed on the compactified addition graph the sum bound holds whenever both coordinates have finite upper bounds, by taking approximating finite triples. Infinite negative coordinates cause no problem; neither can be positive infinity. The analogous assertion holds for finite lower bounds. Iteration bounds kth powers of a signal whose spectrum lies in a halfspace. For a bounded box in the ordinary plane, this gives the corresponding dilated box. If the box avoids the origin by a strict linear inequality of one sign, each positive integral dilate avoids the origin too.

### 2.2. The Frobenius-cut theorem

**Theorem 1.** In any algebra satisfying r:axioms, for every finite P,
    P in S(x^p)  implies  P/p in S(x).                         (1)
For every finite nonzero P,
    tau(x^p,P) >= min(m,p tau(x,P/p)).                         (2)
These statements hold even if the original algebra has spectra containing infinite momenta. They do not require that cuts be multiplicative or that spectra be coefficient supports.

Proof of (1). If P/p is absent from the closed last spectrum, choose a closed finite rectangular neighborhood of P/p disjoint from S(x), with P/p in its interior. Apply four affine cuts to decompose x into a finite sum of pieces, each supported either inside this rectangle or in one of the four exterior closed halfspaces. For example cut off the part below the left edge, then cut off the part above the right edge from the remainder, and repeat vertically. Each cut preserves containment in every earlier side and in the original spectra. The central piece has empty last spectrum, so is zero. Every exterior piece has its pth-power spectrum on the same exterior side with the coordinate threshold multiplied by p, by the halfspace argument. None of those halfspaces contains P. In a commutative algebra of characteristic p the pth power of the sum is the sum of the pth powers, so P is absent from S(x^p).

Proof of (2). If j=tau(x,P/p)>0, choose the closed rectangle disjoint from Sigma_j(x), and choose it sufficiently small that some fixed coordinate has strictly the same nonzero sign throughout it. The same cut decomposition works. The exterior pieces' pth powers have no last spectrum at P. The central piece has at least j tags on its entire last spectrum. All spectra of its successive positive powers are contained in the corresponding finite dilated boxes, which avoid zero. In every contributing product decomposition the two points therefore cannot both be zero. Induct with the product rule to get at least min(m,kj) tags for its kth power, globally (outside its last spectrum all m pass). In particular its pth power has at least min(m,pj) tags at P. Apply Frobenius additivity and the sum rule. If j=0 the inequality is trivial. The nonzero restriction is necessary for this proof of multiplication of tags; the special origin rule uses a maximum rather than addition.

By iteration the same conclusions hold with p replaced by p^f. Let k have p^f elements, and let x be the image of any k-valued function on the finite original label set. Then x^(p^f)=x term by term in k^E and hence in the virtual algebra. For every finite nonzero P in S(x), (1) gives
    P/p^(kf) in S(x) for all integers k>=1.
If p>m, (2) implies the stronger constraint
    P/p^(kf) in Sigma_1(x) for every k>=1.                  (3)
Indeed even one tag at the immediate predecessor would force all m tags at its successor. Induction gives the chain. Thus any finite-label function with a nonzero finite spectral point has spectral accumulation at zero, in its first spectrum when p>m. In particular no model in which each original label function has a last spectrum finite in the ordinary plane can supply a nonzero finite tag failure for that function. The result also excludes models with any positive radial isolation radius at zero for that function. It does not rule out spectra consisting only of infinite momenta, or failures at infinite targets in general. For the endcap assembly all s=1 targets with infinite vertical coordinate already pass from K_y.

This theorem provides a restriction on any attempted finite-grid or finite-dimensional **discretely supported** witness: a finite calculation showing isolated nonzero momenta cannot itself be an exact witness. It must be completed by infinitely many lower-scale supports (or a different exact model). It does not claim that a finite-dimensional algebra cannot be equipped with infinite spectra.

## 3. Explicit dependent-coordinate counterexample to the decoder-intersection principle

### 3.1. Exact ordered Frobenius orbit algebra

Take any prime p. Work over k in the two-axis formal series ring with exponents in the nonnegative part of Z[1/p]^2 and bounded base-p digit sum in each coordinate of the support (bound depends on the series). A fixed exponent has finitely many representations with a bounded number of powers of p, by reversing finitely many base-p carries. This proves coefficientwise finiteness for products and for each finite multiple product, hence associativity. Digit-sum subadditivity proves closure. Quotient by the ideal supported outside [0,1]^2 (at least one coordinate >1); nonnegative exponents make this an ideal. Every class has unique retained coefficients. Frobenius acts coefficientwise by taking pth powers of coefficients and multiplying exponents by p: nonconstant ordered p-tuples cancel in orbits of size p.

In this quotient let
    x=sum_{i in Z} t1^(p^i),        y0=sum_{j in Z} t2^(p^j),
    ell=sum_{i>j} t1^(p^i) t2^(p^j),
    r0 =sum_{i<j} t1^(p^i) t2^(p^j),
    d0 =sum_{i in Z} t1^(p^i) t2^(p^i).
All five are fixed by pth power, since the order conditions survive simultaneous translation of the indices. In particular the following exact identity holds:
    x y0 = ell+r0+d0.                                      (4)
We retain the order-restricted series themselves, not independent variables with spectra assigned by hand. The output diagonal orbit d0 is obtained by coefficient cancellation between the product and its two ordered parts.

Use the linear momentum map (u,w)->u A_1+w A_2, for fixed ordinary vectors A_1,A_2 specified below, and let every Sigma_j equal the closure of the images of the nonzero retained coefficients. This is an allowed virtual algebra: the spectra are compact in the ordinary plane, the unit and scalar/sum rules hold, cuts split coefficients on the two closed sides of their image, and a nonzero product coefficient has a contributing pair. Passing to a convergent subsequence of such pairs gives the compactified product rule with all spectra equal. This works for every m; an empty product-support decomposition forces zero coefficient. All identities are exact, not finite Frobenius approximants.

The ordered variables and the two axes have the support bounds
    x: w=0,
    ell: 0<=w<=u/p,
    y0: u=0,
    r0: 0<=u<=w/p.
All supports are inside the unit square. Since these wedge constraints are additive, every polynomial in x,ell has support in
    C1={0<=u,w<=1, w<=u/p},
and every polynomial in y0,r0 has support in
    C2={0<=u,w<=1, u<=w/p}.
The closure and the truncation preserve these inequalities. Because these elements are Frobenius-fixed, arbitrary finite-valued functions of their F_p register tuples are represented by polynomials and obey the same bounds. All functions of d0 have support on the diagonal u=w in [0,1]. This is the key difference from AA19's independent coordinate monomial supports: (4) permits cancellation of the partial off-diagonal supports, and output support has lost the hereditary property with respect to that decoder product.

### 3.2. The actual endcap geometry for a decoder surrogate

Take L0>=32, L=16, the original share and output holding sets from Section 1, and
    A_1=(2/3,11/6),     A_2=(1/3,2/3).
They are linearly independent, with slopes 11/4 and 2. Their sum is P*=(1,5/2). Choose p>16+6 L0 and p>=5, which is possible at arbitrarily large primes. (For the rational field this already gives arbitrarily large allowed test primes; the toy finite-function algebra works over any field of this characteristic.)

Form a finite centered label problem with label set F_p^4, with two registers (x,ell) and (y0,r0) interpreted as the four coordinate functions on that label set. Hold the first register at O,D, and the second at O,E2; take any third register and any carry register to be constant. Define the toy output label d=x y0-ell-r0 in F_p on the finite label space, held on both K_y and U_16. Put the full label at O. Any dummy low signals, if present, are constant. Substituting the four Frobenius-fixed elements above defines a unital homomorphism of the finite function algebra into the ordered-orbit series algebra, and the image of d is exactly d0 by (4). No injectivity of that homomorphism is required.

Check *every held-function premise*, not just support of the individual coordinate functions. For any function of the first tuple, its momentum lies in the image of C1. Hence
    D.P <= 2/3+1/(3p) < G.
For any function of the second tuple, use C2 and the exact linear evaluations
    E2.A_2=2/3,       E2.A_1=4/3+L0/2.
Thus its support satisfies
    E2.P <= 2/3+(4/3+L0/2)/p < G.
All functions of d have spectrum on [0,P*]. At this ray h_Ky=0 and h_U16=0, since (a+16D).P*=(b+16D).P*=16-L0/2<=0. All constant registers and low signals have spectra at most {0}; arbitrary functions at O are unrestricted by holding depth. There are no coincident noncentral sites in this toy carrying extra varying registers; the holding-set vertices are the original displayed geometry, and a function held on multiple sites must be locally determined there, so the separate inequalities imply its convex hull inequality. This verifies the source's strict holding constraints, including arbitrary functions of each full tuple. The original low tag-one premises would be automatically satisfied for constant dummy lows.

The coefficient of d0 at (1,1) is one. Consequently the toy output fails tag m at P*. For any proposed intersected decomposition into three share momenta Q_j with
    E_j.Qj<=G,     h_U16(Qj)<=G,
the pair identities E2+(a+16D)=18D and E3+(b+16D)=18D force
    sum s(Qj)<=G+4G/18=11/12<1.
Even allowing an arbitrary third share spectrum cannot give such a decomposition; our third register is constant. Yet the output is an exact nonlinear function of the first two held tuples. This disproves the general **decoder-intersection** implication suggested in AA18 Section 5: held output/noise support plus an ordinary tuple decoder does not guarantee a factor splitting with each component in the output/noise support body.

This is a genuinely dependent model. The four F_p coordinates used as label functions map to ordered products sharing the same two coefficient axes, not to the independent Frobenius coordinate sums of AA19. Their products interact with the diagonal orbit through (4). This is precisely why the independent-coordinate support allocation theorem does not apply. In particular, it is not a counterexample to that theorem within its stated model class.

**Limitation:** the toy labels are not feasible exact labels of the real endcap assembly. They have only the indicated nonlinear decoder d=x y0-ell-r0 in characteristic p. The real output residue is an *additive* sum of exact shares and the real raw z modulo alpha^M, in a cyclic group of order q^M, coprime to the test prime p. We have not supplied an encoding of the toy registers realizing that exact congruence and the corresponding exact high-noise/carry identity. Neither holding d on U_16 nor interpreting the toy relation in k supplies those conditions. We make no claim of a rejection of the actual strengthened candidate from this surrogate. The result identifies a concrete failure of the generic intersection proof route.

## 4. A general regrading theorem for compact positive-halfspace spectra

This section gives a different route toward an actual countermodel satisfying the low premises.

### 4.1. Closure under halfspace restriction

Start with any virtual algebra satisfying r:axioms at tag count m. Discard its lower spectra for the moment and use only S(x), the last spectrum. Last spectra alone satisfy the support inclusion, cut and additive product-support properties used in Section 2. For a fixed ordinary real linear form lambda, let A_+ consist of those elements whose last spectra are compact subsets of the ordinary plane in the halfspace lambda>=0. This is a unital k-subalgebra: sums have supports in the union; products in the Minkowski sum of the two compact supports; constants have support at most zero. All specified cut maps restrict to it, since they only decrease last spectra. We require the image of the entire original finite label algebra to lie in A_+. A sufficient check is that the images of all indicators of finitely many exact registers that jointly determine the central label have compact spectra in that halfspace: products and linear combinations of their indicators span the original finite function algebra. If this condition holds we can restrict to A_+ without changing the original label functions or their last spectra.

In particular this restriction does not assert that an arbitrary held-only countermodel can be converted to one in a halfspace. The original geometry can give only one-sided bounds in certain directions; it does not itself imply lambda>=0 for all register functions.

### 4.2. Quotient and graded spectra

**Theorem 2.** Suppose every element in a unital virtual subalgebra containing the label images has compact ordinary last spectrum in lambda>=0. Define
    I_m={x: S(x) subseteq {lambda>=m}},
where the empty spectrum is included. Then I_m is an ideal. The quotient has a valid virtual-algebra structure of tag count m with
    Sigma_j^lambda([x])=closure( S(x) intersect {lambda<j} ),
       1<=j<=m.                                          (5)
Closures here can be taken in the ordinary plane, since the supports are compact. The input label map is composed with the quotient. Every old tag-m holding constraint remains valid. A low premise is valid if its open eligibility region contains no point of S(x_i) with lambda<1. A finite output failure at P in S(y) with lambda(P)<m persists.

Proof. Closure under sums and scalar multiplication of I_m follows from the support rules. Multiplying a member by any element keeps every contributing sum at lambda>=m by nonnegativity of lambda on the other spectrum, proving the ideal property. The zero and scalar rules, nesting, and the criterion that the last spectrum be empty exactly for the zero class follow directly. If x-y is in the ideal, the sum rule in both directions gives equality of their original last spectra pointwise on lambda<m; thus (5) is independent of the representative. Cuts preserve I_m, so descend linearly to the quotient and meet the spectral intersection bounds, including closure on the cut boundary. The unit has spectrum at most the origin, as before.

For the product rule, suppose Sigma_b^lambda([xy]) contains P for some 1<=b<=m. Choose P_n in the original S(xy), lambda(P_n)<b, tending to P. For each choose a contributing pair P1_n in S(x), P2_n in S(y), with sum P_n, using the old last-spectrum rule. Compact ordinary supports permit a convergent subsequence with limits P1,P2. Both lambda values are nonnegative and their sum is <b at each n. Pass to a further subsequence with a_i=floor(lambda(Pi_n)) constant integers. Then a1+a2<=b-1 and each 0<=a_i<=m-1. By (5), Pi belongs to Sigma_(a_i+1)^lambda of its factor, so its highest passed tag is <=a_i. In the origin exception the max of these two upper bounds is no larger than their sum. Thus there is a contributing quotient pair with combined tag <=b-1. Taking b to be one more than the actual highest passed tag when that tag is below m proves the product axiom; if the highest tag is m the axiom is automatic. This is the abstract compact-halfspace version of AA05's graded truncated ray model; it uses no coefficient or hereditary atom assumption.

The new last spectrum is a subset of the old closed last spectrum, which proves preservation of all original holding constraints. If a low eligibility region is open and contains no S(x_i) point with lambda<1, it is disjoint also from the closure of that set: each point has a neighborhood inside the eligibility region. All nonfinite momenta are absent from these compact spectra. This proves the low constraint. Finally if P is in the old last spectrum and lambda(P)<m, it remains in the quotient's last spectrum, as claimed. The strict inequality at the truncation level is essential.

### 4.3. Apply the tilt to the actual primary low geometry

The old held-only algebra means an algebra satisfying the source virtual axioms and all original holding constraints, without requiring the low tag-one premises. Consider an actual held-only failure of the AA19 strengthened endcap assembly at P*=(1,t) with h_Ky(P*)<=G. It is necessarily finite, with
    2-G/L0 <= t <=3+G/L0.
Assume there is such an algebra at an allowed test prime and Frobenius place, whose original finite label functions lie in the compact halfspace subalgebra
    lambda(P)=m(s-r/4)>=0.                                (6)
Fix a common l in L^circ satisfying
    l <= (9/8) inf L.                                    (7)
This last condition holds for an ordinary interval band with the source's small logarithmic trimming, e.g. L=[1,q] at sufficiently large m. It is an explicit extra condition for general regular bands: a very small first component might be entirely trimmed away. We do not assume it for every allowed disconnected band.

The only low signals of this active-only construction are the padded low inputs, all held on K_in with vertex W0(1,1), W0=B^5000. Their bands are S_i=L/m and their copy points are 10m D. For any eligible momentum in an old low signal's last spectrum the original holding constraint gives
    W0(s+r)<=G.
The common frequency condition and (7) give
    s> (inf L)/(m l) >= 8/(9m).
Consequently
    lambda(P)=m(s-r/4)
       >= (5/4)m s - mG/(4W0)
       > 10/9 - mG/(4W0) > 1                            (8)
for sufficiently large m. This is uniform across all original low lanes and replicas. We have not used the further positive reach condition V_i.P>G, so it holds in particular at every low-eligible point. The same argument applies to the conjugated reduced low value, which is an actual function of the held exact label. At the target
    lambda(P*)=m(1-t/4)
is strictly between zero and m for all sufficiently large m. Apply Theorem 2 with (6). The new quotient algebra therefore satisfies **all actual low tag-one premises at the same common l and test prime**, as well as all original holding constraints, but the original output failure persists at P*. This gives an actual countermodel whenever the stated halfspace held-only witness is available. The reduction needs no knowledge of the label functions' polynomial coefficients, no independent-coordinate assumption, and no extra noise or low signal.

This is a conditional rejection criterion for the real assembly, not merely for a surrogate. It leaves the difficult existence of a held-only witness with (6). The earlier conditional held-only rigidity result of AA06/19 guarantees held-only failures in general at positive spectral instances over Q if the cited primary results hold; it provides no compact common-halfspace support guarantee. We cannot apply the regrading to an arbitrary such failure. In particular signed momentum contributions are essential in the proof of the ideal property: if arbitrary negative lambda spectra were admitted, a product of an element supported above m with one supported below zero could return below m, and I_m need not be an ideal. Simply discarding negative spectral pieces by a cut is linear, not an algebra homomorphism, and need not preserve the finite label map. Neither the primary cut axiom nor our Frobenius theorem supplies that reduction. The ordered-orbit algebra in Section 3 lies in the chosen halfspace but has only the toy decoder, not the required exact q^M share congruence.

## 5. Current gate and next research target

Established in this campaign:
- Universal finite-target Frobenius contraction, tag multiplication away from the origin, and the infinite first-spectrum descending chain for finite-label failures when p>m.
- An explicit dependent ordered-orbit algebra satisfying every virtual axiom, giving a failure of the general decoder-intersection inference in the L=16 geometry at arbitrarily large prime characteristics, with all functions of the held tuples covered. Its four coordinate functions are not independent series generators of the type in AA19.
- A general halfspace quotient and regrading theorem, including all cut maps and the boundary/closure conditions.
- A concrete upgrade from a positive-halfspace held-only failure of the real strengthened endcap candidate to an actual failure satisfying the original padded low premises, for bands satisfying (7).

Still open: an actual feasible label map with the exact modulo alpha^M share relation in a dependent model; existence of the stipulated compact positive-halfspace held-only witness for the actual candidate; whether the universal tag test holds with low premises. The L=16 spectral/budget result of AA19 remains conditional on the earlier published spectral lemmas and gap-wall audit. No sign or universal admissibility is newly claimed here.

The next useful question is whether one can force the held-only witnesses into the tilted halfspace while preserving the finite-label algebra homomorphism, or use a dependent-orbit construction with a genuine cyclic q^M additive share relation instead of the surrogate (4). Merely finding a dependent support relation is now known to be insufficient for an actual countermodel. An alternative is to exploit the exact coprime-to-p cyclic share characters in a general tag proof, a property not present in the decoder surrogate.

## Reproduction

Run node check.mjs. The exact component checks cover finite ordered Frobenius-series approximants, the exact partition into diagonal and two ordered coefficient products, their genuine lower-boundary Frobenius defects, polynomial wedge support and rational endcap holding inequalities, the halfspace-cut power bounds and truncation/regrading arithmetic, and the tilt inequalities at the actual source scale. They are regressions for the mathematical proof, not finite implementations of the infinite virtual algebras or evaluations of H/J. No Lean compilation, primary-source certification, or paid compute.
