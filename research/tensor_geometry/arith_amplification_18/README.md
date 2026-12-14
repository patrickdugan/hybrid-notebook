# ARITH-AMPLIFICATION-18: endcap clipping and a complete frozen-circuit Boolean-cube criterion

2026-12-14. Parent d969d77b93e607765459c929de39c24e2b547f07 (draft PR #182; push and pull-request offline replay CI passed).

The shaped-noise question now has a sharp answer for the entire independent-idempotent Boolean-cube witness class with the original circuit frozen, not only the two-bit examples of AA17. A three-share linear feasibility test is necessary and sufficient for a countermodel in that class. It allows arbitrary finite numbers of bits, arbitrary functions of the bits at the share sites, arbitrary signed momentum rays and noninjective momentum maps. For inward-shifted endpoint walls, its exact threshold is an endpoint shift of 10 horizontal units. Above that threshold the clipped high-mask cost is o(1) per lane, so the spectral excess grows while none of these frozen-circuit cube algebras can reject the construction. The actual universal tag implication is still open: ruling out a class of countermodels is not proving admissibility.

## 1. Source and scope

OpenAI, *The extended Riemann hypothesis for Dedekind zeta functions*, December 11 edition, primary TeX inspected at commit 0a7d702ba75db81ba09de7600adeefcd637588c1, blob d2783a3cb8cda729d9eec750c3a06c4036ba12ce:

https://github.com/openai/math/blob/0a7d702ba75db81ba09de7600adeefcd637588c1/preprints/The-extended-Riemann-hypothesis-for-Dedekind-zeta-functions-December-11-2026/build/main.tex

Relevant source definitions and lemmas: r:axioms, r:admissible and the formal-series example (2790--2968); t:read and t:baseline; a:balanced; a:chosenprofile, a:outputandmask, a:integercarry and a:admitassembly; a:triangular, a:estimate; the low correction theorem in t:prop. We use the actual strict support threshold G=3/4 in the manuscript, and its compactified momentum space. The spectral conclusions use the published finite-read and digit lemmas through the exact clipping comparison in AA17; they do not independently establish these source lemmas. The virtual-algebra arguments below use the source axioms directly. No general H/J numerical evaluation or Lean verification.

As in AA09--17, retain only A=floor(sqrt(log m)) active original low-digit circuits j=m,...,m+A-1. Put M=m+A, G_k=O_K/(alpha^k), of order q^k for the fixed split prime q. Let beta_k be the balanced ideal generators and rep_k the corresponding fixed representatives. Their exact aggregate is z=sum_j z_j. The output y has exact alphabet Y(g) indexed injectively by g in G_M, using the two independent representative blocks of the primary assembly. It has width O_K(q^(M/d)) in every embedding. All original integer split boxes and controller labels are unchanged.

Let L0=m^10, D=(1,0), P=(s,r), s_+=max(s,0), a=L0(2,-1), b=L0(-3,1). The original output holding set is K_y=conv{O,a,b}, and the three share endpoints are
    E1=D,    E2=2D-a,    E3=2D-b.
Write F=min_i (E_i.P)_+, the original nonnegative homogeneous read profile. In the closed positive aperture Omega={s>0, 2<=r/s<=3}, h_Ky=0 and F=s. Its angular mass is
    Delta=(3/sqrt(10)-2/sqrt(5))/2,
with I_F=integral F dmu=Delta+O(m^-10), where dmu is half arc measure and integral s_+ dmu=1.

Add the high-only independent noise of AA17:
    c=beta_M u,    u uniform on rep_(R-M),
held on a polytope U containing O, and replace z by z+c. The actual three shares U_i are independent decompositions of y-z-c modulo alpha^R, with their exact representatives retained on [O,E_i]. The exact carry C=(y-z-c-sum_i U_i)/beta_R is held on [O,D]. We assume the width slack of AA17: choose R sufficiently large that the bounded nonnoise z, Y(g), and sums of at most three balanced M-scale increments fit strictly inside the appropriate R-scale representative box, and the bounded integral quotients by beta_M used in the witness fit in rep_(R-M). This is achieved at R=O_K(m log^2 m), or at the larger original precision N, for sufficiently large m. The extra high noise has embedding sizes O_K(q^(R/d)), so the complete exact carry still has uniformly bounded alphabet. No new low signals are introduced, and C_ang/n=O(A m^(1+xi)) for the original angular budget C_ang.

The high-only noise leaves the prefix p_z=z mod alpha^M unchanged and shifts the high quotient Z=(z-rep_M(z))/beta_M mod alpha^(R-M) by the independent uniform u. By AA17's exact extra-share comparison, the modified surplus satisfies
    n e_v(T_U)=Jnt_J(Z on g,p_z on vF|X_*)-R_H(Z;g|X_H)
                          -d_birth+O_K(n)+o(n),              (1)
    g=min(F,h_U).
Here X_H is the original active product circuit, X_* includes its prescribed pad residues, d_birth=H(X_H)+B_low-J(X_*)=o(n), and all read increments have their common baselines subtracted. The bounded-carry error and original aperture collar are included in (1). In the unconditioned original residue context, the primary digit and triangular estimates give, for fixed v>0,
    R_J(p_z;vF|X_*)=n A v Delta log q+o(n).                   (2)
We do not assume any analogous lower bound after a nontrivial high read.

## 2. Exact criterion for arbitrary independent-idempotent cube witnesses

### 2.1. Define the witness class precisely

A frozen-circuit witness selects an arbitrary map from the b-bit cube {0,1}^b to feasible complete labels of the noisy assembly, for any finite b>=1, keeping **all** original circuit labels fixed (including every seed, controller, fresh split box and prescribed low signal). Output labels, noise, shares and carry can be arbitrary functions of the bits, subject only to their actual finite alphabets and exact assembly identities. The selected labels need not be distinct. Other lanes can be fixed or vary; the argument concerns one output lane whose tag fails.

Use the independent-idempotent algebra from AA17 in b formal series coordinates. In characteristic p the coefficient supports have nonnegative exponents in Z[1/p]^b with bounded base-p digit sum in each coordinate, and we quotient by the ideal outside [0,p-1]^b. For each coordinate,
    z_i=sum_{k in Z} t_i^(p^k),    eta_i=z_i^(p-1).
Each eta_i is idempotent, has zero constant coefficient, coefficient one at exponent p-1, and nonzero coefficients at exponents (p-1)p^-k tending to zero. The last statement follows by taking the p-1 summands all equal to p^-k (or by Frobenius rescaling the top coefficient). Coefficientwise products are finite by bounded reverse carries in each coordinate; Frobenius acts termwise. The proof of the ring identities and virtual-algebra axioms is exactly the coordinatewise extension of AA17 Section 5.2.

Map a retained exponent vector r to sum_i [r_i/(p-1)] P_i, where each P_i is an arbitrary finite real two-dimensional momentum (negative horizontal coordinates allowed). Take the last spectrum, and for the explicit countermodels all m spectra, to be the closure of images of the nonzero coefficients. The support of any element lies in a compact finite parallelepiped in the plane. Affine cuts split coefficients on their image sides; the product rule follows by selecting a contributing pair of retained coefficients, then compactness. The mapping need not be injective: distinct exponents are not canceled merely because they have the same image. The selected label map induces the unital homomorphism by Boolean interpolation using the orthogonal evaluation idempotents.

For the necessity argument below it is enough that spec_m is this coefficient-support closure; the low premises are constant on the cube and lower-tag spectra play no role. The argument also works with any bounded coordinatewise downward-closed retained exponent region (quotient by its upward complement) for which the indicated idempotents and support definition are used. We prove sufficiency with the closed box above. This is a specified class of virtual algebras, not an assertion that the primary axioms force all algebras or all maps from the label functions to have this form.

### 2.2. Hereditary subset-support lemma

Every k-valued function of the selected labels has a unique multilinear Boolean polynomial expansion
    f(i_1,...,i_b)=sum_{S subseteq [b]} a_S prod_{i in S} i_i.
Substituting eta_i gives its algebra image. Different monomial subsets have disjoint formal exponent patterns: for every surviving exponent of prod_{i in S} eta_i, its positive coordinates are exactly S, since eta_i has zero constant coefficient. Therefore the coefficient support of f is the disjoint union of the supports of its nonzero monomial terms; passing to momentum images and closures cannot remove a formal coefficient.

Suppose a nonempty S has a_S!=0 and a target P* lies in the support closure of that monomial. By passing to a convergent subsequence of its retained normalized exponent vectors, write
    P*=sum_{i in S} Q_i,    Q_i=t_i P_i,    0<=t_i<=1.
For every T subseteq S the partial sum sum_{i in T} Q_i also lies in the **same monomial's** support closure. To see this, in a sequence of retained exponent vectors replace each coordinate in S outside T by a nonzero eta_i exponent approaching zero and no larger than its previous coordinate. The product coefficient is still nonzero; downward closure preserves retention. The resulting momentum tends to the desired partial sum. The argument also works for t_i=0, signed P_i and coincidences in the momentum map.

Furthermore, if another Boolean monomial with subset T subseteq S has a nonzero coefficient in any function, its spectrum contains every partial sum of the Q_i for i in T. Use the projected exponent vectors on the axes in T (other coordinates zero) and, if necessary, the same replacements tending to zero. This is the hereditary support property specific to independent-idempotent coefficient models. The source's general cut/product axioms give no such converse for arbitrary products.

### 2.3. Three-share linear feasibility is necessary

Fix a finite target P*=(1,t) with h_Ky(P*)<=G. (Otherwise the output holding premise itself passes tag m.) At these targets
    E1.P*=1,   E2.P*>=2-G,   E3.P*>=2-G,
all strictly above G. The carry, held at D, passes too. If r is infinite with s=1 in the compactification, the two opposite vertical vertices of K_y give infinite support, so such targets cannot fail.

**Theorem 1 (necessity).** If any frozen-circuit witness of Section 2.1 fails tag m for the output at P*, there are three finite vectors Q1,Q2,Q3 with
    Q1+Q2+Q3=P*,
    E_j.Qj<=G                         (j=1,2,3),
    h_Ky(sum_{j in I} Qj)<=G,
    h_U(sum_{j in I} Qj)<=G             (I subseteq {1,2,3}).      (LP)

No positivity constraints on these vectors are needed. For fixed U and P*, (LP) is an ordinary finite system of linear inequalities: replace each support bound by an inequality for every vertex of its holding set. It is valid even if many independent bits, nonlinear share functions, or cancellation between signed momentum vectors are used.

Proof. Work at a test prime and Frobenius place used by the putative witness, conjugating and reducing exact integral signals in the specified way. Since y fails at P*, some nonempty Boolean monomial subset S of its image has a nonzero coefficient and support closure containing P*. The same subset coefficient of each share and the carry must be zero: otherwise that monomial's support contains P*, contrary to its held-function constraint at E_j or D. The original z is constant on the selected labels. The exact sum identity y=z+c+sum_i U_i+beta_R C, after conjugation and reduction, therefore gives the identical nonzero subset coefficient in the noise c. (It also suffices that their coefficients are equal at this monomial; no generic lower product-spectrum bound is used.) By the hereditary lemma, the output and the noise holding constraints apply at every partial sum of the Q_i, i in S, associated with this monomial.

Independently, since c and beta_R C are multiples of alpha^M and the circuit value z is fixed, the exact output is determined by the three **exact share registers**: its residue modulo alpha^M equals z+sum_i U_i, and the output alphabet is the injective section Y. Thus the function h(y) reduced in k can be written on the cube as a finite sum over share tuples of products of three indicator functions, one per share, multiplied by k-valued coefficients. This uses an ordinary identity of finite label functions, not polynomial division at the test prime. Each indicator is held at its own E_j and at O. Expand those indicators in the Boolean monomial basis, with i_i^2=i_i. The nonzero coefficient for S implies that at least one product of indicator monomials has subsets T1,T2,T3 with union S and nonzero contributing coefficients. No subset in this product contains an index outside S. Assign each bit of S to one of the T_j containing it, obtaining disjoint subsets S_j partitioning S. Put Qj=sum_{i in S_j} Q_i, with empty sums zero. The hereditary lemma applied to that nonzero indicator monomial gives E_j.Qj<=G. All subset sums of these three vectors are partial sums of the original S, and therefore satisfy the output and noise holding bounds already established. Their total is P*. This proves (LP), without placing any bound on b.

If the original cube has at most two bits, at most two of these three assigned subsets can be nonempty; in that case at most two Qj are nonzero. If some rays or limiting coordinates are zero this only decreases the number of nonzero vectors.

### 2.4. Three-share linear feasibility is sufficient for a frozen-circuit witness

**Theorem 2 (sufficiency).** Under the stated width slack and fixed regular data with arbitrarily large allowed primes in the Frobenius class, every solution of (LP) for a finite P* as above produces an actual countermodel of Section 2.1 using three bits. If one Qj=0 because only two share directions are needed, a two-bit construction with the other share fixed suffices whenever that two-share feasibility system holds. Together the theorems characterize rejection by this witness class exactly.

Proof. Let d be any generator of the nontrivial finite cyclic group G_M. The section Y:G_M->O_K is nonconstant. For every integer k>=1 the kth forward difference in direction d is not identically zero. Indeed if Delta_d^k Y=0, repeated differences along the cyclic orbit give a polynomial sequence of degree at most k-1 over the characteristic-zero field K. Its finite period forces it to be constant. Alternatively the first nonzero highest difference would be a nonzero constant and could not have zero period sum in characteristic zero. Thus choose g0 such that the third difference is nonzero. Choose a balanced integral lift delta_d of d, and for i=(i1,i2,i3) in {0,1}^3 put
    y_i=Y(g0+(i1+i2+i3)d),
    c_i=y_i-Y(g0)-(i1+i2+i3)delta_d.
Then c_i is an exact multiple of beta_M, and c_i/beta_M has bounded embeddings and bounded integral-basis coordinates independently of m. The width slack makes these valid independent high-noise values. Freeze the original z and choose
    U1=Y(g0)-z+i1 delta_d,
    U2=i2 delta_d,
    U3=i3 delta_d,    C=0.
All are allowed R-scale representatives by slack; the exact share identity holds. These are eight actual feasible labels. Choose an allowed test prime where the conjugated nonzero third difference does not vanish; only finitely many primes divide its norm, so such a prime exists in the prescribed class. With the two-bit case use the second difference, putting its bits at the two chosen share sites and putting the constant offset at the unused site (or at one used site).

Use the independent-idempotent algebra with rays Q1,Q2,Q3. Each share site's functions of its single bit have spectrum in [0,Qj]; the full output and noise functions have spectra in the parallelepiped of all three rays. (LP) bounds support at all eight corners, and convexity bounds it on the entire parallelepiped. Other original labels, the carry and the low signals are constant. This checks all initial holding-function premises, including arbitrary local functions of the full exact indices and coincident fixed circuit registers; redundant copies on a share segment give no new bound. At O the support functional is zero. The low premises hold because the original low signals are constant. The mixed third-difference coefficient of h(y) is nonzero, and its top formal coefficient with all three exponents p-1 maps to P*. Hence the output fails tag m. All axioms follow from the explicit series construction. The two-bit proof is the identical argument with two axes.

This sufficiency uses ordinary high-only noise with the full representative alphabet and the original unconstrained exact share tuples. It would not automatically apply to a restricted noise alphabet or a different sharing protocol. The necessity theorem uses only the exact assembly identity, injective output section, frozen nonnoise labels and the specified cube-spectrum property.

## 3. Shifted endcaps: a sharp threshold for the whole witness class

Define a one-parameter family, with L>=0,
    U_L=conv{O, a+L D, b+L D},
    h_U(P)=max(0, (2L0+L)s-L0 r, (-3L0+L)s+L0 r).
This moves both endpoints of K_y to the right by L while leaving the origin fixed. It has QP geometry, and a high-noise label on U_L does not create a new low input. Distinguish the fixed shift L from the source's regular frequency band. For all t in the interior interval [2+L/L0,3-L/L0], h_U(1,t)=0, provided L0>=2L.

A useful exact identity is
    E2+(a+L D)=(L+2)D,
    E3+(b+L D)=(L+2)D.
If (LP) is feasible, apply the single-subset noise bound to Q2 and Q3 and add the corresponding share inequalities. This gives
    s(Q1)<=G,
    (L+2)s(Q2)<=2G,   (L+2)s(Q3)<=2G,
    1<=G+4G/(L+2).                                    (3)
This argument does not use the sign or slope of any Qj, nor the output support bounds. With G=3/4 it forces L<=10. Consequently **for L>10 no frozen-circuit witness in the entire class of Section 2.1 can reject this construction at any s=1 target**. This includes arbitrary signed rays and any finite number of independent idempotents. All compactified infinite-vertical targets pass from K_y as above.

The bound is attained. At L=10, L0>=20, choose the central target P*=(1,5/2) and
    Q1=(3/4,15/8),
    Q2=(1/8,1/4+1/(2L0)),
    Q3=(1/8,3/8-1/(2L0)).
Their sum is P*. All lie in the closed positive aperture cone, so h_Ky vanishes on every subset sum. The three share evaluations are exactly G. For the first vertex a+10D, the evaluation at Q1 is 15/2-3L0/8<=0, at Q2 it is 3/4, and at Q3 it is 7/4-L0/8<=0. The second vertex b+10D has the symmetric evaluations. Thus on any subset sum both vertex evaluations are <=G. All inequalities in (LP) hold, including equality cases. For 0<=L<10, every ray has positive horizontal coordinate so reducing L preserves these upper bounds. Theorem 2 produces a three-bit countermodel for every 0<=L<=10.

**Sharp class threshold.** For L0>=20 with the stated width slack, the endcap family U_L is rejected by some frozen-circuit independent-idempotent cube witness if and only if 0<=L<=10. This is not a universal arithmetic admissibility threshold; it describes exactly the stated witness class.

### Comparison with the previous four-label search

If there are at most two bits, Theorem 1 yields at most two nonzero Qj. For L>4, each of the possible pair sums of the individual horizontal bounds in (3) is strictly below one. Thus no two-bit frozen-circuit cube can reject. At L=4 use
    Q1=(3/4,2-1/(4L0)),
    Q2=(1/4,1/2+1/(4L0)),
    Q3=0.
The two share evaluations are G and all nonzero rays lie inside the aperture. For a+4D, the Q2 evaluation is G while the Q1 evaluation is negative for L0>=20; for b+4D both evaluations are nonpositive. Hence the two-share system holds at L=4, and for smaller nonnegative L. Theorem 2 with two bits yields the exact two-bit threshold L<=4. In particular the new three-ray criterion closes the whole interval 4<L<=10 that is invisible to the two-bit search, and resolves whether any larger independent cube with the circuit frozen can extend that interval: it cannot.

The general LP supplies a rejection solver for other polytopes as well. The sharp endcap result uses a special pairwise sum identity; one need not discretize slopes or bound the number of idempotents to obtain it.

## 4. Positive spectral candidate at a geometry beyond all these witnesses

Take L=16, fixed, and L0=m^10>=32. Use the original active-only low circuits, the same independent high-only uniform noise and unchanged output/share/carry geometry. By the holding of the noise on U_16, the exact clipped high-read profile is g=min(F,h_U). For s>0, F is supported at slopes in [2-2/L0,3+2/L0], while h_U vanishes on [2+16/L0,3-16/L0]. Thus g is supported only in two intervals of total length <=2(L+2)/L0. Since 0<=g<=s on the positive half-plane, the slope density for s dmu is 1/[2(1+t^2)^(3/2)], which is <=1/2. Therefore
    integral g dmu <= (L+2)/L0=18/m^10.                 (4)

This is much stronger than the shallow uniform-depth comparison in AA17. No estimate of the actual high-quotient alphabet or of its conditional nonlinear leakage is required: the universal t:read upper bound alone suffices. The high read in either field, including after a prefix read, costs at most n(R-M) log q integral g. By (1), (2), and nonnegativity of every subsequent unrestricted normalized read,
    | e_v(T_U) - A v Delta log q |
          <= (R-M) log q integral g + O_K(1)+o(1)
          = O_K(1)+o(1),                                (5)
with R=O_K(m log^2 m), fixed v and fixed K,q. (The signed difference of two increments each in [0,capacity] is bounded by that capacity.) The same conclusion holds for the original larger precision N=m^(1+2xi) since the source xi is small. In particular the **spectral** excess grows as A v Delta log q; at v=1/100 its leading coefficient per A log q is 0.000271280535... .

The low-signal budget remains O(A m^(1+xi)) per lane, the output height is unchanged, the exact carry stays bounded, and all other size/holding hypotheses of the arithmetic challenge continue to hold. The geometry now evades every frozen-circuit independent-idempotent cube countermodel, by (3). This is a concrete narrowed candidate with an established positive spectral coefficient. We have **not proved the original universal tag implication**, which quantifies over arbitrary virtual spectral algebras and arbitrary label maps, including changes to the original filtered circuit labels. In particular, the elementary holding proof of AA17 is unavailable throughout the interior, where h_U=0. One cannot call this an admissible subquadratic growing-excess family.

## 5. What a general tag proof would need to add

The proof of (LP) necessity uses two facts that must be kept distinct:
1. With original circuit labels frozen, the output is a function of the exact share tuple alone, since the noise and carry are multiples of alpha^M. This is an actual finite-label identity, independent of the chosen virtual algebra.
2. A nonzero mixed monomial of that function in an independent-axis coefficient algebra forces **hereditary** support at its partial coordinate sums. In particular the original nonzero noise monomial bounds every component assigned to any share by h_U<=G. This is not a general consequence of the source axioms: the product rule controls a product's spectrum from above, and a cut acts linearly, not multiplicatively. It does not assert that each summand in some factorization of a spectral point lies within the product's holding support.

For comparison a genuinely sufficient statement in any virtual algebra, restricted to frozen original labels, would be that every nonzero output target admits a splitting P*=Q1+Q2+Q3 with Qj in a last spectrum of a share indicator, and h_U(Qj)<=G for j=2,3. Then the same pairwise linear inequality (3) would rule out all targets for L>10. The source product rule gives the first splitting when an output is expanded into products of indicators; it does not give the second holding intersection for those factor momenta. Even that sufficient statement only addresses frozen labels. With varying original labels the output also depends on the tagged z, and taking a nonlinear function of its residue need not preserve its known tag at s=1. Those are distinct remaining obstructions.

This explicitly separates three possible next directions: derive a hereditary/intersection principle from the full virtual axioms, find a non-coordinate virtual algebra defeating it, or allow graded witnesses that vary actual circuit labels while satisfying their low tag premises. The positive spectral gate is already resolved for this shaped family, so further analysis can focus on its actual arithmetic test rather than on numerical estimation of H/J.

## 6. Verification and reproduction

PASS: exact necessity and sufficiency of the three-share LP for the defined frozen-circuit independent-idempotent witness class; arbitrary finite bits and nonlinear label assignments within that class; sharp L=4 two-bit and L=10 arbitrary-bit endcap thresholds; high-profile integral bound and leading positive spectral excess for fixed L=16; all original low data and exact carry/width bounds retained.

OPEN: actual universal tag admissibility of U_16 (and the L>10 class); a converse from the general virtual algebra axioms to the hereditary support criterion; varying-circuit graded witnesses; the sign of the original unmodified active-only assembly. The result does not prove a universal amplification barrier or a positive admissible subquadratic family.

Run node check.mjs. Exact finite regressions verify the Boolean-support union argument on exhaustive small cubes, including nonlinear shared-register maps; third forward differences of finite integral sections and corresponding eight-label exact high-noise/share feasibility; quadratic split-prime representative arithmetic; rational geometry of the sharp two- and three-bit witnesses and horizontal feasibility obstruction for signed momenta; and the clipped profile support bound. These are regression checks of the analytic deductions, not an enumeration of arbitrary virtual algebras, a numerical H/J evaluation, or independent certification of the published primary lemmas. No GPU/QPU/Colab or paid compute used.
