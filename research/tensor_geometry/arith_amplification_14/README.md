# ARITH-AMPLIFICATION-14: shared-controller read saturation and the linear rank criterion

2026-12-14. Parent d0b04fef60d0a56a94d899a27b9d3b6d0cd6e017 (draft PR #155; both push and pull-request offline replay CI passed).

We obtain a coupled-read theorem for a variable controller on independent uniform inputs, including simultaneous high and low reads at different depths. It uses the primary reflection theorem and finite-read completion, with no permutation copy at the upper share sites. The result gives a rank criterion for the high-mask and prefix deficits of linear controlled surrogates. In particular a nontrivial controlled high row on the original single-pad, single-data seed destroys the leading positive coefficient if the target prefix uses that same data direction. A coupled-branch example retaining the actual gap split shows that the two-products identity alone does not provide a free angular transfer. These are exact asymptotic results for the specified seed and linear read classes, not a classification of the nonlinear high quotient in the active-only construction.

## 1. Source and notation

Primary source inspected at commit 0a7d702ba75db81ba09de7600adeefcd637588c1 of openai/math, blob d2783a3cb8cda729d9eec750c3a06c4036ba12ce:
https://github.com/openai/math/blob/0a7d702ba75db81ba09de7600adeefcd637588c1/preprints/The-extended-Riemann-hypothesis-for-Dedekind-zeta-functions-December-11-2026/build/main.tex

Dependencies: r:residue; t:reveal, t:read, t:baseline, t:diagonalread and t:knowledge (3080--3606); t:mirrorbound and t:mirrorgain (7844 onward); t:twist, t:wire, t:unfold and t:reflected (8290--8625); t:two-products and t:gates (8708 onward); t:born and t:mirrorbudget (8960--9046); a:split and a:spliterror (7590--7653); a:chosenprofile (7134--7180). The new theorems are deductions from these published inputs. In particular, they do not independently establish the primary mirror theorem or the existence of its spectral space. The maximum knowledge rule is used only for J. All H conclusions use common baselines, the elementary finite-read upper bound, and J<=H on integral centered tensors. No averaging of flattening ranks for general spectral values is assumed.

The primary digit prime q is fixed. We use finite cyclic q-groups (including F_q additively); their elements may be encoded as finite integral basis labels. Each lane carries a list of independent uniform group labels Y_1,...,Y_k, all held on the same K_1. The permutation pi is independent, uniform over the entire S_n, and held on S. The same pi acts simultaneously on every n-lane vector Y_i. The controller remains variable; we never specialize it to a fixed permutation in the price estimates below.

In the primary mirror geometry take, for W>=2 and T>=1,
    K_c=conv{O,W(-1,0),W(-T,-1)},
    K_0=conv{O,W(-1,0),W(1,1)},
    K_1=conv(K_c union K_0).
Assume S lies below the horizontal axis, contains K_c, and its axis interval covers [-T,T] and the horizontal projection of K_0, as in t:mirrorbound. The actual S of the primary circuit has these properties with W=W0 and T=T0. Put D=(1,0), V=(-1,1), P=(s,r), h_V=(r-s)_+ (the support of [O,V]), and
    Gamma={s>0,r>s},      I_mir=integral_Gamma (r-s) dmu.
Here dmu is half arc length on the unit circle, integral s_+ dmu=1. For L0>=4 use the original assembly profile
    F=min(s_+,(2s-a.P)_+,(2s-b.P)_+),
    a=L0(2,-1), b=L0(-3,1).
It vanishes off Gamma, has F=s on Omega={s>0,2<=r/s<=3}, and
    Delta=integral_Omega s dmu=(3/sqrt(10)-2/sqrt(5))/2,
    I_F=integral F dmu=Delta+O(L0^-1).
Write R_P for normalized finite-read increments in P=H or J; bold Jnt below means a joint increment with the sum of its mask baselines subtracted. The seed uses ordinary diagonal labels for all data and for pi, so its base value is exactly common to H and J. Ranks in Section 4 are finite-field ranks of constant coefficient matrices, not spectral ranks of arbitrary placed tensors.

## 2. Joint saturation for multiple independent controlled labels

For independent uniform Y_i with alphabets G_i cyclic of order Q_i=q^e_i, set b_i=pi Y_i and Q_tot=product_i Q_i. The joint seed label per lane has Q_tot values. The primary t:mirrorbound applies to the controlled diagonal of dimension Q_tot: its proof via t:twist, t:wire and t:reflected uses arbitrary diagonal dimension D and the coefficient field F_q; changing this dimension does not change the coefficient field. In particular for each fixed finite geometry and Q_tot, choose n sufficiently large that the increase for the complete ordinary vector copy (b_1,...,b_k) at V is at least
    n log(Q_tot) [I_mir - 1/(2T) - eps_n],
where eps_n>=0 can be made arbitrarily small. The assertion is asymptotic in lanes for fixed data, exactly the order of limits used in the primary digit construction. There is no quantitative lane convergence rate. A finite list of alphabet products can be handled by one sufficiently large n.

**Theorem 1 (joint mirror saturation).** For any finite list of nonnegative finite-read profiles f_i supported in Gamma, the joint normalized read price of the b_i in J satisfies
    sum_i n log Q_i integral min(f_i,h_V) dmu - E0
       <= Jnt_J({b_i on f_i})
       <= sum_i n log Q_i integral f_i dmu,                 (1)
where
    E0=n log(Q_tot)[1/(2T)+eps_n+sqrt(2)/(2(W-1))].
The support condition means f_i=0 outside Gamma, including its boundary; the assembly profiles t_i F obey it. In particular, for f_i=t_i F, 0<=t_i<=1, put
    eta=1/(2T)+eps_n+sqrt(2)/(2(W-1))+1/L0^2.
Then for either field,
    n I_F sum_i t_i log Q_i - n log(Q_tot) eta
       <= Jnt_P({b_i on t_i F})
       <= n I_F sum_i t_i log Q_i.                         (2)

Proof. Each b_i is freely held on K_c, since both pi and Y_i are held there. Start with the joint read on f_i. In J the maximum rule t:knowledge supplies a free read on max(f_i,h_Kc). Complete the ordinary copy of b_i at V. Its additional normalized cost is at most
    n log Q_i integral (h_V-max(f_i,h_Kc))_+ dmu.
For clarity this is a joint-context estimate: after the existing read and held copies, appending a read on the pointwise maximum with h_V makes the desired ordinary copy free. Conversely the old and new reads together make that maximum read free by t:knowledge. Compare the single-read profiles using t:read and change orders; the bound holds even with other reads retained. Apply it successively to each b_i. The completed tensor contains the full mirror copy, whose price has the lower bound above. Nonnegativity of every normalized increment gives a lower bound for the original joint reads.

On Gamma, h_Kc=0 and the completion integrand equals h_V-min(f_i,h_V). For s>0 outside Gamma the integrand vanishes. For s<=0, positive deficit requires r>(W-1)|s|, since h_Kc>=W|s|. The arc there has half-arc measure at most 1/[2(W-1)], and h_V<=sqrt(2) on the unit circle. This proves (1); the upper bound is t:read applied to each successive read. For the assembly profile, a positive difference t_i F-h_V can occur only at slopes z=r/s in [2-2/L0,2]. It is at most (2-z)s there. Using the slope density dz/[2(1+z^2)^(3/2)] for s dmu,
    integral (t_i F-h_V)_+ dmu <= 1/L0^2.
This proves the J version of (2). The same finite-read tensor has an integral label realization and the same mask baseline in H and J. The original independent seed has equal base price, so the reduction inequality r:residue and the universal upper bound in H prove (2) there too. No characteristic-zero maximum rule is required.

Consequences: for arbitrary depths t_i in [0,1], the common controller does not produce a leading saving in the joint information price of independent controlled uniform input vectors. The deficit from the independent-read capacity and the H-J gap are each bounded by n log(Q_tot) eta. This is stronger than proving large single reads, since those alone would allow a large correlation loss in a joint read. The bound uses the *single* full joint mirror copy for the completion argument.

### Uniform mixed precision

Let Y be uniform on G_R=O_K/(alpha^R) in each lane. For 1<=M<R, choose the balanced representative b_M and generator beta_M as in the primary source. The label decomposition
    Y -> (Y mod alpha^M,(Y-b_M(Y))/beta_M mod alpha^(R-M))
is a bijection onto G_M x G_(R-M). The two components are independent uniformly distributed, even after this fixed local relabeling at all holding vertices. Lane permutations commute with both coordinatewise functions. Thus for b=pi Y, Z=h(b) and p=b mod alpha^M, Theorem 1 gives
    n [(R-M)+v M] I_F log q - n R log q eta
        <= Jnt_P(Z on F, p on vF)
        <= n [(R-M)+v M] I_F log q.
Subtracting the high-only read upper bound proves
    n v M I_F log q - n R log q eta
        <= R_P(p;vF | Z on F)
        <= n v M I_F log q.                              (3)
The high and prefix need not be read with separate permutations. In particular for this uniform controlled seed, the high read does not eliminate the leading capacity of an independent lower component. If the high-only and joint read errors are o(nM), the conditional prefix is saturated to that accuracy. In growing parameters one must check R eta=o(M), including the chosen finite-n mirror error; the theorem does not assume this automatically for arbitrary R.

An additional independent pad held on K_1 and revealed at 10mD contributes exactly its independent reveal price, before or after these Y-only masks. Thus in this uniform linear seed the high deficit relative to that pad allowance is bounded by the seed mirror error. This is a diagnostic, not the primary tagged construction: the actual p_z and Z=h(z) are nonlinear functions of the split labels and are not asserted to be independent input digit components.

## 3. Stability through the actual fresh-label birth steps

The source t:birth bounds every exact split by a common nominal interval [b,b+eps] in contexts retaining the inputs with the next fresh label unconditioned. Let E_birth be the sum of these eps over the relevant low circuits. Take any joint masks and ordinary copies of functions of original seed labels only (including controlled linear combinations of the Y_i or their mixed-precision components). They may depend on pi. Add these masks before running the original exact split construction, retaining its original fresh independent box distributions. At each split the published nominal interval is valid with or without those prior reads. Deterministic copies at holding intersections have zero increment in both orders. Hence the marginal joint-read price before and after the exact circuit is built differs by at most E_birth in each field, by comparing the two orders; mask baselines are identical. The same statement holds with a previous collection of such seed-only reads already present.

In the actual primary low circuit E_birth=O(n A/m^100) for the A active digits at its low precision parameter. This supplies exact leading prices for *surrogate reads of seed functions* over the completed original circuit. It does not justify moving a read of the actual final high quotient ahead of the exact split steps, because that quotient depends on their fresh labels. In particular this theorem does not remove the conditional attachment obstruction of campaigns 11--13.

## 4. A shared-controller weighted rank theorem

Now let the seed entries be independent uniform F_q labels and use row matrices over F_q acting on the k distinct input vectors (not on their lane index). For each constant row l choose a depth t_l in [0,1], and read the n-lane vector pi(l Y) at t_l F. Let
    r(t)=dim_Fq span{l: t_l>=t}, 0<t<=1.
Then
    Jnt_P({pi(l Y) on t_l F})
       = n I_F log q integral_0^1 r(t) dt + err_P,        (4)
where -n k log q eta <= err_P<=0, for a lane count meeting the mirror bounds for all relevant ranks. The same leading formula with an additional absolute E_birth error holds for the original circuit built from those seed inputs, by Section 3.

Proof. Sort the rows by nonincreasing t_l, discarding zero-depth rows if desired. Keep a row precisely when it increases the rank of the previous retained rows. Every omitted row is a constant linear combination of retained rows of at least its own depth; their reads can be weakened by t:read and linearly combined on the same share list. Thus omitted reads are stably free after the retained masks, in either field, using only available additive decompositions. The retained rows form a basis of their row span. Extend to an invertible change of coordinates of the original seed data. The corresponding uniform independent vectors are diagonals on K_1, and pi acts on their lane index so it commutes with the constant change of coordinates on the input index. The unused independent diagonals separate unchanged. Apply (2) to the retained vectors. The sum of their depths equals integral r(t) dt, since the greedy list spans exactly the threshold row span at every t, including repeated depths. This is a rank-greedy argument in the finite coefficient space; it is not a statement about arbitrary tensor flattenings.

### Pad copies and the two-defect criterion

Split the original seed entries into p independent pad vectors P and y independent data vectors Y, with p+y=k (the letters p,y here are counts, not the output y of the assembly). All are originally held on K_1. Append prescribed exact pad copies at a point aD in S with a>=1, for example the low residues revealing A_pad at 10mD in the primary construction. Their ordinary price before the circuit is the independent diagonal allowance
    B_pad=n p log q [W(K_1 vee {aD})-W(K_1)].
The same price holds in both fields. After this addition, pi P is locally available at aD, and hence has a stably free read on every tF, 0<=t<=1. For each row l=(l_P,l_Y), the mask of pi(l_P P+l_Y Y) can now be replaced by that of pi(l_Y Y) with equal joint normalized cost. Indeed the pad component has a free read on the same profile, so the two lists of reads are interchangeable by the additive decomposition and two-orders argument. The free pad reads can be removed by nonnegativity. Therefore (4) in the pad-revealed context uses the rank function of the rows restricted to data columns. This argument does not condition on a particular pad realization or assume that pi itself is held above the seam.

Take two constant row matrices L_h,L_l over F_q, with the first read at F (the high surrogate) and the second at vF (the prefix surrogate), 0<=v<=1. Define
    r_h=rank L_h,
    r_h^Y=rank (L_h restricted to data columns),
    r_hl^Y=rank ([L_h;L_l] restricted to data columns).
Over the independent seed, or over its completed circuit with the source birth errors, define d_h as in campaign 11:
    d_h=H(X with high read)+B_pad-J(X with pads and high read),
and C_l(v) as the J prefix increment after that high read in the pad-revealed context. Baselines of the high mask are the same in both fields. Then
    d_h = n I_F log q (r_h-r_h^Y) + O(E_seed+E_birth),
    C_l(v) = n v I_F log q (r_hl^Y-r_h^Y) + O(E_seed+E_birth), (5)
where E_seed=n k log q eta, with universal constants in the O terms. The first identity follows by subtracting the two high prices and the independent base allowance (the old base reduction/allowance defect after births is O(E_birth)); the second by subtracting the high-only J price from the joint J price. Without births each joint-read deficit in (4) is between zero and E_seed. The conditional difference is controlled by two such errors, and no general submodularity under conditioning is assumed. The high deficit itself is nonnegative by reduction and the copying bound.

Consequently the signed leading surplus available to the campaign-11 criterion, **if these reads represent the actual high quotient and conditional prefix to o(nA) joint-price accuracy**, is
    C_l(v)-d_h
       = n I_F log q [ v(r_hl^Y-r_h^Y) - (r_h-r_h^Y) ]
                           + O(E_seed+E_birth).           (6)
For any finite set of relevant ranks choose n after the geometry and row matrices have been fixed; with k=O(A), the primary W,T,L0 scales and a sufficiently small finite-n error make E_seed=o(n A). The error from the source exact splits is also o(n A). The full two-defect formula still has its O_K(n) bounded-carry term, which is o(nA) when A grows. If row families belong to independent constituent controllers and their reads remain separate, apply (5)--(6) separately and add by tensor-product additivity. An aggregate nonlinear mask across different controllers does not generally have these separate read prices.

### Consequences for linear surrogate architectures

For the actual input pattern of one pad and one data direction per digit, suppose the prefix row is that data direction, and the high mask is represented by a nonzero constant row space on the two input directions (in the sense of the joint-price equivalence hypothesis above).
- If r_h^Y=0 then the high mask has a pad-only direction. It costs one full unit n I_F log q in the high deficit, while the available prefix contributes at most v of a unit.
- If r_h^Y=1 then the conditional prefix rank increment is zero. Any further pad-only rank makes the signed coefficient strictly negative.
Thus in the single-data-direction linear surrogate a nontrivial high row cannot yield a positive leading coefficient at any 0<v<1. This is an exclusion of that surrogate class, not a theorem that the actual high quotient has a nonzero row in it.

For a shared controller with A data directions and a prefix spanning all of them, the coefficient is
    v(A-r_h^Y)-(r_h-r_h^Y).
At the official v=1/100, every extra independent pad-only rank costs the same as one hundred unconsumed prefix directions. A full leading coefficient vA requires the lost data rank plus the pad-rank penalty divided by v to be o(A); a strictly positive leading coefficient requires their sum to be strictly below A in the corresponding asymptotic sense. High masks using independent data directions outside the desired prefix can avoid both penalties. For example, with one pad and two independent data inputs, the high row Y_2 and prefix Y_1 give zero high deficit and one fresh prefix direction. In contrast high=P+Y_1 and prefix=Y_1 give no leading high deficit but zero prefix capacity. These examples are exact statements about shared-variable-permutation read prices, not proposed universally admissible arithmetic tensors.

For the actual filtered polynomial, the high quotient is a function of many nonlinear products, fresh final labels and quotient carries. Establishing its equivalence to any such row family is open. In particular one may not simply identify it with the high digits of the original seed, count its algebraic rank as though it were linear, or replace a summed high mask by individual reads without a proof of joint equivalence.

## 5. A coupled-branch counterexample retaining the original gap split

Campaign 13 proved that the direct use of h_S*f on any aperture subprofile f<=F gives zero. The two-products identity might still permit a joint free read if there is sufficient correlation. We show that the identity, the actual gap split, and free input/correction reads alone cannot guarantee this.

Start from the original q-ary input Y held on K_1, the independent variable permutation pi, and b=pi Y. Add the exact gap split b=u+a of the source, using its fresh independent lattice box and holding copies. Here u is the up packet, and a the down packet held at B^210(3g,1) with g=B^-200 in the primary scale. In particular h_a>=F for s>0 and slopes in the aperture collar, since those slopes exceed one and B is large. Work on residues in F_q; this is a finite-group copy/read question. The source t:birth allows the controlled b read to be placed before the gap split at a price error no greater than its explicit split error E_gap, since that read depends on the initial data only. By Theorem 1 its price at tF is at least n t I_F log q - n log q eta - E_gap. The down packet a has a stably free read on that profile. Thus u=b-a and b have the same normalized read price on it, in both fields by available additive decompositions.

Introduce an independent common scalar c in F_q^times, shared over the whole finite collection of sites needed for the copies and masks under comparison. View it as the lane-constant vector c 1. The extra independent diagonal is the same before and after each read. Since c is a unit, local coordinatewise multiplication of every share by c gives an invertible basis relabeling between a read of u and a read of uc. The seed for this argument may include c on the convex hull of all sites of the chosen profile realization. Therefore
    R_P(uc;tF) = R_P(u;tF)
                  >= n t I_F log q - n log q eta - E_gap. (7)
This remains true for nonconstant independent c when q>2 (for q=2 it is simply one). The identity is exactly
    uc = pi(Y(pi^-1(c 1)))-a c = pi(c Y)-a c.
The unpermuted product cY is held on K_1 and is freely readable on tF; the correction ac is held on the down-packet support and is also freely readable. They can be nonzero and c can be a genuine random unit. Yet the combined output has the full leading controlled price. This disproves a universal free-read theorem based just on the displayed coupled identity and these holding/free-read premises. It does not disprove a stronger theorem exploiting the particular non-lane-constant v_(i-1), its correlations with both branches, and the retained-product filter in the actual circuit.

The saturation theorem is also a useful positive controller result: for an actual list of independent controlled seed components, joint information cannot be amortized away merely by sharing pi, even with different mask depths. For the original low circuit, the missing step is to express its actual conditional high read and remaining prefix as joint controlled functions with an analytically tractable dependence on the earlier seed and split labels. A new nonlinear coupled certificate, or a bound showing that its high mask exhausts the desired data direction, is required.

## 6. Gate and reproduction

PASS: shared-variable-controller joint mirror saturation; mixed-precision conditional saturation for uniform input; H/J comparison without a characteristic-zero maximum rule; stable price transfer through the original unconditioned exact split births for seed-only masks; weighted rank formula and explicit pad/prefix tradeoff for linear controlled surrogates; coupled identity counterexample with the source gap split.

OPEN: identify or bound the actual high-quotient and prefix read prices of the nonlinear filtered circuit; variable-controller aggregate transfer in its high-conditioned final attachments; width-compatible exact CRT integration from campaign 12; the joint near-linear positive-excess gate. No asymptotic sign is claimed for the actual candidate.

Run node check.mjs. The finite checks enumerate full shared-controller label spaces and joint high/low group projections, verify invertible local row reparametrizations and the greedy rank formula, enumerate pad-conditioned fibers and rank penalties, check source aperture/support bounds using exact rational inequalities, and verify local invertible coupled-scalar and additive-mask identities. The finite enumeration does not evaluate general H/J, prove the reflection theorem, establish lane convergence, or certify arbitrary virtual algebras. No Lean compilation, GPU/QPU/Colab use, or paid compute.

Next: seek a conditional *nonlinear* controller quotient for the actual final fan aggregate, retaining the shared permutation, such that the prefix survival and high leakage can be bounded by the independent-component criterion above or by a stronger replacement. The rank formula gives precise regression cases that any proposed nonlinear comparison must distinguish.
