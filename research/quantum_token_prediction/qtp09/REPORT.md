# How much of a token decoder fits in a suffix table?

**QTP-09 · Frozen lookup across six unseen books**

**Keep the existing Transformer if probability quality matters.** With the same full table, adding its logits saved **0.08862 bits per byte** versus the better suffix-only calibration (paired 95% interval 0.06059–0.10810). Top-1 rose from 27.30% to 28.03%. The combined decoder took **137.75 µs** per token versus **9.82 µs** for the table alone. For a latency-sensitive application, that small top-1 improvement is expensive.

**The full table fits in 17.76 MiB.** Packing preserved all counts and reproduced the original lookup at every one of 636,736 held-out positions. A 5.43 MiB hybrid index came within 0.00191 bits per byte of full. Treat this smaller option as exploratory. The original statistical rule selected the full packed table.

![Held-out log loss versus serving memory and end-to-end latency](tradeoffs.png)

## 1 · What the Transformer adds

The count table predicts the next token from the last zero to five tokens of the current block. The late hybrid adds an already trained one-layer Transformer's scores to the table's log probabilities. Two context-dependent weights control their contributions. The table, network weights and hybrid calibration all stayed frozen across the six books.

| Predictor | Index MiB | Bits/byte | Top-1 | Mean µs/token | Median / p95 µs |
|---|---:|---:|---:|---:|---:|
| Same late network alone | 0 | 2.70800 | 21.06% | 143.79 | 115.20 / 232.55 |
| Suffix only, conditional calibration | 17.76 | 2.53938 | 27.30% | 9.90 | 8.70 / 12.19 |
| Suffix only, single temperature | 17.76 | 2.52335 | 27.30% | 9.82 | 8.76 / 12.20 |
| Suffix only, single temperature | 2.73 | **2.50092** | 26.68% | 9.73 | 8.13 / 11.27 |
| Late hybrid | 5.43 | 2.43665 | 27.85% | 142.54 | 116.96 / 233.24 |
| **Late hybrid** | **17.76** | **2.43473** | **28.03%** | **137.75** | **117.18 / 228.81** |
| Previously trained residual model | 17.76 | 2.43097 | 27.64% | 143.32 | 117.82 / 239.92 |

**Primary test passed.** The prespecified comparison used a five-coefficient suffix-only temperature conditioned on the same count features as the hybrid. The hybrid saved 0.10465 bits per byte (0.09803–0.11100) and gained 0.73 percentage points of top-1 (0.59–0.86). All six books improved. The rule required a mean above 0.01, a positive lower endpoint and improvement on at least four books.

The original single temperature was stronger on these new books. It scales all logits equally and preserves the winning token. The full uncalibrated suffix table scored 2.71692 bits per byte. Calibration alone materially changed its loss. Even against the lowest-loss suffix-only configuration observed in the sweep, the full hybrid saved 0.06619 bits per byte. That comparison is exploratory because it selects the baseline size after seeing the scores.

The same network alone gives a second perspective. Adding the full frozen index saved **0.27326 bits per byte** (0.23122–0.31752) and gained 6.98 percentage points. The earlier residual-training checkpoint led late fusion by just 0.00377 bits per byte (−0.00434 to 0.01128), while late fusion led top-1 by 0.39 points. Its old residual readout had been calibrated with separate source tables, so this pooled comparison is secondary. **No new neural training was needed.**

### Results by book

Each cell after the target count is in bits per scored byte. The two suffix-only columns use the fixed single temperature. One author, Jane Austen, appeared in training through a different work.

| Whole unseen book | Targets | Network | Suffix 2.73 MiB | Suffix full | Hybrid 5.43 MiB | Hybrid full |
|---|---:|---:|---:|---:|---:|---:|
| Austen, *Persuasion* | 220,224 | 2.31868 | 2.06466 | 2.08174 | 1.96444 | 1.96338 |
| Blake, *Poems* | 20,480 | 3.32831 | 3.08404 | 3.11119 | 3.09149 | 3.08692 |
| Bryant, *Stories to Tell to Children* | 123,456 | 2.51364 | 2.35688 | 2.38385 | 2.28064 | 2.27883 |
| Burgess, *The Adventures of Buster Bear* | 42,240 | 2.63814 | 2.49736 | 2.52784 | 2.43128 | 2.43009 |
| Carroll, *Alice's Adventures in Wonderland* | 72,256 | 2.75653 | 2.51662 | 2.53032 | 2.44070 | 2.44058 |
| Chesterton, *The Man Who Was Thursday* | 158,080 | 2.69267 | 2.48596 | 2.50517 | 2.41133 | 2.40858 |

The hybrid beat the same full table on all six books. The best pruned suffix-only setting narrowly beat the full hybrid on Blake by 0.00288 bits per byte. Equal book weighting gives poetry as much influence as *Persuasion*. Pooling all 1,303,036 scored bytes instead gives 2.54667 for the network, 2.35239 for the full single-temperature table and 2.24919 for the full hybrid.

