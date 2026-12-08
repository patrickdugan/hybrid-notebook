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

## Archived hosted CPU timing

The full replay and timing job succeeded on Linux x64, AMD EPYC 7763, Node v22.23.5. Source commit `e408d8a7247b2b465a6fac46175a58e001b79109`, [hosted timing job](https://github.com/patrickdugan/hybrid-notebook/actions/runs/47944142218/job/147065051406). The 462 individual timings are in `timing-hosted.json`. All 66 case/policy logical work and retained-byte totals were checked against the deterministic fresh receipt, along with seven-sample median calculations. Two warm-ups, seven samples, rotated policy order, explicit GC outside the timer; exact validation after each timed run. The timer includes session setup and all six arrivals. No process affinity, dedicated-host controls, or total RSS measurement. Statevector is the instrumented exact parent engine, not a generic optimized simulator.

| Qubits | Overlap | Policy | Median ms | Min–max ms | Logical work | Retained typed bytes |
|---:|---:|---|---:|---:|---:|---:|
| 10 | 0 | state | 2.2541 | 1.9684–16.4061 | 290,989 | 0 |
| 10 | 0 | fresh | 2.6473 | 2.0428–13.8341 | 161,820 | 0 |
| 10 | 0 | reuse | 2.0182 | 1.9072–14.2043 | 161,820 | 0 |
| 10 | 0 | value-1024 | 5.4552 | 3.4681–16.852 | 190,753 | 0 |
| 10 | 0 | value-4096 | 3.9115 | 3.3849–19.1531 | 190,185 | 0 |
| 10 | 0 | packed-direct-1024 | 26.6411 | 13.3557–45.2827 | 363,736 | 24,576 |
| 10 | 0 | packed-direct-depth-1024 | 12.2035 | 6.1944–33.8158 | 363,735 | 24,576 |
| 10 | 0 | packed-direct-tree-1024 | 14.4241 | 5.0801–31.9283 | 363,733 | 24,576 |
| 10 | 0 | packed-fifo-256 | 11.9843 | 3.9576–29.8397 | 363,735 | 6,144 |
| 10 | 0 | packed-depth-256 | 17.4917 | 3.42–22.0597 | 363,736 | 6,144 |
| 10 | 0 | packed-tree-256 | 15.3846 | 4.0101–27.6097 | 363,736 | 6,144 |
| 10 | 0.5 | state | 16.1159 | 2.1516–26.414 | 290,989 | 0 |
| 10 | 0.5 | fresh | 2.191 | 2.0283–9.6958 | 161,820 | 0 |
| 10 | 0.5 | reuse | 1.1668 | 1.1106–5.4169 | 83,916 | 0 |
| 10 | 0.5 | value-1024 | 11.8932 | 2.9288–14.5631 | 145,990 | 0 |
| 10 | 0.5 | value-4096 | 8.2442 | 4.0074–11.5337 | 98,687 | 0 |
| 10 | 0.5 | packed-direct-1024 | 11.6612 | 4.3821–14.5015 | 126,229 | 24,576 |
| 10 | 0.5 | packed-direct-depth-1024 | 6.4835 | 2.2692–11.2724 | 130,451 | 24,576 |
| 10 | 0.5 | packed-direct-tree-1024 | 9.5045 | 6.649–10.5106 | 140,806 | 24,576 |
| 10 | 0.5 | packed-fifo-256 | 23.2635 | 19.4038–25.8857 | 363,736 | 6,144 |
| 10 | 0.5 | packed-depth-256 | 15.9448 | 6.5423–23.1718 | 363,732 | 6,144 |
| 10 | 0.5 | packed-tree-256 | 7.9663 | 4.325–24.7678 | 363,735 | 6,144 |
| 10 | 1 | state | 12.7616 | 9.1834–14.2368 | 290,989 | 0 |
| 10 | 1 | fresh | 2.3361 | 1.9561–8.0471 | 161,820 | 0 |
| 10 | 1 | reuse | 0.8045 | 0.5254–2.1132 | 29,380 | 0 |
| 10 | 1 | value-1024 | 5.9024 | 2.3303–10.0294 | 116,610 | 0 |
| 10 | 1 | value-4096 | 2.602 | 1.2339–5.0702 | 34,055 | 0 |
| 10 | 1 | packed-direct-1024 | 2.9841 | 1.1563–5.7607 | 46,645 | 24,576 |
| 10 | 1 | packed-direct-depth-1024 | 4.0289 | 1.2367–6.0928 | 46,674 | 24,576 |
| 10 | 1 | packed-direct-tree-1024 | 4.0224 | 1.7924–5.8537 | 49,949 | 24,576 |
| 10 | 1 | packed-fifo-256 | 19.5793 | 14.3365–29.2044 | 363,736 | 6,144 |
| 10 | 1 | packed-depth-256 | 1.2786 | 1.1995–2.953 | 63,782 | 6,144 |
| 10 | 1 | packed-tree-256 | 1.9579 | 1.2374–6.7258 | 67,054 | 6,144 |
| 15 | 0 | state | 106.0113 | 104.6838–112.1601 | 10,289,330 | 0 |
| 15 | 0 | fresh | 2.8081 | 2.4852–7.7355 | 200,310 | 0 |
| 15 | 0 | reuse | 5.9952 | 2.3497–8.0279 | 200,310 | 0 |
| 15 | 0 | value-1024 | 10.0356 | 4.11–11.7759 | 236,860 | 0 |
| 15 | 0 | value-4096 | 8.1133 | 4.4045–11.2069 | 236,142 | 0 |
| 15 | 0 | packed-direct-1024 | 10.7543 | 7.9121–13.205 | 296,208 | 24,576 |
| 15 | 0 | packed-direct-depth-1024 | 4.8641 | 4.5484–10.305 | 268,348 | 24,576 |
| 15 | 0 | packed-direct-tree-1024 | 16.1085 | 13.3226–18.6759 | 290,434 | 24,576 |
| 15 | 0 | packed-fifo-256 | 12.0037 | 10.2719–17.5996 | 433,134 | 6,144 |
| 15 | 0 | packed-depth-256 | 7.9632 | 7.0224–13.2994 | 398,194 | 6,144 |
| 15 | 0 | packed-tree-256 | 6.3956 | 6.0789–16.0309 | 420,280 | 6,144 |
| 15 | 0.5 | state | 106.4784 | 100.9561–114.4812 | 10,289,330 | 0 |
| 15 | 0.5 | fresh | 2.5106 | 2.4522–14.4944 | 200,310 | 0 |
| 15 | 0.5 | reuse | 7.7924 | 1.3304–9.5844 | 103,206 | 0 |
| 15 | 0.5 | value-1024 | 15.9243 | 3.2635–18.1754 | 180,355 | 0 |
| 15 | 0.5 | value-4096 | 9.1151 | 5.346–15.2378 | 121,585 | 0 |
| 15 | 0.5 | packed-direct-1024 | 10.1199 | 2.6894–17.6886 | 155,065 | 24,576 |
| 15 | 0.5 | packed-direct-depth-1024 | 4.9483 | 2.9178–10.2293 | 161,568 | 24,576 |
| 15 | 0.5 | packed-direct-tree-1024 | 12.6522 | 4.1083–16.451 | 174,251 | 24,576 |
| 15 | 0.5 | packed-fifo-256 | 9.6943 | 4.9274–12.3353 | 383,609 | 6,144 |
| 15 | 0.5 | packed-depth-256 | 8.1164 | 4.1963–12.5484 | 323,227 | 6,144 |
| 15 | 0.5 | packed-tree-256 | 6.9797 | 5.7775–16.3164 | 340,888 | 6,144 |
| 15 | 1 | state | 108.7044 | 106.0094–111.7567 | 10,289,330 | 0 |
| 15 | 1 | fresh | 2.6562 | 2.4258–15.1472 | 200,310 | 0 |
| 15 | 1 | reuse | 0.9113 | 0.6187–4.1757 | 35,870 | 0 |
| 15 | 1 | value-1024 | 6.8262 | 2.2035–12.4055 | 99,759 | 0 |
| 15 | 1 | value-4096 | 4.1218 | 1.0456–6.099 | 41,613 | 0 |
| 15 | 1 | packed-direct-1024 | 5.7902 | 3.3577–6.2294 | 56,385 | 24,576 |
| 15 | 1 | packed-direct-depth-1024 | 6.1662 | 3.5672–7.5477 | 56,326 | 24,576 |
| 15 | 1 | packed-direct-tree-1024 | 6.5098 | 3.9888–8.3454 | 60,244 | 24,576 |
| 15 | 1 | packed-fifo-256 | 13.0603 | 6.4486–19.2012 | 291,524 | 6,144 |
| 15 | 1 | packed-depth-256 | 2.4485 | 1.54–5.5338 | 78,187 | 6,144 |
| 15 | 1 | packed-tree-256 | 3.5596 | 2.2461–4.5143 | 82,096 | 6,144 |

In the 15-qubit common-cone case, the 256-slot four-way depth score cuts work from 291,524 to 78,187 units relative to four-way FIFO, and median elapsed time from 13.0603 to 2.4485 ms. Its tree-score counterpart takes 82,096 units and 3.5596 ms. The unbounded journal still has the lower observed median (0.9113 ms), and the direct-mapped object cache with 4096 slots costs only 41,613 logical units; its object memory is unmeasured. At disjoint overlap, fresh discovery is favored. The timing data are noisy and host-dependent; the lower score overhead and bounded backing stores justify a constrained-memory candidate, not general replacement. Generated-circuit differences are confounded by fallback scheduling, and these timing cases are synthetic, not the generated circuits. No accelerator run or device timing took place.
