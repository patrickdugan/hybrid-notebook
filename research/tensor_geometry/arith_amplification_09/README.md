# ARITH-AMPLIFICATION-09: eliminating inactive masks and isolating the high-precision spectral gap

2026-12-14. Parent abb2ecc8de0ae14a157a01bd352d0ca39e4a9100 (PR #139; push and PR CI passed).

This campaign reduces the selective-squeeze proposal to an assembly containing only A active digit circuits. With chosen shear offsets and sufficiently small nonzero squeeze, its spectral excess agrees with the active-only assembly up to o(1) per lane. A second theorem cancels the entire low-precision prefix in H and J, leaving an explicit high-tail price difference as the only asymptotically significant unresolved term. This is a reduction of the near-linear construction problem; positive excess is still open.

## 1. Source and scope

OpenAI, *The extended Riemann hypothesis for Dedekind zeta functions*, December 11 edition, primary TeX inspected at commit 0a7d702ba75db81ba09de7600adeefcd637588c1 of openai/math, blob d2783a3cb8cda729d9eec750c3a06c4036ba12ce:
https://github.com/openai/math/blob/0a7d702ba75db81ba09de7600adeefcd637588c1/preprints/The-extended-Riemann-hypothesis-for-Dedekind-zeta-functions-December-11-2026/build/main.tex

Dependencies: r:legmove, r:residue, r:normalized, r:budget, r:admissible; a:widths and a:balanced (2130--2166); t:reveal, t:read, t:diagonalread, t:knowledge (3080--3650); a:full, a:chosenprofile, a:outputandmask, a:integercarry, a:admitassembly, a:triangular, a:estimate and three choices of precision (6876--7539); a:split, a:spliterror, a:fan (7590--7768); t:gates, t:born and low free correction (8819--9085, 9297--9337); a:clock, a:band and integral realization/peel (10427 onward, 10558--10636, 10727 onward, 11397--11426). The source's stable max/biadditive knowledge theorem is stated for J in characteristic q; we do not assume it for H. The results below are deductions conditional on the published source lemmas and the preceding campaign's repair theorem. No independent certification of the whole primary manuscript, numerical computation of H/J or Lean proof is claimed.

Let q be the fixed completely split digit prime with principal place (alpha), K the fixed number field of degree d, m=q^u, xi>0 the fixed regularity parameter, A=floor(sqrt(log m)), M=m+A, N=floor(m^(1+2xi)), and n the number of lanes. Set c=(log q)/d. Let G_R=O_K/(alpha^R) with additive group cyclic of order q^R. The generators beta_R and fixed representatives are those of a:balanced:
    |sigma(beta_R)| asymp_K exp(c R),
    |sigma(rep_R(x))| <= C_K exp(c R).
A quotient of bounded embeddings is in a fixed finite integral-basis box. D=(1,0), s(P)=D.P, dmu=half arc length, W(K)=integral h_K dmu, integral s_+ dmu=1. The primary assembly holds y on K_y and three shares on segments from O to D, 2D-a, 2D-b, with profile F equal to s on the slope aperture Omega=[2,3] for s>0. Put
    Delta=integral_Omega s dmu>0, I_F=integral F dmu,
    I_F-Delta=O(m^-10).
The copy depth is fixed 0<v<=1 (officially v=1/100). Let B_low denote the original low residue allowance, and e_v=(J(T^+)-H(T)-B_low)/n. Associated H,J satisfy J(T)<=H(T) for integral centered tensors by r:residue. All asymptotic statements below keep the source fixed-field data and xi fixed.

## 2. Active-only assembly and exact tail cancellation at a collinear collapse

### 2.1. Active-only arithmetic candidate

Retain precisely the A original low-digit constituents with j=m,...,M-1. These are independent scaled copies of the source circuit at j=m, with their original geometry, heights, low signals and free corrections. Discard all other digit circuits. Use the original independent output y=Y0+beta_m Y1, with Y0 and Y1 ranging over the prescribed reps modulo alpha^m and alpha^A. Form the new shared difference
    w_act=y-sum_{m<=j<M} z_j.
Share w_act modulo alpha^N on the original three share segments and append the exact carry C_act=(w_act-U1-U2-U3)/beta_N at D. This produces a finite centered integral label tensor T_act. The tag proof of a:admitassembly is unchanged: each active z_j passes tag m throughout the required aperture; in that aperture all share and carry supports exceed G=3/4 at horizontal coordinate one, hence w_act passes all tags, and the exact sum supplies y. Outside the aperture K_y itself supplies the holding premise, including infinite vertical targets. No inactive z_j is needed in this arithmetic implication. Their original role was spectral cancellation.

The low inputs of each retained constituent have bounded log width (for fixed K,q), n lanes, and floor m^(-1-xi). Consequently
    C_act/n = O_{K,q}(A m^(1+xi)).                          (1)
All output height and low-data bounds in r:admissible are preserved, including for the original N. Because the retained low z_j have log width <=c j+O_K(m log^2 m) by t:born and scaling by beta_j/beta_m, w_act has uniform log width O_K(m log^2 m). For fixed xi>0, N=m^(1+2xi)+O(1) eventually dominates this width divided by c. Thus the exact carry alphabet of each lane has size bounded by a constant C0 depending only on the field and fixed representative convention. This follows from balanced generator/representative bounds and the integral-basis box argument, including the sum of A terms. The family is tag-admissible by the source theorem; e_v has not yet been bounded below.

### 2.2. Exact local relabeling at D

Consider the selective candidate of campaign 08, but allow an independent shear offset b_j in I=[9/4,11/4] for each inactive constituent, and a common sufficiently small lambda>0. Apply
    L_{b,lambda}(x,y)=(x+b y,lambda y)
only to inactive constituent sites, retaining all original assembly sites. First allow lambda=0 for spectral comparison only. This singular map is not used for tag covariance.

Claim: at lambda=0 the exact integer z_j of each inactive constituent is locally available at D, after adding redundant copies of existing signals inside their projected holding intervals. This is a statement about finite label functions and local basis operations, in either characteristic.

Proof. Every original low/high seed input Y (and the low seed coefficient A_pad), and the controller pi, is held on a projected interval containing [O,D]. For K_in this follows from h_Kin(1,b)=W0 max(0,1+b,-T0-b)>1 and O is present. The original controller contains [O,D], which the map fixes. For every actual fan split of a signal known at D, all but at most one child have support >=W0||(1,b)||>=1 at (1,b), by the wall property of the disjoint open sectors; the same statement uses the chosen D0>=1 for other fan splits. These children have D in their projected holding intervals and can be copied there for free. Subtract them from the exact input to recover the remaining child, including discarded packets. For the gap split at least one child has support >=3B^10 at (1,b) by the two gap tips, so the identical subtraction argument applies. Thus every exact coefficient of the low polynomial circuit, or every high seed integer, is computable at D by induction on the actual sum, product, permutation and split operations. In the high clock extension the independent pads are held on U whose support is >=Z||P|| outside the negative first-factor sector; at (1,b) this gives an interval containing D. The bit values are local functions of the already computed x^+, so the subsequent integer correction circuit also computes at D by the same fan-split rule and local arithmetic. Its multipliers beta_j/gamma^d are integral as in the source. This recovers z_j, not just o_j mod alpha. All copies used from projected intervals are free by t:reveal, and all computations use original exact identities at each label.

Every inactive low residue point v_i D also belongs to its projected holding interval: the original low exposure E_i={z:h_Ki(1,z)<=2v_i} lies entirely at negative slopes (source low K_in formula and high a:band). Our b_j>0 implies h_Ki(1,b_j)>2v_i. Hence the inactive low allowance is zero at lambda=0, and all its extra low residue copies are redundant in both fields.

Let Z_tail=sum_inactive z_j, available at D. The original selective shared difference is w=w_act-Z_tail. If its exact carry is C=(w-U1-U2-U3)/beta_N, perform at O and D the relabeling
    U1' = rep_N(U1+Z_tail),
    C'  = C+(Z_tail+U1-U1')/beta_N.