## 2 · RAM and latency sweep

For each threshold keep every suffix observed at least that many times in the two training streams and retain all of its continuation counts. A longer retained key always has all its shorter suffixes. On a miss, use the deepest surviving suffix and its interpolation chain. The special unigram arm retains only the root. All rows below use fixed QTP-08 fusion weights and the same single suffix temperature. No size-specific tuning entered these plotted curves.

| Minimum occurrences | Contexts | Index MiB | Suffix bits/byte | Hybrid bits/byte | Suffix µs | Hybrid µs |
|---|---:|---:|---:|---:|---:|---:|
| Unigrams only | 1 | 0.004 | 3.78751 | 3.06610 | 7.36 | 139.71 |
| 256 | 641 | 0.168 | 2.78997 | 2.67680 | 8.19 | 141.17 |
| 64 | 3,236 | 0.434 | 2.62567 | 2.57165 | 8.29 | 140.23 |
| 16 | 14,731 | 1.059 | 2.52870 | 2.48940 | 8.50 | 140.34 |
| 8 | 31,492 | 1.652 | 2.50700 | 2.46198 | 8.61 | 134.63 |
| 4 | 71,566 | 2.734 | 2.50092 | 2.44537 | 9.73 | 143.82 |
| 2 | 194,455 | 5.426 | 2.50621 | 2.43665 | 9.33 | 142.54 |
| 1, all contexts | 841,142 | 17.758 | 2.52335 | 2.43473 | 9.82 | 137.75 |

**Lossless storage.** QTP-08's 69.5 MiB was an increase in process RSS for two separate indexes. The equivalent pooled mutable index here added about 64.2 MiB in the build process, with allocator-dependent variation. The packed reader uses 16 bytes per context, a sentinel, a 32-byte header and four bytes per continuation. The full index has 1,290,389 continuations, occupies 18,619,876 bytes on disk and had 18,620,416 resident mapped bytes. Its log probabilities and context statistics matched the uncompressed implementation bit for bit on all held-out inputs. No compiled hot-row cache was used. Building the original counts took 2.14 CPU seconds and packing the full index another 0.35 seconds.

**What pruning costs.** The 5.43 MiB option lost 0.00191 bits per byte on average and at most 0.00457 on an individual book. Its ordinary paired interval was 0.00064–0.00355. The predeclared simultaneous upper band gave 0.13333, above the 0.01 tolerance. That band adds the same absolute allowance to every size. Large variability in the unigram control dominates it. A post hoc Bonferroni bound using each size's own variation gave 0.00345 at 5.43 MiB and 0.01622 at 2.73 MiB. The smaller hybrid is promising but did not pass the original screen. The packed full result needs no approximation.

![Every index size against total resident process memory and latency](overview.png)

**What RAM means here.** The first chart adds measured resident index pages to the weights, KV cache and calibration payload, about 0.30 MiB of model state for the hybrid. The second uses separate Linux processes after one model and its mapped index have warmed up. The Python/PyTorch test harness itself is substantial. Observed process RSS was 234.35 MiB for the 2.73 MiB suffix-only reader, 251.74 MiB for the 5.43 MiB hybrid and 264.13 MiB for the full hybrid. These process figures include libraries, allocator state and temporary buffers. The builder runs separately.

**What latency includes.** On one pinned AMD EPYC 9V74 virtual CPU, we interleaved all paths in five rounds of four random blocks per book after warmup, 7,680 tokens per case, using checkpoint 8101. Timings include embedding, attention and KV writes when applicable, online index lookup, interpolation, calibration, scoring and normalization over all 512 candidates and argmax. We added measured median whole-text BPE time per token for each book (mean 0.57 µs). File access, cold model loading, table building and compilation are excluded. The original pooled mutable table took 26.96 µs per token by itself and 166.04 µs with the network. The equivalent packed hybrid was 1.21× faster. The full hybrid took 14.03× the single-temperature table's mean latency (paired round interval 13.73–14.41). Small timing differences between hybrid sizes are noisy. We measured teacher-forced inference and computed every logit.

## 3 · Projection reuse and sampling

Projection reuse is an independent optimization. With frozen weights and additive token and position embeddings, the first normalization's centering and linear query/key/value map can be decomposed into token and position terms, scaled by the precomputed inverse standard deviation of their sum. The extra payload is 574,208 bytes per model. Setup took 17–22 ms. The direct control runs the same remaining code without the precomputed terms.

| Launch | Standard µs | Direct control µs | Reuse µs | Standard / reuse, 95% interval | Rounds faster |
|---|---:|---:|---:|---:|---:|
| 1 | 136.06 | 133.42 | 121.86 | 1.116× (1.044–1.193) | 7 / 8 |
| 2 | 129.39 | 127.18 | 116.29 | 1.113× (1.066–1.147) | 7 / 8 |

