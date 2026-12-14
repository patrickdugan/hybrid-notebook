# CL-TENSOR-17: discriminant-weighted projective roots and exact alignment lattices

Status: **SEPARABLE_HEIGHT_RANGE_EXTENDED / EXACT_ALIGNMENT_DIVISOR_BOUND / ALIGNMENT_LATTICE_CERTIFIED / GENERIC_MATCH_OPEN**.
Parent: CL-TENSOR-16, `95b40c1f5753af189b1cb8aae39022563f70e914`. All estimates concern the same balanced unit-cofactor square-leading sector and the well-rounded charts defined there. These are written proofs, not Lean certification or peer review. No full 7-torsion bound, general balanced-sector bound, or upstream verification is claimed.

## 1. A discriminant-sensitive projective root bound

Let G be a nonzero separable integral binary cubic, Delta=Disc(G) nonzero. At a prime p write c=min_i v_p(g_i) and delta=v_p(Delta)-4c. The primitive local form G_0=p^(-c)G has discriminant valuation delta>=0. Let rho(G,p^n) count roots in P^1(Z/p^n). If n<=c, every point is a root and rho=p^n+p^(n-1). Otherwise put m=n-c. Then

    rho(G,p^n) <= 3 p^[c+min(m-ceil(m/3), floor(delta/2))].       (1)

Proof: work in a finite p-adic splitting field of G_0, with valuation normalized by v(p)=1. Factor G_0 as a unit scalar times three normalized linear forms L_i, each with integral coefficients and at least one unit coefficient. This follows from the multiplicativity of the Gauss norm: the product of nonzero reductions over the residue field is nonzero. The discriminant formula gives delta=2 sum_(i<j) v(det(L_i,L_j)), where a linear form is represented by its coefficient row. For a primitive Z_p pair z representing a root mod p^m, all valuations v_i=v(L_i(z)) are nonnegative and their sum is >=m. Choose i maximizing v_i. Complete z to a unimodular basis over Z_p. In this basis the determinant of L_i,L_j has valuation at least min(v_i,v_j)=v_j, since their second entries are integral. Thus sum_(j!=i) v_j<=delta/2. It follows that v_i>=gamma=max(m/3,m-delta/2)>0. This also holds if one factor vanishes exactly. Any two primitive lifts assigned to the same i have determinant valuation >=gamma: complete the normalized row L_i to an invertible integral matrix over the splitting field, then compute their determinant in those coordinates. Since the determinant is a rational p-adic integer, it is divisible by p^ceil(gamma). The points are therefore all in a single projective residue class mod p^ceil(gamma); that class has p^(m-ceil(gamma)) lifts to modulus p^m. Sum over i. The reduction map from modulus p^n to p^m has fibers of size p^c, proving (1). This argument includes 2, 3, imprimitive cubics and the point at infinity. It improves CL-16's bound by exploiting both the degree and the discriminant, rather than bounding derivatives one affine residue class at a time.

## 2. Averaging before counting forms

For each bad prime p|Delta, put d=v_p(Delta). From (1), the local weighted sum obeys

    1+sum_(e>=1) rho(G,p^(3e))/p^e <= C p^(d/4).                 (2)

Indeed for 3e<=c the summands are at most 2 p^(2e). For 3e>c they are at most 3 p^min(e+c/3,c+delta/2-e). The second exponent is a piecewise linear tent with slopes +1,-1, maximum 2c/3+delta/4<=d/4. Sum the increasing and decreasing geometric series, uniformly in p>=2. The first range also sums to O(p^(2c/3)). At good primes rho<=3 for all powers. By CRT, decompose t=b m with b supported on primes of Delta and m coprime to Delta; sum the good contribution using 3^omega(m)<=tau_3(m) and sum_(m<=Y) tau_3(m)<<Y log^2(2Y). Extending the sum over b gives

    sum_(t~T) rho(G,t^3) <<_epsilon T log^2(2T) |Delta|^(1/4+epsilon). (3)

