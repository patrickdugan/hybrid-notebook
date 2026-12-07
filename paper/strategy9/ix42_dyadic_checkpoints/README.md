# IX-42: Bounded dyadic coefficient checkpoints

Parent IX-41 27d1431d0fa1ece5391f86755af6fa75748b81b4, both hosted checks passed. Generic synthetic signed-shift scalar contractions. No new recovery data, cryptographic inputs, QPU use, or paid inference.

## Exact history representation

Fix the directed doubled root midpoint vector m and the signed shift T with T^d=-I. Let delta_e=f(e)-f(e-1). An aligned block (a,b] of power-of-two length stores the exact sparse coefficient vector D(a,b)=sum_{e=a+1}^b delta_e=f(b)-f(a). Its two children merge by coefficientwise addition, removing zeros. A retained interval (s,t] decomposes into disjoint maximal aligned blocks. Their sum is f(t)-f(s), so refreshing a cached coordinate b_j(s) by the corresponding signed-shift scalar sum gives b_j(t). The original directed uniform error radius remains eta(t)*||h||_1*max(root radius), normalized by 2*2^96*max(1,eta(t)*||h||_1). This encloses the forward interval by the triangle inequality. The normalization is a generic scalar normalization, not an acceptance probability.

Retain all completed aligned blocks entirely contained in (t-W,t], W=32. Insert the new length-one block and merge completed siblings before evicting expired blocks. For any retained query interval there are at most two maximal dyadic blocks at each level (otherwise adjacent interior siblings can be merged), yielding the conservative cover bound 2 log2(W)+1. Greedy right-to-left alignment implements that cover. For power-of-two W, the count of retained blocks after eviction is at most sum_{l=0}^{log2 W} W/2^l=2W-1. Each net vector has at most d coefficients. Hence retained history uses at most (2W-1)d coefficient entries, plus transient append/merge storage O(d log W), memoized net vectors at most Wd, and at most d cached coordinates. This counts coefficient entries, not allocator bytes. Cancellation does not imply cheap construction. Every append merges at most log2 W pairs; coefficient processing can be O(d log W) in the worst case. A query covers O(log W) blocks but can still read O(d log W) entries. Snapshot differencing stores W+1 full vectors and reads d entries per distinct stale epoch; a sparse linear scan stores one delta per transition and reads the actual logged entries. All memoize each distinct stale epoch within the current epoch. The history arithmetic is exact Number integer arithmetic for coefficients bounded by 31; differences are bounded by 62 and adjacent merges telescope. Directed contraction uses the parent's exact Number-convolution bound and BigInt arithmetic. Expired entries are recomputed, and cached values are used only after validating their current epoch.

## Executed tests

Independent history test: dimensions 17, 96 transitions, all retained suffixes at every epoch in random, alternating reversal and empty-transition controls. Compare every net coordinate to independent snapshots. 413406 checks pass; maximal dyadic cover 8 versus maximal linear cover 32. The main suite uses 18 new seeded cases, dimensions 128,512,1024, horizons 32 or 128 queries, 32 or 64 epochs. Shapes: hot support, sparse drift with rotating requests, cycle reversal, dense churn, expiry and support shift. All six arms receive identical inputs. The four history modes use the same refresh-versus-recompute and full-build score rule; scan4 uses a four-epoch window, scan32, dyadic32 and snapshot32 use the same 32-epoch window. Compare against persistent forward and the IX-40 full dispatcher. All 40452 contraction and maintenance checks passed across 2016 original query instances; identical midpoints and denominators, radius containment and normalized radius at most 0.005. The three equal-window methods have identical coordinate terms, expiry, refreshes, misses, recomputations and rebuilds. The cycle and expiry controls exercise their intended paths.

