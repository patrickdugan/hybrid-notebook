# IX-66: Controlled observable overlap and bounded journal retention

Parent: [IX-65](https://github.com/patrickdugan/hybrid-notebook/tree/de209dba3713a06bd3327f6367eefa8a9ee8efc7/paper/strategy9/ix65_predictive_contraction).

## Scope and fixture construction

Exact classical rational-Pauli contractions, zero QPU expenditure. Six active qubits receive one, two, or three rounds of rational X rotations. Initial signed Y rotations prepare all qubits; spectator labels distinguish disjoint cones. Thirty distinct observable labels arrive in groups of five or ten. Group-index bits select different Y/Z labels within an active coset; shared spectator labels ensure eventual identical backward support on that coset, whereas distinct spectators yield disjoint supports under this circuit family. The overlap knob is categorical: 0 = separate coset per group, 0.5 = groups paired within cosets, 1 = common coset. It is not a measured Jaccard fraction. For an odd number of groups, the final paired-mode group is a singleton.

Matched synthetic grid: n=8,12,15, seed 0. Fresh synthetic grid: n=10,12,15, seed 2. Both cover three depths, two arrival sizes and three overlap settings. The sign seeds change coefficients, not the dependency topology; n=12,15 overlap across splits. These are constructed controls, not independent realistic-circuit generalization tests. No future observable label enters the online session. The total arrival count is known, as in IX-65.

## Bounded cache policy

Fresh discovery and IX-65 retained journals are controls. Bounded policies use a separate direct-mapped tagged cache of 256, 1024 or 4096 logical slots. Active working maps remain separate, with the inherited one-million-entry cap; retained slot limits do not bound total process memory. A retained exact value terminates discovery and is copied into the active scratch map. Descriptor-only hits can reuse completed structural rows. Copies are immutable with respect to retained eviction; all active dependencies stay resident until evaluation ends.

The value policy admits only completed exact rows. The both policy also admits descriptors during discovery, including incomplete probes. Cache lookup, copy, insertion and replacement are metered; replacement never invalidates active state. Optional admission that cannot fit the meter is skipped. Evaluation quotes include up to three admission traffic slots per computed row. Every arrival preserves the IX-65 state preparation/read reserve. Exact scalar publication and statevector comparison are unchanged. Cache objects and journal entry counts are logical metadata, not byte/RSS measurements.

## Results, groups of five

| Split | Overlap knob | Policy | Charged work | Retained peak slots | Scratch/journal peak entries | Value hits |
|---|---:|---|---:|---:|---:|---:|
| Matched | 0 | fresh | 1,394,316 | 0 | 1931 | 0 |
| Matched | 0 | reuse | 1,394,316 | 0 | 11586 | 0 |
| Matched | 0 | value-1024 | 1,599,964 | 613 | 1931 | 0 |
| Matched | 0 | value-4096 | 1,595,836 | 1546 | 1931 | 0 |
| Matched | 0 | both-1024 | 1,756,677 | 613 | 1931 | 0 |
| Matched | 0.5 | fresh | 1,394,316 | 0 | 1931 | 0 |
| Matched | 0.5 | reuse | 846,240 | 0 | 5898 | 720 |
| Matched | 0.5 | value-1024 | 1,290,411 | 628 | 1931 | 936 |
| Matched | 0.5 | value-4096 | 949,973 | 1576 | 1931 | 720 |
| Matched | 0.5 | both-1024 | 1,756,635 | 628 | 1931 | 0 |
| Matched | 1 | fresh | 1,394,316 | 0 | 1931 | 0 |
| Matched | 1 | reuse | 465,276 | 0 | 2006 | 600 |
| Matched | 1 | value-1024 | 873,597 | 636 | 1931 | 1322 |
| Matched | 1 | value-4096 | 497,801 | 1594 | 1931 | 600 |
| Matched | 1 | both-1024 | 1,530,841 | 636 | 1931 | 251 |
| Fresh | 0 | fresh | 1,618,038 | 0 | 1931 | 0 |
| Fresh | 0 | reuse | 1,618,038 | 0 | 11586 | 0 |
| Fresh | 0 | value-1024 | 2,065,072 | 613 | 1931 | 0 |
| Fresh | 0 | value-4096 | 2,059,959 | 1546 | 1931 | 0 |
| Fresh | 0 | both-1024 | 2,259,021 | 613 | 1931 | 0 |
| Fresh | 0.5 | fresh | 1,618,038 | 0 | 1931 | 0 |
| Fresh | 0.5 | reuse | 836,262 | 0 | 5898 | 1080 |
| Fresh | 0.5 | value-1024 | 1,466,475 | 628 | 1931 | 1416 |
| Fresh | 0.5 | value-4096 | 984,299 | 1576 | 1931 | 1080 |
| Fresh | 0.5 | both-1024 | 2,258,937 | 628 | 1931 | 0 |
| Fresh | 1 | fresh | 1,618,038 | 0 | 1931 | 0 |
| Fresh | 1 | reuse | 291,678 | 0 | 2006 | 900 |
| Fresh | 1 | value-1024 | 918,527 | 636 | 1931 | 2215 |
| Fresh | 1 | value-4096 | 338,253 | 1594 | 1931 | 900 |
| Fresh | 1 | both-1024 | 1,995,317 | 636 | 1931 | 321 |

At full overlap, persistent reuse cuts fresh discovery substantially; value-only capacity 4096 approaches the unbounded control. At zero overlap, cache writes and evictions incur pure overhead. Descriptor admission causes substantial replacement churn and may displace exact values. A high hit count by itself does not measure saved contraction work: hits at shallow prefixes can be less valuable than a single hit that terminates a wide subtree.

All 22710 exact output comparisons passed, including the capacity-one forced eviction audit. The study runs 108 fixtures with seven policies each. Each split checks 1701 arrival reserves, 1134 ledger/completion conditions and 432 cache conditions. The audit forces replacement while active dependencies remain valid.

## Reproduction

```sh
p=paper/strategy9/ix66_overlap_cache
for mode in audit matched fresh; do
  node "$p/study.js" "$mode" > "/tmp/ix66-$mode.json"
  cmp "/tmp/ix66-$mode.json" "$p/$mode.json"
done
node --expose-gc "$p/timing.js"
```

The deterministic receipts are exact logical-work results. The separate timing harness records seven samples per policy and fixture, with one warm-up, rotating policy order, explicit GC between timed runs, exact reference validation outside the timed region, and host metadata. Timing results depend on the host and are not asserted byte-for-byte.

## Next

Test admission based on estimated avoided descendant work, with a charged bounded index. Compare exact-value-only retention with a compact typed-array layer-block cache. Use independently generated sparse and dense circuits with controlled cross-arrival dependency overlap before promoting a general retention policy.

## Archived hosted CPU calibration

The timing harness ran successfully on a GitHub-hosted Linux x64 AMD EPYC 7763 runner (4 logical CPUs, Node v22.23.5). The original timing job is [146764351658](https://github.com/patrickdugan/hybrid-notebook/actions/runs/47858073660/job/146764351658) at commit `dfa29764874f88ba4b4d3f719f0376dc932fb17d`. All 252 timing samples are archived in `timing-hosted.json`; the 36 per-case/policy logical totals exactly match the deterministic fresh receipt. The timer measures session construction plus all six five-label arrivals, excluding explicit GC and reference comparisons. There is one warm-up per arm, rotated order, seven measured repetitions. No CPU affinity or dedicated-host controls; observed ranges show substantial host/JIT/GC noise. This is one host run, not a universal conversion from logical work to time. The reference is the instrumented exact Gaussian-integer implementation, not an optimized generic statevector library. No GPU/TPU/QPU timings were performed.

| Qubits | Overlap | Policy | Median ms | Min–max ms | Logical work |
|---:|---:|---|---:|---:|---:|
| 10 | 0 | state | 26.8241 | 21.8154–40.08 | 290,989 |
| 10 | 0 | fresh | 2.6163 | 2.3841–13.9545 | 161,820 |
| 10 | 0 | reuse | 2.1757 | 1.8785–10.7381 | 161,820 |
| 10 | 0 | value-1024 | 3.7387 | 3.3065–15.3417 | 190,753 |
| 10 | 0 | value-4096 | 3.7554 | 3.3492–13.2936 | 190,185 |
| 10 | 0 | both-1024 | 6.2611 | 4.0586–22.9743 | 212,839 |
| 10 | 0.5 | state | 24.9369 | 20.7901–33.7108 | 290,989 |
| 10 | 0.5 | fresh | 6.0431 | 2.5292–13.7712 | 161,820 |
| 10 | 0.5 | reuse | 2.8586 | 1.1025–7.8882 | 83,916 |
| 10 | 0.5 | value-1024 | 3.0121 | 2.525–17.7836 | 145,990 |
| 10 | 0.5 | value-4096 | 4.0868 | 1.8267–10.2777 | 98,687 |
| 10 | 0.5 | both-1024 | 8.2653 | 3.703–16.0086 | 212,827 |
| 10 | 1 | state | 24.7118 | 22.7864–27.236 | 290,989 |
| 10 | 1 | fresh | 2.6823 | 1.9959–8.6864 | 161,820 |
| 10 | 1 | reuse | 1.674 | 0.5783–3.4008 | 29,380 |
| 10 | 1 | value-1024 | 3.272 | 2.1157–13.8336 | 116,610 |
| 10 | 1 | value-4096 | 1.0779 | 0.797–3.8501 | 34,055 |
| 10 | 1 | both-1024 | 10.4185 | 3.5949–16.5285 | 209,846 |
| 15 | 0 | state | 105.1117 | 102.9258–112.6131 | 10,289,330 |
| 15 | 0 | fresh | 2.9325 | 2.7266–12.9296 | 200,310 |
| 15 | 0 | reuse | 6.3686 | 5.4472–14.2726 | 200,310 |
| 15 | 0 | value-1024 | 9.0319 | 5.7368–13.1578 | 236,860 |
| 15 | 0 | value-4096 | 5.521 | 4.0649–8.8841 | 236,142 |
| 15 | 0 | both-1024 | 4.7414 | 4.5043–5.6269 | 264,706 |
| 15 | 0.5 | state | 104.5593 | 101.6275–110.8582 | 10,289,330 |
| 15 | 0.5 | fresh | 2.4069 | 2.3632–17.1918 | 200,310 |
| 15 | 0.5 | reuse | 1.3164 | 1.2799–3.0158 | 103,206 |
| 15 | 0.5 | value-1024 | 14.1377 | 5.916–21.0245 | 180,355 |
| 15 | 0.5 | value-4096 | 6.6969 | 4.3074–11.3832 | 121,585 |
| 15 | 0.5 | both-1024 | 7.1061 | 4.6241–15.332 | 264,697 |
| 15 | 1 | state | 107.2912 | 102.5517–112.5656 | 10,289,330 |
| 15 | 1 | fresh | 2.7415 | 2.3469–10.6074 | 200,310 |
| 15 | 1 | reuse | 1.0082 | 0.6532–2.7987 | 35,870 |
| 15 | 1 | value-1024 | 3.7386 | 1.7898–7.5243 | 99,759 |
| 15 | 1 | value-4096 | 1.7176 | 1.0581–4.0681 | 41,613 |
| 15 | 1 | both-1024 | 13.5051 | 4.268–24.2121 | 236,601 |

At 15 qubits with full overlap, retained discovery reduces median elapsed time from 2.7415 ms (fresh) to 1.0082 ms, and the bounded value-4096 arm reaches 1.7176 ms. For disjoint cones, fresh and reuse incur identical modeled work, yet fresh is faster on this 15-qubit timing run (2.9325 vs 6.3686 ms), illustrating the unpriced physical impact of larger live maps. The bounded value cache wins on modeled work at full overlap but still pays indexing/copy/replacement costs; it is slower than fresh at some partial-overlap settings. Do not extrapolate the timing ratios beyond these constructed circuits and host.

Optional cache admission reads the candidate slot before the combined meter charge; when the charge cannot fit, admission is skipped. There were 11 skipped admissions across the deterministic study grid. Gate metadata, allocator behavior, hashing arithmetic, skipped probe inspection, and instrumentation are outside the abstract operation schedule. No total-process RSS measurement was performed. The isolated execution container could not resolve github.com, so the exact pinned Node timing was executed and retrieved through hosted CI instead of a local clone.
