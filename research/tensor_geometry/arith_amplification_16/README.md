# ARITH-AMPLIFICATION-16: common-core entropy rigidity and terminal-pivot reduction

2026-12-14. Parent ce1ae98dd66b051e5d2ac86025f79228125bfe28 (draft PR #162; push and PR offline replay CI passed).

The actual distributed fresh-box circuit has an exact type variational principle in physical lane coordinates. Its enormous common holding core forces every near-maximizing type, for H or J, to have almost uniform **joint raw-label law**, not merely uniform single-variable marginals. This holds for the original integer boxes without CRT padding. A terminal unit-pivot theorem reduces the correlations of all final attachments to a single split. A balanced ideal-representative version implements the pivot in an actual exact integer/arithmetic circuit at bounded-carry precision, without padding every other split at that modulus. It exhibits a large cancellation that statistical independence of the aggregate's high and low digits alone cannot detect. The remaining spectral sign is open.

## 1. Source, scope, and notation

OpenAI, *The extended Riemann hypothesis for Dedekind zeta functions*, December 11 edition, primary TeX inspected at commit 0a7d702ba75db81ba09de7600adeefcd637588c1, blob d2783a3cb8cda729d9eec750c3a06c4036ba12ce:

https://github.com/openai/math/blob/0a7d702ba75db81ba09de7600adeefcd637588c1/preprints/The-extended-Riemann-hypothesis-for-Dedekind-zeta-functions-December-11-2026/build/main.tex

Dependencies: a:balanced; r:residue, r:normalized; t:reveal, t:read, t:baseline, t:diagonalread, t:knowledge (3109--3606); t:birth, a:full (7043--7133); a:chosenprofile and assembly (7134 onward); a:split and a:fan (7590 onward); t:twist list comparison (8290 onward); t:params, t:gates, t:born and the low correction proof (8768--9337). These published lemmas and the actual gate geometry were inspected at the pinned source. No independent certification of the primary manuscript is asserted. The type and copying proofs work for either H or J; the stable lower-coefficient knowledge certificate used in Section 5 is the source's characteristic-q certificate only.

The notation follows campaigns 08--15. The active-only assembly retains A=floor(sqrt(log m)) independent low-digit circuits j=m,...,m+A-1 from the primary first block. Put M=m+A. The fixed split prime q and number field K have degree d. The generators beta_j of (alpha^j) and balanced reps are those of a:balanced. The output mask precision is R>=M (R=N=floor(m^(1+2xi)) in the original active-only construction). Distinguish this precision from the source's low-digit accuracy parameter R_digit=m^100. Write G_k=O_K/(alpha^k), cyclic additively of order q^k. For a value z let p_z=z mod alpha^M and Z=(z-rep_M(z))/beta_M mod alpha^(R-M). This is the actual padded tagged aggregate, with its distributed raw split labels retained.

D=(1,0), s(P)=D.P, dmu is half arc measure, W(K)=integral h_K dmu is planar half perimeter. Use the primary three-share profile F, with integral I_F=Delta+O(m^-10), Delta=(3/sqrt(10)-2/sqrt(5))/2, and 0<v<=1 (official depth v=1/100). Each joint finite-read price subtracts the sum of the source baselines; an ordinary copy has zero baseline. From campaign 11 the actual excess at bounded-carry precision satisfies
    n e_v = P_J(v)-d_high+O_K(n)+o(n),
where d_high=H(X_H^Z)+B_low-J(X_*^Z)>=0 and P_J(v) is the J increment of p_z on vF after the high read on F and the low residues. The theorem there has an O(1) per-lane carry error, not a statement of exact equality at arbitrary insufficient precision.

All type and lane limits here hold at a fixed finite scalar circuit and fixed mask data. The lane count tends to infinity before growing m. Entropies, KL divergences and logarithms use natural units.

## 2. Exact physical-type variational principle

### 2.1. Aligned label space

Use the exact two-page scalarization of the low circuit from campaign 15. With independent full permutations pi_j, reindex the raw scalar labels of constituent j by pi_j so that every page-2 vector is in common physical alignment. Page-1 vectors of constituent j are pi_j^(-1) of the corresponding coordinatewise values. At the shared controller sites either alignment is computable. The original physical outputs of different constituents can now be added coordinatewise, as can their exact quotient and mask functions. All fresh raw boxes are still independent per lane. This reparametrization is a bijection for each controller tuple. It does not move any holding site.

Let X denote the complete aligned raw scalar label (all original input digits and all independent fresh lattice boxes of the A constituents). Its finite alphabet script X is a Cartesian product. An additional high or prefix mask has a fixed full set of share choices conditional on X. Let Omega be the full finite scalar label space with the indicated share variables. With no masks it is just script X. The center retains the complete word in Omega^n and all pi_j. Conditional on any controller tuple, the full word ranges over Omega^n. A type nu is a rational probability distribution on Omega; for n nu integral, restrict the full word to the entire empirical type class. Controller labels still range over their full original alphabets.

This is a type of the **joint physical aligned label**, not separately a type for each constituent. In particular it keeps correlations between constituents' physical outputs and their actual aggregate mask shares. Noncentral page-1 registers can be in different alignments at the same site; any use of a joint scalar type for such registers below requires either a common alignment or local realignment with the appropriate controller.

### 2.2. Lane limits within types

Write C=S for the common controller holding set in the following normalization only; the holding core in Section 3 will be denoted K_c. For either geometric functional P=H,J, let
    t_P(n,nu)=P(T_n^nu)-A W(S) log(n!),
where T_n^nu is the actual type-restricted tensor with all stipulated masks and copies. Let t_P(n) denote the same normalization for the full word alphabet.

**Theorem 1 (distributed type variational principle).** For each rational type nu,
    phi_P(nu)=lim_{n->infinity, n nu integral} t_P(n,nu)/n
             =sup_{n nu integral} t_P(n,nu)/n
exists and is finite. On rational types phi_P is concave. The full lane limit satisfies
    L_P=lim_n t_P(n)/n = sup_{nu rational on Omega} phi_P(nu).       (1)

Proof. The list-dominance argument of campaign 15 continues to hold in a joint type block. For each tuple of fixed permutations sigma_j, right translating pi_j by sigma_j changes only the page-1 alignments by fixed local permutations. In physical aligned coordinates the entire scalar word, including mask shares, is unchanged. Thus it preserves the type restriction exactly. Summing all right translates of a controller list gives the full controller tuple list with a constant multiplicity. The t:twist sum estimate and subtraction of W(S) times the log list size prove normalized list dominance in the type block. This works in either field: revealing the list label to all sites forms a direct sum of equal-valued translated tensors, and the reveal bound gives the required lower price. The repetition index is a separate diagonal on S, since all noncontroller labels depend only on the controller tuple and the physical aligned word.

For lengths k,l and integral types nu_1,nu_2, restrict the controllers to preserve the two lane blocks and restrict the word to the Cartesian product of the two type classes. The resulting tensor is the tensor product of the two restricted tensors, by the coordinatewise nature of all scalar computations, aggregate shares and masks. It is a restriction of the controller-list tensor with full joint type nu=(k nu_1+l nu_2)/(k+l). Thus
    t_P(k+l,nu)>=t_P(k,nu_1)+t_P(l,nu_2).
For equal types this gives superadditivity on multiples of a common denominator, and for rational mixtures it gives concavity of the limits by taking arbitrarily large block lengths in the required proportions. All normalized values are bounded above by O_fixed(n): generate the controller diagonal and the type word at O, and reveal each noncontroller vector from O using its finite scalar alphabet to the n-th power. They are nonnegative: select one complete feasible word for each controller tuple at O and erase noncontroller registers. This produces exactly one term per controller tuple, including in characteristic q. Fekete's lemma proves the type limit and its supremum characterization. The same argument with full words gives the unrestricted lane limit.

The unrestricted tensor is the sum of the type blocks. Restriction at O gives each block, hence its price is at most the unrestricted price. In the opposite direction the full direct sum of the type blocks restricts to their sum; the source sum bound gives the maximum block price plus W(all sites) times the log number of types. There are at most (n+1)^|Omega| types. After controller normalization, divide by n and use t_P(n,nu)/n<=phi_P(nu) for each type. The overhead tends to zero at fixed finite data. This gives (1); the converse follows from the restriction lower bounds along the multiples for every rational type.

In particular this is an exact variational principle for the actual independent-controller high and prefix contexts, despite the distributed fresh variables. It does not give an entropy formula for phi_P itself.

### 2.3. A common type domain for different mask sets

When extra prefix shares are included only at O and their noncentral copies are omitted, they do not change the untyped tensor price. Their number of choices conditional on the old scalar label is constant, and they are a free single-site register. There is also a type-level equality. For a joint type nu on the enlarged scalar label space, let nu_old be its projection onto the old labels. Every ordered old word of type nu_old has the same number of completions to nu, by the multinomial counts within each old scalar symbol. At O reindex its completions by a uniform index of that cardinality. All old noncentral labels depend only on the old word and controllers. The additional index occurs solely at O, so the type block with the unused shares retained only there has exactly the price of the old type block at nu_old.

Consequently high-only H, high-only J with pads, and high-plus-prefix J with pads may all be compared on one joint type domain, by including unused share choices at O. If b_p is the prefix-mask baseline per lane and b_low=B_low/n, their limiting surplus is exactly
    lim_n (P_J(v)-d_high)/n
       = sup_nu phi_J^{hp,*}(nu) - sup_nu phi_H^{h}(nu)
                                           - b_p - b_low.       (2)
This is a difference of two maxima over a common domain. Replacing it by a maximum of pointwise differences would be invalid. Similarly, a uniform upper bound on a type-specific ordinary-copy marginal yields an upper bound for the unrestricted marginal, by subtracting the two maxima. A normalized mask marginal on a single type block need not be nonnegative, since that block restricts the free share choices while the subtracted baseline is still the unrestricted one. We use nonnegativity of normalized reads only on unrestricted contexts.

## 3. Conditional entropy reveal and the common-core penalty

### 3.1. Conditional ordinary copies in a type block

Let A0,B0 be finite-valued functions of a scalar aligned label, with the joint type induced by nu. Suppose their vectors in the same alignment are both held at a nonempty finite set U, and B0 is already held at a target set V. The conditional index of the A0 word given the B0 word has precisely N_{A0,B0}/N_{B0} possible values, where N denotes the corresponding projected type-class size. This follows by multinomial counting, and the count is constant over every ordered B0 word of its projected type. Use a fixed enumeration for each such word. The index is locally available at U, and decoding at V uses its existing B0. By t:reveal the ordinary increment of copying A0 to V is at most
    [W(U union V)-W(U)] log(N_{A0,B0}/N_{B0}).
This holds in any distributed context retaining those actual copies, with the stipulated common alignment. It does not require the conditioned variables to be independent. In the type limit it gives the bound
    [W(U union V)-W(U)] entropy_nu(A0|B0).                      (3)
When the source of the conditional index is only O, take U={O}; a copy of the side information is available at O from the full label. At controller sites the necessary alignment changes are local; no alignment of different page-1 controllers at an upper site is assumed. The same argument handles unconditional copying using the projected marginal type size.

### 3.2. Every original raw variable is available on a common core

For the retained low-digit circuit the actual primary geometry has
    K_c=K_com=conv{O,W0(-1,0),W0(-T0,-1)},
    W0=B^5000, T0=B^120, B=R_digit^C0, R_digit=m^100.
The axis and lower-plane controller holding set contains K_c. Every seed and every split input holding polytope U_s contains K_c. Both children of an exact split inherit U_s. Thus all independent fresh box values (the actual chosen fresh child of each split) are available on K_c, by convex-hull copying from their original holdings. All previous raw labels can be retained at the vertices of K_c and brought to the common physical alignment there, using the controllers. This is crucial: the variables are distributed at their other holding sites, and they are not co-held on the upper seed polytope K_in.

Set w_c=W(K_c)>0. For each original independent seed group use its fixed alphabet (e.g. the pair of q-ary pad and data vectors in each constituent, alphabet q^2 per lane). For an exact binary split s write a for the fresh vector in a coordinate box of side L_s in d_s dimensions, x for its exact input, b=x-a for the residual. Here d_s is the lattice rank of that split (one for the primary integer polynomial coefficients, d for an O_K split). Let X_s bound each integral-basis coordinate of x. Put
    U=U_s, K_a=U vee A_s, K_b=U vee B_s,
    a_s=log(L_s^d_s), b_s^+=log((L_s+2 X_s)^d_s),
    I_s=integral (min(h_A_s,h_B_s)-h_U)_+ dmu.
The alphabet bound for b includes the interval [-X_s-(L_s-1),X_s] in every coordinate. We use the source's actual finite exact boxes and fixed width parameters. Its common split nominal price per lane is a_s W(K_a union K_b). An explicit upper error is
    E_s=a_s I_s+[W(K_b)-W(U)](b_s^+-a_s).
The source split-error bound controls this expression: L_s is of order exp(h+g), X_s=O_K(exp h), and the second width difference is at most rad(B_s). These estimates agree with the source proof of a:split. Define E=sum_s E_s per lane. In the source active low circuits E=O(A/m^100), with constants from the summed birth estimates. No new CRT boxes have been substituted here. For uniform modular splits the same definitions use a_s=b_s^+=log|the split's full modular alphabet|.

Let B_0 be the per-lane sum of independent seed diagonal nominal costs and all split nominal costs, excluding the controller term. Include the optional independent pad allowance b_low in B_0 when the prescribed pad residues are copied. Deterministic local gates have zero price increment. For a set chi of high/prefix masks, write
    B_chi=sum_reads log|G| [sum_i W(K_i)-integral f dmu],
    C_chi=sum_reads log|G| integral f dmu.
These are per-lane quantities; the list K_i realizes each profile f. In particular for the high and prefix reads on F and vF, C_chi=[R-M+v M] I_F log q, with the appropriate absent terms omitted.

**Theorem 2 (distributed core-entropy penalty).** Let nu_X be the marginal on the complete raw scalar alphabet script X, and U_X its full uniform product law. For the actual exact integer circuit and either field P, every rational physical type satisfies
    phi_P^chi(nu)
       <= B_0+B_chi+C_chi+E
             - w_c KL(nu_X || U_X) - D_outer(nu) - D_share(nu),    (4)
where D_outer,D_share>=0 are explicit entropy deficiencies described below. In particular the coefficient w_c penalizes nonuniformity of the *entire joint raw law*, including correlations between different fresh variables and different constituents.

Proof. Construct the type tensor from its full word label at O and the independent controller diagonal. Follow the actual topological order of independent seed and split variables X_1,...,X_b. Before each birth retain the copies of all earlier raw variables on K_c in physical alignment; their controllers are available there. Use (3) to supply X_i on K_c conditional on X_{<i}, at per-lane price at most w_c entropy_nu(X_i|X_{<i}). Convert its alignment there to the appropriate original page. For an independent seed group, reveal its actual group to the original K_in from the core, paying at most [W(K_in)-w_c] entropy_nu(X_i). Any low-pad residue is exactly the pad label, copied from K_in at price at most its independent width allowance times its marginal entropy instead of log q.

For a split, X_i=a. Copy a from K_c to its full K_a at price at most [W(K_a)-w_c] entropy_nu(a). Its actual input x is held on U by the already performed exact deterministic gates; the residual b=x-a is available at all those sites. Copy b to K_b at price at most [W(K_b)-W(U)] entropy_nu(b). The full new-copy price per lane is therefore at most
    w_c entropy_nu(a|X_<i)
      +[W(K_a)-w_c] entropy_nu(a)
      +[W(K_b)-W(U)] entropy_nu(b).                         (5)
The identity W(K_a)+W(K_b)-W(U)=W(K_a union K_b)+I_s shows that (5) is at most the source nominal split cost plus E_s minus the core penalty w_c[a_s-entropy_nu(a|X_<i)] and the nonnegative additional terms
    [W(K_a)-w_c](a_s-entropy_nu(a))
      +[W(K_b)-W(U)](b_s^+-entropy_nu(b)).
These, the analogous seed marginal deficits at K_in, and any pad marginal deficit at its ordinary reveal width, constitute D_outer(nu). The construction need not assume the fresh variable independent of the preceding context in the type block. It uses only ordinary conditional copying with the full type data at O. All actual fresh labels and residual identities are retained. Auxiliary conditional index/core copies can be dropped at the end without increasing the value; deterministic labels at their required holding intersections are produced by local maps.

Sum the core penalties over the topological order. The raw alphabets are a Cartesian product and the conditional entropies sum to entropy_nu(X). Thus the penalty is exactly
    w_c [log|script X|-entropy_nu(X)]
        =w_c KL(nu_X||U_X).
This chain-rule penalty would be lost if we merely bounded each raw variable's marginal entropy separately. It applies to correlations created by type selection, even if all the individual raw marginals are uniform.

Finally attach every stipulated mask share u_i from O to its own holding K_i using its marginal type alphabet. Their total cost is at most B_chi+C_chi minus
    D_share(nu)=sum_reads sum_i W(K_i)[log|G|-entropy_nu(u_i)]>=0.
This is an ordinary-copy construction of the specified type tensor, not an assertion that its shares are fresh and independent within the type block. At fixed scalar data the logarithmic type-size errors divided by n vanish as n grows along type multiples. The construction and dropping auxiliary copies prove (4) in either coefficient field. No general characteristic-zero knowledge-maximum rule or Gaussian cut formula for nonlinear tensors has been used.

### 3.3. Concentration for all near-maximizing types

For the full unrestricted circuit, the independent birth comparisons give normalized base lane price >=B_0 in either field. The untyped masks have nonnegative normalized increments, hence
    L_P^chi>=B_0+B_chi.
If phi_P^chi(nu)>=L_P^chi-delta for any delta>=0, (4) implies
    w_c KL(nu_X||U_X)+D_outer(nu)+D_share(nu)
                    <= C_chi+E+delta.                       (6)
In particular let rho=sqrt((C_chi+E+delta)/(2 w_c)). Then the total variation distance between the actual uniform raw law and a near-maximizing type's raw marginal is at most rho, by Pinsker's inequality. For completeness one can lump into the event realizing total variation and its complement; relative entropy decreases under lumping by the log-sum inequality, and the binary relative entropy is at least twice the squared probability difference by its second derivative. This bound does not involve the cardinality of the full fresh-label product.

This is a restriction on the exact type variational problem (1): for any fixed positive tolerance delta_0 the supremum is unchanged if one restricts to raw marginals with KL<=(C_chi+E+delta_0)/w_c. Every sequence approaching the supremum eventually satisfies that restriction. It does not replace the raw marginal by exactly U_X, and it says nothing of that strength about the conditional distribution of the mask shares.

For the actual active-only low circuits, w_c>=W0 sqrt(T0^2+1)>=B^5120 (the hull contains the segment to its far vertex). With 0<=v<=1 and R=N, C_chi<=R log q and E=O(A/m^100). Choosing delta<=1 gives
    TV(nu_X,U_X)=O(sqrt(R/B^5120)).
Any function of raw labels inherits this TV bound. For the actual pad tuple, high quotient and prefix (P_pad,Z,p_z), their joint alphabet has at most q^(A+R) values per lane. On that alphabet the entropy difference from its distribution under U_X is at most H_2(rho)+rho log(q^(A+R)) for rho<=1/2: use a coupling differing with probability <=rho, condition on its mismatch event, and bound the remaining conditional entropy by log alphabet size. The same argument for marginal and joint entropies bounds any of their conditional-entropy differences by twice this bound. With the source B=m^(100 C0) and R=floor(m^(1+2xi)) this tends to zero, even before dividing by A. Thus H and J near-optimal types all give essentially the **same raw-function entropy law**, the law of the actual uniformly sampled distributed raw boxes. A type optimizer cannot obtain a leading advantage merely by changing the statistics of these raw functions. The very large holding widths of the original distributed circuit are used in this proof, rather than assuming all variables are held on K_in.

The entropy result is not a spectral evaluation. Even if the raw law and every share marginal are uniform, the conditional share law may be far from its freely sampled distribution. For example for any cyclic group of odd prime order q, take uniform raw z and three shares (z,z,-z). The sum is z and every individual share is uniform, while the conditional share entropy given z is zero instead of 2 log q for the full uniform share decompositions. The core and share-marginal penalties vanish for this law. This is an explicit limitation of (6), not a claim that such a type maximizes the source tensor. The actual mask shares and their distributed copying prices still require analysis.

## 4. Conditional terminal pivot: exact modular reduction of all other attachments

The following result is for a fixed uniform modular split circuit. It does not require that its large independent CRT components or its integer carry have already been made compatible with the original width bounds.

Let the full modular ring be script R=O_K/(q^R). Retain all its split-prime components in the modular copies, as required by campaign 12. Its projection onto the chosen component G_R is surjective. Suppose the final aggregate z (in script R^n) contains one terminal fresh split a in the form
    z=r+mu a,        b=x-a,
where mu is a fixed unit of script R (or an invertible lane map known to the controller at the center). The split input x and r depend only on nonpivot raw labels and controllers; the only nonlocal copies directly using a are its two terminal child holdings and the subsequent deterministic gate copies from those children. There are no further dependent fresh splits. All independent fresh boxes in this modular model are full uniform ring labels.

Such a pivot exists in a final-fan variant of the original low modular circuit. In the constant coefficient of a branch-II final product fan in the j=m constituent, the final scalar multiplier is -beta_m/alpha^m, a unit of O_K. The final filter retains some regular bins (for any accepted pair the exact 1/m convex combination lies in a regular bin) and discards the nonregular bins. Choose adjacent retained/discarded leaves in the positive semicircle, group them as terminal siblings, and split the grouped list in a balanced tree. This is a logarithmic-depth fan with the same off-sector wall property. Orient the terminal split so the retained child is fresh. Choose these walls consistently across lanes and polynomial coefficients for that fan. Its constant coefficient is then a terminal unit term of z. If a particular unmodified tree does not have such siblings, use this stated local tree modification. We prove the reduction for this uniform modular model with the indicated pivot, not a claim that all original exact box distributions are uniform modulo q^R.

Let U_0 be the completed nonpivot context, with the pivot's dependent deterministic copies omitted until the end. U_1 has the prescribed ordinary pad residue copies too. The center retains all nonpivot labels. Let chi be no masks, just the high quotient h(z) on F, or that high read and the prefix p_z on vF. Here h(z) and p_z are formed after projection onto G_R.

**Theorem 3 (single terminal pivot identity).** Replace the pivot's central independent uniform label a by z, using a=mu^(-1)(z-r). This is a local central bijection for every fixed nonpivot label and controller tuple. The full uniform z is independent of all nonpivot labels and controllers. The pre-pivot tensor in either field is precisely
    U_e tensor M_chi,  e=0 or 1,
where M_chi is the independent uniform label z at O with the indicated mask copies. All nonpivot attachments are now unconditioned by the aggregate masks. Conditional pivot attachment is just the ordinary addition of the deterministic vectors mu^(-1)(z-r), x-mu^(-1)(z-r) on their two original holding sets, followed by local computations. It may have a different price from a fresh split; no estimate based on fresh independence is applied to it.

Proof. Conditional on any nonpivot tuple, multiplication by the unit mu followed by translation by r permutes the full additive ring word alphabet. All previous noncentral copies are functions of that nonpivot tuple, including the independent controllers. Given z the external share choices depend only on z and independent additive mask variables. Thus the full central label and every nonpivot/extra-mask register factor exactly as claimed. All later deterministic copies that use a can be produced after both children are attached. This proof neither fixes the controller nor assumes that it can be copied to upper mask sites. It also does not discard complementary CRT components. Independence of z holds for the full ring, not only for its chosen ideal quotient.

For the primary integer polynomial coefficients the uniform modular fresh variable can instead have alphabet Z/q^R. In that case project the aggregate onto G_R and reindex by its projected z. The map Z/q^R -> G_R induced by the inclusion of integers is an isomorphism: the split unramified prime has local degree one, and the kernel of the integer reduction is q^R Z. Multiplication by the projected unit mu is a bijection as well. Thus the projected z determines the original modular pivot coefficient given the nonpivot labels. Its uniformity and the factorization remain exact. All nonpivot rational-modulus coordinates are retained, and any other ideal components of dependent outputs are reconstructed after attaching the children. The full-ring uniformity assertion of the preceding paragraph is for full-ring fresh variables, not a claim that a single integer coefficient spans a degree-d ring.

On G_R the balanced decomposition of uniform z into (p_z,h(z)) is a bijection onto G_M x G_(R-M). Hence the two are independent full uniform group labels in the independent factor M_chi (other ring components stay at O). The source diagonal-read formula evaluates the exact pre-attachment prices:
    P(M_h)  = n [B_h+(R-M) I_F log q],
    P(M_hp) = n [B_h+B_p+(R-M+v M) I_F log q].                (7)
These formulas are common to H and J, with B_h,B_p the corresponding per-lane mask baselines. Denote the ordinary increment of attaching the pivot children, in the context U_e tensor M_chi, by C_{P,chi}^e. It is nonnegative by forgetting the added copies. In the no-mask case the usual unconditioned split nominal interval applies after reindexing back to a. We make no such assertion for C_{P,h} or C_{P,hp}.

Let B_low be the total ordinary pad allowance for the modular context, and define
    d_rest=H(U_0)+B_low-J(U_1).
It is nonnegative by residue reduction and reveal. All the nonpivot raw variables are fresh in U_e, and the seed pad reveal is an independent diagonal increment before the births. If E_rest is the sum of the nonpivot modular split upper errors per lane, their common nominal intervals give
    0<=d_rest<=n E_rest.
Here for a modular split the error is log|script R| I_s; no conditional attachment error is being charged to the other splits. Define d_high^mod and P_J^mod(v) for the fully attached modular high-mask and prefix contexts as in Section 1. By (7) and exact additivity before the pivot,
    d_high^mod = d_rest+C_{H,h}^0-C_{J,h}^1,                  (8)
    P_J^mod(v)= n M v I_F log q+C_{J,hp}^1-C_{J,h}^1.        (9)
The high deficit is nonnegative and the normalized conditional prefix is nonnegative by the source reveal/reduction and t:read rules. The actual joint price difference is therefore
    P_J^mod(v)-d_high^mod
       = n M v I_F log q-[C_{H,h}^0-C_{J,hp}^1]-d_rest.      (10)
This is exact at finite n. All fresh-variable correlations with the external aggregate masks have been localized to **one** terminal deterministic pair. Its conditional inputs r and x still contain distributed labels from the other branches, so this is not yet a cheap bound on its price. The type theorem and (3)--(5) are valid upper bounds on its actual type-specific copying costs, with side information at the corresponding sites. They do not by themselves identify the difference of H and J conditional costs.

## 5. A large mandatory prefix cancellation at the pivot

Assume the modular circuit has the low free-correction certificate of the original digit contract modulo alpha^M:
    z - sum_{j=m}^{M-1} beta_j o_j
is stably known on s_+ in J after the pad residues. This is the lower-coefficient derivation of t:prop and the source low correction proof: it uses additive and biadditive identities in the quotient group, the filter's slope confinement, the walls of each leaf and the controller support. Those congruences and holding bounds survive reduction and the indicated balanced terminal-fan grouping. The argument is in characteristic q and applies also in the high-conditioned context. We do not assert other-prime admissibility of the modular ring model.

The conditional prefix p_z can then be replaced for equal normalized J read cost by the residue of sum beta_j o_j in G_M, using the stably free difference and two orders of reading. This latter signal belongs to the subgroup (alpha^m)/(alpha^M) of cardinality q^A. Decompose its full G_M shares at precision m as in campaign 09. The prefix-zero share read is pure baseline (its sum is zero); the remaining conditional high-share read uses the group of order q^A. Its normalized increment is at most n A v I_F log q by t:read, even though its conditional input also includes an integer carry determined by the first shares. Thus
    0<=P_J^mod(v)<=n A v I_F log q.
Combining this with (9) proves the mandatory cancellation interval
    n m v I_F log q
       <= C_{J,h}^1-C_{J,hp}^1
       <= n M v I_F log q.                                (11)
This is a large effect at scale nm, even though the relevant final excess in the near-linear candidate is only scale nA. It is compatible with the exact pre-attachment statistical fact that the full high and prefix of z are uniform independent of each other **and of every nonpivot raw label**. Consequently the positive co-held nonlinear uniformity condition of campaign 15 cannot be applied merely to the independent uniform aggregate supplied by a modular pivot. Its final two child holdings and their residual input correlations are essential. The large cancellation is forced by the actual correction certificate, regardless of any statistical uniformity of the aggregate.

The sign criterion (10) now requires distinguishing C_{H,h}^0-C_{J,hp}^1 from n M v I_F log q at order nA, not estimating each of many fan attachment costs separately. The core entropy theorem says that the raw distributions at all near-optimal type blocks of the original exact contexts are close to their actual uniform product law. Together these results eliminate two possible uncontrolled aspects, adversarial type drift of raw labels and the need to condition polynomially many final split births one by one. Neither result determines the remaining spectral information cost of the pivot.

## 6. Exact balanced-representative pivot at bounded-carry precision

The uniform modular pivot is not the only way to obtain the factorization. It suffices to modify **one** exact terminal fresh variable. All other fresh boxes can be the original integer boxes at their original parameters. We give a width-compatible construction in a fixed number field K, including d>1. This uses a unit-scaled ideal fundamental domain, since a rectangular integer box of side q^R is generally too large at precision R for d>1.

### 6.1. Balanced-domain exact split lemma

Fix an integral basis of O_K and use its coordinate max norm. Let Lambda_R be the matrix of multiplication by beta_R, with absolute determinant q^R. Its operator norm is O_K(q^(R/d)) and its inverse norm is O_K(q^(-R/d)), by the balanced embedding bounds and equivalence of norms. The fixed representatives D_R from a:balanced are the lattice points in the half-open parallelotope Lambda_R C, where C is a coordinate unit cube centered at zero with the prescribed rounding boundary convention. Its exact cardinality is q^R.

Let mu be an integral unit, and choose a uniformly and independently from mu^(-1) D_R; this is also a representative system of G_R. If an exact input x is held on U and its coordinates are bounded by X, set b=x-a and attach the two children on K_a,K_b as before. Put
    epsilon_R = [W(K_b)-W(U)] d log(1+C_K ||mu|| (X+1) q^(-R/d)),
where ||mu|| is the induced operator norm of multiplication in the chosen integral basis and C_K is a fixed field/basis constant. In either field and every pre-context retaining x with the new label a fresh, the split cost per scalar lies in
    [R log q W(K_a union K_b),
     R log q W(K_a union K_b)+R log q I_s+epsilon_R].          (12)

Proof. Reduction modulo alpha^R of both children gives every pair of group shares of x once per old label, since a is a full representative system. The common baseline and nonnegative normalized increment give the lower bound exactly as in a:split.

For the upper bound the residual b lies among the lattice points in the reflected parallelotope -L C enlarged by the coordinate box [-X,X]^d, where L is the matrix mu^(-1) Lambda_R. Put disjoint coordinate unit cubes around those lattice points. Their union is contained in -L [-1/2,1/2]^d plus [-X-1/2,X+1/2]^d. Pull this set back by L^(-1) and bound it by a coordinate cube of side 1+C_K ||mu||(X+1)q^(-R/d). The volume bound, using |det L|=q^R and ||L^(-1)||<=O_K(q^(-R/d))||mu||, proves that the residual alphabet has at most
    q^R [1+C_K ||mu||(X+1)q^(-R/d)]^d
values. Revealing a on K_a costs R log q W(K_a). The residual can be computed at U, then revealed to K_b at the alphabet bound times its width increase. The same support identity used in the primary split lemma gives (12). This proof works even if a's coordinates are highly anisotropic due to the unit. No uniformity of the other fresh variables at modulus q^R is required.

### 6.2. Construct an exact terminal pivot without a large final carry

Choose the terminal retained/discarded pair of Section 4 in the first active low digit's branch II, with the same fan bin partition, source wall property and logarithmic-depth balanced tree. The entire exact nonpivot circuit can be fixed before the new terminal constant-coefficient variable is sampled. Choose its wall and nonpivot box parameters by the usual source split estimates. In particular one may require the overlap integral I_s of this terminal split to be O(B^-900) using the source fan error construction (or choosing sufficiently long polynomial-size symmetric walls). The other scalar coefficients of that fan can use the same walls. Rechoosing a terminal sibling pair keeps the depth O(log b_f); the source estimates depend on this depth and on the walls, not on the precise pairing tree.

Let z=r+mu a be the actual exact tagged aggregate, mu=-beta_m/alpha^m, and x the terminal coefficient input. Here r and x are independent of the pivot label. The unit mu may have very unequal embeddings, so using unscaled beta_R reps directly for a would not suffice for a bounded carry. Instead take
    c uniform in D_R,       a=mu^(-1)c,        b=x-a.
Then z=r+c exactly. Only this terminal coefficient split is changed to a split in O_K; the original other coefficient and earlier integer splits remain as they were. Its residue arithmetic and its exact linear identity are unchanged in the chosen ring, and no subsequent product or fresh split uses it. Later deterministic sums are integral.

Choose R>=M after the nonpivot data are fixed. The source low-circuit nonpivot width bounds give log widths of x and r of O_K(m log^2 m), including the sum of A scaled tagged outputs. The norms of multiplication by mu and mu^(-1) have log O_K(m), since alpha is fixed and beta_m balanced. The relevant wall-radius logarithms are O(log B). Thus one can choose
    R=O_K(m log^2 m)
large enough that r, y have embeddings O_K(q^(R/d)) and
    [W(K_b)-W(U)] ||mu||(X+1) q^(-R/d) <= m^-100.
For instance require cR=(R log q)/d to exceed the logarithms of the preceding magnitude bounds and the logarithm of the displayed numerator by 100 log m plus a field constant. This choice is independent of lane count. The first error in (12) is o(m^-100) with the chosen I_s, and the second is O_K(m^-100). The modified split therefore has a small common nominal increment error in unconditioned contexts. Its exact child widths are O_K(m log^2 m), including the factor mu^(-1), and the exact aggregate z=r+c has all embeddings O_K(q^(R/d)).

For the original active-only assembly, now share w=y-z modulo alpha^R and keep its exact carry (w-sum_i U_i)/beta_R. The new carry has embeddings O_K(1) by the balanced representative bounds, so its integral-basis alphabet per lane is bounded by a field constant. This achieves width-compatible pivot integration without padding the other splits at q^R. It is an exact modified candidate, not a full modularization of the unmodified original boxes.

The source tag and lower-coefficient propagation arguments require the exact split sum, the bin confinement and walls, the controller holds and the unchanged low premises. They still hold for this terminal split in O_K and the unchanged other arithmetic; changing a final constant coefficient's fresh alphabet is not used in the universal tag induction. The exact output y still has the required original height, its sharing identity and bounded carry give the same tag-admissibility proof as in campaign 09, and the low data and their geometry are unchanged. In particular this is an exact near-linear tag-admissible active-only variant with C/n=O(A m^(1+xi)). We need not claim that the digit theorem's separate residue-read lower bound has been re-established for the reselected fan tree; the unmasked excess ledger and the lower-coefficient correction certificate suffice for the criterion below.

### 6.3. Exact periodic factorization and the full excess criterion

With the modified pivot, replace its central label c by g=z mod alpha^R. Given r, the map c -> r+c mod alpha^R is a bijection from D_R onto G_R. Thus g is uniform independent of all other exact raw labels and of the controllers. The old c is uniquely recovered as rep_R(g-r). No other exact label has been reduced. External high and prefix reads depend only on g and their independent share choices. All nonpivot exact copies and any pad reveals therefore factor with the independent mask tensor M_chi, exactly as in Theorem 3.

The remaining deterministic exact copies to attach are
    a=mu^(-1) rep_R(g-r),
    b=x-mu^(-1) rep_R(g-r),
and dependent final gate copies. Use C_{P,chi}^e for their ordinary prices in these exact contexts. Equations (7)--(10) hold literally with exact nonpivot U_e and exact pivot children. The nonpivot d_rest is bounded by its original summed exact birth errors. By the same lower-coefficient correction modulo alpha^M, (11) holds for the exact pivot too. There is no modular comparison error in these identities.

Finally campaign 11's independent-output elimination and bounded-carry comparison apply at the width-compatible R just chosen. For the **exact** balanced-pivot active-only assembly,
    n e_v = n M v I_F log q-[C_{H,h}^0-C_{J,hp}^1]-d_rest
                                      +O_K(n)+o(n),          (13)
with C_{J,h}^1-C_{J,hp}^1 in the interval (11). All actual exact distributed nonpivot variables remain in these prices. The O_K(n) is the bounded carry error of the unmasked assembly comparison, and the collar error is o(n) at this precision. The enormous nm-scale cancellation is now forced in an actual width-compatible arithmetic candidate. Its nA-scale remainder is still open.

The type-core estimate (4) also applies to this variant, using a_s=R log q and the residual alphabet bound in (12) for the pivot. Its proof used alphabet sizes, holding copies and exact arithmetic, not the rectangular shape of the fresh box. Thus both the original exact and the new balanced-pivot exact variants have concentrated raw type optimizers. We have integrated the **single-pivot approach** at a bounded-carry precision; the general CRT-padding integration of campaign 12, which seeks to modularize every fresh split at that precision, remains unproved.

## 7. Status and continuation

PASS: exact concave physical-type variational principle for distributed labels and multiple independent controllers; constant-fiber projection to a common type domain for different masks; conditional-entropy reveal bound retaining actual alignments; joint raw-label entropy rigidity for the actual exact low circuit, with explicit near-uniformity and raw-function entropy error; modular terminal-pivot factorization; balanced ideal-domain exact split bound and width-compatible **exact** terminal-pivot integration; exact high/prefix conditional-price ledger and the mandatory nm-scale cancellation from the source free-correction certificate.

OPEN: evaluate the conditional two-child spectral price difference in (13) to order nA, preserve a positive remainder, and if desired integrate the separate full CRT modularization of campaign 12. No sign for the actual active-only excess (original or balanced-pivot variant) and no universal quadratic barrier are proved. Type concentration is a distributional restriction, not an evaluation of spectral prices. The conditional mask-share law can remain nonuniform, as the explicit example after (6) shows.

Next mathematical target: compare the two deterministic pivot child-copy prices in (13), at their shared input holding set and the remaining share sites. The balanced-domain pivot retains the exact original nonpivot split labels while its independent periodic read has an exact price. Conditional entropy routing on concentrated raw types is available as an upper bound, but a matching H/J comparison at order A per lane is needed. Any proposed comparison must preserve (11) and must not infer finite-mask saturation from pre-pivot uniformity.

## Reproduction

Run node check.mjs. Exact finite regressions verify joint physical type invariance under independent right translations, type-class projection and conditional-fiber cardinalities, block/type concatenation, the raw entropy chain-code cardinality identity, the uniform-raw/uniform-share-marginal counterexample, terminal unit-pivot bijections including a complementary CRT component, exact balanced ideal representative enumeration and lattice-enlargement inequalities in a quadratic split-prime example, bounded exact carries and the exact two-site conditional-price ledger/cancellation inequalities for a modular or exact pivot diagnostic. The tests do not instantiate the huge original circuits, evaluate general geometric spectral functionals, certify universal tag algebras or replace the analytic proofs. No Lean compilation or independent certification of the source lemmas was performed. No GPU/QPU/Colab or paid compute.
