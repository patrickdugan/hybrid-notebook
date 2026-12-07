# TG-04: Sharp signed-dual decoder sparsity and intermediate cache sizes

Parent TG-03: [0a54bcb](https://github.com/patrickdugan/hybrid-notebook/tree/0a54bcb39519824a0352978de956c28123a503a8/paper/strategy9/tensor_geometry_interface/tg03). TG-02 supplies the exact 4-by-4 tile incidence interface of rank 12 at N=4k. The OpenAI [tensor geometry preprint](https://github.com/openai/math/tree/main/preprints/Euclidean-geometry-in-the-asymptotic-spectrum-of-tensors-November-24-2026) assigns the same placed bipartite spectral price ell*log2(12) to equivalent full-rank factorizations. TG-04 optimizes a distinct arithmetic resource, expected decoder nonzeros. No cryptographic data, GPU, QPU, or complexity-class claim. No applicable AGENTS.md found at the ancestor paths; new TG-04 directory.

## Sharp theorem

Let W in Z^(16 x 12) express the 16 tiles in the TG-02 basis. K in Z^(4 x 16) is the four relation rows, each e_d minus the corresponding expression in retained original tile rows. Its omitted-column block is identity, KW=0, and W has rank 12 because its retained-row block is identity. Thus S=im(W)=ker(K) over Q (and R). All sixteen columns of K are nonzero, pairwise distinct, have odd coordinate sum and occur in eight opposite pairs. These finite properties are checked by tg04.py.

For any exact linear 12-coordinate cache of this fixed interface, write the decoder as D in Q^(16 x 12), with a compatible encoder, so its columns form a basis of S. This is forced by rank 12 and the exact factorization; it holds over R as well. A uniform mask s in {0,1}^16 includes the empty mask. The expected number of nonzero entries of D^T s equals the sum over decoder columns v of p(v)=Pr[s^T v != 0].

Lemma 1: if v has two nonzero entries with unequal absolute magnitudes, condition on every other mask bit. The four subset sums of these two entries are pairwise distinct; at most one makes the dot product zero. Thus p(v)>=3/4.

Otherwise every nonzero entry is a common positive magnitude times a sign. The relation Kv=0 for such a vector implies K times its integer sign vector is zero. Reducing the sum of the four relation rows modulo two gives that the support size is even, since each K column has odd sum. In particular no nonzero support-one or odd support is possible in this equal-magnitude case. For support 2m with a negative entries, the exact zero probability is C(2m,a)/4^m (choose equal counts of positive and negative entries, or flip all negative mask bits). If the vector is balanced, a=m. Support two would require two identical K columns, impossible. Hence m>=2; the central binomial fraction is at most C(4,2)/16=3/8, decreasing with m. If the vector is nonbalanced, a!=m, so the fraction is at most C(2m,m-1)/4^m<=1/4. The last bound holds at m=1,2 and then decreases: the successive ratio is (2m+2)(2m+1)/(4m(m+2))<=1 for m>=1. These elementary bounds, together with Lemma 1, give p(v)>=5/8 for every nonzero balanced vector and p(v)>=3/4 for every nonbalanced vector.

The all-ones linear functional is nonzero on S: the positive indicator of any opposite K-column pair belongs to S and has sum two. Its kernel within S has dimension 11. Every basis contains at least one nonbalanced vector. Therefore every exact 12-coordinate linear factorization has mean nonzero decoder count >=11*(5/8)+3/4=61/8.

Attainment: enumerate the 100 balanced four-support vectors in ker(K), with two positive and two negative entries in {+1,-1}, normalizing the first nonzero sign positive. Their rank is 11, witnessed by modular elimination over F_65537, and bounded above by the dimension of the balanced subspace. The eight positive pair indicators have cost 3/4. Any independent selection of eleven balanced four-support vectors and one such pair attains 61/8. The archived 16-by-12 decoder V and 12-by-12 encoder E satisfy VE=W exactly, so rank and attainment have an exact rational witness independent of the modular search. This proves optimality across all rational (and real) linear bases of dimension 12 under the uniform-mask nonzero-coordinate metric. The proof does not optimize nonlinear, adaptive, multi-query, or circuit decoders, other mask distributions, actual runtime, integer widths, or redundant transformed dictionaries of higher dimension.

## Executed search and exact audit

All arithmetic in search certification uses Python integers and Fraction, no numerical matrix inverses. A deterministic exploratory search uses 128 greedy orderings of the 100 balanced candidates (seed 20261215), evaluating all eight pair choices on the first ordering and one pair on each subsequent ordering, 135 candidate bases in total. The lexicographic score minimizes total nonzero numerator encoder terms on N=16 and 32, then common denominator, maximum absolute numerator coefficient at N=32, then encoder L1 norm at N=32. This is a heuristic encoder search, not a global encoder-optimality theorem. It selects a denominator-one basis with exact VE=W and no rational division. The first roster and score were exploratory and not remotely preregistered. The independent byte-identical replay validates reproducibility, not prospective performance.

For each of the five grid sizes N=4,8,16,32,64, construct all sixteen incidence rows directly. Verify V*E*A_basis=A and each intermediate decoder factorization. Verify centers and nonnegative final radii on all 65,536 masks for N=16 and 256 seeded masks at each of the other four sizes, with arbitrary signed centers bounded by 1e9 and nonnegative radius coefficients below 1e6. There are 47,616 matrix-entry checks for the six candidate factorizations, and 133,120 center/radius comparisons, total 180,736. The underlying tile identity W*A_basis=A is also asserted at each size. Direct full incidence is the reference; no approximation or independent-error propagation across transformed coordinates. Signed intermediate radius coordinates need not be nonnegative; final radius is exact and nonnegative.

For all masks, the selected dual has 499,712 nonzero terms (mean 7.625), L1 sum 606,208, 106,496 nonunit terms (all magnitude two), max coefficient magnitude two. Unreduced has 524,288 nonzero unit terms (mean 8). Prior best original tile basis has mean 8.5. The new optimum reduces nonzeros 4.6875% versus unreduced and 16.4384% versus TG-02's 9.125, with 25% fewer stored pairs. Nonzero terms are not equal-time operations: signed/doubled weights and decoding/metadata can erase this advantage.

| Grid N | Transformed encoder nonzeros | Full 16 tile encoder nonzeros |
|---:|---:|---:|
| 4 | 78 | 64 |
| 8 | 170 | 160 |
| 16 | 362 | 352 |
| 32 | 746 | 736 |
| 64 | 1514 | 1504 |

For the tested N>=8, an eager all-rows structural model with a unit cost per nonzero (encoder or decoder) would amortize the extra ten encoder terms after 27 independent uniform-mask services: 10/(8-7.625)=80/3. This excludes all decoder generation, signs, magnitude-two operations, planning, cache admission, invalidation, memo hits and differing coefficient widths. It is neither a runtime prediction nor a comparison with lazy16's partial builds.

## Intermediate representations (restricted finite class)

Revisit all 1820 four-omission choices. 928 yield rational original-tile bases, 896 have entirely integral missing-row reconstruction. For each integral basis and each of the 16 subsets of omitted tiles, restore the selected rows as direct cached coordinates and reconstruct any still-missing tiles using the original 12 basis. Score all 14,336 candidate representations by exact enumeration of the relevant Bernoulli mask bits. A minimum for each dimension is independently checked against all 65,536 masks and the original tile incidence. The results are optima of this specified partial-restoration family, not arbitrary redundant linear dictionaries.

| Stored original-tile coordinates | Minimum mean decoder nonzeros |
|---:|---:|
| 12 | 8.500 |
| 13 | 8.375 |
| 14 | 8.500 |
| 15 | 8.500 |
| 16 | 8.000 |

The signed rank-12 basis is better in this sparsity metric than every listed original-tile intermediate. Extra original coordinates have possible uses for different query distributions or memory/runtime tradeoffs not covered by this metric.

## Reproduction and status

    p=paper/strategy9/tensor_geometry_interface/tg04
    python3 "$p/tg04.py" > /tmp/tg04-replay.json
    cmp "$p/receipt.json" /tmp/tg04-replay.json

Local initial run and a second full byte-identical replay passed. Replay elapsed 12.93s, user 12.93s, whole-process max RSS 98620 KiB on this execution host; these are audit execution resources, not benchmark data. An attempted streaming launch was rejected before execution; ordinary invocation completed. Source SHA256 23d7f711204f212d240e827e0eba2600f7605a4032a7a01c42b95edc04d4551a; receipt SHA256 f967b2335bc64a5aa8c612572b97a7e804743758249a500a4619a5979639f32e. Remote Git blob identities source 8460b9c03a6c6fa80ab28448b1767b321bcdadf9 and receipt abacf02a72e4c09613e46f346d25186f188ab684 match local. No hosted CI or Lean proof yet. No timed caching comparison or total-memory claim.

## TG-05 proposed

Freeze the archived V,E and a fresh workload roster before timing. Compile each decoder column into positive/negative 16-bit masks. Weight = popcount(s & positive) - popcount(s & negative), range [-2,2]. Fuse two-lane signed center/radius decoding; eliminate generic matrix loops; charge encoder row construction/metadata, decoder, all admission, memo and invalidation. Compare against unchanged lazy16, matched eager and lazy signed12, the best original-tile12, and 13/14/15 controls. Benchmark independent native and Python paths, include sparse/repeated/novel/churn controls, record build counts, multiplication/doubling counts, total memory and all-in time; avoid extrapolating from the term-count model. The uniform decoder improvement over 16 is only 4.6875%, so a 15% all-in timing gain would need additional effects. Keep lazy16 default until measured evidence supports a change. A Lean formalization of the finite K properties, exact VE=W and the subset-sum probability lemmas would make the sharp theorem portable.
