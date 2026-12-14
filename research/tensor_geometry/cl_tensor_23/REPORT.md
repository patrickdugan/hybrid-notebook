# CL-TENSOR-23: signed ideal-exponent geometry, joint carry packing and power-heavy moduli

Status: **JOINT_FIXED_ALPHABET_LINEAR / SIXTH_FREE_CARRY_RECONSTRUCTION / SIGNED_SEVEN_FIBER_RIGIDITY / SHORT_RELATION_BARRIER / POWERFUL_MODULUS_SAVING / GENERIC_LINEAR_OPEN**.
Parent: CL-TENSOR-22, `d9ce95643e32b228dba7f4d35850d4ec60b9238f`. This is written-proof research on the restricted balanced unit-cofactor square-leading 7-torsion model. It proves a log-free linear bound for a joint norm-budget region, including arbitrary residual carry denominators when the primitive carry has bounded sixth-power content. It also supplies exact signed difference-class restrictions and an abstract obstruction to improving the square-root torsion dependence using only relations of length at most four. A separate power-factor descent improves the bounds for powerful and perfect dyadic-power moduli. The generic balanced full-sector bound remains the CL-22 exponent 37/32+epsilon; the generic lower count and unrestricted 7-torsion mean remain open. No Lean certification, independent peer review or upstream manuscript verification is claimed.

## 1. Domain and the signed exponent metric

Keep T=X^(1/4), T^2/2<=t^2<=3T^2/5, D=t^3, a,b comparable to t^2, distinct large primes r,s comparable to t^(5/2), X<=ab<2X, gcd(abrs,t)=1, and

    a r^2+b s^2=kD^2,  3t<k<5t.

Set h=gcd(a,b), A=a/h, B=b/h, K=k/h, M=AB, eps=gcd(2,D), d=D/eps and Delta=-4M/eps^2. Use the other unit, orientation and size filters of CL-13/22. In particular gcd(K,M)=1 for sufficiently large T by the argument in CL-19, and h<5t. Let O=O_Delta. Retain the CL-20 factorization

    (zeta)=R_A L^2 C,   zeta=(Ar+s sqrt(-M))/eps,
    N(R_A)=A, N(L)=d, N(C)=K, R_A^2=(A).

The ideal F=L^2 C is primitive invertible; L and C share the same local orientation at the primes of d. The CL-21 norm-t ideal I=L_t and residual ideals, with u=t/gcd(t,K), v=K/gcd(t,K), satisfy

    (zeta) L_u P_2^2=R_A I^7 C_v,
    [I]^7=[R_A] [L_u] [P_2]^2 [C_v]^(-1).                  (1)

In particular the exact seventh-power target is fixed when A,B,h,eps and the residual configuration are fixed. It need not be killed by two in the original order. Full means k=4t, equivalently u=1, with h|4. The maximal-order target in the full case is killed by two by CL-22.

### Lemma A (signed exponent vectors and norm gap)

Let O' be any imaginary quadratic order of discriminant delta. A primitive invertible integral ideal I prime to delta has one split-prime orientation at each rational prime dividing its norm. Choose a reference orientation once for each split prime of O'. Write its signed exponent vector as nu(I)=(nu_p(I))_p in the direct sum of copies of Z: a positive exponent means the reference prime, a negative exponent its conjugate, and N(I)=prod p^|nu_p|. Every finitely supported such vector gives a unique primitive ideal prime to delta. Multiplying ideals or conjugates and removing rational factors adds or subtracts their vectors. This is unique factorization of ideals prime to the conductor and discriminant; no assertion of unique ideal factorization at a conductor prime is needed.

For distinct I,J with [I]^n=[J]^n, let Q be the primitive quotient representative obtained from I conjugate(J) by removing its rational content. Then

    nu(Q)=nu(I)-nu(J),
    N(Q)=prod_p p^|nu_p(I)-nu_p(J)|=N(I)N(J)/g^2,
    [Q]^n=1,
    g=prod_(p:nu_p(I)nu_p(J)>0) p^min(|nu_p(I)|,|nu_p(J)|).

