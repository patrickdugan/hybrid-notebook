# CL-TENSOR-08: integer square-leading factorization and deterministic bounds

Status: **SQUARE_FIBERS_EXACT / SAME_SIDE_SUBLINEAR / SMALL_SPLITS_LINEAR / BALANCED_CORE_OPEN**.
Parent: CL-TENSOR-07 `47f01dc09551771c40391ed9c79fd7e3afbba488`. The square-leading subfamily in that campaign furnished a countermodel to separate CRT marginal equidistribution. Here we count its actual arithmetic, retaining the integer sum constraint. All analytic claims below are written proofs with independent finite regressions. The overall bounded 7-torsion average remains open. No priority, Lean certification or independent verification of DeepMind's results is claimed.

## 1. Exact integer factorization, including even moduli

Retain the enlarged domain of CL-TENSOR-05. Fix an odd prime p, X>=8, squarefree g, positive m, gm<=A=floor(sqrt((2X-1)/3)), and b in {1,2}. For b=2 require u odd; for b=1 require gm odd. The congruence and interval are

    gcd(gm,u)=1,   g w^2 = b^2 m^p (mod u^2),   w>=0,
    X u^2 <= b^2 g m^p-g^2 w^2 < 2X u^2.

Use the unit convention for u=1 as in the parent. We count each unsigned witness (g,m,b,u,w) once. Restrict the leading coefficient a=gm to a square. Since g is squarefree, uniquely m=g t^2, a=(gt)^2, t>=1 and gt<=sqrt(A)<<X^(1/4). Write

    N=b g^((p-1)/2)t^p,    d=g^2(N^2-w^2)/u^2,
    kappa=1 if u is odd, 2 if u is even,
    C=2N/kappa, Z=X/g^2, U=u/kappa.

The raw congruence gives u^2 | N^2-w^2; in particular d/g^2 is a positive integer. When u is even, b=1, gt is odd, N and w are odd, and C=N is odd. Hence F=(N-w)/kappa and G=(N+w)/kappa are positive integers with F<=G, F+G=C, and FG=(d/g^2)U^2. Since gcd(U,C)=1, every prime power dividing U must occur to its full squared power on precisely one of the two sides: a prime of U dividing both F,G would divide C. There are unique positive alpha,beta,r,s with

    F=alpha r^2, G=beta s^2, gcd(r,s)=1, rs=U,
    alpha r^2 + beta s^2 = C,   Z <= alpha beta < 2Z.       (1)

The inverse is u=kappa rs and w=kappa(beta s^2-alpha r^2)/2. It satisfies the original congruence, unit conditions, and interval, provided gcd(u,gt)=1, alpha r^2<=beta s^2, kappa matches the parity of u, and the original b-convention holds. Integrality of w follows from F+G=C (even for kappa=1). This is a bijection, including the even-u cases in which a naive allocation of the whole 2-power of u to one of N+-w would be invalid. We can drop the orientation and some parity restrictions for upper bounds, retaining gcd(rs,C)=1 for the representation lemma below.

The integer d here is the relaxed discriminant magnitude, not necessarily fundamental. If it is fundamental, g^2|d forces g=1 or 2 because g is squarefree. The relaxed domain still allows g>2 and all proofs here bound it. The original arithmetic fibers satisfy further filters and therefore inherit these upper bounds.

## 2. Uniform representation bound and the full square sector

**Lemma (one solution per slope).** Fix positive alpha,beta,C. Set h=gcd(alpha,beta); if h does not divide C there are no solutions. Put A0=alpha/h, B0=beta/h, Q=C/h. Every positive solution of (1) with gcd(rs,C)=1 has A0,B0 units mod Q (a prime dividing A0 and Q would also divide B0, using that s is a unit, and conversely). Its slope x=r/s mod Q satisfies A0 x^2+B0=0. If two solutions have the same slope then Q divides r s'-r' s. Each of the two positive cross-products is strictly less than Q/sqrt(A0 B0)<=Q, by the positive equation. Thus the determinant has absolute value strictly less than Q and is zero; proportionality and the fixed positive norm give equality. For Q=1 there are no positive solutions. Consequently the number of representations is at most

    4 prod_{ell odd prime | Q} (1+(-A0 B0/ell)),           (2)

