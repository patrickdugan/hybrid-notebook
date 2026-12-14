# ARITH-AMPLIFICATION-15: nonlinear controlled entropy and multicontroller lane limits

2026-12-14. Parent 79fca32e9db3adad393f8b425f3f356fd563efd5 (draft PR #159; both offline replay workflows passed).

This campaign gives an exact lane-equivariant representation of the actual low filtered circuit, including fresh boxes and nonlinear high/prefix masks. Independent controllers can be normalized together: right translation of their permutations preserves the aggregate output and yields a superadditive lane limit for each of H and J. We also prove a nonlinear entropy variational bound for ordinary controlled copies at two depths, including pad-conditioned copies, and convert it to rigorous two-sided bounds for finite mask reads. The nonlinear bounds settle some seed-function surrogates and expose the remaining conditional split-label problem. They do not yet determine the sign of the actual active-only excess.

## 1. Primary source and scope

OpenAI, *The extended Riemann hypothesis for Dedekind zeta functions*, December 11 edition, inspected at commit 0a7d702ba75db81ba09de7600adeefcd637588c1, blob d2783a3cb8cda729d9eec750c3a06c4036ba12ce:
https://github.com/openai/math/blob/0a7d702ba75db81ba09de7600adeefcd637588c1/preprints/The-extended-Riemann-hypothesis-for-Dedekind-zeta-functions-December-11-2026/build/main.tex

Dependencies: r:residue; t:reveal, t:read, t:baseline, t:knowledge (3109--3606); t:mirrorbound and t:mirrorgain (7844 onward); t:twist, t:unfold and t:reflected (8290--8625); the two-products identity and t:gates (8708--8943); t:born and the low correction (8960--9337); a:chosenprofile (7134--7180). The source was read at the pinned commit. We use its stated geometric functional axioms, mirror/reflection theorem and finite-read comparisons. No independent certification of the primary proof is claimed. The maximum knowledge rule is invoked only in J. All H lower bounds for finite reads below use J<=H and equality of the independent seed prices and mask baselines.

All logs are natural. A centered tensor keeps the complete finite label at O. Ordinary copy prices have zero baseline; finite reads have the primary baseline subtracted. The lane count n may be arbitrarily large after all scalar data and holding polytopes are fixed. We use H and J for the associated characteristic-zero and residue-field geometric functionals, and use script H for Shannon entropy of a finite probability law.

## 2. Actual low circuit: two-page scalarization and independent-controller limits

### 2.1. Exact lane-equivariant form

Fix a finite low-digit filtered circuit of the primary construction, including its actual integer box parameters, all polynomial coefficients and holding sites. Its seed A_pad,Y is independent across lanes, and pi is one independent full permutation on n lanes. All independent fresh scalar box labels have the same alphabet in every lane. The original geometry is fixed and all the permutation operations are local at sites of S: the shared K_com and the up extension used for pi^-1 v. This is the explicit availability assertion in t:gates. If needed insert copies of pi at the finitely many such sites inside its holding hull, for free.

Assign each vector's register to one of two pages:
- page 1: the original A_pad+lambda Y polynomial, both inputs and all factor/product/fan labels of branch I, including pi^-1 v;
- page 2: b=pi Y (or its padded polynomial version), the up/down packets, v_i, branch II and its split labels, and the outer permuted branch-I retained sum and final R_i.

A permutation gate connects the two pages, and is used only on their shared controller region S. At that region the copies of the two versions can be locally interchanged using pi. All sums, products, coefficient splits and deterministic fan selection within a page act coordinatewise. Undo pi on every independent page-2 box vector at the center. This is a bijection of the full label set for each fixed pi, because the fresh boxes are independent and uniform across lanes. With the page-2 variables so reindexed, the unpermuted scalar computation is identical in each lane: the page switches identify the underlying scalar signal, and no permutation remains in its arithmetic. The actual page-1 copies are the scalar vectors; the page-2 copies are their pi-permuted vectors. The scalar circuit is a finite centered tensor U on the two pages with S shared. Consequently its n-lane controlled tensor is locally equivalent to the source's twist T_n(U).

This assertion includes the exact final tagged integer z of the low polynomial, not just its residue or leading coefficient. Taking a residue, balanced quotient or other deterministic coordinatewise function commutes with pi. A read of such a page-2 vector can be put on page 2: undo pi also on its independent share choices at the center. Each set of additive share choices is mapped bijectively to the scalar choices, with the same sum constraint. At shared sites reindex any extra page-2 slots locally using pi. Ordinary pad copies remain on page 1. This proves the same exact representation for the single-constituent circuit with actual high and prefix reads and the low residues. It does not say that the scalar tensor U is a diagonal or an abelian code, or that its twisted price equals an arbitrary reflected planar tensor price.

If the A active digits use one common pi, the coordinatewise aggregate z=sum_j z_j and its mask also have this single-twist representation. That is a shared-controller variant; the original active-only prefix argument used independent constituents and must not be transferred without proof.

### 2.2. Independent-controller aggregate: right-translation invariance

For the original active-only construction, keep A independent full permutations pi_j, one per constituent. The replicated first-block circuits have a common controller holding set S, so their entire tuple is available there. Scalarize each circuit separately as above. The final aggregate is formed from the physical page-2 vectors pi_j z_j. With different pi_j this is not in general a single twist of the scalar sum.

Nevertheless there is an exact group symmetry. Let G_n=(S_n)^A. Given a fixed tuple sigma=(sigma_1,...,sigma_A), replace
    pi_j -> pi_j sigma_j,
    every scalar seed/fresh vector in constituent j -> sigma_j^(-1) times that vector.
The reparametrization is bijective. Coordinatewise computation commutes with this fixed lane permutation. All physical page-2 values are unchanged, since (pi_j sigma_j)(sigma_j^(-1) z_j)=pi_j z_j. Page-1 vectors undergo fixed local permutations, and controller labels are reindexed locally on S. At O the complete labels are reindexed accordingly. At every other site, the required maps are fixed permutations of the indicated basis registers, even if several page registers share a physical site. All aggregate high/low quotient values and their share choices remain unchanged. Output sharing and exact carry registers, if included, also remain unchanged. Ordinary unpermuted pad copies are transformed by the same fixed page-1 permutation. Thus every right translate of an arbitrary list of controller tuples has the same price. We require coordinatewise lane operations and full independent uniform boxes as in the source; this is not a claim for lane-mixing gates other than those permutations.

Let T_{n,L} denote any of these tensors with a list L of controller tuples, allowing repetitions and retaining its list index on S. The list index distinguishes occurrences in the full central label. Write P for either H or J, and define
    t_{P,n,L}=P(T_{n,L})-W(S) log |L|.
For the full uniform tuple list write t_{P,n}.

**Theorem 1 (multicontroller list dominance and lane limit).**
    t_{P,n,L} <= t_{P,n};
    t_{P,k+l} >= t_{P,k}+t_{P,l}.
For each fixed finite scalar construction and fixed included masks,
    lim_{n->infinity} t_{P,n}/n = sup_n t_{P,n}/n
exists and is finite.

Proof. Use the sum estimate from t:twist, whose proof is field-independent: a list of m tensors of common value p with their summand index held on S has price at least p+W(S) log m. Indeed reveal the summand index everywhere to form their full direct sum and subtract the reveal upper bound. Sum all |G_n| right translates of L. Their prices are the same by the preceding local reparametrization. Each full controller tuple occurs exactly |L| times; the repeated list index at S can be relabeled into that tuple and an independent index of cardinality |L|. Therefore the union tensor equals the full controller tensor times the corresponding independent diagonal, giving the first inequality after subtracting the common controller contribution.

For n=k+l, restrict each controller independently to permutations preserving both lane blocks. The entire controller tuple list has cardinality (k! l!)^A. All scalar labels, aggregate masks and exact shares/carries factor independently across the two blocks. The list tensor is the product of the k-lane and l-lane tensors, so list dominance yields superadditivity. For a linear upper bound, first supply the independent controller diagonal, then the full scalar labels at O (a single-site tensor has price zero). Every other noncentral register has alphabet at most C_site^n for a fixed finite C_site, including all vector-valued functions and mask-share choices; reveal from O bounds the remaining cost by O(n) at fixed geometry. Restrict at O to one feasible complete noncontroller label assignment for each controller tuple, then erase the noncontroller registers. This recovers the controller diagonal without a scalar multiplicity, including in characteristic q, and gives the lower bound zero on t_{P,n}. Fekete's lemma (or repeated block decomposition and a bounded remainder) proves the limit.

This gives well-defined per-lane H and J values for the original independent-controller aggregate at fixed m, with all periodic high and prefix masks retained. One can take n large enough for any finite set of such limits simultaneously. The normalization is A W(S) log(n!), which cancels in each deficit comparison. There is no uniform convergence rate in m or in the number of fresh boxes. The theorem neither evaluates these limits nor identifies the supremum of their difference with a difference of finite-n lower bounds. In particular it is stronger than fixing every permutation to identity, which could remove the mirror contribution.

## 3. Nonlinear controlled copies: a type-class variational theorem

This section concerns a co-held independent seed, not arbitrary distributed split variables. Take finite alphabets P0,Y0, the uniform independent pair X=(P,Y) on X0=P0 x Y0, and independent copies in n lanes, all held on
    K1=conv{O, W(-1,0), W(1,1), W(-T,-1)}
in the primary mirror geometry (W>=2, T>=1). The controller is held on S below the axis, contains K_com, and its axis interval contains [-W,0] and the original required projection and [-T,T]. When pad copies are specified, assume aD in S with a>=1, and additionally hold P at aD. The primary uses a=10m. Let
    V=(-1,1), E=[-W,0] x {0}, w=W(K1),
    b=W(K1 vee {aD})-w,
    gamma=(sqrt(2)-1)/2,
    g_t=W(E vee {tV})-W(E)
        =[sqrt((W-t)^2+t^2)+sqrt(2)t-W]/2, 0<=t<=1,
    g_T^-= [sqrt(2)-(T+1)/sqrt(T^2+1)]/2,
    delta=g_1-g_T^-,
    sigma=1/[4(W-1)].
The symbol W in the coordinate formulas is the scale; W(K) denotes half perimeter. The original mirror theorem supplies g_T^- for an independent full label of arbitrary finite dimension (the dimension parameter D in t:reflected/t:wire is arbitrary, at fixed coefficient field). We use that statement, taking lane limits after the scalar alphabet and geometry are fixed. The route E gives the upper price g_t log alphabet: the original value and controller are both available at E. In particular
    0<=g_t-t gamma<=sigma,  0<=delta<=sigma+1/(2T).
These follow from sqrt(u^2+t^2)-u<=t^2/(2u), u=W-t>0, and the primary mirror tail bound. With the pad revealed, pi P is available on E'=[-W,a] x {0}; its copy at V costs at most
    j_pad=[sqrt((W-1)^2+1)+sqrt((a+1)^2+1)-W-a]/2
         <=sigma+1/[4(a+1)]
times the logarithm of its vector alphabet. The copy at tV is then free by convexity and the full center.

Let h,l be arbitrary deterministic scalar functions on X0, with finite alphabets; no linearity or uniformity of their distributions is assumed. Copy pi h(X) at V and pi l(X) at tV. Write C_{P,n}^e for their joint ordinary increment in either field, e=0 for no pad copies and e=1 for the pad-revealed seed. (The subscript P denotes the functional, not the pad.) Put U for the uniform probability on X0. For a probability nu on X0 define
    Phi_0(nu)=w[entropy_nu(X)-log |X0|]
                +g_1 entropy_nu(h)+g_t entropy_nu(l|h),
    Phi_1(nu)=w[entropy_nu(X)-log |X0|]
                +b[entropy_nu(P)-log |P0|]
                +g_1 entropy_nu(h|P)+g_t entropy_nu(l|h,P).

**Theorem 2 (nonlinear entropy envelope for controlled copies).** The per-lane limits C_P^e=lim C_{P,n}^e/n exist. For either field they satisfy
    sup_nu Phi_e(nu)-delta log |X0|-e j_pad log |P0|
      <= C_P^e <= sup_nu Phi_e(nu)+e j_pad log |P0|.       (A)

Proof of the upper bound. Partition the finite n-lane input into its empirical types on X0. For a fixed type, the input vector ranges over a set of size N_X; its h-vector type has size N_h and the joint (h,l)-type has size N_hl. Each output type vector has exactly the same number of preimages in the input type, by the multinomial formula (positions in each output symbol are filled with the prescribed conditional counts). With pads, use N_P,N_Ph,N_Phl and the same fiber property. The price of the input type block is precisely w log N_X+W(S)log(n!) without pads. With pads it is w log N_X+b log N_P+W(S)log(n!): locally reparametrize into the uniform pad-type label and a uniform fiber label at K1, retaining just the pad at aD. The permutations are still independent. Type blocks need not be supported on disjoint spaces at every site. Their sum is a restriction of their full direct sum, giving an upper bound by the largest block price plus W(all sites) log(number of types). The latter is O_fixed(log(n+1)) since there are at most (n+1)^|X0| types.

In a block without pads, reveal the permuted h-vector from E to V at cost g_1 log N_h. It is then held also at tV. At E, encode the permuted l-vector by its index in the fiber of joint type given the permuted h-vector; this alphabet has size N_hl/N_h. Copy its index from E to tV at cost g_t log(N_hl/N_h), and decode locally. With pads first copy pi P to V (and tV) at cost <=j_pad log N_P. Use conditional indices of sizes N_Ph/N_P and N_Phl/N_Ph instead, computed on E using the actual permuted vectors. All these encodings are ordinary local label operations; no nonlinear map is applied to additive shares. The method of types gives log of each type size divided by n equal to the corresponding entropy up to O_fixed(log(n+1)/n), uniformly in the type, by the multinomial factorial bounds. Subtract the full independent uniform base price and take limsup. This proves the upper bound.

Proof of the lower bound. Fix a rational type nu and block length L clearing its denominators. For n=kL restrict the original input labels to a product of k copies of that full type class (one class per block). Restrict the controller list to permutations of the k blocks preserving internal positions. The source's one-controller list-dominance proof applies by LEFT translating the list and simultaneously applying the fixed translation to both controlled output registers. This preserves the restricted input set; in particular no arbitrary right translation of its block-type restrictions is needed. The normalized price of this list is bounded above by that of the full permutations on the restricted input, and restricting the input itself can only decrease price. The list's controller term is W(S)log(k!). For each block in the no-pad case, relabel the original type word as:
    (uniform h-type word, uniform index of l in the joint-type fiber,
     uniform residual input index in the joint-output fiber).
These labels range independently over their full finite alphabets. Their sizes multiply to N_X(L). At V one obtains the first controlled label; at tV, after the free copy of h there, one obtains the second controlled label by its local fiber encoding. Block permutations commute with these fixed blockwise recodings. The residual index remains an independent diagonal on K1. For two independent uniform controlled labels of sizes N_h and N_hl/N_h, joint ordinary copying at V and tV has per-block price at least
    g_1 log N_h+g_t log(N_hl/N_h)-delta log N_hl
in the k->infinity limit. To see this, complete the two copies to V, using their available copies on E: the second completion costs at most (g_1-g_t) times its log alphabet. Apply the primary joint full mirror lower bound g_T^- log(N_hl). This works in J and by reduction in H on the common independent base. The upper bounds for the copies do not assume independence after masking.

In the pad case temporarily append the permuted pad copy at V and tV, costing at most k j_pad log N_P(L). Relabel at K1 into the independent pad-type word, conditional h index, conditional l index, and residual input index. At V and tV the permuted pad, h and l labels permit decoding of the corresponding conditional indices. Keep the ordinary pad at aD and original pad-type label, and drop the temporary permuted pad copies at the upper sites after reparametrization. The two independent conditional indices remain controlled by block permutations, and the pad and residual factors separate as independent diagonals. Their ordinary mirror prices obey the same lower bound with alphabets N_Ph/N_P and N_Phl/N_Ph; subtract the temporary pad-copy price. This argument does not give a conditional nonlinear decoder on separated shares. It uses only ordinary copies at the indicated sites. Divide by kL, let k grow for fixed L, then let L grow along the rational type multiples. Entropy continuity and density of rational types give (A); the error terms are bounded using log N_X(L)<=L log|X0| and log N_P(L)<=L log|P0|. For the unrestricted n sequence, the limits exist by Theorem 1 for one controller, since these are coordinatewise controlled functions; the base independent price per lane is fixed after subtracting the controller term. Thus using the block subsequences is legitimate. The lower bound in H follows also from the same J bound and the common independent type-block base price.

In the special pure upper holding geometry K1=K0 (remove K_com) with the same axis interval, the source reflected-diagonal theorem gives exact full uniform copy increment g_1, rather than g_T^-. Its reflected hull crosses the axis on E, so equality follows from that theorem and the route through E. The no-pad variational formula is then exact, with delta=0 in (A). We do not use this specialization for the primary lower wedge.

### Shannon approximation for the large source holding width

Define
    S_0=entropy_U(h)+t entropy_U(l|h),
    S_1=entropy_U(h|P)+t entropy_U(l|h,P),
    E_ent,e=(delta+sigma) log|X0|
             +e j_pad log|P0|+(g_1 log|X0|)^2/(8 w).
Then (A) implies the explicit error bound
    | C_P^e - gamma S_e | <= E_ent,e.                   (B)

Proof. At the uniform law the first entropy penalties vanish. Write the weighted output terms as (g_1-g_t) entropy(h)+g_t entropy(h,l), or their pad-conditional versions. Entropy is bounded above by cross-entropy against the uniform seed's induced output law, including the conditional version separately for each pad. Thus their value at nu is at most E_nu psi, where psi on X0 is the corresponding weighted sum of negative logarithms of the reference probabilities (conditional on P when e=1). It equals their value at U when nu=U. These probabilities on the occurring symbols are at least 1/|X0|. Therefore 0<=psi<=g_1 log|X0|. The base entropy penalty is -w KL(nu||U) and the extra pad penalty, if present, is nonpositive. The finite Gibbs variational inequality gives
    E_nu psi - w KL(nu||U) <= w log E_U exp(psi/w)
        <= E_U psi + (g_1 log|X0|)^2/(8w).
The last inequality follows by differentiating the log moment-generating function twice: its second derivative is a tilted variance bounded by the squared range divided by four, and integration gives the displayed eighth factor. This proves the bound on the variational maximum, with the matching lower value from nu=U. Use g_1-gamma and g_t-t gamma in [0,sigma], and the sum of the relevant entropies <=log|X0|, to obtain (B).

In particular for ordinary copies, the high-only pad loss has leading coefficient gamma I_U(P;h), and the extra prefix after high and pads has leading coefficient gamma t entropy_U(l|h,P), each up to the sum of the corresponding errors in (B). Thus conditional Shannon entropy is an actual ordinary controlled-copy price to the indicated accuracy in the primary large-width geometry. This is not an entropy formula for all finite additive masks.

## 4. From nonlinear copy entropy to finite-mask inequalities

Now h and l take values in actual finite cyclic q-groups G_h,G_l, with group alphabets used for their masks. Put A_h=log|G_h|, A_l=log|G_l|, B_t=A_h+t A_l. In the original geometry K_com is shared by K1 and S; thus the controlled h,l are both held there. Use the source assembly profile F, with L0>=4, Omega=[2,3] in positive slope, I_F=integral F dmu=Delta+O(1/L0), Delta=(3/sqrt(10)-2/sqrt(5))/2, V=(-1,1). Set
    d_F=integral(F-h_[O,V])_+ dmu <=1/L0^2,
    kappa=sqrt(2)/(2(W-1)).
The first bound is the left collar computation in campaign 14; the second bounds the small s<=0 arc where h_[O,V]>h_Kcom. All quantities are nonnegative. Let M_{P,n}^e be the joint normalized increment of pi h on F and pi l on tF, with or without the ordinary pad reveal. The read labels are actual additive group shares.

**Theorem 3 (nonlinear finite-mask bounds).** In lane limits (or with liminf/limsup), for either field:
    max(0, I_F B_t-gamma(B_t-S_e)-E_ent,e-(d_F+kappa)B_t)
        <= liminf_n M_{P,n}^e/n
        <= limsup_n M_{P,n}^e/n
        <= min(I_F B_t, gamma S_e+E_ent,e+d_F B_t).       (C)
The limits also exist for these coordinatewise controlled masks by Theorem 1, with subtraction of the common linear-in-n mask baselines.

Proof. For the lower bound in J, start with the joint masks and complete the ordinary copies at V,tV. Use t:knowledge to combine each held support h_Kcom with its mask profile by maximum. The additional price for its ordinary copy is bounded by the profile comparison in t:read and a two-orders argument, at most n log|G| times integral (t_i h_[O,V]-max(t_i F,h_Kcom))_+. This works in the joint context with other masks present. On the positive mirror cone Gamma={s>0,r>s}, h_Kcom=0, and the integral contribution is t_i(gamma-I_F+d_F). Elsewhere only the s<=0 arc can contribute, and its contribution is at most t_i kappa as in campaign 14. Hence the joint completion costs at most n B_t(gamma-I_F+d_F+kappa). Compare with (B) for the resulting ordinary copy price; subtract completion cost. Nonnegativity supplies the maximum with zero. The same lower bound in H follows by coefficient reduction of the same integral finite-read tensor: the seed base price and mask baselines are common. For the upper bound the universal read bound gives I_F B_t. Alternatively append the ordinary copies first. Each read costs at most n log|G| integral(t_i F-t_i h_[O,V])_+=n t_i log|G| d_F. Drop the auxiliary ordinary copies after comparing orders, and use (B). This works in either field and does not extend the maximum rule to H.

The entropy deficiency B_t-S_e is significant: a large ambient group can have very little entropy on the actual signal, and the lower bound can then be vacuous. Even if entropy(l|h)=0, a nonlinear l(h) is not an additive map on separated shares. (C) therefore does not replace the linear rank theorem by an exact conditional Shannon law for masks. The ordinary and finite-mask statements have deliberately different strengths.

### Sufficient nonlinear surrogate tests

For the high-only read in H without pads use (C) with t=0. For the joint high+prefix read in J with pads use (C) with the desired t=v. The signed seed surplus analogous to the campaign-11 two-defect ledger is exactly the latter joint normalized increment minus the former high-only increment (the independent pad allowance cancels). Thus (C) provides explicit sufficient sign conditions for these nonlinear seed-function surrogates. The source t:birth still transfers any such seed-only masks through the unconditioned exact split births with error at most the summed birth errors; compute the two orders and use the common nominal intervals. This does not apply to the actual masks of the final fresh split labels.

Positive case: if for every pad value the pair (h,l) is uniform on the entire product G_h x G_l, then S_1=B_v, so the joint lower bound saturates while the H high-only upper bound is I_F A_h. The surplus per lane is at least v I_F A_l minus the explicit geometry/entropy error. As W,T,L0,a grow and alphabet logs remain fixed, this gives positive leading surplus. The conditional balance is genuinely nonlinear: for independent uniform P,Y1,Y2 in F_q, take h=Y2+P Y1 and l=Y1. Given each P, the map (Y1,Y2)->(l,h) is a bijection, so the positive conclusion holds despite nonlinear pad dependence. This is an information-architecture sufficient condition, not an arithmetic tag construction. A single uniform q-ary data symbol cannot supply two independent full q-ary groups given the pad: the conditional alphabet bound is q, rather than q^2. Extra independent fresh information would have to be certified.

Negative case beyond linear rows: fix a prime q>=17, P,Y independent uniform F_q, set
    h=P+1_{Y=0} mod q,      l=Y,       v=1/100.
The unconditional h is uniform, so (C) bounds the H high-only price below by I_F log q minus errors tending to zero with the source geometry. Conditional on P, entropy(h|P)=H_2(1/q)<= (log q+1)/q, where H_2 is binary Shannon entropy. Since l specifies Y and h is deterministic given P,Y,
    S_1=v log q+(1-v)H_2(1/q) < (1/10)log q
for q>=17 (log 17>2 suffices). The ordinary-copy upper bound in (C) then gives joint J price at most (gamma/10)log q plus vanishing errors. In the aperture limit, Delta>1/40 and gamma<21/100, so the signed surplus is at most
    - (1/250) log q + o_geometry(1)
per lane, after first taking the lane limit. This is a concrete nonlinear pad-leakage exclusion for the original one-pad/one-data seed geometry. The inequalities on Delta follow, for example, from 3/sqrt(10)>237/250 and 2/sqrt(5)<179/200. No group-linear representation of the indicator function is used. The example is a surrogate, not an assertion about the actual high quotient.

## 5. Connection to the unresolved active-only construction

For each fixed m, the exact original active-only H/J contexts with their real high quotient and conditional prefix possess the lane limits of Theorem 1 even though their fresh split labels are distributed across the two pages, with independent controllers across digits. This justifies a precise nonlinear limit problem without fixing or replicating a specific controller. For a single constituent the nonlinear price can be studied as t(U) of its exact scalar two-page tensor. The earlier split-birth estimates remain valid for all masks depending only on co-held seed functions, including the nonlinear functions in Section 4.

However the actual high quotient depends on the distributed fresh boxes and residual packets. Neither Theorem 2 nor Theorem 3 claims those variables are co-held on K1. The CRT attachment/carry integration from campaigns 12--13 is still open. To establish a positive near-linear construction one must either show the actual joint high/prefix prices are close to a conditionally balanced surrogate, or prove new bounds in its genuine multi-page holding geometry. Conversely, demonstrating a negative surrogate alone does not classify the actual high mask. The explicit positive nonlinear example shows exactly what extra independent conditional information would suffice in a co-held model; the negative example and linear rank criterion distinguish concrete losses of that information.

PASS: exact scalarization of the actual low circuit with one controller, including high/prefix masks; independent multicontroller list dominance and superadditive lane limits for the aggregate; nonlinear type-class variational envelope for ordinary copies with and without pads; explicit Shannon approximation and rigorous finite-mask bounds; positive and negative nonlinear seed-function sign criteria.

OPEN: actual conditional prices of the distributed fresh labels, width-compatible exact CRT integration, and the sign of the near-linear positive-excess gate. No numerical general H/J evaluation, full-source proof verification or Lean compilation.

## Reproduction

Run node check.mjs. The exact finite regressions check lane-equivariant two-page circuits with independent fresh labels, independent right translations preserving nonlinear aggregate quotients and shares, list multiplicities and block factorization, type-class conditional-fiber counts (including pads and nonlinear functions), the balanced nonlinear example, the finite conditional alphabet of the rare-indicator example, and rational bounds for the geometric constants and the negative sign margin. These are component tests, not calculations of general geometric spectral functionals or a formal certification of the cited primary lemmas. No GPU/QPU/Colab or paid compute.
