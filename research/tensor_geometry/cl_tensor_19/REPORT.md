# CL-TENSOR-19: primitive dual cubics, Hessian norm lattices and cube-ideal descent

Status: **DUAL_CONTENT_EXACT / HESSIAN_CUBE_CLASS_EXACT / COVECTOR_RECONSTRUCTION_DIVISOR_BOUNDED / GENERIC_COUNT_OPEN**.

Parent: CL-TENSOR-18 `14e80f14032afd05592b06eef6022c822aa73edf`. This is written-proof research on the same balanced unit-cofactor square-leading 7-torsion sector. The new arithmetic result is an exact cube-ideal description of the dual defect covectors after their content is removed, valid also for nonmaximal quadratic orders. It reduces fixed-Hessian multiplicity to a rank-two positive norm problem and gives an independent reconstruction of the physical charts from the dual covector. A restricted high-content, short-coordinate family has a power-saving bound. Neither the generic balanced count nor the full 7-torsion average is proved. No Lean certification, independent peer review or upstream verification is claimed.

## 1. The dual content is determined by the carry

Retain CL-18's domain: t~T=X^(1/4), D=t^3, distinct primes r,s~t^(5/2), positive coefficients a,b~t^2, h=gcd(a,b), A=a/h, B=b/h, K=k/h, with gcd(ABrsh,D)=1, gcd(A,B)=gcd(r,s)=1 and

    A r^2+B s^2=K D^2,   3t<k<5t.

Full witnesses have k=4t. The primitive cofactors and K satisfy gcd(K,AB)=1 for sufficiently large t: a prime dividing K and A must divide s because B is coprime to A; s is larger than A and K. The argument interchanges A,B and r,s for the other factor. All cached witnesses also satisfy this coprimality. We work in the enlarged balanced candidate set, retaining the parent's orientation and product filters for the finite reconstruction.

Write P=((u,v),(w,z)) for the column basis of the prime lattice and C for the coefficient basis, and let H be the CL-18 dual cubic, with binomial coefficient vector E:

    H(U,V)=E0 U^3+3 E1 U^2 V+3 E2 U V^2+E3 V^3.

Here primitivity and content refer to the four E_i, not the ordinary polynomial coefficients (which can have a different content at 3).

**Theorem A.** The exact content of the binomial vector is

    g=gcd(E0,E1,E2,E3)=gcd(D,2K).                         (1)

Proof. Use the canonical bases P0=((D,0),(x,1)), C0=((1,-x^2),(0,D)), where x=r/s mod D is a unit. Put J=(r-xs)/D, L0=(B+A x^2)/D, N=(L0 s+2AxJ)/D. The lower congruence gives all three integers and K=Ns+AJ^2. Substituting in the dual formula from CL-18 gives the exact four coefficients

    E=(2xN-J L0, -DN, ADJ, ADs).

The identity E0*s=2xK-DJN follows by expansion. At primes dividing D, both A and s are units, so the minimum valuation of the four entries is precisely v_p(gcd(D,2K)). At primes not dividing D, the transformation from the primitive vector (-Br,-Bs,Ar,As) is invertible over Z_p, including at 3 because the divided (binomial) coefficient representation is integral under an integral substitution and its inverse. There are no extra prime factors of the content. A change of prime basis by a unimodular matrix acts invertibly on binomial coefficients over Z; the sign from the coefficient basis has no effect on content. This proves (1) for every chart, including even and composite t.

Let e=E/g, epsilon=gcd(2,D), and q=Q/epsilon, where Q is CL-18's Hessian quadratic. It is primitive positive definite. Set

    m=K D epsilon/g^2,   Delta=disc(q)=-4AB/epsilon^2.

Define C(e)=e0 U^3+3e1 U^2V+3e2 UV^2+e3 V^3. The normalized Hessian equations are exactly

    (e1^2-e0 e2, e1 e2-e0 e3, e2^2-e1 e3)=m q,
    gcd(e0,e1,e2,e3)=1,
    Hess(C(e))=9m q,
    Disc(C(e))=-27 m^2 Delta.                           (2)

The content formula for Q implies m is an integer. In particular gcd(m,AB)=1 for the balanced domain. The cubic discriminant and Hessian content are now tied to a primitive quadratic discriminant and a single positive integer norm m. For full witnesses h|4 and gcd(h,t)=1; (1) gives g=t gcd(t^2,8/h), hence g~t and m~t^2. For a lower witness g<=2K and g divides t^3.

