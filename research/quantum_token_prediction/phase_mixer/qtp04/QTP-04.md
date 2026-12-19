# QTP-04 · Does entanglement improve compass-token prediction?

**The experiment did not establish a reliable gain from RZZ.** Over 32 paired starts and three fresh confirmation panels, the full two-qubit circuit scored **85.94%**. Retraining with only the RZZ gate removed scored **85.18%**. The difference was **+0.76 percentage points** with a paired 95% interval of **−0.14 to +1.77**. The full circuit won 13 starts, tied 6 and lost 13. Its median paired gain was zero.

The matched classical sine mixer scored **85.80%**. The full circuit's lead was **+0.15 points** (−0.89 to +1.16). The data allow a modest benefit or a modest loss. They do not establish equivalence.

![Seed-averaged effects with crossed 95% intervals](QTP-04.png)

## The RZZ intervention

The frozen recurrent state contains two position coordinates and two recent-motion coordinates. Each model predicts east, north, south or west. The two-qubit circuit applies two RY rotations, two RZ rotations, one RZZ and two RX rotations. The six single-qubit angles each use four input weights and one bias. The sole two-qubit angle is a learned scalar shared across inputs.

* **Local refit**, the primary comparison, removes that scalar and retrains the 30 remaining coefficients from their original initial values. Both RZ rotations stay trainable. This tests the incremental value of allowing RZZ under the same training procedure.
* **Frozen deletion** sets the fitted RZZ angle to zero while keeping all 30 local coefficients fixed. This tests reliance on the fitted gate. It can also remove a local rotation that the model has learned to implement through RZZ.
* **Classical sine** uses the original QTP-03 4→3→4 sine and softmax network. Its 31 parameters match the full circuit. Removing the scalar RZZ leaves the local circuit with one fewer parameter.

## Fresh confirmation performance

Each panel contains 1,024 examples. The panels share the same 32 sets of fits. Percentages average the individual predictions across initializations without ensembling. Differences use unrounded rates.

| Predictor | Parameters | Panel A | Panel B | Panel C | Pooled | 95% interval |
|---|---:|---:|---:|---:|---:|---:|
| Full phase | 31 | 85.06% | 85.69% | 87.08% | 85.94% | 84.42–87.36% |
| Local refit | 30 | 84.39% | 84.93% | 86.22% | 85.18% | 83.70–86.62% |
| Classical sine | 31 | 85.15% | 85.48% | 86.76% | 85.80% | 84.70–86.87% |
| Frozen deletion | 30 retained | 82.37% | 82.65% | 84.10% | 83.04% | 79.21–85.92% |

### Paired differences

Positive values favor the first model. All differences and interval endpoints are in percentage points. Wins, ties and losses compare each seed's pooled correct count.

| First minus second | Mean | 95% seeds and roots | 95% seeds only | W / T / L |
|---|---:|---:|---:|---:|
| Full − local refit | +0.76 | −0.14 to +1.77 | −0.21 to +1.74 | 13 / 6 / 13 |
| Full − frozen deletion | +2.90 | +0.32 to +6.81 | −0.50 to +6.31 | 18 / 6 / 8 |
| Full − sine | +0.15 | −0.89 to +1.16 | −0.84 to +1.13 | 12 / 0 / 20 |
| Local refit − sine | −0.62 | −1.62 to +0.36 | −1.56 to +0.32 | 7 / 0 / 25 |
| Frozen deletion − sine | −2.76 | −6.51 to −0.07 | −6.09 to +0.58 | 9 / 0 / 23 |
| Local refit − frozen deletion | +2.14 | −0.23 to +5.66 | −0.99 to +5.27 | 18 / 4 / 10 |

The primary effect was positive on A (+0.67), B (+0.76) and C (+0.86). The prespecified decision also required the pooled lower endpoint to exceed zero. That condition failed. The full circuit beat sine on B and C and trailed on A. The local refit trailed sine on all three panels. Secondary intervals are individual and exploratory in interpretation.