where (./ell) is the Legendre symbol. Odd unit roots lift uniquely and the 2-power unit root count is at most four. If coefficients are nonunits mod Q the eligible count is zero and the displayed nonnegative expression remains an upper bound.

**Theorem A.** For each fixed odd prime p the number of all square-leading relaxed raw fibers in [X,2X) is O_p(X^(5/4) log(2X)). For p=7 on the CL-TENSOR-07 balanced-prime obstruction subfamily it is O(X^(5/4)), without the log. In particular the adversarial marginal coupling's Omega(X^(11/8)/log^2 X) scale is excluded for actual arithmetic on that very subfamily.

Proof: fix g,t,b,kappa. By symmetry it suffices to count alpha<=beta at cost at most two. For h|C, h<=sqrt(2Z), the smaller coefficient A0<=sqrt(2Z)/h, and B0 lies in [Z/(h^2 A0), 2Z/(h^2 A0)). For fixed A0 the nonnegative product in (2), as a function of B0, has mean one in a complete period P=prod_{ell odd prime|Q} ell, by CRT and the vanishing sum of the Legendre symbol (also mean one if ell|A0). Its sum on an interval of integer length L is <=L+P. Since P<=rad(C)<=2gt, summing (2) over B0 costs O(Z/(h^2 A0)+gt). Sum A0 and then h, bounding the h-harmonic sum by log(2X) and sum h^-2 by a constant. The cost per fixed g,t,b,kappa is

    O(Z log(2X) + gt sqrt(Z) log(2X)).

Here Z>=1 for every contributing g. Summing t<=sqrt(A)/g, g>=1, and the at most three coordinate cases gives O(X^(5/4)log X+X log X), as the g-exponents in the two terms are -3 and -2 respectively. This is Theorem A's general bound. It does not use cancellation across moduli or the randomized model.

In the parent subfamily g=1,b=2,p=7, m=t^2 in [sqrt(X)/2,3sqrt(X)/5], with distinct primes ell1,ell2 in [X^(5/8)/5,X^(5/8)/4], u=ell1 ell2. For sufficiently large X, u^2>C=4t^7. A same-side allocation would have one of r,s=u, impossible in (1). Hence r,s are the two primes in either order. The equation implies alpha,beta<<sqrt(X); their product >=X gives alpha,beta>>sqrt(X). For each h the harmonic sum over A0 in this restricted dyadic-scale interval is O(1), including when the interval contains only one integer. Thus per t the bound is O(X+t sqrt(X)log X)=O(X). There are O(X^(1/4)) t. This proves the balanced-subfamily assertion. The power gap 11/8-5/4=1/8 is a deterministic upper bound separating the integer model from the adversarial coupling. It is not a linear estimate on that subfamily.

## 3. A sublinear same-side theorem and a linear small-factor theorem

Let N0(C,W) count positive integers a,v with B=C-a v^2>0 and W<=aB<2W (C integer, W>=1 real). Two elementary uniform bounds are

    N0(C,W) << C/sqrt(W)+sqrt(W)    for every C,
    N0(C,W) << C^(1/3)+W/sqrt(C)    if C>=4W.             (3)

For the first, v<=C/(2sqrt(W)) by the maximum of a(C-av^2). At fixed v set x=av^2/C in (0,1); the product is C^2 x(1-x)/v^2. Since x(1-x)>=min(x,1-x)/2, the admissible set lies in two endpoint intervals of total a-length <=8W/C. Thus the number of integers is O(1+W/C), and summation proves the first bound. For the second, B<2W/a<=C/2 implies av^2>C/2. For a<=C^(1/3), the possible v lie between sqrt((C-2W/a)/a) and sqrt(C/a); interval length O(W/(sqrt(C)a^(3/2))). Summing gives O(C^(1/3)+W/sqrt(C)). For a>C^(1/3), v<C^(1/3); also a>C/(2v^2), so B<4Wv^2/C and a is in an interval of length <=4W/C<=1 immediately below C/v^2. This costs O(C^(1/3)) and proves (3).