At every prime power p^n|m, (2) means the binomial vector is a unit times a geometric progression in one of its two affine charts. If e0 is a unit, take y=e1/e0 mod p^n; then e2=e0 y^2 and e3=e0 y^3 mod p^n. If e0 is a nonunit, e3 must be a unit (otherwise the two exterior minors force the middle entries to be nonunits), and reverse the vector. This argument uses binomial coefficients and works at 2 and 3 as well as at good primes. It does not require division by 3. If one endpoint is a unit modulo all of m, the two remaining coefficients are fixed modulo m by that endpoint and its adjacent coefficient.

## 2. A rank-two integral Hessian lattice

**Theorem B.** Let q=(alpha,beta,gamma) be any primitive positive-definite integral binary quadratic form, Delta=beta^2-4 alpha gamma<0. Consider the saturated rank-two integer lattice

    L(q)={e in Z^4: gamma e0-beta e1+alpha e2=0,
                    gamma e1-beta e2+alpha e3=0}.

For every e in L(q), the Hessian-minor vector in (2) is m(e) q for an integer m(e), and

    m(e)=(gamma e0^2-beta e0 e1+alpha e1^2)/alpha^2.       (3)

This is a positive-definite integral binary quadratic form on any integer basis of L(q), with discriminant exactly Delta. Conversely a nonzero e whose Hessian minors equal m q, m>0, belongs to L(q). The vector e is primitive iff its two coordinates in an integer basis of L(q) are primitive.

Proof. The two shifted triples (e0,e1,e2),(e1,e2,e3) are orthogonal to the primitive row (gamma,-beta,alpha). Their cross product is therefore an integral multiple of this row, with signs giving precisely the minors in (2). Equation (3) follows from the first recurrence and is strictly positive for nonzero e because alpha>0, Delta<0 and e0=e1=0 forces e=0. The converse follows by the same cross product when m>0. The two-by-four matrix of the defining equations has maximal minors gamma^2, -gamma beta, gamma alpha, beta^2-alpha gamma, -beta alpha, alpha^2 up to signs. Their gcd is one, since a prime dividing them all divides gamma and alpha and then beta. Thus the map to Z^2 is onto and the kernel is saturated. For any basis of its kernel the determinant of its projection onto the first two coordinates is +/-alpha^2, by the complementary-minor identity (extend the basis by preimages of the standard basis of Z^2). Substitution into the right side of (3) multiplies the discriminant by alpha^4, and division by alpha^2 in the form multiplies it by alpha^(-4); the resulting discriminant is Delta. Saturation proves the primitivity assertion. No analytic number theory or assumption of generic lattice shape enters the equivalence.

Thus the four-dimensional defect-vector count with a prescribed primitive Hessian is exactly a two-dimensional primitive representation problem. The norm form is not an arbitrary quadratic of that discriminant; it is the cube-ideal form described next.

## 3. Exact cube-class descent in a quadratic order

Let O=O_Delta be the imaginary quadratic order of discriminant Delta, w=(s+sqrt(Delta))/2 with s=Delta mod 2, rho=(beta+sqrt(Delta))/2, theta=rho/alpha, and I=(alpha,rho). We mean the two-generator Z-lattice, which is an O-ideal since rho^2-beta rho+alpha gamma=0. It is invertible: I times its conjugate equals alpha O, because the products generate alpha times alpha,rho,bar(rho),gamma, and gcd(alpha,beta,gamma)=1. Its norm is alpha. This argument includes nonfundamental discriminants.

**Theorem C (cube norm).** The lattice L(q) is exactly the image of the rank-two ideal bar(I)^3 under

    e_i=Tr((w0/sqrt(Delta))*theta^i),  i=0,1,2,3,
    w0=alpha e1-e0 bar(rho).

Under this bijection the norm (3) equals N(w0)/alpha^3. For primitive e and m=m(e)>0 the ideal

    J=(w0) I^3 / alpha^3

is primitive integral invertible, N(J)=m, and

    J bar(I)^3=(w0),     [J]=[I]^3 in Pic(O_Delta).       (4)

Conversely, every primitive integral invertible ideal J of norm m in class [I]^3 supplies precisely the covectors arising from the generators of the principal ideal J bar(I)^3. There are at most six generators, since units of an imaginary quadratic order have order at most six.