Here C^omega(Delta)<<_epsilon |Delta|^epsilon by the divisor bound. Constants also depend on the fixed t-band. For prime t alone and ||G||_infty<=c_0 T with sufficiently small c_0 depending on the band, |Delta|<t^4. Since G is separable, at most O(1) primes in that band divide Delta, and d<=3 at each. At bad primes in the band c=0 and (1) gives rho<=3t; the other primes cost at most 3 each. Consequently sum over prime t in the band is O(T) per form, including bad primes. This last bound also applies at height O(T^(3/4)) for sufficiently large T.

CL-16's chart reconstruction gives O_eta(1) well-rounded charts per projective root, and at most O_eta(T) lower witnesses per chart (a cofactor vector gives at most four extensions and each extended slope recovers at most one primitive prime fraction). There are O(B^4) cubics of height <=B and |Delta|<=54B^4. Therefore the total lower count in charts admitting a separable normalized cubic at height <=B, allowing nonunit lifts, is

    O_(eta,epsilon)(B^(5+epsilon) T^2 log^2(2T))                  (4)

where epsilon has been rescaled. This is linear O(T^4) for B<=T^(2/5-delta_0), any fixed delta_0>0 in that range, by absorbing the logarithm and epsilon into the power margin. Over prime t only the bound is O_eta(B^4 T^2) when B<=c_0 T; hence the linear range B<=T^(1/2) there. These improve the CL-16 B^12 T^2 log^2 T separable estimate and its T^(1/6) height range. They do not apply to triple or double cubics, which retain the earlier restricted bounds; nor do they assert a separable lift of the required height in a generic chart.

## 3. Exact-alignment multiplicity: a divisor theorem using the actual match

Retain CL-16 notation. Write D=t^3; P,C are the two Gauss bases, with both minima >=eta sqrt(D). In lattice coordinates let p=P^(-1)(r,s) be the primitive prime vector and c=C^(-1)(a,b)/h be the primitive cofactor vector, where h=gcd(a,b). Both p and c are primitive over Z, h is a unit mod D, ||p||=O_eta(t), ||c||=O_eta(sqrt(t)/h). Let R be an integral scalar lift of the actual projective correspondence with unit scalar mod D, associated to a normalized cubic G. On a lower witness the determinant det(c,Rp) is divisible by D. Say the witness is exactly aligned with R if the determinant is zero over Z. This is a stricter condition than the actual lower-congruence gate.

**Theorem A.** Fix such a chart and a nonzero unit scalar lift R of polynomially bounded height. The number of primitive matched pairs (p,c) with exact alignment in the above boxes is O_eta(tau(|det R_prim|)), where R_prim=R/gcd(entries(R)). The number of actual lower tuples with h<=H is O_eta(H tau(|det R_prim|)); for full tuples one can take H=4. In particular the primitive-pair bound is O_(eta,epsilon)(T^epsilon) for fixed polynomial height bounds.

Proof: the content of R is coprime to D because M0 is nonzero mod every prime dividing D (in digit coordinates it has an entry 1) and the scalar is a unit. After stripping content R_prim is still a unit scalar lift, nonsingular since det R=2x lambda^2 mod D; for even D>=8 that congruence has 2-adic valuation one. By CL-16's integral cubic correspondence and norm equivalence its height is >=c_eta sqrt(D). Write S=R_prim. For a primitive p with exact alignment, S p=j c up to sign, where j=gcd(S p) is positive and divides |det S| (apply the integer adjugate to S p and use gcd(p)=1). Moreover the lattice {v: S v=0 mod j} has index j, because the Smith invariants of the primitive nonsingular matrix S are 1, |det S| and j divides the latter. Thus distinct nonproportional p,p' in this lattice have determinant of absolute value at least j.