**Theorem B (small factors).** For fixed odd prime p>=5 and R>=1, the number of square-leading fibers with min(r,s)<=R is

    O_p(R X^((p+3)/12) + X^(1/2+1/p) R^(2+2/p)).        (4)

In particular for p=7:

    same side (min(r,s)=1): O(X^(5/6));
    min(r,s)<=X^(5/32): O(X).

The same-side theorem includes all u for which u/kappa is 1 or a prime power, at every size of u. It also includes composite moduli when all prime powers are assigned to one side. This closes the deterministic prime-modulus problem on the square-leading sector, as well as a wider family of mixed splits. It says nothing about prime moduli with nonsquare leading coefficients.

Proof: after symmetry fix r<=R. In (1) take a=beta,v=s,B=alpha r^2 and W=Zr^2; dropping B divisibility gives an upper count by (3). Write C=c g^((p-1)/2)t^p, c in {1,2,4}, T_g=sqrt(A)/g and T0=(4W/(c g^((p-1)/2)))^(1/p). When t<=T0, (3) costs O(sqrt(W)) per t. For t>T0 the second bound applies. Its W/sqrt(C) sum is O_p(sqrt(W)T0), by summing t^-p/2 (if T0<1 use T0^(p/2)<=T0). The C^(1/3) term sums to O_p(g^((p-1)/6) T_g^(1+p/3)). Summing g gives O_p(X^((p+3)/12)) for this term because the g exponent is -(p+7)/6. The first two costs combine to O_p(X^(1/2+1/p) r^(1+2/p)) after summing g, whose exponent is -1-(p+3)/(2p). Summing over r<=R proves (4). For p=7,R=X^(5/32), the first exponent is 95/96 and the second is 1. For R=1 the maximum exponent is 5/6.

## 4. A complementary linear small-cofactor theorem (p=7)

**Theorem C.** On the entire square-leading enlarged domain, the number of raw fibers with min(alpha,beta)<=L, for 1<=L<=X, is

    O(X^(3/4)log(2L) + X^(5/8)L^(3/2)).                  (5)

In particular min(alpha,beta)<=X^(1/4) has a linear bound, and min(alpha,beta)=1 has an O(X^(3/4)) bound. This complements (4); the two sectors overlap and their counts must not be added as disjoint quantities. For a fundamental discriminant with prime magnitude, the product alpha beta=d (g=1), so this bounds all square-leading raw witnesses in that prime-discriminant subfamily.

Proof: by symmetry fix alpha<=L. The inequality beta>=Z/alpha implies s<=Y=sqrt(C alpha/Z). For fixed s the equation for r has unit congruence alpha r^2=C mod s^2. Eligible solutions require gcd(s,C)=gcd(s,alpha)=1. The real interval for r has length O(Z s^2/(sqrt(C) alpha^(3/2))): subtract the two square-root endpoints when 2Zs^2/alpha<=C/2; otherwise the full interval sqrt(C/alpha) satisfies this bound up to a constant. Let R_s denote the unit root count, zero if ineligible. The integer count is at most

    O(R_s(1+Z/(sqrt(C) alpha^(3/2)))).

For t in a dyadic block [M,2M), write C_max=c g^3 (2M)^7 and Y_max=sqrt(C_max alpha/Z), using C_min comparable to C_max. For fixed g,alpha,c the odd local root bound is

    R_s <= 4 prod_{ell odd prime|s} (1+(c g^3 alpha t/ell)).

