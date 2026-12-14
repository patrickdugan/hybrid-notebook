# CL-TENSOR-21: residual carry ratios and maximal-order seventh-power incidence

Status: **RESIDUAL_RATIO_CLASS_TRANSFER / NORM_SQUARE_PACKING / MAXIMAL_ORDER_SEVEN_TORSION / CONDUCTOR_TAIL_SUBLINEAR / GENERIC_AVERAGE_OPEN**.
Parent: CL-TENSOR-20 `044d5388b38d59ecf68a49b69ffa427f489805ef`. This continues the restricted balanced, unit-cofactor square-leading 7-torsion sector. The main advance is an exact reduction of *every full witness*, including even t and nonmaximal orders, to a seventh-torsion class of the maximal quadratic order. We give a carry-denominator generalization and a uniform class-packing estimate. A classical published average bound yields a power-saving large-conductor sector; a trivial-torsion base field can contribute only in a much thinner tail. These are written proofs with finite exact regressions, not Lean-certified or independently peer reviewed. Neither the generic balanced-sector count nor the full bounded 7-torsion average is proved.

## 1. Exact residual-ratio decomposition, including even t

Keep CL-20's domain: T=X^(1/4), sqrt(X)/2<=t^2<=3sqrt(X)/5, D=t^3, a,b comparable to t^2, distinct large primes r,s comparable to t^(5/2), X<=ab<2X, and a r^2+b s^2=k D^2 with 3t<k<5t. Set h=gcd(a,b), A=a/h, B=b/h, M=AB, K=k/h, eps=gcd(2,D), d=D/eps, Delta=-4M/eps^2. All gcd and unit conditions of CL-20 apply, in particular gcd(ABrs h,t)=1 and gcd(K,M)=1 for sufficiently large T. All displayed counts are in this restricted enlarged model. Let O=O_Delta. The CL-20 exact identity is

    (zeta)=R_A L^2 C,  N(R_A)=A, N(L)=d, N(C)=K,
    zeta=(A r+s sqrt(-M))/eps,  R_A^2=(A).

Choose x=r/s mod D and rho=(A x+sqrt(-M))/eps. Write L_t=(t,rho), g0=gcd(t,K), u=t/g0, v=K/g0. Then gcd(u,v)=1 and

    3u < h v < 5u.                                             (1)

The prime-to-discriminant primitive norm-t ideal is L_t; t is prime to Delta because odd t is prime to 4M, while even t has eps=2 and M odd. Define L_g=(g0,rho), L_u=(u,rho). The same local orientations give L_t=L_g L_u. Since g0|d, the shared-orientation theorem of CL-20 gives C=L_g C_v for a primitive invertible ideal C_v of norm v. Let P_2=O for odd t, and P_2=(2,rho) for even t. In the latter case Delta=-M=1 mod 8, so 2 is split and unramified; the exponents of L_t^3 and L differ by exactly one at this same oriented prime. Thus L P_2=L_t^3 in both conventions.

**Theorem A.** The following ideal equality and its class consequence hold:

    (zeta) L_u P_2^2 = R_A L_t^7 C_v,
    [L_t^2]^7 = [L_u]^2 [C_v]^(-2) [P_2]^4.                  (2)

Proof: multiply R_A L^2 C by L_u P_2^2, using C=L_g C_v and L_g L_u=L_t. Squaring removes R_A because R_A^2=(A). More precisely the square gives the exact integral ideal equality

    (L_t^2)^7 C_v^2 = (zeta^2/A) L_u^2 P_2^4.

No use of independent class distributions is made. The algebra works in nonmaximal orders because only the split unramified factors of t are canceled; C_v remains an invertible ideal even at a possible conductor prime 2. In particular the rational denominator of K/t (in lowest terms) is u. For full witnesses k=4t, gcd(h,t)=1 and h|4, so u=1 and h v=4. Conversely u=1 implies k/t=h v is an integer in (3,5), hence full. For even t a full witness has h=1,v=4, C_v=P_2^2 (orientation at the shared split prime 2), so (zeta)=R_A L_t^7 and [L_t^2]^7=1 already in O. For odd t the class target is [C_v]^(-2) and the remaining norm is 4/h. This extends CL-20's odd-t identity to all parities and gives a bounded-denominator interpolation of the stronger lower count.

