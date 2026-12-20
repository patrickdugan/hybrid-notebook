# When should a Transformer read a suffix table?

**QTP-08 · CPU pretraining and single-stream decoding**

The best tested model trained a one-layer Transformer to correct a count-based prediction. It scored **1.8994 bits per byte and 37.77% next-token accuracy**, versus 2.3346 and 24.98% for the three-layer Transformer under the same training-time ceiling. Its median time per token was about half as long. A plain one-layer Transformer was faster still, with lower accuracy.

**Practical choice.** If a model is already trained, keep its weights and add a calibrated suffix table. In this experiment that approach captured 98.3% of the reduction in log loss from the three-layer baseline to the residual model. For a new training run, incorporating the table during training delivered a further 0.00724 bits per byte. When memory is tight, account for the table before choosing either method.

**Inference choice.** Precompute the parts of the first attention projection that depend only on token or position. In a separate timing experiment, this reduced the residual model's mean latency by 9.6% and 11.2% on the two books. It left every tested top-token decision unchanged. Skipping computation on confident table matches was less useful.

![Test loss across training checkpoints and warm latency with first-layer projection reuse](tradeoffs.png)

The left panel shows equally spaced checkpoint categories. The final checkpoint is set by time. The right panel comes from the separate projection study, with the same optimization available to the plain models.

## 1 · The primary experiment

One shared Transformer learned from Jane Austen's *Sense and Sensibility* and Maria Edgeworth's *The Parent's Assistant*. The first 70% of each file by byte was for training, the next 10% for calibration, the next 10% for development reporting and the last 10% for testing. The tokenizer learned 256 merges on training bytes, giving 512 possible tokens. Each split was tokenized independently. Blocks predict 64 consecutive next tokens with a fresh context. The final incomplete block and the first token of each split were excluded as targets. No held-out counts were added.

Each seed used the same sequence of sampled blocks across the four arms up to the respective stopping points. The Transformer had width 64, four heads, learned positions, tied input and output embeddings and pre-layer normalization. One layer has 70,464 neural parameters, three layers have 137,408. The plain baselines each added a temperature. The hybrids each added ten fitted coefficients plus the nonparametric table. The main hybrids were told which book's training index to use.

| Predictor | Dev bits/byte | Austen test | Edgeworth test | Mean test | Test top-1 |
|---|---:|---:|---:|---:|---:|
| Three layers | 2.39542 | 2.27586 | 2.39337 | 2.33462 | 24.98% |
| One layer | 2.31579 | 2.17898 | 2.31816 | 2.24857 | 27.29% |
| Table added after training | 1.97623 | 1.81762 | 1.99568 | 1.90665 | 37.37% |
| **Residual training with table** | **1.96997** | **1.81168** | **1.98715** | **1.89942** | **37.77%** |
| Temperature-calibrated table alone | 2.10637 | 1.96463 | 2.11481 | 2.03972 | 36.98% |

The test spans 31,872 and 46,016 targets, representing 67,182 and 93,421 scored bytes. Loss is the sum of negative log₂ next-token probabilities divided by the byte length of the actual targets. Top-1 is counted by token. Each book and each of three starts contributes equally. Lower loss is better.

### How large is the effect?

| Residual training compared with | Bits saved per byte | Paired 95% interval | Top-1 gain, pp | Paired 95% interval |
|---|---:|---:|---:|---:|
| Three layers, primary | 0.43520 | 0.41555 to 0.45697 | 12.79 | 12.11 to 13.52 |
| One layer | 0.34915 | 0.33816 to 0.35998 | 10.48 | 9.97 to 11.00 |
| Table added after training | 0.00724 | 0.00414 to 0.01059 | 0.41 | 0.23 to 0.58 |
| Calibrated table alone | 0.14030 | 0.13550 to 0.14479 | 0.79 | 0.63 to 0.96 |

