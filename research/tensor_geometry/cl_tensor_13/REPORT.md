# CL-TENSOR-13: dual rational reconstruction and weighted norm lattices

Status: **DUAL_CF_EXACT / KERNEL_SUBSECTORS_LINEAR / LARGE_CENSUS_REPLAYED / GENERIC_JOINT_DIGIT_OPEN**.

Parent: CL-TENSOR-12, `31d139a84d16fd925ceb3352b1883a63b3f86bc6`. This is written-proof research on the restricted balanced, unit-cofactor, square-leading 7-torsion sector. It proves a joint rational-reconstruction characterization, a weighted-lattice estimate on selected kernel families, and a lower-carry square obstruction. It supplies a faster exact census of the full restricted candidate set. It does not prove the required generic average, the full square-leading bound, or a general 7-torsion average. Lean/Lake are unavailable; these results are not kernel-certified or independently peer-reviewed. The upstream DeepMind manuscript audit remains outstanding.

## 1. Retain the exact parent domain

Write T=X^(1/4), t comparable to T, Q=t^7, and choose distinct primes r,s in [X^(5/8)/5,X^(5/8)/4], coprime to 70t. Retain t with 4t^4>=X and 25t^4<=9X. The coefficient variables a,b are positive, gcd(ab,t)=1, X<=ab<2X, a r^2<=b s^2, each side strictly below 4Q, and 3Q<a r^2+b s^2<5Q. Let N_j(t) count these tuples satisfying t^j|(a r^2+b s^2), j=5,6,7. In particular N_7 is the exact full equation with sum 4Q. Counts are unordered prime-pair counts with orientation recovered by comparing the two terms. Equality of the terms is impossible for sufficiently large t: distinct primes would give s^2|a, r^2|b and ab>=r^2 s^2, exceeding 2X. All numerical windows also satisfy this condition. The coefficients have bounded constant-factor ranges a,b ~ t^2. All estimates below allow the larger relaxed set as stated, and do not count all class-group witnesses.

CL-10/12 established sum_t N_6(t)/t=O(T^4) and sum_t N_5(t)/t=O(T^4). The missing stronger estimate is sum_t N_6(t)=O(T^4), or alternatively a suitable signed estimate for the full equation. We keep the two different projections distinct.

## 2. Exact dual continued-fraction theorem

Let q=t^j and fix an unordered pair r<s. Put x=r/s mod q (least positive representative), z=-x^2 mod q, h=gcd(a,b), A=a/h, B=b/h, and S=A r^2+B s^2. Orient the eventual witness by ordering its two terms. Because h is a unit modulo q, the congruence for the coefficient ratio is exactly B=A z mod q. The coefficient pair is primitive, so c=(Az-B)/q is an integer with gcd(c,A)=1. If 2AB<q, then

    0 < z/q-c/A = B/(q A) < 1/(2 A^2).

Legendre's continued-fraction criterion puts c/A among the convergents of z/q. Conversely every convergent with A>0 and positive remainder B=Az-cq satisfying the unit, coprimality, product and individual coefficient bounds yields exactly the corresponding primitive candidate. This includes the first convergent 0/1 when appropriate; the terminal zero remainder is excluded. For q>2P, P=2X-1, every primitive candidate with AB<=P is covered. This condition holds asymptotically for j>=5; the implementation uses explicit denominator enumeration outside the hypothesis (28 prime-pair instances at the smallest window). It does not impose a potentially false finite uniqueness assumption on primitive coefficient ratios. There can be multiple admissible convergents before all height and scaling filters are applied.

**Exact integer scaling interval.** For a primitive pair satisfying q|S, all its original coefficient pairs are recovered by multiplying both coefficients by an integer h coprime to t. With integer endpoints, its full range is

    L=max(1, ceil sqrt(X/(AB)), floor(3Q/S)+1),
    U=min(floor sqrt((2X-1)/(AB)), floor((5Q-1)/S),
          floor((4Q-1)/(A r^2)), floor((4Q-1)/(B s^2))).

