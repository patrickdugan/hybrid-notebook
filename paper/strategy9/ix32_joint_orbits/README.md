# IX-32: Joint fibre-event Galois orbit contraction

CPU-only follow-up to IX-31, pinned to its deterministic-sort repair eaeceb5685923f290ebc149fec4a6379fb04a791. All 60 previously frozen toy recovery masks are unchanged. QPU seconds: zero.

## Exact representation

For L a power of two, write the event character sum K_E(h) = sum_{x in E} zeta^(h dot x), zeta = exp(2 pi i/L). For odd t, the automorphism sigma_t of Z[zeta] sends zeta to zeta^t. Therefore K_E(th) = sigma_t(K_E(h)). In particular the real part also transforms by sigma_t. After combining inverse lags with equal fibre multiplicities, the real cosine basis has indices 0 <= k < L/4, with the usual evenness and sign reductions and cos(pi/2)=0.

Partition the nonzero supported inverse-paired lags into intersections with odd-unit orbits. For representative h=(a,b), q=gcd(a,b,L), m=L/q, only odd t modulo m need be enumerated. Every member has a well-defined action on the representative character sum even when several t produce the same inverse pair, since the real part is invariant under negation. The representative histogram is supported on cosine indices divisible by q. Restrict the action to those columns. The zero lag is accounted for separately by the original event cardinality. For a nonzero lag, the smaller of E and its complement can be used with the appropriate sign.

For each supported orbit, apply sum_t w(th) sigma_t to a single representative histogram. Here w is the existing paired-lag weight, including both inverse members except at self-inverse lags. One implementation lists each weighted signed permutation entry; the second merges equal source/destination entries and removes exact zeros. Since the weights depend on the fibre lag table, both action representations can be shared by the two frozen decoders. No approximation or truncation is required.

All coefficients are exact safe JS integers under the inherited small toy caps. Directed 96-bit integer cosine intervals and BigInt arithmetic give the same final probability enclosure as the parent. The algorithm computes real histograms directly, for the baseline as well as the candidate.

## Audit

The independent direct histogram for every paired lag matches its orbit-reconstructed vector. Each orbit contribution matches the sum of its directly evaluated members. The direct, unmerged action and merged matrix results agree exactly at the coefficient level. An independent full cyclotomic law FFT is a further check, as is equality of the archived IX-31 interval. The 60 fixtures are all below the original 0.005 probability-radius target.

| Metric | Frozen recovery events |
|---|---:|
| Inverse-paired lags | 4572 |
| Supported orbit representatives | 2872 |
| Exact member checks | 4572 |
| Exact orbit checks | 2872 |
| Unmerged action entries | 28160 |
| Merged nonzero entries | 22608 |
| Exact-zero merged matrix entries | 64 |
| Direct phase visits | 890917 |
| Orbit phase visits | 553672 |

The entry counts are event-weighted; the construction is separately listed once per fixture. Merging removes duplicate destinations as well as exact cancellations, which are counted separately.

## Work accounting

The matched direct baseline visits each smaller-mask cell for every paired lag, folds the real cosine index immediately, accumulates the weighted coefficients, and rounds once. The candidate scans the same smaller mask once per orbit. The illustrative unit operation score charges phase visits, nonzero histogram updates, coefficient checks, weighted updates, final directed root products, and incremental orbit construction (unit probes, lookups, action entries; also matrix updates and scans for the merged variant). The lag scan is shared with the direct baseline. Common exhaustive group, fibre and mask construction and verification are outside the incremental comparison; they are inherited from the parent receipts, with fibre and group counts repeated in the per-fixture build ledger. Validation work is deliberately separate. The score is not a time measurement, lower bound, or exact bit-operation accounting. It omits allocator, integer-index arithmetic and runtime overhead beyond the listed primitives.

| Method | Incremental score, two masks per fixture |
|---|---:|
| Direct sparse | 1761221 |
| Orbit action, including shared build | 1172823 |
| Merged matrix, including shared build | 1188203 |

Standalone orbit wins: 47/60. Standalone matrix wins: 37/60. Sharing construction across both masks, each candidate wins 24/30 fixtures. The merged matrix reduces action work but its construction outweighs this benefit in the aggregate two-query model. All losses are retained. No runtime speedup or scalable non-exhaustive oracle/mask compilation is established.

The four original geometry controls (rectangle, checkerboard, repeated rows and seeded irregular) are replayed separately. Four additional synthetic label partitions exercise injective fibres (zero lag only), constant fibres, parity fibres, and axis stripes. The latter three have uniform-weight orbit cancellations. These are purely finite geometry and algebra controls. No larger curve or unfrozen cryptographic input is used.

## Replay

From the repository root:

    node paper/strategy9/ix32_joint_orbits/audit.mjs > /tmp/ix32.json
    cmp /tmp/ix32.json paper/strategy9/ix32_joint_orbits/results.json

The helper functions come from the pinned IX-31 source. The receipt includes orbit members, odd multipliers, orbit orders, action counts, both decoders, every cost loss and the independent controls. The new result is a finite contraction identity with explicit construction-inclusive operation savings on the toy suite. A formal Lean proof, measured runtime, asymptotic scaling analysis, and a compact representation of general public oracle or predicate tables remain open.
