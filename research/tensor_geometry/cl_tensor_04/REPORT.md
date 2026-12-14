# CL-TENSOR-04: algebraic stationary phases, resonance budget, and large-divisor projections

Status: **RATIONAL_RESONANCE_SUBLINEAR / PRIME_PROJECTION_LINEAR / LONG_RESIDUAL_OPEN**.
Parent: `278996404805e944ee7134333abe3381abb4ab16` (CL-TENSOR-03). This is independent work on its relaxed norm-fiber count, using the averaged root lemma and linear zero-mode theorem proved there. No full 7-torsion bound, Lean certification, or independent verification of the DeepMind proofs is claimed. The upstream manuscript was again inaccessible (raw GitHub DNS failure and web retrieval failure); Lean and Lake are absent.

## 1. Complete stationary phases in algebraic normal form

Fix a prime p>=5, put d=p-2 and e=(p-1)/2, and let y>1 be odd with gcd(y,2gp d)=1. Put q=y^2. For unit r the residue curve is

    m=g^(-1) r^2,   w=2 g^(-(p+1)/2) r^p   (mod q).

It is injective: the ratio of w to m^((p-1)/2) recovers r by multiplication by g/2. Let S_y(k,l)=sum_r exp(2 pi i F(r)/q), F(r)=k g^(-1)r^2+2l g^(-(p+1)/2)r^p. Split r=r0+yt. The t-sum forces F'(r0)=0 mod y and contributes y. If gcd(k,l,y)=1 but either frequency is a nonunit, a prime dividing that frequency forces no stationary root, so S=0. For unit k,l the stationary equation is

    r^d = -k g^e/(p l) (mod y).

Every solution lifts uniquely mod q because d and r are units. At the lift, v=F(r)=(d/p) k g^(-1)r^2. The map r -> v bijects the lifted roots with the unit roots of

    v^d = d^d g k^p/(p^p l^2) (mod q).

Indeed, the equations for r^2 and r^d recover r since gcd(2,d)=1, and the displayed consistency relation ensures the recovered r satisfies both. Therefore

    S_y(k,l) = y sum_{v^d = d^d g k^p/(p^p l^2) mod y^2} exp(2 pi i v/y^2).

This identity is exact for the good moduli and unit frequencies, including composite y. It isolates the phases that would require cross-modulus averaging. It supplies no generic cancellation estimate.

## 2. Uniform fixed-frequency cancellation is false

For g=1, k=-p and l=1 the rational stationary point r=1 has phase -d. On primes y with gcd(d,y-1)=1 (and y coprime to 2pd), it is the unique stationary point and S_y/y=exp(-2 pi i d/y^2). For p=7 these include the primes in the three nonzero residue classes 2,3,4 mod 5. The prime number theorem for arithmetic progressions gives order Y/log Y such primes in [Y,2Y]. The real part of the sum of S_y is consequently of order Y^2/log Y. An estimate requiring a power saving for each fixed primitive frequency across these moduli is false. The weighted discrepancy can still be small because these coherent rational branches have sparse frequency support.

## 3. The rational stationary branch costs O_p(X^(3/4) log^2 X)

Use signed frequency representatives |k|,|l|<=q/2. A rational stationary point r=a/b, gcd(a,b)=1, a nonzero and b positive, requires

    k/l = -p a^d/(g^e b^d).

There is at most one rational root (d is odd). When k,l are units modulo y, a,b are also units, and this root contributes exactly one term y exp(2 pi i F(a/b)/q) to S_y. Other stationary roots at the same frequency pair are retained in the remainder.

**Frequency count.** For squarefree g let h0=gcd(|a|,g), h=gcd(p |a|^d,g^e b^d). Then h<=p h0^e. Up to signs a resonant pair has primitive coordinates k0=p |a|^d/h, l0=g^e b^d/h, scaled by a positive integer t. Writing |a|=h0 a', the bounds |k|<=K, |l|<=L imply a'^d<=K/(t h0^(d-e)) and b^d<=p L/(t (g/h0)^e). For each h0|g, summing the product of these bounds to the power 1/d over t<=p L/(g/h0)^e costs at most

    C_p K^(1/d) L^(1-1/d) h0^(-(d-e)/d) (g/h0)^(-e(1-1/d)).

This uses sum_{t<=T} t^(-2/d) <<_p T^(1-2/d); if T<1 there are no pairs. Summing h0 gives the uniform count

    R_g(K,L) <<_p K^(1/d) L^(1-1/d) g^(-(d-e)/d) sigma_(1-e)(g).

