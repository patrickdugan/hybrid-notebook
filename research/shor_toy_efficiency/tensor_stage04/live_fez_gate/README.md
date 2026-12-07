# TG-SHOR-04 live Fez gate

**Stopped before authorization.** On 7 December 2026 at 21:22 UTC+08:00, IBM Fez was operational and the Open instance reported **92 QPU seconds remaining** (508 of 600 used). The requested 18-second ceiling would leave 74 seconds. The available service data did not establish the nine-second limit for either frozen job. QPU usage for this execution was **0 seconds** across zero submission attempts. The receipt ends at the live gate, so jobs, provider-stored inputs, raw counts, execution chunks, and billing entries were never generated.

## Frozen payload and compatibility

The [original hosted artifact](https://github.com/patrickdugan/hybrid-notebook/actions/runs/47826451677/artifacts/16061742928) is preserved byte for byte as [tg-shor-04-original.zip](tg-shor-04-original.zip). Its SHA-256 is `58ff5a1c47cb897f2dfed15d7a2aea2c1f27c325d974b5b17fcc64f3e03c6735`. The original hosted artifact job succeeded. The [pinned commit's CPU preflight](https://github.com/patrickdugan/hybrid-notebook/actions/runs/47826868532) and [offline replay](https://github.com/patrickdugan/hybrid-notebook/actions/runs/47826868501) also succeeded. The local verifier checked the archive, both QPY files and the hosted registry. The live gate loaded both QPYs and matched all 12 recursive instruction fingerprints to that registry. The registered analyzer's three CPU self-tests passed.

| Arm | Active physical wires | Native CZ | Top-level depth | Mid-circuit measure | Reset | Single-bit conditions |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| coherent4 | 7 | 157 | 480 | 0 | 0 | 0 |
| block3 | 6 | 157 | 452 | 3 | 1 | 3 |
| block2 | 5 | 128 | 403 | 2 | 2 | 4 |
| recycle1 | 4 | 127 | 403 | 3 | 3 | 6 |
| feedback0 | 1 | 0 | 10 | 3 | 3 | 3 |
| feedback1 | 1 | 0 | 11 | 3 | 3 | 3 |

The live SDK dynamic-circuit filter listed Fez. Fez advertised `dynamic_circuits`, `qasm3`, `if_else`, ordinary `measure`, and `reset`. All frozen circuits passed local Runtime ISA validation and the faulty-qubit and edge check. The receipt checks recursive physical operands, including both directions of CZ as used. All conditions test one previously measured classical bit, with no nesting, reset, or measurement inside a branch. Counting each condition as a separate broadcast gives at most 19 one-bit broadcasts per job, below IBM's documented approximate 2,400 one-bit broadcast limit. The backend configuration also returned `conditional=false`; both that field and the advertised modern capabilities are preserved. Server-side compilation of these exact payloads remains unverified. [IBM dynamic-circuit limits](https://quantum.cloud.ibm.com/docs/en/ibm-quantum-compute/execute-dynamic-circuits)

## Timing gate

Both frozen groups contain six PUBs at 1,024 shots in their registered order. The calibration snapshot is from 20:48:28 UTC+08:00. Each group has **1.671442432 seconds** of modeled serial calibrated instruction time, shot initialization and 250 µs repetition delay. The model includes the longest branch, the calibrated ordinary measurement pulse and the calibrated reset operation. It uses the maximum active-qubit reset duration as the shot initialization estimate.

The live target supplies no bound for additional mid-circuit readout, feedback, or reset scheduling latency. The provider's chunk count is also unknown. For illustration, each job has 19 conditional evaluations, 14 mid-circuit measurements and 12 explicit resets per set of six shots. At IBM's nominal two seconds per chunk, the equal additional allowance per event would be 115.64 µs for one chunk, 72.23 µs for two, and 28.83 µs for three. With four chunks the same model already exceeds nine seconds before adding dynamic latency. These are sensitivities to assumptions about chunk overhead and latency. IBM's documented dry-run estimates are available on Flex, Premium and On-Prem. This execution was on Open. [IBM workload usage guidance](https://quantum.cloud.ibm.com/docs/en/ibm-quantum-compute/estimate-job-run-time) · [IBM scheduler timing guidance](https://quantum.cloud.ibm.com/docs/en/tutorials/profiling-tools)

## Reproduction

From this bundle directory, with Qiskit 2.6.2 and qiskit-ibm-runtime 0.52.0:

```sh
python verify_payload.py live_fez_gate/tg-shor-04-original.zip
python -m zipfile -e live_fez_gate/tg-shor-04-original.zip /tmp/tg-shor04-frozen
python analyze.py /tmp/tg-shor04-frozen/registry.json --selftest
python live_gate.py live_fez_gate/tg-shor-04-original.zip /tmp/tg-shor04-live-replay
```

The final command queries the saved IBM account and live Fez data only. See [the gate receipt](live-gate-receipt.json) and [the gzip-compressed calibration snapshot](fez-backend-properties.json.gz).
