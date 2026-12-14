# CL-TENSOR-09: divisor switching on the balanced prime sector

Status: **SLOPE_TUBES_LINEAR / COMMON_CONTENT_TAIL_LINEAR / GENERIC_PRIMITIVE_CORE_OPEN**.
Parent: CL-TENSOR-08, `bbbb0254e019c0b3cede204c4d33ebb129f37a36`. This is independent written-proof work on the enlarged norm-fiber count. We retain its exact square-leading factorization, and in the balanced window obtain new restricted deterministic bounds without assuming CRT lift independence. The full linear bound on that window, and the full average 7-torsion bound, remain open. No Lean certification or independent verification of the DeepMind manuscripts is claimed. The upstream raw GitHub PDF remains inaccessible by web retrieval and the local runtime lacks DNS access to the raw GitHub host and Lean/Lake.

## 1. Balanced window and the slope-defect divisor switch

Use the exact CL-TENSOR-07/08 obstruction window for p=7, g=1, b=2. Thus

    sqrt(X)/2 <= t^2 <= 3 sqrt(X)/5,
    X^(5/8)/5 <= r,s <= X^(5/8)/4,
    r,s distinct primes not dividing 70,
    gcd(rs,t)=1,
    alpha r^2 + beta s^2 = C=4t^7,
    X <= alpha beta < 2X,   alpha r^2 <= beta s^2.

For sufficiently large X, r^2 s^2>C, so the two primes must be allocated to opposite sides. There are O(X^(1/4)) t values. Positivity gives alpha,beta<=C/min(r,s)^2=O(sqrt(X)), and the product lower bound gives alpha,beta>>sqrt(X). The constants may be large but are absolute. In particular alpha,beta<min(r,s) for sufficiently large X. The analysis below counts the equation and product window, so dropping the orientation can only enlarge the bound.

Let v,n be positive integers, and define the signed slope defect j=vr-ns. Fix integers B,J>=1 with BJ<=X^(1/4). Count witnesses having at least one such pair with v<=B and 0<|j|<=J. There is no need to impose gcd(v,n)=1. For large X, v<s, |j|<s, and n<s: indeed n=(vr-j)/s<=5v/4+J/s. The equation multiplied by v^2 reads

    N=4v^2t^7-alpha j^2
      =s(2alpha n j+s(alpha n^2+beta v^2)).                (1)

For any witness, s|N and the prime s does not divide 2alpha j. The latter follows from alpha<s, odd s, and j=vr-ns with v<s and distinct primes. Also N is nonzero: if N=0, divide (1) by s and reduce modulo s to obtain n=0 mod s, impossible for 0<n<s. Since |N| is at most a fixed power of X, it has O(1) distinct prime divisors in the band s>>X^(5/8). For each candidate prime s, equation (1) recovers a unique n in the permitted range by

    n=(N/s)(2alpha j)^(-1) mod s,
    r=(ns+j)/v,
    beta=(4t^7-alpha r^2)/s^2.                            (2)

All three candidate quantities are subjected to the original positivity, integrality, prime and product filters. Thus each fixed (t,alpha,v,j) yields O(1) witnesses; the argument is an exact divisor switch, including the upper digit, not an assertion about inverse-square equidistribution.

**Theorem A.** The balanced-prime witnesses in the union of slope tubes above number O(X^(3/4) B J). In particular the bound is O(X) whenever BJ<=X^(1/4). More generally, if the union is over 1<=v and v|j|<=H with H<=X^(1/4), there are O(X^(3/4) H log(2H)) witnesses, and H=X^(1/4)/log(2X) gives O(X). Proof: count the O(X^(1/4)) t, O(sqrt(X)) alpha, and the signed integer pairs v,j. The hyperbolic pair count follows by summing floor(H/v). The finitely many smaller X for which the asymptotic unit and size inequalities do not hold are absorbed into absolute constants.