Here sigma_s(g)=sum_{h|g}h^s. This bound counts all rational-mode pairs, even those excluded by unit-frequency conditions, so it also bounds the required subset.

**Weighted rectangle.** For integer intervals of lengths A,B, the absolute normalized Fourier weights at nonzero signed k,l are at most min(A/q,1/(2|k|)) min(B/q,1/(2|l|)). This holds even when the interval wraps or exceeds q. Group k,l dyadically, use the frequency count and sum each of the two geometric series: for 0<alpha<1, sum_{K=1,2,4,...} K^alpha min(A/q,1/K) <<_alpha (A/q)^(1-alpha), including A>=q. Consequently the absolute contribution of the rational stationary branch in a rectangle is at most

    C_p g^(-(d-e)/d) sigma_(1-e)(g) A^(1-1/d) B^(1/d) / y.

The factor 1/y comes from y/q. This is a sum of absolute term magnitudes, so no sign assumption or cancellation across y is used.

**Curved region.** For the norm equation and fixed g,y, use the domain of integer m in a dyadic block [M,2M) truncated by gm<=sqrt((2X-1)/3), and nonnegative w satisfying

    X y^2 <= 4g m^p - g^2 w^2 < 2X y^2.

For an upper-count reduction we drop gcd(g,m)=1 in this domain. Both interval endpoints in w are nondecreasing in m on their nonempty range (empty prefix and possible empty integer intervals are allowed). The real bounding curves are monotone; integer empty intervals occur when their rounded lower endpoint exceeds their rounded upper endpoint. Pad the bounding rectangle to powers of two A0,B0, with B0>=A0. Split both dimensions in half at each level, keep cells wholly inside, discard wholly outside, and recurse on the boundary. At level j, the two monotone boundary graphs meet O(2^j) grid cells, as each graph crosses at most O(2^j) horizontal or vertical grid lines counting monotone steps. Include the vertical edges of the truncated m-range. Stop when column width is one; in each remaining cell the integer interval is itself a rectangle. Thus the exact disjoint rectangle cover has sum of A_i^(1-1/d) B_i^(1/d) bounded by O(A0^(1-1/d) B0^(1/d) log(2A0)): each level costs O(A0^(1-1/d) B0^(1/d)) since the exponents sum to one. This argument uses the true curved domain, not a bounding rectangle as a substitute for its signed Fourier weights.

For a block with possible y, set Y=2 sqrt(g (2M)^p/X). Then y<=Y, A0=O(M), B0=O(M^(p/2)/sqrt(g)); the latter quantity dominates M up to a constant since Y>=1 and gM<=sqrt(2X/3). Applying the rectangle estimate and summing 1/y<=O_p(log(2X)) gives a bound per g,M of

    C_p g^(-1/2) sigma_(1-e)(g) M^(3/2) log^2(2X).

The exponents simplify using d=p-2 and e=(p-1)/2. The dyadic M-sum is O((sqrt(X)/g)^(3/2)); the remaining sum of g^(-2) sigma_(1-e)(g) converges (bounded by zeta(2) zeta(e+1)). Thus, for the enlarged relaxed domain and all good odd y, the sum of absolute values of the rational stationary-branch contributions, over g and dyadic m-blocks and y, is

    O_p(X^(3/4) log^2(2X)) = o(X).

This removes a coherent, non-cancelling family from the desired discrepancy estimate. It does not remove every phase at rational frequency pairs, nor the nonrational algebraic phases. Frequencies are signed representatives, so the definition is unambiguous; rational mode selection is not invariant under adding q, and no such invariance is required.

## 4. Positive projection of large common frequency divisors

For any delta|y, select the Fourier terms with delta|k and delta|l, including the zero mode. Write Q=q/delta. Their combined contribution P_delta on the integer domain is exactly

    P_delta = (1/delta) # { (m,w) in domain: (m,w) mod Q lies on the unit residue curve mod Q }.

Proof: these are precisely the characters of the quotient (Z/Q)^2. The projected curve measure gives delta lifts to each curve point mod Q, since Q and q have the same prime divisors and the parametrization is injective; averaging over delta^2 coordinate lifts gives density 1/delta. In particular P_delta is nonnegative. The number R of roots for each m is identical modulo Q and q (odd unit quadratic roots lift uniquely), hence for interval length L_m,

    P_delta <= sum_m (R L_m/q + R/delta).