Each h in [L,U] with gcd(h,t)=1 gives one witness, after the orientation swap if required. Conversely each original witness has exactly this decomposition. The square-root endpoints mean exact integer ceiling/floor, not floating rounding. This derives a reconstruction algorithm whose per-prime-pair main loop is the Euclidean algorithm, followed by reporting the actual candidates and scales; it avoids enumeration of all carries. For q=t^5, promotion to t^6 occurs precisely when t divides S/q, and promotion to t^7 precisely when t^2 divides S/q. The promotion condition is a property of the primitive ratio, unchanged by all its allowed scalar multiples. The final sum window forces the latter promoted sum to be 4Q.

### A simultaneous large-partial-quotient constraint

For a positive-remainder primitive convergent above, let R be the preceding Euclidean remainder and A_prev the preceding denominator (absolute value, allowing 0). The adjacent determinant identity gives q=A R+A_prev B, with A_prev<=A. Hence the next partial quotient d_next=floor(R/B) satisfies

    q/(AB)-2 < d_next <= q/(AB).

This is an exact integer inequality; the code checks it independently. Apply the same argument to x/q with numerator remainder r and denominator s, since r=x s mod q and gcd(r,s)=1. For q=t^6, 2rs<q for sufficiently large t and rs=O(t^5). Thus both the positive prime-slope reconstruction and the positive coefficient-ratio reconstruction must occur with next partial quotients at least a constant times t and t^2 h^2, respectively (after adjusting the constants for finitely many small t). For q=t^7 the scales rise to t^2 and t^3 h^2. This gives an exact joint Diophantine selection on x and -x^2 modulo q; the requirement includes the signs, the bounded denominator ranges, primality, and the scalar interval. Uniform distribution of either individual residue does not supply the required correlation bound. It is not claimed that the large-digit inequalities alone characterize a valid tuple.

One can express the unresolved count as a sum over units x mod t^6: reconstruct the positive balanced prime slope r/s and the positive primitive cofactor ratio B/A from x and -x^2, apply the exact scale count, and retain the original filters. The prime slope is unique when 2 max(r,s)^2<q, by the primitive determinant bound. For sufficiently large t, the bounded coefficient ratio is also unique because coefficient determinants are O(t^4)<q. The resulting weighted simultaneous-reconstruction problem is equivalent to the original lower count, not an independent estimate for it.

## 3. A weighted norm-lattice estimate for joint small squarefree kernels

For a lower witness at q=t^6 write a=d_1 u^2, b=d_2 v^2 with d_1,d_2 positive squarefree, and put g=gcd(u,v), D_*=d_1 d_2. The product D_* need not be squarefree when d_1 and d_2 share primes. Since a,b=O(t^2), u,v=O(t), whereas r,s are of order t^(5/2). For large t, the positive integers U=u r/g, V=v s/g are coprime: the large distinct primes r,s cannot divide u or v and gcd(u/g,v/g)=1. They are also units modulo q. Their norm satisfies

    d_1 U^2+d_2 V^2 = (k/g^2) q < 5 t^7/g^2,
    k=(a r^2+b s^2)/q in (3t,5t).

Since gcd(g,t)=1, g^2|k and g<=sqrt(5t). For a full witness k=4t, g^2|4 and hence g<=2. For each fixed pair d_1,d_2 and g, the slopes U/V lie among the unit roots of d_1 z^2=-d_2 mod q. There are at most 4*2^omega(t) such roots, by the elementary prime-power root count including the 2-adic factor.

