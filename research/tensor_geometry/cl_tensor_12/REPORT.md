# CL-TENSOR-12: diagonal-free ratio energy and the second lower projection

Status: **LOWER_PROJECTION_LINEAR / SQUARED_PRIME_RATIO_NEAR_INJECTIVE / DIAGONAL_FREE_CAUCHY_BARRIER / GENERIC_SIGNED_COUNT_OPEN**. Parent: CL-TENSOR-11 `4aef8779ed2f17ef5ed9e391b22c846733a84502`. Written elementary proofs, not Lean-certified or independently peer-reviewed. This attacks the balanced unit-cofactor square-leading 7-torsion sector. The full 7-torsion average remains open.

## 1. Arithmetic diagonal removal

Retain CL-11's balanced t~T=X^(1/4) band, primes r,s in [X^(5/8)/5,X^(5/8)/4] coprime to 70t, and q=t^6, d=t^5. Then the prime maximum Rmax satisfies 2Rmax^2<d, since sqrt(X)<=2t^2. For the separable envelope let A_t contain the integers coprime to t in a fixed interval [c t^2,C t^2] containing the actual coefficient band; P_t is the eligible prime interval. Write A=|A_t| and R=|P_t|. This envelope drops product, orientation and sum-window constraints; a bound for its negative count is sufficient for the actual W_t count.

For m=d or q, set F_m(z)=# ordered distinct coefficient pairs (a,b) with a/b=z mod m; G_m(z)=# ordered distinct prime pairs (r,s) with (r/s)^2=z mod m. These functions are inversion invariant. Their correlations C_+(m)=sum F_m(z)G_m(z) and C_-(m)=sum F_m(z)G_m(-z) count the two signs of a r^2=+/- b s^2 mod m. The negative congruence cannot contain a=b or r=s because a+b<m and r^2+s^2<m. For the positive congruence either equality forces the other. Thus the full positive count is AR+C_+ and the full negative count is C_-. All three elementary diagonals are removed before taking any spectral norms.

Writing U_m(chi)=|sum_a chi(a)|^2-A, V_m(chi)=|sum_r chi(r)^2|^2-R, orthogonality gives C_-(m)=sum_chi chi(-1) U_m(chi)V_m(chi)/phi(m), and C_+(m) is the same with parity weight 1. Their marginal normalized squared norms equal E_A(m)=sum_z F_m(z)^2 and E_P(m)=sum_z G_m(z)^2.

## 2. Uniform squared-prime-ratio energy theorem

For j=5,6,

    E_P(t^j)=R(R-1)+O(2^omega(t) t^(10-j)),

with nonnegative error. The relative collision excess at q=t^6 is O_epsilon(t^(-1+epsilon) log^2 t), since R is of order t^(5/2)/log t by the prime number theorem. Thus the squared-ratio map on ordered distinct prime pairs is asymptotically near-injective in the collision-energy sense.

Proof: a collision gives x^2=y^2 mod t^j, x=r s', y=r' s, positive unit semiprimes <=B=Rmax^2=O(t^5). Equality x=y forces identical primitive pairs, giving R(R-1) diagonal quadruples. Otherwise x-y and x+y are nonzero. Each odd prime-power component ell^(je) divides exactly one of these factors, since their gcd is prime to ell. At the prime two, both x,y are odd, and exactly one factor has 2-adic valuation one, so assign 2 to it and 2^(je-1) to the other. There are at most 2^omega(t) assignments D_- D_+=t^j, D_-|x-y, D_+|x+y. The number of nonzero multiples for each assignment is O(B^2/(D_- D_+)); the pair of factors determines x,y, and each semiprime has at most two ordered prime decompositions. This proves the bound uniformly for even and composite t. If an odd prime-power component exceeds 2B, or the 2-power component divided by two exceeds 2B, collisions of distinct pairs are impossible. In particular prime t has exactly R(R-1) at q for large t.

## 3. A second linear projection and the remaining spectral barrier

The projection of the q=t^6 expansion onto characters through d=t^5 equals C_-(d)/t. On the actual curved W_t the same projection is N_d(t)/t. CL-10's Farey separation and root average prove N_d(t)<<t^4; the same proof bounds the separable C_-(d)<<t^4. For fixed coefficients each unit quadratic root modulo d has O(1+Rmax^2/d)=O(1) primitive prime fractions in the fixed real interval. The nonnegative quadratic-root majorant, product of (1+(-ab/ell)) at odd primes and factor four at 2, has mean one apart from that constant over a period dividing rad(t)<=t when summed over b at fixed unit a. The full coefficient rectangle costs O(t^4). Thus the projection is O(t^3) per t and O(T^4)=O(X) across the balanced window.

On characters modulo q not factoring through d, the exact normalized marginal norms satisfy

    E_A^hi = E_A(q)-E_A(d)/t = (1-1/t) E_A(q),
    E_P^hi = E_P(q)-E_P(d)/t
           = R(R-1)(1-1/t)+O(2^omega(t)t^4) ~ R^2.

