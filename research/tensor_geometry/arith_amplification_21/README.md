# ARITH-AMPLIFICATION-21: coprime character rigidity and faithfulness of the ordered-orbit obstruction

2026-12-14. Parent 9416790a41dd45f2dfd1c713fc298b42386e2fee (draft PR #192; push and PR offline replay CI passed).

The additive sharing relation imposes a stronger constraint than an ordinary nonlinear decoder. We prove that the ordered-orbit counterexample of AA20 cannot be upgraded to the real cyclic sharing relation by encoding its two held registers and its diagonal output, even with arbitrary nonlinear encodings. In fact its four finite-valued registers generate a faithful copy of the full finite function algebra for every p>3. A top-coefficient argument, using a pair of bilinear forms with discriminant -3, proves faithfulness rather than assuming it.

We also establish a scalar-extension theorem for the original virtual axioms, so coprime cyclic characters can be used at every allowed test prime without a splitting assumption on the residue field. This gives universal multiplicative support constraints, a cone-separation theorem, and a quantitative near-diagonal obstruction for two-register models. The actual endcap assembly does not yet meet the stronger premises of that obstruction.

## 1. Source and exact scope

Primary source: OpenAI, *The extended Riemann hypothesis for Dedekind zeta functions*, December 11 edition, pinned TeX at commit 0a7d702ba75db81ba09de7600adeefcd637588c1, blob d2783a3cb8cda729d9eec750c3a06c4036ba12ce:

https://github.com/openai/math/blob/0a7d702ba75db81ba09de7600adeefcd637588c1/preprints/The-extended-Riemann-hypothesis-for-Dedekind-zeta-functions-December-11-2026/build/main.tex

Relevant definitions are r:axioms and r:admissible (2790--2968), and the assembly sharing identity of a:outputandmask/a:integercarry. See AA18--20 for the endcap geometry, varying-circuit atomic exclusion and the explicit ordered Frobenius orbit algebra. These new algebraic deductions use only the stated virtual axioms, finite-label arithmetic and elementary finite-field algebra. They do not require the primary transfer theorem, prime-excess hypothesis or numerical evaluation of H/J. The previous positive spectral coefficient remains conditional on the published spectral lemmas. No independent certification of those lemmas is asserted.

Let k be the finite residue field of characteristic p at an allowed test place. Let E be the finite label set and A a commutative unital virtual algebra, with the specified homomorphism k^E -> A. Write S(f)=spec_m(f) and tau(f,P) for the highest passed tag, using the primary compactification and its closed addition relation. The zero algebra causes no failures and may be set aside.

In the actual active-only endcap assembly, put N0=q^M, M=m+A_active with A_active=floor(sqrt(log m)). The cyclic group G_M=O_K/(alpha^M) has order N0. Distinguish N0 from the source's full sharing precision and A_active from the virtual algebra A. At a sufficiently large allowed test prime p, p does not divide N0; no congruence p=1 mod N0 is assumed. The actual exact signals satisfy
    y=z+c+U1+U2+U3+beta_R C,
where the high-only noise c and the exact carry term beta_R C vanish modulo alpha^M. The finite output alphabet Y(g), g in G_M, is an injective integral section. Thus
    g_y=g_z+g_1+g_2+g_3 in G_M,                            (1)
where g_y=y mod alpha^M and g_j=U_j mod alpha^M, with the raw circuit value z treated likewise. Equation (1) is an identity of actual finite label functions, not an equality after reduction of the integer representatives at characteristic p.

The geometric data remain D=(1,0), G=3/4, L0=m^10, a=L0(2,-1), b=L0(-3,1), E1=D, E2=2D-a, E3=2D-b, K_y=conv{O,a,b}, U_L=conv{O,a+LD,b+LD}. AA19 chose strengthened gap walls and L=16 and established positive spectral excess A_active v Delta log q+O_K(1)+o(1) at near-linear angular cost, conditional on the published low-digit and spectral results. The universal arithmetic tag implication for that assembly is still open. This campaign does not change the construction or establish a new positive-excess family.

## 2. Scalar extension preserves the entire virtual structure

**Theorem 1.** For every finite extension k'/k, there is a virtual algebra over k' on A'=A tensor_k k', preserving the original spectra. In particular every old finite target failure persists, and the original holding and low tag premises persist for the appropriate extended finite-label functions.

Proof. Choose a k-basis e_1,...,e_d of k', with e_1=1. Write x=sum_i x_i tensor e_i and define
    spec_j'(x)=union_i spec_j(x_i).                         (2)
This definition is independent of the chosen k-basis. An invertible change of basis expresses the new coefficients as k-linear combinations of the old ones; the scalar and sum rules give inclusion of the new union in the old, and the inverse change gives equality. In particular multiplication by a nonzero k' scalar is an invertible k-linear basis transformation on the coordinates, so preserves every union.

Finite unions are closed and preserve nesting, and spec_m' is empty exactly for the zero element by uniqueness of the coefficient expansion. The unit and addition rules follow directly. In the expansion of xy, each coefficient is a k-linear combination of products x_i y_l, with the multiplication constants of k'. At any target P the highest tag of the extended x is the minimum of the highest tags of its coefficients (zero coefficients pass all tags). The combined minimum over decompositions with last spectra from the union of coefficients is a lower bound for the product-rule lower bound for each x_i y_l: its possible decompositions include every one for those particular factors, and its assigned input tags are no larger. This also holds at the exceptional origin pair, since max is nondecreasing in each input. Every coefficient product, and then each coefficient sum, passes at least this common tag. This proves the extended product axiom, including empty decompositions and compactified momenta. Apply every original cut map separately to the coefficients; their sum is the identity, they are k'-linear, and their spectra meet the required two-side intersections.

Use the natural map (k')^E=(k^E tensor_k k') -> A' on the original finite functions. A k'-valued held function is a linear combination of k-valued held functions on the same polytope; therefore its spectra meet the holding premise by the sum rule. Original conjugated reduced low values are the old scalar-extended functions, with identical spectra by (2), so the actual low constraints persist exactly. Similarly a failure of an old output persists. This proves the theorem without assuming coefficient spectra, compact ordinary support, or a specific characteristic-p series model.

For a finite abelian group G of order prime to p we may consequently pass to a finite k' containing the roots of unity of order exponent(G). The extension can depend on the fixed finite instance and p. No rate or uniform bound on its degree is needed for the virtual test: the extended algebra can also be viewed over k by restricting scalars, with the original k^E map, and all the required axioms and constraints remain valid. Thus this auxiliary field introduces no extra hypothesis on the allowed test primes.

## 3. Character support propagation and a universal separation lemma

### 3.1. Exact Fourier basis of the register algebra

For a finite-valued register g:E->G, with G finite abelian of order prime to p, choose a splitting extension as above. The characters chi:G->(k')^times form a basis of the functions on G: the orthogonality relation is obtained by summing the geometric series for each cyclic factor, and |G| is invertible in k'. Each residue indicator is
    1_{g=a}=|G|^-1 sum_chi chi(-a) chi(g).
Thus the union K(g) of last spectra of **all** functions of g is exactly the finite union of the spectra of its character functions. The analogous equality holds for each tag spectrum separately. This remains true if the map from the finite function algebra has a kernel. It is a span statement, not an assumption of statistical independence or injectivity.

By the additive relation g=g_1+...+g_t, the characters satisfy the exact multiplicative identities
    chi(g)=prod_j chi(g_j),
    chi(g_i)=chi(g) prod_{j!=i} chi(g_j)^(-1).             (3)
Each inverse is itself a character of the same register. These identities hold in the virtual algebra even when the individual exact integral share values have arbitrary carries or reduce noninjectively at the test prime. The only arithmetic premise is the genuine finite-label congruence in G, which is why (3) cannot be replaced by the AA20 toy polynomial relation.

Suppose for the moment that the register function spectra are compact in the ordinary plane. Let K_i=K(g_i), K_tot=K(g). The ordinary product-support consequence of r:axioms and (3) imply
    K_tot subseteq K_1+...+K_t,
    K_i subseteq K_tot + sum_{j!=i} K_j.                   (4)
The second inclusion uses inverse characters, whose spectra stay within the full register function set K_j. In (4), sums are ordinary Minkowski sums of sets; one may take convex hulls on both sides for a finite linear necessary test. Without compactness, the corresponding closed-graph product containment is available with the appropriate intermediate sums; the ordinary Minkowski formulas are stated only for compact supports. For finite upper or lower bounds of a fixed linear form the same inequalities follow directly from the compactified addition graph, as in AA20 Section 2.

For instance, writing h_i(ell)=sup_{P in K_i} ell(P) for a linear form ell, (4) gives both
    h_tot(ell)<=sum_i h_i(ell),
    h_i(ell)<=h_tot(ell)+sum_{j!=i}h_j(ell).
The latter is a useful reverse constraint absent from a generic nonlinear decoder. These are necessary restrictions on the full finite-register spectra; they do not say that every proposed body tuple satisfying them is realizable.

The primary assembly has t=4 with the raw value g_z as one factor. A frozen raw label contributes a constant character (spectrum at most zero). A raw value proved to have zero spectrum contributes likewise for this containment argument. All of these statements respect the *exact* cyclic group and do not count scalar residues in characteristic p as though they were digits of q^M.

### 3.2. Two-sided cone separation

**Theorem 2.** Let g=g_1+g_2 in a finite abelian group of order prime to p. Assume the full spectra of functions of g_1 and g_2 are compact subsets of ordinary closed cones C_1,C_2, respectively, and there is a linear form ell with C_1 subseteq {ell>=0}, C_2 subseteq {ell<=0}. If all functions of g have last spectra in {ell=0}, then
    K(g_1) subseteq C_1 intersect {ell=0},
    K(g_2) subseteq C_2 intersect {ell=0}.                (5)
If each of the two intersections is {0}, every function of the sum has spectrum at most {0}. In particular no such output has a nonzero finite failure, at any tag.

Proof. Fix a character. By (3), chi(g_1)=chi(g)chi(g_2)^(-1), with the first factor supported on ell=0 and the second in ell<=0. Thus its spectrum is in ell<=0, while the original local register gives ell>=0. The converse identity gives the same conclusion for g_2. Fourier expansion then proves (5) for all functions. If the two intersections are {0}, the product identity makes every character of g supported at most at zero, and Fourier expansion gives the conclusion.

The result also applies if several share registers can be grouped into two families whose combined spectra are in C_1,C_2. Indeed all character functions of each partial sum are products of local characters; additive cones preserve their support constraints. A constant raw contribution can be subtracted from g, and a raw contribution lying wholly in one family can be grouped with that family. No statement is made when a third independent family is outside these cones.

There is a quantitative variant. If every function of the output has compact spectrum in the tube |ell|<=epsilon, the same inverse identities give 0<=ell<=epsilon on K(g_1) and -epsilon<=ell<=0 on K(g_2). If a nonnegative linear form b satisfies b<=c|ell| on C_1 union C_2, then every output character and output function satisfies b<=2c epsilon by the product identity. The two constants need not be equal; one can use (c_1+c_2)epsilon. This gives a necessary spread of the complete output character algebra if its factors are on opposite sides of a narrow target tube.

An important distinction is that a tube bound on the single reduced integer output y is weaker than a tube bound on its whole function algebra. Polynomial reconstruction may enlarge the tube. If a *linear subspace* rather than a tube contains the compact last spectrum of y, all polynomials of y remain in that subspace. At a place where conjugated reduction of the finite exact output alphabet is injective, every function of the exact output can be interpolated as a polynomial of that reduction over the finite residue field (or its splitting extension). Then the subspace bound really does transfer to every character. For a fixed finite instance all sufficiently large rational test primes avoid collisions of its exact output values, by the finite list of nonzero difference norms, but the original universal test also quantifies over smaller allowed primes. The theorem with the whole function algebra as hypothesis makes no injectivity assumption.

## 4. Consequence for the AA20 dependent ordered-orbit algebra

Recall that the exact AA20 algebra uses the two-coordinate Frobenius-series ring with exponents in nonnegative Z[1/p]^2, bounded digit sums per series, truncated to [0,1]^2. Write
    x=sum_i t1^(p^i),             y0=sum_j t2^(p^j),
    ell0=sum_{i>j} t1^(p^i)t2^(p^j),
    r0=sum_{i<j} t1^(p^i)t2^(p^j),
    d0=sum_i t1^(p^i)t2^(p^i).
All are Frobenius-fixed and xy0=ell0+r0+d0 exactly. The two momentum axes are A1=(2/3,11/6), A2=(1/3,2/3). They are linearly independent. Let (u,w) denote their real coefficient coordinates, so P=u A1+w A2. All functions of (x,ell0) have last spectrum in the first wedge 0<=w<=u/p, u<=1. All functions of (y0,r0) have spectrum in the second wedge 0<=u<=w/p, w<=1. All functions of d0 have spectrum on the diagonal ray segment (u=w). These properties, including actual affine cuts on the spectra and all functions of the held tuples, were proved in AA20.

Consider *any* choice of group-valued share encodings
    g_1=f_1(x,ell0),      g_2=f_2(y0,r0)
and output encoding g=h(d0), in a finite abelian group of order coprime to p. A further constant share and constant raw contribution may be added, or more local encodings within the two families may be absorbed into them. Suppose these encodings satisfy the actual additive group relation. Theorem 2 with linear form u-w forces every output character, and hence every function of the encoded output, to have spectrum at most {0}. The only point of either wedge on u=w is zero, since p>1. In this explicit coefficient-spectrum model a function whose spectrum is at most {0} is a scalar (the axis map is injective), so a nonconstant diagonal output of the original surrogate cannot serve as a nontrivial encoded cyclic output.

More quantitatively b=u+w is nonnegative on both wedges and satisfies b<=((p+1)/(p-1))|u-w|. If the full output function algebra lies in the tube |u-w|<=epsilon, Theorem 2 gives
    u+w <= 2 (p+1)/(p-1) epsilon
for every output spectral point. To have the AA20 target P*=A1+A2, where u=w=1, one must have
    epsilon >= (p-1)/(p+1).                                (6)
At large test p this is almost unit-scale off-diagonal support. The AA20 cancellation to an exact diagonal, or to a vanishing tube for every output function, cannot be retained while implementing the cyclic share law using those two held wedges.

This resolves a natural upgrade of that surrogate negatively. It does not prove the actual noisy assembly admissible: the third share and varying raw circuit can have other support geometry, and the actual held output is on K_y rather than an assumed diagonal. The high noise is held on U_L, but all output characters need not be held there. The next section gives an independent stronger verification that one cannot circumvent the obstruction by pretending the original four toy variables range over a proper subset of their finite labels.

## 5. Faithfulness of the four ordered-orbit coordinates

**Theorem 3.** For every prime p>3 and every finite extension k/F_p, the homomorphism
    k^(F_p^4) -> A_orbit
sending the four coordinate functions to x,y0,ell0,r0 of Section 4 is injective. Here A_orbit is the exact infinite-series algebra truncated to [0,1]^2, not a finite Frobenius approximant.

### 5.1. A distinguished top coefficient

Use any three distinct ordered negative powers p^-3,p^-2,p^-1. Let
    r_*=(p-1)(p^-3+p^-2+p^-1)=1-p^-3.
This exponent is retained. Its base-p digit sum is 3(p-1). Consider the coefficient at the exponent pair (r_*,r_*) of a reduced monomial x^a y0^b ell0^c r0^d with 0<=a,b,c,d<=p-1. Its first-coordinate exponent is a sum of a+c+d powers of p, and its second is a sum of b+c+d powers. Each count is at most 3(p-1). Any carry decreases the digit sum by p-1. Hence a contribution at (r_*,r_*) requires equality of both counts with 3(p-1), no carries, and exactly p-1 occurrences of each of the three chosen powers in each coordinate. It follows that a=b=c=d=p-1. The coefficient of this unique top reduced monomial can be computed in the finite truncated polynomial ring
    B_p=k[X1,X2,X3,Y1,Y2,Y3]/(X_i^p,Y_i^p),
by the substitutions
    X=X1+X2+X3,       Y=Y1+Y2+Y3,
    L=sum_{i>j} Xi Yj,    R'=sum_{i<j} Xi Yj .
The coefficient of prod_i (Xi Yi)^(p-1) in (X Y L R')^(p-1) is precisely the distinguished coefficient in the infinite series. Indeed absence of carries forces the selected power multiset, so only these three levels can contribute, with the same order constraints and multinomial coefficients. This coefficient computation does not approximate Frobenius or discard an uncontrolled boundary term. It uses an exact necessary digit-count condition at one retained exponent.

### 5.2. Nonvanishing via a pair of bilinear forms

The linear change of variables from X1,X2,X3 to X1,X2,X (and similarly for Y) is an automorphism of B_p, because in characteristic p all these linear forms have pth power zero and the change is invertible. Its top homogeneous component of degree 6(p-1) is one-dimensional. It is enough to prove that (X Y L R')^(p-1) is nonzero there. In the product with X^(p-1)Y^(p-1) we may set X=Y=0 in L and R', since any further factor X or Y vanishes. Then X3=-X1-X2, Y3=-Y1-Y2, so the two forms become
    L'=-X1 Y1-(X1+X2) Y2,
    R''=-(X1+X2) Y1-X2 Y2.
It suffices that the coefficient of X1^(p-1) X2^(p-1) Y1^(p-1) Y2^(p-1) in (L' R'')^(p-1) is nonzero in k.

Compute that coefficient by summing (L'R'')^(p-1) over all four variables in F_p. Since the polynomial is homogeneous of total degree 4(p-1), the only monomial with nonzero sum is the indicated one: each of the four variable exponents must be a positive multiple of p-1, and their sum fixes each to p-1. The power sums give (-1)^4=1. The sum also counts modulo p the pairs (X_vec,Y_vec) for which both forms are nonzero. For X_vec=0 the count is zero. For nonzero X_vec the two linear forms in Y_vec are nonzero, since both coefficient matrices are invertible. If they are independent, the number of Y_vec with both nonzero is (p-1)^2, congruent to one. If they are dependent, the number is p(p-1), congruent to zero. Their determinant is
    -(X1^2+X1 X2+X2^2).
For p>3 this binary quadratic has either zero or two projective roots over F_p; the discriminant -3 is nonzero and the point at infinity is not a root. Let kappa be that number. The count of independent nonzero X_vec is p^2-1-kappa(p-1), congruent to kappa-1, which is either -1 or +1 and hence nonzero. This proves the top coefficient is nonzero. Equivalently the four-variable coefficient is sum_{j=0}^{p-1} binom(p-1,j)^2 binom(2j,j) modulo p, with the same nonzero value. We make no faithfulness claim from this calculation for p=2 or p=3.

### 5.3. Every point indicator survives

For any tuple a in F_p^4 its indicator in the reduced polynomial basis is the product of the four factors 1-(X_i-a_i)^(p-1) (with X_i here the four finite coordinates, not the six temporary variables of Section 5.1). The coefficient of the top reduced monomial of all four variables to power p-1 is (-1)^4=1. Every other reduced monomial has zero coefficient at (r_*,r_*) in the ordered series, by the digit-count argument. Thus the image of every point indicator has the same nonzero distinguished coefficient. No point indicator vanishes. A nonzero kernel element would, upon multiplication by a suitable point indicator, give a nonzero scalar multiple of that indicator in the kernel. This is impossible. Faithfulness follows over k as well as F_p.

This proof uses the real infinite orbit algebra with accumulating exponents, exact characteristic-p coefficient operations, and a single protected coefficient. The finite regressions below test the auxiliary truncated polynomial computation rather than purporting to certify exact Frobenius-fixed series using finite approximants.

## 6. An exact finite-label no-go for the original decoder

Faithfulness has a direct group-theoretic consequence, even without the spectral cone argument. Suppose functions
    f_1:F_p^2 -> G, f_2:F_p^2 -> G, h:F_p -> G
satisfy, in the faithful finite function algebra via the corresponding residue indicators,
    h(x y0-ell0-r0)=f_1(x,ell0)+f_2(y0,r0)+g_const,         (7)
for a finite abelian group G of order coprime to p. Then all three functions are constant.

Indeed faithfulness implies the relation of finite labels must hold on the entire F_p^4, not merely an unspecified subset. One way to check this is to compose with every character, extend the field as in Theorem 1, and use separation of group elements by characters: a nonzero discrepancy on any tuple would survive its point indicator. Set x=y0=0, and compare ell0=0 with ell0=1 while allowing r0 to range freely. Then
    h(t-1)-h(t)=f_1(0,1)-f_1(0,0)
for every t in F_p. Summing this finite difference over the cyclic period p yields p times the constant difference equal to zero in G. Multiplication by p is an automorphism of G, so that difference is zero. Thus h is constant. Returning to (7) and varying the two local tuples independently proves f_1,f_2 constant. A constant third share can be absorbed into g_const. The same conclusion holds if additional share encodings are functions of the two local tuples and are merged into f_1,f_2.

In particular the specific AA20 function d0=x y0-ell0-r0 cannot be nontrivially embedded by relabeling into the genuine additive sharing group of order q^M at a large allowed p. This conclusion now rests on a faithful label algebra and the coprime finite group law, rather than on an assumption that the toy map realizes every label or a support intersection for a generic decoder.

It leaves other dependent algebras and different label maps open. An actual countermodel could use more than the two wedge families, encode the true output in a function not confined to the diagonal, allow varying original circuit registers, or exploit interactions that are not described by these four Frobenius-fixed series. The actual endcap has exact noise and carry constraints in addition to the residue relation, none of which are supplied by the surrogate.

## 7. Gate, limitations and next research target

PASS:
- Scalar extension of the full virtual axioms with original spectra unchanged; all coprime cyclic characters available without imposing a new congruence on test primes.
- Exact Fourier span and character factor/inverse support constraints for the genuine additive residue relation.
- Two-family cone separation and quantitative tube obstruction, yielding a no-go for retaining the AA20 diagonal output with a genuine coprime group encoding.
- Faithfulness of the four ordered-orbit coordinate functions for every p>3 by the protected no-carry top coefficient and bilinear-form count.
- Independent finite-label obstruction to upgrading the original ordered decoder via any nonconstant two-register cyclic encodings.

OPEN: universal tag admissibility of the actual strengthened L=16 endcap; a dependent virtual algebra with a feasible exact label map satisfying its true share and high-noise identities; a proof of the common-halfspace hypothesis needed for AA20 regrading. The new character inclusions (4) are necessary constraints only. They do not imply the hereditary support allocation of AA19 for general algebras, nor an intersection bound for the single exact integer output and the high-noise support. The actual output character algebra is not known to be confined to the diagonal or a narrow tube. No new claim is made on the original nonlinear spectral sign or on the independent validity of the published spectral proof.

Next: incorporate the third share and the exact carry/noise relation into character support propagation, using (1), (3) and the linear exact identity together. The protected coefficient argument now excludes the simplest ordered-orbit route to a genuine cyclic label map, and (6) identifies the amount of full output-function support that any two-family replacement would have to admit. A more general proof must exploit the actual low premises and the finite-label identities without assuming that all output characters inherit the noise holding polytope.

## Reproduction

Run node check.mjs. The component checks verify Fourier orthogonality, character inversion and exact cyclic addition over several finite prime and quadratic extension fields; direct truncated-polynomial top coefficients and their bilinear-form counts; the no-carry exponent budget and indicator top coefficients; finite-label coprime cyclic difference constraints; and exact wedge/tube bounds on rational grids. They do not approximate the infinite-series homomorphism as a finite discrete-spectrum virtual algebra or evaluate general H/J. No Lean compilation, independent primary-source certification, or paid compute.