Proof. The trace sequence satisfies the recurrence in Theorem B because theta is a root of alpha z^2-beta z+gamma. Every real/integer recurrence sequence is of that trace form for a unique w0, as seen by solving the first two equations. The four trace values are integral exactly when w0/sqrt(Delta) belongs to the trace-dual of I^3/alpha^3: the latter ideal has generators 1,theta,theta^2,theta^3 as a Z-module, by multiplying the Z-basis of I/alpha. For an invertible fractional ideal a its trace dual is a^(-1) times the trace-dual of O; indeed stability under O shows that Tr(z a) integral iff z a is contained in the order trace-dual. In the explicit (1,w) basis the order trace-dual is O/sqrt(Delta). Hence the trace condition is exactly w0 in alpha^3 I^(-3)=bar(I)^3. Direct norm calculation using rho+bar(rho)=beta and rho bar(rho)=alpha gamma gives N(w0)=alpha*(gamma e0^2-beta e0 e1+alpha e1^2)=alpha^3 m. The formula for J, its integrality, norm, invertibility and class now follow from w0 in bar(I)^3 and I bar(I)=(alpha). Rational-prime divisibility of e is equivalent to divisibility of w0 by that prime inside bar(I)^3, hence equivalent to J contained in that prime times O. This proves the primitive condition and the converse. The norm quadratic form on L(q) is precisely the normalized norm form of bar(I)^3; the orientation of the ideal class is fixed by the explicit definition of I and the equation (4).

This is the direct connection of the current balanced-prime problem to 3-torsion: for fixed Delta and norm ideal J, the set of possible ideal classes of I is empty or a torsor for Pic(O_Delta)[3]. It is a structural reduction, not an inference of the desired 7-torsion mean from a 3-torsion moment.

### Uniform fixed-Hessian multiplicity

For the balanced witnesses gcd(m,AB)=1 and Delta=-4AB/epsilon^2. The number of primitive integral ideals of norm m in O_Delta is O(2^omega(m)), including the possible conductor at 2. Here is a direct bound that does not assume maximality of the order. Write an integral ideal in HNF as ((n,0),(b,c)) in the basis (1,w). Stability under multiplication by w implies c|n,b. A primitive ideal must have c=1, hence n=m; it corresponds to a single root of the quadratic equation for w modulo m. At odd primes dividing m its discriminant is a unit, so there are at most two roots at every prime power by Hensel lifting. At 2, if Delta is odd the derivative is odd and each of at most two roots lifts uniquely. Otherwise Delta=-4AB and, since m is even only when AB is odd, the root equation is w^2=-AB, which has at most four unit roots modulo a power of 2. This counts also any noninvertible candidates, which only enlarge the upper bound. Theorem C gives

    # primitive e with minors(e)=m q << 2^omega(m).       (5)

In particular there is a divisor-size bound for each fixed primitive Hessian, including all the even/composite cases in the balanced setting. In the unramified case gcd(m,Delta)=1 the ideals are the usual primitive choices of one prime above each split prime dividing m; an inert prime dividing m is impossible.

For fixed (t,K,AB) in the eta-well-rounded sector, the two eigenvalues of q are both comparable, with eta-dependent constants, to sqrt(AB): A and B are comparable and the singular values of P are comparable to sqrt(D). Thus each proper equivalence class of q has O_eta(1) different integral representative forms in this region. Indeed if two such norm forms are related by an integral unimodular substitution S, comparison of their eigenvalue bounds forces every entry of S to be O_eta(1). The usual proper form/ideal class correspondence here also follows directly from N(alpha x+rho y)/alpha=q(x,y) and the explicit ideal basis: multiplying an ideal by a nonzero field element scales its norm and preserves the normalized norm form up to an oriented unimodular basis change. Applying the fiber of the cube map to each of the O(2^omega(m)) norm ideals J yields the additional bound on distinct pairs (q,e):

    O_eta(2^omega(m) |Pic(O_Delta)[3]|).                  (6)

The count of pairs rather than a product of two marginal estimates avoids counting the same norm ideal twice. This is for fixed t,K,AB; it does not perform the needed average over those quantities. In particular known 3-torsion bounds for fundamental fields cannot simply be substituted for this order-specific, coupled sum.

## 4. Reconstruct the chart from a primitive dual covector

**Theorem D.** For fixed t,K and e from (2), the number of distinct primitive balanced physical tuples (r,s,A,B) producing that exact e in their deterministic reduced charts is

    O(tau(AB) 2^omega(D)).                               (7)

Here AB is recovered from e, t,K: g and m are known, q=minors(e)/m, Q=epsilon q and AB=-disc(Q)/4. The theorem is uniform without a well-rounded hypothesis. If h is specified there is at most the same number of scaled witnesses; if it is unspecified, its separate allowable interval must be counted. For the full equation h=4t/K is forced.

