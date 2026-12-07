# IX-44c hosted lifetime stress test: completed, negative performance gate

[Source commit](https://github.com/patrickdugan/hybrid-notebook/tree/9200c3bca1824ca8f79ca47e587ae37ded8dbd36) · [Hosted run](https://github.com/patrickdugan/hybrid-notebook/actions/runs/47794418241) · [Full raw receipt archive](https://github.com/patrickdugan/hybrid-notebook/actions/runs/47794418241/artifacts/16047617946)

All 98,304 directed interval checks and 49,672 returned exact center checks passed, with independent raw-receipt replay. 256 timed workers, 64 references, 1,024 geometry-ineligible singleton operators and zero singleton builds. Aggregate Repeat2/eager wall = 1.2419156648; native service = 1.3725943074. The prospective 1.05x aggregate stress gate failed. IX-44b's finite-roster pass is unchanged.

Hosted AMD EPYC 7763, one pinned core, 6 GiB address space cap, g++ 15.2.0, Python 3.13.18. Driver used 61.54 s wall, 59.12 CPU-s and 571,008 KiB peak RSS, including compilation and verification. CPU model differs from the prior Ryzen AI 9 365. The roster differs too; do not attribute the performance difference to hardware alone. GPU/QPU zero. No quote charge.

## Lifetime cells (aggregate ratios, not medians)
| Lifetime | Full sparse wall | Full sparse service | Mixed sparse-first wall | Mixed sparse-first service |
|---:|---:|---:|---:|---:|
|1|0.7254|0.6758|0.8848|0.8699|
|2|1.5319|1.6957|1.6748|1.8394|
|3|1.4996|1.6964|1.6234|1.8477|
|4|1.4298|1.6670|1.5671|1.8351|
|5|1.3976|1.6744|1.3972|1.7512|
|8|1.3150|1.6425|1.2208|1.5812|
|16|1.1965|1.5851|1.1330|1.4293|
|32|1.1296|1.5043|1.0588|1.2755|

Repeat2 avoids 1,024 of 2,568 eager builds (39.88%), all corresponding to singletons. For each chart, 512 actual singleton operators and 772 multi-epoch operators were measured. The native service cost difference per operator is:

| Chart | Singleton saving (us) | Multi-epoch penalty (us) | Descriptive break-even singleton fraction |
|---|---:|---:|---:|
| Full sparse | 131.412 | 282.391 | 68.24% |
| Mixed sparse-first | 77.042 | 522.901 | 87.16% |

Let S be average eager-minus-Repeat2 singleton service, D average Repeat2-minus-eager multi-epoch service. Holding these conditional means fixed under a hypothetical reweighting, break-even is p=D/(D+S), where p counts operators, not epochs. Actual singleton fraction was 39.88% in each chart. The observed first-epoch fallback cost is followed by a construction at epoch 2 for every surviving initially ineligible operator. This creates a substantial repeated setup cost. The reweighting is retrospective and is not a predictive or universal admission threshold; conditional means can shift with lifetimes, geometry, CPU and timing. For a next experiment, use separate development streams to test whether observable history predicts the *next* lifetime, including a held-out shift in the lifetime distribution. Any next policy must operate online and charge feature/decision overhead. Eager is the baseline; do not select a policy on this stress test and claim confirmation.

## Archive provenance
Downloaded the complete Actions ZIP (6,325,785 bytes) and matched its SHA-256 to the provider digest. The ZIP contains the raw worker receipts, full summary, environment and verifier output. Compact receipt here preserves the key totals and hashes. Raw ZIP remains in the Actions artifact (expires 2027-03-07); it is not committed as a Git blob. Reproduce with the pinned driver or retrieve the ZIP and check the hashes. The hosted summary and verification are the source of the retrospective calculations; no additional timed measurements were made.
