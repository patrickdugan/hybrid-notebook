# IX-43: Bounded per-coefficient change index

Parent IX-42 d2fff17e46a86b12498e7f992eca25363d6d0a6f, both hosted checks passed. Generic synthetic signed-shift scalar contractions. No cryptographic workload, recovery data, QPU use or paid inference.

## Index invariant and exact reconstruction

For a coefficient vector f(t), store, for each coefficient i, a time-ordered deque of (e,f_i(e-1)) for its nonzero replacements at transition e. The input supplies unique changed coefficient indices per transition and exact signed differences, with no changes omitted. Keep an intrusive doubly linked list ordered by last change epoch, newest first, of coefficients that have at least one retained change. At an append, move changed indices to the front. A ring of changed-index lists expires the oldest transition in each bounded W-epoch window. Remove a coefficient from the linked list only when its deque becomes empty.

For a retained stale epoch s<t, traverse the list until last(i)<=s. Those visited are exactly the K distinct coefficients touched in (s,t]. For each, binary search its deque for the first e>s. The stored pre-change value is f_i(s), since no transition on that coordinate lies between s and e. The net difference is f_i(t)-f_i(s). Skip zero differences. This also handles exact cancellations, irrespective of the number of intermediate reversals. The result is memoized by stale epoch within the current epoch. Empty transitions and history expiry are tested. The implementation assumes consecutive epochs in signed 32-bit range, bounded exact safe-integer coefficients, and one change per coefficient per transition, as supplied by the fixtures. It does not independently scan for missing deltas.

With at most W changes per coefficient, a fresh range query uses O(K log(W+1)) time including enumeration; output length can be less than K when changes cancel. Returning an existing memoized result is a lookup, but consuming it still costs its length. Append/expiry cost is amortized O(number of changes appended and expired) plus epoch bookkeeping, assuming ordinary array/map operations. Deque prefixes are compacted when at least half the array is dead; compaction copies charge to expired records. Active record count M<=Wd, allocated logical record slots <=2M after append/eviction, with O(d+W+M) auxiliary index, ring and deque state and at most Wd memoized output pairs. Allocator capacity, temporary arrays and peak RSS are different quantities; record slots are not memory bytes. No worst-case sublinear dense-query guarantee follows. The linked list and binary-search metadata can cost more than a dense snapshot even when it visits fewer coefficient values.

The IX-42 adjoint refresh identity is unchanged: the signed-shift scalar midpoint is updated by applying the exact net coefficient vector. Directed normalized scalar radius is eta(t)*||h||_1*max(root radii)/(2*2^96*max(1,eta(t)*||h||_1)). It encloses the forward interval by the triangle inequality. This is a synthetic scalar normalization, not an acceptance probability.

## Standalone exact audit and measured history benchmark

Thirty new seeded cases, d in {128,512,2048}, windows 32 and 128, 256 transitions, five families: sparse random four-index drift, repeatedly touched hot subset, deliberate alternating hot-subset reversals, dense churn, and idle-heavy periods. Every transition requests distinct ages from one, the longest retained age, and two seeded intermediate ages. The four history modes (linear scan, dyadic, snapshot, per-coefficient index) are compared with independent dense snapshot differences for every coordinate. 105,813,504 exact coefficient comparisons and 118,092 range requests across the four arms pass. Checksums and deterministic counters match in every timed worker.

Two fresh processes per case/arm, randomized separately in each dimension tranche, 240 successful workers. Linux Node v22.16.0, AMD EPYC 9V74, five logical CPUs in affinity mask, cgroup CPU quota four CPUs and memory limit 4 GiB. No worker failures. The 2,048-dimension tranche hit the outer 45-second tool timeout after 58 completed measurements; the remaining 22 were run in the same fixed order with the resume driver. All completed records were preserved. The initial driver was then extended to resume without rerunning completed keys. The 512 MiB worker heap ceiling is not a hard RSS cap. Peak process maxRSS observed 186,904 KiB.

The following are sums of per-case medians of worker wall times, including generation of the entire synthetic trajectory, history construction, maintenance, range lookups, statistics and common exact checksum consumption. They exclude output serialization/startup; process wall times are also retained. These are instrumented history-only runs, not end-to-end adjoint contraction timings. Fixture generation retains independent snapshots in every arm, so process RSS includes common inputs and is not a measurement of history storage alone. Baseline scan/dyadic/snapshot are standalone reproductions of the respective IX-42 history methods, not a claim of optimized implementations. The linear and dyadic baselines scan retained metadata to count peak slots each epoch. These costs and index instrumentation may affect the ranking.