Proof. Write the symmetric integral Gram matrix of Q as M (the middle coefficient of Q is even). It has determinant AB and gcd of its entries one. For odd D this follows from the primitive-content identity; for even D the middle coefficient divided by 2 is odd, and all odd primes are excluded by the content identity. In the prime basis let U=(u,w), V=(v,z) be the two rows of P. Both are primitive over Z, and the exact Q transformation from CL-18 gives

    Q(U)=BD, Q(V)=AD, U^T M V=0, |det(U,V)|=D.

If j=gcd(MV), the primitive perpendicular row U must be plus or minus the rotation of MV/j. Its determinant against V is of magnitude Q(V)/j, so j=A. Thus A is a positive divisor of AB with gcd(A,B)=1. For each A, put L_A={V in Z^2: MV=0 mod A}. The Smith invariants of M are 1,AB, hence L_A has index A. Restrict Q to an integer basis of L_A and divide it by A; the resulting form q_A has an integral symmetric Gram matrix and determinant AB. The vector representing V in that basis is primitive and has q_A-norm D. Conversely any such vector gives a candidate V; require gcd(V)=1 and gcd(MV)=A before recovering U.

Since gcd(D,AB)=1, the quadratic congruence q_A=0 mod D has at most O(2^omega(D)) projective unit-vector roots. At odd primes this is the nondegenerate quadratic/Hensel bound. At 2 the Gram matrix is invertible mod 2. At a primitive root mod 2 in an affine chart, the derivative has valuation one: the half-gradient is M_A v, and its affine component must be odd, since v^T M_A v=0 mod 2 and M_A v is nonzero. For two lifts in the same affine residue class mod 4, their difference equation has valuation exactly one plus the valuation of their difference. Thus they agree mod 2^(n-1), giving at most two lifts per residue mod 4, and at most 16 total across the two charts; smaller n are included. CRT proves the root bound. A primitive vector of exact norm D maps to a projective root. Two nonproportional vectors of norm D in one root class have determinant a nonzero multiple of D, yet the determinant of their Gram-scaled Euclidean vectors has magnitude <=D. Hence their original determinant is <=D/sqrt(AB)<D for AB>1. The AB=1 boundary allows only a bounded number by the same angular argument. There are O(1) vectors per root, including signs. After choosing V, U is determined up to sign, yielding P and the unit chart x from Bezout on V. The canonical C is known, and the inverse dual formula of CL-18 recovers r,s,A,B exactly from E=g e. The required positivity, primality, orientations, original boxes, and equality to the canonical P are then checked. This proves (7).

All the information used by this reconstruction is in the dual covector and t,K. In particular it does not need the prime pair, coefficient pair, slope, or reduced chart as input. It provides an explicit arithmetic inverse for the dual representation and is separate from the CL-13/14 enumeration.

## 5. A restricted power-saving estimate using the primitive content

On eta-well-rounded charts, CL-17's defect-functional norm gives ||E||_infty <<_eta D/h. This also follows directly by substituting the balanced bands and the bounded inverse-basis norms in the CL-18 formula. Thus ||e||_infty <<_eta t^3/(h g). Because hK=k~t and g<=2K, this bound is at most a fixed multiple of m=KD epsilon/g^2. In particular the binomial vector lies in a box of at most constant modulus length per coordinate; any prescribed residue for a coordinate yields O_eta(1) possibilities.

For L>=1, G>=1, restrict to well-rounded lower witnesses with g>=G and either e0 a unit modulo m and min(|e0|,|e1|)<=L, or the reversed condition at e3,e2. These include composite t; no assumption that all endpoints are units is imposed. At fixed t,h,K, e0,e1 determine the other two coordinates modulo m in the first case by the local geometric progression identity (2), and similarly in the second. The number of primitive e in the relevant box is therefore O_eta((1+L)t^3/(hg)). The reconstruction theorem bounds actual multiplicity by O_epsilon(T^epsilon), since AB,D are polynomially bounded. Now for fixed t,h,g|D with g>=G the number of eligible K in (3t/h,5t/h) with g|2K is O(t/(hg)), including rounding because g<=10t/h. Summing h using sum h^(-2)<infinity and g using tau(D)<<_epsilon T^epsilon proves the aggregate bound

    O_(eta,epsilon)((1+L) T^(5+epsilon) / G^2).          (8)

