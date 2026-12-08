# NATIVE04 Fez read-only admission

**No probe or execution job was submitted.** At 21:15 UTC+08:00 on 8 December 2026, IBM Fez reported **59 QPU seconds available**. The proposed nine-second request would leave exactly **50 seconds** if that amount were billed. Provider timing and execution authorization remain open.

## Payload and live mapping

The [original hosted ZIP](native04-original.zip) verified at SHA-256 `c109ae2cae7d68db35aaab5eb41e2246ffda4fa91c6e951926dfb9c584d4f19a`. The four member hashes, the frozen protocol, and all fourteen recursive compact circuit signatures passed. Local Qiskit 2.6.2, NumPy 2.3.5 and Runtime 0.52.0 passed the [offline admission review](offline-admission.json), including three negative controls. All seven local analyzer self-tests and all seven hosted workflows on the pinned source passed. [Hosted CPU artifact](https://github.com/patrickdugan/hybrid-notebook/actions/runs/48065163616/artifacts/16169316885) · [Hosted admission check](https://github.com/patrickdugan/hybrid-notebook/actions/runs/48067419188)

The read-only live check ranked **270** eligible ordered stars using the Fez calibration timestamped 20:06:04 UTC+08:00. It selected compact-to-physical mapping **`[3, 4, 16, 2]`**, with center 3 and leaves 4, 16 and 2. Every frozen operand, including reset, measurement, bidirectional CZ and conditional operations, passed target and fault checks. All fourteen physical recursive signatures survived in-memory QPY and local Runtime wire round trips. The mock envelope preserved the registered 14 PUBs × 768 shots, requested nine seconds and scheduler timing, enabled initialization and used the default 250 µs repetition delay. Twirling and dynamical decoupling were disabled. [Live receipt and wire fingerprint](live-admission.json) · [Fez calibration](backend-properties.json.gz)

## Timing and remaining gates

The serial model charges every branch body, calibrated reset and measurement, 1.684 µs initialization, 250 µs repetition delay, the historical 350 µs shot floor and nominal chunk overhead. The extra conditional latency column is illustrative. [IBM workload timing guidance](https://quantum.cloud.ibm.com/docs/en/ibm-quantum-compute/estimate-job-run-time)

| Assumed extra latency per condition | One chunk | Two chunks | Three chunks |
| ---: | ---: | ---: | ---: |
| 0 µs | 6.2632 s | 8.2632 s | 10.2632 s |
| 1 µs | 6.2791 s | 8.2791 s | 10.2791 s |
| 5 µs | 6.7138 s | 8.7138 s | 10.7138 s |
| 10 µs | 7.2668 s | 9.2668 s | 11.2668 s |

A two-chunk job at 10 µs per condition exceeds the proposed limit under this model, as does every three-chunk scenario. The live check supplies neither a provider-backed chunk count nor a conservative timing bound. The proposed nine-second request, 50-second reserve, and any timing override require explicit authorization before the sole frozen job.

The registered result is unevaluated. The future gate requires at least 838 retained-work accepts, at least 373 more accepts than reset-work, and at least 615 exact matches in each feedback control. Preparation used **0 QPU seconds**. The scope is the fixed seven-point synthetic group.

## Replay

From the NATIVE04 bundle, using the pinned versions and fresh output directories:

```sh
python audit_archive.py live_fez_gate/native04-original.zip
python prepare_review.py --archive live_fez_gate/native04-original.zip --out /tmp/native04-offline
python prepare_review.py --archive live_fez_gate/native04-original.zip --out /tmp/native04-live --live-read-only
python analyze.py selftest
```
