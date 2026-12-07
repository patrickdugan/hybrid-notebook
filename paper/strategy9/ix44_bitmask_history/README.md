# IX-44: Word-sized change masks and density-aware retirement

Parent IX-43 0bc1ec5f94d3cfbc20cfbf4373c3e34bdf575656, both hosted checks passed. Generic synthetic signed-shift scalar contractions only. No cryptographic workload, recovery data, new manuscript claim, paid inference or QPU use.

## Exact history invariant

For windows W=32 or 64, coefficient i has one or two unsigned 32-bit words, with bit slot (e-1) mod W set exactly when a retained transition e changes i. Store the old coefficient value at that slot in a contiguous signed-byte array. When a slot is recycled, clear every old live bit listed in its changed-index ring before accepting the new transition. A last-touch list in decreasing epoch order enumerates exactly the K distinct coefficients changed after a requested stale epoch s. The chronological range (s,t] is decomposed into contiguous word fragments from slot s mod W; it has at most three fragments for W<=64. Intersect each fragment with the coefficient mask, locate the lowest set bit in the first nonempty fragment using a 32-bit count-leading-zeros operation, and retrieve the pre-change value. The first later transition's old value is exactly f_i(s), giving f_i(t)-f_i(s), including cancellations. Empty transitions advance the ring normally.

Each fresh query uses O(K) machine-word operations for the two fixed widths, plus result construction. Memoization is scoped to the current epoch. Updates/expiry cost O(number of changed and expired indices), assuming ordinary array/map operations. The fixed typed buffers occupy d*(W+13+4*(W/32)) bytes (49d at W32, 85d at W64), excluding changed-index ring lists, output memoization and runtime metadata. Snapshot's typed coefficient ring uses (W+1)d bytes. Dense old-value allocation is a tradeoff; this is not a general sparse-memory bound. Inputs have coefficients in [-31,31], unique nonzero exact replacements per transition, no omitted changes, and consecutive epochs in signed 32-bit range. The optimized scan uses an Int16 accumulator and generation stamps; intermediate sums telescope between bounded coefficient values, so these sums fit. The snapshot uses the same signed-byte bound and a W+1 circular buffer.

## Matched integrated experiment

Thirty new seeded workload shapes across d=128,512,1024, W=32/64, with 2W+5 epochs: drift, idle, alternating reversal, dense churn and shifting support. Four explicit d=128 retirement/restart and expired-coordinate controls extend the suite to 34 cases and 6,262 queries. Six equally persistent modes share the same input generation, exact bounded Number convolution, BigInt midpoint/radius contractions, and cache refresh/build decisions for the four unguarded history modes. The normalized scalar interval encloses the forward interval and meets radius 0.005; this is not an acceptance-probability denominator.

The density gate starts with no allocated history. A transition changing at least d/4 coefficients retires active history and cached coordinates, and uses forward during that epoch. On later sparse transitions the gate can restart at the current state (a fresh origin, no stale entries). Before constructing history, compare the immediate modeled cache acquisition/service score with the forward quote. With an active history, plan the requested refresh and use forward if its modeled cost is larger. Quotes use the same fixed illustrative operation weights inherited from IX-43. The rule sees current state and current request only. Index planning and maintenance are charged in measured runtime, and the quote is not a time bound or cumulative spending guarantee.

The independent history audit checks every retained suffix for random, cycle, empty and word-boundary trajectories at dimension 17, over 3W+3 transitions. It performs 3,572,992 coefficient comparisons across 210,176 range requests. It also checks all 5,120 possible circular starting slots and lengths for W32 and W64, with a maximal three-fragment cover. The integrated audit passes 125,496 arithmetic and decision checks; stale expiry, reversal, retirement and restart paths are exercised.

| Counter | Scan | Snapshot | Binary index | Word mask |
|---|---:|---:|---:|---:|
| Coordinate terms | 14,794,840 | 14,794,840 | 14,794,840 | 14,794,840 |
| Expired coordinates | 16 | 16 | 16 | 16 |
| Refreshes | 102,544 | 102,544 | 102,544 | 102,544 |
| Zero-net refreshes | 9,616 | 9,616 | 9,616 | 9,616 |
| Full rebuilds | 192 | 192 | 192 | 192 |
| History coefficient reads | 2,728,404 | 2,013,696 | 924,371 | 924,371 |
| Binary probes | 0 | 0 | 3,856,509 | 0 |
| Word probes | 0 | 0 | 0 | 929,928 |

