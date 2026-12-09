# HYBRID-SHOR-PILOT-01 Fez admission result

**HOLD_DEVICE.** The public modulus-7, base-2, four-bit pilot passed CPU preparation and read-only Fez compatibility. Both installed Runtime samplers rejected the frozen mixed-shot roster, and a conservative complete charge bound was unavailable. Fez reported nine seconds remaining. No job was submitted and this review used zero QPU seconds.

## CPU and native gates

The exact pinned pilot and parent workflows passed. The local replay used Qiskit 2.6.2, NumPy 2.3.5 and SciPy 1.17.0 and verified the parent archive SHA-256. The analyzer self-test rejected all five malformed fixtures. The two native and ideal evaluations of all 16 circuit distributions checked 512 probabilities, with maximum absolute error `7.05e-15`. All twelve controls passed their expected ideal-output and mapped-operand checks. Four deliberate swapped-broadcast variants reduced their expected-word probabilities to 69.13% for the four-wire operands and 82.11% for the five-wire operands. The 16 physical QPY sequences and recursive fingerprints matched the compiled circuits on the frozen site map. [Pinned pilot workflow](https://github.com/patrickdugan/hybrid-notebook/actions/runs/48236612807) · [Parent mapped-control workflow](https://github.com/patrickdugan/hybrid-notebook/actions/runs/48227634152) · [CPU and physical packet receipts](admission_receipts)

| Frozen design | Active wires | Native CZ | Native depth | Serial calibrated operation time |
| --- | ---: | ---: | ---: | ---: |
| Seven-wire coherent | 7 | 169 | 489 | 25.164 μs |
| Six-wire coherent | 6 | 129 | 430 | 21.220 μs |
| Five-wire recycled | 5 | 140 | 452 | 25.216 μs |
| Four-wire parity-sector | 4 | 103 | 373 | 21.620 μs |

Each algorithm has ideal acceptance **57.68%** over bins 5, 6, 10 and 11. The serial sums include calibrated operation durations for every branch body and exclude initial reset, repetition delay and additional feedback latency. [Physical operands and native timing](admission_receipts/resources.json)

## Live admission

The 156-wire Fez target was active. All sixteen circuits passed the SDK ISA and fault checks on the registered ordering `[136, 123, 143, 142, 144, 145, 146]`. The calibration snapshot was timestamped 12:15 Singapore time on 9 December 2026. The target's default repetition delay was 250 μs. The IBM ASAP analysis generated a local schedule for all sixteen PUBs. Provider chunking, execution schedules and finalized usage cannot be determined from these local schedules. The illustrative cost model, including a 0.5-second planning buffer, gives **5.0088, 7.0088 and 9.0088 seconds** for one, two and three nominal chunks. Three nominal chunks already exceed the proposed eight-second complete-charge cap. IBM's requested execution limit does not guarantee an exact billed-charge ceiling. [Live calibration and timing](admission_receipts) · [IBM workload usage](https://quantum.cloud.ibm.com/docs/en/ibm-quantum-compute/estimate-job-run-time) · [IBM execution limits](https://quantum.cloud.ibm.com/docs/en/ibm-quantum-compute/max-execution-time)

The mixed-shot preflight used the actual sixteen embedded circuits in registered order, with 1,024 shots for each of four algorithm PUBs and 256 for each of twelve controls. Runtime 0.52.0's Executor-backed Sampler rejected the mixed counts during preparation. The installed server-side Sampler also rejected them before calling its mocked transport. No provider envelope or envelope hash was produced. Since both admission gates failed, the packet did not qualify for hardware authorization. [Mixed-shot preflight](admission_receipts/mixed-shot-test.json) · [Admission decision](admission_receipts/admission.json)

There are no observed hardware recovery rates, total variation distances, control rates or confidence intervals for this pilot. Its public finite circuit remains exploratory. The previous registered recycling failure stands.

## Offline reproduction

Run from this directory with Qiskit 2.6.2, NumPy 2.3.5, SciPy 1.17.0 and Qiskit Runtime 0.52.0.

```sh
tmp=$(mktemp -d)
python pilot.py selftest --out "$tmp/selftest.json"
python pilot.py plan --out "$tmp/plan.json"
python pilot.py prepare --out "$tmp/packet"
python live_screen.py embed --packet "$tmp/packet" --backend-width 156 --out "$tmp/physical"
python replay_receipts.py admission_receipts
```

The archived uncompressed manifest SHA-256 is `ff656943fbb44fe29cf89f0d827984ad6077d915bc4996faf8b4b7cfb7170271`. The archived uncompressed physical QPY SHA-256 is `c33848fbf48080134c221acc2cfc9db9c2bdbb133e8b7beb203fa0ebd1c6a857`. These hashes identify the reviewed compilation and embedding. [Archive SHA-256 inventory](admission_receipts/artifact-sha256.json)
