# IX-68: Adaptive cache bypass under a fixed contraction schedule

Parent [IX-67](https://github.com/patrickdugan/hybrid-notebook/tree/ec643f0112d884dbd85d0f3d60f83e191e36e279/paper/strategy9/ix67_weighted_admission). CPU-only exact classical replay; zero QPU seconds.

## Isolate caching from statevector selection

All policies receive the same sequence of all-demand purchases and evaluate every requested observable. There is no statevector fallback in the fixed replay. A 12,000,000 logical-unit cap applies separately to each contraction (controller work is additional and metered). An incomplete fixed purchase fails the study; none occurred. The exact statevector is used only as a reference outside the controller. This is deliberately a controlled cache experiment, not a new online hybrid acquisition policy or an application of the IX-64 fallback guarantee.

The reference cold replay computes every group independently. At depth d with k requested labels, r descriptor rows, e dependency edges and traffic fee f, its charge is

    C_cold = r*(2 + 14*f) + 4*f*e + f*(3*d + 3*k + 1).

This follows from the registered discovery/evaluation charges, not wall-clock time. The study checks this formula on no-hit batches; for a fully cold fresh purchase it must be exact. With caching, the offline difference in discovered rows versus the same fresh batch measures the actual union of skipped rows, conditional on the other hits in that batch. This avoids adding up overlapping descendant-tree scores. The net saving is cold charged work minus actual charged work, including index and controller costs. The cold shadow is used for analysis only.

## Policy changes

- Lean direct-mapped exact-value cache: two arrays, Float64 exact integer tag and signed BigInt64 numerator. Fixed 16 typed bytes per allocated slot, versus 24 bytes for IX-67's weighted packed entry. Derive depth from the integer tag; retain the deeper value on collision for the depth policy. No epoch or tree-score fields. Precharge array zero initialization, per-row eligibility, lookups, hit-value reads, admission inspection, depth comparison, write and replacement traffic. Slot reads occur only after admission payment. Lower or equal depth ties are resolved deterministically. Active scratch is separate.
- Depth windows: use all layers, the deepest half or deepest quarter (largest prefix indices). Both eligibility checks and all retained accesses are charged. Single separator-layer policies use only the depth reached after three or six backward steps; charge layer tests once per layer and retain exact values at the selected boundary. No topology label enters admission.
- Adaptive cooldown: warm up for two active batches. Update the cold estimate only from no-hit batches; if observed cost plus six controller slots exceeds that estimate (or no exact hit occurs), bypass for one or two arrivals. Retain dormant slots and retry after cooldown. Six slots per decision model its scalar bookkeeping. The estimate can be stale for changing arrival complexity; it is a heuristic, not an online regret guarantee.
- Structural sketch: expand only the current group's exact unsigned reachable set through up to six backward gates. Cap at 256 keys and 4096 work units; charge expansion rows, dedup slots, comparisons with up to two prior sketches, and retained sketch publication. Use the half-window cache on the first arrival, on a sketch intersection, or on incomplete sketch (fail open); otherwise bypass it. No future labels or oracle enters the decision. History can include bypassed groups; an intersection is a prediction of possible overlap, not proof that the cache already contains a useful entry. The two history sets occupy additional logical entries, separate from cache typed bytes. Key construction, allocation and JS object overhead are outside the modeled schedule.

## Cohorts

Constructed family from IX-66, six active X-rotation axes and spectator cosets, one/two/three rounds. Twelve five-label arrivals per fixture, 60 distinct labels. Common/paired/disjoint cosets; common then disjoint (high-low), disjoint then common (low-high), alternating common and new cosets. Overlap classes describe construction, not measured Jaccard values. Matched grid n=8,12 seed 0; fresh grid n=10,15 seed 2. 17 policies, 72 fixtures. Different dimensions and signs are deterministic stress cohorts rather than blinded independent draws.

Generated family uses the parent circuit generator and label roster, n=8,10, six five-label arrivals, seeds 72–74 and 84–86, 12 selected arms. These are previously registered seeds, not an independently sampled confirmation set. All policies follow the same demand schedule even on the wide cones, with exact publication checks.

## Fixed-schedule synthetic results

| Split | Arrival mode | Policy | Work | Net saving vs cold | Avoided rows | Controller work | Active/bypassed |
|---|---|---|---:|---:|---:|---:|---:|
| Matched | disjoint | fresh | 1,941,840 | 0 | 0 | 0 | 0/0 |
| Matched | disjoint | reuse | 1,941,840 | 0 | 0 | 0 | 0/0 |
| Matched | disjoint | object-4096 | 2,288,734 | -346,894 | 0 | 0 | 72/0 |
| Matched | disjoint | packed-depth-256 | 3,780,045 | -1,838,205 | 0 | 0 | 72/0 |
| Matched | disjoint | lean-half-1024 | 2,282,808 | -340,968 | 0 | 0 | 72/0 |
| Matched | disjoint | adaptive-half-1024 | 2,123,977 | -182,137 | 0 | 432 | 36/36 |
| Matched | disjoint | adaptive-half-1024-fast | 2,177,925 | -236,085 | 0 | 432 | 48/24 |
| Matched | disjoint | separator-3-1024 | 1,975,159 | -33,319 | 0 | 0 | 72/0 |
| Matched | disjoint | separator-6-1024 | 1,986,296 | -44,456 | 0 | 0 | 72/0 |
| Matched | disjoint | sketch-half-1024 | 2,083,806 | -141,966 | 0 | 100,944 | 6/66 |
| Matched | paired | fresh | 1,941,840 | 0 | 0 | 0 | 0/0 |
| Matched | paired | reuse | 1,029,456 | 912,384 | 42,048 | 0 | 0/0 |
| Matched | paired | object-4096 | 1,221,738 | 720,102 | 42,048 | 0 | 72/0 |
| Matched | paired | packed-depth-256 | 3,527,063 | -1,585,223 | 6,127 | 0 | 72/0 |
| Matched | paired | lean-half-1024 | 1,797,259 | 144,581 | 19,678 | 0 | 72/0 |
| Matched | paired | adaptive-half-1024 | 1,978,871 | -37,031 | 6,930 | 432 | 42/30 |
| Matched | paired | adaptive-half-1024-fast | 1,911,455 | 30,385 | 11,838 | 432 | 54/18 |
| Matched | paired | separator-3-1024 | 1,950,565 | -8,725 | 1,110 | 0 | 72/0 |
| Matched | paired | separator-6-1024 | 1,591,486 | 350,354 | 18,457 | 0 | 72/0 |
| Matched | paired | sketch-half-1024 | 2,079,343 | -137,503 | 6,930 | 100,944 | 42/30 |
| Matched | common | fresh | 1,941,840 | 0 | 0 | 0 | 0/0 |
| Matched | common | reuse | 195,504 | 1,746,336 | 79,920 | 0 | 0/0 |
| Matched | common | object-4096 | 230,566 | 1,711,274 | 79,915 | 0 | 72/0 |
| Matched | common | packed-depth-256 | 1,224,632 | 717,208 | 60,755 | 0 | 72/0 |
| Matched | common | lean-half-1024 | 266,370 | 1,675,470 | 79,591 | 0 | 72/0 |
| Matched | common | adaptive-half-1024 | 266,802 | 1,675,038 | 79,591 | 432 | 72/0 |
| Matched | common | adaptive-half-1024-fast | 266,802 | 1,675,038 | 79,591 | 432 | 72/0 |
| Matched | common | separator-3-1024 | 1,355,471 | 586,369 | 28,282 | 0 | 72/0 |
| Matched | common | separator-6-1024 | 1,460,312 | 481,528 | 24,801 | 0 | 72/0 |
| Matched | common | sketch-half-1024 | 367,314 | 1,574,526 | 79,591 | 100,944 | 72/0 |
| Matched | high-low | fresh | 1,941,840 | 0 | 0 | 0 | 0/0 |
| Matched | high-low | reuse | 1,157,808 | 784,032 | 35,952 | 0 | 0/0 |
| Matched | high-low | object-4096 | 1,366,522 | 575,318 | 35,947 | 0 | 72/0 |
| Matched | high-low | packed-depth-256 | 2,813,173 | -871,333 | 23,088 | 0 | 72/0 |
| Matched | high-low | lean-half-1024 | 1,387,177 | 554,663 | 35,673 | 0 | 72/0 |
| Matched | high-low | adaptive-half-1024 | 1,306,522 | 635,318 | 35,673 | 432 | 54/18 |
| Matched | high-low | adaptive-half-1024-fast | 1,333,769 | 608,071 | 35,673 | 432 | 60/12 |
| Matched | high-low | separator-3-1024 | 1,719,435 | 222,405 | 11,666 | 0 | 72/0 |
| Matched | high-low | separator-6-1024 | 1,746,728 | 195,112 | 11,283 | 0 | 72/0 |
| Matched | high-low | sketch-half-1024 | 1,323,122 | 618,718 | 35,673 | 100,944 | 36/36 |
| Matched | low-high | fresh | 1,941,840 | 0 | 0 | 0 | 0/0 |
| Matched | low-high | reuse | 1,157,808 | 784,032 | 35,952 | 0 | 0/0 |
| Matched | low-high | object-4096 | 1,366,522 | 575,318 | 35,947 | 0 | 72/0 |
| Matched | low-high | packed-depth-256 | 3,671,719 | -1,729,879 | 2,537 | 0 | 72/0 |
| Matched | low-high | lean-half-1024 | 1,869,645 | 72,195 | 16,016 | 0 | 72/0 |
| Matched | low-high | adaptive-half-1024 | 1,929,221 | 12,619 | 9,662 | 432 | 48/24 |
| Matched | low-high | adaptive-half-1024-fast | 1,747,173 | 194,667 | 18,680 | 432 | 60/12 |
| Matched | low-high | separator-3-1024 | 1,719,435 | 222,405 | 11,666 | 0 | 72/0 |
| Matched | low-high | separator-6-1024 | 1,746,728 | 195,112 | 11,283 | 0 | 72/0 |
| Matched | low-high | sketch-half-1024 | 1,561,566 | 380,274 | 26,162 | 100,944 | 36/36 |
| Matched | alternating | fresh | 1,941,840 | 0 | 0 | 0 | 0/0 |
| Matched | alternating | reuse | 1,157,808 | 784,032 | 35,952 | 0 | 0/0 |
| Matched | alternating | object-4096 | 2,184,538 | -242,698 | 4,075 | 0 | 72/0 |
| Matched | alternating | packed-depth-256 | 3,650,140 | -1,708,300 | 3,134 | 0 | 72/0 |
| Matched | alternating | lean-half-1024 | 1,694,692 | 247,148 | 22,917 | 0 | 72/0 |
| Matched | alternating | adaptive-half-1024 | 1,895,502 | 46,338 | 8,991 | 432 | 36/36 |
| Matched | alternating | adaptive-half-1024-fast | 2,057,030 | -115,190 | 5,856 | 432 | 54/18 |
| Matched | alternating | separator-3-1024 | 1,796,655 | 145,185 | 8,122 | 0 | 72/0 |
| Matched | alternating | separator-6-1024 | 1,782,672 | 159,168 | 9,704 | 0 | 72/0 |
| Matched | alternating | sketch-half-1024 | 1,323,122 | 618,718 | 35,673 | 100,944 | 36/36 |
| Fresh | disjoint | fresh | 2,172,780 | 0 | 0 | 0 | 0/0 |
| Fresh | disjoint | reuse | 2,172,780 | 0 | 0 | 0 | 0/0 |
| Fresh | disjoint | object-4096 | 2,565,106 | -392,326 | 0 | 0 | 72/0 |
| Fresh | disjoint | packed-depth-256 | 4,247,155 | -2,074,375 | 0 | 0 | 72/0 |
| Fresh | disjoint | lean-half-1024 | 2,561,782 | -389,002 | 0 | 0 | 72/0 |
| Fresh | disjoint | adaptive-half-1024 | 2,380,494 | -207,714 | 0 | 432 | 36/36 |
| Fresh | disjoint | adaptive-half-1024-fast | 2,441,939 | -269,159 | 0 | 432 | 48/24 |
| Fresh | disjoint | separator-3-1024 | 2,206,456 | -33,676 | 0 | 0 | 72/0 |
| Fresh | disjoint | separator-6-1024 | 2,217,618 | -44,838 | 0 | 0 | 72/0 |
| Fresh | disjoint | sketch-half-1024 | 2,319,458 | -146,678 | 0 | 100,944 | 6/66 |
| Fresh | paired | fresh | 2,172,780 | 0 | 0 | 0 | 0/0 |
| Fresh | paired | reuse | 1,145,196 | 1,027,584 | 47,808 | 0 | 0/0 |
| Fresh | paired | object-4096 | 1,361,432 | 811,348 | 47,760 | 0 | 72/0 |
| Fresh | paired | packed-depth-256 | 4,022,667 | -1,849,887 | 5,436 | 0 | 72/0 |
| Fresh | paired | lean-half-1024 | 1,953,980 | 218,800 | 24,890 | 0 | 72/0 |
| Fresh | paired | adaptive-half-1024 | 2,215,503 | -42,723 | 7,915 | 432 | 42/30 |
| Fresh | paired | adaptive-half-1024-fast | 2,127,182 | 45,598 | 13,999 | 432 | 54/18 |
| Fresh | paired | separator-3-1024 | 2,181,709 | -8,929 | 1,117 | 0 | 72/0 |
| Fresh | paired | separator-6-1024 | 1,763,212 | 409,568 | 21,407 | 0 | 72/0 |
| Fresh | paired | sketch-half-1024 | 2,316,137 | -143,357 | 7,915 | 100,944 | 42/30 |
| Fresh | common | fresh | 2,172,780 | 0 | 0 | 0 | 0/0 |
| Fresh | common | reuse | 215,244 | 1,957,536 | 90,480 | 0 | 0/0 |
| Fresh | common | object-4096 | 253,862 | 1,918,918 | 90,464 | 0 | 72/0 |
| Fresh | common | packed-depth-256 | 1,357,434 | 815,346 | 69,002 | 0 | 72/0 |
| Fresh | common | lean-half-1024 | 296,940 | 1,875,840 | 89,898 | 0 | 72/0 |
| Fresh | common | adaptive-half-1024 | 297,372 | 1,875,408 | 89,898 | 432 | 72/0 |
| Fresh | common | adaptive-half-1024-fast | 297,372 | 1,875,408 | 89,898 | 432 | 72/0 |
| Fresh | common | separator-3-1024 | 1,586,363 | 586,417 | 28,524 | 0 | 72/0 |
| Fresh | common | separator-6-1024 | 1,301,348 | 871,432 | 42,905 | 0 | 72/0 |
| Fresh | common | sketch-half-1024 | 397,884 | 1,774,896 | 89,898 | 100,944 | 72/0 |
| Fresh | high-low | fresh | 2,172,780 | 0 | 0 | 0 | 0/0 |
| Fresh | high-low | reuse | 1,292,748 | 880,032 | 40,752 | 0 | 0/0 |
| Fresh | high-low | object-4096 | 1,527,804 | 644,976 | 40,744 | 0 | 72/0 |
| Fresh | high-low | packed-depth-256 | 3,160,378 | -987,598 | 26,013 | 0 | 72/0 |
| Fresh | high-low | lean-half-1024 | 1,556,298 | 616,482 | 40,243 | 0 | 72/0 |
| Fresh | high-low | adaptive-half-1024 | 1,464,101 | 708,679 | 40,243 | 432 | 54/18 |
| Fresh | high-low | adaptive-half-1024-fast | 1,495,228 | 677,552 | 40,243 | 432 | 60/12 |
| Fresh | high-low | separator-3-1024 | 1,949,024 | 223,756 | 11,850 | 0 | 72/0 |
| Fresh | high-low | separator-6-1024 | 1,800,655 | 372,125 | 19,511 | 0 | 72/0 |
| Fresh | high-low | sketch-half-1024 | 1,467,936 | 704,844 | 40,243 | 100,944 | 36/36 |
| Fresh | low-high | fresh | 2,172,780 | 0 | 0 | 0 | 0/0 |
| Fresh | low-high | reuse | 1,292,748 | 880,032 | 40,752 | 0 | 0/0 |
| Fresh | low-high | object-4096 | 1,527,804 | 644,976 | 40,744 | 0 | 72/0 |
| Fresh | low-high | packed-depth-256 | 4,147,451 | -1,974,671 | 2,325 | 0 | 72/0 |
| Fresh | low-high | lean-half-1024 | 2,190,735 | -17,955 | 14,427 | 0 | 72/0 |
| Fresh | low-high | adaptive-half-1024 | 2,153,953 | 18,827 | 11,355 | 432 | 48/24 |
| Fresh | low-high | adaptive-half-1024-fast | 1,972,190 | 200,590 | 20,668 | 432 | 60/12 |
| Fresh | low-high | separator-3-1024 | 1,949,024 | 223,756 | 11,850 | 0 | 72/0 |
| Fresh | low-high | separator-6-1024 | 1,800,655 | 372,125 | 19,511 | 0 | 72/0 |
| Fresh | low-high | sketch-half-1024 | 1,750,331 | 422,449 | 28,984 | 100,944 | 36/36 |
| Fresh | alternating | fresh | 2,172,780 | 0 | 0 | 0 | 0/0 |
| Fresh | alternating | reuse | 1,292,748 | 880,032 | 40,752 | 0 | 0/0 |
| Fresh | alternating | object-4096 | 2,396,232 | -223,452 | 6,545 | 0 | 72/0 |
| Fresh | alternating | packed-depth-256 | 4,109,165 | -1,936,385 | 3,307 | 0 | 72/0 |
| Fresh | alternating | lean-half-1024 | 2,012,492 | 160,288 | 21,621 | 0 | 72/0 |
| Fresh | alternating | adaptive-half-1024 | 2,120,019 | 52,761 | 10,341 | 432 | 36/36 |
| Fresh | alternating | adaptive-half-1024-fast | 2,287,684 | -114,904 | 7,376 | 432 | 54/18 |
| Fresh | alternating | separator-3-1024 | 2,028,148 | 144,632 | 8,178 | 0 | 72/0 |
| Fresh | alternating | separator-6-1024 | 1,972,030 | 200,750 | 11,747 | 0 | 72/0 |
| Fresh | alternating | sketch-half-1024 | 1,467,936 | 704,844 | 40,243 | 100,944 | 36/36 |

No statevector schedule confounding remains in these figures. Retention is best in common-cone cases, and the unbounded journal is the strongest work baseline throughout the synthetic grid. The lean half-window is cheaper than packed 24-byte direct indexing on common cones. Cooldown helps when high reuse disappears, but may miss returning overlap. The structural sketch is particularly useful in alternating sequences: it preserves the common cone across intervening disjoint arrivals. It pays overhead on stationary disjoint and common sequences. The separator policies have small overhead in disjoint cases, at the cost of weaker reuse in common cases. No single new policy is a universal improvement.

## Generated-circuit results

| Split | Policy | Work | Net saving vs cold | Avoided rows | Controller work |
|---|---|---:|---:|---:|---:|
| Matched | fresh | 6,071,004 | 0 | 0 | 0 |
| Matched | reuse | 6,063,724 | 7,280 | 359 | 0 |
| Matched | object-4096 | 7,233,299 | -1,162,295 | 359 | 0 |
| Matched | packed-depth-256 | 12,042,264 | -5,971,260 | 358 | 0 |
| Matched | lean-half-1024 | 6,754,477 | -683,473 | 359 | 0 |
| Matched | adaptive-half-1024 | 6,415,863 | -344,859 | 359 | 216 |
| Matched | separator-6-1024 | 6,087,481 | -16,477 | 28 | 0 |
| Matched | sketch-half-1024 | 6,099,197 | -28,193 | 34 | 8,599 |
| Fresh | fresh | 15,193,864 | 0 | 0 | 0 |
| Fresh | reuse | 14,346,016 | 847,848 | 41,598 | 0 |
| Fresh | object-4096 | 17,956,211 | -2,762,347 | 8,089 | 0 |
| Fresh | packed-depth-256 | 30,125,710 | -14,931,846 | 1,322 | 0 |
| Fresh | lean-half-1024 | 16,663,222 | -1,469,358 | 6,363 | 0 |
| Fresh | adaptive-half-1024 | 16,323,782 | -1,129,918 | 21 | 216 |
| Fresh | separator-6-1024 | 15,211,161 | -17,297 | 0 | 0 |
| Fresh | sketch-half-1024 | 15,249,252 | -55,388 | 0 | 9,110 |

Generated circuits favor fresh or unbounded retention in this grid. All bounded caches incur net overhead. The low-overhead separator and sketch are near the fresh baseline. The larger gains from some IX-67 generated policies do not recur when statevector fallback schedules are held fixed.

## Verification

1,368 fixed sessions, 78,780 exact observable comparisons including targeted audit, 31,104 publication/capacity/ledger checks, 9,786 cold-cost calibration checks, 8 targeted tag, depth-rejection, partial allocation and window checks. The audit also compares all policies on a phase-changing fixture. Compact traces have fixed columns:

    [start, active, work, coldWork, avoidedRows, netSaving, hits, index, controller, cooldown]

Fresh shadow is explicitly included in receipts, never used by the live policy. Object-cache controls retain IX-66's prior accounting convention; their indexTraffic field is zero because the parent does not separately expose a complete index-traffic ledger. Their total work includes its metered cache operations. IndexTraffic for packed/lean policies includes charged slot scans, admission, initialization, score/eligibility and layer tests; the one packed epoch update per batch is included in total work. Retained typed bytes exclude scratch, history, metadata and process RSS. No accelerator or physical memory measurement.

```sh
p=paper/strategy9/ix68_adaptive_bypass
for mode in audit matched fresh generated-matched generated-fresh; do
  node "$p/study.js" "$mode" > "/tmp/ix68-$mode.json"
  cmp "/tmp/ix68-$mode.json" "$p/$mode.json"
done
node "$p/verify.js" > /tmp/ix68-summary.json
cmp /tmp/ix68-summary.json "$p/summary.json"
node --expose-gc "$p/timing.js"
```

The hosted timing harness uses two warm-ups, seven measured repetitions, rotated policy order and GC outside the timed region. Archive non-deterministic timing separately; do not assert byte equality across hosts.

## Next

Use the actual union of skipped rows to calibrate a cheap, shared separator-layer admission policy. A first-class compact layer cache could reuse already-computed contiguous Pauli blocks and avoid per-node hash indexing. Test multiple separator cuts and a bounded history sketch with a fixed budget and held-out phase schedules. Reintegrate only after pricing all index work and measuring performance on the real hybrid scheduler; the current fixed-demand experiment has no fallback.

## Archived hosted CPU timings

The executable commit `80441e9397040a36cbd98f3bc5be461ea4f9285c` passed both hosted workflows and the IX-68 replay/timing job. [Original hosted timing job](https://github.com/patrickdugan/hybrid-notebook/actions/runs/47953901661/job/147098807654). Linux x64, AMD EPYC 9V45 96-Core Processor, Node v22.23.5, 4 reported logical CPUs. All 560 individual timings are archived in `timing-hosted.json`. 80 case/policy work and typed-byte totals match the deterministic fresh receipt; the median of seven measured samples was independently checked. Two warm-ups per policy, rotated order, GC outside the timer, exact reference comparison after each sample. The timed section includes the full twelve-arrival session. Host allocation, scheduling, JIT and GC noise are uncontrolled. No affinity or RSS measurement. No accelerator run.

| Qubits | Arrival mode | Policy | Median ms | Min–max ms | Logical work | Retained typed bytes |
|---:|---|---|---:|---:|---:|---:|
| 10 | disjoint | fresh | 2.6664 | 2.3518–9.0624 | 323,640 | 0 |
| 10 | disjoint | reuse | 5.7317 | 2.2587–14.1061 | 323,640 | 0 |
| 10 | disjoint | object-4096 | 17.1863 | 5.5498–18.8738 | 381,453 | 0 |
| 10 | disjoint | packed-depth-256 | 22.0901 | 5.238–25.4546 | 630,110 | 6,144 |
| 10 | disjoint | lean-half-1024 | 8.2904 | 4.361–11.3563 | 380,658 | 16,384 |
| 10 | disjoint | adaptive-half-1024 | 3.0856 | 2.9627–9.5972 | 354,111 | 16,384 |
| 10 | disjoint | separator-6-1024 | 2.9098 | 2.5646–13.4464 | 331,059 | 16,384 |
| 10 | disjoint | sketch-half-1024 | 3.1743 | 2.8375–5.7916 | 347,282 | 16,384 |
| 10 | common | fresh | 5.0177 | 2.4742–13.3732 | 323,640 | 0 |
| 10 | common | reuse | 0.8465 | 0.3647–1.4487 | 32,584 | 0 |
| 10 | common | object-4096 | 0.9852 | 0.624–1.7952 | 38,390 | 0 |
| 10 | common | packed-depth-256 | 2.8974 | 1.7835–7.9634 | 189,809 | 6,144 |
| 10 | common | lean-half-1024 | 1.1178 | 0.5832–2.7697 | 43,886 | 16,384 |
| 10 | common | adaptive-half-1024 | 1.3171 | 0.5608–2.7504 | 43,958 | 16,384 |
| 10 | common | separator-6-1024 | 4.6665 | 2.0766–10.7905 | 248,864 | 16,384 |
| 10 | common | sketch-half-1024 | 1.2613 | 0.8372–1.8521 | 60,710 | 16,384 |
| 10 | high-low | fresh | 2.9092 | 2.6015–8.0509 | 323,640 | 0 |
| 10 | high-low | reuse | 3.7197 | 2.7431–9.3428 | 192,968 | 0 |
| 10 | high-low | object-4096 | 6.6339 | 3.1375–11.3385 | 227,736 | 0 |
| 10 | high-low | packed-depth-256 | 10.3664 | 6.4176–14.8867 | 437,300 | 6,144 |
| 10 | high-low | lean-half-1024 | 5.254 | 2.3739–7.6577 | 230,690 | 16,384 |
| 10 | high-low | adaptive-half-1024 | 2.458 | 2.0703–4.4307 | 217,131 | 16,384 |
| 10 | high-low | separator-6-1024 | 4.1371 | 2.4635–14.7887 | 293,658 | 16,384 |
| 10 | high-low | sketch-half-1024 | 3.1302 | 2.0125–10.0393 | 219,902 | 16,384 |
| 10 | low-high | fresh | 4.6377 | 2.4543–10.2727 | 323,640 | 0 |
| 10 | low-high | reuse | 1.6215 | 1.5467–3.5377 | 192,968 | 0 |
| 10 | low-high | object-4096 | 7.5997 | 2.735–10.8878 | 227,736 | 0 |
| 10 | low-high | packed-depth-256 | 9.6356 | 5.8126–16.7301 | 611,632 | 6,144 |
| 10 | low-high | lean-half-1024 | 6.65 | 3.1697–9.9588 | 340,192 | 16,384 |
| 10 | low-high | adaptive-half-1024 | 3.1594 | 2.7572–14.6929 | 315,840 | 16,384 |
| 10 | low-high | separator-6-1024 | 4.3112 | 2.3514–8.8839 | 293,658 | 16,384 |
| 10 | low-high | sketch-half-1024 | 3.868 | 2.1836–9.6973 | 250,986 | 16,384 |
| 10 | alternating | fresh | 2.5785 | 2.4152–8.0679 | 323,640 | 0 |
| 10 | alternating | reuse | 7.2364 | 1.4653–7.9916 | 192,968 | 0 |
| 10 | alternating | object-4096 | 8.5956 | 4.1295–17.6034 | 378,036 | 0 |
| 10 | alternating | packed-depth-256 | 11.877 | 5.1968–16.476 | 609,859 | 6,144 |
| 10 | alternating | lean-half-1024 | 5.2407 | 2.8027–14.1209 | 288,082 | 16,384 |
| 10 | alternating | adaptive-half-1024 | 3.5094 | 2.5042–9.998 | 305,754 | 16,384 |
| 10 | alternating | separator-6-1024 | 2.6708 | 2.4266–8.9518 | 305,823 | 16,384 |
| 10 | alternating | sketch-half-1024 | 1.977 | 1.8864–6.6653 | 219,902 | 16,384 |
| 15 | disjoint | fresh | 2.9274 | 2.8705–6.507 | 400,620 | 0 |
| 15 | disjoint | reuse | 2.9471 | 2.843–6.3269 | 400,620 | 0 |
| 15 | disjoint | object-4096 | 6.3799 | 4.9088–9.5815 | 473,580 | 0 |
| 15 | disjoint | packed-depth-256 | 10.0084 | 8.06–15.5422 | 785,560 | 6,144 |
| 15 | disjoint | lean-half-1024 | 6.8487 | 5.3633–9.3922 | 473,493 | 16,384 |
| 15 | disjoint | adaptive-half-1024 | 3.8597 | 3.6433–8.1284 | 439,529 | 16,384 |
| 15 | disjoint | separator-6-1024 | 5.6809 | 3.073–9.0702 | 408,139 | 16,384 |
| 15 | disjoint | sketch-half-1024 | 6.0275 | 3.3021–7.4262 | 425,842 | 16,384 |
| 15 | common | fresh | 6.931 | 3.1737–16.3293 | 400,620 | 0 |
| 15 | common | reuse | 1.009 | 0.5183–1.7564 | 39,164 | 0 |
| 15 | common | object-4096 | 1.3192 | 0.7554–2.0171 | 46,060 | 0 |
| 15 | common | packed-depth-256 | 4.2819 | 2.2145–9.3383 | 259,287 | 6,144 |
| 15 | common | lean-half-1024 | 2.0492 | 0.6803–2.9289 | 52,445 | 16,384 |
| 15 | common | adaptive-half-1024 | 2.5666 | 0.8697–3.1341 | 52,517 | 16,384 |
| 15 | common | separator-6-1024 | 9.9698 | 2.564–10.9805 | 329,892 | 16,384 |
| 15 | common | sketch-half-1024 | 1.4484 | 0.8777–3.0086 | 69,269 | 16,384 |
| 15 | high-low | fresh | 3.306 | 3.1456–10.1856 | 400,620 | 0 |
| 15 | high-low | reuse | 4.6029 | 1.788–10.0239 | 237,948 | 0 |
| 15 | high-low | object-4096 | 9.559 | 3.4104–12.2931 | 281,456 | 0 |
| 15 | high-low | packed-depth-256 | 11.9684 | 4.9542–16.2028 | 596,341 | 6,144 |
| 15 | high-low | lean-half-1024 | 3.9191 | 3.0283–9.5413 | 285,503 | 16,384 |
| 15 | high-low | adaptive-half-1024 | 2.7322 | 2.5613–4.235 | 268,227 | 16,384 |
| 15 | high-low | separator-6-1024 | 3.1777 | 2.9342–17.3813 | 372,531 | 16,384 |
| 15 | high-low | sketch-half-1024 | 3.4209 | 2.4566–11.2263 | 266,662 | 16,384 |
| 15 | low-high | fresh | 5.5235 | 3.1917–10.2068 | 400,620 | 0 |
| 15 | low-high | reuse | 3.6422 | 1.9385–7.6503 | 237,948 | 0 |
| 15 | low-high | object-4096 | 3.8354 | 3.0944–10.6066 | 281,456 | 0 |
| 15 | low-high | packed-depth-256 | 13.7887 | 6.5432–19.2047 | 773,144 | 6,144 |
| 15 | low-high | lean-half-1024 | 7.197 | 4.0102–18.9114 | 426,834 | 16,384 |
| 15 | low-high | adaptive-half-1024 | 7.0263 | 3.6312–18.1382 | 402,059 | 16,384 |
| 15 | low-high | separator-6-1024 | 3.3102 | 2.9216–17.392 | 372,531 | 16,384 |
| 15 | low-high | sketch-half-1024 | 4.6326 | 2.858–8.24 | 310,399 | 16,384 |
| 15 | alternating | fresh | 5.5616 | 2.9997–10.6192 | 400,620 | 0 |
| 15 | alternating | reuse | 3.9301 | 1.7797–5.1054 | 237,948 | 0 |
| 15 | alternating | object-4096 | 10.4673 | 5.2022–16.7531 | 463,512 | 0 |
| 15 | alternating | packed-depth-256 | 11.6556 | 6.385–25.0618 | 768,362 | 6,144 |
| 15 | alternating | lean-half-1024 | 4.8003 | 3.7043–6.0228 | 367,620 | 16,384 |
| 15 | alternating | adaptive-half-1024 | 3.6166 | 3.3834–5.9978 | 379,033 | 16,384 |
| 15 | alternating | separator-6-1024 | 4.1736 | 3.0726–11.2566 | 384,903 | 16,384 |
| 15 | alternating | sketch-half-1024 | 9.9715 | 2.4046–12.9796 | 266,662 | 16,384 |

The alternating workload has a measurable but nonuniform result. At 10 qubits, sketch median 1.977 ms versus fresh 2.5785 ms and cooldown 3.5094 ms; at 15 qubits, sketch median 9.9715 ms versus fresh 5.5616 ms and cooldown 3.6166 ms. The sketch lowers metered work at both sizes; the elapsed-time reversal is a negative result that prevents a CPU performance promotion. For common cones, unbounded retention remains fastest in these timing samples. For disjoint cones, fresh has low overhead. The separator's low logical indexing overhead does not guarantee low elapsed time. A packed 16 KiB retained cache and bounded sketch history do not bound active scratch or total resident memory.

The selected cut offsets, history length, cooldowns and accounting charges are experimental choices. The statevector reference is the exact instrumented parent engine. The fixed schedule intentionally does not exercise hybrid state fallback or the IX-64 budget-reserve guarantee; future reintegration requires separate validation.