## 2. Uniform primitive norm-square packing

**Lemma.** Fix an imaginary quadratic order of discriminant Delta<0 and an invertible ideal class. The number of primitive invertible integral ideals in that class with norm <=Y is O(1+Y/sqrt(|Delta|)), with an absolute constant. If 4Y^2<|Delta| it is at most one.

Proof: take an integral invertible representative I. Every integral ideal of its class has the form (xi) I with xi in I^(-1); its norm is |xi|^2 N(I). The real plane lattice sqrt(N(I)) I^(-1) in the complex embedding has covolume sqrt(|Delta|)/2, since an invertible ideal has multiplicative covolume relative to O. Primitivity of an ideal is precisely primitivity of xi as a vector of this lattice (divisibility by a rational integer n>1 is equivalent to xi/n in I^(-1)). Select one such vector for each ideal. Two vectors giving distinct primitive ideals are not parallel, since parallel primitive vectors in a rank-two lattice differ only by sign. Their determinant is at least the lattice covolume, while their Euclidean lengths are at most sqrt(Y). Consecutive unoriented directions on the projective circle therefore have angular gaps at least sqrt(|Delta|)/(2Y), by the determinant formula and sin(theta)<=theta. A circle of length pi contains at most O(1+Y/sqrt(|Delta|)) such directions. If the covolume exceeds Y, two nonparallel vectors are impossible. This argument is uniform over all lattice shapes and does not assume reducedness of a norm-square ideal.

Apply the lemma to L_t^2: it is primitive since its unramified prime factors have just one local orientation. Its norm t^2 is at most 3sqrt(X)/5, while sqrt(|Delta|)>=sqrt(M)>=sqrt(X)/h. Thus a fixed class contains O(h) possible L_t^2 ideals throughout the whole t-window, and a single one for odd t,h=1. The ideal uniquely determines t and L_t: its norm is t^2, and its primitive square root is recovered by unique factorization at the unramified primes of t (or reduction of its HNF lattice modulo t). Given t,L_t and the residual tuple (u,v,L_u,C_v,P_2), we recover g0=t/u, K=g0 v, L_g and C=L_g C_v. By (2), the required ambiguous class of R_A is fixed. CL-20's two-to-one ambiguity lemma gives at most two possible unitary divisors A of M, even for squareful M. Each principal ideal then has at most six generators, and zeta recovers r,s uniquely for each A. Thus the multiplicity of the physical tuple per class is O(h). This counts across different t, unlike the fixed-t joint fibers of CL-20.

## 3. A bounded-denominator incidence theorem

Let N_{<=B}(X) denote the number of original lower witnesses with u<=B, B>=1, allowing both parity conventions. For fixed (h,M,eps) the right side of (2) is fixed by residual norm ideals L_u,C_v and P_2. The number of solutions for [L_t^2] to the seventh-power equation is at most |Pic(O_Delta)[7]|, since a nonempty fiber of an abelian group power map is a coset of its kernel. The preceding lemma and reconstruction give O(h |Pic(O_Delta)[7]|) witnesses for each residual configuration.

There are O(2^omega(u)) choices for L_u, O(2^omega(v)) choices for C_v and O(1) choices for P_2. Indeed gcd(uv,M)=1. A primitive integral invertible ideal of norm n in this order is given by a quadratic root modulo n in HNF, with at most two roots per odd prime power and a bounded number at 2 (CL-19); this includes the nonmaximal 2-adic case. The choices at different primes may be enlarged independently for an upper bound. For each u<=B, (1) gives v<=5u/h. Dropping coprimality in the summation and using 2^omega(n)<=tau(n), the elementary divisor sum bound gives

    sum_(u<=B) 2^omega(u) sum_(1<=v<=5u/h) 2^omega(v)
       << (B^2/h) log^2(2B).

The inner sum is zero when 5u/h<1. The factor 1/h cancels the class-packing cost. We have proved, uniformly in h,M and eps,

    N_{<=B}(X;h,M,eps) << B^2 log^2(2B) |Pic(O_Delta)[7]|.  (3)

Necessarily h<5B, by (1). For full witnesses one may use B=1 and h|4, obtaining the clean per-product bound O(|Pic(O_Delta)[7]|) over the entire t-window, including composite and even t. This is a different multiplicity bound from O(2^omega(dK)) at fixed t,K,M in CL-20. It saves the need to sum over all t if a usable class-group mean is available. It is not claimed to improve the unconditional generic O(T^5) balanced full bound, nor does it resolve large residual denominators u.

