# CL-TENSOR-10: coefficient-modulus conductor descent and the ambiguous half-ideal

Status: **COEFFICIENT_PROJECTION_LINEAR / LOW_CONDUCTOR_LINEAR / HALF_IDEAL_EXACT / TOP_DIGIT_OPEN**.
Parent: CL-TENSOR-09, `972df42a312f528c5860e80bb7468133a5f830a6`. This is a written-proof continuation of the balanced square-leading 7-torsion model, plus an exact descent on genuine square-leading classes. The new modulus is the seventh power of the ideal-root norm, rather than the square of the large fiber denominator. No full balanced-sector or full class-group average bound is claimed. No Lean certification, priority claim, or independent verification of the DeepMind proof is claimed.

## 1. Change the modulus: t^7 instead of r^2 s^2

Retain the exact CL-07/09 balanced-prime band. For a dyadic discriminant scale X, put T=X^(1/4); take t with sqrt(X)/2 <= t^2 <= 3 sqrt(X)/5 and distinct odd primes r,s in [X^(5/8)/5,X^(5/8)/4], coprime to 70t. Put Q=t^7. The target equation is

    alpha r^2 + beta s^2 = 4Q,
    X <= alpha beta < 2X,    alpha r^2 <= beta s^2.

Every genuine fundamental-discriminant witness here has gcd(alpha beta,t)=1. Indeed a=t^2 is unramified, and d=alpha beta. We will retain this unit condition even for the relaxed model. Nonunit relaxed witnesses from CL-09 need not be counted to bound the genuine sector. All variables are positive.

Define the fixed integer candidate set W_t by the same band, product, order and unit conditions, and by

    alpha r^2 < 4Q,    beta s^2 < 4Q,
    3Q < alpha r^2 + beta s^2 < 5Q.

These inequalities retain every target witness and ensure alpha,beta=O(t^2). The lower bounds alpha,beta >> t^2 follow from the product window. The sum window forces a congruence modulo Q to be exactly the desired integer equation. This use of Q rather than 4Q also includes even discriminants and even t whenever they are eligible; no division by 2 in the unit group is required.

For d|Q let N_d(t) count tuples in W_t with alpha r^2+beta s^2=0 mod d (d=1 is unrestricted). For a multiplicative character chi of (Z/Q)^*, let its conductor c be the least divisor of Q through which it factors. The projection of the signed character expansion onto conductors dividing d is exactly

    P_d(t) = (1/phi(Q)) sum_{chi factors through d} sum_{W_t}
                chi(-alpha r^2 (beta s^2)^(-1))
           = (phi(d)/phi(Q)) N_d(t).                   (1)

The reduction of unit groups is surjective for each divisor d. Orthogonality on the quotient gives (1), including d=1. In particular P_d is nonnegative and P_Q=N_Q is the exact unit-filtered target. Define the exact conductor contributions Delta_c=sum_{d|c} mu(c/d) P_d, by Mobius inversion. This is an identity on W_t with all its product and order filters retained. These are multiplicative characters of the coefficient modulus, distinct from the additive Fourier strata of CL-05/06.

## 2. Farey separation yields a linear projection on the entire t^6 modulus

**Theorem A.** Uniformly for d|t^7, in this balanced band,

    N_d(t) << t^4 (1+t^5/d).                            (2)

Consequently P_{t^6}(t) << t^3 and sum_t P_{t^6}(t) << X, including composite t.

Proof. Fix eligible alpha,beta. For a solution set x=r s^(-1) mod d; it must satisfy alpha x^2=-beta mod d. Denote the number of unit roots by R_d(alpha,beta). For each root, distinct pairs (r,s) are primitive (distinct primes) and hence distinct positive reduced fractions r/s. Any two have nonzero determinant divisible by d, so their fractions differ by at least d/R^2, where R is the upper endpoint of the prime band, R=O(t^(5/2)). The fractions belong to the fixed interval [4/5,5/4]. There are therefore O(1+R^2/d) pairs per root. This remains true if primality is dropped while coprimality and the balanced interval are retained; it would be false for arbitrary repeated proportional pairs. The d=1 case uses the same spacing argument with the unique trivial root.

At odd primes ell|d, the unit roots lift uniquely and their number is 1+(-alpha beta/ell). The factor at 2 is at most four. Thus

    R_d(alpha,beta) <= 4 prod_{ell odd prime|d}(1+(-alpha beta/ell)).