The ideal Q is nonidentity, and Q^n is primitive and principal. Its generator is an algebraic integer in O' with nonzero imaginary coefficient: a rational generator would be an integer, contradicting primitivity unless Q^n=O'. Writing an order integer as (x+y sqrt(delta))/2 with integer x,y gives N(Q)^n>=|delta|/4. Thus

    sum_p |nu_p(I)-nu_p(J)| log p >= (1/n) log(|delta|/4),   (2)
    g <= sqrt(N(I)N(J)) (4/|delta|)^(1/(2n)).                 (3)

The shared *oriented* divisor g in (3) is important. It need not equal gcd(N(I),N(J)); conjugate ideals of the same norm have g=1. For full witnesses, h<=4, |Delta| comparable to X and Y=max t<=sqrt(3/5)T. With the seventh-power target (1) fixed, (3) gives g<<T^(5/7). Hence, for any one prescribed integer b0 exceeding a sufficiently large fixed multiple of T^(5/7), each orientation of a shared divisor b0 supports at most one root in that target fiber. For the full sector, fix A,B,h and eps, and sum over the bounded number of carry/parity configurations. There are O(X) such coefficient choices since A,B<<T^2/h. Thus full witnesses with b0|t number O(X 2^omega(b0)), linear if b0 has bounded prime-support size. The norm-gap lemma works at all parities and for composite t without selecting a compatible subset.

### Lemma B (projection onto a prescribed prime alphabet)

Let S be a set of primitive invertible ideals prime to delta with [I]^n fixed and N(I)<=Y. Let P be any prescribed set of l rational primes, and suppose the norm outside P satisfies N(I)_out<=B0. For I,J distinct, the contribution of primes outside P to the distance in (2) is at most 2 log B0. Thus the projected real vectors (nu_p log p)_(p in P) in the l-dimensional l1 ball of radius log Y have pairwise l1 distance at least

    rho=(1/n) log(|delta|/4)-2 log B0.

When rho>0, disjoint open l1 balls of radius rho/2 around these vectors lie in the ball of radius log Y+rho/2. Comparing volumes gives the exact packing bound

    |S| <= (1+2 log Y/rho)^l.                              (4)

No orientation averaging or divisor factor is incurred. If l is bounded and rho is a fixed positive multiple of log T with Y polynomially bounded, the fiber size is O(1) independent of the locations of the alphabet primes. The alphabet may be selected as a function of X, but is prescribed for the counted family, rather than chosen separately for each witness. A union over arbitrary alphabets requires its own estimate.

For example (1) with n=7 gives a linear aggregate for full witnesses with t_out<=T^(2/7-delta0), for any fixed delta0>0 and prescribed bounded-size alphabet: use |Delta|>=X/16 and sum the O(1) roots at fixed A,B,h,eps and carry/parity configuration. For bounded residual denominator one may also use (4), but the direct carry argument below is stronger because it avoids summing the residual configurations altogether.

## 2. Joint carry packing without a residual-denominator cutoff

The key change is to use the principal-norm quotient F=L^2 C, of norm d^2 K, instead of treating the two norm ideals in (1) as independent labels. We need to handle its possible factor at the conductor prime 2 while preserving a discriminant comparable to M.

### Lemma C (remove only the index-two order defect)

Define Delta_* = Delta/4=-M when t is odd and M=3 mod 4; in every other case set Delta_*=Delta. Let O_* be the overorder of index e0=2 in the first case, or O itself for e0=1. In all cases |Delta_*|>=M, and every odd prime dividing N(F) is prime to Delta_*. Extend F to E=F O_*. Since F is invertible, extension preserves its absolute norm (locally the ideal is principal, and multiplication by a generator has the same determinant on the two order lattices). If e0=2, extension is an isomorphism locally at every odd prime, so no odd rational divisor is introduced. Since 2 O_* is contained in O, E cannot be contained in 4 O_*: otherwise F would lie in 4 O_* subset 2 O, contradicting primitivity. Thus E=q F_* with q in {1,2}, F_* primitive. In the e0=1 case q=1.

