# QTP-03 · Does the phase advantage survive new starts and fresh data?

**The full replication criterion failed.** Across 32 paired initializations, the phase circuit averaged **87.93%** top-1 and the parameter-matched sine mixer averaged **87.49%**. The phase lead was **+0.44 percentage points** with a 95% interval of **−0.48 to +1.37**. Each model won 16 pairs. The data leave both a small classical lead and a small phase lead plausible.

Phase beat the original tanh mixer by **+1.08 points** and its retrained no-phase control by **+5.51 points**. The evidence supports a benefit from phases within this circuit family. It does not establish an advantage over both matched classical alternatives.

![Paired seed differences against sine and tanh, with mean and 95% interval](QTP-03.png)

## Seed-averaged effects

Accuracy is the mean of 32 individual top-1 rates on the same 3,072 cases. Positive differences favor phase. Intervals and differences are in percentage points. Wins and losses compare pooled accuracy within seed. There were no ties.

| Comparator | Parameters | Top-1 | Phase minus comparator | 95% interval, seeds and roots | 95% interval, seeds only | Phase wins / losses |
|---|---:|---:|---:|---:|---:|---:|
| Classical sine | 31 | 87.49% | +0.44 | −0.48 to +1.37 | −0.46 to +1.34 | 16 / 16 |
| Classical tanh | 31 | 86.85% | +1.08 | +0.17 to +2.00 | +0.20 to +1.96 | 26 / 6 |
| Cheap affine | 20 | 83.33% | +4.60 | +3.50 to +5.75 | +3.70 to +5.50 | 32 / 0 |
| No phase, refit | 20 | 82.42% | +5.51 | +4.34 to +6.72 | +4.61 to +6.41 | 32 / 0 |
| No phase, deletion | 20 retained | 80.14% | +7.79 | +5.44 to +10.39 | +5.22 to +10.36 | 32 / 0 |

The predeclared rule required a positive mean on every split and a pooled lower 95% endpoint above zero for each comparison against sine, tanh and the no-phase refit. Only the pooled sine interval failed. Individual intervals describe each comparison separately.

### Fresh confirmation splits

Each split has 1,024 examples. Accuracy columns average all 32 starts. Extra decimal places distinguish the nearly tied results on B, where phase earned just one more correct prediction than sine over 32,768 evaluations.

| Split | Phase | Sine | Tanh | Phase − sine, points | Phase − tanh, points |
|---|---:|---:|---:|---:|---:|
| A | 87.012% | 86.520% | 85.742% | +0.491 | +1.270 |
| B | 88.379% | 88.376% | 87.534% | +0.003 | +0.845 |
| C | 88.403% | 87.582% | 87.268% | +0.821 | +1.135 |

**Why selection matters.** The phase model ranged from 83.76% to 91.31% across starts. Sine ranged from 85.42% to 88.05%. Applying QTP-02's dev selection rule to these 32 starts gave 90.92% for phase (3019), 87.34% for sine (3030) and 87.24% for tanh (3015). That +3.58-point selected phase lead over sine answers a different question from the +0.44-point average. The median paired difference against sine was −0.016 points.

## Design and uncertainty

* **Task.** Predict east, north, south or west from four frozen integers representing position and recent motion. The synthetic compass teacher scores all four directions. The learned heads receive scaled state alone. This experiment uses no cryptographic fixtures and makes no decoding speedup claim.
* **Freshness.** QTP-02 exhausted all six-token roots. We kept its 2,048 training and 512 dev examples unchanged. We randomly assigned the 1,536 held-out roots to three disjoint groups of 512, then drew two new length-ten continuations per root. Every seven-token prefix and recurrent state is unique across the fresh data and absent from QTP-02. The same new cases were used for every model and seed. Conclusions are conditional on this training set and sampling design.
* **Matched models.** The two-qubit circuit uses six learned affine angles and one ZZ angle. The classical heads each learn three projections, a sine or tanh activation and a four-logit softmax readout. Each has 31 trainable scalars including biases. The sine projections learn frequencies and offsets. Both no-phase controls remove the two RZ gates and RZZ, reducing capacity by 11 parameters. Deletion keeps the fitted RY and RX weights. Refit trains those weights from scratch.
* **Fitting.** All three full heads started from the same vector for each seed from 3001 through 3032. We applied the QTP-02 loss, regularization and optimizer to all five trainable heads. Of 160 fits, 155 converged and five reached 200 iterations. The latter were phase seeds 3002 and 3029 and tanh seeds 3023, 3024 and 3025. All five remain in the estimates.
* **Inference.** The primary interval uses 10,000 crossed bootstrap draws. Each draw resamples 32 paired seeds and, independently, 512 roots within each split. The two descendants stay together. All heads share the draws, and all splits share the seed draw. The second interval is a paired Student t interval over 32 seed differences holding cases fixed. The repeated predictions do not supply 98,304 independent observations.
* **Execution.** Exact CPU statevectors and classical probabilities, one BLAS thread. No simulated shots, backend query or QPU usage in QTP-03. No claim about hardware noise.

## Reproduction

| Local Git pin | Commit |
|---|---|
| QTP-02 base | `910e5b464931c56799ab3f9f023da0447e95a729` |
| Frozen protocol, seeds and confirmation rows | `23bc7af14b5646acacdec3a8195a1fd551d5549c` |
| QTP-03 code, fitted weights and results | `6237ad687835a02141f50eb28504a6692c01ea80` |

Run from `research/quantum_token_prediction/phase_mixer` using Python 3.12.10 and the versions in `requirements.txt`. The optional chart uses Matplotlib 3.11.2.

```sh
python -m qtp03.train replay03
python -m qtp03.analyze replay03
python -m unittest -v qtp03.test_qtp03 test_qtp
```

Two CPU runs reproduced all three result files byte for byte. All 19 tests passed. Under `qtp03/`, the protocol and confirmation CSV document the frozen input. The `results/` directory holds all fitted weights and optimizer stops in `fits.jsonl`, correct counts for every seed and head in `hits.csv`, and effects, intervals and split details in `summary.json`. The latter stores proportions. Multiply by 100 for percentage points.
