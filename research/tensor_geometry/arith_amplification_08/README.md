# ARITH-AMPLIFICATION-08: active-prefix repair and the uniform-replication barrier

2026-12-14. Parent 8f5e652c9b13e14d2150d8920cb503c47de2cf05 (PR #130, push and PR CI passed).

This campaign closes the previously open mild affine-squeeze regime of the full primary digit assembly. After low residues are present, only the A active prefix masks affect the exact output. Their leading signals can be made freely readable by copying the q-ary inputs of the filtered-power circuits, without copying the controller or auxiliary split labels. The resulting bound proves a quadratic cost obstruction for uniform replication of the first digit block. A selective-squeeze alternative has a near-linear budget and passes the tag test, but its growing spectral excess remains open.

## 1. Source and scope

OpenAI, *The extended Riemann hypothesis for Dedekind zeta functions*, December 11 edition, primary TeX at commit 0a7d702ba75db81ba09de7600adeefcd637588c1, blob d2783a3cb8cda729d9eec750c3a06c4036ba12ce:
https://github.com/openai/math/blob/0a7d702ba75db81ba09de7600adeefcd637588c1/preprints/The-extended-Riemann-hypothesis-for-Dedekind-zeta-functions-December-11-2026/build/main.tex

Relevant labels: r:normalized, r:budget, r:admissible; t:reveal, t:read, t:knowledge (3501--3544); a:full, a:chosenprofile, a:outputandmask, a:integercarry, a:admitassembly (6876--7247); a:estimate and three choices of precision (7290--7539); a:fan, t:gates, t:born (7666 onward, 8819--9085); low correction proof (9297--9337); a:clock, a:band, a:peel (10427 onward, 10558--10636, 11397--11426). All relevant formulas were inspected at the pinned source. We use the published reveal and stable finite knowledge rules in J as inputs. No independent certification of the primary proof or Lean formalization is claimed. The new bound needs neither the prime-excess nor the activation theorem.

Notation: q fixed split digit prime, (alpha) principal prime, m=q^u, xi=delta/1000, A=floor(sqrt(log m)), N=floor(m^(1+2xi)), M=m+A<N for large m, n common lane count. G_R=O_K/(alpha^R) is a cyclic additive group and ring isomorphic to Z/q^R Z; beta_j generates (alpha^j). All logs natural. D=(1,0), s(P)=D.P, s_+=max(s,0), dmu=half arc length on unit circle, integral s_+ dmu=1, W(K)=integral h_K dmu. Final output depth 0<v<=1 includes official v=1/100.

T_low includes all prescribed low residue copies, T^+ additionally the exact output y at vD. Define
    B_low=(log q) sum_i [W(K_i union {V_i})-W(K_i)],
    e_v=(J(T^+)-H(T)-B_low)/n,
    d_low=H(T)+B_low-J(T_low)>=0.
The last inequality follows from reduction and t:reveal. Arguments below apply at each finite instance, with no restriction on n.

## 2. Active-prefix repair theorem

The primary assembly has
    y=Y_0+beta_m Y_1,   w=y-sum_{j=m}^{N-1} z_j.
Y_0,Y_1 range over fixed representatives modulo alpha^m and alpha^A. The exact y alphabet injects modulo alpha^M: reduce modulo alpha^m to recover the chosen Y_0, divide the remainder by beta_m, and reduce modulo alpha^A to recover Y_1. This works for the source's balanced representatives and generators without beta_{j+1}=alpha beta_j.

The original tensor holds y on K_y and three shares of w modulo alpha^N, whose holding support minimum is F. In T_low every correction
    c_j=z_j-beta_j o_j mod alpha^N
is known on F, stably under extension, by the digit contract. The source in fact proves both its low and high corrections known on s_+, which will matter for selective placement.

Put f=v s_+. Suppose an extension of T_low makes the leading signals o_j mod alpha^M known on f only for m<=j<M. Then all exact outputs can be copied to vD for zero extra J cost in that extension.

Proof:
(1) The available share decomposition of w gives knowledge on F, and adding the free corrections gives
    w'=w+sum_j c_j=y-sum_j beta_j o_j mod alpha^N
known on F.
(2) The additive quotient map G_N -> G_M preserves profiles by t:knowledge. All terms beta_j o_j with j>=M vanish in G_M. Therefore
    y mod alpha^M = w'+sum_{m<=j<M} beta_j o_j mod alpha^M
is known on min(F,f). Multiplication by beta_j is an additive homomorphism.
(3) The original holding read supplies h_Ky. The max rule gives knowledge on max(h_Ky,min(F,f)). In the primary share geometry, for s>0, F=s if h_Ky<=s, and otherwise h_Ky>=s; for s<=0 the target f=0. Thus the profile dominates f everywhere. This coverage survives an invertible linear map fixing D, by precomposition with the transpose.
(4) f is realized by [O,vD], so this is a zero-baseline ordinary copy of the residue at vD. Its alphabet bijection decodes exact y locally. The stable knowledge rule applies to all lanes and every extension retaining the identities.

If the repair extension costs at most R_J, monotonicity on dropping its auxiliary copies gives
    J(T^+)-J(T_low)<=R_J,
    n e_v <= R_J-d_low.                                 (1)
This is a joint mask bound. It accounts only for the A active masks irrespective of N. The inactive masks are eliminated by the existing corrections and quotient reduction; the original carry and all arithmetic identities remain in the tensor.

## 3. Repair of a leading-signal circuit

The low-digit leading coefficient circuit begins with Y, not with the other coefficient A_pad of A_pad+lambda Y. High seeds begin with Y itself. The assigned leading coefficients satisfy exact sum, product, permutation and split identities; high-digit upgrades retain the seed's o.

Lemma. Appending Y at vD makes o modulo any alpha^R known on f=v s_+ in J. This survives any invertible linear placement map fixing D, and extensions preserving the identities.

Proof. Work in G_R. Each original permutation matrix entry is held on the controller S, containing [O,D], so is known on f. Signed sums preserve f by t:knowledge. Biadditive products preserve f since f*f=f: positive-part subadditivity gives the lower bound and splitting off zero attains it. Permutation or inverse permutation is a sum of products of controller entries and vector coordinates.

For a split x=sum_a x_a with x known on f and holding supports h_a, subtraction of the other packets and the max rule give each packet knowledge on
    max(h_a,min(f,min_{b!=a}h_b)).
If at most one support is below f at every P, every packet is known on f. The actual source fan walls give support >=W0||P||>=s_+ outside each packet's open sector, with disjoint sectors including their boundary behavior. The gap split has the two supports at least B^210(3g s-r)_+ and B^210(3g s+r)_+, with g=B^-200; for s>0 at least one is >=3B^10 s. For s<=0 the target f vanishes. Hence the required at-most-one property holds. The discarded packets remain available for the exact subtraction identities. Retaining a subset and summing preserves f. This applies to every leading coefficient split even when an assigned leading coefficient is zero. The leading product uses only the two assigned leading coefficients.

Induct through the circuit to o. Affine covariance of this derivation follows because h_{A_geo K}(P)=h_K(A_geo^T P), min/max commute with precomposition, infimal convolution commutes by changing both variables, and f is unchanged when A_geo D=D. Thus it is a certificate for the actual leading signals, not an assumption that the filtered power equals the unfiltered power.

Write
    Delta_in,j(v)=W(K_in,j union {vD})-W(K_in,j)
                 =integral (v s-h_Kin,j)_+ dmu.
The original n-lane Y has at most q^n values and is held on K_in,j. Its copy costs at most n log(q) Delta_in,j(v) by t:reveal, independently of context. The lemma and (1) give
    e_v <= log(q) sum_{j=m}^{M-1} Delta_in,j(v) - d_low/n. (2)

Also, for any finite-read profile F_0<=s_+ and 0<t<=1, the normalized increment R_j(t;F_0) of reading o mod alpha at t F_0 over T_{j*} obeys
    R_j(t;F_0) <= n log(q) Delta_in,j(t).                 (3)
To see this, add Y at tD, then read for free, and compare orders using the nonnegativity of the normalized read and ordinary-copy increments. The argument includes high seeds in the upgraded context by stability.

## 4. Every polynomial uniform affine squeeze fails

Apply the previous campaign's map A_lambda(x,y)=(x+(5/2)y,lambda y), 0<lambda<=1, to all points. Values and correction identities are unchanged; A_lambda fixes D. For the source input holding set,
    h_Kin(1,z)=W0 max(0,1+z,-T0-z)
on positive-horizontal old slope z. For v<=1 the positive increment (v-h_Kin(1,z))_+ is supported on [-T0-v/W0,-1+v/W0], contained in z<=0 since W0>=1.

The angular mass in old slopes is dW=dz/[2(1+z^2)^(3/2)]. After the map, old slope z=5/2+lambda times new slope, and
    dW_lambda= lambda^2 dz/[2(lambda^2+(z-5/2)^2)^(3/2)].
On z<=0 one has (z-5/2)^2>=1+z^2, so dW_lambda<=lambda^2 dW. Hence Delta_in,j^lambda(v)<=lambda^2 Delta_in,j(v)<=lambda^2 v. By (2),
    e_v(T_lambda) <= A v log(q) lambda^2 - d_low(lambda)/n
                  <= A v log(q) lambda^2.                (4)
This bounds net excess of the complete transformed label tensor for all allowed associated H,J and every n, not just its original mirror witness. For every fixed epsilon>0, lambda=m^-epsilon gives limsup e_v<=0. Even lambda=O((log m)^-1/4) bounds e_v. In particular the initially open mild lambda=m^-1/10 case is now excluded. This deduction does not rely on campaign 07's artificial surplus.

At individual digit level, (3) also gives R_j(t;F_0)/(nt)<=lambda^2 log q; the original required bound at t=R^-1/2 is Delta log q-O(R^-1/2) for a fixed positive aperture mass Delta. It cannot survive polynomial squeeze, for any F_0<=s_+.

## 5. Quadratic cost for uniform replication of the first block

The source uses a fresh copy of its circuit at j=m for every position m<=j<ceil(N/2), with the same low data and same residue signal and only its tagged integer rescaled. Let L_1=ceil(N/2)-m. Each of its n L_1 low signals is A_pad+alpha Y held on K_in, with copy point 10mD and stated floor s_0=m^(-1-xi). The active A positions lie in this block for large m.

This geometry remains common to every first-block copy after any common invertible linear map fixing D, even if the other blocks have distinct geometries. Let
    E_K={u:s(u)>0,h_Kin(u)<=20m s(u)}, w_K=integral_E_K s dmu.
The first block alone costs C>=n L_1 w_K/s_0 since h_i>=0. The repair increment satisfies Delta_in(v)<=v w_K since v<=1<20m. Thus
    e_v <= A v log(q) (s_0/L_1) C/n.                    (5)
In particular e_v>=c A for c>0 forces
    C/n >= [c/(v log q)] L_1/s_0 = Omega(m^(2+3xi)).     (6)
Even replacing the specified floor by inf S_i=inf L/m<=m^xi/m gives Omega(m^(2+xi)). For e_v>=constant>0 the lower bound only loses a factor A=Theta(sqrt(log m)). Since L_1=Theta(m^(1+2xi)) for fixed xi>0 as m->infinity, every power-subquadratic C/n=o(m^(2-eta)) with eta>0 is incompatible with growing excess in this uniform-replication architecture.

This is a restricted quadratic theorem for the actual source construction with a common first-block input geometry and the assembly and repair hypotheses. It does not extend to arbitrary admissible tensors, to nonuniform re-placement of that block, or to a different mask scheme. Equal prices across the many replicated circuits are precisely why the active-prefix price is multiplied by L_1 rather than A.

## 6. Selective compression: near-linear tag-admissible candidate

Keep the original assembly and active A circuits untransformed. Apply A_lambda with lambda=m^-1 separately to every inactive constituent j>=M, preserving D. All finite values, labels, heights and identities remain unchanged. Unlike the uniform squeeze, this placement is not one global affine map.

Tag proof: each constituent's universal implication transports by its own transpose, as in campaign 03. At a full-tensor target s=1 with h_Ky<=G=3/4, the original assembly forces the slope into [1.9,3.1] for large m. For an inactive circuit, its old slope is 5/2+z/m, still in [1.9,3.1] for every z in that interval and m>=6. Thus all constituent tag conclusions hold at that target. If h_Ky>G, the original holding premise suffices. Otherwise all three original shares and carry supply the tags of w, and the sum identity supplies those of y by a:admitassembly. Infinite vertical target directions are covered by the unchanged K_y. Each constituent's label functions pull back into the full label set, so this uses the actual universal test, with shared l and arbitrary allowed algebras. The original corrections on s_+ transport separately and suffice for the unchanged F. Size constraints are preserved since the maps have bounded norm and fix D.

Cost: every inactive low exposure lies at a negative old slope. For low digits this follows from the K_in formula with upper endpoint -1+20m/W0<0 for large m. For high clock lows, a:band confines exposure to retained first-factor sectors I_x, negative by t:gates; the source chooses Z>2V. Thus each inactive budget is multiplied by at most lambda^2. Each active constituent has n bounded-width low inputs with floor m^(-1-xi) and angular mass <=1, costing O_{K,q}(n m^(1+xi)). The original source total budget is <=n m^(2+12xi). Consequently
    C_selective/n <= O_{K,q}(A m^(1+xi)) + m^(12xi).      (7)
This is strictly power-subquadratic, with a near-linear leading term, and within the actual budget ceiling.

The candidate is tag-admissible by the published source construction and covariance argument, but we have not established growing e_v. The upper bound (2) leaves order A headroom because active input geometry is unchanged. The source cancellation proof uses a near-full fresh-digit read at *every* position m<=j<N. For the inactive circuits (3) gives R_j(t;F)/(nt)<=log(q)/m^2; the original positive coefficient cannot persist as R grows. The original H-side upper estimate n N I_F log q therefore cannot simply be paired with a J-side lower estimate to claim positive excess. We need a new joint H/J comparison for the actual shared difference and carry.

Continuation gate: by (2), attaining e_v>=c A requires
    d_low/n <= log(q) sum_active Delta_in,j(v) - c A.
In particular d_low must be O(n A), despite the N-m much larger number of inactive masks. A lower bound omega(n A) would exclude the selective candidate; a sufficiently tight joint comparison could leave positive excess. Neither is proved here.

## 7. Verification

Run node check.mjs. Finite exact regressions cover quotient truncation, representative injectivity, carry identities, fan/gap knowledge-profile comparisons after shear, positive-part convolution, assembly profile coverage, negative exposure and density inequalities, selective aperture membership, and the repeated-block ledger. These do not compute H/J, instantiate the enormous primary circuits, test arbitrary virtual algebras in software, or independently certify source lemmas. No Lean compilation in this campaign. No GPU/QPU/Colab used.
