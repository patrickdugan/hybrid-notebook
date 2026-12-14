# CL-TENSOR-22: compatible ideal-product packing and the half-moment saving

Status: **FOURTEENTH_POWER_COSET_PACKING / BALANCED_FULL_POWER_SAVING / CONDUCTOR_AND_HIGH_RANK_TAILS / EXACT_LOW_CONDUCTOR_ORDER_14 / GENERIC_LINEAR_OPEN**.
Parent: CL-TENSOR-21 `2b173a3a57ee7afbc87b51809a54a2bf98144b11`. This is independent written-proof research on the same restricted balanced, unit-cofactor, square-leading 7-torsion model. The main advance is an unconditional power saving on the **entire full-equation balanced sector** from its previous O(X^(5/4)) bound to O_epsilon(X^(37/32+epsilon)), using compatible products of the norm-t roots and a published 7-torsion first moment. This does not prove O(X), an improved mean for unrestricted quadratic 7-torsion, or the generic lower-carry bound. No Lean certification or priority claim is made.

## 1. Product packing in power-map cosets

Let O be any imaginary quadratic order of discriminant Delta, G=Pic(O), n>=1, and let S be a finite set of distinct primitive invertible integral ideals prime to Delta, each of norm <=Y, with [I]^n=a fixed for all I in S. Here prime to Delta means the absolute norm is coprime to |Delta|. Put H_n=|G[n]|. For every fixed positive integer j and every eta>0,

    |S| <<_(j,eta) Y^eta ((1+Y^j/sqrt(|Delta|)) H_n)^(1/j).   (1)

The constants are absolute apart from j and eta, in particular uniform over nonmaximal orders and their lattice shapes.

Proof. At each rational prime appearing in the norms of S, the prime is split and unramified, and exactly one of its two prime ideals divides each I in which it occurs. This follows from primitivity and unique factorization for ideals prime to the conductor. Choose one of the two orientations independently at each such rational prime. An ideal I is compatible with the choices with probability 2^(-omega(N(I))). Averaging gives an orientation choice with a compatible subset S' satisfying

    |S'| >= W(S) := sum_(I in S) 2^(-omega(N(I))).             (2)

This is a deterministic existence argument; conditional expectation constructs the choice without sampling. Every ordered j-fold product of elements of S' is primitive, invertible, prime to Delta and of norm at most Y^j, since no product contains both conjugate primes at a rational prime. Its class belongs to the single power-map fiber [J]^n=a^j, which contains at most H_n classes. The primitive-ideal packing lemma of CL-21 bounds the number of product ideals in each such class by C(1+Y^j/sqrt(|Delta|)): rescaling the complex ideal lattice makes its covolume sqrt(|Delta|)/2, and distinct primitive ideals give distinct primitive unoriented lattice directions. For any fixed product J, unique factorization bounds the number of ordered decompositions into j ideals by the j-fold divisor function tau_j(N(J)), obtained by distributing the valuation at each split prime among j slots. Therefore

    W(S)^j <= |S'|^j
      << (1+Y^j/sqrt(|Delta|)) H_n max_(N<=Y^j) tau_j(N).      (3)

The elementary divisor estimates for fixed j give (1), using (2) and absorbing powers of Y into arbitrary eta. No assumption about independence of the class locations is used. The independent orientations are only an averaging device for choosing a subset of a fixed actual family.

For prime norms and j=2, (2) retains at least half of S, and the ordered product multiplicity is at most two. Thus the stronger log-free bound

    |S| << ((1+Y^2/sqrt(|Delta|)) H_n)^(1/2)                  (4)

holds for that subfamily. In the strict range 4Y^4<|Delta|, write s=|S'| for a compatible prime-norm subset. For I != J in S', the quotient-class representative I conjugate(J) is primitive, of norm <=Y^2, and lies in G[n]. These s(s-1) ideals are distinct by their rational primes and the fixed orientations; none is O. Each has a different class, including from the identity, by the strict uniqueness part of the packing lemma. Hence

    s(s-1)+1 <= H_n.                                        (5)

This is an exact Sidon-type difference restriction. For composite norms the orientation argument and divisor loss in (3) are used instead; (5) is not asserted for arbitrary composite norms.

## 2. Apply packing to the norm-t roots, not just their squares

Keep CL-21 notation: T=X^(1/4), sqrt(X)/2<=t^2<=3sqrt(X)/5, D=t^3, ar^2+bs^2=kD^2, 3t<k<5t, X<=ab<2X, with balanced positive a,b comparable to t^2, distinct prime r,s comparable to t^(5/2), and all the stated unit conditions. Write h=gcd(a,b), A=a/h, B=b/h, M=AB, K=k/h, eps=gcd(2,D), Delta=-4M/eps^2=f^2 D0, g0=gcd(t,K), u=t/g0, v=K/g0. D0 is the fundamental maximal-order discriminant. In particular gcd(t,Delta)=1, 3u<hv<5u and gcd(uv,M)=1. The full equation is exactly u=1, k=4t, h|4.

