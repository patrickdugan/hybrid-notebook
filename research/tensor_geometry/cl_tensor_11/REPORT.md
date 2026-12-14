# CL-TENSOR-11: coherent residue-pair lifts and sparse digit slices

Status: **COHERENT_BLOCK_NULL_LINEAR / DENSE_BLOCKS_LINEAR / SPARSE_DIGIT_SLICES_LINEAR / GENERIC_SPARSE_MATCHING_OPEN**. Parent: CL-TENSOR-10 `dda385396d06295320aa9870a8b09d86cdf2f1dc`. The question is the signed top-digit gate in the balanced, unit-cofactor square-leading 7-torsion sector. This campaign gives two restricted deterministic bounds and an exact obstruction to a proof using only the frozen lower graph and one-side lift coherence. No full balanced-sector bound, full class-group average, priority claim, Lean certification or upstream manuscript verification is claimed.

## 1. A graph on actual one-side integer products

Retain the CL-10 candidate set W_t and its bounds: t~T=X^(1/4), alpha,beta=O(t^2), distinct primes r,s~t^(5/2), gcd(alpha beta r s,t)=1, X<=alpha beta<2X, n=alpha r^2<=m=beta s^2<4Q, n<4Q, 3Q<n+m<5Q, with Q=t^7. Let d=t^6. The lower graph G_t has one unordered edge {n,m} per W_t tuple with d|(n+m). Its vertices are positive integers, retaining their arithmetic product labels. For sufficiently large t each integer product has at most one representation a r^2 in the allowed bands: two distinct eligible primes would force their squared product, of order t^10, to divide n<4t^7. The same prime determines a. In particular there are no parallel edges. Also no lower edge can have equal endpoints: d>2 and both products are units mod d. Thus the graph really encodes the CL-10 lower witness set, with no loss from forgetting edge orientation (the original orientation is recovered by ordering n,m).

Each lower edge joins the distinct complementary unit residues a and d-a modulo d. Partition into blocks B indexed by unordered pairs {a,d-a}; order the two sides by the smaller residue. Within each block let A_B and B_B be its two vertex counts, E_B its edge count, and H_B(j) the number of edges having carry (n+m)/d congruent to j mod t. The actual count is sum_B H_B(0), since 3t<carry<5t. The CL-10 projection is sum_B E_B/t. Define the top digit of n to be floor(n/d) mod t. Each side has at most four vertices with a specified top digit, because they are distinct integers in (0,4Q). For every j and every vertex on one side, all incident edges counted by H_B(j) have the other endpoint at a single prescribed digit. Therefore

    0 <= H_B(j) <= 4 min(A_B,B_B) <= 16t.                 (1)

This bound uses the actual integer product uniqueness. For a complete synthetic block with four vertices at each digit on each side it is attained.

## 2. Exact coherent block randomization and a much sharper concentration bound

For each block, rotate every full residue of one side by d U, and every residue of the other side by d V modulo Q. Keep the original vertices as labels, the original edge set and all its product, ordering and sum-window filters frozen. These rotations preserve every lower residue and every same-side digit difference, as well as same-side full residue collisions and the four-vertex capacity. They need not preserve the representation a r^2 of a shifted residue: this is a changed model, and the actual arithmetic is U=V=0. Take U,V independently uniform mod t. Then the number of successful full-congruence edges in the block is H_B(-U-V mod t). Every vertex digit has an exactly uniform marginal; the shifts are shared coherently across each side, not independently per tuple. The exact mean and variance are

    mu_B=E_B/t,
    Var_B=(1/t) sum_{j mod t} H_B(j)^2 - (E_B/t)^2.      (2)

Using (1), Var_B<=16 E_B. Take shifts independent across complementary blocks and across t in the dyadic window. CL-10 Theorem A, N_(t^6)(t)<<t^4, gives sum_B E_B=O(T^5) over the window, and its projection theorem gives sum_B E_B/t=O(T^4). Consequently the coherent random count Y satisfies

    E Y=O(T^4),    Var Y=O(T^5).                         (3)

The bound on each centered summand is O(T). Bernstein's inequality therefore gives Pr(Y-EY>=T^4)<=exp(-c T^3) for a positive absolute c, with constants depending only on the fixed balanced band. Even Chebyshev yields O(T^-3). Borel-Cantelli gives an almost-sure linear bound along dyadic discriminant windows in this null model, without assuming independence across windows. This is stronger concentration than independent per-t shifts, whose crude variance budget would be O(T^8). The shift model does not establish the bound at the deterministic arithmetic phase.

### Sharp coherent adversarial coupling

For each block choose j_* maximizing H_B(j). Take U uniform and V=-j_*-U mod t. Both rotations remain exactly uniform marginally, all same-side differences and capacities are unchanged, and the number of successes is deterministically max_j H_B(j). The sharp worst count over coherent block rotations is therefore

    Y_max = sum_B max_j H_B(j).                         (4)