Both launches passed the timing rule. Each used 12,288 single-stream positions with the full late hybrid and seed 8101. The direct control divided by reuse averaged 1.095× and 1.094×. A full replay gave two further standard-to-reuse ratios of 1.165× and 1.061×. These are CPU measurements on one host, with 20,000 paired resamples of the eight rounds per launch. Runtime scheduling and a different inference engine can change the result.

### How much did the distribution move?

| Diagnostic | All batched positions, three seeds | Timed streams, first two launches |
|---|---:|---:|
| Predictions | 1,910,208 | 24,576 |
| Different winners | **1** | **0** |
| Maximum absolute logit difference | 2.10 × 10⁻⁵ | 1.34 × 10⁻⁵ |
| RMS logit difference | 9.24 × 10⁻⁷ | ≤ 7.15 × 10⁻⁷ per launch |
| 99th percentile of per-position maximum | 7.63 × 10⁻⁶ | ≤ 5.73 × 10⁻⁶ per launch |
| Mean total variation at temperature 1 | 1.26 × 10⁻⁷ | ≤ 9.32 × 10⁻⁸ per launch |
| Mean KL, standard to reuse, nats | 7.68 × 10⁻¹⁴ | ≤ 4.60 × 10⁻¹⁴ per launch |

The changed winner occurred in Bryant, seed 8103, zero-based block 1840 and position 22. The standard batched logits favored a space followed by a double quote over a space followed by “and” by 7.75 × 10⁻⁷. Reuse favored the second token by 5.96 × 10⁻⁸. Neither was the target. Replaying the prefix incrementally yielded the same winner on both paths.

The model computes float32 logits. We recomputed softmax and divergence diagnostics in float64. Maximum batched total variation was 2.37 × 10⁻⁶ or less. That measures a single step with a fixed prefix and ordinary temperature-one sampling. Top-k and nucleus truncation, colder temperatures and a diverging generated prefix can magnify small differences. Keep the standard path for exact replay requirements.

## 4 · Experimental controls and report-derived ideas

The supplied *TranscendgramReals Technical Report* informed three practical choices.

1. **Separate lookup from computation** (page 3). Keep one read-only count index outside the network and combine it at the output. The same table can run on its own. This makes the value and memory cost of the neural correction directly measurable.
2. **Change support explicitly** (pages 3–4). Use a training-frequency threshold to remove whole context rows. Preserve every outcome of retained rows and back off through shorter suffixes. This is a decoder adaptation of the sparse-support idea. The cutoff measures the cost of keeping rare contexts. The mapping from a prefix to a probability vector stays fixed.
3. **Test the compiled result directly** (pages 4–5). Compare lookup rows, winning tokens, logits and full probabilities separately. Repacking was exact on the evaluated prefixes. Projection factorization introduced float32 rounding differences. A match in top-1 alone would have missed most of this drift.

The report's page 6 rotation grids would address a different hypothesis about recurrent state transport. QTP-05 already tested that direction. QTP-09 keeps the predictor fixed to isolate lookup. No online memory writes, phase intervention, cryptographic fixture or quantum hardware entered the experiment.

### Data and analysis

The 512-token BPE vocabulary and the counts come only from the original QTP-08 training portions of *Sense and Sensibility* and *The Parent's Assistant*. Both source streams reset at the book boundary. The model has one Transformer block of width 64. For the late path, each logit combines the neural score and log suffix probability with weights determined by matched suffix order, count and continuation diversity. The original pooled readout and temperature were recovered exactly from the source calibration sample. Only the network-alone temperature and the supplementary count-conditioned suffix temperatures needed new baseline calibration, using the same 4,096 source targets. No new book entered any fit, table, merge rule or selection of a training checkpoint.

We encoded each new book independently and used every complete 64-target block. The first input and a final partial target block are unscored. The network KV state and table query prefix reset every block. The table never changes. Bits per byte divides total negative log₂ probability by actual target byte length. Top-1 is token-weighted within each book. The main means give each book and each of three fixed checkpoint seeds equal weight. Suffix-only predictions are shared across seeds.

Intervals use 10,000 draws with seed 909171. Each draw resamples six books, three shared starts and adjacent nonoverlapping groups of 16 blocks within each sampled book, retaining partial groups. All methods use the same draws. The size rule uses the 95th percentile of the largest centered downward error over seven pruned sizes. Raw arrays and the supplemental per-size bounds are included. Only six texts and three starts constrain inference. Some texts share author, language or genre. The test does not establish transfer to other languages, large vocabularies, batched GPU serving or long free-running sequences.

**Reproduction.** The study code, inputs, packed indexes and measurements are pinned to local Git commit `4f2395d0a2626ac86d75ead7e00f03f8f2f20e3b` under `research/quantum_token_prediction/qtp09`. The package includes run.sh and README.md. Seven tests passed. An independent build from the source training IDs reproduced every score array, paired effect and numerical drift summary exactly. The second timing samples are provided separately in results/recheck.