For fixed h,M,eps and a residual configuration (u,v,L_u,C_v,P_2), CL-21 gives the exact identity

    [L_t]^14 = [L_u]^2 [C_v]^(-2) [P_2]^4 = a0,            (6)

where L_t is a primitive invertible norm-t ideal prime to Delta, L_u and C_v are primitive invertible ideals of norms u and v, and P_2 is the parity correction. This is an equation in the original order; the right side need not be principal. Hence all admissible L_t in this fixed residual configuration form a subset of one fourteen-power fiber. Take Y=sqrt(3/5) T. Then sqrt(|Delta|)>=sqrt(X)/h and

    1+Y^2/sqrt(|Delta|) << h.

Given L_t and this residual configuration, t is recovered from its norm, K=(t/u)v, the oriented factors L and C are determined, and the class of R_A is forced by the principal norm identity. The CL-20 ambiguity lemma permits at most two unitary divisors A of M (the two possible values are complementary); each resulting principal ideal has at most six generators. Thus at most 12 physical witnesses lie over each such root ideal, for fixed configuration. Formula (1) with n=14,j=2 gives

    N(X;h,M,eps,configuration)
       <<_eta X^eta sqrt(h |Pic(O_Delta)[14]|).           (7)

For the prime-t subset, (4) removes X^eta in (7). For odd t,h=1 the strict uniqueness hypothesis of (5) holds since |Delta|>=4X and Y^4<=9X/25.

For a denominator cutoff U>=1 (distinct from the cofactor B), the number of residual configurations with u<=U is

    << sum_(u<=U) 2^omega(u) sum_(v<=5u/h) 2^omega(v)
    << (U^2/h) log^2(2U).                                (8)

This is the CL-21 quadratic root count, including the possible conductor prime at 2. The inner sum is zero if 5u/h<1. Multiplying (7) by (8),

    N_(u<=U)(X;h,M,eps)
       <<_eta U^2 log^2(2U) X^eta h^(-1/2)
                   |Pic(O_Delta)[14]|^(1/2).             (9)

This is a square-root saving in the torsion size in place of the linear dependence in the earlier norm-square class packing. The estimate is for actual incidences across all t in the band; it is not a statement that all norm-t ideals in a field satisfy (6).

## 3. Aggregate half-moment transfer, including all conductors

Let H(D0)=|Cl(O_D0)[7]|. The elementary coprime kernel identity gives |G[14]|=|G[2]| |G[7]|. For every order, |G[2]|<=3 tau(|Delta|): a primitive reduced form in an order-two class is ambiguous, so in the usual canonical reduction convention it has b=0, b=a, or a=c. In the first case |Delta|=4ac; in the second |Delta|=a(4c-a); in the third |Delta|=(2a-b)(2a+b). Each case gives at most a divisor-size family. The argument holds for nonfundamental primitive forms, with the boundary forms included. By the ring-class kernel bound from CL-21, |G[7]|<=7^omega(f) H(D0). Thus, uniformly over |Delta|<=8X,

    |G[14]| <<_eta X^eta H(D0).                           (10)

All powers of X arising from fixed divisor factors can be absorbed into an arbitrarily small eta. For fixed h,eps the mapping M->(D0,f) is injective and |D0|<=8X/(h^2 f^2). Combining (9),(10) gives, for any conductor cutoff F>=1,

    N_(u<=U, f>=F)(X)
       <<_eta U^2 log^2(2U) X^eta
           sum_(h>=1) h^(-1/2) sum_(f>=F)
               sum_(D0 fundamental, 0<-D0<=8X/(h^2 f^2)) H(D0)^(1/2).   (11)

No average over nonmaximal-order classes or independence of conductor and field torsion is assumed.

Suppose an available first-moment estimate is sum_(0<-D0<=Z) H(D0)<<_eta Z^(mu+eta), mu>=1. By Cauchy-Schwarz and O(Z) fundamental discriminants, the inner sum in (11) is O_eta(Z^((1+mu)/2+eta)) (zero if Z<1). The h sum is convergent and the f tail is O(F^(-mu)). Consequently

    N_(u<=U,f>=F)(X)
       <<_eta U^2 log^2(2U) X^((1+mu)/2+eta) F^(-mu).     (12)

