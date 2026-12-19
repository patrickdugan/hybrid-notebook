# QTP-02 · Can phases improve a four-token prediction?

**Ideal simulation · 1,024 confirmation prefixes · zero QPU seconds spent**

The dev-selected two-qubit circuit got **911 right**, 27 more than the equally sized classical mixer. Removing the phase block cost 181 correct answers with the other angles held fixed, or 65 after retraining. The phase effect held across all eight starts. The lead over the classical mixer held in just **three of eight** matched starts.

**No decoding speedup.** The teacher already scores all four tokens. Both classical heads compute all four logits. The circuit receives only the recurrent state, but the simulator forms all four probabilities and a sampled readout compares four counts. The exact integer rule took 10.5 µs per prefix at the median and was correct by construction. The phase simulation took 115.2 µs before sampling.

## What was frozen

This narrows [QTP-01 at d5f5f7d](https://github.com/patrickdugan/hybrid-notebook/tree/d5f5f7d4d39b508b0c85f8d3c3fd98caee7f8cab/research/quantum_token_prediction) to a non-cryptographic synthetic compass task. Each prefix starts at zero. Each unit step updates position (x,y) and momentum (u,v). Halve each momentum component toward zero, then add 64 times the incoming step. Given these four integers, forecast motion with a pull toward the origin.

```text
(a,b) = (u,v) − (x² + y²) × (x,y)
scores[east, north, south, west] = [a, b, −b, −a]
```

The first maximum wins, including on ties. For example, EENESENNEE ends at (6,2,101,22), so (a,b) = (−139,−58) and the next token is west. Inputs to all learned heads are (x/4, y/4, u/128, v/128). The label, teacher scores, gap and prefix are excluded from their features. All 4,096 states and six-token roots are distinct. The three main splits use ten steps. A separate 14-step split tests longer prefixes. There is no native language model or transfer claim.

The phase head learns six affine angles and a scalar ZZ angle. From |00⟩ it applies two RY gates, two RZ gates, one RZZ and two RX gates. The result has four logical gate layers, with token index 2q1 + q0. The **removed** control deletes both RZ gates and RZZ with all other angles frozen. **Refit** retrains the remaining RY and RX encoders. The classical mixer is a 4→3→4 tanh network. The cheap learned scorer is affine. Each classical head ends in softmax.

## Ideal top-1

All percentages use the same rows within a column. Dev top-1 selected each fit, with lower dev cross-entropy breaking ties. The held-angle deletion inherits the phase fit.

| Head | Parameters | Seed | Train, 2,048 | Dev, 512 | Confirmation, 1,024 | 95% interval | Long, 512 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Phase | 31 | 23 | 89.70% | 91.02% | **88.96%** (911) | 87.01–90.92% | 87.30% |
| Classical mixer | 31 | 53 | 85.99% | 88.09% | 86.33% (884) | 84.18–88.38% | 85.55% |
| Cheap affine | 20 | 41 | 82.52% | 82.23% | 83.20% (852) | 80.86–85.45% | 81.64% |
| No phase, refit | 20 | 79 | 80.81% | 79.49% | 82.62% (846) | 80.27–84.87% | 78.71% |
| No phase, removed | 20 retained | 23 | 71.78% | 72.07% | 71.29% (730) | 68.55–74.02% | 67.38% |
| Exact integer rule | 0 | — | 100% | 100% | 100% (1,024) | fixed by definition | 100% |

The predeclared test required positive lower endpoints against the mixer, cheap head and refit. All three cleared it. Intervals use 10,000 paired bootstrap draws of confirmation rows, conditional on this task and these fitted weights. They are individual two-sided percentile intervals. They exclude uncertainty from training, task design and hardware.

### When the predictions differ

Each row uses only that pair's disagreements for margins and win counts. The accuracy difference and its interval use **all** 1,024 cases. A signed margin is p(correct) minus the largest competing probability. Positive favors the correct answer. The top-two gap is unsigned. Each pair of means lists phase first, then the comparator. The teacher gap uses integer score units.

| Comparator | Phase lead, percentage points (95%) | Disagree | Phase wins / other wins / both wrong | Signed margins | Top-two gaps | Teacher gap |
|---|---:|---:|---:|---:|---:|---:|
| Classical mixer | +2.64 [0.78, 4.49] | 105 | 62 / 35 / 8 | +0.027 / −0.109 | 0.122 / 0.349 | 18.08 |
| Cheap affine | +5.76 [3.52, 8.11] | 151 | 100 / 41 / 10 | +0.051 / −0.066 | 0.135 / 0.187 | 19.30 |
| No phase, refit | +6.35 [4.20, 8.59] | 149 | 100 / 35 / 14 | +0.070 / −0.055 | 0.160 / 0.143 | 23.26 |
| No phase, removed | +17.68 [14.94, 20.41] | 243 | 205 / 24 / 14 | +0.390 / −0.058 | 0.424 / 0.080 | 31.28 |

The lead over the classical mixer came from clear teacher decisions. At gaps above eight, phase scored 841/906 and the mixer 813/906. Both got 70/114 at gaps one through eight. On the four ties, phase got zero and the mixer one.

**Initialization matters.** The phase head ranged from 855 to 918 correct. Its eight-start mean was 86.34%, against 86.23% for the classical mixer. Only seeds 23, 41 and 53 beat the corresponding classical run. Seed 67 of the classical mixer hit the 200-iteration limit and was retained. The other 31 runs converged. Dev selection worked here, but the 2.64-point lead should not be generalized across initializations. The two ablations remove 11 parameters along with the phase gates, so their losses alone cannot isolate a quantum advantage.

## Cost from prefix to choice

Warm, single-prefix Python timings in **µs** on Windows 11, AMD64 Family 26 Model 36, Python 3.12.10, one BLAS thread. Each head had 64 warmups and 3,072 calls, interleaved in random order across three passes. The first five timing columns are stage medians. Total percentiles are measured directly, so the medians need not add. Tail times are sensitive to host load.

| Head | Prefix | Encode | Score | Draw | Argmax | Total p50 / p95 | Correct calls p50 / p95 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Exact integer rule | 6.3 | 0 | 2.0 | 0 | 2.2 | 10.5 / 22.9 | 10.5 / 22.9 |
| Cheap affine | 6.15 | 3.4 | 24.3 | 0 | 1.1 | 35.7 / 162.4 | 35.7 / 167.0 |
| Classical mixer | 6.2 | 3.4 | 35.4 | 0 | 1.1 | 46.4 / 211.4 | 46.15 / 213.3 |
| Phase, exact | 6.1 | 10.3 | 95.9 | 0 | 1.3 | 115.2 / 522.8 | 115.4 / 497.5 |
| No phase, refit | 6.1 | 9.8 | 76.9 | 0 | 1.2 | 95.2 / 354.9 | 95.4 / 347.2 |
| No phase, removed | 6.1 | 9.8 | 77.2 | 0 | 1.2 | 95.7 / 466.3 | 95.6 / 474.4 |
| Phase, 512 simulated shots | 6.1 | 10.35 | 95.65 | 5.4 | 1.3 | 120.45 / 631.1 | 121.0 / 640.7 |
| Refit, 512 simulated shots | 6.1 | 9.8 | 77.1 | 4.9 | 1.2 | 101.2 / 509.1 | 101.5 / 509.2 |
| Removed, 512 simulated shots | 6.1 | 9.8 | 76.6 | 5.0 | 1.2 | 100.2 / 442.9 | 100.2 / 399.6 |

Encoding covers scaling and, for the circuits, angle generation. Scoring covers all classical layers or the full statevector including state preparation, gates and Born probabilities. A draw samples a multinomial histogram on CPU. Exact paths take zero shots. Each method makes one decision, with no verification, retries, fallback, scratch uncomputation or candidate search. Correct-only times describe successful calls. There is no guaranteed time to a correct prediction for an approximate head.

One-time optimizer costs over eight starts were 6.595 s for phase, 2.832 s for the mixer, 0.625 s for affine and 2.623 s for refit. Spread over 1,024 predictions these add 6.44, 2.77, 0.61 and 2.56 ms per case respectively. Deletion reused the phase fit. Training times exclude imports, fixture generation and evaluation.

### Shot sensitivity

At 512 shots per input, one confirmation pass requires 524,288 simulated shots per circuit family. Across 256 repetitions, mean top-1 was 89.10% for phase, 82.74% for refit and 73.03% for deletion. The central 95% ranges were 88.48–89.65%, 82.03–83.50% and 72.17–73.99%. Sampling changed the phase winner on 1.96% of rows on average. These ranges cover shot noise on fixed ideal probabilities only.

## Hardware decision · stopped at simulation

Both no-phase comparisons had the same positive direction on dev and confirmation, confirmation intervals above zero and 8/8 positive seed pairs. The first 16 disagreements with deletion were selected in frozen order for a conditional probe. This subset cannot estimate overall accuracy.

| Live Open Plan check | Receipt |
|---|---|
| Queried | 2026-12-19 23:08:00 UTC |
| Backend and mapping | `ibm_kingston`, q0 → 49 → c0, q1 → 50 → c1 |
| Prepared locally | 16 phase + 16 deletion + 4 basis checks (00, 01, 10, 11), 512 each, 18,432 planned shots |
| Compiled depth including readout | Phase 18 with 2 CZ, deletion 6 with 0 CZ, checks 1–2 with 0 CZ |
| Classical compilation | 0.651 s for all 36. Maximum probability change from compilation 1.34 × 10⁻¹⁵ or less |
| Free balance fields | 595 of 600 seconds consumed, 5 remaining. Separately 9.436153 of 10 RU consumed, 0.563847 RU remaining |
| Effective limit | 4.0 s using 80% of the smaller balance and a hard 30 s total ceiling |
| Estimate | 6.692 s assuming a single sub-job. Verified total upper estimate unavailable |
| Actual | No submission or paid fallback. Job IDs empty. 0 physical shots, 0 QPU s spent. Provider usage measurement and hardware uncertainty unavailable |

The two reported balance fields disagree. At IBM's [standard QPU conversion](https://quantum.cloud.ibm.com/docs/en/ibm-quantum-platform/plans-overview), the RU field implies 33.83 s. We used the lower figure for admission. The live target supplied a 250 µs repetition delay and a 2.212 µs reset estimate. Delay alone contributes 4.608 s. Adding the per-circuit durations and approximately two seconds of overhead gives the [local workload estimate](https://quantum.cloud.ibm.com/docs/en/ibm-quantum-compute/estimate-job-run-time). IBM limits dry runs to other plans and [warns of cancellation latency](https://quantum.cloud.ibm.com/docs/en/ibm-quantum-compute/max-execution-time). Neither the estimate nor a configured timeout establishes the required upper bound.

The selected pair minimized twice the CZ error plus both readout errors among eligible edges. On those 16 cases, mean ideal probability of the correct token was 0.6501 with phases and 0.3280 after deletion. The expected contrast was +0.3221 with a simulated shot-only 95% range of +0.3079 to +0.3362 from 10,000 draws. Hardware survival remains untested.

## Reproduction

* Frozen protocol and fixture commit `2275c817a67011e181127d858f220de8117a904d`
* Code and evidence commit `8567215080caadc60aff53f26a1d5037f9a9705c`
* Fixture SHA-256 `544d8b1c9485351bde2c329983991103b18f5df698feecff7444d68743e62f64`

In `research/quantum_token_prediction/phase_mixer`, use the pinned dependencies in `requirements.txt` and run the following offline checks and replication.

```sh
python -m unittest -v test_qtp
python ideal.py replay
python costs.py replay
```

Two complete training runs on this machine produced byte-identical `fits.json` and `ideal.json`. The tests check all 3,072 confirmation distributions against Qiskit, reconstruct every compiled circuit and verify the stopping criteria. The saved `results/` folder contains fits, ideal counts and margins, shot intervals, component timings, training times and the full `probe.json` receipt. Each compiled instruction lists its gate, physical wires, parameters and classical bits. The optional `probe.py` uses live Open Plan metadata for local compilation only. The receipt is historical and confers no future spending authorization.