Fix j. Choose a row of S of norm comparable to ||S||; every candidate p lies in a rectangle with side lengths O_eta(t) along the perpendicular to that row and O_eta(j sqrt(t)/||S||) in the row direction. This is because ||S p||=j||c||<=O_eta(j sqrt(t)). The product of the two side lengths is O_eta(j) by the height lower bound. Rescale those axes to a bounded square. The determinant between any two nonproportional scaled vectors is now bounded below by a positive constant depending only on eta. Their projective angles are separated by a positive constant (use sin(theta)<=theta and bounded norms); hence O_eta(1) primitive p up to sign, since primitive proportional integer vectors differ only by sign. Each p fixes c up to sign, with physical positivity choosing the sign. There are tau(|det S|) choices of j. Each primitive pair has at most H positive scaling choices h. For a full witness h divides 4t^7 and is coprime to t, so h|4. The elementary divisor bound proves the final estimate. This argument uses an actual lift and an actual integer alignment; it is not a bound for nonzero determinant multiples of D.

Combining A with (3) gives, for separable unit scalar lifts of normalized height <=B<=T^C (fixed C) and h<=H, an aggregate exactly-aligned bound

    O_(eta,epsilon,C)(H B^5 T^(1+epsilon)).                      (5)

The proof sums over G and its projective roots, with O_eta(1) charts per root, applies A to the fixed R determined by G and the chart, and absorbs all logarithms and B^epsilon into T^epsilon. On prime t alone (when B<=c_0 T) it improves to

    O_(eta,epsilon)(H B^4 T^(1+epsilon)).                        (6)

Thus with bounded h the linear ranges are B<=T^(3/5-delta_0) over all t and B<=T^(3/4-delta_0) over prime t. With all possible h=O_eta(sqrt(T)) (since the primitive cofactor coordinate is a nonzero integer vector), the ranges are T^(1/2-delta_0) and T^(5/8-delta_0) respectively. These are genuine match-sensitive bounds; in the prime-t bounded-content case the height exponent approaches the generic pigeonhole scale 3/4. They concern only *exactly aligned separable unit lifts*. It would be invalid to apply them to a match that merely satisfies the modular equation, even if the chart admits many short unit lifts.

## 4. The exact-alignment lattice and its obstruction to generic transfer

For an actual primitive pair (p,c), write Lambda={G integral: G(z,-v)=0 mod D}, the normalized cubic lattice of index D from CL-16. Define the real linear functional

    ell(G)=det(c,R(G)p)/D.

The map G->R(G) is an invertible linear map on real four-dimensional spaces; on Lambda it gives the integral scalar-lift lattice. Since the pair is an actual match, ell is integer valued on Lambda. It is onto Z: all R=D H with H arbitrary integer matrices belong to the scalar-lift lattice, and ell(D H)=det(c,H p) runs through Z by the Bezout identities for primitive p,c. The exact alignment sublattice K=Lambda intersect ker(ell) has rank three and exact Euclidean covolume in its span

    det_3 K = D ||ell||_2.                                      (7)

Indeed a basis of K extended by one Lambda vector of ell-value 1 is a basis of Lambda; the latter vector has perpendicular height 1/||ell||_2 above the kernel. Furthermore the scalar map K -> Z/D is onto: start with any scalar lift R, then subtract D H to cancel its integral ell without changing the scalar. This proves existence of a unit exact-alignment lift, without a useful bound on its height. The norm equivalence for real G and R in well-rounded charts gives ||ell||_2 comparable (eta-dependent constants) to ||c|| ||p||/sqrt(D), which is comparable to 1/h since the physical prime and cofactor bands have lower as well as upper size bounds. Hence det_3 K is of order D/h. Minkowski's convex body theorem gives some nonzero G in K of height O_eta(t/h^(1/3)). The shortest vector need not be separable or have unit scalar. Even the generic rank-three covolume scale for bounded h is t, larger than t^(3/4). This precisely identifies why simply imposing exact alignment on the usual cubic pigeonhole argument loses a power. There is no implication that an arithmetic witness has an exactly aligned unit lift below the height cutoffs in (5) or (6).