### Disagreements

Margins are mean probability of the true direction minus probability of its strongest rival, restricted to cases with different top choices. Counts pool seed–example pairs and include instances where both choices were wrong.

| Pair | Disagreements | First correct | Second correct | Both wrong | First margin | Second margin |
|---|---:|---:|---:|---:|---:|---:|
| Full / local refit | 4,213 | 2,301 | 1,549 | 363 | +0.0030 | −0.0466 |
| Full / frozen deletion | 4,779 | 3,591 | 737 | 451 | +0.2550 | −0.1956 |
| Full / sine | 9,927 | 4,635 | 4,492 | 800 | −0.0179 | −0.0067 |
| Local refit / sine | 10,500 | 4,513 | 5,122 | 865 | −0.0337 | +0.0159 |

## Why frozen deletion looks stronger

**Exploratory analysis after inspecting the results.** Seeds 3012, 3024 and 3029 accounted for 2,563 of the 2,854 net correct predictions lost on frozen deletion (89.8%). The median seed lost only one correct choice in 3,072. For seed 3012 alone, deleting an angle of −3.062 radians lowered top-1 by 48.05 points.

RZZ(π) equals −i Z ⊗ Z, a product of local operations up to global phase. An angle near π can have a large local effect even when it generates little entanglement. Across all cases and fits, mean pure-state concurrence was 0.0218 on a scale from zero to one. For this circuit, concurrence equals the absolute product of the sines of both RY angles and the RZZ angle. Independent statevectors verified this expression and zero concurrence for the local controls.

Two diagnostics help interpret the result. Neither changes the primary test.

1. **Preserve the local part.** Round every fitted ZZ angle to the nearest multiple of π. Implement the corresponding product gate with two local RZ shifts and omit RZZ. This raises frozen-control top-1 from 83.04% to **85.55%**. The full circuit's remaining lead is **+0.40 points** (crossed interval +0.015 to +1.032, seeds-only interval −0.146 to +0.939). The sensitivity to interval choice and the post hoc design warrant caution.
2. **Remove readout correlation.** Replace the full joint distribution with the product of its own two exact marginals. Only 317 of 98,304 choices changed. Full minus this product was **−0.008 points** (−0.063 to +0.048). This diagnostic still uses the full model. It removes classical correlations too and cannot identify entanglement by itself.

The primary comparison includes the effect of one extra fitted scalar and changes to optimization. A large frozen-deletion effect alone cannot attribute the gain to entanglement.

## Design and validation

**Source and data.** The experiment used the actual QTP-03 branch at commit 9d20a13. The earlier independent reconstruction contributed no data or estimates. Training and dev retained the original 2,048 and 512 cases. All possible six-token roots had already appeared in QTP-02. For each of the 1,536 held-out roots, QTP-02 and QTP-03 had used three distinct seventh steps. We used the remaining step and two different eighth steps, then completed length-ten sequences. Siblings share the new seven-token prefix. No historical seven-token prefix or state was reused. All 3,072 states are distinct. The 18 teacher ties used the original index order. The panels test new continuations of held-out roots under this sampling rule.

**Fitting.** We reused seeds 3001–3032 for pairing. Full and sine received the same initial 31 values. Local refit took the first 30. We used full-batch regularized negative log likelihood and L-BFGS-B with the QTP-03 options. Of 96 local CPU fits, 94 converged. Phase seed 3029 and sine seed 3002 reached 200 iterations. Both remain in the results. No dev selection was applied.

**Uncertainty.** Each of 10,000 bootstrap draws sampled 32 paired starts with replacement and independently sampled 512 six-token roots per panel with replacement, preserving both descendants. All heads shared the draws. The same seed sample was used across panels. Reported endpoints are the 2.5th and 97.5th percentiles. The second interval is the paired Student t interval with 31 degrees of freedom, holding cases fixed. The 98,304 repeated evaluations per head are dependent. Inference conditions on the task, training data and optimization procedure.