**Angular separation lemma.** Fix a unit root z and a positive number K. The number of primitive positive integer vectors (U,V) with U=zV mod q and d_1 U^2+d_2 V^2<=Kq is at most 1+2K/sqrt(D_*). Proof: take the real vectors (sqrt(d_1)U,sqrt(d_2)V) in the positive quadrant. Distinct primitive vectors cannot be proportional. Their signed integer determinant U V'-U' V is a nonzero multiple of q, so the absolute scaled determinant is at least sqrt(D_*)q. Each scaled norm is at most sqrt(Kq), and thus the sine of the angle between distinct vectors is at least sqrt(D_*)/K. Their sorted successive angles lie in an interval of length pi/2<2. Since sin(theta)<=theta, the bound follows. If K<sqrt(D_*), there is at most one vector. This argument does not assume uniform lattice shapes or use an unproved averaged shortest-vector estimate.

Apply the lemma with K=5t/g^2. For fixed d_1,d_2,g, each vector determines at most one ordered prime pair and u,v: U has exactly one possible prime factor in the large prime band (its remaining factor u/g is O(t)), and likewise V. This injectivity uses the actual prime-band size. Summing over g gives

    N6(t;D_*<=L) << 2^omega(t) (sqrt(t) L + t sqrt(L)) log(2L),
    N6(t;D_*<=L,g=1) + N7(t;D_*<=L)
                   << 2^omega(t) (L+t sqrt(L)) log(2L).

Indeed the sum over g<=sqrt(5t) of 1+t/(g^2 sqrt(D_*)) is O(sqrt(t)+t/sqrt(D_*)), while g=1 or g<=2 costs O(1+t/sqrt(D_*)). The count of ordered positive pairs d_1 d_2<=L is O(L log(2L)), and the sum of 1/sqrt(d_1 d_2) over these pairs is O(sqrt(L) log(2L)), by elementary harmonic sums. Dropping squarefree restrictions in these last positive sums is harmless. For t~T, sum 2^omega(t)<=sum tau(t)=O(T log(2T)). Therefore:

* All lower witnesses with D_*<=T^(5/2)/log^2(2T) have aggregate O(T^4)=O(X).
* Lower witnesses with gcd(u,v)=1 and D_*<=T^3/log^2(2T) have aggregate O(X). The same joint-kernel cutoff gives O(X) for full witnesses without the gcd restriction.

These are new joint-squarefree-kernel bounds on the relaxed lower model. They are mainly useful for removing surplus raw candidates. For a genuine fundamental product ab, D_*>=ab/4 (the odd primes occur to exponent at most one, and the only possible square factor is at 2). Thus for sufficiently large T genuine fundamental balanced witnesses are outside the above joint-small-kernel sectors. In particular the estimates do not resolve the genuine large-discriminant primitive core. The geometry does not, by itself, save the missing factor on the entire coefficient box.

## 4. Integer obstruction at every sixth-power carry

For any lower witness with a r^2+b s^2=k t^6, suppose k a=w^2. Multiplying by k gives

    (k t^3-w r)(k t^3+w r) = k b s^2.

Both factors are positive and strictly less than 2k t^3. If s does not divide 2kt, it cannot divide both factors. Its full square therefore divides one factor. This requires s^2<2k t^3. On the balanced band s^2 is of order t^5, while k<5t gives 2k t^3=O(t^4), and s is a prime larger than k and t. This is impossible for large t. Symmetrically k b is not a square. This extends CL-09's full-carry square-product exclusion to every lower carry, even when k is not divisible by t. It imposes a necessary local square-class restriction on the lower spectrum, not a sufficient bound on its remaining mass.

## 5. Exact finite experiment

The C++17 implementation reconstructs primitive coefficients with continued fractions and computes the scalar intervals directly. All 61,548 finite C++ reconstruction tests pass against explicit denominator enumeration, including composite moduli and cases outside the continued-fraction hypothesis. Three Python unit groups independently check reconstruction, the weighted-lattice angle bound and unit-scalar promotion. The lower carry histograms and nested witness-set hashes match the complete five CL-12 cuts. For X=2^30, all nested witness-set hashes and full tuples match CL-10/11; the t=131 slice (1,825,005 prime-pair instances) also has an independent complete t^5 floor-sum replay. For X=2^32, the original integer CRT/inverse-square census independently agrees at all 151,263,807 instances for the full equation: 44 raw witnesses, 27 after the required unit-cofactor filter. The attempted independent t^5 carry replay at t=191 in that largest window exceeded the 200-second command budget and is excluded from the verification claim. Its reconstructed t^5/t^6 counts have exact internal checks but no full second-algorithm replay at that scale.

