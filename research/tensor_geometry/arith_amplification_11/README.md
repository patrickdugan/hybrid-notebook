# ARITH-AMPLIFICATION-11: unmasked high quotients, pad leakage, and final-fan localization

2026-12-14. Parent ce7245492df1ec2b07c02bb490228d03e7ea704d (PR #145; both offline replay workflows passed).

This campaign removes the independent output and its prefix shares from the remaining spectral comparison. The resulting formula expresses excess using a nonnegative high-mask deficit and the conditional cost of an A-digit prefix. It applies to the actual tagged integers, in both coefficient fields, without assuming a characteristic-zero maximum knowledge rule. We also localize the possible pad leakage to the final fan attachments in a residual-routed variant of the source circuit, and prove a negative asymptotic diagnostic for replacing the filtered powers by literal unfiltered powers. The positive-excess gate remains open.

## 1. Source, assumptions and notation

OpenAI, *The extended Riemann hypothesis for Dedekind zeta functions*, December 11 edition, primary TeX inspected at commit 0a7d702ba75db81ba09de7600adeefcd637588c1, blob d2783a3cb8cda729d9eec750c3a06c4036ba12ce:

https://github.com/openai/math/blob/0a7d702ba75db81ba09de7600adeefcd637588c1/preprints/The-extended-Riemann-hypothesis-for-Dedekind-zeta-functions-December-11-2026/build/main.tex

Relevant source dependencies: r:residue, r:normalized, r:budget, r:admissible, a:balanced; t:reveal and t:read, t:diagonalread (lines 3080--3398), t:knowledge (3501 onward, only used in J); t:birth, a:full, a:chosenprofile, a:outputandmask, a:integercarry, a:triangular and a:estimate (6876--7539); a:split and a:spliterror (7590--7653), a:fan (7666 onward), t:gates, t:born (8819--9085), the low free-correction proof (9297--9337), and t:transfer/t:power (9337--9976). We use the stated reveal, normalized finite-read, knowledge and exact-split estimates and the source's digit theorem as mathematical inputs. They were not independently formalized or certified here.

Use the active-only assembly of campaigns 09--10. The digit prime q and number field K (degree d, principal split place alpha) are fixed; m=q^u grows, A=floor(sqrt(log m)), M=m+A, n is the number of lanes. Write G_k=O_K/(alpha^k), a cyclic additive group of order q^k, with fixed balanced representatives rep_k and balanced ideal generators beta_k. The original y=Y0+beta_m Y1 has exactly one value for each residue in G_M and embedding sizes O_K(q^(M/d)). It is independent of the A active constituent circuits. Their product before low residues is X_H; their low-residue extension is X_* (the same integral centered label tensor can be evaluated in either field). Write
    z = sum_{j=m}^{M-1} z_j,       w = y-z,
    B_low = (log q) sum_i [W(K_i union {V_i})-W(K_i)].
The low residue of A_pad+alpha Y reveals exactly its independent q-ary pad. These are the only prescribed low residues of the active low-digit circuits.

The three original share polytopes have minimum support profile F, 0<=F<=s_+, D=(1,0), s(P)=D.P, dmu=half arc length on the unit circle. On Omega={s>0, 2<=r/s<=3}, F=s and h_Ky=0. Wherever s>0 and h_Ky<=s the assembly profile F=s. Define
    Delta = integral_Omega s dmu,
    I_F = integral F dmu,     I_F-Delta=O(m^-10).
Use fixed 0<=v<=1 for the exact output copy at vD (officially v=1/100). In particular v<=1 is a geometric parameter range, not a claim that the arithmetic upper theorem extends to every such depth.

Take mask precision R>=M large enough that w has embedding sizes O_K(q^(R/d)), so the exact final carry in the primary assembly has a uniformly bounded alphabet. R=N=floor(m^(1+2xi)) is sufficient for the original active circuits for all large m, by campaign 09. Define two actual circuit-only label functions, coordinatewise in each lane:
    p_z = z mod alpha^M,
    b_z = rep_M(z),
    Z   = (z-b_z)/beta_M mod alpha^(R-M).
Thus Z is the high quotient of the actual padded tagged sum. The quotient group is trivial if R=M. Do not replace Z by the high quotient of the leading polynomial before proving a valid comparison.

For P equal to H or J and base context X, write R_P(x;f | X) for normalized finite-read increment on profile f; omit X when clear. For several reads use the joint normalized increment (subtract the sum of their baselines). All finite tensors retain the full central label. The basic two-orders comparison uses ordinary or normalized increments of subsequent additions, with nonnegativity and the source upper bounds. We use it also when the added value is correlated with existing share labels.

## 2. Independent-output elimination

### Lemma 1: uniform independent label as an extra share

Let y be an independent full uniform G alphabet held on U containing O, and x a value in G in any centered context X. For either geometric functional, reading y-x on a profile f=min_i h_{K_i} has increment
    R_P(y-x;f | X tensor y_U)
      = (log |G|) integral(f-g) dmu + R_P(x;g | X),       (1)
    g=min(f,h_U).
The same holds for vectors of n independent uniform labels, with one mask per lane and factor n on the common first term, regardless of dependencies among the x coordinates.

Proof: the y label on U, with sign changed, is an extra share of -x together with the shares of y-x. The complete set of assignments is bijective, given each original central label: the extra share determines y, and the other shares range over all decompositions of the prescribed sum. Local reindexing at O and on U preserves the tensors in both directions. The longer list of share polytopes has profile g. Its baseline minus the original baseline minus the independent y diagonal value is exactly the first term by t:baseline. Signs can be reversed by local basis relabeling. This is an exact identity in either characteristic and does not require t:knowledge.

Crucially, (1) still holds with any additional read of a circuit-only value in X, with all its share labels retained. No information about y is included in such a read.

### Lemma 2: the high share input differs by a bounded carry

Use the precision decomposition of campaign 09, with prefix shares u_i=rep_M(U_i) for the w mask. The conditional high share input modulo alpha^(R-M) is
    (w-sum_i u_i)/beta_M
      = -Z+c,   c=(y-b_z-sum_i u_i)/beta_M.               (2)
This c is integral, because the prefix congruence holds. All four terms in its numerator are bounded in each embedding by O_K(q^(M/d)) (including the three u_i). Thus c has a fixed bounded integral-basis alphabet of size C0=O_K(1), independent of m,A,R,n and of the raw polynomial widths. This proof also works for any fixed choice of the balanced generators, without multiplicative compatibility.

In the context after the prefix w read, append an ordinary copy of c at D. Its cost before or after any high read is in [0,n log C0] by reveal from the center. In this enlarged context a finite read of c on F is free by profile comparison to the ordinary copy, since F<=s_+. Using sums of available decompositions, either the high read of c-Z or of Z makes the other free after adding the c shares. The two normalized increments are equal, by the two-orders argument and nonnegativity. Removing the temporary ordinary copy changes their difference by at most n log C0. (The common pre-read cost cancels, and each post-read copy cost lies in that interval.) Therefore the normalized conditional high increments differ by O_K(n) at most, uniformly.

### Theorem 1: high-tail reduction without the output

In H the independent output is held on K_y; in J the extra output copy means that it is held on K_y vee {vD}. Use
    g0=min(F,h_Ky),   gv=min(F,max(h_Ky,v s_+)).
Let U_H and U_J^v be the high-tail costs of campaign 09 for reading actual w above M. Then
    U_H   = R_H(Z;F | X_H) + O_K(n) + o(n),              (3)
    U_J^v = R_J(Z;F | X_* with p_z read on vF)
                                      + O_K(n) + o(n).   (4)
The errors can be taken uniform over 0<=v<=1, with the fixed geometric and field constants.

Proof: first apply (2) in the context with the prefix w read. To eliminate that prefix, compare two orders of reading the circuit-only Z and the prefix w. Apply (1) to the prefix read with and without the Z read; the common term cancels. Thus the marginal Z cost after the prefix w read is exactly its marginal cost after reading p_z on g0 (in H) or gv (in J) over the circuit-only context. No conditioning on fresh split labels has been discarded.

On Omega, g0=0 and gv=vF. Off Omega, all these profiles are between 0 and F. Hence integral g0<=I_F-Delta and integral |gv-vF|<=I_F-Delta. By t:read, deleting the g0 read changes the marginal Z increment by at most O(n M log(q)(I_F-Delta)), and replacing gv by vF changes it by at most twice that error. This follows by computing joint increments in the order with the Z read first, and comparing the single prefix increments separately. M(I_F-Delta)=o(1). Combine with (2).

This reduction does not assert that adding a read decreases every other marginal price. The estimates use nonnegative increments and uniform profile-comparison bounds, which are available in both fields.

## 3. Two nonnegative defects determine the leading excess

Let X_H^Z be X_H with the actual high quotient Z read on F, and X_*^Z the corresponding low-residue extension (same high read and share labels). Define
    d_high = H(X_H^Z)+B_low-J(X_*^Z).
This is nonnegative: apply coefficient reduction to the integral X_H^Z, and reveal each prescribed low residue on its original holding geometry. Define the remaining conditional prefix capacity
    P_J(v) = R_J(p_z;vF | X_*^Z).

### Theorem 2: unmasked spectral criterion

For the actual active-only assembled tensor, at precision R as specified above,
    n e_v = P_J(v)-d_high + O_K(n)+o(n).                   (5)
In particular there is no y, shared output prefix, or explicit final carry left in the leading comparison.

Proof directly from the full price ledger. The independent y contributions differ in the two fields exactly by
    n M log q integral(v s-h_Ky)_+ dmu.
The original mask baselines are common. Split the mask at M, and apply (1) to its prefix in each field. The difference between the common prefix terms is minus n M log q integral(gv-g0). The pointwise identity
    gv-g0=(v s-h_Ky)_+
holds for all momenta: if h_Ky<v s and s>0, then h_Ky<=s and F=s; otherwise there is no change. Hence the independent output price cancels this prefix difference exactly. Apply Lemma 2 and the two-orders part of Theorem 1 to the high increments. In H the total remaining normalized price is R_H(Z;F | X_H) up to the collar and bounded-carry errors. In J it is R_J(Z;F | X_*)+P_J(v), with the same types of errors. The exact original ordinary carry in each field costs at most O_K(n) at the chosen R. Finally subtract H(X_H)+B_low-J(X_*), and use the common high-read baseline to identify d_high. This proves (5), also at v=0.

The J-prefix capacity satisfies
    0<=P_J(v)<=n A v I_F log q,        0<=v<=1.             (6)
Indeed the published low correction identities give
    z - z_lead known on s_+ in X_*,
    z_lead=sum_active beta_j o_j,
after reduction modulo alpha^M. The finite knowledge rules persist after the high read (it retains the original labels and identities). At vF<=s_+, reading p_z is therefore equivalent in normalized increment to reading z_lead mod alpha^M, by comparing orders and appending the free difference. This latter value lies in the ideal subgroup (alpha^m)/(alpha^M). Split its shares at m. The first read is of zero modulo alpha^m and has only its baseline; the remaining conditional share group has order q^A. By t:read its normalized increment is at most n A v I_F log q, independently of the high mask and the auxiliary prefix carry. This argument does not assume that the inverse of the subgroup inclusion extends to an additive map on all of G_M.

Without the high read, the same prefix increment in X_* is n A v Delta log q+o(n) for each fixed v>0. To see the lower bound, successively read its A digits after the zero prefix, applying a:triangular to each independent constituent on the scaled profile vF. In the original active circuits the small probe scale tau=m^-50 is eventually below fixed v, and the error in the scaled triangular estimate is O(n tau) per digit. Earlier carry labels depend only on previous constituents and shares, not on the independent next o_j. The collar error n A (I_F-Delta) log q and total probe error are o(n). This verifies that the available A-digit prefix capacity is saturated before the high read.

Put
    d_prefix(v)=n A v I_F log q-P_J(v) >=0.
Then the exact leading criterion is
    e_v = A v I_F log q - [d_high+d_prefix(v)]/n
                              + O_K(1)+o(1).             (7)
Growing excess of order A requires a small sum of two nonnegative deficits, and a strict limsup below v Delta log q for that sum divided by n A is sufficient. At the official depth v=1/100, Delta=(3/sqrt(10)-2/sqrt(5))/2, the threshold is about 0.00027128 log q per active digit. This formulation avoids a subtraction of two potentially large unrelated high-tail prices.

There is also a depth sensitivity statement. On [0,1], P_J(v) equals the marginal read of the fixed leading prefix at vF. The latter is a nonnegative convex nondecreasing function for all v>=0 by t:read, and the subgroup argument bounds it above by n A v I_F log q for all v. Convexity plus this global linear upper bound gives Lipschitz constant n A I_F log q (otherwise a secant slope larger than the bound would remain that large at arbitrarily large v). Thus P_J(0)=0 and
    0<=P_J(v2)-P_J(v1)<=n A (v2-v1) I_F log q.
Consequently the change of excess with depth has these bounds per lane up to O_K(1)+o(1) by (5). No assertion about the sign of e_v at the official depth is made.

## 4. Pad-leakage obstruction for the actual high quotient

Both high-deficit mechanisms can be separated:
    d_high = d_red + d_allow,
    d_red = H(X_*^Z)-J(X_*^Z) >=0,
    d_allow = B_low - [H(X_*^Z)-H(X_H^Z)] >=0.            (8)
These follow from r:residue and the reveal bound. In particular H(X_*^Z) is well-defined on the same integral tensor as J(X_*^Z), retaining exact low residue labels as basis labels.

For the active input holding sets K_in,j define
    L_in(t)=n log q sum_active [W(K_in,j vee {tD})-W(K_in,j)].
Let p_H(t) be the ordinary H increment of appending just the independent pad vectors A_pad at tD to X_H^Z, with the actual high-quotient mask already present. For 0<=t<=10m define the pad leakage
    ell_pad(t)=L_in(t)-p_H(t).
It is nonnegative, and nondecreasing in t. The first claim follows from the context-independent reveal bound. For t2>=t1 the original pad copies at t2D allow the t1D copies for free by convexity. Conversely first copy at t1D and extend to t2D. The extension bound is L_in(t2)-L_in(t1), proving ell_pad(t2)>=ell_pad(t1). At the prescribed low depth 10m we have ell_pad(10m)=d_allow, since the low residues are exactly the pads. Consequently
    e_v <= A v I_F log q - ell_pad(t)/n - d_red/n
                                  + O_K(1)+o(1).         (9)
This is a quantitative no-go gate even if the high read is evaluated only at a short ordinary pad-copy depth t, with no need to examine the enormous original low-copy distance. A lower bound of order n A with coefficient exceeding the small threshold in (7) on either ell_pad(t) or d_red excludes positive growing excess. A zero leakage bound by itself is insufficient: the residue reduction deficit and conditional prefix deficit still need control. We do not claim that the actual circuit has large or small leakage.

### Independent high-quotient aggregation

Let Z_j=(z_j-rep_M(z_j))/beta_M mod alpha^(R-M). Then
    Z=sum_active Z_j + c_sum,
    c_sum=(sum_active rep_M(z_j)-rep_M(z))/beta_M.
The carry c_sum is integral with embeddings O_K(A+1), hence alphabet size at most (C_K(A+1))^d per lane. Copy it temporarily at D, compare high reads by the argument of Lemma 2, and remove it. In any extension retaining the circuit labels this changes normalized high-read cost by at most O_K(n log(A+1))=o(n A), including when a prefix read or pad copies are already present. In particular (5)--(9) can be used at leading order with the high read of sum Z_j in place of Z, paying o(n A) in the joint-price comparisons. The individual Z_j belong to independent contexts. Reading them all on F makes their sum read free by available decompositions, so the normalized sum read is at most the sum of their individual increments. Equality or a reverse bound on these increments has not been established.

## 5. Residual routing localizes the possible pad leakage to the final fan attachments

The padded filtered circuit computes its final R_m by taking retained packets from the final product fans of the two branches, then applying the controller and signed sums. Each fan has discarded sectors, including nonregular bins. Its actual binary exact-split construction allows either child to receive the fresh lattice box label, the other receiving input minus that label.

### Routing lemma

For a binary split tree and a chosen leaf, orient every node on the path to that leaf so the child containing it is the residual child. Other child orientations may be chosen arbitrarily. Holding the fresh box labels fixed, changing the root input by any integer delta changes just that leaf by delta and leaves all other leaves invariant. Proof by induction down the path. The statement is coordinatewise and coefficientwise, with the same box parameters and exact sum identities. In the symmetric fan walls of a:fan, interchanging the fresh and residual child preserves the nominal width and the split error upper bound: the two wall radii in a:spliterror are equal, and the overlap integrand is symmetric. It does not affect the assigned polynomial degree or the wall confinement tests.

Choose a discarded leaf in each final product fan, and route its unsplit product dependence to that leaf, for every polynomial coefficient and lane. In this local-contract-preserving reoriented variant, every retained final packet depends only on the final fresh box labels of its fan, not the unsplit product. In particular every exact tagged z_j is a fixed linear combination of these last box labels, with its permutation controller on branch I. All earlier gates, pad/data inputs and split labels enter the discarded packet copies, not the expression for z_j itself. This observation is about the reoriented variant; we do not assume it for an arbitrary fixed orientation of the original fan tree. The published tag and correction proofs use the same exact split and holding identities, and the relevant width and increment estimates remain valid under this reversal. A full independent certification of the primary proof is still outside scope.

### Pre-attachment factorization

Call the step that inserts the copies of all final product-fan children (and their deterministic dependent output copies) the final attachment. Before it, introduce its independent box labels at O only. This costs zero, and does not change any of the earlier gate data. Put the actual high-quotient read on F in place at this time. Its target is now a function of only these independent box labels and the controller(s).

The source permits common box alphabets across lanes of each fan and coefficient. Reindex at O all branch-I final box vectors by their corresponding permutation. For each controller label this is a bijection on the independent box-label product. The signed retained sum, and therefore the actual z, Z and p_z, are now functions of these reindexed labels alone. No earlier noncentral copy uses the final box labels. Thus before final attachment the high-mask tensor factors exactly as a product of the earlier circuit tensor and a circuit-independent high-read tensor at the central label and the share sites. The same holds with a joint prefix read. This is a local basis reindexing, not an independence assumption after the last copies have been attached.

In particular the pre-attachment pad-copy price at any tD is unaffected by the high mask. It equals L_in(t)+O(E_pre), by comparing the earlier exact-split births with and without the pad copy already present in the independent seed. Here E_pre<=E=O(n A/m^100) is their summed explicit source error bound. This comparison retains the original independent fresh label condition in every earlier split; the final random labels and the high read are independent of all earlier fresh labels.

Define Delta_att(t) as the H increment of the entire final attachment in the pre-attachment context with the high mask and pad copies at tD already present. Then the two orders of adding the pad copies and the final attachment give
    ell_pad(t)=Delta_att(0)-Delta_att(t)+O(E_pre).          (10)
Thus all possible leading-order pad leakage in this variant is localized to the final attachments. It cannot be attributed to the long earlier sequence of filtered multiplications. The exact-split bound with a fresh independent label does not automatically control Delta_att(t) here: the high mask is correlated with the final fresh labels. We do not use it to assert that (10) is small.

The analogous high-deficit ledger is
    d_high = [H(F_seed)-J(F_seed)]
                    + Delta_att,H-Delta_att,J+O(E_pre),
where F_seed is the independent high-read factor before final attachment and Delta_att,J is taken with the original low-pad residue copies present. The earlier birth comparisons and the independent pad allowance cancel up to their original errors.

### A local uniform-seed design condition over Q

For standard beta_j=q^j, suppose one terminal fresh variable in the constant coefficient of a final product fan of the j=m circuit contributes with coefficient +1 or -1 to z, has a box of q^R consecutive integers, and is independent of all the other final variables. Use identical boxes across lanes. Conditional on all the other variables, z mod q^R is then uniform, and the pair (p_z,Z) has the full Cartesian product of the two quotient alphabets. Before final attachment the separate high-read factor is an independent full G_(R-M) label read on F. Its spectral price is exactly the same in both fields by t:diagonalread. Its conditional prefix read at vF, before attachment, has full n M v I_F log q cost.

A unit final fresh variable can be arranged locally by pairing an adjacent retained and discarded regular bin as terminal siblings in a binary fan, making the retained child fresh. Grouping those adjacent bins as one item in the balanced tree keeps logarithmic depth. If the selected product has at least one retained regular bin and a neighboring discarded regular bin, this terminal label appears in the retained sum with coefficient of magnitude one. Other terminal variables remain independent. The condition on a q^R box can be met in the single exact-split lemma by taking g=R log q-h>=1 and selecting sufficiently long symmetric walls, provided the width and error inequalities of that lemma are met. This is a local design lemma with explicit sufficient conditions. We have not integrated a dominating q^R box into all of the primary circuit's simultaneous parameter bounds or certified the resulting total positive-excess gate. Even under this uniformity condition, the final attachment differences in (10) and the post-attachment A-digit prefix capacity still need to be proved. The pre-attachment uniform M-digit prefix is not the J prefix after all correction identities are supplied.

## 6. Negative diagnostic: literal padded powers have a large high-quotient leak

This is a rigorous two-site example outside the arithmetic tag gate, intended to distinguish the filtered circuit from the literal unfiltered polynomial. It is not evidence that the actual filtered output equals the power.

Over Q fix q>=3 and m tending to infinity (one can take m=q^u). Let A=o(m), A>=1. For independent digits P_j,Y_j in {0,...,q-1}, put x_j=P_j+q Y_j and
    z=sum_{j=0}^{A-1} q^j x_j^m,
    Q0=q^(m+A),     y uniform on {0,...,Q0-1},     w=y-z.
All original seed values are at O. A second site D, at distance one, receives exact w in H and additionally the pad vector and exact y in J. Subtract the original pad allowance A log q. As in campaign 10, every geometric spectral functional at two sites is log flattening rank; for a centered tensor this rank is the number of distinct tuples of the noncentral indices. No average cut-rank interpretation is needed.

Take S={q+1,...,q^2-1}, of size s=q^2-q-1. On assignments in S^A, write z=sum_b N_b b^m with N_b=sum_{j:x_j=b}q^j. The vector of N_b distinguishes all assignments by uniqueness of base-q expansion. For two distinct assignments take the largest b for which the coefficients differ. Then
    |z-z'| >= b^m - s q^A (b-1)^m.
For fixed q and A=o(m), the second term is less than b^m/2 for all b in S and sufficiently large m. Also b^m/2>2Q0 uniformly, since b>=q+1. Therefore the w alphabets for distinct restricted assignments are disjoint intervals of length Q0, and their high quotients floor(z/Q0) (or the balanced quotient) are distinct. Thus
    rank_H >= Q0 s^A,       rank_J <= Q0 q^(2A).
The exact two-site excess satisfies
    e <= A log(q/s) < 0.                                 (11)
This is a negative linear-in-A upper bound, not just a small finite example. Replicating independent lanes adds the prices.

The new leakage criterion identifies why: reading the high quotient at D already has at least s^A values, whereas its joint alphabet with the pad vector has at most q^(2A). Consequently its marginal pad reveal cost at D is at most log(q^(2A)/s^A), so ell_pad(1)>=A log(s/q). In the literal power model this is order A log q for large fixed q. It rules out identifying the needed H-tail estimates with those of an unfiltered integer power. The primary angular filtering, exact split packets and their holding information are essential and must be analyzed separately.

## 7. Gate and next obligation

PASS: exact independent-output/extra-share identity in both fields; reduction of the actual high mask to a circuit-only quotient; two nonnegative defects determining the excess to O(1) per lane; quantitative ordinary pad-leakage obstruction; leading-order independent high-quotient aggregation; residual routing and exact pre-attachment independence in the reoriented final-fan variant; explicit negative theorem for the two-site literal-power substitute.

OPEN: the leading sign for the actual active-only filtered circuit. Formula (7) requires control of d_high+d_prefix(v) at scale n A with a small explicit coefficient. The unfiltered-power model violates the needed criterion but is not tag-admissible. The residual-routed variant localizes pad leakage to final attachments, without establishing their conditional H/J difference. No independent certification of the published primary lemmas or Lean compilation was performed.

Next: study the final product-fan attachments with their fresh box labels already correlated with a read of the high quotient. In particular, prove a conditional exact-split comparison under such a read or find a certified lower bound for ell_pad(t) in (10). The uniform-seed design condition isolates the same attachment step by removing the seed reduction error. It still needs integration and a post-attachment comparison. A promising finite benchmark is the one-split situation x=a+b, with a chosen uniform box and an extra high-quotient read of the retained child, comparing the pad marginal before and after the residual child is copied. Any conclusion for the full nonlinear filtered circuit must retain the actual packet-copy geometry, not substitute bipartite rank or the literal power model.

## Reproduction

Run node check.mjs. Exact finite regressions test the uniform-output prefix identity and bounded high carry on two-site arbitrary label contexts, the profile cancellation and collar comparison, the two-defect ledger up to bounded carry factors, high-quotient aggregate carries, binary-tree residual routing, permutation reindexing and unit-box uniformity. The literal-power tests count huge exact alphabet unions using BigInt intervals, without enumerating the full y alphabet. These are component tests, not a computation of H/J for the primary circuits, an enumeration of virtual algebras, or Lean verification. No GPU/QPU/Colab used.