The result controls tubes of arbitrary rational slopes in the stated denominator/defect budget, not just r-s small. For instance |r-s|<=X^(1/4) is a linear region. Composite r,s would require a separate argument (or the divisor bound with an epsilon loss and a unit restriction); primality of s makes the O(1) divisor budget possible. These tubes do not cover all slopes: even for each fixed s the residue r mod s associated to (v,j) is uniquely fixed, and at H~X^(1/4) only O(H log(2H)) such residues are covered out of order X^(5/8). The remaining generic slopes require a different estimate. This counting-of-residues observation concerns the available slope region, not a lower bound on the number of actual arithmetic witnesses outside it.

## 2. Dual cofactor-defect switch

For a rational approximation to the cofactor ratio, put j=v beta-n alpha. Fix v>=1, n>=1, and j nonzero. The exact equation implies

    N'=4v t^7-j s^2=alpha(v r^2+n s^2)>0.                (3)

For fixed (t,s,v,j), alpha is a positive divisor of N', an integer of polynomial size in X for v,|j|<=X^(1/8). Hence there are O_epsilon(X^epsilon) choices for alpha. Given alpha, let e=gcd(alpha,v). Integrality of beta implies n alpha+j=0 mod v, so e|j, and n is determined modulo v/e. Because the original product and balance bounds imply beta/alpha bounded, n=O(v) when |j|<=X^(1/8), giving O(e) choices for n. For each n recover beta=(n alpha+j)/v and the unique possible positive r from

    r^2=(N'/alpha-n s^2)/v.

Here e<=gcd(v,j). We can therefore bound all witnesses in rectangular cofactor tubes by O_epsilon(X^(7/8+epsilon) B J log(2 min(B,J))) for v<=B, 0<|j|<=J, B,J<=X^(1/8). Indeed the weighted pair sum satisfies

    sum_{v<=B, 1<=j<=J} gcd(v,j)
      =sum_{d<=min(B,J)} phi(d) floor(B/d) floor(J/d)
      <= B J sum_{d<=min(B,J)} 1/d.

The t and s factors are O(X^(1/4)) and O(X^(5/8)) respectively. For a hyperbolic budget v|j|<=H the corresponding weighted sum is O(H log^2(2H)), by writing v=dv', j=dj' in the totient identity and summing d<=sqrt(H). Thus the bound is O_epsilon(X^(7/8+epsilon) H log^2(2H)). For every fixed delta>0, H<=X^(1/8-delta) is a linear region, by choosing epsilon sufficiently small and absorbing the logarithms. The zero-defect case is handled separately: if beta/alpha=n/v with a reduced fraction and v<=H, then alpha=v h, beta=n h with h=gcd(alpha,beta)>>sqrt(X)/H. The large-common-content theorem below bounds that case as well for H<=X^(1/8). The dual switch is complementary to Theorem A; neither estimate relies on a signed main-term cancellation, and overlaps must not be counted twice in a reported union.

## 3. Common-content tail on the full square-leading domain

Return to the CL-08 full square-leading model, with g squarefree, gt<=sqrt(A)<<X^(1/4), Z=X/g^2, C=c0 g^3 t^7 with c0 in {1,2,4}, and the positive factorization alpha r^2+beta s^2=C, Z<=alpha beta<2Z, gcd(rs,C)=1. Let h=gcd(alpha,beta). For fixed g,t,c0,h, there are no solutions unless h|C. For h|C, set A0=alpha/h, B0=beta/h, Q=C/h. By symmetry take A0<=B0. CL-08's one-solution-per-slope lemma bounds representations of each coefficient pair by four times the product over odd primes ell|Q of (1+(-A0 B0/ell)). This nonnegative product as a function of B0 has mean one on a complete period of length P=prod_{ell odd prime|Q} ell<=2gt. In particular this remains an upper bound if some coefficients are nonunits (then the eligible count is zero). Sum the product over B0 in the interval [Z/(h^2 A0),2Z/(h^2 A0)), costing O(Z/(h^2 A0)+P). Since A0<=sqrt(2Z)/h, the count at fixed h is

    O(Z h^(-2) log(2X)+gt sqrt(Z) h^(-1)).               (4)

On the balanced window, both coefficients lie in a constant-factor interval about sqrt(X), so the A0 harmonic sum costs O(1) instead of log(2X).

For a positive integer w define j_7(w)=prod_{ell^e||w} ell^ceil(e/7). Then w|t^7 iff j_7(w)|t. There is a canonical decomposition w=d1 d2^2 ... d7^7 with d1,...,d6 squarefree: at each prime split its exponent into 7q+r, 0<=r<7, put exponent q in d7 and one in d_r if r>0. It satisfies j_7(w)=prod_i d_i. For K>=1,

    sum_{K<=w<2K} 1/j_7(w) << log^6(2K).                (5)

Indeed discard the squarefree and disjoint-support restrictions of the canonical representation for an upper bound. Fix d2,...,d7. The admissible d1 interval has endpoint ratio two, so its reciprocal sum is O(1), even if the lower endpoint is below one. The other six harmonic sums each cost O(log(2K)). Dyadic summation gives, for a=1 or 2,

    sum_{w>=L} 1/(w^a j_7(w)) << L^(-a) log^6(2L), L>=1. (6)

In particular both series starting at one converge.

**Theorem B.** On the entire relaxed square-leading domain the number of witnesses with h>=H>=1 is

    O(X^(5/4) H^(-2) log(2X) log^6(2H)
      + X H^(-1) log^6(2H)).                             (7)

On the balanced-prime window the first factor log(2X) can be removed. To prove it, fix g and split each eligible h as h=e w, e=gcd(h,c0 g^3), so e|c0 g^3 and w|t^7. Allow all such e,w, dropping their remaining compatibility conditions. For T_g=floor(sqrt(A)/g), the number of t<=T_g with w|t^7 is at most T_g/j_7(w), and their sum is at most T_g^2/j_7(w) (zero if j_7(w)>T_g). For each e, use (6) for w>=max(1,H/e); after multiplying by e^(-a) the resulting tail is O(H^(-a)log^6(2H)), including e>H. Summing (4) gives the first term with Z T_g<=X^(5/4)/g^3 and the second with g sqrt(Z) T_g^2<=X/g^2. The remaining sums of tau(c0 g^3)/g^3 and tau(c0 g^3)/g^2 converge by the usual divisor bound; finitely many c0 values cause no problem. This proves (7). The balanced estimate uses the constant harmonic bound in (4). The new averaging also improves the O(X log X) secondary term of the CL-08 proof to O(X) at H=1.

For example H=X^(1/8) log^(7/2)(2X) makes (7) linear on the full square-leading domain. H=X^(1/8) log^3(2X) suffices in the balanced window. Any H>=X^(1/8+delta), with fixed delta>0, gives a sublinear bound (with a power margin after logarithms). These bounds concern the enlarged raw domain. If d=g^2 alpha beta is a fundamental discriminant magnitude, the square h^2 divides d, so h<=2; consequently this large-content theorem removes spurious relaxed fibers and does not resolve the primitive class-group sector.

## 4. An exact square-product obstruction

On the balanced prime sector suppose alpha*t=z^2 is a square. Multiplying the equation by t gives

    (2t^4-zr)(2t^4+zr)=beta t s^2.

Both factors are positive and strictly less than 4t^4. The odd prime s does not divide their sum 4t^4, so its full squared power divides one factor. Necessarily s^2<4t^4. But on the balanced band s^2>>X^(5/4) and t^4=O(X), which is impossible for all sufficiently large X. By symmetry beta*t cannot be a square either. This is a deterministic structural exclusion, not a statement about the distribution of nonsquare kernels. It does not cover the generic nonsquare-product situation.

## 5. Exact computational controls

The Python unit suite verifies both divisor switches against exhaustive positive-representation enumeration on finite boxes, including nontrivial positive witnesses and both signs of the defect. It checks the canonical power-divisor decomposition for p=3,5,7, the weighted gcd identity, the square-product obstruction, exact nearest-integer defect selection and the fundamental-discriminant convention. Seven unit test groups pass. The C++17 census evaluates the exact CL-07/08 prime and t cutoffs for X=2^k, k=16,20,24,26,28,30. It compares two independent formulations at every instance: CRT roots of unity times 2t^7, versus the cofactor inverse-square congruences with the full product and orientation filters. Both produce identical signed-coordinate witness sets. Fixed-width 128-bit integer operations suffice for the supported k<=30; Boost's uint256_t is used for the cutoff comparisons. Python independently audits all successful tuples, their inverse integer factorization, and prime and norm constraints.

| X | prime-pair/t instances | raw unsigned witnesses | fundamental products | unsigned survivors of actual filters | signed reduced 7-torsion forms |
|---:|---:|---:|---:|---:|---:|
| 2^16 | 28 | 0 | 0 | 0 | 0 |
| 2^20 | 1,406 | 0 | 0 | 0 | 0 |
| 2^24 | 65,160 | 0 | 0 | 0 | 0 |
| 2^26 | 539,196 | 8 | 1 | 1 | 2 |
| 2^28 | 3,332,070 | 7 | 4 | 3 | 6 |
| 2^30 | 23,725,065 | 27 | 13 | 11 | 22 |

The total is 27,662,925 comparisons, 42 relaxed witnesses and 30 genuine signed reduced forms in this particular restricted census. For the actual filters we apply the exact CL-02 recovery rule with a=t^2, y=rs, z=+-w, g=1, checking fundamental d, gcd(a,d)=1, parity and canonical reduction. We then independently compute the seventh power of every recovered form by the CL-02 HNF ideal multiplication implementation; every power is the identity and each form is nonidentity. The receipt contains the tuples and recovered forms, not just aggregate counts. These are selected-window witnesses, not a census of all class groups or even all square-leading fibers.

For finite diagnostic purposes only, the receipt counts membership in the unnormalized cutoffs v|j|<=floor(X^(1/4)) for modulus slopes and v|j|<=floor(X^(1/8)) for cofactor slopes (both cofactor orientations, including exact ratios), and h^8>=X. These cutoffs omit logarithmic/power margins and are **not** asserted linear by the asymptotic theorems. At X=2^30 they cover 1, 0 and 2 raw witnesses respectively, with zero square products. The restricted bounds do not cover most of these finite witnesses. This is a useful negative result: the generic balanced region persists. The actual filters and independent ideal arithmetic distinguish valid fields from raw cofactor correlations.

The first receipt audit failed because the parent factorization routine returns tuples rather than lists; converting the comparison to a tuple fixed the harness error. No arithmetic identity had failed. The complete receipt was regenerated with the corrected audit and again after adding independent class powering; both final receipts matched byte for byte.

## 6. Reproducibility and next gate

Run `sha256sum -c SHA256SUMS`, `python study.py -v`, and `python study.py --receipt > replay.json; cmp receipt.json replay.json`. Requires Python 3.10+, a GCC-compatible C++17 compiler and Boost.Multiprecision headers. `parent.py`, `parent_square.py`, and `arithmetic_parent.py` are byte-identical copies of the earlier CL-05, CL-08 and CL-02 sources. No random samples, GPU or external data. The written analytic statements have not been formalized or independently peer reviewed. The local build and exact receipt replay do not certify asymptotic theorems.

Next gate: the generic primitive balanced sector with h small and both rational-defect budgets exceeded. It is still the joint short-interval count of alpha=4t^7 r^(-2) mod s^2 with beta determined by the quotient. The divisor switches isolate special families where an exact integer divisibility constraint fixes a lift. They do not supply cancellation for all primes or generic cofactor slopes. A possible next target is the mean number of primitive representations for fixed t over cofactor pairs of height O(t^2), saving a factor t compared to CL-08. Establishing that estimate without assuming independence remains necessary. The broader nonsquare-leading sector also remains open. Context: Heath-Brown and Pierce, Compositio Math. 153 (2017), doi:10.1112/S0010437X1700728X. Pinned DeepMind release: https://github.com/google-deepmind/superhuman/blob/40c1a885f5c9a8fee7fd857fce1d661ceb8210d9/cohen_lenstra/README.md.
