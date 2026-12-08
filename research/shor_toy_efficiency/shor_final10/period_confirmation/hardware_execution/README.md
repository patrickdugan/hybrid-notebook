# FINAL10-PERIOD-CONFIRM result

**The independent confirmation gate failed.** The fresh job supplied 3,974 nonzero outcomes out of 4,096 selected shots, above the 3,072 threshold. Under the registered conditional independent-bit background, period five ranked **14th**, with zero twice-log-likelihood gain and a fitted ideal-template fraction of approximately zero. Period 15 led the scan. The full-scan fitted-null bootstrap tail was **0.645307** (5,286 exceedances in 8,192 draws, plus the registered correction). The fixed period-five tail was 1.0. The full candidate rankings, likelihood gains, and mixture fractions are in the registered output. [Confirmation analysis](confirmation.json)

## Descriptive results

| Quantity | Fresh result |
| --- | ---: |
| Ordinary accepted-order recovery | 746 / 4,096 (18.21%) |
| Registered recovery interval | 16.09%–20.33% |
| Uniform recovery reference | 18.75% |
| Total variation to the ideal distribution | 0.67421 |
| All-zero readout | 1,004 / 1,024 (98.05%) |
| All-one readout | 972 / 1,024 (94.92%) |

For conditional uniform-background sensitivity, period eight ranked first and the full-scan tail was 0.03759. Period five ranked 15th with a fixed-period tail of 1.0. This descriptive result concerns the best candidate under the uniform background. The registered confirmation required a unique period-five win under the independent-bit background and did not pass. The original ten-wire feasibility result and the exploratory period-five estimate remain separate evidence.

## Frozen execution and accounting

The [six-PUB amendment](https://github.com/patrickdugan/hybrid-notebook/tree/e8c012dd3517046831d33a42a0aaceee78274626/research/shor_toy_efficiency/shor_final10/period_confirmation) was published before submission. It kept the exact original physical path, QPY, gates and measurements. Job `dcbt9h247qes73bnbe1g` used four copies of the selected circuit followed by the two controls, all at 1,024 shots. All six provider fingerprints and all 6,144 shots verified. The pooled input sums only the first four count dictionaries from this fresh job. [Raw per-PUB counts](pub-counts.json) · [Merged counts](counts.json) · [Submission intent](submission-intent.json)

One guarded submission produced one executor chunk. Fez finalized **4 QPU seconds** and reported **59 seconds remaining** from 63 before submission. The requested limit was seven seconds with an explicit timing override and waived reserve. IBM returned scheduler timing for all six PUBs. The chunk lasted 2.739572 wall seconds and the reported circuit execution time was 1.689300480 seconds. [Finalized billing and execution receipt](execution.json) · [Summary](execution-summary.json) · [Scheduler traces](scheduler-timing.json.gz) · [Fez calibration](fez-backend-properties.json.gz) · [Artifact hashes](artifact-sha256.json)

## Replay

Use Python 3.12 and NumPy 2.3.5 with a fresh destination for the output:

```sh
python confirm.py preflight
python confirm.py selftest
python confirm.py analyze --counts hardware_execution/counts.json \
  --execution hardware_execution/execution.json --out /tmp/final10-confirmation.json
```

The result is a model-limited replication test for the fixed finite toy circuit. The campaign ends with this one confirmation job.
