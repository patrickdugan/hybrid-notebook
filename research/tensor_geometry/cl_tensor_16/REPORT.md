# CL-TENSOR-16: integral cubic jets and bounded-complexity projective charts

Status: **CUBIC_JET_EQUIVALENCE / BOUNDED_HEIGHT_CHARTS_LINEAR / SPLIT_PRIME_EXCLUSION / GENERIC_MATCH_OPEN**.
Parent: CL-TENSOR-15 `cec488a8bc1f1c3f503ac978061b97b7eeef8873`. This is independent written-proof work on the balanced, unit-cofactor, square-leading 7-torsion sector. The special projective maps of CL-14/15 now admit a binary-cubic presentation with an exact discriminant scaling law. We bound a new chart family, including well-rounded charts, and extend the short prime-lattice theorem to arbitrary contents. The generic arithmetic matching problem, the full bounded 7-torsion average, Lean certification, and the upstream DeepMind manuscript audit remain open. No priority or independent peer-review claim is made.

## 1. Domain and exact physical representative

Use the CL-13/15 domain: T=X^(1/4), t~T, D=t^3, q=D^2, Q=t^7. The prime variables r,s are distinct primes of size comparable to t^(5/2), the coefficients a,b are positive and comparable to t^2, gcd(abrs,t)=1, X<=ab<2X, each term below 4Q, and 3Q<a r^2+b s^2<5Q. The lower count N6(t) imposes D^2|a r^2+b s^2; full witnesses have sum 4Q. We allow swapped orientations for upper counts. Let x=r/s mod D be a unit. The prime and coefficient lattices have determinant D and bases P=((u,v),(w,z)) and C respectively:

    L_x={(r,s): r=x s mod D},   C_x={(a,b): b=-x^2 a mod D}.

Both coordinate projections of L_x are onto Z, so gcd(v,z)=gcd(u,w)=1. The integral digit coordinates are (J,s), (a,L), where r=x s+D J and b=-x^2 a+D L. The lower congruence is Ls+2axJ=0 mod D. On the unit chart its projective map in digit coordinates is represented by (J,s)->(s,-2xJ). In physical coordinates this is the integer linear map

    T0 = [[0,1],[-2x,x^2]],

since T0(x s+D J,s)=(s,-x^2 s-2x D J). Thus the coordinate matrix M0=C^(-1) T0 P is integral and represents the actual projective correspondence. This map is invertible mod D for odd t. At even t it has the same two-to-one degeneracy as CL-14. We consider a nonzero integral matrix R with R=lambda M0 mod D for some scalar lambda mod D. A *unit scalar lift* has gcd(lambda,D)=1; the upper counts below sometimes allow nonunit lifts as well. The physical matrix A=C R P^(-1) is integral, since R-lambda M0=D H implies A-lambda T0=+/- C H adj(P). Conversely, the following theorem precisely characterizes all such matrices. The symbol A in this section denotes the physical matrix, not the cofactor a.

## 2. The cubic jet theorem

Write A=[[f0,f1],[f2,f3]], and associate the homogeneous binary cubic

    F(U,V)=f0 U^3+f1 U^2 V+f2 U V^2+f3 V^3.

**Theorem A.** An integral physical matrix A yields an integral R=C^(-1)AP with R=lambda M0 mod D for some scalar lambda if and only if

    F(x,1)=0 mod D^2,  F_U(x,1)=0 mod D.                 (1)

Here lambda=f0 x+f1 mod D and det(A)=2x lambda^2 mod D. This is an equivalence of integer lattices, for every t>=2, including even and composite t. To prove it, express A in the integral digit coordinates:

    a = f0 D J + (f0 x+f1)s,
    L = (f2+x^2 f0) J + F(x,1)s/D.

Thus the output is integral for all J,s when F(x,1) is divisible by D, and the digit matrix equals lambda [[0,1],[-2x,0]] mod D precisely when the two conditions (1) hold. Determinants give the stated determinant congruence, since the two digit changes have equal determinant D. For a unit scalar lift the determinant is nonzero over Z (D=t^3>=8); it is a unit at the odd primes dividing t, and at even t has 2-adic valuation exactly one. No assumption of independent random projective matrices is used.

