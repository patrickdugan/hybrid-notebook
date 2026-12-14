# ARITH-AMPLIFICATION-13: aggregate transfer without accumulated high carries

2026-12-14. Parent 3f7cfe2a1c2b0a207d72ea060feb0b2625595ccf (PR #152; push and PR offline replay CI passed).

We prove an aggregate high-quotient transfer law whose error is independent of the number of fans, digits and scalar summands. A mixed-precision identity then replaces the conditional prefix by a full additive read and permits simultaneous angular-cell transfer without paying a carry for each cell. The modular final fans can be grouped exactly, including in the presence of an aggregate mask. There is a concrete obstruction to applying the angular-cell argument to the actual variable-permutation branch: the published controller's lower-half-plane holding set gives zero depth under the naive biadditive profile rule on every subprofile of the aperture. The joint near-linear/positive-excess gate remains open.

## 1. Source, notation and scope

Primary source inspected at commit 0a7d702ba75db81ba09de7600adeefcd637588c1 of openai/math, blob d2783a3cb8cda729d9eec750c3a06c4036ba12ce:

https://github.com/openai/math/blob/0a7d702ba75db81ba09de7600adeefcd637588c1/preprints/The-extended-Riemann-hypothesis-for-Dedekind-zeta-functions-December-11-2026/build/main.tex

Relevant labels: a:balanced (2130--2166); t:reveal, t:read, t:baseline, t:diagonalread (3080--3398); t:marginal and t:knowledge (3411--3606); a:chosenprofile (7134 onward); a:split and a:fan (7590 onward); t:gates, t:born, t:prop (8862--9337); t:transfer and t:power (9337 onward). We use the published finite-read and geometric-copying results as mathematical inputs. The maximum and biadditive knowledge rules are invoked only in the residue-field functional J. No independent certification of the primary manuscript is claimed.

Let q be the fixed completely split digit prime, alpha the principal prime of the fixed number field K of degree d, and G_R=O_K/(alpha^R) the cyclic additive group of order q^R, also a ring. For integers 1<=M<R let G_M be its low quotient and G_{R-M} the high group. Use the source's fixed balanced representatives b_M(x)=rep_M(x), integral generator beta_M of (alpha^M), and define
    p(x)=x mod alpha^M,
    h(x)=(x-b_M(x))/beta_M mod alpha^(R-M).
Here h is a digit-extraction function, not the field automorphism in the primary tag test. It is well-defined on G_R; changing the integral representative of x changes the numerator by a multiple of alpha^R. It is not an additive homomorphism. Balanced representatives and balanced generators give a field-dependent constant c_K such that for any congruence x=sum_{i=1}^k u_i in G_R, the integral carry
    c=(sum_i b_M(u_i)-b_M(x))/beta_M
has at most C_K(k)=(c_K(k+1))^d possible values, uniformly in M,R. Indeed its embeddings are bounded by O_K(k+1), and the inverse integral-basis embedding bounds each integer coordinate by O_K(k+1). Increase c_K if necessary. Then
    h(x)=sum_i h(u_i)+c in G_{R-M}.                       (1)
All sums in congruence identities are group sums, even if original exact values have arbitrary large widths.

D=(1,0), s(P)=D.P, s_+=max(s,0), dmu is half arc length on the unit circle with integral s_+ dmu=1. A nonnegative homogeneous PL profile f=min_{i=1}^k h_{K_i} uses polytopes K_i containing O; R_P(x;f|X) is the normalized finite-read increment of a value x in its indicated group over centered context X in functional P=H or J. For vectors, use a read per lane, and write R for their joint increment; auxiliary carries are vectors with at most C^n values. In all proofs below a stably free read means a normalized zero-increment read which stays free under the relevant extensions retaining its labels and identities. For a held value on U and profile f<=h_U this follows for either field from t:read and an available ordinary copy. For sums and fixed additive homomorphisms of such values on a common profile it follows for either field by making their free reads on the same K_i, adding locally at all share sites, and changing the order of free additions. This does not invoke the maximum rule in H.

## 2. The single aggregate carry theorem

### 2.1. Extracting the high quotient of a free read

Suppose x is stably readable for free on f<=s_+ with a realization using k shares. Then
    0<=R_P(h(x);f|X)<=n log C_K(k).                       (2)
Proof: append the free G_R read of x using the chosen list. Its shares u_i obey the congruence (1); h(u_i) is a local function at each corresponding share site. Copy the single vector of aggregate carries c at D from the full center, at cost at most n log C_K(k) by t:reveal. Its read on f is free, because the copy at D supplies s_+. Thus h(x) has an available additive decomposition using the h(u_i) and this carry. Its read is free in the enlarged context, by concatenating lists and t:read (the concatenated minimum is f). Change the order of all additions and use nonnegativity. The bound does not depend on how the original free read of x was certified, except for its validity in the context. In particular there is no carry for each summand used to produce x.

### 2.2. Transfer across a freely readable aggregate

Suppose r+d=x in G_R^n and d is stably readable on f<=s_+ with k shares. Then for either field
    R_P(r;f|X)=R_P(x;f|X),                              (3)
and
    |R_P(h(r);f|X)-R_P(h(x);f|X)|
         <= n log [C_K(k) C_K(2)].                      (4)
For (3) use the free read of d and compare the two orders of reading r and x. For (4) append the free read of d with its k shares. The first carry is the one in (1) for those shares and d. The second is the carry for r+d=x. Copy both carry vectors jointly at D; their joint alphabet is at most [C_K(k) C_K(2)]^n. In this extension the difference h(x)-h(r) has a free read on f. The two increments are equal in that context. The auxiliary additions cost between 0 and n log[C_K(k) C_K(2)] in either order after either candidate read, since the d read is stably free. Subtract the two joint-price identities, using the identical auxiliary data in both contexts, to prove (4). This is an absolute difference bound, not two independent one-sided bounds to be added.

For example, take r=sum_t L_t r_t, x=sum_t L_t x_t, d=sum_t L_t d_t for a finite collection of splits r_t+d_t=x_t. Here the L_t may be fixed ring-linear maps (including integer weights and fixed signed permutation matrices); or may depend on existing labels provided the required coefficient matrices are locally available at every vertex of every K_i in one common realization of f. If each d_t is stably free on that common profile, append all those free reads using the same list and sum their L_t-weighted shares locally. This is an available decomposition of d with k shares, so its read is stably free. Apply (3)--(4). In particular the error in (4) is independent of the number of t, the number of active digits, the sizes of the weights, and the number of their original fan leaves. The carry is computed only after the weighted sums have been formed in G_R. Multiplying separate bounded integer carries by potentially enormous weights would not give this estimate.

For the assembly profile F the source uses k=3; in this case the bound is O_K(n), hence o(nA) when A=floor(sqrt(log m)) tends to infinity. The proof has no extra factor log(number of fan leaves). If an application cannot supply the residual aggregate freely on the common profile, this theorem does not supply that missing premise.

## 3. Exact grouping and conditional transfer of final modular fans

In the periodic modular model of campaign 12, take the fresh variable at each binary split uniform in G_R. All later deterministic operations commute with the reduction. In a fan tree with b leaves, given an input x and a fixed orientation, the map from its b-1 independent split variables to the leaf values w_1,...,w_b with sum x is a bijection. At each node the children sum to the node, so reconstruction up the tree gives its old split variable. Each interior copy of a subtree sum is a local function of the leaves of that subtree on their inherited holding sets: all descendant leaves inherit the node's holding points, including any free convex-hull copies needed. The full center contains all these data and permits the corresponding central relabeling. Thus the modular fan tensor is locally equivalent to the leaf read of x on the leaf holding polytopes, with its exact subtree copies redundant.

Partition the leaves into retained and discarded sets R_t,D_t, and write r_t=sum_{R_t} w, d_t=sum_{D_t} w=x_t-r_t. For each fan with both sets nonempty the following is an exact reparametrization:
- r_t is uniform in G_R conditional on the input;
- the retained leaves are a finite read of r_t on their polytopes;
- the discarded leaves are a finite read of x_t-r_t on their polytopes;
- the two lists of free share choices are independent given r_t,x_t.

This follows by counting: the fiber for fixed r_t has |G_R|^(|R_t|-1+|D_t|-1) assignments. It holds for the full vector across lanes. Empty groups are treated as the constant zero and the other group as x_t. The prices of the two leaf reads, after subtracting their baselines, depend only on
    g_{t,R}=min_{leaf in R_t} h_leaf,
    g_{t,D}=min_{leaf in D_t} h_leaf.
This replacement of leaf-list realizations is legal inside any context with extra copies/masks depending on the original labels and group sums: order the extra context before the two independent leaf reads and use t:read's profile independence. Other groups' masks depend on the corresponding sums rather than the first group's particular decompositions. No assumption that the leaf copies themselves are independent after attachment is made. This is an exact reduction of the modular final-attachment price to grouped fan reads and a joint aggregate mask, not a replacement of the exact integer arithmetic tag circuit.

For a collection of final fans, suppose a weighted aggregate r=sum_t L_t r_t in G_R^n has at least one nontrivial fan with L_t surjective for each fixed base-label assignment. For independent final split variables, r is then uniform in G_R^n conditional on all earlier labels, even with label-dependent permutation matrices. One surjective term suffices because its retained sum is uniform independent of every other term conditional on the base. Before final attachments, one may reindex the center by r and an index of its equally large fibers. This is a central local bijection: the fibers have constant cardinality, since the other label choices and the size of the surjective term's kernel are fixed. Consequently a pre-read of h(r) on f is independent of the earlier context and has normalized price n log|G_{R-M}| integral f. A pre-read of the full r instead costs n log|G_R| integral f. In the actual modularized low circuit the final constant polynomial coefficient at j=m has multiplier beta_m/alpha^m, a unit. The outer controller of branch I is invertible per base assignment. Therefore the uniformity hypothesis holds if at least one final product fan has both a retained and a discarded leaf; the source's nonzero residue-read guarantee requires nonempty retention, and nonregular bins are discarded. This observation applies to the modular circuit with full uniform split boxes, not to the distribution of exact high quotients of arbitrary original integer boxes.

For a field K of degree greater than one, the CRT comparison in campaign 12 actually uses all integral coordinate residues modulo the rational integer q^R, not just the single ideal quotient G_R. Do not discard those other coordinates in comparing spectral prices. Since q splits completely, the finite ring O_K/(q^R) has the G_R component and complementary components. The fan grouping holds on this full ring with its full uniform fresh labels. Reduction to G_R gives the same aggregate congruences used in (3)--(4), and the surjective term gives a uniform G_R aggregate conditional on the earlier labels. Formula (5) uses B,E for the *full* modular attachments and the stated pre-read price for the projected G_R signal. All the other modular copies remain part of the context. The theorem does not equate the price of the single-component circuit with that of the full modular circuit.

### Conditional price law for the aggregate

Let X be the earlier context before final fan attachments. Suppose all final attachments with fresh independent modular choices have common nominal price B and error in [0,E] in every context containing the inputs and not conditioned on their fresh choices. Such B,E follow from t:read for each binary node: B is the sum of the split baselines, and E is the sum of log|G_R| times the positive support overlap beyond each old input holding support. Deterministic local copies contribute zero. Let T be the context after all attachments. In this paragraph use a uniform aggregate r as above and an earlier-context value x, and suppose in T the aggregate residual d=x-r has a stably free read on f<=s_+ with k shares, including after extra masks. Set C=n log[C_K(k) C_K(2)].

Let Delta_cond,HQ(X) be the attachment increment when h(r) on f has already been read before attachments. Then in either field
    Delta_cond,HQ(X)
      = B - n log|G_{R-M}| integral f
          + R_P(h(x);f|X) + eta + epsilon,
    0<=eta<=E,   |epsilon|<=C.                           (5)
Proof: compare attachment then h(r) read versus pre-read then attachment. The post-attachment read transfers to h(x) by (4). Read h(x) before attachments instead: it depends only on earlier labels, so the original unconditional nominal interval [B,B+E] applies in that order. Subtract the independent pre-read cost. This proves (5). For a full r read replace the high group by G_R and set C=0, using (3).

For an earlier pad-copy extension X' satisfying the same free-residual hypothesis and retaining the inputs, subtract (5):
    |[Delta_cond,HQ(X)-Delta_cond,HQ(X')]
        -[R_P(h(x);f|X)-R_P(h(x);f|X')]| <= E+2C.       (6)
In particular the leakage comparison has O_K(n) carry error for the full aggregate with f=F, regardless of the number of final fans. In the modular approximation of campaign 12 the additional exact-attachment discrepancy is bounded by the corresponding E_cond. Neither (5) nor (6) asserts that the actual aggregate residual is readable on F or that its input high quotient discloses the pad. They specify the exact sufficient condition and the remaining input-information quantity.

## 4. Mixed precision: remove all per-cell high carries

We can use a different reduction even without the residual hypothesis of Section 3. For an arbitrary circuit-only value z in G_R^n and profile f<=s_+ realized by k shares, write Jnt_P(p(z),h(z);f) for the joint normalized increment of the two reads at the same f (not a sum of their unconditional prices). Then
    |R_P(z;f|X)-Jnt_P(p(z),h(z);f|X)|
           <= n log C_K(k).                             (7)

Proof: split the full G_R share read by taking each share's balanced low representative u_i and its high quotient. As in campaign 09, the old basis alphabets are bijective to these two registers. The low shares sum to p(z); the conditional high shares sum to h(z)-c, with
    c=(sum_i u_i-b_M(z))/beta_M.
This integer carry has the bounded alphabet C_K(k). The low part is a finite read on G_M, and the high part a finite read on G_{R-M} conditional on the low share choices. Their baselines add exactly. In the context after the low read, copying c at D permits the two high reads of h(z)-c and h(z) to be interchanged for equal normalized cost in the enlarged context; removing the common carry copy changes the difference by at most n log C_K(k). This proves (7) for arbitrary contexts including pre-existing correlated masks. Neither field needs the maximum rule.

Now let the high quotient h(z) already be read on F, and put f=vF, 0<=v<=1. The high read at f is free in every extension retaining the F-share decomposition by t:read's profile comparison. Thus (7) gives
    |R_P(z;vF | X with h(z) read on F)
         - R_P(p(z);vF | X with h(z) read on F)|
             <= n log C_K(3).                           (8)
The constant is for the source's three-share list scaled by v, not a bound growing with the number of fans or angular cells.

In the active-only setting of campaign 11, z=sum_active z_j is the actual tagged sum, X_* includes the low residues and X_*^Z the read of Z=h(z) on F. The conditional prefix capacity P_J(v) can therefore be replaced by the full additive read of z mod alpha^R at vF over X_*^Z with O_K(n) error. The actual leading criterion becomes
    n e_v = R_J(z;vF|X_*^Z)-d_high+O_K(n)+o(n).         (9)
At v=1 it also gives
    n e_1 = R_J(z;F|X_*)-R_H(h(z);F|X_H)
                 -d_birth+O_K(n)+o(n),
where d_birth=H(X_H)+B_low-J(X_*)=o(n). This follows by computing the full additive read and high/prefix joint increment in the two orders using (7). The v=1 formula is a geometric diagnostic, not a claim that the primary arithmetic entropy bound applies at that depth.

The crucial feature of (8) is that every angular localization downstream can use ordinary additive group identities for the full z. It pays the high/low digit carry only once. Separating the high quotient in each angular cell instead would generally cost a factor equal to the number of cells.

## 5. Joint angular-cell transfer for constant coefficients

Consider the modular final fan circuit with a common finite partition of the circle into open angular cells C and their boundary rays, as in the source. Each fan leaf's holding support is >=D0||P|| off its open sector, with D0>=1. Each final retained sum selects whole leaves according to the fixed geometric filtering rule. First consider constant ring-linear maps L_t in the aggregate, or fix the controller as a particular permutation (a restricted tensor, not the original variable-permutation circuit). Define
    x_C = sum_{t: C is retained in fan t} L_t x_t.
This is a circuit-only upstream function of the final product inputs; it does not depend on the final fan choices. The coefficients may include all integral polynomial-evaluation scalars and all active digit multipliers.

For any profile f_C<=vF supported in the closure of C and zero on its boundary, the difference
    r-x_C
is stably readable for free on f_C in the final attached context. Indeed, for a fan where C is retained its contribution is minus the sum of all discarded leaves; otherwise it is the sum of all retained leaves. Every leaf used in either expression is outside its open sector on the interior of C. There its support dominates f_C, since f_C<=s_+<=||P||. Elsewhere f_C is zero. Therefore every required term is freely readable on f_C. Realize those free reads on one common list for this cell; sum them locally with the constant coefficients. This uses only holding copies, additive operations, and t:read in either field. It remains true with arbitrary external masks, including the aggregate high-quotient mask, as long as the original copy identities persist.

Consequently for any finite family of such profiles:
    Jnt_P({r on f_C}_C | X_post)
       = Jnt_P({x_C on f_C}_C | X_post).                 (10)
Append all the free difference reads and use additive decompositions in the two orders; nonnegativity allows dropping the difference reads. This is a joint identity, not a sum of unconditional marginal prices. All auxiliary reads are of the full group G_R. There is no high-digit carry for an individual cell.

### Recover the full profile in J

Choose f_C^L=min(vF, L(ell_C^-)_{+}, L(ell_C^+)_{+}), where the two linear forms delimit a pointed open cell and are strictly positive inside it. If a cell is a semicircle one repeated linear form suffices; an angular partition can always be refined to have apertures <=pi. These are realizable by the three scaled source share segments plus two extra segments. Their maxima g_L approach vF off the finitely many boundary rays. At a fixed finite circuit, dominated convergence makes n log|G_R| integral(vF-g_L) arbitrarily small as L tends to infinity. The auxiliary polytopes here are only finite-read comparison devices, not new arithmetic holding data; no uniform geometry or complexity bound on L is assumed.

In J the maximum rule in t:knowledge gives a free read of r on g_L once all its f_C^L reads are present, even with the external high mask. Conversely these reads are free after a g_L read by t:read. Hence the joint increment of the cell reads equals the single g_L increment. Applying (10) and profile comparison proves
    R_J(r;vF|X_post)
       = lim_{L->infinity} Jnt_J({x_C on f_C^L}_C|X_post). (11)
The limit on the right exists by the equality to the g_L read and its convergence. In H we have only
    Jnt_H({x_C on f_C^L}_C|X_post)
       <= R_H(r;vF|X_post),                              (12)
because all smaller r reads are free after the full read. We do not claim the reverse inequality by silently extending the maximum rule to H.

If there is no external mask depending on final choices, the joint upstream x_C reads can be put before final attachments. The fresh-fan nominal interval [B,B+E] then bounds the change in their joint increment by E. This follows by comparing the two orders with the same joint mask baselines. Thus (11) evaluates the post-attachment full J read up to E by a joint collection of upstream input reads in the earlier context; (12) supplies the corresponding H lower bound up to E. When h(r) has already been read, this last step is not justified: those masks are correlated with the final choices. But the post-attachment identities (10)--(11) still hold for constant coefficients in that high-conditioned context, and (8) permits using them for the conditional prefix with a single O_K(n) carry error. This distinction is necessary.

## 6. The actual variable controller defeats direct angular localization

The preceding theorem cannot be applied to the full branch-I output by merely inserting the genuine permutation matrices. Their entries are originally held on
    S=[-B^6000,B^6000] x [-B^6000,0]
or the stated lower-half-plane controller holding set, and the branch-I retained vector is permuted before forming the signed final sum. Here B is the source's construction scale, not a CRT factor.

There are two exact obstructions to the naive extension.

1. If every share polytope of a nonnegative profile f is contained in the closed lower half-plane, then h_{K_i}(1,z) is nonincreasing in z, and so is their minimum. The assembly F(1,z) is zero for all sufficiently negative z, and is positive on [2,3]. Therefore any f<=F realizable with all its share polytopes inside S is identically zero: by nonnegativity it vanishes at every sufficiently negative slope, by monotonicity at every later slope, and by homogeneity and f<=F elsewhere. A direct local permutation of the shares on those guaranteed controller sites cannot transport any nonzero aperture subprofile.

2. The actual biadditive rule with the controller's support also fails at those profiles. For every nonnegative f<=F,
    (h_S*f)(P)=0 for all finite P.                       (13)
Choose P_0=(0,T), T>=0, then h_S(P_0)=0 since S lies below the horizontal axis and contains O. For P_1=P-P_0, choose T so large that either s(P_1)<=0, or its slope is below the aperture collar. In both cases f(P_1)=0. Nonnegativity and this decomposition prove (13). Therefore using the known controller entries on h_S and a packet only known on f_C via the biadditive knowledge rule gives zero profile. The source's horizontal-band propagation uses different profiles; (13) does not contradict it.

These are obstructions to the particular profile-level proof routes based on the guaranteed controller holding set. They do not show the actual variable-controller tensor is unable to transfer any information, or that extra correlations cannot give a stronger controller/packet joint certificate. Fixing the controller as a permutation makes Section 5 valid but can destroy the mirror information; spectral prices of that restricted tensor do not bound the required difference in the full one. Likewise the fact that the pre-attachment aggregate is uniform (Section 3) supplies no post-attachment residual certificate on F. One must account for the controlled permutation itself, for example through an actual coupled read across the two branches or a new exact multi-share argument. Summing single-bin or single-branch leakage bounds without such a result is invalid.

## 7. Gate and reproduction

PASS: aggregate transfer at one common profile with O_K(n) carry error for a fixed share list; exact modular final-fan grouping and aggregate uniformity criterion; conditional attachment/input-read law; mixed-precision identity replacing the conditional prefix by a full additive read; joint angular-cell transfer and J reconstruction for constant coefficients; explicit controller/profile obstruction for the published variable-permutation geometry.

OPEN: apply these reductions to the actual variable-controlled high-mask context; bound its two spectral deficits at the coefficient required in campaign 11; simultaneous CRT box/width/exact-carry integration of campaign 12. No sign of the actual near-linear candidate's excess is established.

Reproduce with node check.mjs. The tests verify finite-group leaf/tree bijections and uniform aggregates, single aggregate carries over sums with many weighted terms, conditional high-transfer rank inequalities on two-site models, mixed-precision share decomposition and bounded carries, fixed-controller cell substitution and the explicit controller convolution counterexample on rational grids. The two-site rank checks do not evaluate general H/J functionals or independently prove the primary source lemmas. No Lean compilation, GPU/QPU/Colab use, or paid compute. The next mathematical target is a coupled controller read which allows the full aggregate to be transferred across the upper share sites without inserting the permutation there as an unrestricted copy.