The expression is a nonnegative majorant even when summing over ineligible beta. For fixed eligible alpha it has mean one over a full period P=prod_{ell odd prime|d}ell <= t, by CRT and the zero mean of each nontrivial quadratic character. Summing over the full interval of O(t^2) beta, including a possible incomplete period, costs O(t^2+t)=O(t^2). There are O(t^2) alpha; hence sum_{alpha,beta} R_d << t^4 uniformly in d and t. Multiply by the Farey bound. This proves (2); the actual product, orientation and sum filters only reduce N_d.

Now phi(t^6)/phi(t^7)=1/t, since their prime supports coincide. Therefore

    P_{t^6}(t) = N_{t^6}(t)/t << t^3+t^2.

There are O(T) eligible t, all comparable to T, proving the aggregate O(T^4)=O(X). No prime number theorem or incomplete character-sum bound is needed for this upper bound. All characters factoring through t^6 have been removed together, without a logarithmic loss. When t is prime this is the whole nonfull-conductor sector. For general t, only characters with a conductor exponent >6e at at least one prime ell^e||t remain outside this projection. The result does not bound their signed sum.

## 3. Absolute control of all small conductors, not only the nested projection

**Theorem B.** In the same unit-cofactor balanced domain, for

    H(t) = t^6 / log^6(2t),

we have sum_t sum_{c|t^7, c<=H(t)} |Delta_c(t)| << X. The finitely small t can be included by adjusting constants. At the unnormalized cutoff H=t^6 the same proof gives O(X log^6(2X)); Theorem A's selected projection has the better O(X) bound irrespective of that absolute envelope.

From (1),(2), the triangle inequality over the Mobius inversion gives

    sum_{c|Q,c<=H} |Delta_c|
       << (t^4/phi(Q)) sum_{c|Q,c<=H} c
          + (t^9/phi(Q)) prod_{ell^e||t}(14e+1).         (3)

For the first term use sum_{d|c} phi(d)=c. For the second use phi(d)/d<=1 and count pairs (c,d) with d|c|Q and mu(c/d)!=0: at exponent 7e there are 1+2(7e) choices. This also shows the second term is at most t^2(t/phi(t)) tau_15(t), since 14e+1<=binom(e+14,14).

The elementary average sum_{n<=Y} tau_k(n)n/phi(n) <<_k Y log^(k-1)(2Y) follows by expanding n/phi(n)=sum_{a|n}mu(a)^2/phi(a), using tau_k(am)<=tau_k(a)tau_k(m), and summing the convergent series sum_a mu(a)^2 tau_k(a)/(a phi(a)). The usual tau_k summatory upper bound follows by expanding ordered products. Thus the second term of (3), over t~T, is O(T^3 log^14(2T))=o(T^4).

For the first term put k=Q/c. Let J(k)=prod_{ell^e||k}ell^ceil(e/7), the least positive integer with k|J(k)^7. Then k|t^7 iff J(k)|t. We need the weighted denominator bound

    sum_{K<=k<2K} 1/phi(J(k)) << log^6(2K).             (4)

Use the canonical decomposition k=d1 d2^2 ... d7^7 from CL-09, with d1,...,d6 squarefree and J(k)=prod_i d_i. Since phi(ab)>=phi(a)phi(b), the weight is <=prod_i 1/phi(d_i). Dropping restrictions on the d_i enlarges the sum. For fixed d2,...,d7 the d1 interval has endpoint ratio two. The estimate sum_{L<=n<2L}1/phi(n)<<1 follows from the elementary average of n/phi(n); it also holds for positive integer n if L<1. The six other reciprocal-phi sums each cost O(log(2K)). This proves (4), and dyadic summation gives

    sum_{k>=L} 1/(k phi(J(k))) << L^(-1) log^6(2L).    (5)

Also sum_{t<=C T,J|t} t/phi(t) << T/phi(J), by t=Jm, multiplicative subadditivity of n/phi(n) in products (Jm/phi(Jm) <= (J/phi(J))(m/phi(m))), and the same elementary average. A divisor J>C T contributes nothing.

For t~T and H(t) as stated, k>=Q/H >= c T log^6(2T)=L. The sum of the first term of (3) is therefore

    << T^4 sum_{k>=L} (1/k) sum_{t<=C T,J(k)|t} t/phi(t)
    << T^5 L^(-1) log^6(2L) << T^4.