If Delta_* is even and 2 divides N(F_*), then t is odd, M is odd (gcd(K,M)=1), and M=1 mod 4. The order is maximal locally at 2, where 2 ramifies; the primitive invertible ideal has ramified-prime exponent exactly one. (If M is even, both t and K are odd, so the case cannot occur.) If Delta_* is odd, 2 is unramified, and a primitive ideal either has one split orientation there or has no factor there. Remove the ramified factor, if any, by writing F_*=G R_2^kappa with kappa in {0,1}, where R_2 is the unique ramified norm-two prime when applicable. Then G is primitive invertible and prime to Delta_*. Its class is fixed by A,B,eps,kappa:

    [G]=[R_A O_*]^(-1) [R_2]^(-kappa).                     (5)

Rational scaling and extension preserve the appropriate class equations. For fixed G and kappa there are O(1) possible F. Indeed there are at most two choices of q, each fixing E=q G R_2^kappa. When e0=2, the original F is an index-two sublattice of E under the embedding into O_*, since N(F)=N(E), and 2E subset F subset E because 2O_* subset O. There are exactly three index-two sublattices of a rank-two Z lattice, before any invertibility or norm constraints. When e0=1 the lift is determined. This bounded inverse argument does not depend on the odd conductor or on the local splitting at 2. The extension is intentionally only of index two, so there is no loss of a power of the conductor in |Delta_*|.

### Theorem A (linear joint-budget sector)

Let P be any prescribed set of l primes including 2. Write t_out and K_out for the parts of t and K supported outside P. Fix eta>0 and impose the joint budget

    h t_out^6 K_out <= T^(2-eta).                           (6)

For arbitrary residual denominator u, the number of original lower witnesses satisfying (6) is O_(l,eta,epsilon)(X^(1+epsilon)). It is O_(l,eta)(L_cap X) if the largest integer d6(K) with d6(K)^6|K is at most L_cap, in particular O_(l,eta)(X) when K is sixth-power-free. The entire full-equation subset satisfying (6) is O_(l,eta)(X), with no restriction on d6(K). Constants are uniform in the primes in P. These bounds include even and composite t, arbitrary h, nonmaximal orders and all k in the original carry window.

Proof. Fix A,B,h,eps and kappa. Use G from Lemma C. All G lie in the *same* class (5); no torsion or rank estimate is used. Their norms satisfy

    N(G) <= N(F)=d^2 K <= 5T^7/h,
    N(G)_out = t_out^6 K_out <= T^(2-eta)/h,
    |Delta_*| >= M >= X/h^2=T^4/h^2.

The outside equality is exact because the changes in Lemma C, and the factor eps in d, are supported at 2 which belongs to P. Lemma B with n=1 gives projected distance at least 2 eta log T-log 4. Its radius is O(log T), uniformly even when h grows. Thus the number of distinct G, and then F, is O_(l,eta)(1) for these fixed coefficients. Here the h factors cancel in the distance estimate, and the bound never invokes u or v.

Each F fixes the principal ideal R_A F. It has at most six generators, determining the physical pair r,s through zeta uniquely for each generator and A,B. Put n0=eps^2 N(F)=t^6 K and

    m6(n0)=prod_p p^floor(v_p(n0)/6)=t d6(K).              (7)

The only remaining ambiguity is the choice of divisor t of m6(n0), with K and k then fixed. Since n0<=5T^7, the ordinary divisor estimate gives O_epsilon(X^epsilon) possibilities. If d6(K)<=L_cap there are at most L_cap, and if d6(K)=1 then t=m6(n0) is unique. For full k=4t, n0=(4/h)t^7 determines t uniquely irrespective of (7). For each h there are O(T^4/h^2)=O(X/h^2) choices of A,B, as h<5t and both physical cofactors are comparable to T^2. Summation over h, the two parity conventions and kappa proves the claims.

The theorem is useful for growing residual denominators. Since K<=5T/h, the condition t_out<=T^(1/6-delta0) for fixed 0<delta0<1/6 suffices for (6) at some eta>0 for large T, even with completely unrestricted K. For full witnesses K=4t/h, h|4 and P contains 2, so the stronger budget h t_out^7<=T^(2-eta) applies and allows t_out<=T^(2/7-delta0). The case t supported entirely in a prescribed finite alphabet is linear with bounded sixth-root carry content, regardless of u. No finite-alphabet assumption is made on K itself.

