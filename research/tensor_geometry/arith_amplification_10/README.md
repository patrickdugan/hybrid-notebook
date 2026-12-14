# ARITH-AMPLIFICATION-10: exact-split repair in characteristic zero and the marginal repair gap

2026-12-14. Parent e2d6caa76cae1e042e7ac1e904ea72de32f48181 (PR #142; both offline replay workflows passed).

The previously unbounded characteristic-zero tail is now O(n A). We establish this using the actual fresh-label construction of the exact split lemma, rather than extending the characteristic-q maximum rule to characteristic zero. An exact local factorization after repair reduces the remaining leading coefficient to the difference between two marginal costs for the same repair copies. Explicit two-site examples show that the known prefix and initial repair prices alone do not fix its sign. The actual active-only positive-excess gate remains open.

## 1. Source and notation

Primary source, inspected at commit 0a7d702ba75db81ba09de7600adeefcd637588c1, blob d2783a3cb8cda729d9eec750c3a06c4036ba12ce:

https://github.com/openai/math/blob/0a7d702ba75db81ba09de7600adeefcd637588c1/preprints/The-extended-Riemann-hypothesis-for-Dedekind-zeta-functions-December-11-2026/build/main.tex

Relevant labels: t:reveal, t:read, t:diagonalread, t:birth, a:split and a:spliterror (lines 7590--7653), a:fan (7666 onward), t:gates and t:born (8819--9085), a:chosenprofile, a:outputandmask, a:integercarry, a:estimate, a:triangular, a:balanced. The source's t:knowledge maximum rule is used only in the residue characteristic. The new repair theorem in Section 2 uses only the exact split lemma, reveal, local operations and the source's common nominal increment comparisons. These are deductions from the published lemmas, not independent verification of them.

Use the active-only assembly of campaign 09: fixed K,q, m=q^u, A=floor(sqrt(log m)), M=m+A, n lanes, independent active low-digit circuits at positions m through M-1; each is the original circuit at j=m scaled integrally at its final output. Let y=Y0+beta_m Y1, w=y-sum_active z_j, and G_R=O_K/(alpha^R) with balanced representatives rep_R. The three share polytopes have minimum support profile F, with first share on [O,D], 0<=F<=s_+, where D=(1,0), s(P)=D.P. The original holding set K_y and F satisfy max(h_Ky,F)>=s_+. On the slope aperture Omega=[2,3], h_Ky=0 and F=s. Put Delta=integral_Omega s dmu, I_F=integral F dmu, I_F-Delta=O(m^-10). Fix output depth 0<v<=1, with v=1/100 official.

Let T_j be a constituent and T_j* its low-residue extension. Its independent q-ary vector inputs are the pad A_pad and the data Y, both originally held on K_in,j; its independent controller contains [O,D]. The low signal is A_pad+alpha Y, and its residue at 10mD reveals exactly A_pad. Define
    D_j = W(K_in,j union {D})-W(K_in,j),
    L_in = n log(q) sum_active D_j,
    E = sum of the source explicit exact-split increment error bounds
        over all active circuits.
The source estimates give E=O(n A/m^100)=o(n), with fixed data. In particular the exact fresh-box labels in the source are kept, not replaced by a formal power or a different split distribution. Let a_P denote the ordinary repair-copy increment before the assembly masks in field P (H, or J with the low residues). The output copies in J can be present at any fixed v, as the y context is independent at this stage.

## 2. Approximate ordinary-copy repair for exact-split circuits

### Lemma: an individual split with unchanged nominal width

Consider the exact split x=x_A+x_B of a:split: x originally held on U containing O, x_A is a fresh independent lattice box label with side length L, and x_B=x-x_A. The output holding polytopes are U vee A and U vee B. The common nominal increment in either H or J is
    b=d log(L) W(U vee A vee B).
Let epsilon denote its explicit increment-error upper bound in a:spliterror. Suppose in an augmented pre-split context x is already available at a point Q in U vee A vee B. Keep the same lattice label and exact arithmetic. Instead of U use U'=U vee {Q} and append copies of both split outputs at Q as part of the same split.

The nominal increment is still b, since U' vee A vee B=U vee A vee B. The error upper bound is at most the original epsilon: h_U'>=h_U lowers the nonnegative overlap integrand, and the width, box side length, h,g and rad(B) used in the original construction can be retained. The extra copies at new hull vertices are precisely copies at Q plus possibly redundant original copies. Thus, relative to applying the old split in its original pre-split context, the augmented split changes the price difference by at most epsilon in absolute value. This uses the published lower and upper bounds [b,b+epsilon], which hold in any pre-split centered context retaining x and its holdings, with the fresh label ranging freely. It does not apply to arbitrary contexts imposed *after* the split that condition its fresh label.

### Theorem: circuit repair by copying only the input values

Suppose a finite circuit consists of independent diagonal births, local deterministic operations, and such exact binary splits. All inputs to each deterministic operation can be evaluated locally once their values have been copied to Q. Assume Q lies in the union hull U vee A vee B for every split. Suppose any further independent births required as inputs are already held at Q, or are charged separately. If the initial input copies at Q cost a_seed, adding copies at Q of every intermediate value and all outputs costs at most
    a_seed + sum_split epsilon
over the completed original context.

Proof: run the original construction and the augmented construction in parallel as finite tensors, sharing the exact finite label identities and the fresh box parameters. For independent births the nominal increments agree; for deterministic gates append the outputs at Q by local maps. At each split use the preceding lemma. The difference of the complete tensor prices is bounded by the initial copy price plus the sum of the errors. This is a proof by adding copies during construction, not a claim that the characteristic-zero stable knowledge max rule holds in arbitrary contexts. Forgetting auxiliary repair copies can only lower the resulting increment.

For the actual low-digit circuit, Q=D satisfies the hypothesis for every binary node in a fan split. Its two opposite walls have combined support at least D0||P|| for all P, with D0>=1. Support-function ordering therefore implies their combined hull contains [O,D]. For the two gap tips B^210(3g,+/-1), g=B^-200, their maximum support is at least 3 B^10 s for s>0; for s<=0 the support of [O,D] vanishes. Thus the same inclusion holds. The controller is available at D without cost. This reasoning applies to every coefficient of the padded polynomial, not just its leading coefficient, and all products/sums/permutations use the actual finite integer values. It survives an invertible placement map fixing D, since hull containment and D are preserved.

In each active constituent define the **repair list** Q_j to be the ordinary exact copies at D of (A_pad,Y,z_j). One may use the larger list of all intermediate values to prove the bound and then erase them. The original independent seed pad and Y have respective copying costs n log(q) D_j each in H. In J the pad is already freely available at D from its residue copy at 10mD, leaving just the Y cost. The source birth comparison t:birth applied with the input copies already present before all splits shows that the cost of copying just the inputs after the original circuit is completed differs from that seed cost by at most E_j. This uses the same nominal increment for each unmodified split in both orders. In particular the lower bound for copying Q_j follows by forgetting its z_j copy. The augmented construction above gives the upper bound, including exact z_j at D. Summing over the independent constituents gives
    |a_H-2 L_in| <= E,
    |a_J-L_in| <= E.                                          (A)
All field comparisons here are ordinary geometric copying estimates; the arithmetic values and fresh label sets are exactly the source's. We neither move any original leg nor add an arithmetic low signal in this auxiliary repair.

## 3. Local factorization after repair (including the exact carry)

Let Q be the joint list of all Q_j, z=sum_active z_j. In the repaired context z is available at O and D. Consider the original mask of w=y-z at precision k, and its three shares U_i, with the first held on [O,D]. Replace the first share by
    U1'=rep_k(U1+z)
at O and D, leaving the others alone. Given the retained z, this is a reversible local change of the occupied basis labels at the two endpoints. Given the original circuit and y labels, every admissible share tuple is mapped bijectively onto a tuple with sum y mod alpha^k. Thus after reindexing the full central label, the repaired tensor with the w mask is locally equivalent to the independent product of the repaired circuit tensors and the y-only mask at the same precision. This works in either characteristic, before or after output copies of y.

If the exact carry C=(w-U1-U2-U3)/beta_k is present at D, also replace it by
    C'=C+(z+U1-U1')/beta_k.