This proves B on the actual curved candidate set W_t. It removes every selected exact conductor simultaneously in absolute value. No independence of coefficient primes or of the CRT coordinates is assumed. It does not control c near t^7, where the remaining signed estimate is necessary.

## 4. Exact last-digit gate and a barrier to an absolute character bound

For d=t^6, every lower solution in W_t has a unique integer carry

    k=(alpha r^2+beta s^2)/d,      3t<k<5t.

The actual target is exactly k=4t. Writing N(t;k) for the number at that carry, Theorem A gives sum_k N(t;k)<<t^4 and the exact projection (sum_k N(t;k))/t. The outstanding gate is

    sum_{t~T} [ N(t;4t) - (sum_k N(t;k))/t ] << T^4.    (6)

Since the projection is already O(T^4), (6) is equivalent to the linear bound on the unit-filtered balanced count. Randomizing alpha -> alpha+d j with uniform j mod t while keeping the original candidate set fixed makes exactly one j successful for each lower solution: j=-k(r^2)^(-1) mod t. This gives the conditional mean P_d for every t, even or composite. It is a changed model, not a proof that the actual digit j=0 behaves uniformly.

### Continued-fraction reconstruction

For all sufficiently large t we have d>2R^2. In this range each residue root x mod d can give at most one positive primitive r/s of the prescribed size. Moreover opposite roots cannot both give positive primitive pairs: the sum r s'+r' s would be a positive multiple of d strictly below d. Thus at most half the roots reconstruct, and for prime t there is at most one lower solution per cofactor pair. More explicitly, let a0=(xs-r)/d. Then gcd(a0,s)=1 and

    |x/d-a0/s| = r/(d s) < 1/(2s^2).

Legendre's continued-fraction criterion shows that a0/s occurs among the convergents of x/d, so these can recover the unique candidate without searching the prime pairs. For odd t the unit derivative gives the unique lift of x to modulus t^7 as x+d j with

    j = -((alpha x^2+beta)/d) (2 alpha x)^(-1) mod t.

The reconstructed rational has top digit ((r-xs)/d) s^(-1) mod t. These digits agree exactly at k=4t. This gives a direct joint Diophantine formulation of the remaining high-conductor problem (the continued-fraction reconstruction must meet the arithmetic Hensel digit), without presuming either digit independent of the cofactor window.

### A quantitative obstruction for the separable character envelope

For prime t consider the one-side product set S of positive integers a r^2<4Q with 1<=a<=C t^2 and prime r in the balanced band, gcd(ar,t)=1. Choose the fixed C large enough to contain all candidates in W_t. For large t, r>a; unique prime-square allocation makes these products distinct as integers. The prime number theorem in the fixed proportional prime band and the positive length interval of eligible a at each prime give |S| asymp t^(9/2)/log t. Its image mod Q can have collisions. Write B(chi)=sum_{n in S} chi(n). Orthogonality gives (1/phi(Q)) sum_chi |B(chi)|^2 >= |S|. The absolute mass in conductors dividing d=t^6 is exactly (1/t) times the number of ordered equal-residue pairs from S modulo d. Same-prime pairs imply a=a' since d>Ct^2; they contribute |S|. Distinct-prime pairs satisfy a r^2=a' s^2 mod d, and (2)'s Farey argument and averaged root bound apply with the minus sign changed to plus in the Legendre symbol. They contribute O(t^4). Hence

    (1/phi(Q)) sum_{cond(chi)=Q} |B(chi)|^2
       >= (1-1/t)|S| - O(t^3) >> t^(9/2)/log t.

The signed negative-congruence envelope is (1/phi(Q)) sum_chi chi(-1)|B(chi)|^2; its nonnegative integer count contains the target, although it drops the product window and accepts other multiples of Q. Taking absolute values of its full-conductor terms therefore cannot give the O(t^3) scale, even after the lower projection. This is an obstruction to this particular separable positive envelope, not a lower bound on the signed residual in (6) and not a prohibition on methods subtracting the diagonal or retaining curved weights.

## 5. Actual arithmetic: half-ideal descent to an ambiguous class