### Normalized cubic and exact lattice index

Expanding in the canonical prime coordinates gives

    F(D J+x s,s)=D^3 f0 J^3+D^2(3f0 x+f1) J^2 s
                 +D F_U(x,1) J s^2+F(x,1)s^3.

Hence (1) is precisely coefficientwise divisibility by D^2 after substitution by a prime-lattice basis. In any integral basis P, define

    G(m,n)=F(P(m,n))/D^2.                              (2)

The map F->G is a bijection onto the lattice of integral cubics satisfying the single projective-root constraint

    G(z,-v)=0 mod D.                                  (3)

Indeed, if epsilon=det(P)/D, then the exact inverse is

    F(U,V)=(epsilon/D) G(z U-w V,-v U+u V).             (4)

Since u=xv and w=xz mod D, the two arguments of G on the right reduce to (z,-v)(U-xV). Therefore all the numerator coefficients are divisible by D exactly when (3) holds (the leading coefficient already tests necessity). The inverse then satisfies (1) by the canonical expansion. The jet conditions have index D^3 in the four-dimensional integer coefficient lattice, as is seen by translation U->U+xV; the normalized lattice has index D because the evaluation coefficient vector (z^3,-z^2 v,z v^2,-v^3) generates the unit ideal modulo D. This is an exact alternative to the integral symmetric-square presentation of CL-15. It reduces the constrained scalar-lift lattice to one congruence, without losing any integral saturation information.

For a binary cubic H with coefficients h0,...,h3, use the usual discriminant

    Disc(H)=h1^2 h2^2-4h0 h2^3-4h1^3 h3-27h0^2 h3^2+18h0 h1 h2 h3.

Under substitution by P the discriminant is multiplied by det(P)^6; scalar multiplication by D^2 multiplies it by D^8. The transformation rule follows by factoring over C into three linear forms and multiplying the squares of their pairwise determinants, including the zero-discriminant cases. Equation (2) gives

    Disc(F)=D^2 Disc(G).                               (5)

The multiple of D^2 is exact, not merely a p-adic necessary condition. In particular a bounded normalized cubic imposes Disc(F)/D^2 in a fixed finite set.

### Actual well-rounded maps have no very short scalar lift

Call a chart eta-well-rounded on both sides if both Euclidean Gauss minima are at least eta sqrt(D), for fixed eta>0. The Gauss conditions and the determinant D give basis lengths O_eta(sqrt(D)) and inverse entries O_eta(D^(-1/2)): use the perpendicular component D/|b1| and the projection onto b1 of length at most |b1|/2. Write ||.|| for the maximum absolute entry/coefficient. The matrix relation A=C R P^(-1) shows ||F||=||A||<<_eta||R||, and conversely ||R||<<_eta||F||. Formula (2) bounds ||G||<<_eta||F||/sqrt(D), and (4) gives the reverse inequality up to a constant. Thus

    ||R|| ~_eta sqrt(D) ||G||                         (6)

for every scalar lift. Since G is an integral nonzero cubic for R nonzero, every such R has height >=c_eta sqrt(D)=c_eta t^(3/2). The arbitrary projective matrix with entries O(sqrt(t)) in CL-14's abstract high-match example cannot represent an actual well-rounded chart, even up to a unit scalar and arbitrary integral lifting. This removes that specific low-height mechanism; it does not bound matches of higher-height maps, and it says nothing about a matrix that only fits a selected subset of the matches without representing the entire modular map.

## 3. A linear theorem on low-complexity well-rounded charts

Let B>=1. Count well-rounded charts admitting some nonzero normalized cubic G of height <=B. We allow all cubics satisfying (3), even if the associated scalar is nonunit, for upper bounds. We classify them into separable (Disc(G)!=0), repeated but nontriple (G=c L1^2 L2 with primitive independent integral linear forms), and triple (G=c L^3). These exhaust the possibilities over Q because a repeated factor in a cubic must be linear. The following bounds count the union of charts by each type; a chart may admit several cubics or types. Each witness is counted at most once within a reported union.