This is integral, reversible with C=C'+(U1'-z-U1)/beta_k, and U1'+U2+U3+beta_k C'=y exactly. The same factorization holds with exact carries. This argument does not require copying the high carry of the old w at any extra site. It uses an ordinary local map at D acting on the repair, first-share and carry registers there. It is not a claim of cheap unconditional access to z at D.

For the y-only context, y is an independent uniform G_M alphabet with a fixed exact representative for each residue. At precision M the y mask price is given by t:diagonalread (the exact labels and residues are interchangeable). With y held on K_y and optionally copied to vD the normalized increment is
    R_y^v(M)=n M log(q) integral (F-max(h_Ky,v s_+))_+ dmu
            =n M (1-v) Delta log q + o(n).
At v=0 use h_Ky. The error is at most n M log(q)(I_F-Delta). The base y output copy costs n M log(q) Delta_y(v), with Delta_y(v)=v Delta+O(I_F-Delta). For each k>=M the width of y is <=c M+O_K(1), c=(log q)/d, by the balanced-representative bounds. The precision-splitting lemma from campaign 09 applies to y alone with cutoff M: the conditional carry after its prefix is a bounded-alphabet value. It follows in either field that
    0<=R_y^v(k)-R_y^v(M)<=O_K(n)
uniformly in k>=M and 0<=v<=1. The ordinary exact y-only carry at k>=M costs at most O_K(n) too. In particular after subtracting the common mask baseline, the price of the y-only tensor with the vD exact output in J differs from the price without that copy in H by O_K(n)+o(n). At precision M the cancellation is exact to the extent max(h_Ky,F)>=v s_+: pointwise
    (v s-h_Ky)_+ + (F-max(h_Ky,v s_+))_+ = (F-h_Ky)_+.
