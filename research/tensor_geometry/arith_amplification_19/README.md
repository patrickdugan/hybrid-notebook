# ARITH-AMPLIFICATION-19: varying-circuit decoder rigidity and independent-coordinate witness incompleteness

2026-12-14. Parent ced6806b57d7a05fdb8d758134c166f5cf1730ae (draft PR #184; push and pull-request offline replay CI passed).

We remove the frozen-circuit hypothesis from the AA18 exclusion, for a low-digit variant with slightly longer gap walls. The actual original pad, data, permutation and every fresh split label may now vary in the countermodel. We also extend the exclusion from Boolean idempotents to independent full F_p-valued Frobenius-series coordinates, with arbitrary finite numbers of coordinates and arbitrary nonlinear maps into the feasible assembly labels. The proof uses a different exact decoder of the whole raw circuit in each angular cell; it never treats an indicator of a tagged value as itself tagged. The required change of gap-wall exponent, 210 to 270, preserves the explicit low-digit proof error budget. With L=16 the positive endcap spectral construction survives. The general virtual-algebra tag implication is still open. In fact the earlier held-only rigidity result, conditional on the published transfer/extraction lemmas, implies the existence of countermodels outside this enlarged coordinate class when low premises are omitted over Q.

## 1. Pinned primary sources and scope

OpenAI, *The extended Riemann hypothesis for Dedekind zeta functions*, December 11 edition, primary TeX at commit 0a7d702ba75db81ba09de7600adeefcd637588c1, blob d2783a3cb8cda729d9eec750c3a06c4036ba12ce:

https://github.com/openai/math/blob/0a7d702ba75db81ba09de7600adeefcd637588c1/preprints/The-extended-Riemann-hypothesis-for-Dedekind-zeta-functions-December-11-2026/build/main.tex

Relevant parts inspected: the normalized excess, size bounds, virtual axioms and strict holding/low premises (r:normalized, r:budget, r:axioms, r:admissible, lines 2666--2968); the exact split and fan tree (a:split, a:fan, 7590--7770); low circuit parameters and gates (t:params, t:gates, 8768--8963); t:born's counts and birth error estimate (8960--9063); propagation, correction, probe saturation and localization (t:pin, t:prop, t:transfer, t:jointcone, 9086--9976). For the conditional countermodel-existence deduction in Section 6 we use the previously documented fixed-instance held-only theorem of AA06 Section 4, itself conditional on the published transfer/activation/extraction lemmas. The source proofs were not independently certified or formalized in Lean.

The new exclusion lemmas are direct consequences of the holding premises for the explicitly specified coefficient-spectrum models, plus exact finite-label identities. They do not use the source's arithmetic prime-excess theorem. The positive spectral estimate uses the cited source finite-read and digit proof, with the parameter audit in Section 3, and the exact clipping ledger of AA17--18. No general H/J spectral evaluation is attempted.

Use the same notation as AA18: m=q^u, A=floor(sqrt(log m)), M=m+A, fixed split principal digit place (alpha) in a fixed number field K of degree d, G_k=O_K/(alpha^k) of size q^k. Retain A independent copies of the first-block low circuit with tagged positions j=m,...,M-1 and exact sum z. Use the same low accuracy parameter R_digit=m^100 and common B=R_digit^C0, C0>=1, for these copies. In all width and lane estimates R instead denotes the assembly precision, not R_digit.

The output y is the injective finite integral section Y(g) of G_M from the original two representative blocks. Use D=(1,0), G=3/4, L0=m^10, a=L0(2,-1), b=L0(-3,1), K_y=conv{O,a,b}. The three exact shares U_j are held on [O,E_j], E1=D, E2=2D-a, E3=2D-b; the exact carry C is held at D. Add independent high-only noise c=beta_M u with u uniform on the balanced representative set of G_(R-M), held on
    U_L=conv{O,a+LD,b+LD}.
The assembly has y=z+c+sum_j U_j+beta_R C exactly. Choose R=O_K(m log^2 m) with sufficient slack as in AA17--18, so exact carries have uniformly bounded alphabets. Use the unchanged primary three-share read profile F, with F=s on the positive aperture 2<=r/s<=3 and F=0 outside its O(L0^-1) collar. Write I_F=integral F dmu=Delta+O(L0^-1), Delta=(3/sqrt(10)-2/sqrt(5))/2. The output depth v is fixed, officially 1/100.

For the virtual proofs fix any allowed test prime p and place of characteristic p with residue field k, and the source automorphism h. When a held function is described as a function of exact labels, its local indicator values 0 and 1 are legitimate k-valued functions. Conjugated reductions of exact integers are also legitimate finite-label functions. The proof does not identify an equality of reductions at the test prime with equality of original exact labels.

## 2. An atomic support property for full p-valued coordinate models

### 2.1. The independent Frobenius-coordinate algebra

Fix any finite number b0>=1 of coordinates. In characteristic p use formal series over k with exponents in the nonnegative part of Z[1/p]^b0 and bounded base-p digit sum in every coordinate of the support (the bounds may depend on the element). Products are coefficientwise finite: a fixed exponent has finitely many representations as a sum of at most a fixed number of powers of p, since one reaches them by finitely many reverse carries from the finite base-p expansion. This holds in each coordinate and for any finite number of factors; hence associativity and closure follow. Quotient by the ideal of series supported where some coordinate exceeds p-1. The retained exponent box [0,p-1]^b0 is closed and downward closed; every element has unique retained coefficients.

For each axis let
    w_i=sum_{a in Z} t_i^(p^a).
Coefficientwise Frobenius gives w_i^p=w_i before and after truncation, since the nonconstant ordered p-tuples cancel in characteristic p. A finite-valued function on F_p^b0 is represented uniquely by a polynomial over k of coordinate degrees at most p-1, by finite-field interpolation. Substitute the w_i for its coordinates. This is a unital homomorphism from k^(F_p^b0) into the series quotient (the coordinate relations are w_i^p=w_i).

Choose arbitrary finite real rays P_i, possibly signed or zero. Map a retained exponent vector r to sum_i r_i P_i/(p-1). Define the last spectrum as the closure of images of nonzero formal coefficients; for explicit virtual examples one may take every tag spectrum equal to this closure. The map need not be injective: nonzero formal coefficients at different exponents with the same image are retained. These last spectra are compact in the ordinary plane, hence closed in the source compactification. With all spectra equal, all virtual axioms hold by the proof of AA17--18: cuts split coefficients on the two closed image sides, and a nonzero product coefficient is supported by at least one contributing pair; compactness gives the corresponding limiting additive decomposition. Constants, scalar multiplication, zero and the exceptional origin rule meet the stated axioms. We also allow lower spectra that are different, provided they meet the source axioms and have the stipulated last spectrum. The argument uses only last spectra and holding conditions.

Compose with an arbitrary map F_p^b0 -> E into the feasible complete labels of the exact noisy assembly. This map can vary every original circuit register and every new label, need not be injective, and need not factor across the coordinates. The corresponding map from k^E is by pullback of functions and the above substitution. This includes any Boolean cube model with eta_i=w_i^(p-1) (evaluate the label map at the resulting zero/one vector). The Boolean version of the following atomic lemma also works in the downward-closed exponent models of AA18, by that campaign's hereditary subset proof. For the full p-valued generalization here we require the stated canonical box; we do not assert it for arbitrary exponent quotient shapes or for momentum assignments that identify formal coefficients.

### 2.2. Digit-sum separation and atom allocation

Write a scalar function in its reduced polynomial basis,
    f(w)=sum_e f_e prod_i w_i^e_i,       0<=e_i<=p-1.
In the retained box the coefficient support of w_i^e_i consists precisely of sums of e_i powers p^a with a<=0, with the convention that e_i=0 gives exponent zero. Every such multiset has digit sum e_i: there are at most p-1 terms, so no carry can occur. Its multinomial coefficient is nonzero in characteristic p (all factorial arguments are less than p), and the base-p digit representation uniquely gives the multiset. Consequently distinct reduced monomials have disjoint *formal* supports, since their coordinate digit sums differ. No cancellation between monomials at different formal exponents can remove those supports in the last-spectrum definition.

Suppose f_e!=0 and P* is in that monomial's support closure. For each coordinate sort its e_i power summands along a sequence of retained exponents with image tending to P*. They lie in [0,1]; after a subsequence each converges to v_ia in {0} union {p^k:k<=0}. Define the finite collection of atoms
    Q_ia=v_ia P_i/(p-1),       1<=a<=e_i.
Then P*=sum_{i,a} Q_ia. Every partial sum of these atoms lies in the same output monomial's support closure: replace omitted power summands by tiny positive powers and take limits. For each coordinate the retained exponent never exceeds e_i<=p-1. More generally if another nonzero monomial has coordinate exponent k_i, its support closure contains any sum of the original atoms chosen with at most k_i atoms in coordinate i. Fill any unused power slots with positive powers tending to zero. Each coordinate still uses at most p-1 powers bounded by one, so remains in the box; its coefficient is nonzero by the same digit-sum argument. This proves the full p-ary atomic version of AA18's hereditary lemma. Signed rays, zero atoms, coincidences of momentum images and spectra with accumulation points do not change the proof.

For products in the reduced polynomial algebra, a nonzero output monomial exponent e can arise from products of factor monomials with exponent vectors k^(j). Coordinatewise, if e_i>0, the sum of their powers is at least e_i: reduction by w_i^p=w_i subtracts multiples of p-1 while leaving positive powers positive. If e_i=0 all those powers are zero. Thus whenever a coefficient of the product at e is nonzero, at least one contributing tuple of factor monomials has enough coordinate slots to allocate all e_i atoms to factors, giving disjoint groups with at most k_i^(j) atoms in coordinate i assigned to factor j. The sum of any subset of atoms assigned to a factor belongs to its monomial support closure. This is an allocation of capacities, not an assumption of unique decompositions or positivity of coefficients.

The Boolean version is the special case where a monomial's powers are indicator bits, multiplication uses union of their index sets, and one assigns each used bit to a factor containing it. The same conclusions follow from AA18, including bounded downward-closed truncation regions for which its hereditary subset lemma holds. We will call either property **atomic hereditary support** below. The general virtual axioms by themselves have not been shown to imply it.

### 2.3. Held tuple decoder bound on a prescribed set of atoms

Fix the atoms of a nonzero target output monomial as above. For any subset of its atoms choose a nonnegative weight w on atoms (below it will be positive horizontal mass in an angular cell). Suppose a tuple of exact held registers B_1,...,B_ell determines some exact raw label X on the selected feasible labels. If, for every nonzero polynomial monomial of every indicator of B_j, each allowable subcollection of the target atoms has weight at most b_j (where allowable means within that monomial's coordinate capacities), then the same bound for any nonzero monomial of any function of X is
    w <= sum_j b_j.                                                (A)
Here one considers any reduced monomial, and any subcollection of the target atoms within that monomial's coordinate capacities. Its powers can exceed those of the target output monomial, as can occur on reduction of a product modulo w_i^p=w_i.

Proof: express the function of X as a sum over the finite tuple alphabet of products of the held tuple's indicators, times scalar coefficients. Apply the atom allocation property to a contributing product for the nonzero monomial. Distribute just the specified subcollection of atoms among its factor slots. The factor monomials need not be the same for different functions or different angular cells. Since each allocated group has the required support bound for its register, nonnegative weights sum to at most the stated bound. This proof applies without a common choice of encoding or a fixed cube labeling for the different angular cells. Each register can be a whole vector of lanes, coefficients, or replicas held at the same polytope; all indicators of that tuple are covered by the source holding premise.

## 3. Strengthen only the original gap-wall scale

The original low proof sets
    chi=B^-12, T0=B^120, U_slope=B^130, g_gap=B^-200,
    w_f=B^-250, W0=B^5000,
and the seed/holding geometry
    K_com=conv{O,W0(-1,0),W0(-T0,-1)},
    K_in=conv(K_com union {W0(1,1)}),
    S=[-B^6000,B^6000] x [-B^6000,0].
It uses regular fan bins of equal width at most w_f in [-U_slope,U_slope], plus three remaining bins. The number of bins b_f is O(B^380). All scalar fan geometries have the same angular partition, and the added walls guarantee support >=W0||P|| outside each leaf's open sector.

We replace the two gap tips
    B^210 (3g_gap,-1), B^210 (3g_gap,1)
by
    B^p_gap (3g_gap,-1), B^p_gap (3g_gap,1),     p_gap=270.        (B)
The term p_gap is a fixed geometry exponent and is unrelated to the test characteristic p. Keep the slope gap g_gap, fan mesh, fan parameters, all other holding sets, arithmetic gates and exact split box width rule (500 log B for the gap splits) unchanged. The up tip remains in S (horizontal coordinate 3 B^70, vertical -B^270). The down tip supplies >=B^270 s on the slope interval [1,4]. All original off-gap support lower bounds B^10 s increase to B^70 s. No high-digit clock upgrade is used.

### 3.1. Explicit low-digit proof budget audit

The source a:split estimate is C(h+g_width) times the integral overlap plus C exp(-g_width) times the residual radius. For the two gap tips of (B) the overlap is supported on s>0, |r|<3g_gap s; its height is O(B^p_gap g_gap). Its angular integral is O(B^p_gap g_gap^2). The source provisional input log width h<=B^4, and the unchanged gap split width parameter g_width=500 log B, therefore give per scalar split error
    O(B^(4+p_gap-400)+B^(p_gap-500)).
There are O(k^2) scalar gap splits per lane for k=m<=B. With p_gap=270 the total error is O(B^-124+B^-228)=O(B^-124). This is below the required O(B^-120) source birth/mirror error. The original fan error remains O(B^-138), using its O(B^762) scalar fans and error parameter B^-900. Enlarging the gap holding polytopes does not change the exact coefficient-width bound: the gap box still adds O(log B) to log width, a fan adds O(log^2 B), and the same induction over stages gives O(m log^2 B) output log width. In particular h<=B^4 remains true for large m. The new holding radii remain polynomial in B.

We audited the low proof's explicit uses of the old gap height and support (t:gates, t:born, t:pin, t:prop, t:transfer and its tangent-localization proof). The gap-height occurrences are the location of the up tip in S, the split-overlap/radius estimate, the off-gap lower bounds for propagation and the down-packet depth bound at the final Frobenius transfer. The high-seed last-stage geometry using B^210 is not needed for this low-only construction. The up-tip containment and the birth/mirror error bound persist as just checked. In propagation, the shallow support cutoff is still B^4, and the increased off-gap bound B^70 s is stronger than B^10 s. The fraction confinement (t:pin) depends on unchanged fan walls, bin mesh and slope gap; the controller estimate depends on unchanged S. In the tangent proof the common/input/controller walls and the affine depth profiles are unchanged; adding the stronger gap walls only excludes additional shallow configurations. The inherited up/down sector restrictions and the final down-packet lower bound used to prove t:transfer still hold. The two secant estimates use the same E_birth=O(n B^-120), unchanged mirror cutoff and probe scales c=B^-60, sigma=B^-45. Hence the error after division by c sigma=B^-105 is still O(B^-15) per lane. The joint cone and digit read conclusion retain their original precision O(1/R_digit) at tau=R_digit^-1/2.

This is a parameter substitution in the published low proof, conditional on its stated lemmas; it is not an independent verification of that proof. It shows the strengthened low circuits meet the same cited tag, initial H/J, stable lower-coefficient correction, and digit residue-read estimates. All required low signals, bands and geometry are unchanged. More generally 252<p_gap<=274 gives both the decoder bound below and the cited O(B^-120) birth budget with the conservative k^2<=B^2 count; 270 leaves slack in both.

## 4. Varying-circuit atomic witness exclusion

### 4.1. Cellwise decoder with small total horizontal mass

Consider a putative failure of the output in either independent-coordinate witness class of Section 2 (including the Boolean class with AA18's more general hereditary property). Now permit every feasible original circuit label to vary. The target P* has s=1. If its vertical coordinate is infinite, or h_Ky(P*)>G, it already passes from its own original holding, so we need only finite P*=(1,t) with h_Ky(P*)<=G. Select one nonzero output monomial whose support closure contains P*, and the associated finite collection of atoms. Since h(y) reduced at the test place is a held function on K_y, **every subset sum** of these atoms lies in {h_Ky<=G}. In particular:
- The sum of the positive horizontal coordinates of atoms of slope <1 is at most G/L0: at their subset sum a.P=L0(2s-r)>=L0 s.
- The sum of the positive horizontal coordinates of atoms of slope >4 is at most G/L0, by b.P=L0(r-3s)>=L0 s.
Atoms with s<=0 will not be charged positive horizontal mass. These bounds do not require the noise to be held shallow anywhere, nor do they use the low tag-one premises.

For the remaining positive-horizontal atoms, partition slopes in [1,4] by the unchanged regular fan bin boundaries (and 1,4). There are C_cells=O(B^250) cells, since the equal mesh width lies between w_f/2 and w_f for large B. Assign boundary atoms to either adjacent closed cell. Every sum of positive-horizontal atoms belonging to one cell has its slope in that cell's closure. For a cell V define w_V to be total positive horizontal coordinate of its atoms. Other atoms have weight zero for this decoder.

Construct an exact list of held registers that determines the full original raw circuit, choosing the list separately for each cell V:
- Include the seed data and pad tuples and the independent permutation-controller tuples. They are held on K_in and S. Group all lanes (and, if necessary, equalized replicas with common holding geometry) in a register, so their alphabet can be enormous but there is no factor n in the number of registers.
- At every gap split retain the down child (all its corresponding lane values). The input of the split is already determined by previous labels, so the up child and the original fresh choice are then determined by exact subtraction.
- At every scalar fan split retain all leaves except a single leaf whose sector contains the open cell V. Include all retained and discarded leaves except this one; if the cell only meets a boundary, either adjacent bin can be omitted. The input is determined from earlier raw labels. The exact sum of leaves determines the omitted one, and the original independent fresh labels of the binary tree are obtained as the appropriate subtree sums. Thus the decoder does not require intermediate binary-node copies beyond the actual leaf holdings.

All other gates and controller operations are deterministic in those raw labels. This gives a full decoder by induction in the original topological order. This argument keeps the variable permutation, not a specialized controller. A scalar fan split here means one coefficient's split across all lanes of the corresponding vector, as counted by the primary proof. Every included register is an actual held tuple at its specified vertices. We may group multiple registers with identical holding sets, but do not need such savings.

On any momentum of positive horizontal coordinate with slope in V, the included registers have support lower bounds c_j s, with c_j=W0 for a seed or fan leaf, B^6000 for a controller, and B^270 for a down gap child. The seed bound follows directly from W0(1,1); for the fan leaves it is the primary off-sector wall guarantee, valid on bin boundaries; the gap bound follows from (B). For any nonzero indicator monomial of one of these registers, any permissible group of atoms in V has sum in that same closed angular cell. Its support is in the monomial's last spectrum by the atomic lemma, so the holding premise gives c_j w_V<=G. Thus its weight bound in (A) is b_j=G/c_j.

Use the conservative counts of the primary circuit, including all coefficients:
    seeds/controllers: O(A) vector-register groups;
    gap child groups: O(A k^2)<=O(A B^2);
    selected fan leaf groups: O(A k^2 b_f^3)<=O(A B^1142).
The last count is the source O(k^2 b_f^2) scalar fans per lane multiplied by b_f leaves; grouping their lane vectors removes n from this count. Counts are independent of the number of virtual coordinates and atoms. All A constituent circuits can use the same angular grid and B (copies of the first low circuit).

Apply (A) to this decoder, for any nonzero monomial of any function of the full original raw labels, and any allowable group T of target atoms for that monomial. In cell V its positive weight is bounded by
    G O(A) [ B^-5000+B^-6000+B^(1142-5000)+B^(2-270)].
Sum over the O(B^250) cells, adding the earlier outside-slope bound. We obtain the uniform decoder rigidity inequality
    sum_{i in T} max(s(Q_i),0) <= epsilon_m,
    epsilon_m = O( L0^-1 + A B^-3608 + A B^-18 ) = o(1).      (C)
The indices i here denote individual atoms, including their coordinate slots in the p-ary case. The constants are fixed field/circuit count constants; epsilon_m does not depend on lane count, p, number of coordinates, bit maps or chosen target. Since the argument chooses a different exact decoder for each cell, it does not assert that a single monomial encoding works simultaneously in all cells. Equation (C) is valid for each fixed allowable atom group regardless of those choices.

In particular s(sum_{i in T} Q_i)<=epsilon_m; negative horizontal atoms can only reduce it. The original exponent 210 would give the uncontrolled contribution O(A B^42) with this argument. This is why we explicitly change the gap-wall exponent and do not present this result as a proof for the unmodified AA18 geometry. Increasing just these gap walls to 270 is enough because only slopes in the bounded interval [1,4], not the whole O(B^380) fan partition, need to be counted.

### 4.2. Noise coefficient and four-group feasibility

**Theorem.** With the strengthened low circuit (B), if a target output fails tag m in a frozen or varying-label witness of either class in Section 2, then there are four momentum sums Q0,Q1,Q2,Q3, with total P*, satisfying
    s(Q0)<=epsilon_m,
    E_j.Qj<=G                  (j=1,2,3),
    h_U(sum_{j in I} Qj)<=G     (I subseteq {0,1,2,3}),
    h_Ky(sum_{j in I} Qj)<=G   (I subseteq {0,1,2,3}).         (D)
All sums are finite, signed momenta are allowed, and the same epsilon_m works. Here U is the actual noise holding polytope, which may be general. The theorem uses only the holding-function premises, not the low-tag-one premises.

Proof. If the coefficient of the chosen output monomial in the original z function were nonzero, its whole target atom collection would have positive horizontal mass at least s(P*)=1, contradicting (C), for large m. Thus that coefficient in z is zero. The same coefficient in each exact share and carry is zero, since otherwise its support includes P* by disjoint monomial supports and violates the corresponding holding premise: E1.P*=1 and E2.P*,E3.P*>=2-G>G (as h_Ky(P*)<=G), and D.P*=1 for the carry. By the exact sum identity, conjugated and reduced, the noise c has the same nonzero coefficient as y at the chosen monomial. Thus every subset sum of the target atoms obeys the noise holding constraint, by atomic hereditary support. The output constraint was already established.

The exact output is determined by the full raw labels and the three exact share registers: z is known from the raw labels, while c and beta_R C are multiples of alpha^M. The residue modulo alpha^M of z+sum_j U_j therefore determines the unique exact y in its section. Express the conjugated reduced output as a finite sum of products of four indicators, one for the entire raw label and one for each share (with scalar coefficients). For its nonzero target monomial, choose a contributing product and allocate the target atoms among its four monomials using the property of Section 2.2, or the Boolean union property. Let Qj be their group sums, including Q0 for the raw-label indicator. Its allocated atom group meets (C). The three share allocations lie in their indicator spectra, hence E_j.Qj<=G. Every subset of the four group sums is a subset sum of the original atoms. This proves (D).

This argument does not use a tag statement for arbitrary nonlinear functions of z. The raw-label decoder is essential: it bounds the monomial of the actual indicator of the entire raw label, even when the indicator depends on many variable split choices. No restriction to affine or linear maps of the virtual coordinates has been made.

### 4.3. Apply the endcap identity to all varying-coordinate witnesses

For U_L=conv{O,a+LD,b+LD}, the exact pair identities from AA18 give
    E2+(a+LD)=(L+2)D,
    E3+(b+LD)=(L+2)D.
Combining the individual share and noise holding inequalities in (D) gives
    s(Q1)<=G,  (L+2)s(Q2)<=2G,  (L+2)s(Q3)<=2G.
Thus any such failure forces
    1 <= epsilon_m + G + 4G/(L+2).                         (E)
For fixed L>10 the right side tends to a number strictly below one. At L=16 its constant part is 11/12, giving a fixed margin 1/12 before the o(1) decoder correction. For all sufficiently large m there can be no such failure. This holds simultaneously for every allowed prime p, residue-field conjugation, all finite numbers of independent Boolean or full F_p coordinates, arbitrary nonlinear label maps and arbitrary signed finite rays in the specified coefficient-spectrum models. In particular it includes graded lower spectra in those models; the argument uses only the actual last spectra. No assumptions about low-signal constancy are needed.

For L<=10 the frozen three-bit witnesses of AA18 remain feasible: one can freeze the entire strengthened circuit at any allowable old label, and use the same representative-carry variation in the noisy assembly. Its tag failure was verified there for the actual low premises. Therefore for fixed L, on this strengthened variant, the asymptotic threshold for rejection by these independent-coordinate classes is still sharply 10, now even when the original circuit may vary. This is a class result, not the source universal admissibility threshold.

## 5. Positive spectral side survives the parameter change

Set L=16, keep the original low signals, bands and copy points, and choose the strengthened low circuits of Section 3. Their original digit/read and initial-value estimates hold by the cited proof audit, so in the product of the A active low circuits the unconditioned prefix read has
    R_J(p_z;vF|X_*)=n A v Delta log q+o(n)
by the successive-digit triangular argument of AA09/11/17, and d_birth=o(n). Exact aggregate width is O_K(m log^2 m); take R=O_K(m log^2 m) with the same width slack as AA17. The noise c has width O_K(q^(R/d)) and hence the original exact lifted carry has bounded alphabet. Its exact congruence shift does not change the prefix. Neither the height of the output nor the original angular budget changes. The latter is O(A m^(1+xi)) per lane.

The independent-noise extra-share identity of AA17 clips the high mask to g=min(F,h_U). Since h_U(1,t)=0 on [2+16/L0,3-16/L0], and F vanishes outside the original collar, the integral satisfies
    integral g dmu <=18/L0.
Each normalized high read, including with a prefix read present, is nonnegative and at most n(R-M) log q integral g by t:read. Thus the exact noisy assembly's unmasked excess ledger gives
    e_v = A v Delta log q+O_K(1)+o(1),
with growing leading coefficient at fixed v=1/100. This uses no independence of the original high quotient and prefix beyond the independent additive noise shift. All actual circuit and mask labels are retained. The result is a positive **spectral** candidate under the published lemmas and the audited parameter substitution. Equation (E) excludes a much larger explicitly specified class of virtual countermodels, even when raw labels vary. It does not prove the actual arithmetic tag requirement for arbitrary virtual algebras.

## 6. A conditional strict incompleteness consequence

The exclusion proof of Section 4 used only the holding premises, even though the original source construction has low signals. This is important: one cannot infer a holding-only universal tag theorem from the absence of these coordinate witnesses.

For K=Q, fix any sufficiently large finite instance of the strengthened L=16 candidate for which the positive spectral excess above is >0, with any H,J pair from the primary framework. Let T_y be T with just its exact final copies at vD and without the prescribed low residue copies. The source reveal bound, applied after those final copies, implies
    J(T^+) <= J(T_y)+B_low.
Therefore
    J(T_y)-H(T) >= n e_v >0.
The earlier AA06 Section 4 fixed-instance held-only theorem (derived conditionally from the published r:interface, activation, Frobenius read and extraction lemmas) says: over Q, if the universal tag test with **only the original holding premises** holds for all sufficiently large primes at s=1, then exact output copies at any fixed 0<v<G have zero H cost. In particular J(T_y)<=H(T).

Taking its contrapositive here shows that, conditional on those published results, at each such fixed instance there must be held-only virtual countermodels at arbitrarily large primes. By (E) they cannot belong to any of the independent-coordinate coefficient-spectrum classes excluded in this campaign. This is a strict incompleteness statement for those classes, on a concrete distributed positive-spectral candidate. It is an existence deduction, not an explicit construction of an algebra. It does not assert that the inferred held-only countermodels satisfy the omitted low tag-one premises, which remain part of the actual primary test.

This separates the two remaining tasks. A proof for the actual endcap construction must exploit the low premises in genuinely more general virtual algebras. Conversely, a counterexample to the actual construction must meet those premises in such an algebra. Simply increasing independent coordinate counts, allowing signed rays, varying all the original split labels or replacing Boolean variables by full F_p variables in the specified series models cannot provide one for the strengthened L>10 variant. The conditional existence deduction relies on the cited held-only rigidity and primary spectral assertions; it is not an independent proof that a specific unseen virtual countermodel exists.

## 7. Gate and next obligation

PASS:
* Full p-valued independent-coordinate support separation, atom allocation and decoder inequality, extending the Boolean cube argument.
* Low proof parameter audit for the stronger gap scale B^270, including the unchanged O(B^-120) per-lane error requirement.
* Exact decoder of all original raw labels cell by cell using actual fan leaves, gap children, seed and controller registers, with the uniform o(1) horizontal mass bound (C).
* Four-group necessary feasibility condition and exclusion of the specified varying-circuit witness classes for fixed L>10, without using the low tag-one premises.
* Preservation of the positive spectral coefficient and near-linear original budget at L=16, conditional on the cited source lemmas.
* Conditional strict incompleteness of these classes for the holding-only universal test over Q.

OPEN: actual universal tag admissibility with low premises for the strengthened endcap candidate; explicit non-coordinate countermodels satisfying those premises; the unmodified gap-height varying-circuit exclusion (the present bound is too weak there); the original active-only excess sign. No universal quadratic barrier or positive admissible subquadratic family is established.

Next: study the non-coordinate structures allowed by the cut axioms and coefficient interactions between dependent momentum rays, with the low premises retained. The new rigidity theorem identifies a limitation of independent-coordinate approaches and specifies the error margin 1/12 for a potential generalized certificate at L=16. In particular do not infer universal admissibility from witness-class non-rejection; the held-only existence deduction explains why a general converse of the atom allocation property cannot simply be assumed.

## Reproduction

Run node check.mjs. The exact finite checks verify the p-ary reduced monomial and digit-sum separation, finite approximants of the Frobenius boundary relation, atom capacity allocation, synthetic varying-circuit exact leaf/child decoders, signed-ray positive-mass bounds, strengthened gap exponent/error and angular cell-count arithmetic, and four-group endcap feasibility bounds. The checks are not numerical evaluations of H/J or exhaustive tests of arbitrary virtual spectral algebras, and the finite series approximants retain a boundary defect. No GPU/QPU/Colab use, no independent certification of the primary spectral lemmas, and no Lean compilation.