A block with a single edge always contributes one to (4), regardless of its original digit. More generally if all its edges share one carry residue, its entire edge count can be made successful at once. Thus enforcing a shared phase for every occurrence of a one-side product and preserving its internal residue coherence cannot in general yield any further saving on such blocks. The exact finite census below finds only singleton blocks. This gives a stronger obstruction on the actual frozen lower graph than independently modifying each tuple: every lower edge can be made successful simultaneously by one uniform-marginal coherent coupling. It does not assert that this finite lower graph is superlinear, or that the modified residues represent valid integer prime-square products.

For an asymptotic countermodel to inference from these structural conditions alone, choose t^4 distinct complementary unit-residue pairs modulo d=t^6 for each large t (phi(d)=t^5 phi(t) supplies enough). For each pair choose one vertex on each side, of the form Q+a+d i and 2Q+d-a+d j, 0<=i,j<t. Include one edge. All vertices are distinct, unit, in (0,4Q), and ordered with 3Q<n+m<5Q. This graph satisfies the capacity bound, the CL-10 lower upper-bound scale O(t^4), projection t^3, and has no same-side collisions. Choose i uniform and j=t-1-i, independently per pair. All top-digit marginals are uniform and every edge has exact sum 4Q. Over t~T the lower upper bound and linear projection coexist with Omega(T^5) successful edges. This synthetic example deliberately omits the product form a r^2 and the cofactor product filter. It refutes a transfer using only the lower graph, marginal phase law, capacities, and integer sum-window constraints, not a statement about the arithmetic. For prime t all proper divisor projections of Q lie below d and are unchanged by these lifts.

## 3. A deterministic dense-block bound

Keep the actual graph. For all its blocks, sum_B A_B B_B=O(t^4). To prove this, count the complete cross product of its two vertex sets (including cross pairs not passing W_t), which still has the original arithmetic representations, unit condition and lower congruence. Enlarge alpha,beta to the full interval of length O(t^2) containing the balanced coefficients and omit the orientation, product and sum-window filters. A pair cannot use the same prime: d|r^2(alpha+beta) would give d|alpha+beta, impossible for positive alpha+beta=O(t^2). The distinct-prime fractions are primitive. CL-10's root/Farey proof thus applies to this enlarged count without any of the dropped filters: per unit quadratic root of alpha x^2=-beta mod d, a unique primitive positive balanced fraction has that residue for sufficiently large t (d>R^2); average root multiplicity over the coefficient rectangle is O(1). This proves the claimed O(t^4) bound.

For blocks with max(A_B,B_B)>=L>=1, (1) now implies

    sum_(dense B) H_B(0) <= sum_(dense B) max_j H_B(j)
        <= (4/L) sum_B A_B B_B << t^4/L.                (5)

This is deterministic and applies to any rotated phases too. In particular all dense blocks with a side of size at least eta t, for fixed eta>0, contribute O_eta(T^4)=O_eta(X) across the window. More generally L=t^delta gives O(T^(5-delta)) for 0<=delta<=1. The high-conductor difficulty is therefore on the sparse complementary-residue blocks; the data show this is not a negligible sector. The estimate uses actual arithmetic through the coefficient-root count and does not assume phase independence.

## 4. A uniform linear theorem for predetermined p-adic digit graphs

Here is a separate deterministic way to remove a full digit's worth of possible slope residues. It holds for every integer t, including even and composite t. For each allowed alpha, specify any set S_(t,alpha) of units modulo t^2 with cardinality at most K t, for a fixed K independent of t. Count the *lower* witnesses (hence also the full arithmetic witnesses) for which x=r/s mod t^2 belongs to S_(t,alpha). Then the count is O(K t^3) per t, hence O(K X) over the balanced window.

Proof: for fixed alpha and x, beta is congruent to -alpha x^2 mod t^2. There are O(1) beta in the coefficient interval O(t^2). For each such beta, among the unit roots of alpha z^2=-beta modulo t^6 extending x, at each odd prime of t the lift is unique by the unit derivative. At the prime two there are at most four possible roots at the full prime power. CRT thus gives at most four roots extending x, uniformly in all factors of t. For each such root the determinant between two primitive fractions r/s of the required size is divisible by t^6 and is of absolute value O(t^5)<t^6, forcing equality; the fractions are positive and primitive. Thus each (alpha,x) yields O(1) lower witnesses. There are O(t^2) choices for alpha and at most Kt choices of x for each. This proves the result, without any equidistribution assumption. More generally if |S_(t,alpha)|<=L(t) the per-t bound is O(t^2 L(t)). One may pick the sets by a predeclared rule depending on t and alpha; selecting them to fit observed solutions supplies no arithmetic transfer argument.

Examples:

* For any fixed list of K second-digit functions of the first digit modulo t, even functions depending on alpha, the graph x=x0+t f(t,alpha,x0) mod t^2 has at most Kt residues. The result is linear for their union. For the fixed rule x<t, K=1.
* For prime t, the Fermat quotient q_t(x)=(x^(t-1)-1)/t mod t satisfies q_t(x0+t j)=q_t(x0)-j/x0 mod t. Thus each prescribed Fermat quotient as a function of alpha and x0 selects exactly one second digit; the union of K such graphs has the linear bound. The arithmetic relation gives 2q_t(x)=q_t(-beta)-q_t(alpha) mod t. For odd prime t this also expresses the graph as a cofactor Fermat-quotient restriction.
* For any fixed positive integer n, the number of unit roots of x^n=1 modulo t^2 is O_(n,epsilon)(t^epsilon): the odd prime-power unit group is cyclic and gives at most n roots, the 2-power unit group gives at most 2n, and n^omega(t)<<_(n,epsilon)t^epsilon. Hence the entire fixed bounded-order slope sector contributes O_(n,epsilon)(X^(3/4+epsilon)), including composite t (rescale epsilon). For prime t the union of all orders <=sqrt(t) contains at most sum_(j<=sqrt(t)) j=O(t) residues in the cyclic unit group, giving a linear bound for this growing-order sector too. These are sufficient restrictions, not asserted properties of generic arithmetic solutions.

This slices the arithmetic lower graph itself rather than only its randomized projection. The issue is to control the union over the uncontrolled t digit choices without paying an extra factor t. The predeclared examples capture no full witness in the tested windows, so they cannot be presented as a solution to the generic sector.

## 5. Exact regression results

The byte-identical CL-10 projection.cpp is replayed, with its 31,590 exact floor-sum checks. The compact parent_summary.json is a deterministic extraction of CL-10 receipt.json (keys X, instances, lower_witness_sha256, lower_total, full_witnesses, rows, projection, full_total for each balanced window); all hashes, carry histograms, and full witness lists match exactly. CL-11 audits every lower edge independently for integer products, unit residues, primality, injectivity, complement, capacity and carry. Each exact block mean and variance is computed with rational arithmetic. All six unit test groups pass: 406 explicit coherent rotation pairs, sharp four-per-digit capacity, singleton countermodel, Fermat-quotient digit bijections, root extension and primitive-fraction uniqueness. The code enumerates no random samples.

| X | lower edges | complement blocks | actual full | uniform mean | coherent maximum | max side size |
|---:|---:|---:|---:|---:|---:|---:|
| 2^16 | 0 | 0 | 0 | 0 | 0 | 0 |
| 2^20 | 0 | 0 | 0 | 0 | 0 | 0 |
| 2^24 | 37 | 37 | 0 | 0.782770 | 37 | 1 |
| 2^26 | 150 | 150 | 7 | 2.259391 | 150 | 1 |
| 2^28 | 485 | 485 | 7 | 5.151629 | 485 | 1 |
| 2^30 | 1710 | 1710 | 18 | 12.845185 | 1710 | 1 |

Totals: 27,662,925 prime-pair/t instances, 2,382 lower edges in 2,382 singleton complementary blocks, 32 full witnesses. Every complement block has one vertex on each side in the observed restricted graph. The exact coherent maximum equals the whole lower count in each window. The largest finite row includes 580 prime-t lower edges (five full), six with Fermat quotient zero, 14 with quotient in {0,1,-1}, 11 with zero second digit, and four with order <=6 over all t. No full witness lies in any of the predeclared digit/order slices. These finite facts do not prove a limiting collision frequency, an asymptotic lower count, or a density statement.

## 6. Replay and next target

From the extracted bundle run `sha256sum -c SHA256SUMS`, `python study.py -v`, and `python study.py --receipt > replay.json; cmp receipt.json replay.json`. Python 3.10+ standard library, GCC-compatible C++17 and Boost.Multiprecision headers. `projection.cpp` is unchanged from CL-10. All hashes and integer/rational receipts are exact. No GPU, external data, or stochastic tests. The written proofs use the pinned CL-10 root/Farey theorem and carry gates; neither they nor this continuation have been Lean-certified or independently peer-reviewed. The pinned DeepMind PDF retry failed with curl error 6 (raw.githubusercontent.com DNS resolution); Lean/Lake remain unavailable. The older independent upstream audit is still blocked.

The next worthwhile gate is arithmetic, not another phase-coupling model: either prove N_(t^6)(t) averages O(T^4) in the actual balanced product set, or bound the joint signed top digit specifically on the sparse complementary blocks using the prime-square factorization. Equations (1)-(5) show why overlap-based coherence cannot be expected to supply the missing power on a graph of singleton matches. The deterministic digit graph theorem isolates sparse residue strata, but the generic prime and squarefree t sector remains open. The full nonsquare-leading arithmetic and bounded 7-torsion average also remain open. For background on established nontrivial full-average estimates see Heath-Brown and Pierce, Compositio Math. 153 (2017), doi:10.1112/S0010437X1700728X. Upstream release: https://github.com/google-deepmind/superhuman/blob/40c1a885f5c9a8fee7fd857fce1d661ceb8210d9/cohen_lenstra/README.md.