### From one projective root to O_eta(1) charts

For fixed G, the row pair (z,-v) is primitive in Z^2 and determines a projective point in P^1(Z/D): the CRT product of local projective lines, with equivalence by unit scalar. Any two primitive integer representatives of the same point have determinant divisible by D. Representatives of size O_eta(sqrt(D)) therefore have angles separated in the projective circle by a fixed positive constant, except for proportional pairs, which differ only by sign. There are O_eta(1) such row pairs per root. Once the primitive second row (v,z) is fixed, the solutions (u,w) to u z-w v=+/- D differ, for each sign, by integer multiples of (v,z). Its Euclidean length is >>_eta sqrt(D) because the first row has length O_eta(sqrt(D)) and the determinant is D. The first row is also bounded by O_eta(sqrt(D)), so there are O_eta(1) choices. Each resulting prime basis determines at most one x, using Bezout on v,z. Hence a fixed G gives O_eta(number of its projective roots modulo D) well-rounded charts. For each chart, coefficient vectors in the O(t^2) box have basis coordinates O_eta(sqrt(t)), so there are O_eta(t) choices. At fixed cofactor vector the unit slope mod D has at most four square-root extensions to D^2 (unique at odd local primes and at most four at 2). Each extended residue gives at most one positive primitive prime fraction of the allowed size by the determinant bound O(t^5)<D^2, for sufficiently large t. Thus O_eta(t) lower witnesses per chart. These are uniform estimates, including composite t.

### Projective roots: separable cubics

Write delta=v_ell(Disc(G)) for a prime ell, and let ell^n divide D exactly. If delta=0, the reduction has at most three projective roots, all simple and each lifts uniquely to ell^n. If delta>=1 and n<=delta, use the trivial count ell^n+ell^(n-1)<=2 ell^(2delta). If n>delta, in either affine chart translate a root to zero. The constant coefficient of the translated cubic is divisible by ell^n. In the discriminant formula every other term is divisible by the square of the linear coefficient, so its derivative valuation is <=floor(delta/2)=d. For two roots agreeing modulo ell^(d+1), the difference expansion has valuation exactly the derivative valuation plus the difference valuation (higher terms are strictly more divisible). Consequently they agree modulo ell^(n-d). Each of the ell^(d+1) initial classes contains at most ell^d roots. Counting both affine charts gives at most 2 ell^(2d+1)<=2 ell^(2delta) roots. CRT therefore gives the uniform bound

    #roots(G mod D) <= 3^omega(t) |Disc(G)|^2.          (7)

For ||G||<=B, |Disc(G)|<=54 B^4. There are O(B^4) nonzero cubics in the box. Combining the chart and witness bounds, and using 3^omega(t)<=tau_3(t), yields the aggregate estimate for separable lifts

    O_eta(B^12 T^2 log^2(2T)).                         (8)

Here the divisor summatory upper bound follows by summing ordered products. Thus the separable sector is linear for B<=T^(1/6)/log^(1/6)(2T), and is sublinear with a power margin for B<=T^(1/6-delta0), fixed delta0>0. A fixed B gives O_eta,B(T^2 log^2 T). All bounds refer to normalized height, or physical/coordinate heights up to a fixed eta-dependent factor by (6).

### Projective roots: double but nontriple cubics

Write G=c L1^2 L2, with primitive integral linear factors and nonzero determinant delta0 of their coefficient vectors. At a good prime ell not dividing c delta0, the two roots are distinct, and their projective lift counts modulo ell^n are ell^floor(n/2) and one. At any bad prime write A0=v_ell(c), B0=v_ell(delta0). A primitive projective vector has min(v_ell(L1),v_ell(L2))<=B0 by the inverse linear matrix identity. The divisibility condition 2v_ell(L1)+v_ell(L2)>=n-A0 implies either v_ell(L1)>=ceil((n-A0-B0)/2), or v_ell(L2)>=n-A0-2B0. A primitive linear form congruence of exponent k>0 selects exactly ell^(n-k) projective points, and for nonpositive k use the full count. These two cases give at most 4 ell^(floor(n/2)+A0+2B0) points. Thus the global root count is O(4^omega(t) t^(3/2) |c| |delta0|^2). For a fixed G the factor 4 may be replaced by 2 at every good prime, giving O_G(2^omega(t)t^(3/2)).

