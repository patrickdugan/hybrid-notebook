# TG-11: Original IX workload rank and online support-cache recovery

**Verdict: EXACT_RANK_REPLAY; RECOVERY_TIMING_GATES_PASS; KEEP_LAZY_SUPPORT_AS_BASELINE.**

The original interrupted TG-11 campaign left the workload slices and [protocol](https://github.com/patrickdugan/hybrid-notebook/tree/b68647d93953eb409393f7c475a07abdf7fdd72e/paper/strategy9/tensor_geometry_interface/tg11) on this branch. Its originally pinned tg11.js and raw receipts were not recoverable from the branch or available local files. This continuation uses an independently reconstructed runner, frozen at [664ebb4](https://github.com/patrickdugan/hybrid-notebook/blob/664ebb44160bcc1f5f3b3b95750a8404490e1e72/paper/strategy9/tensor_geometry_interface/tg11/recovery.js) before execution. Local workload and numerical kernel hashes match the original pins exactly. Rank totals reproduce the previously reported result; the earlier timing claim of 11.8% hybrid overhead against lazy is unverified and is not carried forward as a measurement. The new measurements are a separate recovery campaign.

Parent TG-10 5f73e4175bdb1abb8755a185bdc6c5f3a18c2838. Checked AGENTS.md at all five applicable ancestor paths; none found. Generic synthetic signed-shift scalar observables, original IX-46/47/48 roster; IX-49 reuses IX-48. No new result on other IX-39–45 workloads, cryptographic recovery, arbitrary-circuit simulation, GPU or QPU.

## Exact rank certificate

At a fixed nonzero operator f, the signed-shift convolution is multiplication in Q[X]/(X^d+1). Since d is a power of two, X^d+1 is the cyclotomic polynomial Phi_(2d) and is irreducible over Q. The quotient is a field. Multiplication by nonzero f is invertible, so applying this convolution to all rows of a query matrix H preserves rank over Q. This is the linear midpoint interface when the underlying contraction vector is allowed to vary; a fixed known scalar evaluation alone is not a rank problem.

Let u be the number of distinct nonzero primitive signed rows up to rational proportionality, and s the cardinality of their union support. Rank(H)<=min(u,s). Eliminate the distinct primitive integer rows modulo prime 251, with prime 65521 fallback if necessary. A nonzero modular minor certifies a lower bound over Q. For every batch and every unchanged-operator epoch in the frozen roster, the lower reaches the upper. This establishes equality for these finite cases, not for all possible query families. The directed forward radius includes absolute values of convolved coefficients, so rank does not certify a minimal exact-radius interface.

| Study | Cases | Queries | Primitive rows (sum over stable epochs) | Exact epoch rank sum | Batches | Stable epochs |
|---|---:|---:|---:|---:|---:|---:|
| IX-46 | 26 | 8152 | 7958 | 3582 | 1040 | 152 |
| IX-47 | 24 | 6144 | 5756 | 3620 | 828 | 159 |
| IX-48/49 | 21 | 2544 | 2184 | 1776 | 600 | 182 |
| Total | 71 | 16840 | 15898 | 8978 | 2468 | 493 |

No unresolved witnesses; one second-prime case. Across the 493 stable epochs, primitive count is strictly smaller than union support in 455, equal in 19, and strictly larger in 19. All nine fixed-sparse epochs saturate support (312 independent coordinates across 3552 queries). This gives a hindsight 46.69% reduction in scalar count relative to per-query results, with no claim of equally large runtime or bit savings. Choosing the optimal interface before seeing the future is a separate problem. Rank audit retains all epoch rows and is offline; peak RSS 822380 KiB. Audit times 18.94 s initial and 18.63 s replay; byte-identical rank JSON.

## Reconstructed seven-arm timing

Original IX-48 21 cases, three repetitions of seven arms, total 441 solves and 53424 query results. AMD EPYC 9V74, Node v22.16.0, Linux, pinned logical CPU0. Solver wall includes cosine basis, input generation, grouping, planning, sparse/full builds, service, radius check and output retention. CPU recorded separately. Reference, outer matched comparisons, output hash, startup, exit and serialization excluded. Timed strategies have current batch and retained state only. Historical structural quotes are not wall-time bounds. No new rank elimination in solver. In this implementation dispatch groups proportional queries and compares group-forward quotes against group-representative cached service plus acquisition. Hybrid additionally retains primitive result pairs while grouping; after full acquisition both bypass grouping. Lazy uses all requested support and chooses sparse missing-coordinate vs full build by the inherited quote. Its cached radius is the inherited global enclosure, not the exact forward radius. Forward, prop and memo preserve the exact forward radius. No IX-49 cap claim for these new dispatchers.

The d=1024 three-repeat monolithic invocation timed out before emitting a complete JSON receipt. No complete receipt from that invocation is included. Re-executed all seven high-dimensional cases individually using the unchanged frozen solver via run_cases.js (driver exported/filtered roster only; added after the first individual case). The 128/512 tranches remained intact. Different process boundaries and warmup conditions are a limitation. Completed timed tranche walls 2.43, 13.64, and individual high case walls 6.67, 5.57, 4.15, 6.51, 5.21, 1.20, 3.03 s. No timing-based tuning or discarded completed receipt, but incomplete timeout work is excluded. Three repeats on one host, descriptive results without uncertainty intervals.

Sum of per-case median wall ms:

| Arm | All | Fixed sparse+dense | All/forward |
|---|---:|---:|---:|
| forward | 2820.934 | 789.566 | 1.000 |
| prop | 2900.777 | 874.607 | 1.028 |
| memo | 2980.019 | 890.205 | 1.056 |
| eager | 1708.392 | 155.400 | 0.606 |
| lazy | 1389.562 | 144.989 | 0.493 |
| dispatch | 1487.118 | 163.532 | 0.527 |
| hybrid | 1421.240 | 164.485 | 0.504 |

Hybrid/fixed forward = 0.208323 (gate <=0.85); hybrid/best fixed aggregate (lazy) = 1.022797 (gate <=1.05). Both recovery gates pass. Hybrid wins four of 21 case medians against lazy. Onebatch hybrid/forward=1.2569 and lazy/forward=1.2338. Proportional family prop/forward=0.3241, hybrid/forward=0.3508, lazy/forward=0.4195. Fixed-dense eager/forward=0.1314, lazy=0.1366, hybrid=0.1581; fixed-sparse lazy=0.6590, hybrid=0.7164. These case-family aggregates describe this replay, not an independently held-out confirmation.

| Counter across 21 cases | forward | prop | memo | eager | lazy | dispatch | hybrid |
|---|---:|---:|---:|---:|---:|---:|---:|
| Convolutions | 2544 | 2184 | 2184 | 0 | 0 | 72 | 72 |
| Full builds | 0 | 0 | 0 | 182 | 120 | 120 | 120 |
| Coordinate builds | 0 | 0 | 0 | 0 | 2176 | 1352 | 1352 |
| Coordinate terms | 0 | 0 | 0 | 0 | 1663040 | 1000512 | 1000512 |
| Group visits | 0 | 861952 | 861952 | 0 | 0 | 295168 | 295168 |
| Cross-batch memo hits | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Exact forward radii | 2544 | 2544 | 2544 | 0 | 0 | 432 | 432 |

Persistent memo buys no extra reuse beyond batch grouping. Maximum retained memo entries 160; max summed key characters within one case 1167334 for memo and 71276 for hybrid. These are logical counts, not actual total memory bytes. Hybrid and dispatch have identical recorded convolution/build counts. Reducing the hybrid's planning complexity is the useful next step. The recovered timing gate does not establish an incremental hybrid advantage over lazy.

## Verification and reproducibility

All 441 timed solves passed 213696 matched center/denominator/interval comparisons (4 per query). Independent one-repeat campaign passed another 71232 comparisons; all 147 case-arm counter records, exact-radius counts and result SHA256 digests matched. These comparisons use the pinned forward reference, not a new independent numerical kernel. The rank audit replay was byte-identical. Archive contains all original three-repetition wall/CPU times, deterministic counters/digests, one-repetition wall/CPU times and rank witness records; identical audit counters are represented once. It is lossless for these recorded fields, not a complete per-query output-vector archive. No Lean proof or hosted CI executed.

Run from this directory (Linux Node 22 and Python 3):

    python3 verify_recovery.py
    taskset -c 0 node recovery.js rank > /tmp/tg11-rank.json
    taskset -c 0 node recovery.js timing 128 1 > /tmp/tg11-a128.json
    taskset -c 0 node recovery.js timing 512 1 > /tmp/tg11-a512.json
    taskset -c 0 node run_cases.js 1024 1 14 15 16 > /tmp/tg11-a1024a.json
    taskset -c 0 node run_cases.js 1024 1 17 18 19 20 > /tmp/tg11-a1024b.json
    python3 verify_recovery.py /tmp/tg11-rank.json /tmp/tg11-a128.json /tmp/tg11-a512.json /tmp/tg11-a1024a.json /tmp/tg11-a1024b.json

For fresh timings use repetition argument 3, high cases individually. CPU index must be in available affinity. Timing values need not match. The verifier checks pinned sources, exact archive SHA256, roster, rank bounds and recomputes gates. With optional replay inputs it checks all archived deterministic result fields. Archive decode: concatenate recovery.b64.aa through .ad in order, then base64 decode and gzip decompress. SHA256 compact JSON dd84c5e33649f4746afaaf5763585e90f54b071ef1eb14147ce7074442050e94. Source and archive blob identities match local. Git CLI push failed DNS resolution; connector commits and readback provide the remote record.

## TG-12 proposed: support admission with cheap proportional guard

Freeze independently seeded workload streams plus adversarial non-proportional linear dependencies and repeating primitives; include unknown lifetime and operator churn. Compare lazy support, full adjoint, grouped forward, a direct cheap equality/proportional guard, a staged support-acquisition controller with explicitly charged structural model, and the old dispatch. Do not compute a full rank or materialize expensive keys in the hot path unless a declared structural certificate calls for it. Measure exact forward radius versus enclosing cached radius separately. Derive a prefix safety condition for partial-coordinate acquisition with explicit prices; IX-49 applies only to its fixed buy-once resource and cannot be borrowed for multiple caches without proof. Freeze a fresh timing roster, include native/second-host confirmation and retain negative results. No QPU needed.
