# CL-TENSOR-03: averaged zero mode, short-fiber bound, and long-modulus obstruction

Status: **ZERO_MODE_LINEAR / SHORT_FIBERS_LINEAR / FIELDWISE_REPLAY_PASS / LONG_OCCUPANCY_OPEN**.
Parent: CL-TENSOR-02 `34c1b95cc480f5792868d6f6ae86801e1b9d7b0b`. This develops the independent norm-fiber representation from that campaign. It neither imports nor verifies the new DeepMind proof; the pinned upstream PDF remains inaccessible (raw GitHub DNS failure and web retrieval failure), and Lean/Lake are absent. The goal remains a linear upper bound for 7-torsion averaged over imaginary quadratic fields. The following unconditional bounds cover the local-root main term and a substantial restricted region, with an explicit remaining arithmetic discrepancy. No claim of priority or improvement over the best full class-group bounds.

## 1. Strip ramified content before counting

Fix odd prime p and integer X>=8. Use d=|D| in [X,2X), a<=sqrt((2X-1)/3), g=gcd(a,d), m=a/g, N=g m^p. In the CL-TENSOR-02 criterion z^2+d y^2=4N, gcd(y,a)=1. Since g is squarefree and g|d, necessarily g|z. With z=g z', d=g d', the equation becomes g z'^2+d' y^2=4m^p. For odd y use coordinate w=z' and modulus q=y^2, with congruence g w^2=4m^p (mod q). For even y, g is odd and z' even; use w=z'/2 and q=(y/2)^2, with g w^2=m^p (mod q). In either case require gcd(y,gm)=1 and define the exact integer interval I of nonnegative w such that X<=d<2X. The interval may be empty. Let L=|I|, R the number of residue roots mod q, and O the number of w in I in those roots. Then O=RL/q+E, |E|<=R. For every real fiber, its unsigned coordinate is counted once in O; at most two signed fibers lift from any such candidate. Dropping parity, fundamental-discriminant, exact g, and reduced-form filters gives an upper count. Define Z(X)=sum RL/q over a,g,y in this relaxed count, with g squarefree, gcd(g,m)=1. All sums below allow a>1; allowing a=1 only enlarges bounds. The y bound is Y=2 sqrt(N/X).

## 2. Unconditional average of local roots

**Lemma.** Fix p. For any g>=1, M>=1 and 1<=Y<=C_p (2M)^{p-1}, the sum of R over m in [M,2M) and positive y<=Y is O_p(MY) (constant may depend on the fixed C_p), uniformly in g. Ineligible gcd pairs have R=0. The bound also applies if a or g constraints are dropped in the summation.

Proof. For odd v define the nonnegative majorant B_g(m,v)=prod_{ell|v}(1+(gm/ell)), where (./ell) is the Legendre symbol. For odd y the root count is at most B_g(m,y), since p is odd and the odd unit roots lift uniquely. For even y it is at most 4 B_g(m,v), with v the odd part of y, because the modulus's 2-power part has at most four unit square roots. Hence it suffices to show sum_{m in [M,2M), v odd<=Y} B_g(m,v) <<_p MY, then sum over the powers of two geometrically.

Expand the product as sum_{h|v, h squarefree} (gm/h). The h=1 term is at most MY. The other terms are bounded in absolute value by Y sum_{1<h<=Y, h odd squarefree} |sum_{M<=m<2M} (m/h)|/h: the multiplicative factor (g/h) has modulus at most one. Write S_h for the inner sum. Pólya–Vinogradov for the primitive Jacobi character mod h gives |S_h| << sqrt(h) log(2h). On a dyadic block Q<=h<2Q, the weighted sum is O(sqrt(Q) log(2Q)).

