# CL-TENSOR-20: coupling the cube ideal to the orthogonal-row ideal

Status: **JOINT_IDEAL_IDENTITY_EXACT / CUBE_FIBER_COLLAPSES / AMBIGUOUS_SPLIT_TWO_TO_ONE / GENERIC_AVERAGE_OPEN**.
Parent: CL-TENSOR-19 `16335cf2c308f3f5605c8b9a38ca975f7a45f26a`. This is independent written-proof work on the balanced unit-cofactor square-leading 7-torsion sector. It resolves the proposed *structural* joint incidence: the two ideals in CL-19 are not independent, and the cube relation is equivalent to the original principal-norm condition when their orientations are retained. This is a useful negative result for importing a marginal 3-torsion bound. It also gives uniform fixed-product and shared-overlap multiplicity bounds. No generic linear count, full 7-torsion mean, Lean certification, priority claim, or independent upstream verification is claimed.

## 1. Domain and normalization

Keep the CL-13/19 balanced domain: T=X^(1/4), sqrt(X)/2<=t^2<=3sqrt(X)/5, D=t^3, distinct primes r,s in the fixed balanced band of size comparable to t^(5/2), positive coefficients a,b of size comparable to t^2, X<=ab<2X, gcd(abrs,t)=1, and

    a r^2+b s^2=k D^2,  3t<k<5t.

Set h=gcd(a,b), A=a/h, B=b/h, K=k/h, M=AB, eps=gcd(2,D), d=D/eps, g=gcd(D,2K), c=g/eps=gcd(d,K). We have gcd(A,B)=1 and gcd(K,M)=1 for sufficiently large t, as in CL-19 (a prime dividing K and A would divide s, which is larger than A and K). All observed tuples satisfy the latter condition. The primitive equation is A r^2+B s^2=K D^2. For a full witness k=4t and h|4 with gcd(h,t)=1. All theorems below retain the primitive and unit conditions; primality and the remaining filters may be relaxed only for upper counts.

Use the quadratic order of discriminant Delta=-4M/eps^2. If eps=1 this is Z[sqrt(-M)]. If eps=2 then A,B,r,s are odd and D^2 is divisible by 8; the norm equation forces A+B=0 mod 8 and M=7 mod 8, so Delta=-M=1 mod 8. The order is then Z[(1+sqrt(-M))/2] and 2 is split and unramified. Neither order is assumed maximal. Write zeta=(A r+s sqrt(-M))/eps, an integral element with norm A K d^2. All ideal norms below are absolute indices in this order.

## 2. The exact joint ideal formula

Choose x=r/s mod D, let J0=(r-xs)/D, L0=(B+A x^2)/D and N=(L0 s+2AxJ0)/D. These are integers, and K=Ns+A J0^2. If eps=2, L0 is even by the latter digit congruence. Use the canonical prime basis ((D,0),(x,1)), and rotate the Hessian coordinates properly by (U,V)->(V,-U). The primitive Hessian and the binomial covector become

    q'=(A d, 2Ax/eps, L0/eps),
    e'=(-E3,E2,-E1,E0)/g,
    E=(2xN-J0 L0,-DN,ADJ0,ADs).

This is the CL-19 primitive recurrence lattice in a convenient oriented basis, with discriminant Delta and norm m=dK/c^2. Let alpha=A d and rho=(Ax+sqrt(-M))/eps. The ideal I=(alpha,rho) from CL-19 is primitive invertible, of norm alpha. In the same order define

    R_A=(A,rho),    L=(d,rho).

The two ideals have coprime norms, are invertible, and I=R_A L. The first is independent of x: for eps=1 it is (A,sqrt(-M)); for eps=2, A is odd and rho reduces to sqrt(-M)/2 modulo A (in the sense of the inverse of 2). It is self-conjugate and R_A^2=(A). For eps=1, multiply the generators and use gcd(A,B)=1; for eps=2, the norm of rho divided by A is (B+A x^2)/4, a unit modulo A, and its trace is Ax. These same product identities give invertibility. L is prime to the discriminant because gcd(d,M)=1, and if d is even Delta is odd. Its norm is d since rho has second coefficient one in the integral order basis and its norm is divisible by d.

**Theorem A (coupling).** There is a primitive integral invertible ideal C of norm K such that

    (zeta)=R_A L^2 C,
    J = L conjugate(C)/(c),                           (1)

where J is the norm-m cube ideal from CL-19 computed in the oriented canonical Hessian q'. At every prime shared by d and K, the ideals L and C have the same split-prime orientation. The quotient by (c) in (1) is integral and primitive. The statement includes even and composite t and nonmaximal orders.

