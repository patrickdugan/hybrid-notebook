# ARITH-AMPLIFICATION-12: conditional CRT split reduction and a sharp leakage obstruction

2026-12-14. Parent 5764d589812608f6761c3babbd2bdb1d62691620 (PR #150; push and PR offline replay CI passed).

This campaign proves a conditional exact-split comparison with a finite modular circuit, even when the fresh box variables have already been read through a high-quotient mask. The comparison removes the large independent CRT components with an explicit, common nominal cost in both fields. We also obtain a transfer identity for a read of a retained child into a read of the split input. An example using the primary source's actual symmetric fan walls and a genuine high-quotient read has pad leakage log q while its unconditional split error tends to zero. Thus an upper bound on leakage by the original split-error estimate is impossible without an additional input-information hypothesis. The sign of the active-only construction remains open.

## 1. Source, assumptions, and scope

OpenAI, *The extended Riemann hypothesis for Dedekind zeta functions*, December 11 edition, pinned primary TeX inspected at commit 0a7d702ba75db81ba09de7600adeefcd637588c1, blob d2783a3cb8cda729d9eec750c3a06c4036ba12ce:
https://github.com/openai/math/blob/0a7d702ba75db81ba09de7600adeefcd637588c1/preprints/The-extended-Riemann-hypothesis-for-Dedekind-zeta-functions-December-11-2026/build/main.tex

The results use t:reveal, t:read and t:baseline (lines 3109--3398), a:split and a:spliterror (7590--7653), the symmetric walls of a:fan (7666--7768), and the low-digit filtered polynomial circuit (8819--9085). They apply in either geometric functional P=H or J. The characteristic-q knowledge maximum rule is not invoked in H. We do not independently certify the primary manuscript.

Notation: O=(0,0), D=(1,0), s(P)=D.P, s_+=max(s,0), dmu=half arc length on the unit circle, integral s_+ dmu=1, W(U)=integral h_U dmu. A full centered label distinguishes all summands at O. A finite read of x in a finite abelian group on profile f=min_i h_Ki has normalized increment R_P(x;f|X), subtracting the source baseline. Ordinary copies have zero baseline. The finite-read results apply to any field, context and finite group. Every comparison of read prices below either uses a local reversible change of shares or the source profile comparison; we do not assume submodularity of general spectral prices under conditioning.

## 2. Conditional CRT approximation for one exact split

Work in an integral lattice of rank d, including the integral basis of O_K. Let Q be a fixed positive integer, B a positive integer coprime to Q, L=QB. Let x be an integral vector whose coordinates satisfy |x_i|<=X (X a nonnegative integer). The original source holds x on U containing O. Make an exact split
    a in {0,...,L-1}^d uniformly and independently,
    b=x-a,
and copy the children on K_a=U vee A and K_b=U vee B_geom. Here B_geom is a polytope, distinct from the integer B. All polytopes contain O.

We allow an arbitrary pre-existing centered context correlated with a mod Q, including any finite masks or other copies depending on that residue and the original data. More precisely its center parametrizes the original labels, the residue a_Q in (Z/Q)^d, any further labels whose possible values/copies depend on the original labels and a_Q, and the independent CRT coordinate a_B in (Z/B)^d. No noncentral basis index of this pre-context depends on a_B; the original exact x and its holding copies are independent of the choice of a_B. This includes conditioning on a high quotient of any function of a_Q. It is important that a_B itself is not conditioned on. The current context need not be a tensor product of the original labels with a_Q.

Put
    W_union=W(K_a union K_b),
    g=min(h_Ka,h_Kb),
    I=integral (g-h_U)_+ dmu
      =integral (min(h_A,h_Bgeom)-h_U)_+ dmu.
Let Delta_exact be the increase in P from attaching both exact children in this context. Let Delta_Q be the increase from attaching only a mod Q and b mod Q on the same polytopes. These are ordinary-copy increments, so no finite mask baseline is subtracted from either. Choose an integer B'>=B with gcd(B',Q)=1 and
    QB' >= QB+2X.
In the applications Q is a power of a prime q, and one may choose
    0<=B'-B<=ceil(2X/Q)+1