For large Q, Cauchy and extension of the nonnegative square sum to all odd h in the block give a second bound. Expand sum_h |S_h|^2 as a double sum over m,m'. There are O(M log(2M)) pairs with mm' a square: group m,m' by the common squarefree kernel t and sum O(M/t). For other pairs write mm'=t b^2, t>1 squarefree. On odd h, (mm'/h) is the primitive quadratic character of the fundamental discriminant associated to t, times the indicator gcd(h,b)=1. Inclusion-exclusion over the odd prime factors of b, followed by Pólya–Vinogradov for each odd arithmetic progression (equivalently a sum on odd multiples of a divisor), bounds the h-sum by O(t^{1/2} tau(b) log(2t))=O(M log(2M)), since tau(b)<=b. Thus sum_h |S_h|^2 << (Q M+M^3) log(2M). The weighted block is O(sqrt((M+M^3/Q) log(2M))). Summing the first bound over Q<=M^{3/2} and the second over larger Q<=Y gives O_p(M^{3/4} log^2(2M))=O_p(M). Here the polynomial restriction on Y bounds the number of dyadic blocks; M=1 is absorbed into the constant. This proves the lemma. No unproved equidistribution assumption enters the argument.

## 3. Two linear bounds

**Theorem A (zero mode).** Z(X)=O_p(X).

Indeed, the length of the unscaled nonnegative z interval is O(X y^2/sqrt(N)). When X y^2<=N this follows by subtracting the two square roots; otherwise use the total possible length 2 sqrt(N). After dividing by g or 2g and accounting for rounding, L/q << X/(g sqrt(N))+1/y^2. For fixed g and dyadic M<=m<2M, bound Y by 2 sqrt(g (2M)^p/X). Since g M<=sqrt(2X/3), this Y is O_p(M^{(p-1)/2}), as needed in the lemma. If Y<1 there are no terms. The contribution from X/(g sqrt(N)) is therefore O_p(M sqrt(X)/g). Sum dyadic M<=sqrt(2X/3)/g, giving O_p(X/g^2); then sum over g. For the rounding term, R<=4*2^{omega(y)} and sum_y R/y^2 is bounded by an absolute constant (compare the divisor series at 2). There are O(sqrt(X) log(2X)) pairs (g,m), so rounding costs O(X). This proves A, including the exact integer-interval zero mode.

**Theorem B (short fibers).** The sum of O for g y<=sqrt(X) is O_p(X). Since O<=RL/q+R, A bounds the first term. For each g and m-block use the lemma with Y replaced by min(2 sqrt(g (2M)^p/X),sqrt(X)/g). Then sum R <<_p M sqrt(X)/g. Summing M and g as before yields O_p(X). Consequently these signed admissible p-torsion fibers also contribute O_p(X). The theorem is for every fixed odd p, including 7. It does not bound the long fibers.

It follows that the sufficient missing estimate for the relaxed count is the one-sided aggregate

$$\sum_{g y>\sqrt X} E_{g,m,y}\ \ll_p X,$$

where E=O-RL/q. In fact this is equivalent to O_p(X) for the relaxed long-fiber count because the nonnegative zero mode is O_p(X). The actual arithmetic torsion count could have a linear bound even if this stronger relaxed estimate fails. This removes the previous epsilon/logarithmic loss from the local main term, and identifies a signed, rather than absolute, discrepancy target.

## 4. Exact Fourier tensor and its scale obstruction

For odd y coprime to 2g p(p-2), let Q=y^2. For the odd-y congruence with unit m, set r=g w/(2m^{(p-1)/2}) mod Q. The map r -> (m,w) is a bijection from units to solutions, with m=g^{-1}r^2, w=2g^{-(p+1)/2}r^p. The complete Fourier coefficient is

$$ S_y(k,l)=\sum_{r\in(\mathbb Z/Q)^\times} e_Q(k g^{-1}r^2+2l g^{-(p+1)/2}r^p). $$

Writing r=r0+y t makes the sum over t vanish except when F'(r0)=0 mod y. Exactly, S_y=y sum_{r0 mod y, unit, F'(r0)=0 mod y} e_Q(F(r0)); the phase is independent of the chosen lift of a stationary point. For d0=gcd(k,l,y), the derivative condition reduces modulo y/d0 to a binomial of degree p-2 in a unit. At each good prime dividing y/d0 either a coefficient is a unit and there are no roots, or both are units and there are at most p-2 simple roots. Lifting and CRT yield

$$ |S_y(k,l)|\le y\,d_0 (p-2)^{\omega(y/d_0)}. $$

In particular at prime y, all primitive frequency pairs have |S|<=(p-2)y. For a rectangle of lengths A,B<=y^2, Fourier inversion therefore bounds the count by its zero mode phi(y^2)AB/y^4 plus an additive error O_p(y log^2(2y)). To include the exceptional frequency pairs both divisible by y, use the trivial y^2 bound and the normalized sum of nonzero interval Fourier magnitudes at those frequencies, O(log(2y)/y). The zero-frequency normalized magnitude is A/y^2 or B/y^2. This gives the same error bound. The actual interval endpoints depend on m; a rectangle estimate alone does not automatically handle that curved region.

