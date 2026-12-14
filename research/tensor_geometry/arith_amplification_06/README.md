# ARITH-AMPLIFICATION-06: the code bridge and a cut-invisible spectral gap

2026-12-14. Parent 1dbc4684db5562d0efd4f3cdb1318649a63cd508 (PR #126; push and PR offline replay CI passed).

The proposed bridge from directional conditional alphabets to Euclidean spectral excess has two different answers. It holds exactly for abelian-code contexts, using a theorem already present in the primary ATG manuscript. In unrestricted centered label tensors it fails even when every geometric cut rank is unchanged and every directional conditional alphabet in the earlier necessary test has size one. A fixed-instance zero-low-signal rigidity theorem then shows why this counterexample is not an admissible ERH construction.

## 1. Primary-source dependencies and scope

Read directly at commit 0a7d702ba75db81ba09de7600adeefcd637588c1 of openai/math:

* ERH primary TeX, blob d2783a3cb8cda729d9eec750c3a06c4036ba12ce:
  https://github.com/openai/math/blob/0a7d702ba75db81ba09de7600adeefcd637588c1/preprints/The-extended-Riemann-hypothesis-for-Dedekind-zeta-functions-December-11-2026/build/main.tex
  Relevant labels: r:normalized, r:budget, r:admissible, r:residue, t:reveal, r:interface, r:activation, r:budgetB, r:sectorbounds, r:frobread, r:extraction, r:catalystlower, t:twist, t:reflected. Inspected the actual transfer and activation hypotheses, extraction proof, and reflected-diagonal corollary.
* Arithmetic tensor geometry, blob 0a77d073455e0aad605714aed0fc009598b633a6:
  https://github.com/openai/math/blob/0a7d702ba75db81ba09de7600adeefcd637588c1/preprints/Arithmetic-tensor-geometry-December-11-2026/build/main.tex
  Appendix, *The Gaussian cut formula for abelian codes*, theorem thm:code-cut (lines 6991--7044), with proof via zonotope extrusion and projection-order digits. This primary theorem resolves the code subclass of the bridge. Its introduction (lines 310--348) separately gives a noncentered CW-versus-diagonal example of equal cut ranks and different prices. The construction below concerns a single centered tensor and a marginal output copy, so it is a different statement.

The directional decoding theorem and graded ray algebra are from the parent campaign (not asserted to be part of the external paper). All new deductions are mathematical proofs conditional on the cited published source lemmas. Neither primary manuscript is independently formalized or certified in this campaign.

Notation: D=(1,0); s(u)=D.u on unit directions u; dmu=half arc length, normalized by integral s_+ dmu=1; W is planar half perimeter; G=3/4 is the tag threshold; v in (0,G) is the depth of final exact output copies, e_v=(J(T^+)-H(T)-B_low)/n. C is the original angular budget, C_tau the weighted variant in r:weightedbudget. q is the fixed digit prime; B_K is the field-dependent alphabet-width constant from campaign 05.

## 2. Exact spectral conditional-information bridge for abelian codes

Assume that after fixed local alphabet relabelings the centered label set is a finite abelian group E (or an affine coset), all original index functions are group homomorphisms up to translations, and the additional low residues and exact outputs are also homomorphic index functions under those relabelings. This concerns basis-label group structures: an algebraic integer representing a finite-group symbol need not itself be additive in the integers. In particular, a reduction of an exact signal need not be homomorphic for arbitrary encodings; it is a hypothesis here. Let T_low include all low residue copies, and T^+ additionally the exact output tuple y at vD. The three tensors are subgroup-code tensors over either coefficient field. Their values are independent of the choice of geometric spectral system and coefficient field by the primary Gaussian cut formula.

For s(u)>0 and 0<t<v s(u), let F_low(u,t) be the tuple of original indices and low residue indices at sites x with x.u>t. Define N_low(u,t) to be the number of possible exact output tuples on a fibre of F_low(u,t); in a subgroup code all nonempty fibres have the same such number. Equivalently N_low=|y(ker F_low)| in linear coordinates.

Theorem (exact bridge):
    J(T^+)-J(T_low)
      = integral_{s(u)>0} integral_0^{v s(u)} log N_low(u,t) dt dmu(u).       (A)

Proof. Use the Gaussian cut formula in natural-log units. In two dimensions write a standard Gaussian as R u with independent uniform direction and E R=sqrt(pi/2). Its prefactor sqrt(2pi)/2 becomes (1/2) dmu after radial integration. Unoriented cuts occur twice, so restrict to the half circle with s>0 for cuts separating O and vD. Only those cuts can change rank, since on a cut with O and the output on the same side the appended output is a function of the full central index on that side. On the separating cuts the complement of the far side contains O. The flattening rank is exactly the number of distinct tuples of far-side indices: the rows of the flattening indexed by distinct tuples have disjoint nonzero supports because of the central full label. Thus the ratio of ranks after/before the output is |im(F_low,y)|/|im F_low|=N_low, by equal-size homomorphic fibres. Substituting proves (A); boundaries have zero offset measure. No general assumption that an average of cut ranks is spectral is made.

The original allowance satisfies J(T_low)-H(T)<=B_low by reduction and the reveal bound (also J(T)=H(T) for this class). Hence n e_v<=the left side of (A).

### Consequence of the actual universal tag test

Suppose the given tensor satisfies the full output tag test. Fix any allowed dilation l. Use the campaign-05 directional decoding theorem at full tag j=m, horizontal target sigma=1, with a=m v/G<m. Its far-side cutoff is v, and it only requires exact low signals in
    I={i: some 0<r<=1/a has l r in int S_i and v_i r>G}.
For i in I, s_i<l/a and v_i>G a=m v. Let
    D_i=max_{r0} |{ exact x_i values with residue r0 mod alpha }|.
These are finite conditional alphabets. For every direction u with s>0, and each offset 0<t<v s(u), the far side in (A) contains the original indices beyond v s(u), and it contains the low residue of each i in I since v_i>m v. Moreover, if h_{K_i}(u)>v s(u), a holding vertex beyond the cutoff supplies exact x_i. Thus exact y is determined by F_low and the remaining relevant exact low signals. Counting the possible values within each revealed residue gives
    log N_low(u,t)<= sum_{i in I, h_{K_i}(u)<=v s(u)} log D_i.
It is enough that sufficiently large allowed test primes distinguish the finite exact output alphabets (automatic over Q; for a fixed Galois field use its specified Frobenius class and exclude the finite set of primes dividing output differences). This is the exact-output version of campaign 05.

Combining with (A) proves the refined residue-defect bound:
    n e_v <= v integral_{s>0} s(u)
                 sum_{i in I, h_{K_i}(u)<=v s(u)} log D_i dmu(u).            (B)

In particular if all relevant low exact values are recoverable from their residues, e_v<=0. This is a strict obstruction to purely injective q-ary low signals in an abelian-code context. It also isolates where a padding/hidden-digit mechanism must pay for information.

Since log D_i<=log |alphabet(x_i)|<=B_K(1+h_i), and 1/s_i>a/l, the directions in (B) are inside the corresponding source budget exposure (indeed h_{K_i}(u)<=v s(u)<v_i s(u)/m). Therefore
    n e_v <= (G l B_K/m) C,
    n e_v <= (G l B_K/[m(tau-1/m)]) C_tau,    tau>1/m.                       (C)
The second inequality uses (tau v_i s-h_{K_i})_+ >= (tau-1/m)v_i s on these directions. For e_v>0 these imply a linear-in-m times excess lower bound on cost. They do not yield a quadratic barrier for the source target e_v~sqrt(log m); the original nonlinear circuit is not known to be an abelian code.

A related zero-ambiguity statement: if original far-side indices alone determine y beyond v s(u) for every positive-horizontal direction, the additional output has zero spectral cost in the abelian-code class, independently of the tag test.

## 3. Counterexample to the unrestricted bridge: a cut-invisible marginal gain

Work in physical coordinates with a horizontal controller seam. Choose
    O=(0,0), A=(-2,3), B=(3,2),
    S={(-4,0),O,(4,0)}, V0=(1,1).
Let D=V0/sqrt(2), V=vD=t0(1,1), t0=v/sqrt(2). Rotate these placements into the standard horizontal output coordinates if desired. No rotational invariance of a fixed spectral system is assumed: precomposition by a rotation is another allowed system, and the source statements hold for every allowed system.

For a lane alphabet of Q>=2 distinct integers and n lanes, take independent Y in [Q]^n and a full permutation pi in S_n. The centered tensor T holds Y at A, pi at each seam site S, and b=pi Y at B. Its central index is the entire pair (Y,pi). T^+ adds the exact tuple b at V, one output per lane. There are no low signals.

### Every far-side ambiguity and every geometric cut-rank jump vanish

For a finite momentum u=(x,y) in these physical coordinates with V0.u=x+y>0, either B.u>V0.u, or both A.u>V0.u and (-4,0).u>V0.u. To prove this, failure of the first strict inequality means 2x+y<=0. Together with y>-x this implies x<0 and -x<y<=-2x. Then
    (A-V0).u=-3x+2y>0,
    ((-4,0)-V0).u=-5x-y>=-3x>0.
The first decoder is the existing copy of b at B; the second computes pi Y from Y and the controller on the far side. Thus for every unit direction with s=D.u>0, the original far-side indices beyond theta s determine b for every 0<theta<=sqrt(2). In particular all M_a(u) of campaign 05 at the official output normalization sigma=1, j=m and every 0<a<m equal one (theta=G a/m<G). The same holds at degree normalization sigma=j/m. The indicator and weighted budgets are both zero, since no lows are present.

For every straight-line cut with O and V on opposite sides, orient the normal toward V so its threshold lies between 0 and V.u=v s(u). The far side contains the just-described decoding indices, hence the tuple count on that side is unchanged on adding b. If O and V are on the same side, the new copy is a function of the central index already on that side, also leaving the rank unchanged. Thus
    rank_cut(T^+)=rank_cut(T)
for every geometric cut, over every field, at every n and Q. This is stronger than a zero integrated bound at one cutoff. It is not a statement about arbitrary non-geometric subsets of sites.

### A positive spectral gap

Let B'=(3,-2), V'=(t0,-t0) denote reflection across the controller seam. The primary reflected-diagonal corollary t:reflected and twist limit t:twist apply to the first-page diagonal on {O,A} and second-page copy on B (and in the augmented tensor also V). All the points lie above the seam and their horizontal projections are in [-4,4]. The controller alphabet is all permutations, exactly as in the source twist. Shared O retains (Y,pi) and can compute the permuted version there. If the formal twist has an additional leg at O it is removable/restorable by local maps.

For any allowed J over F_q, with Q fixed while n grows,
    lim_{n->infty} [J(T)-W(S) log(n!)]/n
         = W({O,A,B'}) log Q,
    lim_{n->infty} [J(T^+)-W(S) log(n!)]/n
         = W({O,A,B',V'}) log Q.
The limit exists by the source theorem. The latter width exceeds the former by
    delta(v) = (sqrt(13-10 t0+2 t0^2)+sqrt(2)t0-sqrt(13))/2.
Indeed A,B' lie on x+y=1 while O,V' lie on x+y=0, and the added point replaces the edge B'--O by B'--V'--O. The strict triangle inequality gives delta(v)>0 for every v>0. The supporting-hyperplane inequality for the Euclidean norm gives the useful uniform bound
    delta(v) >= (v/2)(1-5/sqrt(26)) > 0.                                 (D)
Consequently the marginal J price per lane tends to delta(v) log Q while the directional conditional information and all geometric cut-rank differences are exactly zero. This disproves an unrestricted upper bridge even with access to all cut offsets and all cut ranks, not merely a defective choice of cutoff. The example depends on a nonlinear permutation of independent data, which is precisely outside the subgroup-code hypotheses of Section 2.

### Positive e_v as an arithmetic-size-compliant candidate

The same geometry also gives an upper bound for H(T) over characteristic zero, for every finite n. The seam intersects conv{O,A,B'} in E=[O,(1,0)]. Start with Y held on {O,A} union E, controller pi on S. At E compute b locally and reveal it at B. Forget the auxiliary copies of Y and b on E, retaining the full central label. The reveal lemma bounds
    H(T) <= W(S)log(n!) + n log Q [
           W({O,A} union E)+W(E union {B})-W(E)]
         = W(S)log(n!) + n W({O,A,B'}) log Q.
The last equality splits the reflected hull at the seam; reflection preserves the lower hull's width. It uses no comparison of H and J under affine transformations.

Hence, for any fixed H,J pair from the ERH framework and Q, sufficiently large n gives
    [J(T^+)-H(T)]/n >= (delta(v)/2) log Q.                               (E)
For a family over Q (number field degree one), fix a digit prime q sufficiently large for the original setup, let m=q^u grow and take lane alphabet Q=q^m, represented by integers in [0,Q). Each output has log width at most m log q as required; the original sites and final depth v=1/100 are fixed, there are no low signals, and n may grow without restriction. Choose n separately at each m to meet (E). No rate of convergence in the primary twist lemma is assumed. This family has
    C=C_tau=0, all directional M_a=1, e_v=Omega(m)
and satisfies the stated height and low-data bounds (with the full centered labels allowed to be large). It is a counterexample to using those necessary conditions as a sufficient certificate of admissibility. The next section proves the actual tag test fails. There is no claim of a genuine zero-budget ERH-admissible construction.

## 4. Zero-low-signal rigidity: why the counterexample fails the universal test

We derive a fixed-instance consequence of the primary transfer, activation and extraction arguments. This uses more than the graded-ray directional test.

Theorem. Work over the rational number field, with a finite centered integral label tensor T, finitely many integral output signals y, and fixed tag count m>=1. Suppose there are no low signals and the full universal tag test (only original holding constraints, gap G) holds for all outputs at s=1 for all sufficiently large primes. Let H be a geometric functional as in the primary adelic comparison. Then adding exact output copies at any depth 0<v<G has zero characteristic-zero cost:
    H(T^+)=H(T).
For its associated residue functional J, e_v<=0. In particular if J(T^+)>H(T), the universal tag test must fail for arbitrarily large primes.

Proof, first part: zero cost of high sensors. Fix any finite group of the primary two-clause sensors on the outputs, with positive part supported in a compact subset of s>0 and with W(s)<G s there. Hold the finite tensor, m, sensor profiles and their scale-limit convention fixed throughout. With no low premises the tag test is independent of l and of any band or prime-window constraint. Rescale momenta by 1/s at each target of positive horizontal coordinate; this makes the target s=1 and converts the gap G s to G in the holding constraints. The source transfer theorem r:interface (as used in r:eligible) therefore gives tag-m certificates with profile strictly exceeding G s on each compact inverse image of a positive horizontal interval, via virtual programs of arbitrarily small integral bound, for every sufficiently large p>m. All facets with a nonempty active set of a given sensor meet its strict depth margin. Choose a fixed closed neighborhood of each active set where the margin holds; transfer supplies its certificate. With the high sensors as one new group and no preceding sensors, apply the source activation inequality r:activation at a differentiability point of the normalized pressure increment B.

For any finite list P of sufficiently large primes, every active facet can be assigned n_i(p)=m at all p in P. Inactive facets have derivative b_i=0. Over Q the normalized place-degree is one. Consequently
    m (sum_{p in P} (p-1)log(p)/p^2) sum_i b_i
        <= sum_sensors [k h_y + k log(e D_f/k)].
The right side is finite for this fixed sensor configuration by r:sectorbounds and independent of the selected prime list; the virtual programs are permitted in the hypotheses of r:activation and are not extra previous sensors on its archimedean side. All b_i>=0. The prime sum is unbounded as finite lists grow, since sum_p 1/p diverges. Thus sum_i b_i=0. For each sensor the derivatives sum to its activity k, so every k=0. The primary bound r:budgetB gives B=0. The strict profile inequalities persist in a small neighborhood of the intercepts, so differentiability points are dense there, and local continuity of B (from the source envelope bound) gives B=0 for the initial configuration too. This proves that any such finite group of high sensors costs exactly zero in the barred normalized pressure. It does not rely on an asymptotic prime-excess hypothesis.

Second part: extract exact copies at arbitrarily small error. We detail the parameter changes needed to use the source r:extraction argument at fixed finite data, rather than its m-growing O(m^-2) estimate. Choose an arbitrary error tolerance epsilon>0. Let M bound the size of any finite output alphabet and Ymax bound the absolute values. Choose an integer interpolation repetition B_rep sufficiently large that log(B_rep M+1)/B_rep is small. Choose an integer R arbitrarily large compared with (B_rep M+1)Ymax, Z=[-R,R] intersect Z, and Z' the interval enlarged by (B_rep M+1)Ymax. This makes log(|Z'|/|Z|) arbitrarily small. Choose an auxiliary prime ell>2R, so reduction of Z is injective. For every output choose a finite net of sensor centers on the circle log s modulo log ell, using tent profiles
    W_c(s)=d s-L |s-c|,   v<d<G, L>d.
Their cores W_c>=v s have fixed positive logarithmic radius (independent of c). They can cover one whole dilation period with finitely many centers. All tap positions (slopes d+L,d-L) are bounded independently of ell,R,B_rep; each sensor obeys the strict margin for the first part. Thus the whole sensor group costs zero.

For one output repeat the published characteristic-zero extraction construction: use independent Z catalyst masks with the extra clause v s; at ell the source Frobenius-read lemma r:frobread gives the copy at vD with O(1/t_scale) cost before the barred limit. Residue comparison gives catalyst normalized pressure at least v log |Z| in that limit. The common Vandermonde index of size B_rep M+1 across B_rep copies lies at O,V and the finitely many sensor sites, all in one bounded segment, hence costs at most C0 log(B_rep M+1), with C0 independent of the choice of ell,R,B_rep. The wire carrying z' in Z' and the mask identities and interpolation are exactly those of r:extraction: z'=z+c y, remove the common index by extracting the highest coefficient in the product across the B_rep copies. The bound after subtracting the catalyst and dividing by B_rep is
    bar(R'-R) <= v log(|Z'|/|Z|) + C0 log(B_rep M+1)/B_rep.
All operations use fixed finite data before the pressure limit. The bound is arbitrarily small by the choices above. It is uniform over the finitely many outputs using common maxima M,Ymax; extraction can be repeated in the enlarged context retaining the sensors as in the source. Delete the masks after appending the exact copies. By nonnegative normalized mask increments their deletion cannot increase normalized pressure. H(T^+)<=H(T)+epsilon (adjust the individual error by the number of outputs). Taking epsilon->0 and forgetting output copies for the reverse inequality proves equality. The associated reduction inequality J(T^+)<=H(T^+) then proves the last statement since B_low=0. The proof uses the source transfer, activation, Frobenius-read and interpolation machinery as theorems; it is not an explicit construction of an individual failing virtual algebra.

Application: for the centered permutation family in Section 3, choose n so (E) holds. It then cannot pass the actual no-low universal tag test for all sufficiently large primes. Indeed there are arbitrarily large failing primes at each such finite instance. This cleanly separates the one-ray directional necessary conditions from the true multi-momentum spectral condition. It also gives a separate exact zero-budget obstruction, independent of prime-distribution asymptotics.

## 5. Gate, implications and next target

PASS: exact spectral bridge for subgroup/affine-code contexts and quantitative residue-defect cost lower bounds; explicit centered cut-invisible marginal counterexample with unchanged ranks at every geometric cut; zero-low-signal rigidity theorem conditional on the published transfer/activation/extraction lemmas.

The unrestricted proposed upper bridge in terms of the directional conditional alphabets alone is FALSE for general centered tensors, even if every directional cutoff in the earlier necessary gate passes. The counterexample does not satisfy the universal tag test. Consequently a universal inequality restricted to actually admissible tensors is still open. The abelian-code bridge only gives C>=constant*m*n*e_v/l, not a quadratic lower bound when e_v is logarithmic. No subquadratic admissible family with growing excess is proved here.

Next target: use the zero-low-signal proof to obtain a quantitative finite-instance rigidity theorem for nonzero low signals. The cost of installing the low sensors and the prime-dependent certificate coverage are the remaining terms in activation. A useful stronger direction would construct multi-ray or multi-context virtual spectral algebra witnesses that detect the explicit reflected permutation gap, then derive a lower bound involving genuinely multipartite information rather than cut ranks. Any such theorem must distinguish the abelian-code case and the counterexample in Section 3.

## Reproduction

Run node check.mjs. The exact finite regressions enumerate all geometric cut masks of several rational versions of the permutation placement, verify equality of far-side tuple counts for small full label sets, check the reflected hull and norm lower bound algebra, verify subgroup-code flattening ranks over F_2,F_3,F_5, and verify conditional residue-fibre counting and injective-residue cases in small homomorphic examples. The code does not compute J or H for the permutation tensors, prove the source theorems, simulate the infinite graded ray algebra, or formalize the new proofs in Lean. The spectral values and zero-low-signal theorem are analytic deductions stated above. No paid GPU/QPU/Colab compute.
