# SHOR-01 · IBM Fez hardware handoff

Both registered groups completed on `ibm_fez`. The combined raw file contains 8 PUBs and 8,192 shots for the coordinating assistant. [Combined raw counts](results/counts.json) · [Batch summary](results/batch-summary.json)

| Group | IBM job ID | Allocation before | Conservative estimate | Finalized charge | Allocation after |
| --- | --- | ---: | ---: | ---: | ---: |
| 1 | dcba2ui47qes73bmcun0 | 98 | 3.9336 | 3 | 95 |
| 2 | dcba3cko36ts73d5d760 | 95 | 3.9336 | 3 | 92 |

Each authorized job was limited to **10 QPU seconds** and 4 PUBs × 1024 shots. The two groups were frozen before execution and each submission used one guarded POST with retries and redirects disabled. The live allocation gate reserved 72 seconds plus the caps of all outstanding jobs across both studies. The original physical layout and measurement mappings are preserved in the registry. [Hosted QPY and registry](results/frozen/) · [Source verification](results/source-verification.json)

## Group 1

Fez’s calibration was published at 2026-12-07 19:47:54.000+08:00. The dependency-scheduled estimate was 3.0833 s, the serial estimate was 3.1289 s, and the largest modeled serial shot time was 309.616 µs before the floor. [Calibration](results/job1/calibration.json) · [Live estimates and fingerprint checks](results/job1/live-preflight.json)

IBM’s re-encoded provider QPY matched the hosted QPY byte for byte. IBM reported 1 executor chunks and 1.104285 s of circuit execution. [Provider input fingerprints](results/job1/provider-inputs.json) · [Actual timing](results/job1/execution-timing.json)

- 2026-12-07 20:07:25.657+08:00 to 2026-12-07 20:07:27.827+08:00, 4 PUB entries.

## Group 2

Fez’s calibration was published at 2026-12-07 19:47:54.000+08:00. The dependency-scheduled estimate was 3.0833 s, the serial estimate was 3.1289 s, and the largest modeled serial shot time was 309.616 µs before the floor. [Calibration](results/job2/calibration.json) · [Live estimates and fingerprint checks](results/job2/live-preflight.json)

IBM’s re-encoded provider QPY matched the hosted QPY byte for byte. IBM reported 1 executor chunks and 1.104285 s of circuit execution. [Provider input fingerprints](results/job2/provider-inputs.json) · [Actual timing](results/job2/execution-timing.json)

- 2026-12-07 20:08:22.065+08:00 to 2026-12-07 20:08:24.228+08:00, 4 PUB entries.

The combined file preserves all four-bit keys, including leading zeros. The two direct readout controls use the structured arm’s measurement mapping. Statistical analysis is assigned to the coordinator.