If the factor heights are h1,h2, then |c| h1^2 h2 <=4B. One elementary proof uses the mean of log|L(e^{i theta},1)|, which equals the log of the maximum of the two linear coefficients (by the elementary linear-factor Mahler measure identity, also valid for a constant factor on this affine circle). Apply it to the product and bound |G(e^{i theta},1)| by 4B. Alternatively compactness of normalized real linear factors gives the same bound up to an absolute constant. Since |delta0|<=2h1 h2, we have |c| |delta0|^2=O(B^2). There are O(B^2) double-nontriple cubics of height <=B: for each positive height h the number of linear forms is O(h); sum O(h1 h2 B/(h1^2 h2)) over h1<=2 sqrt(B), h2<=4B/h1^2. The result is O(B^2 sum_h1 h1^-3). The aggregate lower-witness bound is consequently

    O_eta(B^4 T^(7/2) log^3(2T)).                     (9)

This uses 4^omega(t)<=tau_4(t). In particular B<=T^(1/8)/log^(3/4)(2T) is linear; fixed B gives the sharper O_eta,B(T^(7/2) log T), sublinear. The proof works regardless of parity and factorization of t.

### Triple cubics and the bounded-height union

For fixed G=c L^3, at primes not dividing c the projective roots modulo ell^(3e) are exactly the ell^(2e) lifts of the unique linear root modulo ell^e. Primes dividing c change the bound only by constants depending on c: for n=3e and n>v_ell(c), the count is ell^(2e+floor(v_ell(c)/3)), and for n<=v_ell(c) the trivial count is at most twice this bound. Thus #roots=O_G(t^2), uniformly over t, with no divisor logarithm. For fixed B there are finitely many such cubics. Their lower count is O_eta,B(T^4). Together (8), (9), and the triple bound give **O_eta,B(X) on the whole bounded normalized-height chart family**, including genuinely well-rounded charts and including even/composite t. No generic height bound on actual matching charts is asserted.

At even t there is a further exact restriction: a triple G cannot correspond to a unit scalar lift. By (2), F is also a triple, F=c(v0 U-u0 V)^3 with primitive linear factor. If lambda is a unit modulo 2, c is odd and the root x mod 2 forces u0,v0 odd and v0 x=u0 mod 2. But lambda=c v0^2(v0 x-3u0)=0 mod 2, a contradiction. For odd t this exclusion is false, as confirmed by the census.

## 4. A larger prime-t split-cubic exclusion

For sufficiently large prime t, a well-rounded prime lattice cannot admit a nontriple split normalized cubic G of height B<=c_eta t, for a sufficiently small positive constant c_eta. Here split means all its factors are rational linear factors, including a possible repeated factor. To see this, write G=c times a product of three primitive linear forms. As above, |c| times their height product is <=4B; in particular distinct factor determinants and c have absolute value O(B). Choosing c_eta small makes t coprime to them. Thus at a projective root modulo t^3 exactly one distinct factor vanishes modulo t. If it is simple its value at (z,-v) is divisible by t^3, yet has magnitude O_eta(B t^(3/2))<t^3 for large t. If it is double its value is divisible by t^2; its height is O(sqrt(B)), giving magnitude O_eta(sqrt(B)t^(3/2))<t^2 for c_eta small. Either way the linear value is exactly zero. Primitivity of (z,-v) forces it to be the primitive perpendicular of that factor, of length O(B); this contradicts the required second-row length >>_eta t^(3/2). Hence the split nontriple sector is empty in this height range. This is a further arithmetic condition on normalized cubics, not a statement about arbitrary matrices or about all reducible cubics (a linear factor times an irreducible quadratic is not fully split). The triple case, whose local root need only vanish modulo t, is intentionally excluded from this theorem.