| X | Prime-pair/t instances | N5 | N6 | N7 | Sum N5/t | N6-projection |
|---:|---:|---:|---:|---:|---:|---:|
|2^16|28|1|0|0|0.083333|-0.083333|
|2^20|1,406|96|0|0|4.123188|-4.123188|
|2^24|65,160|1,907|37|0|40.238569|-3.238569|
|2^26|539,196|10,119|150|7|152.136589|-2.136589|
|2^28|3,332,070|46,456|485|7|492.134232|-7.134232|
|2^30|23,725,065|228,963|1,710|18|1717.345612|-7.345612|
|2^32|151,263,807|995,033|5,225|27|5258.269877|-33.269877|

Totals: 178,926,732 instances, 1,282,575 fifth-power witnesses, 7,607 sixth-power witnesses, 59 full unit witnesses. Every sixth-power witness receives the dual continued-fraction certificate, integer square-kernel/gcd checks and nonsquare obstruction check. The exact receipt stores aggregate and per-t counts, hashes of the complete carry histograms and nested tuples, and every full tuple. Of the 59 full tuples, the fundamental-discriminant and canonical reduction filters recover 64 signed nonidentity 7-torsion forms, verified by independent ideal seventh powering, including 34 from the new largest cut. The counts refer only to the specified restricted model, not a class-group census. The largest N6-minus-projection is negative, as in the earlier six windows. This finite sign is not a theorem. The D_*<=t^3 diagnostic cutoff includes 263 of 5,225 lower witnesses at X=2^32; it is an unnormalized diagnostic, not the logarithmically normalized bound in section 3.

## 6. Reproducibility and scope

The directory contains the new `reconstruct.cpp` and `study.py`, a compact exact receipt, earlier expected hashes, a separate independent-reference receipt, and the independent reference source files. `arithmetic_parent.py` is the byte-identical earlier CL-02 ideal arithmetic. `reference.cpp` is the CL-12 carry enumerator with an optional single-t filter and support through cut 32. `full_reference.cpp` is CL-09's independent CRT/inverse-square enumeration extended through cut 32 with an explicit CRT multiplication overflow check. Requirements: Python 3.10+, GCC-compatible C++17 and Boost.Multiprecision headers; no GPU, random samples or external data. Commands:

    sha256sum -c SHA256SUMS
    python study.py -v
    python study.py --receipt > replay.json
    cmp receipt.json replay.json

For an optional slower reference replay:

    python study.py --receipt --reference > reference_replay.json
    python -c 'import json; assert json.load(open("reference_replay.json"))["reference"]==json.load(open("reference_receipt.json"))'

The reference replay includes the first five cuts, the t=131 slice at cut 30, and the full equation at cut 32, not the timed-out cut-32 t^5 reference. `--cached` is a local debugging convenience, not needed for archive reproduction. The initial compilation failed on a `-Werror=misleading-indentation` warning in the fallback loop; separating the return resolved it. The code does not depend on uniqueness of all finite primitive candidates. The mathematical proof is separate from the finite tests.

Next gate: exploit the simultaneous large-partial-quotient conditions for x and -x^2 modulo t^6 while preserving the signs, prime denominators and exact scalar weight. The joint-small-kernel lattice estimate cannot close that gate because fundamental products have D_* comparable to T^4. The essential unresolved arithmetic estimate remains sum_{t~T} N6(t)=O(T^4), or a weaker signed full-conductor bound sufficient for N7. A next campaign should target the large-kernel primitive sector using a joint determinant method or an averaged modular continued-fraction estimate, not marginal ratio energies or additional randomized digit models. The broader nonsquare-leading problem and upstream Lean audit remain open.