Proof. Put M0=(zeta)/R_A. It is integral since zeta=A(r-xs)/eps+s rho belongs to R_A; its norm is K d^2. It is primitive: a rational prime p dividing A cannot divide this ideal by its norm, using gcd(Kd,A)=1. At p not dividing A, rational divisibility would force zeta in p O. Its second coordinate is s, and p|s would contradict gcd(r,s)=1 in the first coordinate because A is a unit at p; p=2 is excluded as s is odd. For every p|d, zeta belongs to L, since r-xs is a multiple of D. The trace 2Ar/eps is a unit at p (also at 2 when eps=2). Thus zeta lies over exactly one of the two split primes and the norm forces its full exponent there. L^2 divides M0; define C=M0/L^2. This is integral invertible and primitive (a rational divisor would also divide M0), with norm K. At a prime dividing both norms the orientation is the same. This proves the first equation and the shared orientation assertion.

For the second equation use the CL-19 trace-lattice generator w0=alpha e'_1-e'_0 conjugate(rho). Substitution of the four explicit coefficients gives, exactly,

    w0=(alpha/c) conjugate(zeta).

Indeed e'_1=ADJ0/g and e'_0=-ADs/g, and D/eps=d, g/eps=c. Consequently CL-19's J=(w0) I^3/alpha^3 equals

    (conjugate(zeta)) (R_A L)^3 / (c alpha^2)
    = R_A^4 L^3 conjugate(L)^2 conjugate(C)/(c A^2 d^2)
    = L conjugate(C)/(c).

Here R_A^2=(A) and L conjugate(L)=(d). The common orientation at shared primes explains the rational cancellation of precisely c=gcd(d,K); elsewhere both primitive factors are untouched. Thus J has norm dK/c^2=m and is primitive. The exact ideal calculation is in the oriented canonical basis; other proper basis changes preserve the class statement, and reversing orientation conjugates the corresponding classes. No assertion is made that the HNF matrices are unchanged under arbitrary basis changes.

**Consequence: the cube relation is redundant in this joint fiber.** Since [I]=[R_A][L] and [R_A]^2=1, equation (1) gives

    [J]=[L][C]^(-1),
    [J]=[I]^3  iff  [R_A][L]^2[C]=1.                 (2)

The right side is exactly the original principal-norm condition. Thus the two norm ideals do not supply independent 3-torsion constraints. A cube-root class fiber of size |Pic(O_Delta)[3]| is useful when J is prescribed alone, but the actual orthogonal-row orientation prescribes J via (1). Multiplying independent probabilities for these two conditions would be unjustified. This result does not rule out a new estimate on the remaining *joint* principal-ideal incidence.

For odd t and full k=4t, L=L_t^3 for the primitive norm-t ideal L_t=(t,rho). The carry ideal C=L_t C0 with N(C0)=4/h, because K=4t/h and its orientation on t agrees with L. Here c=t. Hence

    J=L_t^2 conjugate(C0),
    (zeta)=R_A L_t^7 C0,
    [L_t]^7=[R_A][C0]^(-1).                          (3)

This recovers the original seventh-power condition with its small 2-part, rather than an independent cube obstruction. Equation (1), not (3), is used for even t.

## 3. Fixed-product multiplicity without a 3-torsion factor

**Lemma (two-to-one ambiguity).** For fixed M, all unitary divisors A|M (gcd(A,M/A)=1) define the above R_A. In the relevant order they are primitive invertible and R_A R_(M/A)=R_M=(sqrt(-M)). The equality follows from coprime norms and the local generator description; sqrt(-M) belongs to R_M and its norm is M. Every class in this list occurs at most twice, with the possible two divisors complementary. For sufficiently large T the unit group of the order is {+1,-1} (M>=X/(5t)^2 is large). If R_A and R_A' have the same ideal class, R_A=xi R_A' for a nonzero field element xi. Squaring gives xi^2=+/- A/A'. The element is rational or a rational multiple of sqrt(-M). In the rational case, primitivity of both ideals forces |xi|=1: in the fixed integral basis each has second-coordinate projection Z. Thus A=A'. In the imaginary case substitute R_M=(sqrt(-M)) and R_A' R_(M/A')=R_M; after removing the rational factor we get A=M/A'. This works for squareful M and nonmaximal orders as well. The finitely small exceptional orders can be bounded separately by an absolute constant.

