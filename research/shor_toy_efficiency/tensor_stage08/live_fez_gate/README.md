# TG-SHOR-08 read-only Fez preparation

IBM Fez was operational on 8 December 2026 at 11:01 UTC+08:00. The Open instance reported **69 QPU seconds available** (531 of 600 used). A five-second charge would leave exactly the **64-second reserve**. No probe or execution job was submitted, and QPU expenditure was zero.

## Frozen payload and live target

The [original Actions ZIP](tg-shor-08-original.zip) passed `verify_candidate.py`. Its SHA-256 is `dcb078d8e5370e4e67fae25ff27cd331401bdaa9c6cf38a16dd9502fbac78741`. The frozen QPY SHA-256 is `8fb5e5624a4ac6c8bd8f6425c11664ee7b3479e09238818079445c4078d7196a`. The four hosted workflows for the pinned source passed, and the local scheduler-audit controls accepted the synthetic match and rejected the seven-tick perturbation and historical unmatched traces. [Pinned native CI](https://github.com/patrickdugan/hybrid-notebook/actions/runs/47966159201) · [Original hosted artifact](https://github.com/patrickdugan/hybrid-notebook/actions/runs/47965831432/artifacts/16125832522)

Fez reported **`dt = 4 ns`** in both the backend and target. Physical qubit 143 accepts the frozen **6-, 170- and 176-tick** delays (24, 680 and 704 ns). The target and backend configuration report one-tick granularity, two-tick minimum length, and one-tick pulse and acquisition alignment. All six delay instructions cleared the live target checks without rounding. Actual provider schedule placement remains unverified. [Live calibration snapshot](fez-backend-properties.json.gz)

All 16 PUBs passed local ISA, faulty-qubit and recursive operand checks on physical 123, 136 and 143. The Executor serialization round trip preserved the PUB order, all 48 barriers, all six `dt` delays, both conditional RZ branches in each dynamic circuit, and the full measurement map `123→0, 136→1, 136→2, 143→3`. The Runtime 0.52.0 REST serializer was exercised with an in-memory transport. The captured envelope contains `cost: 5` and `params.options.scheduler_timing: true`. The decoder returned `False` for scheduler timing. [Captured outgoing envelope](local-executor-envelope.json.gz) · [Per-PUB checks](live-gate-receipt.json)

## Timing and disposition

The proposed workload is one frozen job at **16 PUBs × 256 shots**. Calibrated serial timing totals **1.073103 seconds** across 4,096 shots, including 1.024 seconds of repetition delay, ordinary mid-circuit readout, initialization, explicit resets, all branch gates and frozen padding. The roster has 32 intermediate measurements, 32 explicit resets and 16 feedforward evaluations per sweep of its 16 PUBs.

| Assumed executor chunks | Calibrated components plus nominal overhead |
| ---: | ---: |
| 1 | 3.073 s |
| 2 | 5.073 s |
| 3 | 7.073 s |

The model assumes IBM's nominal two seconds per chunk. A one-chunk job would leave 1.927 seconds for unmeasured overhead and dynamic latency, about 94.09 µs per counted event if spread evenly. A two-chunk job exceeds five seconds in this model before adding unmeasured latency. IBM does not expose the exact chunk count or a bound for intermediate readout, reset scheduling and feedforward on the Open instance. Consequently, the conservative five-second gate remains open. No prior timing override applies. [IBM workload usage](https://quantum.cloud.ibm.com/docs/en/ibm-quantum-compute/estimate-job-run-time) · [IBM dynamic scheduling](https://quantum.cloud.ibm.com/docs/en/tutorials/profiling-tools)

## Reproduction

From this directory's parent, with Qiskit 2.6.2 and qiskit-ibm-runtime 0.52.0:

```sh
python verify_candidate.py live_fez_gate/tg-shor-08-original.zip
python check_fez.py live_fez_gate/tg-shor-08-original.zip /tmp/tg-shor08-live
```

The second command queries the configured IBM account through read-only calls. The serialized job envelope is captured locally and never sent to IBM.