## 5. Exact numerical results

The code is standard-library Python. It implements exact integer basis reduction to construct Lambda and K, rational Gram-Schmidt/LLL and complete ellipsoid enumeration followed by a sup-norm cutoff. For each authenticated lower witness with both Euclidean minima >=sqrt(D)/2, it exhausts the nonzero normalized cubics up to sign at height H0=ceil(t^(3/4)) in Lambda, retaining unit scalars. It independently enumerates the exact alignment lattice through height t, checks the determinant-covolume identity and surjectivity of the scalar map, checks the divisor certificate for each unit exact lift, and compares the two enumerations on the smaller box. This is exhaustive for the stated finite boxes, not a minimum search beyond them. All 7,607 parent tuples are hash authenticated; 4,372 lie in the audited well-rounded region, including 33 full tuples.

| X | lower | well-rounded | generic-scale unit lift | generic-scale exact alignment | exact alignment at height t |
|---:|---:|---:|---:|---:|---:|
|2^24|37|22|21|1|9|
|2^26|150|70|66|3|22|
|2^28|485|298|286|10|85|
|2^30|1710|1007|947|28|352|
|2^32|5225|2975|2835|54|937|
|total|7607|4372|4155|96|1405|

Of the 96 with a generic-scale exactly aligned unit lift, 95 have a separable one; at height t the analogous number is 1395 of 1405. Among 33 well-rounded full witnesses, 30 admit a generic-scale unit lift, none admits exact alignment with such a lift, and 9 admit exact alignment with a separable unit lift at height t. These counts refute the naive finite assertion that existence of a generic-scale unit lift implies exact alignment at that scale. They do not refute an asymptotic estimate, and are not density extrapolations. The separable-root control covers 280 forms of height <=2 up to sign, 5,880 prime-power comparisons (including 150 imprimitive comparisons), 2,048,200 projective points and 346 bad-prime/form local weight checks. Every exact count satisfies (1); the bound is attained in the finite sample. All four unit groups pass, including independent brute-box lattice enumeration, small-modulus exact-alignment kernel comparisons and the primitive determinant-divisor tests. An initial list-versus-tuple harness comparison in the reused inverse map was fixed; no theorem identity was changed.

## 6. Replay and scope

`jet_parent.py`, `parent.py`, `parent_expected.json`, and `lower_witnesses.json.gz` are byte-identical copies of the pinned CL-16 source and inherited cache. Run `sha256sum -c SHA256SUMS` and `python study.py -v`. A full replay is `python study.py --receipt > replay.json; cmp receipt.json replay.json`. The monolithic command exceeded this runtime's command limit; all constituent scans completed. To use shorter commands, run `python study.py --receipt 16 20 24`, `python study.py --receipt 26 28`, `python study.py --receipt 30`, and two largest-window shards `python study.py --shard 32 182 189 > a.json` and `python study.py --shard 32 190 198 > b.json`. `python study.py --merge 32 a.json b.json` reconstructs the largest row, validating complete disjoint coverage and hashes. The two-shard result also matches the complete largest-window profile output. Each smaller receipt's root_experiment and window rows should be compared to their corresponding entries in receipt.json. No GPU or randomness. Default replay does not regenerate the 178,926,732 parent prime-pair instances. The prior incomplete independent large lower-carry reference remains a limitation; Lean and upstream manuscript/archives remain unverified.

Next: the exact determinant ell(G) has magnitude O_eta(||G||/h) for every actual matching pair, but generally is nonzero. Extend the divisor argument to nonzero defects, or exploit correlated restrictions on these bounded integer values across several independent short cubics. A proof of the missing saving must handle the 4276 of 4372 well-rounded lower witnesses without generic-scale exact alignment; the generic balanced bound sum_(t~T) N6(t)=O(T^4) and full 7-torsion average remain open.