For fixed t,K,M in the balanced domain, the primitive ideal M0=(zeta)/R_A has norm K d^2, coprime to M. Its HNF is ((n,0),(b,1)) with n=K d^2, so it is specified by a quadratic root modulo n, as in CL-19. At odd primes dividing n the discriminant is a unit; at 2 there are at most four roots in the even-discriminant order when M is odd, or at most two simple roots in the odd-discriminant order. This bounds the number by O(2^omega(dK)). Given M0, the class [R_A] must equal [M0]^(-1), hence at most two unitary divisors A occur. The principal ideal R_A M0 then has at most six generators and each zeta gives at most one positive ordered primitive pair (r,s) for that A. Thus

    # primitive tuples at fixed (t,K,M) << 2^omega(dK).       (4)

There is no factor of the size of the 3-torsion subgroup, nor of the number of unitary divisors of M. In particular the norm-d orientation and the cube root cannot be counted as independent choices. This is a fixed-product bound, not a saving of a full power of T in the whole balanced box. For full witnesses, h divides 4, so K=4t/h and (4) is O(2^omega(t)) for fixed t,h,M.

## 4. Eliminate the carry as an independent factor

Fix t,h,M and one primitive norm-d ideal L. Every possible carry ideal C has class [R_A][L]^(-2). Take one such C0 of norm K0 if the fiber is nonempty. Then the class of C conjugate(C0) has order dividing two, and its square is principal, generated by an integral xi with N(xi)=(K K0)^2. In fact one can choose

    xi=(zeta conjugate(zeta0))^2/(A A0 d^4).

The integrality follows from the equality of principal ideals, not from approximating the quotient. Write xi=(z+y sqrt(Delta))/2 in the integral basis, with z,y integers. Since K,K0<5t/h and sqrt(|Delta|)>=sqrt(M)>=sqrt(X)/h, we have

    |y| <= 2 K K0/sqrt(|Delta|) < 30/h,                (5)

using t^2<=3sqrt(X)/5.

For y nonzero, the factorization

    (2KK0-z)(2KK0+z)=|Delta| y^2                       (6)

has two positive integer factors. There are O(1) possible y, independent of T, and each divisor pair fixes K by summing and dividing by 4K0. Hence at most O_epsilon(T^epsilon) possible K in this branch, using the elementary divisor bound for |Delta|=O(T^4). For y=0 the principal ideal square is rational. At every odd prime dividing KK0 we are outside the conductor and discriminant, since gcd(KK0,M)=1. Primitive ideals on a split prime have only one orientation; comparing the two valuations of the square of C conjugate(C0) forces identical odd parts and identical odd orientations of C and C0. Both K and K0 lie in (3t/h,5t/h), an interval of endpoint ratio 5/3<2, so equality of odd parts forces K=K0. At 2 allow at most four HNF roots, including a possible conductor at 2. Thus for y=0 there are at most four possible C for a fixed C0. This argument deliberately avoids using unique factorization of ideals at a nonmaximal prime. In the nonzero branch each K has at most O(2^omega(K)) possible C. For each C there are at most two A by the ambiguity lemma and at most six principal generators. Absorbing all divisor factors into an arbitrary epsilon gives

    # primitive tuples at fixed (t,h,M,L), all K <<_epsilon T^epsilon. (7)

For h>=30 the bound is absolute because (5) forces y=0. This is a statement about the original carry window and small ideal norms, not a bound for arbitrary norm ideals of arbitrary size.

### Shared-overlap exclusion and log-free high-overlap fibers

Suppose two witnesses in the same t,h,M,L fiber have c_i=gcd(d,K_i). Their carry ideals agree with L at every prime dividing d. Thus C1 conjugate(C2) is divisible by the rational ideal (gcd(c1,c2)). Squaring shows that the coefficient y in (5) is divisible by gcd(c1,c2)^2. In particular

    K1 != K2 implies h*gcd(c1,c2)^2 < 30.              (8)

If the inequality fails, y=0, K1=K2 and their odd orientations agree, leaving only O(1) ideals C. This is an actual simultaneous norm restriction, stronger than using the individual quadratic characters at the carry primes.

Fix any delta0>0 and restrict to c>=T^delta0. For large T the different possible K in a fixed t,h,M,L fiber have corresponding c_i with pairwise gcd at most 5 by (8). Put c_i'=c_i/gcd(c_i,60). The c_i' are pairwise coprime: a shared prime >5, a shared third power of 2, or a shared second power of 3 or 5 in the original c_i would violate (8). Each c_i' divides d and is >=T^delta0/60. Their product divides d=O(T^3), so at most O_delta0(1) distinct K occur. Each such K has c>=T^delta0, hence y=0 when comparing two witnesses of that K in this fiber; the preceding absolute bound on C applies. The whole high-overlap fiber therefore has O_delta0(1) primitive tuples, with no divisor or logarithmic loss. The finitely small T can be absorbed in the constant.

### Aggregate consequences and limitations

