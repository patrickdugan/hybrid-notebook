# Public order-five spin-clock phase estimation on Fez

This benchmark measures four-bit phase estimation of a fixed public product unitary acting on sixteen work spins initially in the plus state. The phase on work spin `j` is set by a public weight `w_j`, alternating between one and two, with phase increment `2πw_j/5`. The period five is known by construction. The residue distribution from all 65,536 work basis labels gives a mixture of five Fourier kernels. The registered peak bins are 0, 3, 6, 10 and 13, with ideal mass 79.47% and uniform mass 31.25%.

The 17-site hybrid uses one recycled phase control with six conditional phase corrections and three explicit resets. The 20-site coherent circuit uses four phase controls. Both implementations use a fixed common path with the hybrid on its first seventeen sites. Routing, native depth, measurements and dynamic operation schedules differ across the compiled implementations. All 17 and 20 data sites participate in a native CZ.

## Frozen CPU preparation and live admission

The original hosted artifact records four exact native distribution replays, eight serialized recursive identities and six passing analyzer self-tests. A local rebuild repeated all these checks. Its data circuits had different single-qubit native sequences and the same CZ counts. The maximum local total variation from the analytic ideal was 1.85 × 10⁻¹³. The hardware plan uses the original hosted QPY. [Pinned hosted CPU run](https://github.com/patrickdugan/hybrid-notebook/actions/runs/48219119203) · [Archived original payload](artifacts/fez-spin05-original.zip) · [Local replay receipt](artifacts/local-replay)

The read-only review chose the ordered path `[133, 132, 131, 130, 129, 118, 109, 108, 107, 106, 105, 117, 125, 124, 123, 136, 143, 144, 145, 146]` from 32,436 compatible ordered paths in the fresh target. The ranking sums calibrated gate and readout errors weighted by their use in each data circuit. Ties use the worst used CZ error and then lexicographic path order. The physical QPY and serialized Runtime payload preserve all eight recursive instruction sequences and their registered measurement maps, with 1,536 shots per PUB. The envelope requests scheduler timing and uses the default 250 μs repetition delay and initialization.

The live allocation was 15 seconds. The calibrated serial duration estimates for the hybrid and coherent data circuits were 51.036 μs and 66.456 μs before initialization and repetition delay. The usage model yields 6.80, 8.80 and 10.80 seconds for one, two and three nominal chunks. A five-chunk scenario with additional conditional, measurement and reset latency yields 15.41 seconds. IBM publishes this class of estimates with uncertainty about scheduler timing and the exact execution cutoff. [Live timing and admission receipts](artifacts/live) · [IBM usage model](https://quantum.cloud.ibm.com/docs/en/ibm-quantum-compute/estimate-job-run-time) · [IBM execution limits](https://quantum.cloud.ibm.com/docs/en/ibm-quantum-compute/max-execution-time)

| Frozen data circuit | Active sites | CZ | RZ | SX | X | Measurements | Resets | Conditionals | Conservative depth |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Hybrid | 17 | 316 | 415 | 742 | 2 | 4 | 3 | 6 | 959 |
| Coherent | 20 | 490 | 490 | 1,095 | 9 | 4 | 0 | 0 | 615 |

The hybrid uses 35.5% fewer CZs and has greater conservative depth because of sequential operations and classical branches. Compact depth and calibrated serial sums measure different aspects of scheduling. Counts are per original hosted data circuit and include native instructions in conditional bodies.

## Registered Fez result

The 17-site hybrid and 20-site coherent circuits put 32.32% and 34.57% of shots in the five registered bins, respectively. Only the coherent interval excluded the uniform reference in the positive direction. The measured width contrast remains unresolved. Both histograms were far from the 79.47% ideal peak mass. Their total variation distances from ideal were 0.4714 and 0.4490, respectively.

| Pooled measure | Hybrid, 17 sites | Coherent, 20 sites |
| --- | ---: | ---: |
| Registered peak mass | 993 / 3,072 (32.32%) | 1,062 / 3,072 (34.57%) |
| Nonzero registered peak mass | 797 / 3,072 (25.94%) | 855 / 3,072 (27.83%) |
| Peak counts in the two data PUBs, each out of 1,536 | 507, 486 | 524, 538 |

| Registered contrast | Difference (percentage points) | Simultaneous 95% interval (points) |
| --- | ---: | ---: |
| Hybrid minus uniform | +1.07 | [−1.72, 3.87] |
| Coherent minus uniform | +3.32 | [0.53, 6.11] |
| Hybrid minus coherent | −2.25 | [−6.19, 1.70] |

The Bonferroni–Hoeffding intervals assume independent bounded shots. The hybrid used 174 fewer CZs, three fewer active sites and greater conservative depth. Its measured peak mass was lower by 2.25 points, with the interval spanning both losses and gains. The comparison concerns these compiled implementations on one device and layout, where gate sequence, routing, depth and measurement behavior differ with active width.

### Complete Fourier distributions

Each hardware arm pools 3,072 shots from its two registered PUBs. Bold bin labels indicate the registered peak set.

| Four-bit bin | Ideal probability | Hybrid count (probability) | Coherent count (probability) |
| --- | ---: | ---: | ---: |
| **0** | 20.312% | 196 (6.380%) | 207 (6.738%) |
| 1 | 0.369% | 190 (6.185%) | 167 (5.436%) |
| 2 | 0.726% | 209 (6.803%) | 193 (6.283%) |
| **3** | 17.803% | 208 (6.771%) | 209 (6.803%) |
| 4 | 1.563% | 182 (5.924%) | 170 (5.534%) |
| 5 | 1.326% | 176 (5.729%) | 178 (5.794%) |
| **6** | 11.775% | 199 (6.478%) | 206 (6.706%) |
| 7 | 5.503% | 178 (5.794%) | 169 (5.501%) |
| 8 | 1.563% | 198 (6.445%) | 191 (6.217%) |
| 9 | 5.502% | 180 (5.859%) | 180 (5.859%) |
| **10** | 11.774% | 198 (6.445%) | 221 (7.194%) |
| 11 | 1.326% | 187 (6.087%) | 206 (6.706%) |
| 12 | 1.562% | 186 (6.055%) | 175 (5.697%) |
| **13** | 17.803% | 192 (6.250%) | 219 (7.129%) |
| 14 | 0.726% | 205 (6.673%) | 191 (6.217%) |
| 15 | 0.369% | 188 (6.120%) | 190 (6.185%) |

### Instrument controls

| Control | Exact outcomes | Exact rate |
| --- | ---: | ---: |
| Hybrid copy zero | 1,478 / 1,536 | 96.22% |
| Hybrid copy one | 1,408 / 1,536 | 91.67% |
| Coherent read zero | 1,468 / 1,536 | 95.57% |
| Coherent read one | 1,473 / 1,536 | 95.90% |

The controls describe the four elementary measurement and feedback paths. They leave the effects of errors accumulated through the full CZ sequences unresolved. The finite public period-five demonstration is separate from the registered elliptic-curve recovery studies. [Registered analysis](artifacts/analysis.json) · [Raw counts](artifacts/live/counts.json)

## Provider execution and accounting

IBM Fez job `dccd77ntgevs73f0lfl0` completed at 12:06 Singapore time on 9 December 2026. The calibration snapshot was taken at 11:29 that day. One guarded POST requested the 15-second limit and submitted all 12,288 frozen shots. The archived provider parameters matched the submitted payload and all eight circuit fingerprints. Scheduler timing was present for every PUB.

IBM recorded one execution chunk of 7.541 seconds and 3.409 seconds of circuit execution time. The finalized QPU charge was **6 seconds**, leaving **9 seconds** from the 15 confirmed before submission. These are separate provider timing and billing measures. [Finalized execution receipt](artifacts/live/execution.json) · [Scheduler trace](artifacts/live/scheduler-timing.json.gz)