This section concerns genuine imaginary quadratic fields, not the enlarged raw model. Let D=-d<-4 be fundamental and let the canonical primitive reduced form f=(a,b,c) be a nonidentity p-torsion class (p odd) with a=t^2. A primitive ideal of norm a is a square J^2 of a unique primitive ideal J of norm t: inert prime factors are impossible, and ramified prime factors have exponent at most one in a primitive ideal, so none can divide a square norm. Thus gcd(t,D)=1. Reduce b modulo 2t to obtain the canonical form for J. Since a<=sqrt(d/3), t is smaller than sqrt(d)/2 (t>=2), so no leading-coefficient exchange is needed. The class of J has order exactly p or 2p, since [J]^2 has order p and [J]^(2p)=1. Conversely the square of such a primitive ideal gives the target when its norm-t^2 form is canonical reduced and nonidentity. For each genuine square-leading class the half-ideal is uniquely determined.

For a squarefree h|rad(d), let R_h be the product of the ramified prime ideals above primes dividing h, of norm h; R_h^2=(h). Let d0 be the squarefree part of d (product of primes having odd valuation). The map h -> [R_h] has exactly two representatives for each class in its image. In fact R_h R_{h'} differs by a rational principal ideal from R_sf(hh'). If R_v is principal, a generator xi satisfies xi^2=+v or -v, since units are +/-1. The only possibilities are v=1 (real rational square root) or v=d0 (imaginary square root generates K); both occur, the latter using sqrt(-d0). Thus the two representatives are h and sf(h d0). Their smaller value is <=sqrt(d): they have common prime factors only outside d0, at most the ramified prime 2 in the even fundamental-discriminant case, and their product is d0 times the square of that common factor. For d odd the product is d itself; for d even it is <=d.

The ambiguous class of interest is [J]^p. Its membership in the image can be seen directly, without assuming a genus-theory distribution. Choose the generator gamma=(z+y sqrt(D))/2 of J^(2p), y>0 and norm t^(2p). With V=t^p, put A_+=2V+z, A_-=2V-z. These are positive and A_+ A_-=d y^2. Write A_+=h_+ k_+^2, A_-=h_- k_-^2 with h_+,h_- squarefree. The exact identities

    ((gamma+V)/k_+)^2 = h_+ gamma,
    ((gamma-V)/k_-)^2 = -h_- gamma

show that the two quotients are integral (their squares are integral). Taking ideals and comparing valuations, a prime dividing h_+ or h_- must be ramified, because all prime-ideal valuations of J^(2p) are even and an unramified prime in the squarefree integer h would introduce an odd valuation. Thus the quotient ideals are R_{h_+} J^p and R_{h_-} J^p. Both are principal and have norm h_+ V or h_- V. Since h_+h_- has squarefree part d0, these are exactly the two representatives of [J]^p. In particular the smaller one h=1 iff J has order p; otherwise J has order 2p and h>1. This argument includes the even-discriminant cases without a choice of square root of a ramified 2-adic class.

**Theorem C.** For t<=T0<=C X^(1/4), let S_p(X,T0,H) count genuine square-leading nonidentity p-torsion forms in X<=d<2X whose smaller ambiguous norm h<=H, with 1<=H<=sqrt(2X). Then

    S_p(X,T0,H) <<_p sqrt(X) T0 log(2H)
                         + X^(-1/2) T0^(1+p/2) H^(3/2).       (7)

Proof. Use the principal generator delta of R_h J^p, norm h t^p. The ideal is primitive since t is unramified and coprime to h, so the positive-y norm witness satisfies gcd(y,ht)=1 and

    z^2+d y^2=4 h t^p.

Here h|d and h is squarefree, hence h|z. Strip z=h z', d=h d'. A witness with y>0 determines d and determines the residue root of J modulo t because y is a unit; then J^2 gives at most one canonical reduced square-leading form. No extra multiplicity from alternative ambiguous representatives is needed, as we chose the smaller one. For fixed h,t, y<=2 sqrt(h t^p/X), and the congruence h z'^2=4t^p mod y^2 is on unit odd-prime roots. At even y, h,t are odd and z' is even; use w=z'/2 and modulus (y/2)^2. The root count is bounded by a fixed constant times prod_{ell odd prime|y}(1+(ht/ell)). For each dyadic block M<=t<2M put Y=2 sqrt(h (2M)^p/X). The averaged quadratic-root lemma of CL-03 (also the polynomial-range version proved in CL-08) bounds the sum of roots over t,y by O_p(MY), uniformly in h. Its hypothesis holds since h<=sqrt(2X) and Y<<_p M^(p/2). The lemma follows by expanding over odd squarefree divisors and bounding the weighted quadratic-character sums with Polya-Vinogradov and their second moment; it is a prior written result, not a distribution assumption.