## 4. Exact maximal-order restriction for every full witness

Let Delta=f^2 D0, where D0 is the fundamental discriminant of the quadratic field and f is the order conductor. Extension of invertible ideals induces a homomorphism Pic(O_Delta)->Cl(O_D0). The primitive square L_t^2 extends to a primitive ideal of norm t^2 because t is prime to Delta and hence to f. Denote its field class by lambda.

**Theorem B.** Every full witness satisfies lambda^7=1 in the maximal class group. Furthermore if |D0|>4t^2 then lambda has exact order seven.

The even-t case is already proved by (2). For odd t, eps=1 and O=Z[sqrt(-M)], u=1, v=4/h. If h=4 the target is trivial. If h=2, C_v has norm 2 and M is odd by gcd(K,M)=1; its HNF root is unchanged by conjugation modulo 2, so C_v is self-conjugate and its square is (2) by invertibility. If h=1, C_v is primitive invertible of norm 4, with HNF (4,b+sqrt(-M)). Necessarily b is odd and M=3 mod 4 from the norm congruence. In the maximal order, sqrt(-M) is congruent to 1 mod 2: write M=m0 f0^2 with squarefree m0=3 mod 4 and odd f0; sqrt(-m0)=2w0-1. Both generators of C_v are therefore in (2) O_D0. Extension of an invertible integral ideal preserves its absolute norm: locally it is principal, and multiplication by the generator has the same determinant on the two rank-two order lattices. Hence the extension of C_v, of norm 4, equals (2) in the maximal order. In particular its class is principal. This argument does not require the class of C_v to be principal in O. In fact invertibility of a norm-4 HNF ideal here forces M=3 mod 8, as follows from primitivity of its norm form (4,2b,(b^2+M)/4). This gives an additional local diagnostic. Thus in every case the target of (2) extends to the identity, proving lambda^7=1.

If lambda were principal, a generator of the primitive integral norm-t^2 ideal would either be rational, which is impossible for t>1 by primitivity, or have nonzero imaginary coefficient in the maximal integral basis. The latter has norm at least |D0|/4. This proves the exact-order assertion. In particular for all conductors f below a fixed sufficiently small multiple of X^(1/4), the full witness forces nontrivial 7-torsion in the maximal field: |Delta|>=X/16 and t^2<=3sqrt(X)/5, so identity lambda can occur only when f>=sqrt(5/192) X^(1/4). The cutoff includes odd t with a nonprincipal order target and nonmaximal orders. This is a structural exclusion in the relaxed full count, not an estimate for the broader nonsquare-leading class-group problem.

## 5. Conductor transfer and the large-conductor tail

We use the classical ring-class exact sequence (Neukirch, Algebraic Number Theory, Chapter I, Propositions 12.9 and 12.11; or Cox, Primes of the Form x^2+ny^2, Chapter 7). Its kernel for extension to the maximal class group is the residue-unit quotient

    U_f=(O_D0/f O_D0)^times/(Z/f Z)^times

modulo images of global units. Since imaginary quadratic global units have order dividing 6, this last quotient leaves the size of its 7-torsion unchanged. CRT splits U_f over the rational prime powers of f. For p^e||f define

    b_p = 0 or 1 as follows:
    p!=7: b_p=1 iff p is unramified in the field and 7 divides p-chi(D0,p);
    p=7:  b_p=1 iff p is ramified in the field or e>=2.

Here chi is the quadratic splitting character, with the usual Kronecker convention at 2. The p!=7 assertion follows by reduction modulo p: principal-unit kernels are p-groups, and the residual scalar quotient is cyclic of order p-1 (split) or p+1 (inert), or has p-power order (ramified). At p=7 one can use the logarithm on the radical of the maximal local order: in the split and inert cases the radical is 7O_7, in the ramified case it is the maximal ideal of valuation 1/2. The log and exponential power series converge and are inverse there, since these valuations exceed 1/6. The 7-primary quotient is the additive radical modulo 7^e O_7+7Z_7. The embedded 7Z_7 is primitive in the radical as a rank-two Z_7-lattice (1 is not in the radical). Thus the quotient is cyclic, of order 7^(e-1) in the unramified cases and 7^e in the ramified case by index. This proves the exact local 7-ranks, including f=1. Put b7(f,D0)=sum b_p and W=7^b7. Then

    |ker(Pic(O_Delta)->Cl(O_D0))[7]|=W <= 7^omega(f),
    |Pic(O_Delta)[7]| <= W |Cl(O_D0)[7]|.                (4)