(with B'=B if X=0). Then:

**Theorem 1 (conditional exact-to-modular bound).**
    0 <= Delta_exact-Delta_Q-d log B W_union
      <= d log(B'/B) W_union + d log B' I.              (1)

The estimate is uniform over the allowed pre-context, in either coefficient field. In particular no bound involving the number of possible values of the correlated mask is needed.

Proof of lower bound. Reduce both exact child copies modulo L by local maps, retaining the original full center label. CRT locally relabels these copies as their Q and B residues. First append the Q residues, at cost Delta_Q. In this context a_B remains uniform and independent of all other labels/copies. Its pair a_B, x mod B-a_B is exactly a two-share read of x mod B on K_a,K_b, with the fresh random choice already at O (a redundant central label when its noncentral copies have not been attached). Its baseline is d log B W_union by t:baseline, and its normalized increment is nonnegative. Thus the modular-L tensor costs at least the lower bound in (1). It is a local restriction of the exact tensor.

Proof of upper bound. Replace the central independent CRT coordinate by a uniform coordinate a_B' modulo B', leaving all original labels, a_Q and their pre-existing copies/masks unchanged. This has the same pre-attachment price, since the replaced coordinate is independent and confined to O. Interpret a as its unique coordinatewise representative in [0,QB'-1]. Attach both children modulo QB'. By CRT, attaching the Q part costs exactly Delta_Q, while attaching the B' part is a two-share read with baseline d log B' W_union. Its normalized cost is at most d log B' I: x mod B' is already held on U, so its read at min(g,h_U) is free by t:read and monotonicity from the ordinary copy; apply the profile comparison.

The exact split with original box [0,L-1]^d is a restriction of this larger modular split. At O restrict to a in the original box and reindex its original central labels. Every old pre-mask value is unchanged, since it depends only on a_Q and the original labels. At the noncentral a sites decode the representative in [0,L'-1]^d. The residual x-a in the restricted tensor has every coordinate in [-X-(L-1),X], an interval of L+2X consecutive integers. Since L'=QB'>=L+2X, its residue modulo L' uniquely specifies its exact integer in that interval. Thus each residual site decodes the exact b locally, using a fixed basis map, not knowledge of x at that site. The restriction has the required exact labels and no duplicate terms. Applying monotonicity gives the upper bound. Subtract the lower bound to obtain (1).

For Q=q^R the logarithmic ratio in (1) is at most (2X+2Q)/L. The source's symmetric fan walls make I arbitrarily small (of order D0^2/L_wall). For a single finite split, taking L_wall large and choosing B coprime q so that L is a sufficiently large polynomial in X+Q, L_wall and the desired inverse error makes both terms in (1) as small as desired. The logarithm of L grows only logarithmically in L_wall for fixed X,Q, and the overlap tends to zero faster. This is a local parameter existence statement; it does not enforce the full source circuit's simultaneous height and geometry bounds.

## 3. Modularization of a complete fixed split circuit, with correlated masks retained

The one-split theorem extends to a whole finite circuit, rather than requiring a telescoping comparison in which later masks accidentally lose their old labels.

Assume the circuit uses a topological sequence of exact splits s, each with independent fresh coordinate box of length L_s=Q B_s, gcd(Q,B_s)=1. Its other operations are deterministic local operations compatible with reduction mod Q (integer sums, products and fixed scalar multiplication; permutations determined by the original controller are allowed). All original seed labels and their exact holding copies are retained. The holding sets of all split inputs are those that the exact circuit can supply by local arithmetic and convex-hull copies from earlier operations. In particular this covers the actual low-digit polynomial circuit with any fixed choice of fan orientations and fixed integral scalar multipliers, if the fresh boxes are chosen with these lengths. It does not automatically cover bit extraction in an arbitrary high-digit clock circuit.

Allow any extra context or read whose noncentral indices depend on original seed labels and the residues modulo Q of split labels, with independent auxiliary mask choices over the indicated constraints. The context may be nonlinear in those residues. Consider the exact attached circuit T_ex and the modular attached circuit T_Q, obtained by reducing the split-generated copies modulo Q, including dependent deterministic copies. Their center labels retain all original values and all mask choices; any exact fresh CRT component that has no noncentral dependence can freely be kept or omitted at O. Let X_s bound each exact input coordinate in the original finite circuit. Choose B_s' as in Theorem 1 for that split. Set
    B_nom = sum_s d log B_s W_union,s,
    E_cond = sum_s d [log(B_s'/B_s) W_union,s + log B_s' I_s].

**Theorem 2 (conditional modular circuit reduction).**
For either P=H,J,
    P(T_ex) = P(T_Q)+B_nom+eta_P,
    0<=eta_P<=E_cond.                                   (2)

Proof. Start with the *entire* modular attached circuit and the external masks already present. Then append the exact child copies one split at a time in topological order, adding exact deterministic gate copies when their exact operands are supplied. At each split the exact input is now held at its original U. All already appended exact copies depend on earlier fresh labels only. Every still-modular future index, and every external mask, depends on the current fresh variable only through a_Q. Thus its a_B component still occurs solely at O and is independent of the other center labels in the reparametrization of Theorem 1. The current Q-child copies are already present, so Delta_Q=0. Apply (1) for each split in this actual context. The extra deterministic copies cost zero since they are local computations; free convex-hull insertions are valid in the entire extension. When all exact copies are appended the modular copies are locally redundant. Adding the estimates proves (2). This argument is why one must begin with all the modular future copies: merely applying the one-split estimate while forgetting them at intermediate stages would not justify (2).

All constants are independent of the external masks (under the stated modular dependence). Therefore the same B_nom cancels in any two-order difference. In particular:

* For the actual low-digit arithmetic circuit over O_K, take Q=q^R (integer). Every value modulo (alpha^R) is a function of the integral coordinate residues modulo Q, because (q^R) is contained in (alpha^R). The low residues, the high quotient Z modulo alpha^(R-M), and the tagged prefix p_z modulo alpha^M are such functions. This holds for arbitrary balanced generators, since the high quotient uses fixed reps and exact division by beta_M on the known congruence class. The filter selection is a function of fixed geometry, not of the label, and the low circuit's operations commute with reduction mod Q.
* Evaluate the high-only context of campaign 11, and its low-residue extension, in the two modular fields. The high deficit d_high,ex differs from d_high,Q by at most E_cond: the same low allowance B_low is used, and the errors eta_H,eta_J each belong to [0,E_cond]. The modular tensor itself need not be tag-admissible at other primes.
* The H marginal pad price at any tD, and the J marginal prefix read after the high read, each differ between exact and modular attachments by at most E_cond. Compute each as a difference of two prices with identical split parameters and masks satisfying the dependence condition; the common nominal cost and, for a read, its common finite baseline cancel. Therefore the two-defect leading criterion of campaign 11, when its actual precision/width assumptions hold, can be transferred to these modular price comparisons with additional error at most 2 E_cond/n.

This reduction treats the large independent exact box parts without using a general characteristic-zero maximum rule. It preserves all modular packet copies, including discarded packets, whose correlations may carry the obstruction. It does not evaluate the nonlinear modular circuit or reduce it to a single abelian code.

### Parameter limitation in the proposed active-only application

At each fixed Q one can choose CRT-padded boxes and walls for a finite split network to make the local errors very small, following the mechanism in Section 2. It is not established that one can do this in the primary circuit with all its particular filter tolerances, output width constraints, and quasi-polynomial geometry bounds preserved. More importantly, the high-quotient criterion of campaign 11 chooses R large enough that the original exact w has width O_K(q^(R/d)), so its final carry is bounded. Requiring every new fresh box to have length at least Q=q^R may enlarge the exact z itself beyond that precision. Raising R then changes Q and the box condition again. Theorem 2 bounds the *truncated periodic* high-mask comparisons for a fixed modulus, not the new nonperiodic exact carry. It would be invalid to claim the full positive-excess gate by choosing large CRT padding and silently applying the old bounded-carry estimate. A width-compatible padding scheme or a separate carry comparison is necessary.

## 4. Transfer identity for a conditioned modular split

We now identify the residual modular obstruction in a one-split problem. Work in a finite abelian group G. The old context X holds x on U. Make a uniform independent a in G and attach copies of a on K_a and b=x-a on K_b. As before let g=min(h_Ka,h_Kb),
    E_G=(log |G|) integral(g-h_U)_+ dmu,
    B_G=(log |G|) W(K_a union K_b).
Let L:G -> G' be a surjective homomorphism, and install a read of L(a) on a profile f before attaching the children. Suppose f<=h_Kb. This is a substantive directional condition: the residual child can be read for free on the same profile, whereas a might not be held on that profile.

**Theorem 3 (conditional transfer).**
The conditional attachment increment satisfies
    Delta_att(X; read L(a) on f)
       = B_G-(log |G'|) integral f dmu
                  + R_P(L(x);f|X) + eta_X,
    0<=eta_X<=E_G.                                      (3)

Proof. Without the pre-read, the ordinary split attachment is a finite two-share read of x, with baseline B_G. After attachment, L(b) is held on K_b. The read of L(a) on f therefore has the same normalized increment as the read of L(x) on f: supply the free read of L(b) and use the two opposite orders of adding the remaining reads. Sums and differences of available decompositions are free on their common profile. Removing the free auxiliary read preserves the compared increments by nonnegativity. This argument uses only additive homomorphisms, not the maximum rule.

Before attachment, L(a) is an independent uniform G' label at O, so its pre-read costs (log |G'|) integral f by t:diagonalread. Compute the joint price in two orders: split then read L(a), or its pre-read then split. In the first order replace the post-split read by L(x), then interchange the L(x) read with the split. In that order the split is a fresh independent read in the context already containing the L(x) read; its cost lies in [B_G,B_G+E_G] by t:read, because x remains held on U. Subtract the known pre-read price. This proves (3).

For an arbitrary further pad-copy context X' that retains x, the common terms in (3) cancel:
    Delta_att(X)-Delta_att(X')
       = R_P(L(x);f|X)-R_P(L(x);f|X') + epsilon,
    |epsilon|<=E_G.                                     (4)
Thus the conditional attachment problem transfers into a conditional *input-read* problem. The original unconditioned split error only bounds the error in this identity; it does not bound the input's information about the pad. If f is also dominated by h_Ka, the input is freely readable on the split-overlap profile and the remaining term is bounded accordingly. We make no assumption that an arbitrary f enjoys that domination.

## 5. Genuine high quotients: exact special case and bounded carry comparison

For clarity take O_K=Z, q an odd prime, G=Z/q^R, 1<=M<R. Let Q0=q^M, with balanced representatives r_M in [-(Q0-1)/2,(Q0-1)/2]. Define
    hi(u)=(u-r_M(u))/Q0 mod q^(R-M).
The map hi is not a homomorphism on G. In a split a+b=x modulo q^R,
    hi(x)=hi(a)+hi(b)+c mod q^(R-M),
    c=(r_M(a)+r_M(b)-r_M(x))/Q0 in {-1,0,1}.            (5)
This is an exact arithmetic identity in the high quotient group.

If x is divisible by Q0, the balanced remainders of a and b are opposites, so c=0 identically. Therefore Theorem 3 holds verbatim with hi in place of L, the group G'=Z/q^(R-M), and the same E_G. The proof uses only the post-split additive identity hi(a)=hi(x)-hi(b) and uniformity of hi(a) for independent uniform a. For nonnegative reps (including even q), the same special case has a carry determined by the known b remainder and can be absorbed into its local value.

For general x, assume also f<=s_+. Copy the bounded carry c at D after the split, at cost at most log 3 (per scalar) by reveal. Its read is then free on f. In this enlarged context the reads of hi(a) and hi(x) have equal normalized increment by (5). Removing the temporary carry copy alters their difference by at most log 3: compare orders, and the two post-read carry increments each lie in [0,log 3]. Thus (3) holds for general hi with an additional signed error of absolute value <=log 3 per scalar. Over O_K, the corresponding balanced reps and balanced generator yield a field-dependent bounded carry alphabet; the same proof uses its logarithmic size. This is a local estimate; summing an O(1) error over every one of the primary circuit's final product fans could exceed the required o(A) scale.

The transfer result can be combined with Theorem 1 for exact boxes and a periodic high read. The resulting modular error can be made small by CRT padding, but the input-read term remains. This identifies a mathematical obstruction to a simple small-overlap conditional split estimate.

## 6. Counterexample using the actual symmetric fan walls and a high mask

This is a local exact-split counterexample, not an admissible full ERH tensor. It meets the actual source's exact-split construction, including independent fresh integer box labels and symmetric fan geometry.

Fix odd prime q and integer M>=1. Let p range uniformly over {0,...,q-1}, originally held only at O. Set x=q^M p. Take Q=q^(M+1) and an independent integer a uniformly in [0,L-1], L=Q B, B coprime q, and b=x-a exactly. Use U={O} and the primary symmetric fan walls
    A=conv{O,(-L_wall,2),(-L_wall,-2)},
    B_geom=conv{O,(L_wall,2),(L_wall,-2)},
with L_wall>=2. Thus D belongs to B_geom, and the support overlap has integral I=O(1/L_wall). These are exactly the a:fan walls for the cut normal (1,0), D0=1, including their boundary supports.

Before attaching the children, read hi(a mod Q) by an ordinary copy at D (profile f=s_+). This is a genuine one-high-digit quotient read; a mod Q is uniform independent of p, since L is a multiple of Q. Consequently the pre-attachment marginal price of the pad p at D is exactly log q in either field, by independence and the diagonal law.

After attaching the children, b is available at D by convex-hull copying from B_geom. Its high quotient can be computed locally. Equation (5) has zero carry since x is divisible by q^M. Hence
    p = hi(a mod Q)+hi(b mod Q) mod q
is computable at D. Appending its ordinary copy has zero cost. Therefore the conditional attachment leakage is exactly
    ell_pad(1)=log q.                                    (6)
This holds for every finite L_wall and every such fresh box, independently of the value of the geometric spectral functional. It also follows from (3), because the input high quotient is the original independent pad.

At the same time one can make the source's unconditioned split error tend to zero. Hold q,M fixed, send L_wall to infinity, and take B coprime q of order L_wall^3 times a fixed constant large enough compared with max|x| and Q. Choose the source split parameter g=log L-h (with L integral), so g>=1 eventually and its prescribed box size is L (one may avoid exact rounding ties by an arbitrarily small change of g). The first error term C(h+g) I is O(log L_wall/L_wall); the second C exp(-g) rad(B_geom) is O(L_wall^-2) with fixed q,M. Theorem 1's conditional CRT approximation error also tends to zero under this choice.

This disproves any uniform estimate of conditional pad leakage by o(1), by a fixed constant times the original split error, or by the angular wall overlap alone. Even for the exact source wall geometry, a pre-read correlated with a fresh box can reveal an entire pad through the residual child's exact copies. The example deliberately has its input's high quotient equal to the pad; it does not prove that the actual filtered polynomial has this property. It establishes that a conditional proof must control the input high-quotient information, rather than only the final fan's unconditional birth estimates.

The construction extends to n independent lanes by products. It also works with a finite-read profile f<=s_+ instead of the ordinary high read: by (3), the input uniform pad has read cost log q times integral f, while it has zero such cost if already copied at D. Thus the conditional attachment leakage is at least log q integral f-E_G in the modular model; the exact-box approximation gives the same bound up to its explicit error. This is relevant for the aperture profile F, whose mass is small but positive.

## 7. What remains for the full filtered circuit

Campaign 11 gave the active-only leading criterion
    e_v = A v I_F log q-(d_high+d_prefix(v))/n+O_K(1)+o(1).
The new results provide an exact modular target for comparing those defects at any fixed periodic mask modulus, including correlated final box labels. They also rule out the proposed universal route of bounding final attachment leakage just by the source's small split errors. The modular transfer identities exhibit a concrete source of leakage: a high-quotient read of a retained fresh child may be carried back to the split input by its residual sibling.

PASS: conditional CRT approximation with explicit error and no dependence on the number of correlated mask values; topological modularization of the complete fixed low split circuit; exact homomorphic and divisible-input high-quotient transfer laws; bounded carry comparison for general high quotients; exact local leakage counterexample with vanishing original split error.

OPEN: the actual modular high-quotient and conditional-prefix prices of the active-only filtered polynomial; simultaneous parameter integration of CRT padding and original carry/height control; any positive growing excess at near-linear budget. We have not proved that the actual terminal fan residuals transfer the whole aggregate high mask upstream, or that their input quotients leak the pad at the required n A coefficient. In particular one may not sum per-split O(1) high-carry bounds over polynomially many final fans and call the resulting error o(n A).

Next: analyze an aggregate high read of all retained final packets using the finite modular circuit and the exact transfer (3), rather than controlling each split separately. A promising direction is to choose a common quotient in which the final retained sum has an additive projection, so that the high carry is managed only once for the aggregate, then characterize the input read it induces. Any positive result still needs a width-compatible choice of boxes or an independent treatment of the exact assembly carry. The local example gives a sharp regression case for proposed conditional inequalities.

## Reproduction

Run node check.mjs. Exact finite checks cover CRT bijections and the enlargement restriction, conditional two-site alphabet counts and their bounds, a synthetic two-stage modular-to-exact attachment ledger with future modular labels already present, high-quotient carry identities (including the divisible-input case), modular high-mask rank counts, and the symmetric wall and vanishing-error inequalities. The examples use exact rank identities only for two sites, not average cut ranks for general geometry. The proofs for arbitrary spectral contexts are the analytical arguments above. No H/J numerical evaluation for the primary circuit, independent primary-proof certification or Lean compilation. No GPU/QPU/Colab used.