**The predeclared joint criterion passed.** Savings against three layers exceeded 0.01 bits per byte, the lower interval exceeded zero, both book means were positive and both books had lower median warm latency. Per-seed improvements against three layers were 0.45832, 0.42593 and 0.42134 bits per byte. Against adding the table late, the corresponding improvements were 0.00538, 0.01053 and 0.00581. The latter contrast isolates a much smaller training effect. Its mean would fall below the primary 0.01 threshold.

Intervals use 10,000 paired bootstrap draws with shared seed resampling across methods and books. Within each book, each draw resamples adjacent groups of 16 blocks, retaining the last partial group. The two books had 32 and 45 groups. Recompute each ratio from sampled counts before averaging books. These intervals describe these texts and starts. Three starts give little information about initialization tails. Other contrasts are descriptive and have no multiplicity adjustment.

## 2 · Training the correction

A suffix table counts the tokens observed after each suffix of up to five tokens. Order zero has half-count smoothing. Each observed order combines empirical counts and the shorter-order distribution by Witten–Bell interpolation. The final distribution q has a 2% unigram floor.

1. For each training position in chronological order, query the table on the current prefix **before** inserting its target. Store that log prior for all later passes over the position. At inference, freeze the completed training index.
2. For residual training, use cross entropy on the neural logits s plus 0.55 ln q. The late model uses ordinary neural cross entropy and needs no training-prior matrix.
3. Freeze the network. From the deepest matching suffix form x using an intercept, normalized order, log count, log distinct count and the fraction count/(count + distinct). Fit the two linear functions a and b on 2,048 calibration targets from each book with a regularized Newton solver. Apply one full softmax to the resulting 512 scores.

**Final score**

    score(j) = a(x) s(j) + b(x) ln q(j)

The gradient of cross entropy is the predicted feature mean minus the observed feature. Its Hessian is the covariance of the two score features, multiplied by the outer product of x and regularized. This gives a ten-dimensional solve. Each hybrid converged in six or seven Newton updates.

**Ablations.** The raw residual rule with fixed 0.55 scored 1.93153 bits per byte and 37.20% top-1. Removing the prior from the trained residual model without refitting scored 2.83453 and 15.91%. The plain output of the late model scored 2.26387 and 27.12%. The count table alone before temperature calibration scored 2.14867 and 36.98%. It supplies most of the top-1 performance. Neural correction improves the probability distribution more substantially than it improves the winner.

### Training cost and early checkpoints

| Arm | Updates for seeds 8101 / 8102 / 8103 | Mean training positions | Table prep, s | Optimization, s | Calibration, s | Total CPU, s |
|---|---|---:|---:|---:|---:|---:|
| Three layers | 1219 / 1356 / 1358 | 1.342 M | 0 | 34.02 | 0.25 | 34.26 |
| One layer | 2835 / 2758 / 2835 | 2.877 M | 0 | 34.01 | 0.24 | 34.24 |
| Late | 2664 / 2644 / 2557 | 2.685 M | 2.39 | 31.62 | 0.52 | 34.53 |
| Residual | 2324 / 2338 / 2336 | 2.389 M | 5.22 | 28.80 | 0.59 | 34.60 |

Each fit had a 36 process-CPU-second ceiling on one thread, including a two-second calibration reserve. The clock stopped on whole minibatches. Three workers ran concurrently. Costs include table construction and computing each required prior, charged anew to each using fit. The CPU budget excludes common tokenizer setup, file I/O, framework startup, warmup, compilation, serialization and evaluation. An independent rebuild took 4.16 CPU seconds to train the vocabulary and 0.30 and 0.026 seconds to encode train and calibration respectively. The residual training prior alone used **1.05 GiB** of mapped float32 scores. A real late-only pipeline can omit that file.

| Supplementary replay | Late bits/byte | Residual bits/byte | Late CPU, s | Residual CPU, s |
|---|---:|---:|---:|---:|
| 250 updates | 1.97488 | 1.97112 | 6.26 | 9.20 |
| 1,000 updates | 1.93020 | 1.92323 | 16.22 | 19.00 |
| 2,000 updates | 1.91193 | 1.90402 | 29.68 | 31.86 |