The inequality can be strict because a class of order seven need not lift to a class killed by seven. The finite regression below includes explicit strict cases. For full witnesses Theorem B shows that the field image of a class in the fiber is always 7-torsion. For each fixed residual configuration, the number of order classes in that fiber above any particular field class is at most W, by (4)'s kernel statement. Since the number of residual configurations at u=1 is bounded and h|4, we may strengthen (3) in the full case to

    N7(X;h,M,eps) << W ( |Cl(O_D0)[7]|-1 + 1_{|D0|<=12sqrt(X)/5} ). (5)

The indicator is a safe uniform upper bound on the possible identity class, not a claim that it contributes. It follows from t^2<=3sqrt(X)/5 and Theorem B. Formula (3) with (4) applies to the general bounded-denominator lower count as well.

### Consequences for the average

For fixed h and eps, the possible Delta correspond injectively to (D0,f) with |D0|<=8X/(h^2 f^2); h<5B and sum h^-2 converges. The elementary bound 7^omega(f)<=tau_7(f) implies sum_f 7^omega(f)/f^2<infinity. Therefore on the sector |Cl(O_D0)[7]|<=R, or under a hypothetical linear first-moment bound for those field classes, the aggregate from (3) is O(R B^2 log^2(2B) X) in the rank-bounded case, O(B^2 log^2(2B) X) under the linear first-moment hypothesis. In particular every fixed bounded-denominator and bounded-7-rank sector is unconditionally linear across all orders. This is a restricted statement: no bound is assumed for the rank-unbounded fields.

For a published unconditional large-conductor estimate use Heath-Brown and Pierce, *Averages and moments associated to class numbers of imaginary quadratic fields*, Compositio 153 (2017), Theorem 1.1, doi:10.1112/S0010437X1700728X. Their result, stated for squarefree radicands, implies sum_(|D0|<=Y, D0 fundamental) |Cl(O_D0)[7]| <<_eps Y^(21/16+eps). It applies also to a subfamily or a shorter nonnegative sum. Apply (3),(4) and sum f>=F>=1, using 7^omega(f)<<_eps f^eps and the convergent h-sum. Rescaling epsilon in the cited estimate and divisor bound gives

    N_{<=B, f>=F}(X) <<_eps B^2 log^2(2B) X^(21/16+eps) F^(-13/8). (6)

For example with B fixed and F=X^(5/26+delta), any fixed delta>0, this is O(X^(1-13delta/8+eps)), hence sublinear with a power margin for sufficiently small epsilon. At the unnormalized threshold F=X^(5/26) the stated estimate retains X^eps. This exponent improves on the direct fixed-product count that only gives the linear large-conductor threshold F roughly X^(1/4) up to divisor factors. We use the established HBP result as an explicit external input, not as a new mean theorem or a claim of the strongest current general estimate. The result includes every full witness with sufficiently large conductor, irrespective of t parity or the field's 7-rank. Most genuine fundamental witnesses have tiny conductor, so (6) primarily controls a relaxed-order surplus. No generic linear estimate is inferred.

Finally the full witnesses over fields with |Cl(O_D0)[7]|=1 are confined by Theorem B to f>=c X^(1/4), c=sqrt(5/192). For them the field factor in (5) is at most one, so the elementary bound sum_(f>=F) tau_7(f)/f^2 << F^-1 log^6(2F) gives the unconditional sublinear estimate

    N7(X; maximal field has trivial 7-torsion) << X^(3/4) log^6(2X). (7)

This conclusion uses no published torsion-moment bound. It is specific to the full equation. The general residual target need not extend to the identity, so the same trivial-rank exclusion does not apply to arbitrary lower carries. The remaining full primitive field sector still needs a saving among low-conductor nontrivial 7-torsion classes with a representative of norm t^2 in the specified band. The broader lower-congruence count also has unbounded u. No independence of these conditions is presumed.

