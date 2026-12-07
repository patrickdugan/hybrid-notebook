# IX-67: Value-weighted packed cache admission

Parent [IX-66](https://github.com/patrickdugan/hybrid-notebook/tree/2f5cb4af389336beb7b23f23c90f3be3256220bc/paper/strategy9/ix66_overlap_cache). Exact classical experiments; zero QPU seconds.

## Implementation and cost contract

A retained exact-value cache is separate from active scratch. Each packed slot has a Float64 exact integer tag (1+depth*4^n+Pauli label), signed BigInt64 exact numerator, Uint32 weight and Uint32 insertion epoch: 24 typed bytes per slot. The tag fits the safe integer range on all registered fixtures (n<=15). The denominator range is guarded by the parent arithmetic domain. Empty tags are zero. No future query labels, oracle values or topology class labels enter admission.

Hashed sets contain one or four ways; capacity is 256, 1024 or 4096 slots. All packed policies at equal capacity allocate identical backing-store bytes. FIFO chooses the oldest insertion epoch in a full bucket, with deterministic slot-order ties (hits do not refresh age). Depth score is i+1. Tree score is T(P,i)=min(2^32-1,1+sum of child scores), leaf score zero. The tree score counts repeated dependencies and is a ranking proxy, not a certified bound on saved DAG work. Tree-age divides the insertion score by 1+age. These are static or recency-adjusted reuse proxies, not calibrated probabilities. Since each packed entry has the same byte cost, ranking by score implements a simplified estimated-value-per-byte policy.

Charge four array-initialization slots per capacity slot before allocation (setup can resume across probes). Each lookup charges key reads per way, then two value/score slots on a hit. Admission prepays four slots per way for key/weight/epoch inspection and selection, then four writes plus one replacement slot if needed. Score construction charges one slot plus one per child. The evaluation quote reserves the maximum admission/score traffic per row. Failed optional admission after a scan retains its paid inspection charge, and a scan that cannot be paid does not read the bucket. Hits stop discovery using exact copies in scratch. Capacity limits retained slots; active scratch maps, JS objects, and process memory remain outside the typed-byte total. Parent logical work prices are not measured instructions or wall time. IX-66 object controls retain the original cost convention, including its skipped-admission inspection limitation.

## Registered cohorts

Synthetic: the same 108 IX-66 fixtures, six active qubits, three depths, groups of five or ten, disjoint/paired/common cone classes, matched and fresh dimensions and sign seeds. Twenty-six arms each. The topology is deliberately constructed and the overlap knob is categorical, not a measured Jaccard fraction.

Generated: parent circuit generator, n=10 and 15, matched seeds 72–74 and fresh seeds 84–86, five-label arrivals from the parent fixed roster, eighteen preregistered comparison arms. These seeds are deterministic circuit instances previously used in the sequence, not a blinded independent sample. The generated cohorts test heterogeneous and mostly low-reuse cases. Both studies use a common exact-state reserve, and every arrival verifies the work ledger. An engine may change the state fallback schedule because its quote or probe cost changes; a lower total in that situation does not identify a cache-hit saving.

## Synthetic results (groups of five)

| Split | Overlap | Policy | Charged work | Packed index traffic | Packed bytes | Rejections |
|---|---:|---|---:|---:|---:|---:|
| Matched | 0 | fresh | 1,394,316 | 0 | — | 0 |
| Matched | 0 | reuse | 1,394,316 | 0 | — | 0 |
| Matched | 0 | value-256 | 1,601,954 | 0 | — | 0 |
| Matched | 0 | value-1024 | 1,599,964 | 0 | — | 0 |
| Matched | 0 | value-4096 | 1,595,836 | 0 | — | 0 |
| Matched | 0 | packed-fifo-256 | 2,704,862 | 1,323,996 | 6144 | 0 |
| Matched | 0 | packed-depth-256 | 2,509,212 | 1,128,346 | 6144 | 39,130 |
| Matched | 0 | packed-tree-256 | 2,634,816 | 1,253,950 | 6144 | 39,130 |
| Matched | 0 | packed-direct-1024 | 1,935,148 | 555,579 | 24576 | 0 |
| Matched | 0 | packed-direct-depth-1024 | 1,780,863 | 401,294 | 24576 | 30,857 |
| Matched | 0 | packed-direct-tree-1024 | 1,906,467 | 526,898 | 24576 | 30,857 |
| Matched | 0.5 | fresh | 1,394,316 | 0 | — | 0 |
| Matched | 0.5 | reuse | 846,240 | 0 | — | 0 |
| Matched | 0.5 | value-256 | 1,460,531 | 0 | — | 0 |
| Matched | 0.5 | value-1024 | 1,290,411 | 0 | — | 0 |
| Matched | 0.5 | value-4096 | 949,973 | 0 | — | 0 |
| Matched | 0.5 | packed-fifo-256 | 2,389,882 | 1,148,702 | 6144 | 0 |
| Matched | 0.5 | packed-depth-256 | 2,057,550 | 908,090 | 6144 | 29,675 |
| Matched | 0.5 | packed-tree-256 | 2,156,550 | 1,007,090 | 6144 | 29,675 |
| Matched | 0.5 | packed-direct-1024 | 1,140,496 | 303,686 | 24576 | 0 |
| Matched | 0.5 | packed-direct-depth-1024 | 1,165,711 | 267,234 | 24576 | 13,161 |
| Matched | 0.5 | packed-direct-tree-1024 | 1,236,923 | 338,446 | 24576 | 13,161 |
| Matched | 1 | fresh | 1,394,316 | 0 | — | 0 |
| Matched | 1 | reuse | 465,276 | 0 | — | 0 |
| Matched | 1 | value-256 | 1,347,803 | 0 | — | 0 |
| Matched | 1 | value-1024 | 873,597 | 0 | — | 0 |
| Matched | 1 | value-4096 | 497,801 | 0 | — | 0 |
| Matched | 1 | packed-fifo-256 | 1,943,915 | 901,840 | 6144 | 0 |
| Matched | 1 | packed-depth-256 | 813,967 | 302,591 | 6144 | 2,602 |
| Matched | 1 | packed-tree-256 | 842,419 | 331,043 | 6144 | 2,602 |
| Matched | 1 | packed-direct-1024 | 584,116 | 128,758 | 24576 | 0 |
| Matched | 1 | packed-direct-depth-1024 | 583,687 | 128,515 | 24576 | 33 |
| Matched | 1 | packed-direct-tree-1024 | 606,130 | 150,958 | 24576 | 33 |
| Fresh | 0 | fresh | 1,618,038 | 0 | — | 0 |
| Fresh | 0 | reuse | 1,618,038 | 0 | — | 0 |
| Fresh | 0 | value-256 | 2,067,577 | 0 | — | 0 |
| Fresh | 0 | value-1024 | 2,065,072 | 0 | — | 0 |
| Fresh | 0 | value-4096 | 2,059,959 | 0 | — | 0 |
| Fresh | 0 | packed-fifo-256 | 3,534,323 | 1,509,525 | 6144 | 0 |
| Fresh | 0 | packed-depth-256 | 3,338,674 | 1,317,821 | 6144 | 42,783 |
| Fresh | 0 | packed-tree-256 | 3,464,280 | 1,442,092 | 6144 | 42,032 |
| Fresh | 0 | packed-direct-1024 | 2,607,050 | 684,696 | 24576 | 0 |
| Fresh | 0 | packed-direct-depth-1024 | 2,440,920 | 520,931 | 24576 | 38,209 |
| Fresh | 0 | packed-direct-tree-1024 | 2,577,860 | 661,030 | 24576 | 36,144 |
| Fresh | 0.5 | fresh | 1,618,038 | 0 | — | 0 |
| Fresh | 0.5 | reuse | 836,262 | 0 | — | 0 |
| Fresh | 0.5 | value-256 | 1,889,999 | 0 | — | 0 |
| Fresh | 0.5 | value-1024 | 1,466,475 | 0 | — | 0 |
| Fresh | 0.5 | value-4096 | 984,299 | 0 | — | 0 |
| Fresh | 0.5 | packed-fifo-256 | 3,082,173 | 1,339,357 | 6144 | 0 |
| Fresh | 0.5 | packed-depth-256 | 2,715,874 | 1,130,078 | 6144 | 34,926 |
| Fresh | 0.5 | packed-tree-256 | 2,820,954 | 1,222,050 | 6144 | 33,577 |
| Fresh | 0.5 | packed-direct-1024 | 1,257,392 | 413,207 | 24576 | 0 |
| Fresh | 0.5 | packed-direct-depth-1024 | 1,298,377 | 363,558 | 24576 | 18,507 |
| Fresh | 0.5 | packed-direct-tree-1024 | 1,401,039 | 466,220 | 24576 | 18,507 |
| Fresh | 1 | fresh | 1,618,038 | 0 | — | 0 |
| Fresh | 1 | reuse | 291,678 | 0 | — | 0 |
| Fresh | 1 | value-256 | 1,561,053 | 0 | — | 0 |
| Fresh | 1 | value-1024 | 918,527 | 0 | — | 0 |
| Fresh | 1 | value-4096 | 338,253 | 0 | — | 0 |
| Fresh | 1 | packed-fifo-256 | 2,547,714 | 1,073,158 | 6144 | 0 |
| Fresh | 1 | packed-depth-256 | 743,864 | 390,741 | 6144 | 2,604 |
| Fresh | 1 | packed-tree-256 | 782,147 | 429,024 | 6144 | 2,604 |
| Fresh | 1 | packed-direct-1024 | 463,182 | 164,346 | 24576 | 0 |
| Fresh | 1 | packed-direct-depth-1024 | 462,380 | 163,947 | 24576 | 46 |
| Fresh | 1 | packed-direct-tree-1024 | 494,675 | 196,242 | 24576 | 46 |

Value-weighted admission reduces replacement churn versus FIFO in tight four-way buckets. The tree proxy adds traffic and is largely redundant with depth in the constructed uniform-branching family. At 1024 one-way slots, depth and FIFO are nearly tied at common overlap. The best full-overlap bounded object cache from IX-66 remains lower in modeled work than the packed weighted policies; the no-overlap regime still favors fresh discovery. No general weighted-cache promotion.

## Generated-circuit results

| Split | Policy | Charged work | State/demand arrivals | Value hits | Packed index traffic |
|---|---|---:|---:|---:|---:|
| Matched | fresh | 7,751,769 | 3/33 | 0 | 0 |
| Matched | reuse | 7,748,513 | 3/33 | 8 | 0 |
| Matched | value-256 | 9,190,942 | 3/33 | 6 | 0 |
| Matched | value-1024 | 9,186,093 | 3/33 | 8 | 0 |
| Matched | value-4096 | 9,177,896 | 3/33 | 8 | 0 |
| Matched | packed-fifo-256 | 20,386,145 | 6/30 | 8 | 4,346,014 |
| Matched | packed-depth-256 | 20,288,502 | 6/30 | 8 | 3,725,773 |
| Matched | packed-tree-256 | 20,338,340 | 6/30 | 8 | 4,006,007 |
| Matched | packed-direct-1024 | 18,904,612 | 5/31 | 8 | 1,847,229 |
| Matched | packed-direct-depth-1024 | 19,726,959 | 4/32 | 8 | 1,837,775 |
| Matched | packed-direct-tree-1024 | 18,671,504 | 5/31 | 8 | 1,615,182 |
| Fresh | fresh | 19,032,800 | 5/31 | 0 | 0 |
| Fresh | reuse | 19,029,156 | 5/31 | 6 | 0 |
| Fresh | value-256 | 19,499,742 | 5/31 | 2 | 0 |
| Fresh | value-1024 | 19,496,725 | 5/31 | 2 | 0 |
| Fresh | value-4096 | 19,491,632 | 5/31 | 2 | 0 |
| Fresh | packed-fifo-256 | 17,040,471 | 7/29 | 6 | 1,324,278 |
| Fresh | packed-depth-256 | 16,981,863 | 7/29 | 6 | 1,249,395 |
| Fresh | packed-tree-256 | 17,020,128 | 7/29 | 6 | 1,296,029 |
| Fresh | packed-direct-1024 | 19,634,105 | 5/31 | 6 | 2,185,197 |
| Fresh | packed-direct-depth-1024 | 19,587,308 | 5/31 | 6 | 1,679,867 |
| Fresh | packed-direct-tree-1024 | 19,627,264 | 5/31 | 6 | 2,024,256 |

The natural matched cohort shows large overhead from new packed quotes and preparation; the fresh cohort has a cheaper four-way schedule despite sparse hits, which must be attributed to changed fallback decisions, not evidence for a value ranking. The selector and cache schedule need a coupled control.

## Verification and reproduction

2,808 synthetic and 216 generated policy sessions, 90,870 exact comparisons including the forced tiny-cache audit. 13,932 arrival-reserve, 9,072 ledger/completion, 5,328 cache capacity/hit-ledger checks; 11,340 archived IX-66 control fields; 10 targeted setup/ranking checks. Compact receipts omit full arrival traces after auditing them, retain per-session ledgers and deterministic aggregates. No changes to prior experiment source files.

```sh
p=paper/strategy9/ix67_weighted_admission
for mode in audit matched fresh natural-matched natural-fresh; do
  node "$p/study.js" "$mode" > "/tmp/ix67-$mode.json"
  cmp "/tmp/ix67-$mode.json" "$p/$mode.json"
done
node "$p/verify.js" > /tmp/ix67-summary.json
cmp /tmp/ix67-summary.json "$p/summary.json"
node --expose-gc "$p/timing.js"
```

Hosted timing is an independent job using two warm-ups and seven samples per case/arm, rotated order and explicit GC outside the timed region. Timing results must be archived separately from deterministic receipts. The complete statevector comparator is the instrumented exact implementation, not a generic optimized simulator.

## Next

Test admission based on observed repeated demand and estimate the marginal avoided work conditional on other retained nodes. Separate a fixed purchase/replay schedule from the online selector to measure cache effects without fallback confounding. Consider layer-block storage and an adaptive bypass triggered by low reuse before adding a more expensive index.