The coefficient energy is unchanged between d and q because coefficient cross-products O(t^4) are smaller than d. Also E_A(q)<<t^4 log(2t) for all t and E_A(q) is of order t^4 log t for prime t. Indeed a reduced positive fraction u/v of height H=max(u,v) has at most O(t^2/H) scalar multiples in the coefficient band, and each dyadic height block contains O(H^2) such fractions. For the lower bound at prime t, take dyadic H<=t/3 and coprime u!=v in [H,(1+eta)H] for small fixed eta so that their common scaling interval has length comparable to t^2/H. There are >>H^2 coprime pairs for large H by the elementary Möbius count (quadratic main term and O(H log H) error). Since u,v<t and the scaling interval length is >>t, excluding nonunit scalars removes at most a 1/t fraction plus rounding. Every dyadic block contributes >>t^4. Summing the disjoint blocks proves the lower bound.

Consequently the Cauchy-Schwarz RHS from the two exact marginal high-character norms, *after* subtraction of the diagonals and nested projection, is of order

    sqrt(E_A^hi E_P^hi) ~_order t^(9/2)/sqrt(log t)

on prime t. The required per-t scale is t^3. Summing this RHS on prime t in the band already costs order T^(11/2)/log^(3/2) T. This is an obstruction to this particular unsigned norm-based estimate, not a lower bound on the actual signed count. Near-injectivity of one ratio set does not bound its negative overlap with the other set. The result does not prohibit more refined energy or cancellation arguments.

## 4. Restricted deterministic lower-count bounds

For either coefficient with squarefree kernel <=L there are O(t sqrt(L)) choices (write a=h v^2 and sum h<=L). At fixed a the root average over b is O(t^2), as above. This sector costs O(T^4 sqrt(L)); fixed L, including a square cofactor, gives a linear bound for the lower-congruence count. This restriction is not a generic property of genuine fundamental products.

For the actual lower W_t with h=gcd(a,b)>=t, the unit condition allows cancellation of h in the modulus t^6. Since h divides the integer carry k with 3t<k<5t, h<=5t. The primitive coefficient pair lies in a box of length O(t), over which the same periodic root majorant gives O(t^2) total roots. Each such root permits at most O(1) prime pairs by Farey separation, and each primitive pair has at most 5t scalars. This is O(t^3) per t, O(X) in the window. In the full unit equation h|4t and gcd(h,t)=1 imply h|4; this large-content sector is lower-model surplus.

## 5. Exact finite data

C++17 floor-sum enumeration at t^5 uses the carry interval 3t^2<k<5t^2. The t^6 subset has k divisible by t, and the t^7 subset k=4t^2. Every nested witness set matches the pinned CL-10/11 hash and full witness list on the five completed cuts.

| X | N5 | N6 | N7 | sum N5/t |
|---:|---:|---:|---:|---:|
| 2^16 | 1 | 0 | 0 | 0.083333 |
| 2^20 | 96 | 0 | 0 | 4.123188 |
| 2^24 | 1907 | 37 | 0 | 40.238569 |
| 2^26 | 10119 | 150 | 7 | 152.136589 |
| 2^28 | 46456 | 485 | 7 | 492.134232 |

3,937,860 prime-pair/t instances; 58,579 t^5 witnesses, 672 t^6 witnesses, 14 full witnesses; 31,590 floor-sum tests and 3,120,520 exhaustive carry checks in the first two cuts. The 2^30 t^5 scan timed out and is excluded. All five finite aggregate N6-minus-projection residuals are negative; no asymptotic sign is established. There are 24 repeated squared-slope edges among the nested records, zero collisions of distinct prime pairs on those residues, 13 edges with one square cofactor, zero with h>=t. The repeated slopes are coefficient scalings on the same primitive ratio.

Nine independent separable diagnostic boxes a in [t^2,2t^2), t=11,17,23,31,35,42,47,60,72, use the actual prime band at X=ceil(400t^4/121). Direct sparse product-residue histograms and ratio correlations agree at both moduli and signs across 1,724,172 products. All nine have zero off-diagonal prime-ratio collisions at t^6; t^5 has 56,684,528 at t=42,60,72 respectively. These are finite diagnostics in smaller separable boxes, not counts in W_t. Exact split certificates include even t. Four Python unit groups passed. An initial tiny-box test used t too small for the stated short-product condition; restricting test t to 11,12,13,15 resolved that precondition.

## 6. Reproduction

The committed study.py and lower_projection.cpp match the local source blobs byte for byte. The unchanged parent summary and original projection.cpp are included. receipt.json.gz contains the exact full local JSON receipt; decompress it before checking SHA256SUMS:

    gzip -dc receipt.json.gz > receipt.json
    sha256sum -c SHA256SUMS
    python study.py -v
    python study.py --receipt > replay.json
    cmp receipt.json replay.json

Python 3.10+, GCC-compatible C++17 and Boost.Multiprecision headers. All five original constituent scans completed. Extracted-archive replay of cuts 16,20,24 and all nine separable boxes matched exactly; the monolithic five-cut archive replay timed out. The full local archive, including the longer report and uncompressed receipt, has SHA256 936d3f44cc6ac7f2459a5f9c59603bc8bf66ef27f194dcb4638ed5c5eede5fa2. The remote bundle uses compressed receipt storage and this slightly condensed report. No GPU or randomness used. Lean/Lake absent; upstream DeepMind PDF inaccessible via web retrieval and raw GitHub DNS (curl 6).

The outstanding gate is sum_(t~T) N_(t^6)(t)<<T^4 on the original W_t. The new t^5 projection is linear. Generic signed high-character overlap, arithmetic rational reconstruction across t, and the broader nonsquare-leading class-group problem remain open. No full average theorem is claimed.