At each residual stopping step, refitting the late readout at exactly that many updates yielded 1.90844. Residual saved 0.00903 bits per byte (95% interval 0.00631 to 0.01189). At 250 updates, either hybrid already beat both time-capped plain baselines. Checkpoint timings came from a separate replay, including a fresh calibration at each checkpoint. CPU speed varied across runs. These samples do not establish the minimum training time to a given quality.

### Additional controls

Adding the same head to the fully trained plain one- and three-layer models gave 1.90433 and 1.90517 bits per byte. These extra fits had preparation and calibration beyond the original training budget. This is evidence that access to a strong prior explains most of the improvement over the deep baseline.

For an exploratory test without book identity, we kept the late model's weights and combined both training indexes, resetting context at each book boundary. The recalibrated pooled model scored **1.90250 bits per byte and 37.36% top-1**. Its advantage over separate book tables was 0.00415 bits per byte (95% interval −0.00011 to 0.00852). The pooled table alone scored 2.02656. This experiment supports using a shared table on these two works. It says little about transfer to a new genre or an unseen author.

## 3 · What speeds up inference?

The primary timing run used seed 8101, one CPU thread, batch size one, four warmup blocks and the same 64 randomly selected test blocks per book per method. Methods were interleaved by block. Each timed step includes the neural embedding and KV-cache update where used, suffix matching, score computation, calibration, the full 512-way softmax and argmax. Prefix IDs were already in memory. Text tokenization, model loading, index construction and optional compilation were measured separately or excluded. The workload was teacher-forced next-token prediction. It did not time an interactive service or free-running generation.

| Method | Austen median / p95, µs | Edgeworth median / p95, µs |
|---|---:|---:|
| Three layers | 275.6 / 427.6 | 264.7 / 410.6 |
| One layer | 129.2 / 213.1 | 115.7 / 204.7 |
| Late | 142.8 / 229.1 | 131.9 / 222.3 |
| Residual, uncached | 144.4 / 222.3 | 133.0 / 215.6 |
| Residual, compiled | 142.1 / 221.9 | 131.0 / 213.6 |
| Confidence shortcut | 144.4 / 235.4 | 133.3 / 211.5 |
| Table alone | 19.0 / 38.3 | 17.1 / 36.6 |

Ratios of mean latency for three layers divided by residual were **1.97×** (95% interval 1.92–2.01) and **1.99×** (1.87–2.08). Relative to one plain layer the hybrid took 9% and 10% longer on average. The speed advantage over three layers comes largely from doing less neural computation. The complete candidate vocabulary is still scored. The result supplies no evidence for sublinear vocabulary search.

**Compiled rows.** Every populated suffix has all its shorter suffixes. The deepest matching key therefore identifies the complete interpolation chain. Store the network scale and the 512 log-prior contributions for the 4,096 most frequent training contexts per book. A miss evaluates the normal table exactly. Hit rates in the timed sample were 23.0% and 21.1%. Mean standalone lookup and fusion time fell from 10.38 to 7.72 µs and from 8.18 to 6.35 µs. Full-stream effects varied. Compiled and uncached predictions agreed bit for bit on the timing blocks.

**Space and startup.** The training indexes held 395,015 and 529,890 rows. Building them from IDs took 0.73 and 1.14 seconds in the primary timing run. Observed resident-memory increases in a separate Linux process were about 30.2 and 39.3 MiB, excluding the model and token arrays. Allocator state affects these deltas. Each compiled head added an 8.02 MiB payload and took 0.12 and 0.08 seconds to construct. One plain layer's neural weights occupy only about 0.27 MiB. The hybrid has a substantial memory cost.

### An inference optimization without skipping tokens

This exploratory implementation exploits additive learned positions in the first pre-normalized block. Let e be a token embedding, p a position embedding, C subtract the feature mean, and W and d be the joint query, key and value projection and bias. Let γ and β be the layer-normalization parameters.

    A(e) = W [γ ⊙ C(e)]
    B(p) = W [γ ⊙ C(p)]
    r(e,p) = 1 / √(variance(e + p) + ε)
    QKV(e,p) = W β + d + r(e,p) [A(e) + B(p)]