The factor four covers 2-adic roots. Use the averaged quadratic-root lemma from CL-TENSOR-03, in its polynomial-range version: for fixed K,C1 and any integer multiplier H, the sum of this product over M<=t<2M and s<=Y_max is O_{K,C1}(M Y_max) if Y_max<=C1 M^K. To see the extension directly, expand over odd squarefree divisors h of s; the multiplier (H/h) has modulus at most one. The nonconstant error is bounded by Y_max sum_{1<h<=Y_max} |S_h|/h, S_h=sum_{M<=t<2M}(t/h). On dyadic blocks Q<=h<2Q, Polya-Vinogradov gives O(sqrt(Q)log(2Q)). The second-moment alternative is O(sqrt((M+M^3/Q)log(2M))) by Cauchy: in the expanded moment there are O(M log M) square products tt', and for other tt'=d v^2 the odd-modulus sum is bounded by O(sqrt(d) tau(v)log(2d))=O(M log M) using quadratic reciprocity, inclusion-exclusion for gcd(h,v), and Polya-Vinogradov. Split at Q=M^(3/2). The small blocks sum geometrically; the large blocks number O_{K,C1}(log(2M)). The total is O_{K,C1}(M), including M=1. This is the parent proof with the polynomial exponent kept arbitrary, uniformly in the multiplier.

If g<=M, we may restrict alpha<=C_max (otherwise no solutions). Since gM<=sqrt(A), sqrt(X)>>g^2 M^2, and hence Y_max<=C_max/sqrt(Z)<<g^2 M^5<=M^7. The root lemma applies uniformly. Thus for each alpha the dyadic block costs O(M(sqrt(Z)/alpha+sqrt(C_max alpha/Z))). Sum alpha<=L, then dyadic M<=T_g and g: the two costs are O(X^(3/4)log(2L)) and O(X^(5/8)L^(3/2)), since the latter is bounded by

    X^(-1/2) L^(3/2) sum_g g^(5/2) T_g^(9/2)
      << X^(5/8)L^(3/2) sum_g g^-2.

For blocks g>M the trivial bound R_s<=4 tau(s) gives the same block estimates multiplied by O(log(2X)). Write B=X^(1/8). The sum of M over such blocks is O(min(g,T_g)); the sum of M^(9/2) is O(min(g,T_g)^(9/2)). For the first term, summing g<=B uses min(g,T_g)<=g; summing g>B uses T_g<<X^(1/4)/g. The resulting cost before the extra modulus logarithm is O(X^(5/8)log(2L)). For the second term, the two g-ranges cost O(X^(-1/2)L^(3/2) B^8) and O(X^(5/8)L^(3/2)/B), both O(X^(1/2)L^(3/2)). The extra log(2X) is absorbed by the power margins in both terms. This proves (5), uniformly including large g, even moduli and all sign splits. It uses the actual curved interval and the same classical quadratic character estimate as CL-TENSOR-03.

## 5. Exact remaining bilinear count on the balanced obstruction subfamily

Theorems B and C leave the square-leading residual

    min(r,s)>X^(5/32),   min(alpha,beta)>X^(1/4).

On the CL-TENSOR-07 balanced-prime subfamily of section 2, write r=ell1,s=ell2 in either order. Since C<u^2=r^2s^2, equation (1) implies 0<alpha<s^2. Thus alpha is uniquely determined as the least nonnegative residue

    alpha = 4 t^7 (r^2)^(-1) mod s^2,
    beta  = (4t^7-alpha r^2)/s^2.                        (6)

A fiber exists exactly when the residue is positive, beta is a positive integer, X<=alpha beta<2X, and alpha r^2<=beta s^2. Both assignments must be tested. The coprimality and coordinate restrictions of the subfamily remain in force. This eliminates the lift digit and the continuous interval entirely. In particular a positive residue in a range of order sqrt(X) is required modulo a square of order X^(5/4), with the product and ordering inequalities imposed as well. The one-sided O(X) gate is now an explicit weighted bilinear modular-inverse occupancy estimate, or an equivalent count of primitive positive representations (1). Theorem A gives O(X^(5/4)) there; a saving of X^(1/4) is still needed for the linear scale. No separate CRT marginal result can replace this joint estimate, by the CL-TENSOR-07 obstruction. Outside the square-leading sector, N need not be an integer square root and the present factorization is unavailable.

## 6. Exact finite controls

