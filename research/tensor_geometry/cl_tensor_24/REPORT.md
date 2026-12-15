# CL-TENSOR-24: physical off-diagonal pairs, common-modulus sieve, and closure gate

Status: **EXACT_PHYSICAL_DIFFERENCE / LINEAR_BOUNDED_RATIO_PAIRS / SHARED_SIDE_PRIME_SUBLINEAR / GENERIC_PAIR_COUNT_OPEN**.
Parent: CL-TENSOR-23 `86e2467794e2df05f798fb451632236d0759279c`. This is the final scoped continuation before a separate proof audit. It proves a log-free linear estimate for off-diagonal pairs with bounded reduced modulus ratio, including all distinct same-modulus pairs, and a sublinear estimate for pairs sharing a prime in the same physical coordinate. It gives the explicit generator of the seventh-power difference ideal in terms of both original witnesses. The generic off-diagonal estimate and the linear balanced full bound remain open. The broad unrestricted 7-torsion mean is a different, larger problem. No Lean certification, priority claim, or independent peer review is made.

## 1. Domain and why the pair count is sufficient

Let T=X^(1/4). Keep the CL-13/23 full-equation domain:

    T^2/2 <= t^2 <= 3T^2/5,
    a r^2+b s^2=4t^7, X<=ab<2X,
    r,s distinct primes in [X^(5/8)/5,X^(5/8)/4],
    gcd(abrs,t)=1, gcd(rs,70)=1,
    a r^2<=b s^2, each term <4t^7.

Thus a,b are comparable to T^2, r,s to T^(5/2), and t to T. Write h=gcd(a,b), A=a/h, B=b/h, M=AB, K=4t/h, eps=gcd(2,t^3), Delta=-4M/eps^2. As in CL-19/21, h divides 4, gcd(h,t)=1, and gcd(K,M)=1 for sufficiently large T. Finite exceptional T can be absorbed in absolute constants. The arguments in sections 3-4 need only the physical equation, comparable bands, primality and unit assumptions; they do not depend on a quadratic-order convention.

For an ordered coefficient pair (a,b), let m_(a,b) be the number of full witnesses with those coefficients, including all t and all allowed orientations. Define P_all=sum_(a,b) m_(a,b)(m_(a,b)-1). P_all counts ordered distinct pairs. There are O(T^4)=O(X) possible (a,b), and m<=1+m(m-1) for any positive integer m. Hence

    N_full(X) << X + P_all.                                  (1)

One can instead split by eps and the bounded carry-ideal configurations below, leaving O(X) fibers. An O(X) estimate for the resulting off-diagonal count suffices. The new pair estimates hold for the larger exact-coefficient fibers, so no ambiguity in the local twist matters for those bounds. They do not establish O(X) for all pairs.

## 2. Exact difference generator retaining the physical primes

For two full witnesses with fixed A,B,h,eps, fix also the actual residual carry ideal C0 in the odd case, of norm 4/h. For even t the CL-21 identity already cancels the parity correction, and take C0=O of norm one. Denote nu=N(C0), and I_i=L_(t_i) the primitive invertible norm-t_i roots in the original order. The CL-20/21 identities give

    (zeta_i)=R_A I_i^7 C0,
    zeta_i=(A r_i+s_i sqrt(-M))/eps,
    R_A^2=(A),  C0 conjugate(C0)=(nu).

Let g be the rational content of I_1 conjugate(I_2), equivalently their common oriented divisor in the sense of CL-23. Then Q0=I_1 conjugate(I_2)/(g) is primitive, N(Q0)=n=t_1 t_2/g^2. Its principal seventh power has the **specified** generator

    xi=zeta_1 conjugate(zeta_2)/(A nu g^7)
      =[A r_1 r_2+B s_1 s_2+(r_2 s_1-r_1 s_2)sqrt(-M)]/(eps^2 nu g^7).

Indeed the principal ideal of the numerator is (A nu) (I_1 conjugate(I_2))^7 by ideal multiplication; all ideals involved are invertible. After dividing, (xi)=Q0^7 is integral, so xi is an order integer. Write xi=(x+y sqrt(Delta))/2. Then

    x=2(A r_1 r_2+B s_1 s_2)/(eps^2 nu g^7),
    y=(r_2 s_1-r_1 s_2)/(eps nu g^7),
    x^2+|Delta| y^2=4(t_1 t_2/g^2)^7.                     (2)