The quotient is integral. At D we have U1, C and Z_tail; the inverse is U1=rep_N(U1'-Z_tail), C=C'+(U1'-Z_tail-U1)/beta_N. At O the full center label undergoes the corresponding bijection. U1 is held only on the first share segment [O,D] apart from redundant copies. The other two shares are unchanged. The new equation is exactly
    U1'+U2+U3+beta_N C'=w_act.
Given each fixed inactive label tuple, all allowed old share tuples correspond bijectively to the active-only share tuples. Therefore the transformed full central alphabet is a Cartesian product of the active-only label set with the independent inactive label sets. All other original and augmented legs are unchanged and depend on the corresponding factor. The additional copies used to compute Z_tail can be erased after the relabeling because the inactive factor retains its complete original labels. This proves local equivalence, in both fields, of the collapsed selective tensor (including its carry and optional output copies) to T_act times the collapsed inactive constituent tensors. No comparison of unequal coefficient-field prices is used in the relabeling.

Write T_j^0 for each inactive constituent at its singular projection. Additivity and zero inactive allowance now give the exact identity
    e_v(selective,lambda=0)
       = e_v(T_act) - (1/n) sum_inactive [H(T_j^0)-J(T_j^0)].       (2)
Each difference is nonnegative by r:residue. We next control their sum without assuming that arbitrary collinear tensor prices agree in the two fields.

## 3. A shear-averaging lemma controls all inactive birth errors

The source exact split lemma a:split gives a common nominal increment and an error bounded by
    C_K (h+g) integral F_split dmu + C_K exp(-g) rad(B),
    F_split=(min(h_A,h_B)-h_U)_+.
The geometric profile F_split is nonnegative and positively homogeneous. The same proof applies to the collinear projected polytopes, with exactly the same finite label values, h,g and split parameter, since it uses only t:read, t:reveal, and support functions. Nominal increments are recomputed with projected widths; they remain common to H and J. Independent diagonal steps remain exactly common. Any deterministic operation at original holding intersections remains free after projection (linear images preserve convex containment and original incidences).

For any nonnegative homogeneous profile f, under L_{b,0},
    integral f(L_{b,0}^T P) dmu(P) = f(1,b)+f(-1,-b).
Indeed each horizontal half-circle contributes integral |s| dmu=1. On each half-circle the corresponding slope density is
    dW(z)=dz/[2(1+z^2)^(3/2)].
For z in I=[9/4,11/4] one has 1+z^2<9, so this density is >1/54. Since |I|=1/2,
    mean_{b in I} integral f(L_{b,0}^T P)dmu(P)
        <=108 integral f(P)dmu(P).                              (3)
This uses both horizontal half-circles; f need not be even. Also ||L_{b,0}||<3 uniformly on I. Thus the mean of the projected exact-split error upper bounds is at most 108 times the original sum of those error upper bounds. The statement applies to all splits of a finite constituent together, not separately choosing an offset for every split.

The published birth comparisons in t:born and the high clock integral-realization proof bound the sum of the explicit split-error upper bounds by O(n/R_j) for each constituent, uniformly in contexts retaining its inputs. They include the high auxiliary fan splits. For any inactive j choose b_j in I whose projected total is no greater than its mean. The independent diagonal and local deterministic steps still have matching nominal values and all inactive low residue copies are free, so
    0<=H(T_j^0)-J(T_j^0)<=O_K(n/R_j)
with uniform constants inherited from the source's fixed-data error estimates. This choice of shear uses only its finite split geometry and bounds, not an evaluation of H/J. No general cut formula on a line for nonlinear centered tensors is assumed.

For the source three-block replication, the precisions are m^100, Theta(N^20), and (L_*+log m)^20 where L_*=ceil(exp((log log m)^2)). The lengths are at most N,N,L_* respectively. Hence
    sum_j 1/R_j
       = O(N m^-100 + N^-19 + L_* (L_*+log m)^-20)=o(1).
This bounds the total inactive reduction loss in (2) by o(n), including the last block for which a naive bound multiplying the errors by a polynomial in m could fail.

### Return to admissible nonzero squeeze

For every fixed finite m,n and set of chosen b_j, the source leg movement inequality implies convergence of H(T) and J(T^+) to their values at the projected positions as lambda decreases to zero. For a leg at old (x,y) the movement is lambda |y|; the weighted movement bounds are finite sums of these times log of leg dimension. The low allowances also converge: support functions change by at most lambda times the largest absolute old vertical vertex coordinate on the unit circle, and the positive-part width increment is Lipschitz in that change. Choose lambda>0 after all finite circuits and lane counts are fixed, with lambda<=m^-1 and <=1/10, so the total change in H,J,B_low divided by n is at most 1/m. There is no lower bound on the determinant or on separation of holding sites in the actual admissibility definition; all required QP upper bounds on radii/vertex counts and bounds on v_i,s_i and their reciprocals remain unchanged or bounded by a uniform multiple. An arbitrarily small positive lambda is legal even if its inverse is not QP.

For lambda>0, use invertible affine covariance separately on each inactive constituent. At a required assembly slope z in [1.9,3.1], the constituent test slope b_j+lambda z is still in [1.9,3.1] for b_j in I and lambda<=1/10. The original exact identities, shares and carry supply the same full tag proof as in campaign 08. The low frequency bands and horizontal copy points are unchanged. Since b_j>=1 and inactive exposed slopes are negative, the density calculation of campaign 03 bounds their angular budgets by lambda^2 times their original budgets. Therefore the selected nonzero-squeeze family is genuinely tag-admissible and satisfies
    C_selective/n=O(A m^(1+xi))+m^(12xi),
    e_v(selective)=e_v(T_act)+o(1).                             (4)
The second assertion follows from (2), (3), the summed birth estimates and continuity. It is an existence statement for these chosen individual offsets and sufficiently small nonzero lambda; it is not a uniform lower approximation for the original fixed b=5/2, lambda=m^-1 proposal. The active-only tensor itself has the smaller budget (1). In particular, an active-only positive result would immediately give a selective positive result, and retaining the compressed inactive circuits gives no asymptotic spectral advantage in this regime.

## 4. Exact precision splitting and stability beyond the width of the shared difference

We use the active-only circuits unchanged and vary just the precision of their shared difference. This is distinct from varying the original digit theorem's construction parameters. The low free-correction derivation on s_+ works modulo any alpha^R by its exact identities and integral multipliers.

For any precision R>L, map each rep_R share U_i locally to
    u_i=rep_L(U_i),
    v_i=(U_i-u_i)/beta_L mod alpha^(R-L).
This is a bijection of its basis alphabet (reconstruct by rep_R(u_i+beta_L v_i)). All share polytopes retain the corresponding local registers. The sum constraint modulo alpha^R is precisely the pair
    sum_i u_i = w_act mod alpha^L,
    sum_i v_i = (w_act-sum_i u_i)/beta_L mod alpha^(R-L).
The second is a read of the conditional high carry in the context after the first read, with the same profile F and a full set of high-share decompositions. The baselines add exactly by t:read because the logarithms of group orders add. Thus for any fixed base context, either H or J, and its normalized read costs R_P(R), the difference R_P(R)-R_P(L) is the normalized increment of this high conditional read, and is nonnegative. This statement is independent of the coefficient field and of any max-knowledge argument.

Choose L>=M such that w_act has embedding sizes <= C_K exp(cL), using its actual width or any valid upper bound. Then L=O_K(m log^2 m) suffices, versus N=Theta(m^(1+2xi)). The conditional carry (w_act-sum_i u_i)/beta_L has a uniformly bounded alphabet of cardinality <=C0. Revealing it from O to D in all n lanes costs at most n log C0; the high conditional read is then free since F<=s_+ (t:read profile comparison, valid for both H,J). Compute the joint increment in the opposite order and use nonnegativity to deduce
    0<=R_P(R)-R_P(L)<=n log C0.
The ordinary exact carries at L and R also have alphabet <=C0, so each increases price by an amount in [0,n log C0]. Consequently, including the carries, the change of either field's tensor price minus the shared-baseline change lies in [-n log C0,2n log C0]. This is valid with or without pre-existing low residues and final output copies. In particular
    |e_v(T_act,R)-e_v(T_act,L)|<=3 log C0.                      (5)
The bound holds for any R>=L with the same circuits, no prime argument required. The growing-excess target can therefore be studied with precision O_K(m log^2 m), without losing more than O_K(1) excess. The main issue is the tail above M, not the arbitrarily large original value of N. Changing the precision does not affect the tag proof, which uses the exact lifted share identity and the carry.

## 5. Full prefix cancellation in both fields

Use an active-only precision R>=L as in Section 4; one may take the original N. Let P_H be the base context of the product of the active original constituent tensors and independent y labels, before the shared mask or carry. Let P_J^v include all active low residues and additionally the exact y copies at vD. For v=0 the last copies are redundant at O. In P_J^v the copies of y are equivalent to copies of its two independent labels Y0,Y1, by the fixed alphabet bijection. For any k<=R write
    R_H(k) = normalized joint increment of reading w_act mod alpha^k at F over P_H,
    R_J^v(k) = corresponding increment over P_J^v.
For J these also equal the increments of reading
    w'= y-sum_active beta_j o_j mod alpha^k,
because the difference is known on F by the stable corrections and the additive quotient map. Comparing the orders of reading either masked value and the other establishes equality, exactly as in a:estimate. The H read is of the actual tagged w_act, and no free correction in H is assumed.

### 5.1. H prefix at M

Claim:
    R_H(M)=n M Delta log q + o(n).                             (6)
The upper bound n M I_F log q is t:read. For the lower bound, y modulo alpha^M is an independent uniform G_M label in each lane on K_y, while u=sum_active z_j modulo alpha^M depends only on the other factors. Apply the following elementary version of the triangular argument, valid for either field: for any 0<t<=1 temporarily supply a read of u at tF. In this context adding reads of y-u and y at tF in either order gives equal normalized increments, because the sum and difference of two available additive share decompositions are free on their common profile. This uses concatenation of the two lists and t:read, not the max rule of t:knowledge. The y read remains independent of the u context. Its increment is n M log q integral(tF-h_Ky)_+ dmu by t:diagonalread, at least n t M Delta log q. Convexity of the normalized read increment as a function of scale over the enlarged context therefore gives at least n M Delta log q for reading y-u at full F. Remove the temporary u read by the two-orders comparison, losing at most n t M I_F log q by t:read. Since t can be arbitrarily small at each fixed finite instance, the desired lower bound is n M Delta log q. As M(I_F-Delta)=o(1), (6) follows. This derivation avoids characteristic-zero use of the stable maximum/biadditive knowledge theorem.

### 5.2. J prefix at M, including the exact output

The digit-by-digit decomposition of a:estimate applies to w' modulo alpha^M. First read Y0 modulo alpha^m, independent of every active constituent. It is held on K_y union {vD} because y and (Y0,Y1) are interchangeable at the copied sites. Its normalized read increment is exactly
    n m log q integral(F-max(h_Ky,v s_+))_+ dmu
       = n m (1-v) Delta log q + O(n m (I_F-Delta)).
Each next digit j=m,...,M-1 is C_j-o_j mod alpha, with C_j depending only on Y0,Y1, earlier signals and earlier share labels (not the still independent digit j). Apply the published a:triangular lower bound using its original low-digit precision R_digit=m^100 and tau_digit=m^-50, with the original standalone residue-read guarantee. This gives n Delta log q-O(n m^-50) per active digit, and the upper bound n I_F log q. Adding the A increments gives
    R_J^v(M)=n [m(1-v)+A] Delta log q + o(n).                   (7)
Errors are O(n M (I_F-Delta)+n A m^-50)=o(n). The conclusion also holds at v=0. The argument is valid with the exact output copy, not just the Y1 block as in the original lower estimate. At the base level the output copy contributes exactly n M log q Delta_y(v), with
    Delta_y(v)=integral(v s-h_Ky)_+ dmu
              =v Delta+O(I_F-Delta).
On the complement of Omega, a positive integrand forces h_Ky<v s<=s and thus F=s, so this error bound follows pointwise. This accounts for the whole original output block before the prefix read.

### 5.3. The isolated high-tail gap

Define
    U_H=R_H(R)-R_H(M),
    U_J^v=R_J^v(R)-R_J^v(M).
Both are nonnegative conditional high-share read increments by Section 4, even when M is below the log-width cutoff. Write b_birth=sum_active(H(T_j)+B_j-J(T_j*)), nonnegative and O(n A/m^100)=o(n) by the published initial comparison. The independent base y contribution cancels, and the complete share baseline is the same in both fields. If c_H,c_J^v denote the ordinary final carry increments, each lies between 0 and n log C0 at the chosen precision R>=L. Exact accounting gives
    n e_v=n M log q Delta_y(v)-b_birth
                  + R_J^v(R)-R_H(R)+c_J^v-c_H.
Substitute (6) and (7). The m-sized copy cost cancels and the desired A-sized term survives:
    e_v(T_act,R)
       = A v Delta log q - (U_H-U_J^v)/n + O_K(1)+o(1).        (8)
The bounded error is solely the ordinary carry (the other specified errors are o(1)). The same accounting with no output copies gives the previous low-deficit gate in a sharper form:
    d_low/n=(U_H-U_J^0)/n+O_K(1)+o(1),
    [J(T^+)-J(T_low)]/n
          = A v Delta log q + (U_J^v-U_J^0)/n+O_K(1)+o(1).    (9)
We do not assume a sign for the second tail difference. Its value measures how the high shares change the prefix output increment. Nonnegativity of d_low implies U_H>=U_J^0-O_K(n)-o(n).

These equations identify a specific comparison of two conditional high-share masks, with identical geometric profile and arithmetic data, as the entire unresolved asymptotic gap. They replace the earlier comparison of O(nN) sharing costs. In particular, U_H-U_J^v=o(nA) would prove e_v~A v Delta log q and the near-linear joint gate. More generally a limsup of (U_H-U_J^v)/(nA) strictly less than v Delta log q suffices; a liminf strictly greater excludes the requested positive growth at that depth. Neither inequality is established here.

## 6. The J tail has only O(A) cost, independently of the precision

There is an additional upper bound on the unresolved terms:
    0<=U_J^v <= n log q sum_active Delta_in,j(1)+O_K(n)
                 <= n A log q+O_K(n).                        (10)
This holds for 0<=v<=1, without using a bound on the width of the raw leading signals.

Proof. Work with w' in the residue context just after its G_M prefix read, with the original y holding polytope, low residues and any vD output copies retained. Supply the original input vectors Y_j at D. By the campaign-08 leading-circuit repair proof the signals o_j modulo alpha^R are known on s_+, so their ordinary copies at D are free; this uses the actual characteristic-q knowledge rules. The G_M prefix shares give w' mod alpha^M on F. With the active o_j recovered, the active-prefix repair argument at depth 1 makes exact y known at D (the coverage max(h_Ky,F)>=s_+ and the alphabet injectivity suffice). Thus w' modulo alpha^R, and the fixed representatives W_R=rep_R(w'), a=rep_M(w'), are now available locally at D.

Decompose the high-share read above M as in Section 4. Its input is
    (W_R-sum_i u_i)/beta_M mod alpha^(R-M)
      = (W_R-a)/beta_M + (a-sum_i u_i)/beta_M mod alpha^(R-M).
The first term is computed at D. The second term is an algebraic integer (prefix congruence) with uniformly bounded embeddings, since a,u_i are all balanced reps at precision M. It can be copied from O to D at cost O_K(n), independently of R or the possibly huge value of W_R. The full conditional high input is then available at D, making its read at F<=s_+ free. Compare orders and discard the temporary ordinary copies as in Section 4. The Y_j copy costs are at most n log q sum Delta_in,j(1), and all free repairs are ordinary zero-baseline copies. This proves (10). Equality of read costs of w and w' at precisions M,R justifies using w' here.

Consequences: if the characteristic-zero conditional tail cost U_H/n grows faster than A, the active-only (and the selected collapse-equivalent) family cannot have positive growing excess. Conversely a proof U_H=o(nA) would suffice immediately for positive excess, without needing any further lower bound on U_J^v. The case of linear-in-A H-tail cost requires its comparison to U_J^v with the explicit small threshold v Delta log q. Neither the source's all-digit triangular lower estimate nor the ordinary residue-field knowledge rules provide the necessary H-tail estimate. It is especially important not to transfer the max rule for J to H without proof.

## 7. Gate and next target

PASS: near-linear tag-admissible active-only tensor; exact local factorization of collapsed inactive masks including the carries; averaged projection bounds yielding e_selective=e_act+o(1) for a chosen nonzero-squeeze family; bounded precision stability; full low-prefix cancellation; exact tail-gap criterion and O(n A) J-tail upper bound.

OPEN: evaluate or bound the characteristic-zero high-tail cost U_H for the active padded filtered-power circuits, and compare to U_J^v. This is now the sole unbounded correction in (8); the original N-m inactive circuits can be omitted. The mathematical argument uses the published source lemmas, so independent verification of those remains a separate obligation. No admissible family with both growing e_v and subquadratic budget is claimed.

A useful next task is to prove a characteristic-zero high-tail estimate specifically for the actual padded filtered integer circuits, or give a lower bound exceeding the threshold in (8). The residue-field max/biadditive read rule alone cannot settle it. The simplified active-only tensor and precision O(m log^2 m) provide a bounded target for that analysis.

## Reproduction

Run node check.mjs. Exact finite component regressions test the invertible first-share/carry translation, independence of its finite fibres, precision decomposition and conditional high-target identities with signed balanced generators, bounded prefix carries, local fan/gap repair after projection, density/norm and aperture inequalities, and the prefix/tail arithmetic ledger. They are not numerical spectral evaluations, tests of arbitrary virtual algebras, or Lean proofs. No GPU/QPU/Colab used.