The Python standard-library study has two independent enumerators for the square-leading count: CRT of the unit square roots of 1 (including the four roots at higher 2-powers), and a direct positive binary-form enumeration over alpha,beta. It verifies the forward/inverse factorization at each raw witness. Small unit tests also compare the CRT roots with brute residues and the parent general Hensel routine, check injectivity of the slope and character mean, validate the integer cuts, and compare the local interval bound against exhaustive positive solutions. Eight unittest groups pass. The first slope-test run had 782 successful cases versus an arbitrary minimum of 1000; widening the C-range to 200 fixed the coverage gate, and no mathematical assertion had failed. Five square-leading windows contain 514,190 nonempty unit intervals, with 5,250 raw witnesses. Three windows have independent cofactor enumeration, matching all 382 witnesses as sets (not merely totals). The largest such window has 281 raw witnesses and maximum fixed-(g,t,b,kappa,alpha,beta) multiplicity one.

| X | raw | same side | min(r,s)<=X^(5/32) | min(alpha,beta)<=X^(1/4) | union of small sectors | residual |
|---:|---:|---:|---:|---:|---:|---:|
| 128 | 22 | 13 | 14 | 14 | 18 | 4 |
| 512 | 79 | 51 | 55 | 47 | 71 | 8 |
| 2048 | 281 | 139 | 175 | 156 | 221 | 60 |
| 8192 | 1012 | 371 | 535 | 603 | 763 | 249 |
| 32768 | 3856 | 1235 | 1843 | 2079 | 2790 | 1066 |

These are relaxed integer fibers, not class-group census values. The square-leading residue core still contributes about 27.6% at the largest window; the finite shares prove no asymptotic claim.

A separate scan of the exact balanced-prime subfamily from CL-TENSOR-07 compares (6) against independent CRT enumeration at every prime pair and t. Across four windows, 605,790 instances match (including zero counts). All eight successful fibers occur at X=2^26, with opposite signs. The horizontal column is a floating display of 4|I|/u^2 summed over these instances; all counts and cutoffs are exact integers.

| X | t values | prime pairs | raw | horizontal |
|---:|---:|---:|---:|---:|
| 2^16 | 1 | 28 | 0 | 0.052696 |
| 2^20 | 2 | 703 | 0 | 0.393284 |
| 2^24 | 4 | 16,290 | 0 | 2.110967 |
| 2^26 | 7 | 77,028 | 8 | 6.377732 |

The last row has positive raw-minus-horizontal discrepancy on this narrow subfamily, in contrast with the negative finite aggregate residuals in the earlier, much wider windows. No extrapolation or p-value is appropriate. It rules out asserting a universal nonpositive discrepancy on every such subwindow. The count is still far below the adversarial coupling scale, and the proven separation is analytic rather than inferred from the small data.

## 7. Reproducibility and next target

Run `sha256sum -c SHA256SUMS`, `python study.py -v`, and `python study.py --receipt > replay.json`; compare to `receipt.json`. Counts and cutoffs must match exactly; the horizontal diagnostics may be compared at relative/absolute tolerance 1e-8 on another platform. Default scans use the five windows and four targeted windows above. `parent.py` is the byte-identical CL-TENSOR-05 source, also included in CL-TENSOR-07, pinned by SHA-256. No GPU or third-party package is needed. The archive contains the exact sources, report, receipt and manifest. The mathematical statements are written proofs; no Lean certification, manuscript-level audit, or claim to supersede known full class-group bounds. The upstream DeepMind comparison remains blocked from previous campaigns; this turn develops the independent arithmetic route. For context see Heath-Brown and Pierce, *Averages and moments associated to class numbers of imaginary quadratic fields*, Compositio Math. 153 (2017), doi:10.1112/S0010437X1700728X, and the pinned DeepMind release at https://github.com/google-deepmind/superhuman/blob/40c1a885f5c9a8fee7fd857fce1d661ceb8210d9/cohen_lenstra/README.md.

Next gate: for the balanced square-leading sector, prove an unconditional O(X) bound for (6) while retaining the product window and ordering, or for the equivalent cofactor representation count. A candidate tool is an incomplete inverse-square/seventh-power sum, averaged over both primes and t. A positive envelope based only on separate marginal occupancies is insufficient. Any result must be explicit about the square-leading restriction, the remaining both-large sector, and the much wider nonsquare-leading problem.