Word probes are 75.89% fewer than the binary probe count, though their individual cost differs. The gated arm uses forward 3,206 times (1,880 dense and 1,326 quote fallbacks), serves 3,056 queries through the cache, starts history 18 times and retires it twice. It performs 631,756 coordinate terms and zero full builds. The gate includes deliberate sparse-to-dense-to-sparse controls; it may never acquire a cache in other regimes.

## Measured timing

Linux Node v22.16.0, AMD EPYC 9V74, affinity five logical CPUs, cgroup CPU quota four CPUs and memory limit 4 GiB. Three dimension-stratified tranches, two repetitions per case/mode, 408 sequential fresh workers, all completed. Total elapsed tranche wall 59.119 s; maximum observed process peak RSS 111,108 KiB. The 512 MiB old-space limit is not a hard RSS cap. Worker solve time charges root preparation, input generation, cache management, query contractions, validation and output row storage. Process wall also includes startup and serialization. Two repetitions on one host make these exploratory descriptive measurements, not a confirmed small speedup.

| Mode | Wins /34 vs forward | Median case ratio | Aggregate solve wall | Aggregate CPU | Aggregate process wall |
|---|---:|---:|---:|---:|---:|
| Forward | 0 | 1 | 1 | 1 | 1 |
| Scan | 13 | 1.0847 | 2.3344 | 2.2639 | 1.9186 |
| Snapshot | 17 | 1.0036 | 2.1148 | 1.9460 | 1.7838 |
| Binary | 16 | 1.0772 | 2.3603 | 2.2482 | 1.9304 |
| Bitmask | 15 | 1.0751 | 2.3115 | 2.1738 | 1.9019 |
| Gated bitmask | 19 | 0.9749 | 0.9867 | 0.9931 | 1.0208 |

Aggregate ratios use sums of per-case medians. Bitmask wins 18/34 vs binary and 7/34 vs snapshot; 2.07% aggregate solve-wall improvement relative to binary. Snapshot is fastest unguarded history in aggregate. Gated bitmask is near parity with forward; slight solve savings disappear at process scope. In the churn family, unguarded bitmask costs 4.9469x forward, gated costs 1.0269x. At d1024 W64 dense churn: forward 141.150 ms, bitmask 926.865 ms, gate 143.611 ms. Idle aggregate bitgate 0.8915x forward, cycle 0.9533x, drift 1.1302x, shift 0.9901x. No robust general speed or memory saving is established. All timing rows and losses retained.

## Reproduction and archive

`notebook.js` and `bitmask.js` are the new implementations. `index.js` is the pinned IX-43 binary comparator. `benchmark.py` retains the parent measurement protocol. `verify.json` contains exact counters; `summary.json` is recomputed from archived worker samples. Five ordered binary pieces timing.part00 through timing.part04 reconstruct one gzip (SHA-256 c7fc2854a42becdd6bf7dfa79682cfa19945f1406d6e3e6e680d3c3c13552338). All 408 worker timings, process measurements, fixture metadata and 34 common exact-output digests are retained. Deterministic counters were checked against the independent audit before compaction. Duplicate full output arrays are regenerated, not stored. Archive verifier checks source hashes, counts, all unique worker keys and summary arithmetic, and regenerates every forward digest. Fresh exact replay checks every contraction. Hosted CI does not try to reproduce historical elapsed times.

    node notebook.js verify > /tmp/ix44-verify.json
    cmp /tmp/ix44-verify.json verify.json
    python3 verify_timing.py
    python3 benchmark.py /tmp/ix44-lo --tranche lo --reps 2
    python3 benchmark.py /tmp/ix44-mid --tranche mid --reps 2
    python3 benchmark.py /tmp/ix44-high --tranche high --reps 2

The first local audit was extended before timing to explicitly test retirement and expired-entry branches. The final audit, every completed timed worker and the archive digest verifier passed locally. The byte-identical source/receipt blobs and split archive hashes were verified during transfer. No QPU seconds.

Next: pursue a generic bounded-work admission experiment with a typed snapshot cache as the sparse-history comparator, a cheap persistent forward default, separately calibrated prospective admission and retirement quotes, disjoint confirmation streams and actual process cost. Bit-probe counts alone do not justify further implementation complexity.
