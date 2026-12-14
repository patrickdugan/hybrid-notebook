# ARITH-AMPLIFICATION-17: additive-mask invariance, high-depth clipping, and a sharp virtual-tag obstruction

2026-12-14. Parent cd9e46d15f2a6b1db5eabd1879a1bee7e7243497 (draft PR #167; push and PR offline replay CI passed).

This campaign replaces the two-child terminal pivot by a single independent balanced translation, with no modification of any original filtered fan or fresh box. The entire assembled tensor, including its exact carry, is locally equivalent to the old tensor times a diagonal when the translation is held at D. Thus arbitrarily good raw conditional high/prefix uniformity can be imposed on the actual arithmetic candidate without improving its excess. Adding only high-quotient noise at a different depth gives an explicit high-read clipping formula. Sufficiently shallow clipping gives growing spectral excess. A two-idempotent, four-label virtual-algebra countermodel proves that this shallow construction fails the actual universal tag test: the exact admissibility threshold for a horizontal noise holding segment is 3/4. The same countermodel yields an aperture-wide shape obstruction for bounded endpoint supports. The sign of the original active-only construction and of its admissible clipped variants remains open.

## 1. Pinned source and scope

OpenAI, *The extended Riemann hypothesis for Dedekind zeta functions*, December 11 edition, primary TeX inspected at commit 0a7d702ba75db81ba09de7600adeefcd637588c1, blob d2783a3cb8cda729d9eec750c3a06c4036ba12ce:
https://github.com/openai/math/blob/0a7d702ba75db81ba09de7600adeefcd637588c1/preprints/The-extended-Riemann-hypothesis-for-Dedekind-zeta-functions-December-11-2026/build/main.tex

Relevant source dependencies: a:balanced; r:normalized, r:budget, r:axioms, r:admissible (2730--2968); t:reveal, t:read, t:diagonalread and t:knowledge (3080--3606); a:chosenprofile, a:outputandmask, a:integercarry, a:admitassembly (7134--7247); a:triangular (7249--7297); t:birth, a:full; a:split and a:fan; t:params, t:gates, t:born and the low free-correction proof (8768--9337). These published lemmas are inputs; no independent certification of the whole primary manuscript is claimed. The virtual countermodel in Section 5 is proved directly from the specified virtual-algebra axioms, extending the finite-support ray argument of AA05. The maximum/biadditive knowledge rule is used only where already available in J.

Notation follows AA08--16. Fix K of degree d and the split digit prime q with principal place (alpha). The regular parameter m=q^u grows; A=floor(sqrt(log m)), M=m+A. The active-only construction retains the original A low-digit circuits at positions j=m,...,M-1, with exact tagged sum z=sum_j z_j. All original exact integer split parameters, holding points, independent controllers and source low residue labels are kept. Let X_H be their product context and X_* its prescribed low-residue extension. The output y=Y0+beta_m Y1 is independent of these circuits and is an injective section of G_M=O_K/(alpha^M). Write G_k for this cyclic quotient group of order q^k, beta_k for its balanced ideal generator and D_k (or rep_k) for the fixed balanced representative system. The target output width is O_K(q^(M/d)).

D=(1,0), P=(s,r), s_+=max(s,0), dmu=half arc measure with integral s_+ dmu=1. The original output and share geometry is
    a=L0(2,-1), b=L0(-3,1), L0=m^10,
    K_y=conv{O,a,b}, E1=D, E2=2D-a, E3=2D-b,
    F=min(s_+, (E2.P)_+, (E3.P)_+).
We keep the exact carry at D. On Omega={s>0,2<=r/s<=3}, F=s and h_Ky=0. Put
    Delta=(3/sqrt(10)-2/sqrt(5))/2, I_F=integral F dmu=Delta+O(m^-10).
The final exact copies of y are at vD, with fixed 0<v<=1 (official v=1/100). Use precision R>=M with all relevant original exact widths bounded by O_K(q^(R/d)); for the active-only construction R=O_K(m log^2 m) suffices, and we can add enough slack to satisfy the strict representative-domain bounds in Section 5. The original larger N also suffices for large m. Define
    p_z=z mod alpha^M, Z=(z-rep_M(z))/beta_M mod alpha^(R-M).
All additions to z below are auxiliary exact tagged signals, not additional low signals. The angular budget C and allowance B_low of the original low data remain unchanged.

Write R_P(x;f|X) for normalized finite-read increments; Jnt for the joint normalized increment with all its baselines subtracted. P denotes H or J. Ordinary copies have zero baseline. The AA11 unmasked formula for bounded-carry assemblies is
    n e_v = Jnt_J(Z on F, p_z on vF|X_*)
             - R_H(Z;F|X_H) - d_birth + O_K(n)+o(n),
    d_birth=H(X_H)+B_low-J(X_*)>=0.                         (1)
It uses the independent-output extra-share identity, bounded high-share carry and the source F collar. It applies to the actual circuit-only tagged sum, including independent extra labels, without a new residue-saturation assumption. For the original active-only circuit d_birth=O(n A/m^100) and the unconditioned prefix read is
    R_J(p_z;vF|X_*)=n A v Delta log q+o(n)                  (2)
by the free-correction certificate and the source successive-digit triangular lemma (AA11). Throughout, spectral statements are conditional on the published finite-read, copying and digit theorems. No claim that any one of these computations establishes the full ERH proof is made.

## 2. Exact translation invariance and a one-copy pivot

### 2.1. Exact local equivalence, including the carry

Consider any assembly with exact tagged sum z, output y, and shares U_i in D_R of w=y-z modulo alpha^R. Its carry is C=(w-sum U_i)/beta_R. The first share is held on [O,D], with carry at D. This includes the primary complete assembly, its uniform affine transforms fixing D, the original active-only assembly and the AA16 pivot variant.

Adjoin an independent finite integral label c per lane, held on [O,D] (or any polytope containing [O,D]). Replace z by z'=z+c and form the corresponding exact shares of w'=w-c. Define, coordinatewise,
    U1'=rep_R(U1-c),
    C'=C+(U1-c-U1')/beta_R.
