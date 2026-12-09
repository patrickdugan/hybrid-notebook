# HYBRID-SHOR-PILOT-01 uniform-shot Fez results

Fez completed one job with 16 PUBs at 448 shots each, for 7,168 total. The circuit bytes, physical sites, order, measurement mappings, controls and ideal distributions came from the original packet. The uniform-shot revision changed the acquisition denominators from 1,024 for algorithms and 256 for controls to 448 for each PUB. The mixed-shot admission result and the previous registered recycling failure remain part of the record. [Original admission result](ADMISSION_RESULTS.md)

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

The Open plan lacked a provider dry-run estimate, so the read-only review returned `HOLD_DEVICE` with zero QPU expenditure. The model gave conditional scenarios because the provider's chunk count and complete billed charge were unknown. The account holder subsequently authorized one submission at the requested eight-second Runtime limit and accepted the risk that the final charge could exceed eight seconds or draw on the reserve. [Admission receipt](uniform_448_receipts/admission.json) · [Submission intent](uniform_448_execution/submission-intent.json) · [IBM workload usage and dry-run availability](https://quantum.cloud.ibm.com/docs/en/ibm-quantum-compute/estimate-job-run-time) · [IBM maximum execution time](https://quantum.cloud.ibm.com/docs/en/ibm-quantum-compute/max-execution-time)

## Execution and accounting

Job `dccflp2hqbjc73acd02g` completed on 9 December 2026. The provider reported one execution chunk of 2.971479 seconds and 1.893670144 seconds of circuit execution. IBM finalized the charge at **4 QPU seconds**, leaving **5 QPU seconds** of the 9 available at submission. All sixteen PUBs had scheduler traces, and the stored provider parameters matched the frozen parameters and the submitted request. [Execution and billing](uniform_448_execution/execution.json) · [Execution chunks](uniform_448_execution/execution-chunks.json) · [Scheduler timings](uniform_448_execution/scheduler-timing.json.gz) · [Calibration](uniform_448_execution/submission-calibration.json.gz) · [Native resources](uniform_448_execution/submission-resources.json)

The local guard intercepted an SDK-added default logging field before transport. The operator suppressed that field, verified a byte-for-byte match to the frozen request, and sent exactly one provider POST. [Local guard receipt](uniform_448_execution/pre-post-local-guard.json) · [Transport receipt](uniform_448_execution/transport.json) · [Archive hashes](uniform_448_execution/artifact-sha256.json)

## Exploratory hardware results

Recovery is the raw count in bins 5, 6, 10 and 11. The shared exact ideal recovery is 57.68%. The intervals use the frozen simultaneous 95% Hoeffding family. Total variation is measured against the complete exact ideal distribution. [Counts](uniform_448_execution/counts.json) · [Full analysis](uniform_448_execution/analysis.json)

| Design | Native CZ | Accepted shots | Raw recovery | Simultaneous 95% interval | Total variation |
| --- | ---: | ---: | ---: | ---: | ---: |
| Four-wire parity sector | 103 | 167/448 | 37.28% | 28.78–45.77% | 0.3530 |
| Five-wire | 140 | 158/448 | 35.27% | 26.78–43.76% | 0.3457 |
| Six-wire | 129 | 125/448 | 27.90% | 19.41–36.39% | 0.4682 |
| Seven-wire | 169 | 107/448 | 23.88% | 15.39–32.38% | 0.5154 |

| Recovery contrast | Difference (percentage points) | Simultaneous 95% interval (percentage points) |
| --- | ---: | ---: |
| Four minus five | +2.01 | −14.98 to +18.99 |
| Four minus six | +9.38 | −7.61 to +26.36 |
| Four minus seven | +13.39 | −3.59 to +30.38 |
| Five minus six | +7.37 | −9.62 to +24.35 |
| Five minus seven | +11.38 | −5.60 to +28.37 |
| Six minus seven | +4.02 | −12.97 to +21.00 |

All 12 controls exceeded the descriptive 90% threshold. Exact-outcome counts ranged from 419 to 445 of 448. The four-wire circuit had the highest observed recovery, and the five-wire circuit had the lowest total variation. Every recovery contrast interval included zero. The pilot documents finite hardware execution at four wires and leaves the relative recovery unresolved. [Full analysis](uniform_448_execution/analysis.json)

## Offline replay

Run from this directory with Qiskit 2.6.2 and Runtime 0.52.0. The replays check both archive inventories, original physical QPY, revised roster, stored provider inputs, raw result decoding, chunk timing and the analysis without connecting to the provider.

```sh
python pilot.py selftest --out /tmp/shor-pilot-original-selftest.json
python uniform_448.py selftest
python uniform_448.py replay uniform_448_receipts
python operate_uniform.py replay-execution --out uniform_448_execution
```