The total length of the allowed signed z interval is O(X y^2/sqrt(h M^p)), by subtracting the endpoints (or bounding the whole interval when X y^2 is large). Stripping h and possibly 2 changes its length and modulus by the stated factors. Counting representatives in each residue interval therefore costs at most O(R_y(1+X/(h sqrt(h M^p)))). Over t,y the cost is O_p(M sqrt(X)/h + X^(-1/2) sqrt(h) M^(1+p/2)). Sum the dyadic M up to T0 and then h<=H. This gives (7), including even y and ramified 2. All fundamental and reduction filters may only decrease this upper count.

For p=7 and T0=O(X^(1/4)), this yields:

* principal half-ideal (J order 7), including all square-leading forms in odd-class-number fields: O(X^(3/4));
* smaller ambiguous norm h<=X^(1/4): O(X);
* h<=C X^(1/4-delta) for fixed 0<delta<=1/4: O(X^(3/4)log(2X)+X^(1-3delta/2)), hence sublinear;
* fields having an odd prime divisor ell>=X^(3/4+delta) of d satisfy the preceding h bound, since the two representatives toggle ell (ell|d0), and one is <=rad(d)/ell<=2X^(1/4-delta). This covers all square-leading p=7 forms in this discriminant sector, regardless of the 2-rank.

These are actual class-group statements. The cofactor bound in CL-08 covered small raw alpha or beta; the descent identifies the exact ideal-class meaning, includes all coordinate conventions, and allows a sharper generator reconstruction. It does not close the balanced generic primitive sector: for a genuine CL-09 witness A_+,A_- are alpha r^2,beta s^2 in some order, so h_+,h_- are the squarefree parts of alpha,beta. A fundamental product has square part at most 4 (only at 2), while alpha,beta>>sqrt(X). Both ambiguous norms are therefore >>sqrt(X) for sufficiently large X. All genuine balanced witnesses have half-class order 14, not 7. This explains why simply taking the ideal square root and treating it as 7-torsion would give an invalid proof.

## 6. Exact computational controls

The C++17 census uses the CL-09 prime and t bands through X=2^30. For fixed t,r,s, the lower equation is alpha r^2+beta s^2=k t^6. Since r^2s^2>4t^7 in the tested windows, alpha is uniquely recovered as the residue k t^6 (r^2)^(-1) mod s^2 in the positive cofactor range. An integer floor-sum algorithm reports only k with the residue below the allowable upper bound; the original product, orientation, positivity, unit and sum-window filters then determine each witness. The reporting identity is # {(a i+b) mod m<c}=n-[sum floor((a i+b+m-c)/m)-sum floor((a i+b)/m)] over i=0,...,n-1. Euclidean floor-sum recursion and bisection implement it. A separate recurrence checks every reported arithmetic progression on the four smaller windows, and the full k=4t counts agree exactly with the unit-filtered CL-09 receipt across all six windows. The 2^28 and 2^30 lower scans use the proved and separately tested floor-sum enumeration, not an independent exhaustive recurrence at those sizes.

All 2,382 lower witnesses are independently audited in Python, including root reconstruction from the lower modulus and the exact coefficient shift. The 1,496 odd-t witnesses also pass the Hensel digit test. The compact receipt stores exact carry histograms, exact rational projections, hashes of the lower witness sets, sample lower witnesses, every full witness, and all 30 genuine parent certificates.

| X | t / prime-pair instances | lower carry witnesses | full unit witnesses | P_(t^6) | full - projection |
|---:|---:|---:|---:|---:|---:|
| 2^16 | 28 | 0 | 0 | 0 | 0 |
| 2^20 | 1,406 | 0 | 0 | 0 | 0 |
| 2^24 | 65,160 | 37 | 0 | 0.782770 | -0.782770 |
| 2^26 | 539,196 | 150 | 7 | 2.259391 | 4.740609 |
| 2^28 | 3,332,070 | 485 | 7 | 5.151629 | 1.848371 |
| 2^30 | 23,725,065 | 1,710 | 18 | 12.845185 | 5.154815 |