The quotient is integral. This map leaves U2,U3 unchanged and satisfies the exact identity
    U1'+U2+U3+beta_R C'=w-c.
The inverse is U1=rep_R(U1'+c), C=C'+(U1'+c-U1)/beta_R. It acts locally at O and D, using only the registers there. Other copies of the first share in its segment are redundant and can be inserted or erased for free by t:reveal. For each fixed old circuit and c label, the allowable share choices are in bijection. This is an actual permutation of the occupied basis registers, not an averaging or a map that introduces a multiplicity in characteristic q. It keeps all original low copies and optional y copies unchanged.

**Theorem 1 (translation gauge).** In both fields and with or without any of the prescribed low and final output copies, the modified assembled tensor is locally equivalent (up to redundant copies) to the old assembled tensor times the independent c diagonal. In particular,
    e_v(T_{z+c})=e_v(T_z)                                 (3)
exactly, at finite n and fixed R. The arithmetic tag implication is preserved: at s=1 the new c held at D passes tag m by h_[O,D](P)=1>G=3/4, and the same exact sum/holding argument as a:admitassembly applies. Alternatively the original share and carry values are available from the new registers at their old sites by the inverse above. The low tag premises, budget and output width are unchanged.

This theorem does not require c to be uniform, small or a multiple of alpha. For uniformization choose c uniform on D_R, independent of every nonnoise label. Then its embedding sizes are O_K(q^(R/d)), so the modified assembly carry remains bounded whenever the original was. Given the old raw tuple, g=z+c mod alpha^R is uniform on G_R. Its high quotient and prefix are therefore **exactly** uniform on the full product G_(R-M) x G_M conditional on every old raw label, pad and controller. No change to any original split or fan is necessary. The auxiliary c can be added as a separate tagged term (or included in z_m, with its unchanged residue signal); holding c at D makes its correction freely readable on s_+ in J. We do not claim a new independent full digit lower bound from c.

### 2.2. One ordinary copy replaces the two pivot children

Fix c uniform in D_R and held on [O,D]. Before its noncentral copy is attached, reindex at O by g=z+c mod alpha^R, so c=rep_R(g-z). The full uniform g is independent of the old exact circuit. Each external mask depends only on g and its independent share choices, so the pre-attachment context factors into the original X_H or X_* times the independent uniform g mask. The remaining attachment is one deterministic ordinary copy of c at D.

Denote its price by kappa_{P,chi}^e, where e=0,1 chooses X_H or X_*, and chi=h,hp chooses high only or high+prefix on F and vF. The unmasked kappa_0 is n R log q exactly, by the independent diagonal law after undoing the reindexing. The source diagonal-read law computes the pre-attachment normalized mask prices as n(R-M)I_F log q or n[(R-M)+vM]I_F log q in either field. Exact additivity before attachment, followed by subtraction of the common baselines and allowance, gives
    d_high' = d_birth + kappa_{H,h}^0-kappa_{J,h}^1,
    P_J'(v) = n M v I_F log q + kappa_{J,hp}^1-kappa_{J,h}^1,
    P_J'(v)-d_high'
       = n M v I_F log q -[kappa_{H,h}^0-kappa_{J,hp}^1]-d_birth.   (4)
These identities are exact. The lower-coefficient correction plus the freely held c implies 0<=P_J'(v)<=n A v I_F log q: the free difference leaves only the subgroup (alpha^m)/(alpha^M), and its initial zero prefix is pure baseline. Thus the mandatory cancellation interval of AA16 holds here too:
    n m v I_F log q <= kappa_{J,h}^1-kappa_{J,hp}^1
                                      <= n M v I_F log q.        (5)
This replaces the previous two-child attachment problem by an equivalent one-copy problem without any balanced-domain modification of the polynomial circuit.

There is also a direct comparison with the old unmasked masks. The prefix of z+c differs from p_z by the freely held residue of c; the high quotient differs from Z by h(c) plus a single bounded balanced carry, whose alphabet has size O_K(1). Copy that carry at D, compare the two joint read lists by the additive decomposition argument, and remove the copy in both orders. This changes the joint or high-only normalized increments by O_K(n), without a term depending on the number of digits. Thus (4) measures the old spectral deficit up to the same bounded carry error. It does not make this remaining price an independent conditional-entropy calculation.

### 2.3. Statistical balance cannot certify the actual joint gate

As a concrete application inside the primary arithmetic hypotheses, take the uniformly squeezed full original construction from AA08, with invertible (x,y)->(x+(5/2)y,lambda y), lambda=m^-1, fixing D. AA03/08 give full tag admissibility, C/n<=m^(12xi) and
    e_v <= A v log q lambda^2 = o(1)
for the whole assembly, by its active-prefix repair theorem. Apply the uniform translation above at its original bounded-carry precision N. All low data and the budget are identical, and its exact excess is unchanged. Yet the high and prefix of the new tagged aggregate are conditionally independent uniform full groups given every old raw variable (including the pads).

Consequently conditional balance of high and prefix in the raw joint distribution is not sufficient for growing excess, even among actual tag-admissible, low-budget tensors with bounded carry. For a version using only low circuits, take the active-only assembly of AA09 with the same common affine squeeze. Its tag proof uses the retained active constituents and exact share/carry identity. The active-prefix repair bound of AA08/09 applies unchanged, so again e_v<=A v log q lambda^2. Its angular budget is O(A m^(1+xi) lambda^2). Hold the independent c on K_c^lambda vee {D}, where K_c^lambda is the transformed common core. Equation (3) still holds (the same larger independent diagonal cancels). In this version the common-core type penalty of AA16 applies to c as another raw seed, held on the core with its independent diagonal nominal cost. The transformed core width is still at least of order W0 T0. The transformed split error estimates remain o(1) per lane: under an invertible A_geo the integral of a nonnegative homogeneous overlap profile increases by at most ||A_geo||^3/|det A_geo|, by the change of angular variable P -> A_geo^T P/||A_geo^T P||, and each radius increases by at most ||A_geo||. Here the former multiplier is O(m), the latter O(1), and the low birth errors were O(A/m^100). Thus the AA16 concentration estimate holds for this low-only squeezed and translated circuit too. Even raw-law concentration plus exact conditional balance need not certify the spectral gate. The necessary missing data are the holding geometry and conditional copy costs.

## 3. High-only noise gives a tunable depth clipping formula

### 3.1. Exact mask transfer

Instead of a full shift, take independent u uniform in D_(R-M), and put
    c=beta_M u,       z'=z+c.
Hold c on an arbitrary fixed polytope U containing O. The exact label c is bijectively equivalent there to the uniform G_(R-M) label u. Its embedding sizes are O_K(q^(R/d)) by balanced generators. Its addition leaves the exact output y, old raw circuit, low data, and required output height unchanged. Share y-z' modulo alpha^R at the original sites and retain its exact carry at D. All these carries have uniformly bounded alphabet at the chosen precision. The exact group relations are
    p_(z')=p_z,       h(z')=Z+u in G_(R-M).
In particular no high carry arises from this shift: the original balanced low representative is unchanged.

Set g=min(F,h_U). For either field, in any context retaining the original exact raw data but with u independent as specified, the independent-label extra-share identity (AA11 Lemma 1; proved from t:baseline) gives
    R_P(Z+u;F|X tensor u_U)
        = n(R-M) log q integral(F-g) dmu + R_P(Z;g|X).    (6)
Proof directly: treat the independent held u with its sign changed as an additional share of Z. The complete finite label assignments are bijective to a mask of Z on the concatenated list, whose minimum support is g. Subtract the original mask baseline and the u diagonal price using t:baseline. The same identity holds after a prefix read of p_z, because u remains independent of that entire context. In either field the joint high+prefix price thus differs from Jnt_P(Z on g,p_z on vF|X) by exactly the common term in (6). This is an exact statement for the original integer circuit, with no CRT uniformization of its other split variables.

Combine (6) with the bounded-carry formula (1) applied to the new sum z'. The independent diagonal contributions and the new common high term cancel across the two fields. We obtain
    n e_v(T_U)
       = Jnt_J(Z on g,p_z on vF|X_*)
                   -R_H(Z;g|X_H)-d_birth+O_K(n)+o(n).     (7)
Equivalently, the old conditional prefix is now conditioned on the high read at g, rather than F. This is a geometric, tag-test-preserving knob whenever U itself supplies the missing tags. A sufficient condition for arithmetic admissibility of the modified assembly is
    h_U(1,t)>G whenever h_Ky(1,t)<=G.
The original tagged sum and w' shares then pass tag m at those directions, the extra c passes tag m by its holding set, and y does so by the exact sum identity. If h_Ky>G the original output holds suffice. This does not require all low-frequency bands to be uniform at the new mask precision.

### 3.2. Horizontal depth and scale-free read bounds

Specialize U=[O,theta D], 0<=theta<=1. Then g=min(F,theta s_+), equal to theta F on Omega, with
    0<=g-theta F<=F  off Omega,
    integral(g-theta F) dmu<=I_F-Delta.
The profile comparison changes each relevant high increment (also in the joint prefix context) by at most n(R-M) log q (I_F-Delta)=o(n). In particular the difference of the two changes has this same bound since both are nonnegative. Define the continuous geometric surplus curve
    H_h(theta)=R_H(Z;theta F|X_H),
    J_hp(theta)=Jnt_J(Z on theta F,p_z on vF|X_*),
    S_v(theta)=(J_hp(theta)-H_h(theta)-d_birth)/n.
For the new exact assembly,
    e_v(T_theta)=S_v(theta)+O_K(1)+o(1),                   (8)
uniformly over theta in [0,1]. The two terms H_h and J_hp are nondecreasing convex functions of theta by t:read; for J place the prefix first, use profile comparison for monotonicity, and joint convexity with the prefix scale fixed. Their difference need not be monotone or convex.

We can bound their variation on [0,1] independently of the precision R. Let
    L_in(t)=n log q sum_active [W(K_in,j vee {tD})-W(K_in,j)].
The exact repair theorem of AA10 extends to every fixed t<=2. For each binary fan node, the union hull of the opposite walls contains [O,2D], since its support is at least W0||P||, with W0>=2. The gap split also covers this segment by its two tips. The controller holds [O,2D]. Copying both original q-ary inputs at tD therefore permits simultaneous ordinary exact repair of every scalar coefficient at tD, with the summed explicit unconditioned split errors. The pad is already held at 10mD in X_*, so only the data input is charged in J. Apply the original parallel-construction proof of AA10 with Q=tD. The resulting repair includes the exact tagged sum and its high and low quotients, all available locally at tD. Its total cost is at most 2 L_in(t)+E_n in H, L_in(t)+E_n in J, where E_n=O(n A/m^100). The new masks at scales <=t are free after repair, so comparing both orders and using nonnegative increments gives
    H_h(t)<=2 L_in(t)+E_n,
    J_hp(t)<=L_in(t)+E_n       (v<=t<=2).                  (9)
We use this upper bound in unrestricted contexts, not a claim that repair can be moved after arbitrary conditioned masks with its original unconditioned error.

For the original K_in geometry the width increment obeys
    L_in(t)/(n A log q)=t omega+o(1), uniformly t in [0,2],
    omega=(1-1/sqrt(2))/2.
Indeed for s>0 the support is W0 s max(0,1+r/s,-T0-r/s), the flat region is [-T0,-1], and the two endpoint collars have slope length <=2/W0. Integrating s dmu gives the stated limiting mass; the error is O(1/W0+1/T0^2). This is precisely the original untransformed first-block geometry.

For a nondecreasing convex function on [0,2], any secant slope in [0,1] is at most its secant to 2 from the right endpoint, hence at most its value at 2 if it is nonnegative. Applying (9) to the two functions and subtracting their nonnegative increments yields
    |S_v(theta2)-S_v(theta1)|
      <= [max(H_h(2),J_hp(2))/n] |theta2-theta1|
      <= [4 A log q+o(1)] |theta2-theta1|.               (10)
The sharper asymptotic coefficient is 4 omega A log q+o(A). Thus the clipped surplus curve is Lipschitz at the desired O(A) scale, not at the much larger raw precision scale. The upper bound S_v(theta)<=A v I_F log q holds for all theta in [0,1]: write the curve as conditional prefix minus high deficit, use reduction/reveal for the nonnegative deficit, and the subgroup/free-correction prefix capacity in every extension.

## 4. A positive shallow spectral regime and the tag gap

At theta=0 the high read is on zero profile, so it costs zero in either field. By (2),
    S_v(0)=A v Delta log q+o(1).
In particular at fixed official depth the clipped assembly with noise only at O has growing spectral excess:
    e_v(T_0)=A v Delta log q+O_K(1)+o(1).                (11)
This is a *spectral* assertion about that tensor; it must pass the universal arithmetic test separately.

More generally convexity gives H_h(theta)<=theta H_h(1), and J_hp(theta)>=J_hp(0). By (9),
    S_v(theta)>=A log q [v Delta-2 theta omega]-o(A).     (12)
The right side has positive coefficient for
    theta < theta_safe = v Delta/(2 omega).
At v=1/100, theta_safe is about 0.000926. This is a sufficient spectral bound, not a necessary condition for positive excess. The actual surplus may be positive for much larger theta. In contrast the elementary holding-tag proof only certifies theta>3/4. It is important to resolve whether the shallow variant might satisfy the arithmetic test by a different identity. Section 5 supplies an exact countermodel.

## 5. Direct virtual-tag countermodel for shallow high-only noise

This result does not depend on the spectral value or on the primary mirror/activation theorems. We use the original exact assembly and the universally quantified algebra axioms r:axioms. Keep the original circuit and all its low data unchanged; the independent high-only noise c=beta_M u is held on U, as in Section 3. Choose R with adequate slack: for the fixed nonnoise circuit labels used below, all of their z values and all O_K(q^(M/d))-sized shifts lie well within the representative parallelotope D_R, and D_(R-M) contains every integral element of a fixed bounded coordinate box. This can always be enforced by the original R=O_K(m log^2 m) active-only bound with a larger constant and R-M tending to infinity. For the original N it holds eventually too. More explicitly the scaled coordinates in beta_R^(-1) of the chosen z and all the described shifts may be made less than 1/4 in absolute value; the balanced domains are coordinate cubes after scaling. This is a width-slack assumption, not an assumption about H/J or lane count.

### 5.1. Four feasible exact labels exhibiting a representative carry

Let Y(g) be the fixed section of G_M given by the output alphabet y=Y0+beta_m Y1. It has one exact integral value per residue and is bounded at the balanced M scale. There exist g0,d1,d2 in G_M with
    D_y=Y(g0+d1+d2)-Y(g0+d1)-Y(g0+d2)+Y(g0) != 0.       (13)
Otherwise, in particular taking g0=0, Y(g)-Y(0) would be an additive homomorphism from the nontrivial finite group G_M to the torsion-free additive group O_K, hence zero, contradicting injectivity. Choose such a triple and balanced integral reps delta_i of d_i. Fix all circuit labels of every lane, including controllers, seeds and fresh boxes, so z is fixed. It suffices to vary one output lane; all other outputs, masks and noise can be fixed arbitrarily.

For bits i,j in {0,1}, set
    y_ij=Y(g0+i d1+j d2),
    u_ij=(y_ij-Y(g0)-i delta_1-j delta_2)/beta_M,
    c_ij=beta_M u_ij.
The quotient u_ij is integral by the congruences, and its embeddings and integral-basis coordinates are O_K(1), uniformly in m. At the chosen R it lies in D_(R-M); thus every c_ij is an allowed independent high noise value. The exact shared difference is
    y_ij-z-c_ij=Y(g0)-z+i delta_1+j delta_2.
For the assignment e_ij choose
    U1_i=Y(g0)-z+i delta_1,
    U2_j=j delta_2,        U3=0,        carry=0.           (14)
The width slack ensures U1_i,U2_j lie in D_R. The exact share identity holds. Thus these are four genuine complete labels of the new tensor. At a share's holding vertices only its own bit can be observed, and at D the carry is constant. If desired we may instead use the third share for the j-bit and keep U2=0; this will be useful in the other half of the aperture. Original circuit and low values are constant on the four assignments. At the output vertices and on the noise holding set functions can depend on both bits. There is no need for two different outputs with the same *entire* exact share tuple; that would be impossible here because the output is injective modulo alpha^M. This is genuinely a four-label obstruction arising from the mixed representative carry.

### 5.2. Two-idempotent truncated virtual algebra

Choose an allowed rational prime p and corresponding place with arithmetic Frobenius h^-1, with h(D_y) nonzero after reduction. Such p exists because D_y !=0, only finitely many primes divide its norm, and the fixed regular Frobenius class supplies arbitrarily large allowed primes by Chebotarev (for K=Q, any sufficiently large prime). Fix any l in L^circ. Let k be the residue field of characteristic p.

For clarity we give the whole algebra. Use the ring over k of formal series with exponents (r1,r2) in the nonnegative part of Z[1/p]^2 and bounded base-p digit sum in each coordinate on the support (bounds may depend on the series). Each product coefficient is a finite sum: in each coordinate, representations of a fixed exponent as the sum of at most a fixed number of powers of p arise by a bounded number of reverse carries from its finite base-p expansion. There are finitely many such representations and partitions into factors. The same argument gives associativity; digit-sum subadditivity gives closure. Quotient by the ideal supported where at least one coordinate exceeds p-1. This is an ideal by nonnegativity, and every class has its unique retained coefficients in the closed exponent square. For variable t_i set
    z_i=sum_{a in Z} t_i^(p^a),  eta_i=z_i^(p-1).
Frobenius on these series is coefficientwise (nonconstant p-tuples cancel in characteristic p), so z_i^p=z_i and eta_i is idempotent. The coefficient of eta_i at r_i=p-1 is exactly one: all p-1 exponent summands must equal one. These identities survive the quotient including its boundary.

Choose two finite momenta P1,P2. Map each retained exponent to
    (r1/(p-1)) P1 + (r2/(p-1)) P2.
For every element let all its m spectra equal the closure of the images of its nonzero retained coefficients. This is a closed subset of the compact ordinary parallelogram generated by P1,P2, also closed in the manuscript's compactification. The last spectrum is empty exactly for zero, the unit has only the origin, and scalar invariance, nesting and the sum inclusion follow coefficientwise. For affine cuts, split retained coefficients by the sides of the image point, assigning boundary coefficients to either side. These linear maps sum to the identity and their closed spectra satisfy the required inclusions. For the product rule, if a point is in the product support closure, take nonzero product coefficients approaching it and choose a contributing pair of factor coefficients for each. Compactness gives limiting momenta in the two last spectra with sum equal to the target; all tags there are zero, so the required minimum is at most zero. The exceptional 0+0 maximum is zero as well. Outside the product support all m tags pass. Thus every virtual-algebra axiom holds. Injectivity of the exponent-to-momentum map is unnecessary; it records possible supports rather than cancelling coefficients with equal image.

Define the unital map from k^E by four-point evaluation and Boolean interpolation:
    f -> sum_{i,j} f(e_ij) eta_1^i(1-eta_1)^(1-i)
                              eta_2^j(1-eta_2)^(1-j).
It is an algebra map since these four idempotents are orthogonal and sum to one. A function of the first bit has support in [0,P1], of the second bit in [0,P2], and an arbitrary function of the two bits has support in their parallelogram. A constant function has at most the origin. For f=h(y) reduced at the chosen place, its mixed coefficient at exponent (p-1,p-1) is h(D_y) mod p !=0 by (13). Therefore it fails tag m at P*=P1+P2.

### 5.3. Geometry of the witness and the exact horizontal threshold

Take P*=(1,t), t in [2,3]. If t<=5/2 use
    P2=(1/3,2/3),    P1=P*-P2=(2/3,t-2/3)
and the second share for the j-bit in (14). If t>=5/2 use
    P2=(1/3,1),      P1=P*-P2=(2/3,t-1)
and the third share for the j-bit. The first ray's slope is in [2,3] in either case. The other ray has slope exactly 2 or 3 respectively. Both rays and their whole nonnegative parallelogram lie in the closed aperture cone. Hence h_Ky=0 on their supports. On the first bit the first-share endpoint D has support at most 2/3. On the second bit the endpoint E2 (or E3) has support at most 2/3, since the matching a.P2 (or b.P2) is zero. Both are strictly below G=3/4. All original circuit labels, other share and carry values are constant on the four assignments. The noise's arbitrary functions may depend on both bits.

If
    max(h_U(P1),h_U(P2),h_U(P*))<=G,                     (15)
then h_U<=G on the whole parallelogram, by convexity and h_U(0)=0. Every function of the varying noise at its holding sites satisfies the holding premise. This includes all k-valued functions of the exact labels, not just reductions of those labels. The same holds at every output and share site by the preceding support bounds. More formally at every original noncentral site the varying labels belong to the indicated subset of the two bits; any function locally determined by them has support in the corresponding segment or parallelogram, on which that site's linear functional is <=G. Any value held on several such sites has this bound at every vertex of its holding polytope. All other original indices are fixed. At O arbitrary functions are permitted since its support is zero. The original shares are held at their three endpoint pairs; redundant interior copies, if retained, obey the same bounds, and no differing extra copy of c is introduced at D. Coincident original circuit sites have only the fixed circuit registers. The low x_i are constant on the four assignments, so all initial low tag-one premises hold at every eligible momentum regardless of l. The strict holding premise applies only at support >G, not at equality. This checks the complete initial conditions, for the actual allowed virtual algebra, while h(y) fails tag m at s=1.

For U=[O,theta D], all three supports in (15) are at most theta. Therefore the high-only independent noise construction is inadmissible whenever theta<=3/4, including equality. For theta>3/4 its exact tag implication was established in Section 3. Thus, for this horizontal construction with the specified slack and unchanged share/carry geometry, the tag-admissibility threshold is **exactly**
    theta>3/4.                                         (16)
The positive shallow regime (11)--(12) does not pass the arithmetic gate. This conclusion is independent of the spectral upper-bound proof of the main ERH theorem. It uses only four labels and the virtual test itself. It also works for a full shallow independent balanced shift whose alphabet contains the small beta_M u_ij values.

### 5.4. Aperture-wide shape obstruction

The witness proves a useful necessary condition even for nonhorizontal U. Suppose
    h_U(1,2)<=2G,    h_U(1,3)<=2G.
If h_U(1,t)<=G anywhere in [2,3], choose the above rays for that t. The second ray has support <=2G/3. For t<=5/2, write the first ray as (2/3)[(1-a0)(1,t)+a0(1,3)] with a0=(t-2)/(2(3-t)) in [0,1/2]. Convexity gives h_U(P1)<=(2/3)[(1-a0)G+2a0G]<=G. For the other half of the interval the same argument uses endpoint 2 and a0=(3-t)/(2(t-2)). Thus (15) holds and the test fails. It follows that every admissible noise holding geometry in this bounded-endpoint class must satisfy
    h_U(1,t)>G for every t in [2,3].                    (17)
In particular all U with h_U<=s_+ on the aperture lie in the class. For an admissible U in it, the clipped high profile g=min(F,h_U) cannot lie below G s anywhere on the aperture. The four-label obstruction is not confined to a boundary ray or a measure-zero set.

For arbitrary larger endpoint supports, (15) still gives an explicit sufficient failure condition, but (17) is not asserted without the endpoint bound. For example at t<=5/2 it suffices that H2/3<=G and (2/3)[(1-a0) h_U(1,t)+a0 H3]<=G, together with h_U(1,t)<=G, where H_i denotes the corresponding endpoint support. Large endpoint walls might evade this particular countermodel while permitting shallower interior clipping. Whether such a noise shape passes the *universal* test is open; evading this witness is not a sufficiency theorem. The source holding proof would still require support >G at every target not covered by K_y.

### 5.5. A finite feasibility test for nonhorizontal noise

For a fixed target P*=(1,t) in the aperture and choice of j=2 or 3, one need not fix the preceding 2/3 and 1/3 split. Let P2 be the unknown two-coordinate vector and P1=P*-P2. The following is a finite linear feasibility problem (one inequality per noise vertex):
    P1,P2 belong to the closed positive aperture cone,
    s(P1)<=G,   E_j.P2<=G,
    u.P1<=G, u.P2<=G, u.P*<=G for every vertex u of U.
Any feasible point gives the same four-label countermodel, with bit 2 assigned to share j. All conditions in its proof were precisely these linear support constraints. Therefore admissibility requires infeasibility for every such target and j; feasibility is a rigorous rejection certificate. No optimizer of H or J, no virtual-algebra enumeration, and no spectral assumptions are needed for this test.

There is an explicit shape illustrating the remaining limitation. Let U be the symmetric segment with endpoints +/-L(-5/2,1), so h_U(1,t)=L|t-5/2|. At t=5/2 its support is zero. For the above feasibility problem, s(P2)>=1-G=1/4. If j=2 and z2 is its slope, E2.P2=s(P2)[2+L0(z2-2)]<=G forces z2<=2+1/L0; if j=3 it forces z2>=3-1/L0. With L0>=10 and L>=8, either way
    h_U(P2)>=L(1/4)(1/2-1/L0)>G.
Thus neither of these two-ray positive-aperture feasibility problems can reject this shape, even at its zero-support center. This is an exact limitation of the specified witness class; it does not certify actual admissibility. Its clipped profile also retains almost the full aperture: the interval on which min(1,L|t-5/2|)<1 has length 2/L, and the missing weighted angular mass is O(1/L) by the slope density. More complicated shapes or virtual witnesses are needed to exploit or rule out such large endpoint supports.

## 6. Status and continuation

PASS:
- Exact additive translation invariance of full assembled excess, including exact carry and all low/final output copies, without changing any original split.
- A single ordinary-copy pivot and the mandatory prefix cancellation (4)--(5).
- An actual tag-admissible low-budget counterexample to inferring growing spectral excess from raw high/prefix conditional balance alone.
- Exact high-only mask clipping (6), bounded-carry criterion (7)--(8), O(A)-scale Lipschitz bound and positive shallow spectral regime.
- A two-idempotent four-label virtual-algebra countermodel for the actual shallow high-only construction, with all axioms and held-function premises checked.
- Sharp horizontal admissibility threshold and aperture-wide necessary support condition in the bounded-endpoint noise class.

OPEN: the nA-scale spectral sign of the original active-only construction and the admissible clipped family theta>3/4. The positive lower bound at shallow theta fails the arithmetic gate by (16). No general quadratic barrier or admissible subquadratic growing-excess construction has been proved. The one-copy reduction does not evaluate the old nonlinear conditional spectral price. The full CRT modularization of every original split remains separate and unproved, although it is unnecessary for the new translation and high-noise comparisons.

Next: investigate shaped high-noise holding polytopes with larger endpoint support, using (15) to search for additional multi-momentum virtual witnesses, and compare the clipped high/prefix prices at the admissible minimum depth. A spectral lower bound at theta just above 3/4, or a proof of actual admissibility and positive excess for a nonhorizontal shape, would decide a concrete near-linear candidate. The source proofs, not raw conditional entropy or the independent noise alphabet alone, must account for the remaining price.

## Reproduction

Run node check.mjs. Exact finite regressions cover reversible full-share/carry translations and independent conditional high/prefix alphabets, high-only quotient identities, ordinary two-site conditional-copy ledgers, profile clipping on rational grids, exact mixed representative differences and four-label share feasibility over Z and a quadratic split-prime ideal, the aperture-wide geometry of both bit rays, and bounded finite approximants of the two-idempotent algebra. Finite approximants are checked with their truncation boundary defect; they are not asserted to be exact infinite-series virtual algebras. The analytical construction in Section 5 supplies the exact countermodel. No general H/J numerical evaluation, independent primary-source certification, or Lean compilation. No GPU/QPU/Colab or paid compute.