For perspective, at large prime t and sufficiently small fixed eta, a positive proportion of all unit charts have both minima >=eta sqrt(D). If a shortest vector is smaller, its content e divides D and, at prime t, is 1 or t for large t. The primitive vectors of sup norm <=eta sqrt(D) number <=(2 eta sqrt(D)+1)^2, each determines one prime chart or at most two coefficient charts. The e=t vectors after stripping have norm <=eta sqrt(t), each specifies at most t lifts on the prime side or 2t on the coefficient side. Hence the exceptional union costs at most 12 eta^2 D+O(t^2), which is <D/2 for small eta and large t. The bounded-G theorem gives only O_eta,B(t^2) charts per such prime t, so fixed normalized height covers a vanishing fraction of all well-rounded charts. This is a chart-parameter statement, not a claim about the distribution of actual witnesses. Also, a simple pigeonhole on the index-D lattice (3) gives some nonzero G of height O(D^(1/4))=O(t^(3/4)) in every chart; it need not have unit scalar. The growing-height theorems above are below that generic scale. These observations delineate the remaining problem rather than imply a bound for it.

## 5. Log-free short prime-lattice theorem including all contents

The new cubic arguments complement a simpler extension of CL-14. Uniformly for 1<=L<=T, the number of lower witnesses across t~T whose prime lattice contains any nonzero vector of sup norm <=L is O(T^2 L^2). This includes nonprimitive minima and uses no quadratic character sum. Choose a shortest sup-norm vector e(u,v) with gcd(u,v)=1, e|D by minimality. After a possible sign and coordinate swap, v>0, |u|<=v, and both coordinates are nonzero units mod d=D/e, since d>1 for large T. On a dyadic height block H<=v<2H with H<=L/e, the condition r/s=u/v mod d implies that ell=(a u^2+b v^2)/d is a positive integer <=C T^2 H^2/d. For fixed u,v,ell the congruence a u^2=d ell mod v^2 determines a in a single residue class, giving O(1+T^2/H^2) choices, and b is then fixed. The full unit square root r/s mod D^2 extending u/v mod d has at most four choices at 2, a unique extension at each odd prime retained in d, and at most two choices at each lost prime of t. The latter primes all divide e. Each full root gives at most one prime pair by the determinant bound O(T^5)<D^2. Summing the O(H^2) representatives gives, per t,e,H,

    O(2^omega(e) (T^2 H^4+T^4 H^2)/d).

Sum dyadically up to L/e<=T; since d~T^3/e, this is O(2^omega(e) T L^2/e). The admissible t are multiples of j3(e)=prod_ell ell^ceil(v_ell(e)/3), at most O(T/j3(e)) with zero when j3(e) exceeds the upper t endpoint. The series sum_e 2^omega(e)/(e j3(e)) converges by j3(e)>=e^(1/3) and the elementary divisor bound. Summing proves O(T^2 L^2) with no logarithm, as claimed. At L~T it is linear; for L=T^(1-delta0) it is O(X^(1-delta0/2)). The earlier CL-14 primitive-only short-vector theorem may be stronger on very short primitive representatives. The present theorem covers all contents in one region, and the full witnesses inherit it.

## 6. Exact finite verification

The standard-library Python study tests the cubic correspondence using 3,865 explicit jet constructions and invalid constant/derivative perturbations, 15,320 inverse and projective-root cases, 413 independent small-modulus projective-root counts by primitive-pair enumeration, and 9,825 sup-norm short-vector comparisons. Four unit groups passed. Discriminants, coefficients, lattice coordinates, roots, CRT projective keys, and scalar congruences are checked as exact integers.