Totals: 27,662,925 instances, 2,382 lower witnesses, 32 full unit witnesses. The original CL-09 raw count was 42; the ten removed tuples have a nonunit cofactor at t. All 30 genuine signed forms survive the unit filter. In the last window the prime-t subset has five full witnesses against projection 4.297935. The deterministic carry residual is positive in each of the last three windows, so a universal nonpositive sign cannot be used in (6). These finite counts supply no asymptotic upper bound or significance guarantee.

A separate actual-field census enumerates the square-leading canonical forms of all 19,931 negative fundamental discriminants -d with 5<=d<=65535. There are 109,639 eligible signed nonidentity square-leading forms; direct seventh powering finds 3,504 torsion forms. The root order is separately checked by fourteenth powering; the 17,776-form prefix through d=16383 is compared on every hit and nonhit, and every positive certificate is checked independently by ideal norms, the ramified-class pair and the reconstructed principal generator. All 3,504 certificates satisfy the trace-squareclass identities and HNF ideal equality.

| d window | eligible square-leading forms | 7-torsion forms | J order 7 | J order 14 | h<=X^(1/4) |
|---:|---:|---:|---:|---:|---:|
| [1024,2048) | 655 | 68 | 34 | 34 | 48 |
| [2048,4096) | 1,751 | 126 | 44 | 82 | 80 |
| [4096,8192) | 4,194 | 258 | 104 | 154 | 170 |
| [8192,16384) | 10,792 | 416 | 142 | 274 | 272 |
| [16384,32768) | 26,755 | 784 | 234 | 550 | 462 |
| [32768,65536) | 65,108 | 1,800 | 536 | 1,264 | 1,054 |

All windows including d<1024: 1,122 order-7 half-ideals and 2,382 order-14 half-ideals; 2,126 forms fall within the small-ambiguity cutoff. All 30 genuine signed balanced forms from CL-09 have half-class order 14, independently confirmed. In particular the generic balanced witnesses genuinely require the 2-primary twist. The finite sample of smaller fields is not used to extrapolate a density.

Eight Python unittest groups pass, and the C++ floor-sum test covers 31,590 exact cases. The four-window recurrence makes 1,211,580 independent progression calls and checks 155,806,856 carry digits. The reconstruction unit suite covers 2,229 residues and tests Farey separation directly. Character orthogonality is checked by independently enumerating cyclic-group characters on small moduli (complex floating point is used only for that regression). Other counts, witnesses, and receipts are exact integers or rationals.

## 7. Reproduction, limits and next target

From the extracted archive run `sha256sum -c SHA256SUMS`, `python study.py -v`, and `python study.py --receipt > replay.json; cmp receipt.json replay.json`. Requires Python 3.10+, GCC-compatible C++17 compiler and Boost.Multiprecision headers. `parent.py`, `arithmetic_parent.py` and `balanced_parent_receipt.json` are byte-identical copies from CL-09 (the first two originally from CL-05 and CL-02). The complete small-field certificate set is reproducible with `python study.py --receipt --full-fields`; the default compact receipt includes its canonical JSON SHA-256 and representative certificates. No randomness, GPU, or third-party Python libraries are used. The local finite checks do not certify the asymptotic written proofs. Lean/Lake remain absent; the upstream manuscript/Lean verification has not been completed. Earlier work already establishes nontrivial full average upper bounds for primes >=7 (Heath-Brown and Pierce, Compositio Math. 153, 2017, doi:10.1112/S0010437X1700728X); this campaign gives restricted bounds, no claim to improve those full estimates. Upstream release: https://github.com/google-deepmind/superhuman/blob/40c1a885f5c9a8fee7fd857fce1d661ceb8210d9/cohen_lenstra/README.md.

Next gate: prove the one-sided top-digit bound (6) by joint distribution of continued-fraction reconstructed slopes and the Hensel lift, or by a direct integer estimate of the diagonal carry k=4t. For prime t this is exactly the remaining full t^7 conductor. A uniform absolute character bound on the separable envelope is quantitatively inadequate. The genuine balanced sector can exploit the exact ambiguous-class relation [J]^7=[R_h], with h comparable to sqrt(d), rather than spend further effort treating principal half-ideals as representative. The rest of the nonsquare-leading problem remains open. These next steps are proposed research targets, not proved results.