## 6. Exact computational controls

The audit checks the byte-identical CL-20 parent and CL-13/14 witness hashes, with all 7,607 lower tuples and 59 full tuples. At every tuple it constructs the actual residual norm ideals, parity correction, both exact integral ideal equalities in (2), their independently reduced class identities, and the recovery of L_t from its square. It checks the maximal order discriminant and the precise residue-kernel weight; at every full tuple it independently extends the norm-square ideal and the target to the maximal order and computes their reduced classes and seventh powers. All 59 full tuples map to **nonidentity classes of exact order seven in 59 distinct maximal quadratic fields**. Eighteen of those full targets are nonprincipal in the original order but principal in the maximal order. Thirty-six full orders are nonmaximal; none of the 59 has a positive conductor-kernel 7-rank. This last fact is a finite observation, not a structural requirement. These are relaxed balanced witnesses; class certificates are not an enumeration of all 7-torsion elements in those fields or a statement that all 59 correspond to genuine reduced forms in the original discriminant band.

| X | lower | u<=8 | nonmaximal orders | positive kernel 7-rank | f^26>=X^5 | full field order 7 |
|---:|---:|---:|---:|---:|---:|---:|
|2^24|37|4|18|1|3|0|
|2^26|150|14|75|5|8|7|
|2^28|485|23|219|2|13|7|
|2^30|1710|64|835|22|41|18|
|2^32|5225|121|2521|43|107|27|
|total|7607|226|3668|73|172|59|

The two smaller cuts are empty. Only one of the 59 full tuples is in the unnormalized conductor tail f^26>=X^5. All observed class-packing fibers (for fixed h,Delta) are singleton sets of norm-square ideals. This is not evidence of an asymptotic sparsity theorem beyond the written packing estimate. The remaining generic sectors are quantitatively large in this restricted census; the finite conductor threshold is only a diagnostic, not the strict power-margin hypothesis of (6).

Five unittest groups pass. Independent controls include 63 local residue-unit quotient enumerations (plus three p=7 exponent-three tests), 84 complete reduced-class-group censuses of small orders, 45 primitive-ideal packing boxes (1,005 ideals in total, including classes with 12 distinct ideals), and 100 independent primitive invertible norm-2/norm-4 ideal extension cases. The local quotient counts agree exactly with the splitting-rank formula. In three small-order examples the torsion inequality (4) is strict: the field D0=-71 has seven 7-torsion classes, while conductors 13,29,49 each give W=7 but order 7-torsion size only seven (the total class numbers are respectively 98,196,392). Thus a product of independent kernel and field torsion counts is not an exact identity. The ratio certificate also passes a separate 672-witness prefix covering both parities and both full/lower cases. The actual field-order-7 certificates use exact reduced binary quadratic forms and HNF ideal arithmetic, with no floating root calculations or sampling.

## 7. Reproduction, limitations and next gate

From this directory run

    sha256sum -c SHA256SUMS
    python study.py -v
    python study.py --receipt > replay.json
    cmp receipt.json replay.json

Python 3.10+, standard library. `joint_parent.py` is byte-identical CL-20 study.py; all other parent sources and cache files are inherited unchanged. The complete receipt is regenerated from the authenticated cache, not by rerunning the 178,926,732 parent prime-pair instances. The incomplete independent largest lower-carry reference replay remains an inherited limitation. No Lean toolchain is available here; the upstream DeepMind manuscripts and formal archives remain independently unverified. The mathematical statements are written proofs and the finite checks are regressions, not formal certification.

Next: in the low-conductor full sector, count the actual order-seven maximal field classes that admit the required primitive square-norm ideal at norm t^2~sqrt(X), with the balanced prime coordinates and ambiguous factors retained. The class-packing argument removes t as an independent multiplicity within a class, and the parity/2-part descent removes the nonprincipal order twist in the maximal order. It does not count the incidence of these small square norms across nontrivial 7-torsion fields; applying a general upper bound for all such classes still loses a power. A useful direct target is a sparse norm-square representation estimate for this seventh-torsion locus, or an averaged small-norm representative bound in the low-conductor high-rank sector. For the stronger lower gate one additionally needs the generic residual-denominator region u growing with T. The required aggregate O(T^4) and full general 7-torsion average remain open.