For p=7, g=1, m~sqrt(X), y~X^{5/4}, the available m-length is O(X^{1/2}) and w-length O(X^{7/4}). A bounding rectangle has zero mode O(X^{-1/4}) per modulus, whereas the complete-sum error can be O(X^{5/4} log^2 X). This scale mismatch shows why bounding each complete tensor separately via stationary phase cannot supply the desired linear bound. The target requires cancellation across moduli and/or exploiting the actual curved intervals. It is an obstruction to this estimate, not an impossibility theorem for every Fourier method.

## 5. Exact finite experiment

The C++17 program enumerates every eligible (a,g,y) and CRT/Hensel root, then counts all actual interval representatives and applies the exact discriminant/form filters. The coordinate for even y is divided by two, as above. Counts are integers; only the zero-mode diagnostic is accumulated in long double. A separate parent Python implementation enumerates reduced forms and uses ideal multiplication to obtain p-torsion counts. Every field count matched across 13 dyadic runs: p=3,5,7 at X=500,2000,8000,32000, plus p=7 at X=128000. There were 77,684 field-prime comparisons and 8,640 brute-force prime-power/CRT tests. The final window [128000,256000) contains 38,900 fundamental discriminants and 37,014 nonidentity 7-torsion classes, mean 1.95151671.

| X | long residue slots | long raw unsigned count | long zero mode | raw / zero mode | long share of actual signed fibers |
|---:|---:|---:|---:|---:|---:|
| 500 | 6,644 | 126 | 164.686 | 0.7651 | 50.98% |
| 2,000 | 73,734 | 625 | 787.504 | 0.7936 | 67.09% |
| 8,000 | 861,792 | 2,848 | 3,512.702 | 0.8108 | 72.92% |
| 32,000 | 9,822,334 | 12,930 | 15,106.944 | 0.8559 | 79.88% |
| 128,000 | 115,712,916 | 54,721 | 63,435.101 | 0.8626 | 84.14% |

Long means g*y>sqrt(X), whether or not L<q. In the final p=7 run 115,712,794 of the long slots are short intervals (L<q) and exactly 54,576 are occupied. This is an occupancy fraction of 0.04716% in that short-interval region. The long discrepancy in the final window is approximately -8,714.10; all five p=7 windows have negative aggregate discrepancy. This is empirical evidence about these cutoffs only. The growing share of genuine fibers in the long region prevents discarding it. The unfiltered raw count may overcount classes; it is not a torsion estimate itself.

## 6. Reproducibility and next gate

The archive contains occupancy.cpp, replay.py, receipt.json, arithmetic_parent.py (unchanged from the CL-TENSOR-02 archive, SHA256 61c2f554df2b452659c2f9913d2cbe6fd9346d2c33eb2674cab469822f55408e), and SHA256SUMS. Run `sha256sum -c SHA256SUMS` then `python replay.py --compare receipt.json > replay.json`. Expected diagnostics have a 1e-9 relative/absolute tolerance across platforms; all integer fields must match exactly. The code uses GCC-compatible C++17 __int128, Python 3, no GPU, randomness or third-party packages. The full replay uses the parent reduced-form table through 255999; allow RAM for the Python table. The 128000 C++ run alone took about 23 seconds and 27 MB RSS here. Smaller replay: `python replay.py --cuts 500 2000 --extra 0`. The analytic theorems are written proofs, not Lean-certified. The upstream Lean rebuild remains blocked.

Next: use the explicit stationary-point phase to organize an average over y, retaining cancellation rather than absolute values; split large prime-power factors and test bilinear sums on the actual curved boundary. The exact missing one-sided long discrepancy estimate is the acceptance gate. For context, Heath-Brown and Pierce, *Averages and moments associated to class numbers of imaginary quadratic fields* (Compositio 153, 2017, https://arxiv.org/abs/1409.3177), already obtained nontrivial full average bounds for primes >=7. The present restricted-region result is a route analysis, not a stronger full theorem. The pinned DeepMind release remains at https://github.com/google-deepmind/superhuman/blob/40c1a885f5c9a8fee7fd857fce1d661ceb8210d9/cohen_lenstra/README.md.
