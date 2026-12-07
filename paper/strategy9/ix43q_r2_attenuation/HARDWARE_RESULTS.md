# IX-43q-R2 · IBM Fez hardware handoff

Both registered groups completed on `ibm_fez`, each with 14 PUBs × 1,024 shots. The combined raw file contains all 28 registered names and 28,672 shots for the coordinating assistant. [Combined raw counts](results/counts.json) · [Batch summary](results/batch-summary.json)

| Group | IBM job ID | Preflight allocation | Conservative estimate | Finalized charge | Allocation after job |
| --- | --- | ---: | ---: | ---: | ---: |
| 1 | `dcb8pn06hquc73a8nuv0` | 122 s | 7.5176 s | 6 QPU s | 116 s |
| 2 | `dcb8r0q47qes73bmb3tg` | 116 s | 7.5176 s | 6 QPU s | 110 s |

The total charge was **12 QPU seconds** against an **18-second** authorization. Each job used a nine-second limit and one guarded submission POST with retries and redirects disabled. Both group authorizations were recorded in the executing chat before job 1. Job 2 used the independently frozen second group after the first job finished and its provider input and billing receipts were verified. [Job 1 intent](results/job1/submission-intent.json) · [Job 2 intent](results/job2/submission-intent.json) · [Job 1 billing](results/job1/usage.json) · [Job 2 billing](results/job2/usage.json)

## Frozen input and live checks

The successful hosted workflow supplied both payloads and their registry. The ZIP and both QPY digests matched the recorded hashes. The 28 ordered native sequences matched the frozen 0-, 30- and 60-CZ templates, including 304 zero-angle RZ operations. Fez supported each instruction and physical operand on the 156-wire target, with layout `[136,145,123,142,144,146,143]` and readout on 143. Each submission used backend-default 250 µs repetition delay and initialization, with twirling and dynamical decoupling disabled. [Hosted CPU workflow](https://github.com/patrickdugan/hybrid-notebook/actions/runs/47799322683) · [Source verification](results/source-verification.json) · [Hosted ZIP, QPY and registry](results/frozen/)

The fresh pre-submission calibrations were published at **17:18:53** for job 1 and **18:29:29** for job 2, UTC+8 on December 7, 2026. The dependency-scheduled estimate was 5.6673 s per job, and the serial estimate was 5.6802 s per job. The conservative model used one subjob, 2 s overhead, 0.5 s contingency, and the 350 µs shot floor above the 261.112 µs maximum modeled serial shot time. [Job 1 calibration and live estimates](results/job1/) · [Job 2 calibration and live estimates](results/job2/)

IBM’s stored executor inputs matched the registered fingerprints for both groups. Each provider QPY was byte-identical to its hosted QPY. IBM reported one execution chunk per job and approximately 3.7414 s of circuit execution time per job. [Job 1 input fingerprints](results/job1/provider-inputs.json) · [Job 2 input fingerprints](results/job2/provider-inputs.json)

| Group | Provider executor chunk, December 7 (UTC+8) | PUBs in chunk |
| --- | --- | ---: |
| 1 | 18:39:28.137–18:39:34.528 | 14 |
| 2 | 18:42:15.401–18:42:20.230 | 14 |

The payload and count archives preserve each job’s registered PUB order. The timing receipts report separate executor windows, with order within each chunk unresolved. [Job 1 timing](results/job1/execution-timing.json) · [Job 2 timing](results/job2/execution-timing.json) · [Archive checksums](results/receipt-sha256.json)
