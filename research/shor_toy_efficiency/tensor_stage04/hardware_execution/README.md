# TG-SHOR-04 authorized Fez execution

The two groups are frozen in the [original Actions ZIP and live-gate receipt](../live_fez_gate). The user explicitly overrode the unavailable pre-submission timing estimate. The submission code still requests a nine-second execution limit per job and checks the live allocation against the 74-second reserve. The guard uses one job-creation POST per frozen group and rejects redirects and adapter retries. The submission intent blocks resending after an ambiguous outcome.

The [execution driver](../execute_fez.py) verifies the frozen circuit list and compares shot count, order, physical operands, all conditional branches and instruction data in the serialized Executor request. The read-only collector preserves that request, published provider inputs and all available result data and billing. The driver disables twirling and dynamical decoupling.

## Finalized execution

IBM Fez completed both jobs on 7 December 2026. Each job ran its six registered PUBs at 1,024 shots. The provider-stored parameters matched the submitted parameters for both jobs, including all 12 recursive instruction fingerprints. We verified that every count record contains all 1,024 shots and preserves four-bit outcome strings.

| Job | IBM ID | Billed QPU seconds | Remaining allocation | Provider chunks | Chunk wall seconds |
| --- | --- | ---: | ---: | ---: | ---: |
| 1 | `dcbbcucaia7s73esmkc0` | 4 | 88 s | 1 | 2.741993 |
| 2 | `dcbbhra47qes73bmeutg` | 4 | 84 s | 1 | 4.599421 |

The account reported 92 seconds before job 1 and 84 after finalized job 2 billing. The two jobs used eight billed seconds total. Each succeeded on the first submission. Both used the Fez calibration snapshot from 20:48:28 UTC+08:00.

Each job directory contains the provider result, separate chunk timings, counts, billing, calibration, submission intent and transport evidence. Each provider result carries all available execution chunk metadata. The provider returned no instruction-level scheduler trace. The SDK's decoded input objects required a read-only recovery of the original serialized provider inputs after job 1. No execution was repeated during recovery.

Use the [combined counts](counts.json) for the registered analyzer, the [execution summary](execution-summary.json) for timing and billing, and the [SHA-256 manifest](artifact-sha256.json) to verify the archived execution files.

## Offline verification

From the bundle directory, using Qiskit 2.6.2 and qiskit-ibm-runtime 0.52.0:

```sh
python verify_payload.py live_fez_gate/tg-shor-04-original.zip
python execute_fez.py selftest
```

The execution receipts preserve observations for the coordinating assistant's registered analysis.