Thus no comparison of arbitrary nonlinear centered tensor prices across characteristics is needed in the y-only factor.

## 4. Quantitative resolution of the large-tail branch

Keep the exact notation R_H(k), R_J^v(k), U_H=R_H(R)-R_H(M), U_J^v=R_J^v(R)-R_J^v(M) from campaign 09, for the actual w mask with the carries temporarily omitted. Fix a finite instance and any precision R>=M. Define rho_H(k), rho_J^v(k) as the ordinary increment of appending Q (only the input and tagged integer copies) at D *after* reading the original w mod alpha^k. These numbers are nonnegative by forgetting the new copies. They are not assumed to be bounded by the corresponding unconditional repair price in an arbitrary context.

Compute the joint increment in two orders: first repair then mask, or first mask then repair. The exact factorization of Section 3 and the common baseline give
    R_H(k)+rho_H(k)       = a_H+R_y^0(k),
    R_J^v(k)+rho_J^v(k)   = a_J+R_y^v(k).                      (B)
This is exact, with no errors other than any separately estimated terms. The marginal repair costs are evaluated in the actual nonlinear contexts, so (B) does not silently substitute a cut integral or equate spectra in the two fields.

Use campaign 09's prefix formulas
    R_H(M)=n M Delta log q+o(n),
    R_J^v(M)=n[m(1-v)+A] Delta log q+o(n),
and (A). Then
    rho_H(M)=2 L_in+o(n),
    rho_J^v(M)=L_in-n A v Delta log q+o(n).                    (C)
In particular both are determined to o(n) before reading the high tail. Subtract (B) at M from (B) at R:
    U_H   = rho_H(M)-rho_H(R)+R_y^0(R)-R_y^0(M),
    U_J^v = rho_J^v(M)-rho_J^v(R)+R_y^v(R)-R_y^v(M).           (D)
Nonnegativity and the uniform y-only tail bound yield
    0<=U_H<=2 L_in+O_K(n)+o(n),
    0<=U_J^v<=L_in-n A v Delta log q+O_K(n)+o(n).              (E)
Since 0<=D_j<=1, the previously unresolved possibility U_H/n growing faster than A is excluded for this actual active-only construction. This conclusion holds for all R>=M, regardless of the logarithmic width of the tagged integers; it uses the precision bound for y, not a width bound on w. The O_K(n) error covers its bounded conditional carry only. The second inequality is stronger than the preceding O(n A log q) bound in campaign 09.

For the original K_in geometry, h_Kin(1,z)=W0 max(0,1+z,-T0-z). Thus D_j is the integral of the positive part of 1-h_Kin(1,z) against the slope density dW(z)=dz/[2(1+z^2)^(3/2)]. With W0,T0 tending to infinity it converges to the mass of z<-1, namely (1-1/sqrt(2))/2. Endpoint errors are bounded by O(1/W0+1/T0^2). All active copies have the same K_in, so L_in/(n A) tends to that constant times log q. This specifies the finite leading coefficient of the H-tail ceiling; it is still larger than v Delta log q.

## 5. New exact criterion with the original carry retained

Let bar_rho_H(R), bar_rho_J^v(R) be the price increments of Q in the full assembled tensors (with the exact w carry retained), including low residues and the optional exact output in J. They are again nonnegative. From Section 3 both full repaired tensors factor into their repaired active constituents and their y-only tensors with exact carry. The source's birth comparison gives
    sum_active (H(T_j)+B_j-J(T_j*))=O(E),
where B_j is the original low-copy allowance. After repair, the additional field-price difference is a_H-a_J=L_in+O(E). As shown in Section 3, the y-only assembled price difference, even with vD output copies in J, is O_K(n)+o(n). Rearranging the two exact factorization identities now gives
    n e_v = bar_rho_H(R)-bar_rho_J^v(R)-L_in+O_K(n)+o(n).       (F)

