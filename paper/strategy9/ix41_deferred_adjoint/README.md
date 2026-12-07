# IX-41: Deferred adjoint maintenance with versioned cancellation

Parent IX-40 23b899ad8c20889263a60ca82e9b3df8a5cc28cb, both hosted checks passed. The experiment concerns generic synthetic signed-shift scalar contractions. No QPU use, paid inference, or manuscript change.

## Exact demand-driven refresh

Let b_j(t) = sum_i f_i(t) (T^-i m)_j, where m is the fixed doubled midpoint vector at scale 2^96 and T^d=-I. A cached coordinate at version s may be refreshed at version t by adding sum_i (f_i(t)-f_i(s))(T^-i m)_j. The identity follows by linearity and telescoping; sum the signed integer coefficient differences before applying them to the cached coordinate. Cancellation is exact, including repeated reversals. The uniform directed radius is eta(t)*||h||_1*max(r), where eta(t)=sum_i |f_i(t)| and r is the doubled root radius vector. It contains the tighter forward interval by the triangle inequality. Divide by 2*2^96*max(1,eta(t)*||h||_1) for this synthetic normalized scalar. The normalization is not an acceptance-probability denominator.

Retain the last W=4 epoch transitions. A cache entry stores its midpoint value and epoch. On request, assemble the pending changes since that entry's epoch, coalesce identical coefficient indices, and memoize the merged list for all entries of that old epoch. Compare refresh cost against current-coordinate recomputation. If an entry predates retained history, recompute it from current coefficients; it cannot be used until then. If the total requested refresh quote exceeds the full-cache build quote, rebuild. Every served cached entry must have the current epoch. The merged representation retains at most d cached entries, W*d history terms and W*d memo terms, plus a temporary raw list bounded by W*d; the raw ablation may retain O(W^2*d) memo terms. Storage is bounded in coefficient slots, not bytes of runtime allocator memory. Expired entries are retained until requested or replaced by a full rebuild, so this is demand-driven retirement of history rather than proactive eviction of all stale entries.

Three new arms: deferred_raw applies unmerged pending changes, deferred_merge combines them exactly, deferred_guard adds a prefix spending guard and forward fallback. All three use the same illustrative wide-integer weight 4 for refresh and build scores. The full/hybrid dispatch comparators preserve the IX-40 unit-score decisions. The guard admits an action only if 4*(previous core quote + candidate core quote) <= 5*(previous forward quote + current forward quote). Otherwise it executes forward and adds that forward quote. By induction it satisfies the stated 25% allowance at every prefix in this *model*. Quotes are deterministic structural scores, not measured costs or certified runtime lower/upper bounds. Merge planning, history maintenance, allocation and other overheads are outside the guard ledger; actual solve and process timings include these costs. Cache service decisions use current support only; no future support or timing oracle. The guard can admit expensive caches after enough forward credit accumulates.

## Frozen arithmetic audit

18 deterministic cases with seeds distinct from IX-40; d=128,512,1024, eight epochs, six shapes: sparse reused support, dense weak changes, dense large changes, alternating cancellation, support shifts, and history expiry. Query horizon 128 for the first two dimensions and 64 for the largest dimension, except 32 for the dense-large controls. Cancellation cases negate a quarter of the initial kernel coefficients on odd epochs and restore them on even epochs, alternating disjoint requested coordinate sets. This deliberately constructed family tests exact reversals, not general frequency of cancellation in other problems.

1,696 query instances and 34,001 exact arithmetic and branch checks passed. The midpoint and denominator agree with forward for all arms; cached radii contain forward and meet the synthetic normalized 0.005 target. The deterministic receipt records all maintenance, fallback and branch events.

| Counter | Unmerged | Merged |
|---|---:|---:|
| Coordinate update/recompute terms | 1,670,299 | 1,421,464 |
| Cancelled coordinate terms | 0 | 248,835 |
| Zero-net stale refreshes | 0 | 624 |
| Expired entries recomputed | 104 | 104 |
| Full rebuilds | 30 | 30 |