The full six-chart census checks all 125,070 unit charts at t=11,17,23,31,42,60. Of these, 72,008 have both Euclidean minima >=sqrt(D)/2. On those charts the program exhausts the 312 nonzero cubics of normalized height <=2 up to sign; it accepts a scalar lift only after the full inverse/jet/discriminant/coordinate-map checks. Local projective root counts for the observed forms are independently computed by brute affine-chart enumeration (40,664 roots in total, with multiplicity across forms and t). The maximum observed charts per form/root is eight. `Separable` includes irreducible cubics and linear-times-quadratic forms. The columns below count charts with at least one unit scalar lift of each type; overlaps are allowed in the definition. No chart in this sample has a double-nontriple unit lift. The fully split separable unit lifts occur only at composite t.

| t | unit charts | both well rounded | normalized unit height <=1 | <=2 | separable | triple |
|---:|---:|---:|---:|---:|---:|---:|
|11|1210|704|144|216|80|136|
|17|4624|2740|352|408|64|344|
|23|11638|6740|600|704|108|596|
|31|28830|16776|1124|1216|104|1112|
|42|21168|12164|4|12|12|0|
|60|57600|32884|0|8|8|0|

Totals: 2,564 well-rounded charts with a unit lift of height <=2, including 2,188 triple and 376 separable; 248 irreducible, 108 linear-times-quadratic and 20 fully split separable charts. There are 3,368 charts with any nonzero lift of that height allowing nonunit scalars. The even-t triple unit exclusion is checked on every qualifying lift. These are chart censuses, not lower-witness counts.

The separate arithmetic audit authenticates all 7,607 cached lower tuples and 59 full tuples using the pinned CL-13/14 hashes. Every tuple receives the jet/normalized-cubic identity using T0, including the exact scalar lift and discriminant; every bounded lift found additionally satisfies the actual matching congruence. All short-prime predicates are evaluated by exact enumeration of the sup-norm box, with no primitivity assumption. The following `old` count is the selected CL-15 union (primitive short prime Gauss minimum, short coefficient Gauss minimum, or reduced content-ratio denominator <=4 on either side). The new union adds any prime vector of sup norm <=t and the well-rounded unit-lift sector of normalized height <=2.

| X | lower | short prime any | bounded unit | old | combined |
|---:|---:|---:|---:|---:|---:|
|2^24|37|2|0|4|4|
|2^26|150|10|1|25|27|
|2^28|485|4|4|29|31|
|2^30|1710|14|4|76|80|
|2^32|5225|31|5|187|196|

Both smaller cuts are empty. All 14 arithmetic bounded unit lifts in these windows are triple; none is a full witness. The exact short-prime predicate adds ten witnesses beyond the old union, and the total new union adds 17, giving 338 covered lower witnesses and the same eight covered full witnesses. These restricted families do not dominate the arithmetic sample. The asymptotic theorem allows every fixed normalized height; the finite test only uses height <=2. No distribution or limiting sign follows from these data.

## 7. Reproduction and next gate

The directory includes `study.py`, `receipt.json`, `parent.py`, `parent_expected.json`, and the complete compressed authenticated lower-witness cache. The three parent files are byte-identical from CL-15. Run:

    sha256sum -c SHA256SUMS
    python study.py -v
    python study.py --receipt > replay.json
    cmp receipt.json replay.json

Python 3.10+ standard library only, no random samples or GPU. The default replay audits the authenticated parent cache; it does not rerun the 178,926,732 parent prime-pair instances. For full regeneration use the pinned CL-14/13 reconstruction path. The incomplete independent largest lower-carry reference replay from CL-13 remains an inherited limitation. Lean/Lake are unavailable; the upstream DeepMind manuscript and formal archives have not been independently verified. The written bounds are separate from the finite checks.

Next target: use the normalized cubic jet lattice (3) at growing height, and the relation between its unit scalar lifts and the primitive prime/cofactor matching vectors. The low-height arbitrary-map example has been excluded on actual well-rounded charts, and the entire bounded-normalized-height family is linear. But generic charts can have higher minimal lift height, and a generic matching need not imply a bounded cubic. The essential acceptance gate remains sum_(t~T) N6(t)=O(T^4), or a weaker signed full-equation estimate sufficient for N7. The broader nonsquare-leading arithmetic and full bounded 7-torsion average remain open.
