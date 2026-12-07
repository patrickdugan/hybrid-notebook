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