The three cycle controls have 414,720 unmerged terms and 165,888 merged terms (60% reduction). The 248,832 terms removed there plus three elsewhere explain the aggregate difference. Counts exclude full-convolution internal terms; compare end-to-end costs separately. Merging increases the illustrative plan score from 295,327 to 382,716. The guarded version serves 1,611 queries through the cache and falls back on 85, with 27 full builds. It passes all modeled prefix guards; this gives no actual wall-time cap.

## Local CPU measurements

Linux, Node v22.16.0, AMD EPYC 9V74, affinity five logical CPUs, cgroup CPU quota four CPUs and cgroup memory limit 4 GiB. Three dimension-stratified tranches, two repetitions per case/arm, 216 sequential fresh workers. Each worker persists its root table and operator state for its whole stream. All workers completed with no failure or timeout. Total corrected campaign wall time 20.008 s, maximum observed worker peak RSS 55,712 KiB. The 512 MiB Node old-space setting is not an RSS cap.

Ratios of summed case medians, normalized to equally persistent optimized forward:

| Arm | Wins/18 | Median case wall ratio | Aggregate solve wall | Aggregate solve CPU | Aggregate process wall |
|---|---:|---:|---:|---:|---:|
| Forward | 0 | 1.0000 | 1.0000 | 1.0000 | 1.0000 |
| IX-40 full dispatcher | 12 | 0.8614 | 1.1546 | 1.1159 | 1.1029 |
| IX-40 hybrid dispatcher | 13 | 0.7252 | 1.0496 | 1.0156 | 1.0254 |
| Deferred raw | 12 | 0.8030 | 1.0443 | 1.0735 | 1.0250 |
| Deferred merged | 13 | 0.7583 | 0.9965 | 1.0088 | 0.9968 |
| Deferred guarded | 12 | 0.8386 | 1.1386 | 1.1872 | 1.0841 |

No robust overall CPU or wall-time saving against persistent forward is established. Merging improves the raw deferred implementation by about 4.6% in aggregate solve wall time; the cancellation controls give the strongest measured conditional gains:

| d | Cycle raw ms | Cycle merged ms | Raw/merged |
|---:|---:|---:|---:|
|128|11.348|9.344|1.21|
|512|42.864|33.044|1.30|
|1024|80.663|52.951|1.52|

Dense-large changes remain costly (d=1024: 84.629 ms forward, 185.150 ms merged, 204.319 ms guarded). At short horizons the structural guard often still buys caches and is slower than abstaining entirely. A 25% bound on illustrative work does not imply a 25% bound on CPU time. No uniform RSS saving is claimed. Timings are descriptive from one host and two repeats, with no independent statistical confirmation. Workloads were intentionally changed relative to IX-40, so aggregate ratios are not directly comparable across studies.

## Receipts and reproduction

The compact gzip contains all 216 completed worker timing records, per-case common output digests, host information, tranches, seed/case definitions, exact paired-check counts and failure lists. Deterministic counters/events were checked against verify.json for every non-forward timed worker before compaction. Repeated raw output arrays and duplicate deterministic counters were removed. The full deterministic replay regenerates those values. All 81,408 archived paired comparisons passed, including comparisons of forward with itself. The local archive verifier independently replayed reference digests, exact audits, source hashes and timing statistics. Git blob hashes of the executed source, benchmark, exact receipt and compact timing archive match the local bytes.

    node deferred.js verify
    python verify_receipt.py
    python benchmark.py /tmp/ix41-lo --tranche lo --reps 2
    python benchmark.py /tmp/ix41-mid --tranche mid --reps 2
    python benchmark.py /tmp/ix41-high --tranche high --reps 2

Use fresh output directories. Initial streamed-launch request was rejected by the execution environment before timing; the three ordinary tranche commands ran successfully. No benchmark rows were discarded. Hosted replay verifies arithmetic and archived statistics, not equality of new host timings.

## Next boundary

Test a low-overhead, density-aware retirement policy with independent long/short demand streams and a stronger forward default. A useful next kernel experiment is sharing coefficient histories across groups of stale coordinates, charging merge work and comparing against a block-based checkpoint representation. Preserve the dense-change failures. No cryptographic-scale, arbitrary-circuit simulation, or quantum-advantage conclusion.