| Shape | Linear scan / snapshot | Dyadic / snapshot | Index / snapshot |
|---|---:|---:|---:|
|Sparse|1.1402|1.2940|1.2845|
|Hot|2.5959|1.6486|1.4074|
|Cycle|5.7811|1.4299|1.4666|
|Dense|4.8548|2.0604|1.8540|
|Idle|1.1074|1.1351|0.9155|
|All|4.0853|1.8432|1.6695|

Aggregate sums of medians: scan 8553.107 ms, dyadic 3859.023 ms, snapshot 2093.639 ms, index 3495.358 ms. Index wins 28/30 against scan, 23/30 against dyadic, 4/30 against snapshot. Snapshot is the strongest overall comparator. Index saves 8.45% relative to snapshot in the idle family aggregate, a descriptive result with two repeats; sparse/hot/cycle and dense family aggregates lose. It reads 6,547,503 candidate old values and performs 34,984,132 binary probes, 1,530,217 appends, 1,051,884 evictions and 942,181 compaction copies. Dense churn dominates those counts. The index peak allocated record slots on sparse/idle cases are 646 and 65, versus up to 264,192 snapshot coefficient slots; the largest dense index case reaches 500,740 allocated record slots versus the same snapshot maximum. These are heterogeneous logical storage units, not a memory reduction factor.

## Matched IX-42 contraction replay

The complete pinned IX-42 notebook is extended with index32 and index_gate. The matched 18 cases, 2,016 queries and original 32-epoch update/build rules are preserved. index32 gives exactly the same 4,545,876 coordinate terms, 52 expired coordinates, 2,496 zero-net refreshes and 36 full builds as scan32, dyadic32 and snapshot32. It reads 227,096 candidate old values, performs 666,546 binary probes, 90,804 appends, 18,973 evictions, 708,564 modeled link writes and 17,509 compaction copies. The tree reads 277,930 query coefficients and 166,675 append-merge coefficients; snapshot reads 617,344 query coefficients and writes 585,728 coefficients. The counts differ in type and should not be added as if all operations have equal cost.

index_gate is a separate prospective deterministic heuristic. If the current transition changed at least d/4 coefficients, serve the current query using forward without planning refreshes. Otherwise compare the modeled immediate cache build-or-refresh plus service score against the modeled forward quote; use forward when the cache quote exceeds the forward quote. No known horizon or future query support enters the rule. History maintenance is still paid on every epoch, even during fallback. The guard's scores exclude index construction and planner overhead and are not measured time bounds. It performs 1,632 fallbacks (513 dense, 1,119 quote), serves 384 cached queries, performs 15,660 coordinate refresh/recompute terms and zero full builds. It gives up reuse opportunities; no timing savings follow from the lower term count. The integrated audit passes 56,583 interval and maintenance comparisons plus the inherited 413,406 independent history checks. All arms preserve exact midpoint and denominator; every interval contains the forward radius and meets normalized 0.005. Integrated contraction runtime has NOT been measured in this turn. The optional timed notebook runner is prepared for a later matched CPU benchmark.

## Receipts and replay

    node history_audit.js audit > /tmp/ix43-history.json
    cmp /tmp/ix43-history.json history.json
    node notebook.js verify > /tmp/ix43-notebook.json
    cmp /tmp/ix43-notebook.json notebook.json
    python verify_timing.py

For fresh standalone timings, use new output filenames:

    python bench_history.py /tmp/ix43-128.jsonl 128
    python bench_history.py /tmp/ix43-512.jsonl 512
    python bench_history.py /tmp/ix43-2048.jsonl 2048

Use --resume only on the original interrupted file; existing worker keys are skipped. If a worker failure is present, preserve the file and start a new labeled run. The compact gzip timing archive contains every worker timing/RSS field, mode, repetition, host/source metadata, and interruption record. Duplicate deterministic counters and checksums reside in history.json, from which the verifier checks the frozen source and regenerates the exact audit in CI. Each timed worker was validated against that audit before compaction. Git blob hashes for the timed source, exact receipt and compressed timing archive match local bytes. Hosted replay does not reproduce historical elapsed times. No new Lean theorem, manuscript edit, quantum advantage or arbitrary-circuit result.

Next: investigate a compact per-index epoch bitmask for windows up to 32 or 64, with dense contiguous old-value records and constant-time next-change selection. Include an equally optimized snapshot and linear scan. Use a prospective density switch or abstain before expensive index construction; test actual integrated runtime rather than relying on operation counts.