The displayed divisions are exact integers, including at 2. In the even case this uses the order of discriminant -M and eps=2; in the odd case it uses the original order of discriminant -4M, even when that order is nonmaximal. For distinct physical tuples in this fixed fiber, y!=0: equality of positive primitive slopes implies r_1=r_2 and s_1=s_2, and the equation with fixed a,b then forces t_1=t_2. Thus Q0 is nonidentity and its norm obeys the prior seventh-power norm gap. Formula (2) also proves the more specific constraint that y is the actual cross determinant divided by the specified denominator, not a free variable in a generic torsion norm equation. In particular |y|<<T^5/g^7. This retains the original two prime pairs and fixes the generator sign by x>0. It does not count all solutions of (2) by itself.

## 3. Log-free linear count for bounded reduced modulus ratio

Let P_{>=G}(X) count ordered distinct full witness pairs with identical physical coefficients a,b and m=gcd(t_1,t_2)>=G, where 1<=G<=T. The following estimate holds with absolute constants for the fixed bands above:

    P_{>=G}(X) << T^12 G^(-8) log(2G)/log(2T)
                << T^12 G^(-8).                          (3)

Consequently for any fixed W>=1 the pair sector

    max(t_1/m,t_2/m)<=W

has count O_W(X), including every distinct pair with t_1=t_2. The unnormalized threshold G~T has no divisor or logarithmic loss. The proof counts the physical cross products, using primality for both the bounded factorization multiplicity and an elementary upper-bound sieve. No class-group equidistribution or independent ideal orientations are assumed.

### 3.1 Exact common-modulus splitting

Put U=r_1 s_2, V=r_2 s_1, p=U-V, q=U+V. All U,V are positive odd semiprimes of size O(T^5), with all prime factors in the prescribed large-prime band. Distinct tuples in the fixed coefficient fiber have p!=0, by primitive slope uniqueness. Subtract the full norm equations after multiplying by s_2^2 and s_1^2 respectively:

    a p q=4(t_1^7 s_2^2-t_2^7 s_1^2).

Because gcd(a,m)=1, m^7 divides p q. For each odd prime ell dividing m, gcd(UV,ell)=1, so ell can divide only one of p,q; the entire power ell^(7 v_ell(m)) goes to that factor. At 2, if 2 divides m, both p and q are even with min(v_2(p),v_2(q))=1 (their difference/sum is twice an odd integer). Allocate 2 to that factor and 2^(7 v_2(m)-1) to the other. Thus there are at most 2^omega(m) splittings

    d_- d_+=m^7, d_-|p, d_+|q,
    p=d_- i (i!=0), q=d_+ j (j>0).

These splittings are unique for a given eligible p,q, even at 2. For a fixed split, |i|<=C T^5/d_-, 1<=j<=C T^5/d_+. If either box is empty there is no contribution. Otherwise their lengths have product O(T^10/m^7); one of the two has length at least c T^(3/2), since m<=T. Signed i is treated as two intervals. Fix the shorter coordinate. The longer coordinate, say l, lies in an interval of length L >= c T^(3/2) and 2U is an integral linear polynomial d l+b0 with d equal to d_- or d_+. Every odd prime not dividing m is coprime to d. For every such prime <=z=floor(T^(1/8)), the physical condition that U is the product of two large primes forbids one residue of l. This sieve condition ignores the additional primality condition on V, hence is a valid upper count.

### 3.2 Elementary sieve lemma, with uniform modulus dependence

For any interval of L consecutive integers and a linear polynomial d l+b0 with d dividing m^7, sieve out the single root at each prime ell<=z with ell coprime to 2m. Let D_z be the squarefree integers k<=z coprime to 2m. Define

    G_z=sum_(k in D_z) 1/phi(k),
    y_k=mu(k)/(phi(k) G_z),
    lambda_d'=d' sum_(k in D_z: d'|k) mu(k/d') y_k.

Here d' is a sieve index, not the coefficient d of the linear polynomial. By finite Mobius inversion, lambda_1=1 and sum_(d' multiple of k) lambda_d'/d'=y_k. For a surviving integer, the divisor sum over d' in D_z dividing the polynomial equals one, because no nonidentity squarefree d' can divide it. The number of survivors is bounded by the sum of the squares of these divisor sums over the interval. CRT gives one congruence class modulo lcm(d',e') when both divisibilities are required, since the coefficient is coprime to 2m-complementary primes. Its count is L/lcm(d',e')+O(1). Expanding the square, use gcd(d',e')=sum_(k|d',k|e') phi(k) to get

    sum_(d',e') lambda_d' lambda_e'/lcm(d',e')
       = sum_(k in D_z) phi(k) y_k^2 = 1/G_z.

Also |lambda_d'|<=d'/phi(d')<=d': write k=d' j and use multiplicativity of phi on the squarefree coprime factors, then bound the remaining sum by G_z. The total error is O((sum |lambda_d'|)^2)=O(z^4). Finally grouping integers n<=z, coprime to 2m, by their radical gives

    G_z >= sum_(n<=z,(n,2m)=1) 1/n
        >= (phi(2m)/(2m)) sum_(n<=z) 1/n.