**Reproducibility.** Two runs produced byte-identical fits, hit tables, summaries, archived-weight comparisons and prediction/bootstrap arrays. Rescoring the original QTP-03 weights instead of the local full and sine fits changed one full prediction, one frozen deletion and eight sine predictions. The primary estimate was +0.764 points (−0.141 to +1.770), with the same decision. All 27 tests passed, including eight new tests. Independent gate-level Qiskit checks covered 384 statevectors across all seeds and panels. The local probabilities also matched direct products of single-qubit probabilities across all fresh examples.

## CPU cost

Warm, single-example times in microseconds on an AMD EPYC 9V74 cloud host. Each row summarizes 9,216 randomly interleaved calls after 64 warmups, rotating through the 32 fits. Every call started from the ten-token prefix. Encoding includes scaling and the first affine map. Scoring covers all four candidates. Each component has its own median, so these columns need not sum to the total.

| Method | Recurrence | Encoding | Scoring | Argmax | Total p50 | Total p95 |
|---|---:|---:|---:|---:|---:|---:|
| Exact teacher | 2.48 | 0.00 | 0.43 | 0.35 | 3.30 | 4.61 |
| Classical sine | 2.45 | 4.09 | 11.61 | 0.46 | 18.74 | 36.75 |
| Full phase | 2.45 | 4.07 | 37.29 | 0.42 | 44.32 | 77.35 |
| Local refit | 2.45 | 4.07 | 37.28 | 0.42 | 44.32 | 75.53 |
| Frozen deletion | 2.45 | 4.10 | 37.25 | 0.43 | 44.33 | 77.05 |

The local arms use the same ideal statevector implementation with a fixed zero ZZ angle. Timings describe this implementation. The teacher computes all four scores, and each learned model produces the entire four-way distribution. **No decoding speedup.** There were zero shots, backend queries, submitted jobs and QPU seconds. Hardware noise was outside scope.

## Reproduction

| Milestone | Git commit |
|---|---|
| QTP-03 base | `9d20a13512fb98426ac525bee3def50916238619` |
| Frozen QTP-04 protocol and confirmation rows | `1eb65ae2fccecfd44d8502977364abfd3b1c2a01` |
| Fitted weights locked before confirmation | `24c708d5e12497d23544b5096656206c4d364974` |
| Prespecified analysis and results | `556b41777b89d9ade8e0a2ebec7b694b889e98ad` |
| Exploratory diagnostic plan | `8af4bb6f93b42665eba4e7127f4feabee74b7f46` |
| Diagnostics, timings, figure and tests | `48b4e3633166649ec68e4d4182e6ad8e42ac6ab3` |

From the phase_mixer directory in the package or at research/quantum_token_prediction/phase_mixer in the Git bundle, use a new Python 3.12 environment. The recorded run used 3.12.14 on Linux x86-64.

```sh
python -m pip install -r qtp04/requirements-cpu.txt
export OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 MKL_NUM_THREADS=1
python -m unittest -v test_qtp qtp03.test_qtp03 qtp04.test_qtp04
out=$(mktemp -d)
python -m qtp04.panels "$out/confirmation.csv"
cmp "$out/confirmation.csv" qtp04/confirmation.csv
python -m qtp04.train "$out"
python -m qtp04.analyze "$out"
python -m qtp04.diagnostic "$out"
python -m qtp04.costs "$out"
```

The qtp04/results directory contains fit records, per-seed counts, prediction and bootstrap arrays, both summaries, diagnostic outputs and timings. JSON rates are proportions. Multiply by 100 for percentage points. Compare fresh outputs within the same numerical environment. Platform-dependent optimizer stops and wall times can vary. The optional figure uses Matplotlib 3.10.8.