All sums here are upper counts in the actual balanced domain. With G=T^(1-delta1), L=T^(1-2delta1-delta2), fixed nonnegative delta1 and positive delta2 with 2delta1+delta2<=1, this is O(T^(4-delta2+epsilon)), sublinear for small epsilon. For full witnesses g~t automatically, and one can use G=c T, so the same estimate gives O((1+L)T^(3+epsilon)); taking L=T^(1-delta) gives a power-saving sector for the full equation. The critical unnormalized cutoff L=T gives only O_epsilon(T^(4+epsilon)), not a log-free linear bound. The small-coordinate and unit conditions are substantive restrictions. Most generic witnesses have larger primitive coefficients and (8) does not cover them; it is not a bound on all full or all lower witnesses.

## 6. Exact computational checks

All 7,607 cached lower tuples and 59 full tuples are authenticated by the pinned CL-13/14 hashes before auditing. Every tuple receives the content identity in canonical and reduced bases, the primitive Hessian identity, exact recurrence-lattice basis and discriminant certificate, independent HNF ideal multiplication showing (4), a primitive norm ideal and its conjugate product, and the exact orthogonal-row certificate of section 4. At every unramified prime of the norm ideal, the split condition is checked directly by a quadratic character. This gives 24,609 prime-factor certificates. Every original full tuple is also reconstructed exhaustively from t,K,e alone by divisor enumeration, exact quadratic Gauss reduction of q_A, exhaustive primitive norm shells, and the inverse dual transformation. It recovers the entire full witness set at each of the original covectors, with 172 candidate canonical charts tested and exactly the 59 original full tuples surviving all original filters. This is an independent inverse check, not a new enumeration of covectors absent from the parent cache.

| X | lower | g>=t | primitive norm coprime to Delta | distinct (t,K,e) | full covectors reconstructed |
|---:|---:|---:|---:|---:|---:|
|2^24|37|0|30|35|0|
|2^26|150|9|125|150|7|
|2^28|485|14|372|472|7|
|2^30|1710|37|1358|1639|18|
|2^32|5225|64|4092|5067|27|
|total|7607|124|5977|7363|59|

The earlier two windows have no lower tuples. The distinct-covector count is per window; repeated covectors include scalar multiples of the same primitive tuple. The largest multiplicity in these grouped finite data is 15. All 59 full tuples have g>=t. Among 4,372 well-rounded tuples, 3,890 have a unit endpoint, including 31 of 33 well-rounded full tuples. Only two well-rounded tuples satisfy the unnormalized small-unit-pair cutoff L=t (one full), and none the cutoff L=sqrt(t). Thus the new restricted bound is not a generic coverage claim. The 5,977 norms coprime to Delta and the 1,630 remaining norms are handled by the same explicit invertible-ideal certificate; the latter are not assumed unramified at 2.

Four unit-test groups pass, checking recurrence/ideal identities over small fundamental and nonfundamental quadratic orders including imprimitive lattice elements, independent projective root counts and exact norm shells, orthogonal reconstruction, and canonical content plus primitive-cube congruences. The first test run met all algebraic assertions but had 858 root-shell cases against an arbitrary minimum of 1000. Widening the coefficient ranges fixed the coverage threshold. No proof identity was changed. No randomness, GPU or third-party Python library is used.

## 7. Reproduction and remaining gate

Run `sha256sum -c SHA256SUMS`, `python study.py -v`, and `python study.py --receipt > replay.json; cmp receipt.json replay.json`. Python 3.10+ standard library. `dual_parent.py` is byte-identical CL-18 study.py; the remaining parent sources and compressed cache are byte-identical from the pinned parent bundle. The complete default receipt replays all cached witnesses and all full-covector inversions; regenerating the 178,926,732 underlying prime-pair/t instances requires the earlier CL-13/14 regeneration path. The independently incomplete largest lower-carry replay is an inherited limitation. These finite checks do not certify the analytic statements. Lean is unavailable and the upstream DeepMind manuscripts/formalizations remain independently unverified.

Next target: the cube norm (4) and class fiber (6) give a specific arithmetic incidence problem. Count pairs of primitive ideals/classes of discriminant Delta satisfying the cube relation at norm m=KD epsilon/g^2 and the orthogonal-row norm D=t^3, simultaneously, with the original coefficient/prime bands and varying t,K,AB. A bound for the 3-torsion moment alone would not justify treating these ideals as independent; an averaged joint ideal incidence theorem (or a direct restriction on the allowed class cube roots) is needed. The primitive covector reconstruction isolates the chart multiplicity, but the generic count of admissible Hessians and covectors remains open. The acceptance gate sum_(t~T) N6(t)=O(T^4), or a weaker sufficient bound on N7, and the broader nonsquare-leading 7-torsion problem are unproved.