The first inequality follows from sum_(rad(n)=k) 1/n = 1/phi(k); the second by factoring each n into its part supported on primes dividing 2m and its coprime part, then enlarging the sum of the former reciprocals to the convergent Euler product over those primes. Therefore the number of survivors is

    O(L * (2m/phi(2m))/log(2z) + z^4).

With z=floor(T^(1/8)) and L>=c T^(3/2), the error is absorbed and 2m/phi(2m)<=2m/phi(m). The bound becomes O(L (m/phi(m))/log(2T)). This proof supplies the log saving even when the long coefficient itself is very large. All estimates are uniform over the fixed short coordinate and m. The finitely small T are included by enlarging constants. No external analytic theorem is used in this sieve step.

### 3.3 Sum over the common modulus

For fixed m, at most O((T/m)^2) ordered pairs of moduli t_1,t_2 are possible; drop the requirement that the reduced moduli be coprime for this upper bound. For any split, multiply the sieve bound by the shorter-coordinate length. The pair (p,q) fixes U,V, and each of these products of two primes has at most two ordered prime factorizations, giving at most four quadruples (r_1,s_1,r_2,s_2). Given that quadruple and t_1,t_2, the two physical linear equations in a,b have nonzero determinant p q. They recover at most one coefficient pair; its integrality, positivity, bands and orientation can be checked afterwards. Hence, without any count of coefficient choices, the total at m is

    << T^12/(m^9 log(2T)) * 2^omega(m) m/phi(m).

To sum, write F(m)=2^omega(m)m/phi(m). With tau the divisor function, define w squarefree-supported multiplicative by w(1)=1 and w(ell)=2/(ell-1). Then F<=tau*w pointwise, as is verified on prime powers: F(ell^e)=2+2/(ell-1) and (tau*w)(ell^e)=e+1+2e/(ell-1) for e>=1. Since sum_d w(d)/d=prod_ell(1+2/(ell(ell-1))) converges, the elementary bound sum_(n<=Z) tau(n)<<Z log(2Z) yields sum_(m<=Z)F(m)<<Z log(2Z). A dyadic sum gives sum_(m>=G)F(m)/m^9<<G^-8 log(2G). This proves (3). For bounded reduced ratio, m>=cT/W, giving O_W(T^4). It is also possible to quote the explicit uniform cost O(W^8 X) for W in the meaningful range 1<=W<=cT, adjusting the absolute band constant; at W growing this no longer yields a linear estimate.

This result covers all coefficient-fiber pairs with equal t, even when they choose different local prime orientations. For distinct moduli with small gcd the bound deteriorates quickly; no assertion is made that those pairs are rare. Counting arbitrary torsion representatives of norm t_1 t_2/g^2 instead of U,V would lose the sieve input and the uniqueness of the coefficient solution.

## 4. Shared physical prime in one coordinate

Let P_side(X) count ordered distinct full pairs with the same coefficients and r_1=r_2 or s_1=s_2. Then, for every epsilon>0,

    P_side(X) <<_epsilon T^(2+epsilon)=O_epsilon(X^(1/2+epsilon)). (4)

Proof for r_1=r_2=r. The equations imply

    b(s_1-s_2)(s_1+s_2)=4(t_1^7-t_2^7).

Distinctness forces t_1!=t_2 and s_1!=s_2. For fixed ordered t_1,t_2, the nonzero integer on the right has magnitude O(T^7). Its positive ordered factor triples, after fixing the sign, recover at most O_epsilon(T^epsilon) triples (b,s_1,s_2), by the elementary divisor bound. For each such triple, the positive integer 4t_1^7-b s_1^2=a r^2 is O(T^7). At most one prime r of size comparable to T^(5/2) can have square dividing that integer, since two distinct such primes would force a divisor of size >>T^10. Once r is known, a is fixed. Summation over the O(T^2) modulus pairs proves the result, and swapping the coordinates proves the other case. The exponent epsilon is rescaled when changing from T to X. This proof does not apply to a cross-coordinate equality r_1=s_2 when a and b differ. The example with all prime coordinates in the regression below exercises the exact shared-side factorization, outside the balanced ranges.

## 5. Global comparison and remaining closure problem