The number of possible norm-d ideals L is bounded by a constant times prod_(odd p|t)(1+(-M/p)), including a constant for 2. At fixed t,h, summing this nonnegative product over M in [X/h^2,2X/h^2) costs O(X/h^2+t)=O(X/h^2), since its mean is one on a period dividing rad(t) and h<5t. The interval length is at least a constant times T^2, so rounding at the period incurs no power or logarithmic loss. We sum over all M, even those which do not admit a factorization satisfying the physical balance. Summing h>=H and t~T gives the following bounds on actual lower witnesses (h is fixed by the original scaling; one primitive tuple gives one scaled tuple for that h):

* all carries and h>=H: O_epsilon(T^(5+epsilon)/H), for 1<=H<=5 max(t);
* all carries and h>=max(H,30): O(T^5/max(H,30));
* c>=T^delta0 and h>=H: O_delta0(T^5/H).

The full-equation subset has O(T^5)=O(X^(5/4)) by (4) and the same root average over M (for each fixed t and h, K is fixed, with prime support only t and 2). This rederives the earlier balanced-prime exponent and does not improve the full bound. The new results are uniform in the actual lattice shapes and restrict the *joint* ideal fibers, including across different carries. They do not show that enough products M have the required principal class. The factor T^5/H comes from the remaining product/t ranges, and H=1 is essential in the genuine primitive sector. Even in the full high-overlap sector the aggregate remains a factor T above the desired T^4. Further improvement must count the incidence of small-norm classes whose sixth/seventh powers meet an ambiguous class, or exploit distribution across M and t; marginal 3-torsion moments alone cannot close that gap.

## 5. Exact experiments

The audit authenticates the complete cached CL-13 lower and full witness lists. At each of 7,607 tuples, it uses the oriented canonical Hessian to compute the original CL-19 cube ideal with the trace and ideal multiplication routine, then independently constructs R_A, L, the principal-norm quotient C, and the canceled product in (1). It checks the full equality as HNF ideals, the generator identity, coprime norm identities, the shared prime-power orientations, and the original principal equation. For every odd-t full witness it also verifies the exact seventh power of L_t in (3). Both odd and even coordinate conventions are included; 3,668 of the quadratic orders are nonfundamental. 790 have the possible nonmaximal 2-prime condition (odd M=3 mod 4, even K, odd D); the audit handles them with the same exact order arithmetic rather than a maximal-order factorization.

| X | lower | even D | shared c>1 | h c^2>=30 | full | odd-t seventh-power certificates |
|---:|---:|---:|---:|---:|---:|---:|
|16777216|37|15|12|4|0|0|
|67108864|150|64|50|25|7|2|
|268435456|485|158|157|88|7|4|
|1073741824|1710|649|534|258|18|10|
|4294967296|5225|1943|1692|796|27|19|

There are 7,607 distinct observed (t,h,M,L) fibers counted separately by window, each singleton. At fixed (t,K,M,M0) there are 7,363 observed fibers (same primitive-tuple repetitions as in the earlier cache), with maximum one observed A per fiber. Thus the cached pairwise comparison statistics include self comparisons only; they are not evidence of the asymptotic exclusion for different carries. A small independent synthetic norm example does exercise the nonzero comparison branch: t=2, A=47, B=1, (r,s,K)=(1,23,9) and (3,5,7) share L at norm d=4 and yield |y|=16. It lies outside the balanced prime domain and serves only as an integer regression. Tests also check the ambiguity ideals for all unitary divisors of M=5..120, including squareful products and nonmaximal orders, and enumerate small synthetic exact joint norm witnesses and factorization cases. All three Python unit groups pass. No random samples or new prime-pair census are used.

## 6. Reproduction and remaining gate

`cube_parent.py` is byte-identical CL-19 study.py, and the six other inherited source/cache files match the pinned parent. From the extracted bundle run

    sha256sum -c SHA256SUMS
    python study.py -v
    python study.py --receipt > replay.json
    cmp receipt.json replay.json

Python 3.10+, standard library. No Lean toolchain is available. This audits the authenticated cache rather than regenerating all 178,926,732 prime-pair instances; the independent largest lower-carry reference remains incomplete from CL-13. The upstream DeepMind paper and formalization are independently unverified. No finite test certifies the written asymptotic proofs.

Next target: count the remaining principal-ideal incidence (2) directly, particularly odd t in (3), with variable primitive product M and small C0. The proposed 3-torsion/cube marginal shortcut has an exact algebraic collapse. A quantitative bound on the incidence of norm-t ideals whose seventh power meets these ambiguous classes would be a new arithmetic input. The acceptance gate sum_(t~T) N6(t)=O(T^4), or a sufficient bound on N7, and the wider nonsquare-leading 7-torsion average remain open.
