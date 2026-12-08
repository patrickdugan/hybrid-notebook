# TG-SHOR-07 read-only Fez preparation

**No submission or probe.** On 8 December 2026 at 08:34 UTC+08:00, IBM Fez was operational and the Open instance reported **73 QPU seconds available** (527 of 600 used). With the proposed **nine-second** allowance, the largest reserve that could be maintained at the full charge is **64 seconds**, ten below the previous 74-second reserve. No reserve change or expenditure was applied.

## Frozen payload and Runtime compatibility

The [original Actions ZIP](tg-shor-07-original.zip) has SHA-256 `7518ba1aac368459e7d93119e8cdaf9c02e7036013498b0c39563a57834b7853`, and its `job1.qpy` has SHA-256 `9f0a3b65b1d482ba4fa4eafa85dbfcb26b7dd1900a4a5e203a05cd4de7e0d22e`. The pinned verifier passed. The [pinned CPU preflight](https://github.com/patrickdugan/hybrid-notebook/actions/runs/47950439625) and [offline replay](https://github.com/patrickdugan/hybrid-notebook/actions/runs/47950439533) succeeded.

All 16 PUBs passed local IBM Runtime validation against the live Fez target on physical sites 123, 136 and 143. The checks covered ordinary intermediate measurements, resets, both single-bit conditionals in every dynamic circuit, and the conditional RZ operands. The local Executor wire-format round trip preserved the exact native and barrier-aware signatures, PUB order, all **48** barrier directives, and the four-bit measurement map. The early spectator pulse stayed before the first barrier. The late pulse stayed between the second and third barriers. The provider's actual schedule and barrier placement remain unverified. [Local Executor input](local-executor-params.json.gz) · [Gate receipt and per-PUB fingerprints](live-gate-receipt.json)

## Timing and revised reserve

The frozen workload is **one job, 16 PUBs × 512 shots**. At the 08:12:13 UTC+08:00 calibration, serial calibrated instructions, shot initialization and 250 µs repetition delay total **2.144764 seconds** across all 8,192 shots. This includes the calibrated intermediate measurement pulses, explicit reset durations and all true-branch gates. Across one shot of each of the 16 PUBs, there are 32 intermediate measurements, 32 explicit resets and 16 feedforward evaluations.

| Assumed executor chunks | Calibrated components plus nominal overhead | Additional latency per counted event the 9 s cap could absorb, if spread evenly |
| ---: | ---: | ---: |
| 1 | 4.145 s | 118.54 µs |
| 2 | 6.145 s | 69.71 µs |
| 3 | 8.145 s | 20.88 µs |
| 4 | 10.145 s | Cap exceeded before additional latency |

The table assumes IBM's nominal two seconds of overhead per chunk and illustrates budget sensitivity. Fez's live configuration has no bound for additional intermediate readout, reset scheduling or feedforward latency. It also supplies no chunk estimate for these PUBs. The Open plan does not offer IBM's documented dry-run estimate. The nine-second cap and the provider-scheduled exposure ordering therefore remain unverified. [IBM workload usage](https://quantum.cloud.ibm.com/docs/en/ibm-quantum-compute/estimate-job-run-time) · [IBM dynamic scheduler timing](https://quantum.cloud.ibm.com/docs/en/tutorials/profiling-tools)

The proposed budget for explicit authorization is one frozen job at a nine-second requested limit and a revised 64-second reserve, subject to the unresolved timing and scheduling checks. QPU spend for this preparation was **zero**.

## Reproduction

From the bundle directory with Qiskit 2.6.2 and qiskit-ibm-runtime 0.52.0:

```sh
python verify_payload.py live_fez_gate/tg-shor-07-original.zip
python check_fez.py live_fez_gate/tg-shor-07-original.zip /tmp/tg-shor07-live
```

The second command makes read-only API requests and writes the local Executor input, the [calibration snapshot](fez-backend-properties.json.gz) and the live gate receipt.