For reference, squaring the CL-22 compatible product bound before summing gives an unconditional **inherited-input** upper bound on the entire off-diagonal count. At fixed (h,M,eps) in the full domain there are O(1) actual residual configurations. The total full root/witness count is O_epsilon(X^epsilon |Pic(O_Delta)[14]|^(1/2)) because h|4, by CL-22 (7). Squaring this bounds every ordered pair at fixed product, hence also the subset with identical a,b. By CL-21/22, |Pic(O_Delta)[14]|<<_epsilon X^epsilon H(D0) with H(D0)=|Cl(O_D0)[7]|. Using the same published Heath-Brown–Pierce first moment as CL-22, namely sum_(|D0|<=Z) H(D0)<<_epsilon Z^(21/16+epsilon), and summing over conductor f>=F with |D0|<<X/f^2 yields

    P_all(X; f>=F) <<_epsilon X^(21/16+epsilon) F^(-13/8). (5)

Here f is the common conductor in the fixed-order subfibers. For the larger coefficient fibers with possibly different parity conventions one can use either of the two conductors, differing by at most a factor of two, or Cauchy-Schwarz across the two parity parts. The first-moment input is the exact historical HBP theorem cited in CL-22, not a new literature verification or a claim that it is the strongest available general result. This is a consistency bound, not an improvement to N_full: CL-22's first count still gives the stronger N_full<<X^(37/32+epsilon). Formula (3) becomes stronger than (5) with F=1, up to epsilon, when G>=T^(27/32), since 12-8*(27/32)=21/4. At G~T it is linear. Formula (4) handles a separate sparse pair family. Neither bound controls generic small-gcd pairs having no shared same-side prime.

**Closure gate.** The remaining sufficient target is an O(X) sum of ordered off-diagonal pairs in the fixed ambiguous coefficient and residual fibers, with small common modulus and no same-side shared prime. Equation (2) gives their exact principal generator and the cross-product identities in section 3 keep both prime pairs. The generic estimate requires an additional arithmetic saving on that locus. The sample has zero off-diagonal pairs and cannot validate a singleton theorem. The inherited full bound remains X^(37/32+epsilon), the stronger lower gate sum N6(t)=O(X) for arbitrary carry remains open, and the original nonsquare-leading class-group problem is wider still. No new independence assumption has been introduced. The appropriate next action is a bounded final proof audit and attempt at this residual estimate, with a negative-result closure if it does not succeed, rather than another sequence of equivalent reformulations.

## 6. Exact finite controls and reproducibility

The script authenticates all 7,607 lower tuples and all 59 full tuples using the pinned CL-13/14 nested hashes. For each full tuple it checks the actual full ideal factorization and the diagonal specialization of (2); it groups by exact (a,b) and separately by the actual fixed twist. Every observed full coefficient fiber is a singleton (7, 7, 18, 27 in the four nonempty full windows). There are zero observed off-diagonal pairs, and thus no empirical coverage claim about the new asymptotic off-diagonal sectors.

To exercise the missing nonzero branch, four exact synthetic full norm groups, outside the original balanced bands, yield 27 distinct unordered difference-ideal checks, including 11 even-order pairs, four same-modulus pairs and 15 with nontrivial oriented common divisor. Some coordinates are composite; these test the algebraic identity rather than the large-prime hypotheses. One pair has all prime coordinates and shares r=13, with (t,a,b,r,s)=(48,353006471,1,13,1512817) and (30,353006471,1,13,166799). It tests the identity in section 4 and both parity-2 ideal orientations. It is not a genuine balanced witness. The synthetic groups are stored in study.py and their exact difference certificates in receipt.json.

Independent finite controls on prime products of odd primes <=257 give 69,893 collisions of squared residues modulo m^7 (2<=m<=18), 68,670 with both assigned divisors nontrivial, and 269,357 bounded ordered prime factor reconstructions. Another 52,786 direct odd-unit comparisons check the split union against the unsplit congruence, including m=1. The small prime-product boxes do not exercise an odd composite m with both assigned factors nontrivial; the proof handles this case by CRT. The sieve regression checks 60 exact rational weight systems, 720 linear progressions with 80,880 integer positions, the exact main quadratic form and error bound, the harmonic lower bound, and 10,000 weighted divisor-majorant cases. All four Python unit groups passed. These are finite exact regressions, not formal certification of the asymptotic proof.

The complete default receipt takes only the cached witness audit and these independent controls; it does not repeat CL-13's 178,926,732 prime-pair/t instances. The source and cache dependencies are copied byte-for-byte from CL-23. Python 3.10+ standard library only; no GPU or random sampling. Run from this directory:

    sha256sum -c SHA256SUMS
    python study.py -v
    python study.py --receipt > replay.json
    cmp receipt.json replay.json

No Lean/Lake executable is available here. The incomplete independent largest lower-carry reference replay remains an inherited limitation, as does independent verification of DeepMind's original manuscripts/formalization. The new proof uses elementary integer identities and the explicit sieve argument, plus the inherited HBP input for comparison (5). The final audit should distinguish written theorems, conditional implications, and empirical regressions and should preserve the open generic gates.