| Counter (sum except peak) | Scan 4 | Scan 32 | Dyadic 32 | Snapshot 32 |
|---|---:|---:|---:|---:|
|Coordinate update/recompute terms|8502956|4545876|4545876|4545876|
|Expired coordinates recomputed|6292|52|52|52|
|Zero-net refreshes|0|2496|2496|2496|
|Full rebuilds|36|36|36|36|
|History query coefficient reads|215315|663447|277930|617344|
|Append merge reads|0|0|166675|0|
|Snapshot coefficient writes|0|0|0|585728|
|Range blocks read|972|7125|2406|1113|
|Peak retained history entries|4050|31279|57482|33792|

Longer history eliminates 46.54% of coordinate terms relative to scan4. At equal window, dyadic cuts query reads 58.11%, and query-plus-append coefficient reads 32.99%, compared with scan32. Peak retained history entries increase. Snapshot writes and map costs are different operations; the counters alone cannot predict elapsed time.

## Measured runtime

Linux Node v22.16.0 on AMD EPYC 9V74; affinity to five logical CPUs, cgroup CPU quota four CPUs, cgroup memory limit 4 GiB. Three separately randomized dimension tranches, two fresh workers per arm/case, 216 sequential workers, no failures or timeouts. Sum of tranche elapsed time 27.462 seconds. Maximum worker VmHWM 80852 KiB. The 512 MiB Node heap option is not a hard RSS cap. Each worker retains roots and cache across epochs, including forward. Setup, maintenance, generation, contractions and validation are inside solve time. The driver retains output digests and measures process wall including startup and serialization.

| Arm | Solve wins/18 | Median case ratio | Aggregate wall / forward | Aggregate CPU / forward | Aggregate process wall / forward |
|---|---:|---:|---:|---:|---:|
|Forward|0|1|1|1|1|
|Full dispatcher|7|1.12461|3.25252|2.48556|2.44600|
|Scan 4|8|1.52063|1.95285|1.76756|1.64342|
|Scan 32|8|1.03135|1.60221|1.53575|1.38038|
|Dyadic 32|10|0.97297|1.59443|1.52213|1.38243|
|Snapshot 32|10|0.96300|1.57560|1.47219|1.36732|

Aggregate ratios use sums of case medians; lower is better. Dyadic's aggregate solve time improves on same-window scan by about 0.49%, while snapshot is slightly faster. The deliberately constructed cycle at d=128 runs 20.071 ms scan32 vs 12.161 ms dyadic32; at 512, 53.295 vs 43.509 ms; at 1024, 103.636 vs 95.281 ms. On the largest churn case, forward takes 72.454 ms and dyadic 294.762 ms; the longest-window caches also lose on shifting dense demand. Forward wins the aggregate despite the conditional savings. Two repeats and one host provide descriptive exploratory evidence; small differences are unresolved. The workloads differ from IX-41, so cross-study aggregate ratios are not matched comparisons. No uniform memory or CPU saving is established. No timing guarantee, new Lean theorem, or arbitrary quantum circuit simulation claim.

## Archive

All completed workers' timing columns, host/fixture metadata, failure lists and common per-case output digests are retained in runtime_compact.json.gz. The timed driver checked 96768 paired equalities and inequalities, including forward self-comparisons, before compaction. The archive omits duplicate raw coefficient/output arrays and deterministic counters, which can be regenerated. Source and receipt Git blob hashes were independently matched to executed local bytes. Local receipt verifier regenerates exact results, digests, source hashes and timing statistics. Hosted replay checks archived results rather than asserting equal host timings.

    node checkpoint.js verify
    python verify_receipt.py
    python benchmark.py /tmp/ix42-lo --tranche lo --reps 2
    python benchmark.py /tmp/ix42-mid --tranche mid --reps 2
    python benchmark.py /tmp/ix42-high --tranche high --reps 2

Use fresh output directories. All corrected timing workers succeeded; an attempted streaming tool launch was rejected before execution, then ordinary subprocess invocations completed. No timed rows discarded.

Next: test a persistent per-coefficient change index which enumerates only indices touched since a stale epoch, with exact old-value reconstruction and bounded history. Combine with a strong forward default for dense churn. Do not interpret block count alone as end-to-end improvement.
