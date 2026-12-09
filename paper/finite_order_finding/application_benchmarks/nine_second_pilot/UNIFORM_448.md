# HYBRID-SHOR-PILOT-01 uniform-shot revision

**HOLD_DEVICE.** The revised acquisition freezes one Fez job with all 16 original PUBs at 448 shots each, for 7,168 total. The circuit bytes, physical sites, order, measurement mappings, controls and ideal distributions come from the original packet. This revision changes the acquisition denominators from 1,024 for algorithms and 256 for controls to 448 for each PUB. The original mixed-shot admission result and the previous registered recycling failure stand. [Original admission result](ADMISSION_RESULTS.md)

## Packet and local Runtime checks

The live target passed recursive ISA and fault checks for all sixteen PUBs on the frozen physical mapping. The local ASAP scheduler succeeded for every circuit. Qiskit Runtime 0.52.0 produced one fully serialized REST request through a mocked transport. Decoding it recovered the registered order, all sixteen physical fingerprints and 448 shots per PUB. The envelope requests the eight-second Runtime execution limit, default initialization and the 250 μs repetition delay. Scheduler timing is requested in the outbound options. Twirling and dynamical decoupling are off.

| Frozen object | SHA-256 |
| --- | --- |
| Uniform acquisition packet | `9a3aac7fa76198c4a3b1fd3f57beb78877bdbd73461ff099c3c3cdc4660b6f56` |
| Exact serialized mock Runtime envelope | `c2b979623485212ed684ec32e2d1f83766afe7357df281a741dcaf66c0d05cde` |
| Original physical QPY | `c33848fbf48080134c221acc2cfc9db9c2bdbb133e8b7beb203fa0ebd1c6a857` |

The revised analyzer accepts all 16 four-bit count maps at 448 shots each. It preserves the original acceptance bins, ideal distribution, six pairwise comparisons, and family of sixteen simultaneous rate intervals. The per-PUB Hoeffding halfwidth is 8.49 percentage points. It was 5.62 points for the original algorithm PUBs and 11.23 points for the original control PUBs. The original and revised analyzer entry points distinguish the two denominator contracts. [Frozen packet](uniform_448_receipts/packet.json) · [Receipt hashes](uniform_448_receipts/artifact-sha256.json)

## Complete charge and reserve

Fez was active at the read-only review on 9 December 2026 and the Open account reported nine QPU seconds available. A charge of at most eight seconds would leave the required one-second reserve. The local charge model applies the 350 μs floor, sums calibrated operation durations across all branch bodies, and includes initialization, repetition delay, nominal chunk overhead and a 0.5-second buffer.

| Assumed chunks | Nominal model | Stress case with 20 μs per feedback and 10 μs per measurement or reset |
| --- | ---: | ---: |
| One | 5.01 s | 5.18 s |
| Two | 7.01 s | 7.18 s |
| Three | 9.01 s | 9.18 s |

The model gives conditional scenarios. The provider schedule, maximum chunk count and conservative complete billed charge remain unverified. The Open plan lacks the provider dry-run estimate feature. The requested Runtime limit does not establish a billed-charge ceiling. The one-second reserve is therefore unverified for actual execution. Approval remains pending a conservative bound that satisfies both requirements. This review made zero provider submissions and used zero QPU seconds. [Admission receipt](uniform_448_receipts/admission.json) · [IBM workload usage and dry-run availability](https://quantum.cloud.ibm.com/docs/en/ibm-quantum-compute/estimate-job-run-time) · [IBM maximum execution time](https://quantum.cloud.ibm.com/docs/en/ibm-quantum-compute/max-execution-time)

## Offline replay

Run from this directory with Qiskit 2.6.2 and Runtime 0.52.0. The replay checks the archive inventory, original physical QPY, revised roster, Runtime decoder and analyzer fixtures without connecting to the provider.

```sh
python pilot.py selftest --out /tmp/shor-pilot-original-selftest.json
python uniform_448.py selftest
python uniform_448.py replay uniform_448_receipts
```