Precompute the two vector tables, one shift and one scalar per position-token pair. The runtime combines two rows and one scalar instead of performing the first normalization and matrix multiplication every step. These values depend on frozen weights. The shortcut applies to the first block because later blocks already mix earlier tokens. It does not directly apply to every architecture or to changing training weights.

| Residual model | Standard mean | Same code path, direct projection | Reuse mean | Standard / reuse, paired 95% interval |
|---|---:|---:|---:|---:|
| Austen | 148.89 µs | 146.82 µs | 134.55 µs | 1.107× (1.067–1.146) |
| Edgeworth | 148.96 µs | 146.03 µs | 132.33 µs | 1.126× (1.095–1.162) |

The direct-projection control uses the same hand-written remainder of the forward pass. Its ratios versus reuse were 1.091× and 1.104×. With reuse enabled on both the three-layer and residual models, the ratios were 2.06× and 2.08×. A plain one-layer model with reuse remained faster at 118.58 and 114.19 µs. Per model the extra payload was **574,208 bytes**. Setup for the residual model took about 16 ms, equivalent to approximately 1,000–1,100 tokens of measured savings.

A separate interleaved run used three warmup blocks and 64 measured blocks per book. Paired timing intervals for both studies resample the measured blocks 5,000 times. They quantify within-run variation on one AMD EPYC 9V74 virtual CPU environment. Timing can change with CPU load, runtime fusion, batching and model size. Comparing batched standard and factorized residual inference on all **233,664** test positions across the three seeds gave zero top-1 changes and a maximum absolute probability difference of 1.44 × 10⁻⁶ or less. Incremental inference also matched the reference winners on all timed blocks.

**Repeat timing.** Rebuilding the study and repeating the benchmark on the same host gave three-layer to residual mean latency ratios of 2.14× and 1.88×. For the first-projection cache, the standard to reuse ratios were 1.086× (0.920–1.221) on Austen and 1.123× (1.043–1.209) on Edgeworth. Mean latency again fell on both books, although the repeat interval for Austen included no gain. The second measurements are in `results/recheck`.

### A shortcut to leave disabled

The exploratory confidence gate used the calibrated table alone on confident compiled hits, retaining the first-layer KV update for later positions. Calibration chose thresholds 0.35, 0.40 and 0.35, under a 0.005 bits-per-byte calibration loss allowance. It skipped an average 5.73% of positions and raised test loss by 0.00471 bits per byte (95% interval 0.00412 to 0.00529). The top-1 difference was −0.0006 percentage points. Neither book showed a conclusive mean latency gain. It also required an extra 8.03 MiB per book, about 0.24 CPU seconds to calibrate the table temperature and another 0.62–1.40 seconds per seed to evaluate thresholds. The conservative deployment choice is to keep the full residual calculation.

## 4 · What to take forward

For an existing small model, start with a shared count index and a calibrated late readout. A fresh training run with ample prior storage can take the additional residual-training gain. For this CPU architecture, use the first-projection cache for sustained streams. A table alone is a useful choice when top-1 and low latency dominate probability quality.

The primary result covers two in-domain English literary texts, a tiny vocabulary and a short context. These CPU ceilings favored the smaller backbone in updates. Accuracy and timing comparisons do not match total memory, FLOPs or inference quality. They do not establish a general speedup for larger language models or a claim of algorithmic priority.

**Reproducibility.** Code, frozen plan, data, weights and primary measurements are pinned to local Git commit `14aa65ad40df2d5c0397248f601df59982423fef`, under `research/quantum_token_prediction/qtp08`. The README describes the supplied CLI, individual measurements and replay. The fixed-step replay matched all 12 parameter sets, calibration coefficients and optimizer traces. A clean rebuild of vocabulary and priors reproduced the full development and test summary byte for byte. The CPU experiment used public literary text only. No QPU connection, hardware shots or external model was used.
