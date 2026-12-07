# IX-43q-R3 · IBM Fez hardware handoff

Both registered groups completed on `ibm_fez`. The combined raw file contains 52 PUBs and 26,624 shots for the coordinating assistant. [Combined raw counts](results/counts.json) · [Batch summary](results/batch-summary.json)

| Group | IBM job ID | Allocation before | Conservative estimate | Finalized charge | Allocation after |
| --- | --- | ---: | ---: | ---: | ---: |
| 1 | dcba1dco36ts73d5d530 | 110 | 7.1592 | 6 | 104 |
| 2 | dcba2hi47qes73bmcu90 | 104 | 7.1592 | 6 | 98 |

Each authorized job was limited to **9 QPU seconds** and 26 PUBs × 512 shots. The two groups were frozen before execution and each submission used one guarded POST with retries and redirects disabled. The live allocation gate reserved 72 seconds plus the caps of all outstanding jobs across both studies. The original physical layout and measurement mappings are preserved in the registry. [Hosted QPY and registry](results/frozen/) · [Source verification](results/source-verification.json)

## Group 1

Fez’s calibration was published at 2026-12-07 19:47:54.000+08:00. The dependency-scheduled estimate was 5.4078 s, the serial estimate was 5.4208 s, and the largest modeled serial shot time was 261.112 µs before the floor. [Calibration](results/job1/calibration.json) · [Live estimates and fingerprint checks](results/job1/live-preflight.json)

IBM’s re-encoded provider QPY matched the hosted QPY byte for byte. IBM reported 1 executor chunks and 3.476635 s of circuit execution. [Provider input fingerprints](results/job1/provider-inputs.json) · [Actual timing](results/job1/execution-timing.json)

- 2026-12-07 20:04:09.813+08:00 to 2026-12-07 20:04:16.407+08:00, 26 PUB entries.

## Group 2

Fez’s calibration was published at 2026-12-07 19:42:55.000+08:00. The dependency-scheduled estimate was 5.4078 s, the serial estimate was 5.4208 s, and the largest modeled serial shot time was 261.112 µs before the floor. [Calibration](results/job2/calibration.json) · [Live estimates and fingerprint checks](results/job2/live-preflight.json)

IBM’s re-encoded provider QPY matched the hosted QPY byte for byte. IBM reported 1 executor chunks and 3.476630 s of circuit execution. [Provider input fingerprints](results/job2/provider-inputs.json) · [Actual timing](results/job2/execution-timing.json)

- 2026-12-07 20:06:36.683+08:00 to 2026-12-07 20:06:41.229+08:00, 26 PUB entries.
