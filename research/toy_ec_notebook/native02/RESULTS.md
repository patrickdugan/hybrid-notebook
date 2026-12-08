# NATIVE02 results: finite precision/topology resource gate passed

The 432 hosted native compilations passed all independent ideal-histogram comparisons (maximum TV 6.0678e-15; zero discarded branch mass). The original five-bit path-end six-instance CZ roster matched NATIVE01 exactly. Three of 24 settings passed all registered CPU screens. The six toy instances share the same frozen coordinate encoding, with no secret-dependent re-encoding. This is a finite toy CPU compilation study, no hardware or scalable cryptography claim.

| Passing setting | Median CZ | Worst CZ | Worst conservative depth | Minimum recovery |
|---|---:|---:|---:|---:|
| star_control, graph_priced_polarity, 4 bits | 478 | 483 | 1864 | 67.90% |
| star_work, native01_weighted, 4 bits | 487 | 500 | 1940 | 67.90% |
| star_work, graph_priced_polarity, 4 bits | 478.5 | 483 | 1848 | 67.90% |

The predeclared selector chooses star_control / graph_priced_polarity / four phase bits: median 478 CZ, range 465–483, conservative depth at most 1864. Relative to NATIVE01's five-bit path median of 757, this is 36.86% fewer CZ, with precision reduced from five to four bits per phase estimate. At matched four-bit precision, the original path-end policy has median 606 CZ, compared to 478 (21.12% reduction). With the same star_control topology and precision, the old weighted policy has median 489 CZ versus 478 (2.25% reduction). Thus most of the improvement in this comparison is attributable to lower precision and the topology/control-placement change; the new heuristic is a smaller improvement. Graph shape and control placement are confounded, and these are compiled resource counts, not physical timings.

Independent reference audit (NumPy 2.3.5): minimum/mean ideal recovery at 3, 4, 5 bits respectively 53.6027/54.6018%, 67.8982/68.1289%, 76.6435/76.7044%. All three-bit settings miss the quality threshold, even when their resource counts pass. Five-bit settings miss the resource screen. All 24 settings are preserved in progress.jsonl.

| Graph | Policy | Bits | Worst CZ | Median CZ | Worst depth | Joint pass |
|---|---|---:|---:|---:|---:|---|
| path_end | native01_weighted | 3 | 467 | 458.5 | 1677 | no |
| path_end | native01_weighted | 4 | 624 | 606 | 2229 | no |
| path_end | native01_weighted | 5 | 780 | 757 | 2802 | no |
| path_end | graph_priced_polarity | 3 | 459 | 453.5 | 1580 | no |
| path_end | graph_priced_polarity | 4 | 605 | 598.5 | 2115 | no |
| path_end | graph_priced_polarity | 5 | 769 | 757.5 | 2670 | no |
| path_inner | native01_weighted | 3 | 464 | 455.5 | 1675 | no |
| path_inner | native01_weighted | 4 | 627 | 609 | 2244 | no |
| path_inner | native01_weighted | 5 | 783 | 760 | 2811 | no |
| path_inner | graph_priced_polarity | 3 | 445 | 439 | 1597 | no |
| path_inner | graph_priced_polarity | 4 | 596 | 574.5 | 2135 | no |
| path_inner | graph_priced_polarity | 5 | 737 | 722 | 2711 | no |
| star_control | native01_weighted | 3 | 372 | 364.5 | 1441 | no |
| star_control | native01_weighted | 4 | 502 | 489 | 1937 | no |
| star_control | native01_weighted | 5 | 628 | 613 | 2447 | no |
| star_control | graph_priced_polarity | 3 | 361 | 356.5 | 1383 | no |
| star_control | graph_priced_polarity | 4 | 483 | 478 | 1864 | yes |
| star_control | graph_priced_polarity | 5 | 607 | 600.5 | 2359 | no |
| star_work | native01_weighted | 3 | 373 | 366 | 1446 | no |
| star_work | native01_weighted | 4 | 500 | 487 | 1940 | yes |
| star_work | native01_weighted | 5 | 626 | 611 | 2450 | no |
| star_work | graph_priced_polarity | 3 | 359 | 353.5 | 1365 | no |
| star_work | graph_priced_polarity | 4 | 483 | 478.5 | 1848 | yes |
| star_work | graph_priced_polarity | 5 | 611 | 600 | 2321 | no |

## Verified handoff

- [Hosted CPU workflow](https://github.com/patrickdugan/hybrid-notebook/actions/runs/48059522481).
- [Full original archive](https://github.com/patrickdugan/hybrid-notebook/actions/runs/48059522481/artifacts/16166917600).
- [Verification manifest](ci-verification.json), exact progress.jsonl and independent reference source.
- All four workflows passed at executable commit `b3216e31d97b7cb6398a427d4720b6f1303ac926`. The downloaded ZIP and all member hashes were checked; independent offline audit recomputed all 432 recovery references, seed selections, medians, maxima and joint gates. The progress member is byte-identical in Git. The full raw compilation receipt remains in the verified CI artifact rather than a duplicated Git binary.

Next stage remains a separate research decision. The 500-CZ and depth screens are inherited CPU diagnostics, not live feasibility or fidelity guarantees. No live site map, timing bound, budget approval, hardware-ready payload, or hardware execution was produced. No practical cryptographic performance inference. QPU expenditure zero.