For any R>=M this formula holds including R=M, even if the original w carry is extremely large. The transformed y-only carry is bounded, and no estimate of the original w carry is used. For R>=the original width cutoff, the bar_rho differ from the corresponding rho by O_K(n), because both ordinary carry additions have bounded alphabets in both repaired and unrepaired contexts.

Thus the unresolved comparison can equivalently be expressed as a marginal exact-copy gap. To prove e_v>=c A, c>0 fixed, it suffices to show
    liminf [bar_rho_H(R)-bar_rho_J^v(R)-L_in]/(n A) > 0,
and such positive growing excess of order A requires that difference to be positive at that scale. The previously derived upper bound for the entire excess in campaign 08 also gives e_v<=A v log q, but does not establish this gap. The repair alphabet includes exact z_j, whose log width can be large. The marginal costs of the repair are bounded through (B)--(E) when the mask alone is used. It is not proved that z_j can be removed from the repair list in an arbitrary context already containing the full mask/carry for o(n A) cost: fresh split labels may be correlated with those masks. The approximate repair theorem of Section 2 cannot be invoked in such a conditioned context.

## 6. Two-site countermodels to deciding the tail from prefix prices

Here are exact finite diagnostics, not tag-admissible constructions. Put all original values at O, and use a second site D at distance one, with ordinary one-share masks and output copies at D (depth one). Let P,X,y be independent uniform digits in {0,...,q-1}. A low signal P+qX has residue P at D and allowance log q. Compare
    z0=X,
    z1=X+q P,
    w_i=y-z_i.
Take a precision R with q^R>q^2+q-1, so no full w alphabet collisions occur under reduction; e.g. R=3 for q>=2. The original mask copies w_i at D. In J append P and y at D. For either model the prefix w_i mod q has q values and is independent of (P,X). Given (P,y,w_i mod q) one recovers X. Thus R_H(1)=log q, R_J^1(1)=log q, a_H=2 log q, a_J=log q and rho_H(1)=2 log q, rho_J^1(1)=0 for both. Here A=1 and the toy prefix comprises just the active digit (no Y0 block). Adding the full w_i given P,y and its prefix produces no further J cost.

On two sites a geometric tensor functional equals the distance times log of the matrix rank: any matrix of rank r is equivalent by local maps to a wire of dimension r. For centered labels the rank is the number of distinct tuples on the noncentral side, over either coefficient field. The first model has full w alphabet of size 2q-1; the second has size q^2+q-1 (the q consecutive shifted intervals overlap or touch). In each model (P,y,w_i) distinguishes all q^3 central assignments. Consequently the complete excesses after subtracting the pad allowance are
    e0=2 log q-log(2q-1)>0,
    e1=2 log q-log(q^2+q-1)<0.
Independent product replication gives a linear gap of either sign. These are valid two-site spectral computations and give the same prefix and unconditional repair prices, but the tail distinguishes the two outcomes. They do not satisfy or purport to test the primary universal tag calculus, digit residue-read theorem, or the official aperture/depth. They establish only that the existing ledger data (A)--(C) and the two input alphabets alone cannot settle the high-tail sign. A successful proof needs to exploit the particular tagged polynomial output and its actual auxiliary split copies.

## 7. Status and continuation

PASS: approximate ordinary exact-copy repair in both fields for the actual padded low circuit; unconditional repair prices to o(n); exact post-repair mask/carry factorization; U_H<=2 L_in+O(n)=O(n A); sharpened J-tail ceiling; equivalent marginal-repair criterion for the actual assembled tensor at all precisions R>=M.

OPEN: a leading-order comparison of bar_rho_H and bar_rho_J^v for the actual padded filtered-power circuit. We have not established U_H-U_J^v=o(n A), either sign of the actual excess, or a universally admissible subquadratic positive-excess construction. The two-site examples are diagnostics outside the arithmetic gate.

Next: examine the high coefficients of the actual tagged polynomial as information about the pad and data given the full mask. One can attempt a *conditional* copy comparison after the real fresh-box split labels are correlated with w. The new repair formulation makes the needed quantity explicit and avoids any assumption of a characteristic-zero general max rule. Alternatively derive an actual lower bound on the H tail by certifying pad-dependent information in it. Tests should distinguish the two-site models in Section 6. No independent source certification or Lean compilation was performed.

## Reproduction

Run node check.mjs. The exact finite checks cover same-nominal hull geometry on rational grids and hull containment, exact split labels and ordinary copy determinacy in a synthetic split circuit, invertible first-share/carry translation including large tagged integers and signed generators, and exact two-site alphabet counts for the countermodels and their conditional repair ledgers. They do not numerically evaluate H/J for the primary circuits, prove the published split lemma, or certify arbitrary virtual algebras. No GPU/QPU/Colab used.