By CL-TENSOR-03 the first term sums to O_p(X). Its averaged root lemma bounds the total R per g,M block by O_p(MY). Choose one divisor delta(y)>1 for each selected modulus, with delta(y)>=gY/sqrt(X). The second term then sums to O_p(M sqrt(X)/g) per block, even if the threshold is below 1. Summing blocks and g gives O_p(X). This covers, for example, projections onto modes divisible by a sufficiently large prime factor of y; it does not cover the union of all smaller-factor projections. For prime y, the entire nonprimitive sector (both frequencies divisible by y) is P_y. Its contribution sums to O_p(X) over all g and M even without the threshold: R<=2, so P_y<=2 sum_m L_m/y^2+2A/y, and the length estimate of CL-TENSOR-03 bounds the first sum over all y<=Y by O_p(M sqrt(X)/g+M); the second costs O_p(M log(2X)). Sum over blocks and g, using sqrt(X) log^2(2X)=O(X). The zero mode is included once in each projection.

For prime good y we now have exact raw count = P_y + rational stationary branch + remaining algebraic phases. For composite good y the same decomposition holds when a selected projection is used, but additional nonprimitive terms remain in the residual. All other odd bad moduli and even y remain outside the stationary-phase theorem. The projections and rational branches are disjoint because the latter use unit frequencies. A one-sided O(X) bound on the full remaining signed sum (plus control of the excluded moduli) would close the enlarged relaxed-count target. No such bound is proved.

## 5. Additional unconditional arithmetic regions

The parent averaged root lemma and zero-mode theorem also give a direct bound for all moduli, including even y. Restrict a=gm<=A<=sqrt(2X/3), g>=G>=1. On the block g,M the root-count error O(MY) is O_p(X^(-1/2) sqrt(g) M^(1+p/2)). Sum dyadic M<=A/g, then g>=G, to obtain

    raw count <<_p X + X^(-1/2) A^(1+p/2) G^(-(p-1)/2).

For p=7 this proves O(X) for all a<=X^(1/3), with no restriction on y, and independently for g>=X^(1/4) with all reduced a. Both regions extend the earlier short-fiber bound; the large-a, small-g, long-modulus core remains open.

## 6. Finite controls and reproducibility

The standard-library exact checks cover 371 phase-root identities (including composite y and g>1), 153,344 signed rational-frequency membership tests, 17 composite quotient projections checked against explicit shift averages, 227 coherent prime phases, and 24 exact curved-domain rectangle partitions. Six small FFT cases validate the sign convention, the prime projection and the rational-root branch; NumPy floating point is used only for this regression, not the written bounds. Eight unittest groups passed. The prime annulus census uses exact Hensel lifting, integer occupancies and rational projection arithmetic (JSON displays decimal diagnostics). Its g=1 relaxed region is a in [ceil(A/2),A], A=floor(sqrt((2X-1)/3)), y prime in [ceil(Y/4),Y], Y=floor(2 sqrt(A^p/X)), excluding bad primes. It is a restricted census, not a class-group census.

For p=7:

| X | prime moduli | raw count | positive projection | raw minus projection |
|---:|---:|---:|---:|---:|
| 32 | 9 | 0 | 2.174697 | -2.174697 |
| 128 | 52 | 2 | 3.828707 | -1.828707 |
| 512 | 227 | 4 | 8.956086 | -4.956086 |
| 2048 | 1033 | 12 | 25.391464 | -13.391464 |

The small counts and negative residuals do not imply a limiting sign. The FFT case p=7,y=11 explicitly detects additional roots at rational frequency pairs; p=7,y=13 has unique roots and verifies equality with the rational branch for those pairs. Run `python study.py -v` and `python study.py --receipt > replay.json`; compare exact integer fields and decimal diagnostics with receipt.json (1e-8 tolerance for FFT values). Requirements: Python 3.10+, NumPy. No random sampling or GPU. The report uses the pinned parent estimates; upstream Lean and paper audit remain blocked. The scope is restricted Fourier contributions and arithmetic regions, not an improvement of the full mean bound of Heath-Brown and Pierce (Compositio 153, 2017, doi:10.1112/S0010437X1700728X).

Next gate: organize the remaining unit-frequency algebraic phases as weighted sums of d-th roots modulo y^2, subtracting the rational branches termwise. Treat the small prime factors by CRT projection/conditioning before seeking cancellation in the residual. The conditional comparison to DeepMind's method still needs the actual manuscript and an independent Lean build.