The possible sixth-power divisor ambiguity in the lower problem must be retained. For example a synthetic integer norm n0 (not a physical prime witness) is shared by t1=13,848,929, t2=14,577,820 and K1=64,000,000, K2=47,045,881: t1^6 K1=t2^6 K2, both 3t_i<K_i<5t_i, and 5t2^2<=6t1^2 so a common balanced t-band is possible. This exercises the distinction between the joint ideal and its root modulus. A generic count over all alphabets, or a log-free removal of the sixth-power multiplicity in this lower region, remains open.

## 3. Signed difference classes and their algebraic limitation

The following sharper result concerns the strict packing range of CL-22 and the actual seventh-power target. Work in any imaginary quadratic order O' with discriminant delta. Let S={I_1,...,I_s} be a family of primitive integral invertible ideals prime to delta, with 1<N(I_i)<=Y, [I_i]^7=b fixed and b^2=1. Assume 4Y^4<|delta|. In the balanced full model this applies in the maximal order wherever the strict inequality holds; no assertion that all low-conductor full witnesses meet this stronger inequality is needed.

**Theorem B.** Every distinct exponent vector in

    V={0} union {+/-nu(I_i) +/-nu(I_j): 1<=i,j<=s}

produces a distinct class in Pic(O')[7]. If the norms are pairwise coprime, in particular distinct rational primes, then

    2s^2+1 <= |Pic(O')[7]|.                               (8)

Moreover, if Y<min_i N(I_i)^3, the nonidentity classes [I_i]^2 span different one-dimensional subspaces of Pic(O')[7] over F_7, except that an ideal and its conjugate span the same line. Hence at most one oriented-conjugate pair lies on any such line. For general composite norms, exact signed-vector equality is the only possible collision in V; the count 2s^2+1 requires the disjoint-support condition.

Proof. Every signed two-term product after rational cancellation is primitive, of norm at most Y^2, and has seventh power class b^2,1 or b^(-2), all identity. Distinct exponent vectors correspond to distinct primitive ideals. The strict norm packing lemma of CL-21 says there is at most one such ideal in each class, because 4(Y^2)^2<|delta|. With disjoint nonempty supports, the signed-vector sums for i<j contribute 4 binom(s,2), the double terms contribute 2s, and zero contributes one; this proves (8).

For the line assertion, [I_i]^2 is nonidentity: otherwise the primitive principal ideal I_i^2 has norm <=Y^2<|delta|/4. If two squares are nonzero multiples on a common F_7-line, after swapping the two ideals if needed the multiple is a in {+1,-1,+3,-3} (inverses of 2,-2 modulo 7 are -3,3). The class of I_j I_i^(-a) has square identity, and seventh power identity because a is odd and b^2=1. It is therefore principal. Its primitive representative has norm at most Y^(1+|a|)<=Y^4<|delta|/4 and hence is the identity ideal. This forces nu(I_j)=a nu(I_i). The cases |a|=3 contradict the norm band, and |a|=1 gives equality or conjugacy. The claim uses the fixed seventh-power twist, rather than mixing arbitrary 2-primary targets.

### A short-relation obstruction to another exponent saving

The preceding signed relation constraints, even augmented by the line constraint and an exact nontrivial common order-two twist, allow families of square-root size in abstract class groups. Let q0=7^m and use the additive group V0=F_7 x F_(q0) x F_(q0), of order 7 q0^2. Take

    S0={(1,x,x^2): x in F_(q0)}.

There are q0 different projective lines because the first coordinate is one. The positive two-sums and negative two-sums are distinguished by their first coordinates 2 and -2. In the positive case, x+y and x^2+y^2 determine xy (2 is invertible), hence determine the unordered pair {x,y}, including doubles. In the difference case x!=y, the nonzero x-y together with x^2-y^2 determines x+y and thus the ordered pair. The only zero differences are equal terms. Therefore the signed set has exactly 2 q0^2+1 elements. In fact every relation of length at most four with signs +/-1 is just formal cancellation: the first coordinate forces equally many plus and minus terms, and the sum/difference uniqueness handles the remaining possibilities. Adjoin a common nonidentity component in C_2, obtaining roots (1,w) in C_2 x V0 of exact order 14 and identical seventh power (1,0). The family has size sqrt(|V0|/7).

This is an abstract obstruction, not a realization by quadratic ideals with prescribed norms or a counterexample to a linear arithmetic mean. It shows that a uniform improvement from H^(1/2) to H^(1/2-delta0) cannot follow solely from the signed short-relation exclusions and the common twist proved here. Any further generic saving must use arithmetic restrictions on the actual representatives, such as their prime supports, norm factorization, or the cofactor/large-prime coordinates. The signed results sharpen the constant and remove the 2-torsion kernel factor within one strict twist fiber, but do not reduce the generic CL-22 exponent.

## 4. Dyadic-power descent and a stronger powerful-modulus bound

We now exploit nontrivial prime powers in t. This is separate from the fixed-alphabet theorem and allows arbitrary prime supports. It uses CL-22's compatible ideal-product packing bound: for norm <=Y' in a single n-power fiber of Pic(O), the number is

    O_(j,epsilon)((Y')^epsilon ((1+(Y')^j/sqrt(|Delta|)) |Pic(O)[n]|)^(1/j))

for fixed positive integer j. We apply it to an exact ideal root after removing the residual prime exponents.

For a fixed dyadic integer l0=2^m (m>=0), write t=z^l0 b_l0(t), where the valuation of b_l0(t) at each prime is the remainder modulo l0. The primitive unramified ideal I of norm t has a unique decomposition I=J0^l0 B0 with N(J0)=z, N(B0)=b_l0(t), using the same orientations, including where both factors share a prime. Fix h,M,eps and a residual configuration from CL-22 so that [I]^14=a0 is fixed. At a fixed residual ideal B0 of norm b, the new power equation is

    [J0]^(14 l0) = a0 [B0]^(-14),   N(J0)<=(Y/b)^(1/l0).    (9)

Use j=2 l0 in product packing; the packing factor is 1+Y^2/(b^2 sqrt(|Delta|))<<h. The 14 l0 kernel is bounded by |Pic(O)[7]| |Pic(O)[2]|^(m+1), since multiplying by 2 repeatedly bounds the fibers of the higher 2-power kernels. The elementary ambiguous-form divisor bound and the CL-21 conductor-kernel bound give |Pic(O)[14 l0]|<<_(l0,epsilon) X^epsilon H(D0), where H(D0)=|Cl(O_D0)[7]| and Delta=f^2 D0. Hence for fixed configuration and B0,

    # roots <<_(l0,epsilon) X^epsilon h^(1/(2l0)) H(D0)^(1/(2l0)).

The inverse from I to physical tuples has bounded multiplicity per fixed configuration by CL-20/22. The number of residual ideals B0 with b<=W is O(W log(2W)) by the unramified HNF root count. For u<=U, the number of CL-22 configurations is O(U^2 log^2(2U)/h) including the 2-part. All these bounds are uniform in t, h and the conductor, with fixed l0.

The only external analytic input is the established first-moment estimate of Heath-Brown and Pierce, *Averages and moments associated to class numbers of imaginary quadratic fields*, Compositio Math. 153 (2017), Theorem 1.1, doi:10.1112/S0010437X1700728X, arXiv:1409.3177. Their squarefree-radicand formulation gives

    sum_(D0<0 fundamental, |D0|<=Z) H(D0) <<_epsilon Z^(21/16+epsilon).

By Hölder, for 0<alpha<=1 the corresponding alpha moment is at most O_epsilon(Z^(1+5alpha/16+epsilon)), including the O(Z) field count. With alpha=1/(2l0), sum over |D0|<=8X/(h^2 f^2), f>=F_cap, and h; the h sum converges. The conductor sum costs F_cap^(-1-5/(16l0)). This proves, for fixed l0 and W in the polynomial range (in particular W<=Y),

    N_(u<=U, f>=F_cap, b_l0(t)<=W)
      <<_(l0,epsilon) U^2 log^2(2U) W X^(1+5/(32l0)+epsilon)
                         F_cap^(-1-5/(16l0)).              (10)

The W logarithm is absorbed into X^epsilon. In particular for full perfect-square t the bound is X^(69/64+epsilon), for perfect fourth powers X^(133/128+epsilon), and for perfect eighth powers X^(261/256+epsilon), with W=1,U=1,F_cap=1. For l0=1 the bound recovers the CL-22 exponent; fixed l0>=2 gives a stronger restricted bound. The formulas are not uniform for l0 tending to infinity, because the product packing constants and divisor bounds depend on it.

### All powerful moduli (every nonzero prime valuation at least two)

Every powerful t has a unique expression t=z^2 w^3 with w squarefree, taking w to be the product of primes whose valuations in t are odd. This includes primes dividing both z and w. Decompose I=J0^2 B0^3 with N(B0)=w. In a fixed residual configuration the new equation is [J0]^28=a0[B0]^(-42). For w<=W, repeat the l0=2 argument above (now z<=(Y/w^3)^(1/2)); the bound is

    O_epsilon(U^2 log^2(2U) W X^(69/64+epsilon) F_cap^(-37/32)).

For w>W, the number of integer t<=Y is at most sum_(w>W) sqrt(Y/w^3) << T^(1/2)/sqrt(W), even without squarefreeness. At fixed t and configuration there are O(2^omega(t)) possible root ideals, and bounded physical multiplicity per root. Summing over configurations and the number O(X/(h^2 f^2)) of discriminants gives the elementary tail

    O_epsilon(U^2 log^2(2U) X^(9/8+epsilon) W^(-1/2) F_cap^(-1)).

Choose W=X^(1/32) F_cap^(5/48) (rounding or truncating to the possible range is harmless; if W exceeds it the large-w part is empty). Both upper bounds are then of order

    N_(u<=U,f>=F_cap,t powerful)
        <<_epsilon U^2 log^2(2U) X^(71/64+epsilon) F_cap^(-101/96). (11)

For full powerful moduli this improves the unrestricted balanced full exponent 37/32=74/64 by 3/64. At F_cap=1 it also improves the elementary powerful-modulus count X^(9/8+epsilon)=X^(72/64+epsilon). With fixed U it gives a sublinear conductor tail for F_cap>=X^(21/202+delta0), any fixed delta0>0 and sufficiently small epsilon. The main new full-sector improvement in (10)/(11) is restricted to power-heavy moduli. Squarefree t, the generic large-prime support region, and the intermediate-rank low-conductor full locus remain outside these improvements.

## 5. Exact experiments and negative controls

The audit authenticates the entire 7,607-lower-witness cache and the 59 full witnesses against the CL-13/14 hashes. It reconstructs the exact seventh-power target (1), all three dyadic decompositions l0=2,4,8 for each root, the powerful decomposition when applicable, and the new joint ideal projection Lemma C. It verifies extension norms, primitive content, index-two containment, ramified factor removal, the exact outside-norm equality, the target class (5) and the sixth-power reconstruction identity (7). The new principal-quotient class fibers are all singletons in this cache; no asymptotic singleton assertion is based on that observation. The actual comparison count across distinct witnesses in one such fiber is zero. Independent small-order cases exercise the nonzero difference branches.

The finite alphabet is P={2,3,5,7,11,13}. The `joint margin` criterion used in this table is (h t_out^6 K_out)^2<=t^3. Since t<T it is a sufficient condition for (6) at eta=1/2. The table lists selected exact counts; no claim is made that this alphabet covers a constant fraction asymptotically.

| X | lower | joint margin | joint margin with sixth-free K | latter with u>8 | powerful t | full |
|---:|---:|---:|---:|---:|---:|---:|
|2^24|37|13|13|9|10|0|
|2^26|150|79|71|63|27|7|
|2^28|485|189|189|179|0|7|
|2^30|1710|505|494|464|176|18|
|2^32|5225|1270|1251|1199|191|27|
|total|7607|2056|2018|1914|404|59|

Both smaller windows are empty. A total of 7,488 lower witnesses have sixth-power-free K, including 2,018 of the joint-budget region; 1,914 of those have u>8. There are 790 index-two extensions/stripped rational factors of two, 840 ramified-two removals, and 22,821 dyadic-decomposition certificates. The 59 full roots again have exact maximal-field order fourteen; 30 satisfy the strict signed packing inequality individually and are audited in that range. Six full moduli are powerful (four squares), and 16 full witnesses satisfy the joint margin. All observed full fields remain distinct as in CL-22. The strict field fibers in the cache are singleton, so independent multi-root controls are needed.

The independent HNF control enumerates small ideal boxes in 18 fundamental and nonfundamental orders. It checks 9,538 seventh-power norm-gap pairs, including 3,056 with nontrivial common oriented content and 3,398 with opposite orientations; 204 conjugate same-norm pairs have rational cancellation factor one, demonstrating why ordinary gcd cannot replace (3). Another 3,294 pairs in the same ideal class check the principal norm gap used in Theorem A. The alphabet projection checks 14,763 pairs, including 1,575 in strictly separated projected boxes, and 369 integer-certified packing boxes. There are 2,940 independently checked dyadic decompositions and 226 powerful decompositions. An additional independent search at the prime 2 checks 326 index-two extensions with 83 nontrivial lift fibers (maximum two in this sample) and 318 ramified norm-two removals. This control compares HNF ideal products, lattice containment and norms without depending on the parent witnesses.

A nontrivial strict signed fiber occurs in the nonmaximal order Delta=-5,397,691=-19*533^2: the canonical oriented prime ideals at norms 7 and 11 have identical nonidentity seventh-power target (reduced form (19,19,71027)), with Y=34 in the strict range. Their two signed lines give exactly nine distinct seventh-torsion classes in the two-sum set. The seven strict small-order fibers total 27 distinct signed classes with multiplicity across fibers. This control and the explicit synthetic integer norm collision in section 2 are independent of the cached balanced tuples.

The abstract finite-field construction is exhaustively checked over F_7, F_(7^2), F_(7^3), using the irreducible polynomials X^2+1 and X^3-2 for the extension fields. The sizes (s,H,signed classes) are (7,343,99), (49,16807,4803) and (343,823543,235299). These are group-model controls, not purported arithmetic examples of high-rank fields attaining the packing bound.

Seven unittest groups pass. The exponent computations are checked with rational arithmetic. The small control search initially used only smaller order examples, yielding singleton strict fibers; the explicit index-533 example was added so that the nontrivial strict pair case is exercised. No random samples, GPU, new large prime-pair census or approximate root calculations are used.

## 6. Reproduction, scope and next gate

The parent source and authenticated cache files are byte-identical from CL-22, with its study.py renamed packing_parent.py. The only new source is study.py. Python 3.10+, standard library. From this directory run

    sha256sum -c SHA256SUMS
    python study.py -v
    python study.py --receipt > replay.json
    cmp receipt.json replay.json

The default receipt replays the cache and all independent controls. The original 178,926,732 prime-pair/t instances can be regenerated through the earlier CL-13/14 path; this turn does not rerun those instances. The independently incomplete largest lower-carry replay remains inherited from CL-13. Lean/Lake are unavailable in this runtime; the upstream DeepMind manuscript/formalization remains independently unverified. The exact tests support the algebraic identities and finite diagnostics; they are not certification of the asymptotic proofs. The analytic exponent bounds explicitly use the published HBP theorem, not an empirical torsion mean or a claim of an optimal external bound.

The new joint budget is a genuine O(X) sector of the lower count, even with growing u, if K has bounded sixth-root content. But the prescribed alphabet cannot be unioned over the prime factors of every witness without new counting. The generic full exponent remains 37/32+epsilon, and the dyadic/powerful improvements only concern their stated subfamilies. The abstract short-relation construction blocks a generic improvement in the exponent 1/2 of torsion size by finite-group short relations alone.

Next gate: count the actual off-diagonal difference-class incidences across discriminants in fixed ambiguous coefficient/residual fibers, especially roots with disjoint large prime support outside every prescribed small alphabet. For full witnesses fix A,B,h,eps and carry/parity configuration; there are O(X) such fibers. An O(X) bound for the sum of the off-diagonal ordered root pairs suffices for linearity, because singleton fibers already cost O(X). For a pair in one fiber the primitive difference Q has norm n=t1 t2/g^2 and [Q]^7=1. Its principal seventh power therefore gives an integral norm equation x^2+|Delta| y^2=4 n^7. The missing estimate must retain the original two balanced prime/cofactor witnesses and the orientation constraints; counting arbitrary norm-n torsion representatives or assuming uniformly distributed support patterns would reintroduce the generic loss. The stronger lower-count gate with all residual denominators and the full nonsquare-leading problem remain open.