For a fully unconditional result, use Heath-Brown and Pierce, *Averages and moments associated to class numbers of imaginary quadratic fields*, Compositio Math. 153 (2017), Theorem 1.1, doi:10.1112/S0010437X1700728X, arXiv:1409.3177v2. Their first-moment exponent for prime ell=7 is mu=3/2-3/(2ell+2)=21/16. Their theorem is on squarefree radicands, equivalent here up to a constant in the discriminant cutoff. We use this published input explicitly rather than claim a new unrestricted torsion mean. It gives

    N_(u<=U,f>=F)(X)
       <<_eta U^2 log^2(2U) X^(37/32+eta) F^(-21/16).      (13)

In particular the entire balanced full sector satisfies N_full(X)<<_eta X^(37/32+eta). This is a power saving of 3/32 over the former X^(5/4) exponent, and cuts the excess over the required linear exponent from 1/4 to 5/32. It includes even t, composite t, all coefficient contents and all conductors in the model. For fixed U, F>=X^(5/42+delta) yields O(X^(1-21delta/16+eta)), so this conductor tail is sublinear for a sufficiently small eta. CL-21's earlier tail required F>=X^(5/26+delta). The cutoff with delta=0 still carries X^eta. For growing U, the displayed U^2 cost must be retained. Combining with earlier bounds is allowed, but no O(X) claim is made for the full sector or the generic lower count.

### A high-rank tail from the published higher moment

Theorem 1.5 of the same HBP paper gives, for ell=7 and q=48/13=(ell^2-1)/(2ell-1), the moment exponent mu_q=1+5q/16=28/13. For H>=R>=1,

    H^(1/2) <= R^(-83/26) H^(48/13).

Use this in (11), with the same convergent sums. We obtain

    N_(u<=U,f>=F,H(D0)>=R)(X)
       <<_eta U^2 log^2(2U) X^(28/13+eta)
                            R^(-83/26) F^(-43/13).      (14)

In particular for fixed U,F=1 and R>=X^(30/83+delta), this extreme-rank tail has bound O(X^(1-83delta/26+eta)). At the second moment alone the corresponding rank threshold would be X^(5/12+delta), using mu_2=13/8. These are bounds on the specified high-rank sectors, not assertions about where the actual witnesses concentrate. For bounded H the log-free CL-21 bound O(U^2 log^2(2U) X H) remains available; (13) is meant for the unbounded mean. At intermediate ranks (and at low conductors) an additional argument is required for linearity.

For comparison, merely taking more compatible products does not improve (13) with the same HBP first moment. With fixed j>=2 and Y comparable to T, the factor 1+Y^j/sqrt(|Delta|) is O(h T^(j-2)). Applying Holder to the 1/j power of H(D0) in (11)'s analogue gives exponent 5/4-3/(16j) in X, before any conductor improvement, minimized at j=2. The missing saving cannot be obtained simply by raising the product power in this particular first-moment packing argument.

## 4. Exact order fourteen in the low-conductor full locus

For full witnesses let I0 denote the extension of L_t to the maximal order. CL-21 gives [I0]^14=1 and [I0]^2 has exact order seven if |D0|>4t^2. We can now characterize its 2-primary twist. Assume D0<-4 so the field units are +/-1. Then the following are exact:

* If h=1 or 4, [I0]^7 is principal exactly when A or B is a square.
* If h=2, [I0]^7 is always a nonidentity element of order two.

Proof. The extension of R_A is an ideal whose square is (A). If it is principal with generator xi, then xi^2=+/- A, since the field units are +/-1. The positive square case requires A to be a rational integer square, and the negative square case requires the squarefree part of A to equal the positive squarefree radicand of the field. Since gcd(A,B)=1, the latter is equivalent to B being a square. Conversely, if A is a square, unique ideal factorization in the maximal order gives R_A^max=(sqrt(A)); if B is a square, use R_A R_B=(sqrt(-M)) and the same fact for B. This establishes the exact principal-class criterion for R_A^max.

For even t the full identity in CL-21 has C_v=P_2^2, which cancels the parity correction. For odd t,h=1 the norm-four carry ideal extends to the rational ideal (2) by CL-21, and for h=4 it has norm one. In all three cases [I0]^7=[R_A^max], giving the first assertion.

For h=2, t is odd, K=2t and gcd(K,M)=1, so A,B are odd. The two odd prime squares in Ar^2+Bs^2=2t^7 give A+B=2 mod 4 and M=1 mod 4. The norm-two C_v is self-conjugate, with C_v^2=(2). The seventh-power class is [R_A^max (C_v^max)^(-1)]=[R_A^max C_v^max]. Its square is principal. If this class were principal, a generator would have square +/-2A. The squarefree part of 2A is even, whereas the squarefree radicand of M is odd, and 2A is not a square. Neither square-root case can occur in the field. This proves the second assertion, including nonmaximal original orders.

Since h<=4, the balanced bands give min(A,B)>>T^2. If one is a square, f>=sqrt(min(A,B)): writing M=m0 s^2 with m0 squarefree, f is s or 2s in the odd convention and s in the even convention. Also |Delta|>=X/16, so f<cT with sufficiently small absolute c forces |D0|>4t^2 for large X. The principal-twist square cases are then impossible. Hence

    f<c X^(1/4)  implies ord([I0])=14                  (15)

for every full balanced witness (sufficiently large X). The condition ord([I0]^2)=7 alone would allow order seven as well; (15) rules it out on the actual low-conductor locus. This exact restriction uses the ambiguous factors and the norm-two twist. It does not by itself count order-fourteen norm-t ideals across fields; those are the remaining sparse incidences.

## 5. Exact computational regression

Python standard library only. `study.py` uses the CL-21 ideal certificate, authenticates the complete parent lower/full witness cache, and verifies (6) for each tuple, the orientation signatures of its norm-t ideal, ordered product norms and primitivity, product-power class equality, divisor multiplicity, and primitive class packing. All 7,607 observed residual configurations are singletons. This is a property of the existing restricted census, not an asymptotic singleton assertion. All 59 full roots extend to nonidentity classes of exact order fourteen in the maximal order, in 59 distinct fields, with a nontrivial seventh-power target. Seven have h=2. The previous theorem certified their squares at order seven. The new conductor threshold includes seven of these full witnesses (using the unnormalized threshold f^42>=X^5), versus one at the previous unnormalized threshold; this diagnostic omits the strict power margin.

| X | lower witnesses | full | exact maximal order-14 roots | full in new conductor threshold | old threshold |
|---:|---:|---:|---:|---:|---:|
|2^24|37|0|0|0|0|
|2^26|150|7|7|3|1|
|2^28|485|7|7|1|0|
|2^30|1710|18|18|0|0|
|2^32|5225|27|27|3|0|
|total|7607|59|59|7|1|

Two earlier cuts are empty. For independent finite controls, enumerate all unramified primitive ideals up to Y in 54 small-order/Y boxes (18 fundamental and nonfundamental order examples, including 7-torsion ring classes; Y=12,30,60). The exact power-coset grouping and conditional-expectation orientations give 202 product-fiber tests, with 10,443 ordered two- or three-fold products and 3,813 distinct product ideals summed across tests. The largest fiber contains 109 ideals and the largest product decomposition multiplicity is 36. There are another 116 prime-norm fiber tests with 1,368 ordered products, where multiplicity never exceeds two; the strict-packing quotient checks include nontrivial cases. Independent unit tests exhaust all orientation choices in tiny boxes and the strict prime-norm Sidon condition over a larger range of small orders. Complete reduced-class-group enumeration checks the 2,7,14 kernels, the ambiguous-form divisor estimate and the product-fiber class count. A separate exact maximal-order ambiguity regression checks 1,196 unitary divisors of small M, of which 678 have principal extension, and 220 applicable norm-two twists, all nonprincipal. Six unittest groups pass.

The experiments test the exact ingredients and reconstruct existing data; they do not certify the analytic asymptotic estimates. The saving in (13) is a written consequence of product packing and the cited published HBP first moment, not an inference from the sample or a new estimate on the unrestricted torsion mean.

## 6. Reproduction, scope and next gate

`ratio_parent.py` is byte-identical CL-21 `study.py`; all remaining parent sources, expected hashes and cache are inherited unchanged. Run

    sha256sum -c SHA256SUMS
    python study.py -v
    python study.py --receipt > replay.json
    cmp receipt.json replay.json

Python 3.10+, standard library. The complete default receipt audits the authenticated 7,607 lower and 59 full witnesses and the independent small-order controls. It does not regenerate the 178,926,732 underlying prime-pair/t enumeration. For that follow CL-13/14; the independent largest lower-carry reference timeout is an inherited limitation. Lean and the independent DeepMind manuscript/formalization audit remain outstanding.

The central remaining gate is now sharper: obtain a further factor X^(5/32) on the low-conductor full balanced incidence, especially the intermediate-rank fields where order-fourteen norm-t classes occur. A useful next target is to exploit (15) and the exact ambiguous split in the quotient-class geometry, or an averaged count of the difference classes of the primitive norm-t ideal family beyond the ordinary product packing. A general result must not assume compatible choices or norm ideals are uniformly distributed in the class group. For the stronger lower count the residual denominator u still grows; a saving uniform over the varying power-map targets of (6) is also required. The full general bounded average of imaginary quadratic 7-torsion is unproved by this work.
