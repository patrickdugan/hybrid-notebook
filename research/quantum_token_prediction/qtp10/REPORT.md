# How much quality survives a 10% Transformer budget?

**QTP-10 · Selective hybrid decoding on seven fresh books**

**The selective gate retained 22.4% of the always-on reduction in log loss** (paired 95% interval 21.4–23.5%). Uniform random routing at the same budget retained 10.0%. Choosing where to spend the calls more than doubled their value for probability prediction. The improvement over random appeared on all seven books and all three checkpoints.

The standard streaming implementation took **23.8 µs/token** on average across two launches, close to the proposed 23 µs estimate. Caching the first projection reduced this to **18.6 µs/token**. Top-1 accuracy was effectively tied with random routing. If only the next-token winner matters, a suffix table alone remains a strong low-cost choice.

![Share of probability-quality gain and observed single-stream latency](routing.png)

## 1 · The matched comparison

Each decoder sees the same prefix. The default prediction comes from QTP-09's frozen full suffix table with one fixed temperature. A call switches the entire prediction to QTP-08's frozen late hybrid, which combines that table with a single-layer Transformer. We never updated the counts, weights or calibration. The test used 1,183,552 next-token targets representing 2,424,134 bytes.

| Policy | Neural calls | Bits/byte ↓ | Top-1 | Gain retained | Mean µs/token |
|---|---:|---:|---:|---:|---:|
| Suffix only | 0% | 2.47431 | 25.961% | 0% | 8.64 |
| Uniform random, expected | 10% | 2.46443 | 26.029% | 10.0% | 24.77 |
| **Selective** | **10%** | **2.45218** | **26.025%** | **22.4%** | **23.81** |
| Always-on late hybrid | 100% | 2.37549 | 26.641% | 100% | 129.47 |

The quality fraction divides the difference between suffix and selective loss by the difference between suffix and always-on loss. The numerator was 0.02214 and denominator 0.09882 bits per byte. The ratio uses the means, giving each test book and each of the three starts equal weight. Timings are measured, including for the random policy. Quality for random is its exact conditional expectation.

**The primary criterion passed.** Selective routing saved **0.01225 bits per byte** against matched random (0.01167–0.01278). The top-1 difference was −0.0034 percentage points (−0.0421 to +0.0345). Against suffix alone, selective improved top-1 by 0.0646 points. The loss gain mainly concerns the distribution assigned to candidate tokens.

| Test work | Calls / targets | Suffix BPB | Selective BPB | Random BPB | Always BPB | Retained |
|---|---:|---:|---:|---:|---:|---:|
| Twain, *Tom Sawyer* | 19,232 / 192,320 | 2.53869 | 2.51718 | 2.52935 | 2.44527 | 23.0% |
| Stevenson, *Treasure Island* | 17,817 / 178,176 | 2.49548 | 2.47341 | 2.48528 | 2.39343 | 21.6% |
| Burnett, *The Secret Garden* | 21,030 / 210,304 | 2.44072 | 2.41879 | 2.43181 | 2.35164 | 24.6% |
| Grahame, *The Wind in the Willows* | 16,096 / 160,960 | 2.56471 | 2.54172 | 2.55470 | 2.46464 | 23.0% |
| Wilde, *The Picture of Dorian Gray* | 21,433 / 214,336 | 2.36470 | 2.34143 | 2.35331 | 2.25081 | 20.4% |
| Sewell, *Black Beauty* | 14,214 / 142,144 | 2.28983 | 2.26599 | 2.27869 | 2.17841 | 21.4% |
| London, *The Call of the Wild* | 8,531 / 85,312 | 2.62607 | 2.60674 | 2.61789 | 2.54424 | 23.6% |

## 2 · How the router decides

The useful uncertainty signal was sensitivity to rare evidence. Compare the full table's distribution with the distribution after backing off to the deepest context seen at least four times in training. A high Jensen–Shannon divergence means the prediction depends strongly on a rare suffix. This can happen even when a single table looks confident.

An independent subagent pilot on the previous six QTP-09 books suggested testing this signal. Its best disagreement rule retained 23.36% of the gain at 9.09% calls on four pilot check books. The pilot used different books and a different threshold from the main experiment. It supplied no confirmation scores.

We chose the main rule on *The Wonderful Wizard of Oz*, *The Time Machine* and *The Jungle Book* only, totaling 323,136 next-token targets. For each rule we chose the upper 10% of scores on pooled development positions, randomized exact boundary ties and applied the same online budget used at test time. The winning rule maximized equally weighted development savings.

| Candidate uncertainty signal | Dev bits saved per byte |
|---|---:|
| Entropy | 0.00761 |
| One minus maximum probability | 0.00881 |
| Negative gap between the leading probabilities | 0.01860 |
| Total variation between full and backed-off distributions | 0.02165 |
| **Jensen–Shannon divergence** | **0.02209** |

The frozen cutoff was **0.0949666419 nats**, admitting 2/7 of boundary ties in expectation. Every populated suffix has all its shorter suffixes. The deepest matching row therefore determines both distributions. Compilation evaluates each uncertainty rule offline. The winner needs just two bits per context for reject, admit or tie, totaling 210,286 bytes plus the existing 17.76 MiB index. The measured CPU cost to compile all five candidates was 13.42 seconds. The live gate needs no second table or online divergence computation.

**A known-length budget.** Within every 2,560-target window allow 256 calls. In a final partial window use the floor of one tenth of its size. Spend calls on qualifying predictions until none remain. If remaining positions equal remaining calls, take them all. The rule uses no future scores or labels. The test had 466 windows. The unconstrained threshold would have called 10.4815% of positions and kept 23.63% of the gain. Quotas suppressed 7,358 qualifying calls and added 1,657 end-of-window calls. The final count was 118,353 or 9.9998%. Very short or open-ended workloads will have different call patterns.

**Random control.** In each window, a uniform draw without replacement gives each position inclusion probability equal to its quota divided by its length. Combining the two expert losses with that probability yields the exact expected random score. We also drew 64 independent masks with the same per-window call counts, shared over starts. Their aggregate losses ranged from 2.46425 to 2.46467. All 64 were worse than the selective gate. For live random dispatch, draw with probability remaining calls divided by remaining positions.

## 3 · Latency and the cost of keeping context

Quality scoring computes both counterfactual experts offline. A separate streaming implementation dispatches before running attention. The key and value for each token in the single layer depend only on its embedding and position. When a call occurs after a gap, the decoder batches all missing local projections since the previous call, then runs attention, feed-forward and output computation for the current token alone. It discards the unfinished tail when the 64-token context resets. Skipped positions never run the complete Transformer.

| Decoder | Run 1 mean | Run 2 mean | Run 1 / 2 p95 |
|---|---:|---:|---:|
| Suffix only | 8.69 | 8.60 | 9.92 / 10.84 |
| Matched random | 25.47 | 24.08 | 136.30 / 133.07 |
| Selective | 23.52 | 24.10 | 131.89 / 131.38 |
| Always on | 132.34 | 126.60 | 187.30 / 177.29 |
| Selective with projection reuse | 18.70 | 18.59 | 86.88 / 85.27 |
| Always on with projection reuse | 88.53 | 86.19 | 128.37 / 127.04 |

All entries are microseconds per token. With 10% full neural calls, the selective decoder still projected **82.5%** of input positions across the two launches. Charging just 90% of the contemporaneous suffix latency and 10% of full hybrid latency would predict 21.05 and 20.40 µs. Dispatch, deferred context processing and implementation overhead raised measured latency by 2.46 and 3.70 µs. Occasional neural calls keep the p95 much higher than the mean.

The paired ratios of always-on to selective mean time were 5.63× (95% window interval 5.47–5.79) and 5.25× (4.98–5.48). With the same first-projection optimization on both paths, they were 4.73× and 4.64×. Projection reuse adds 574,208 bytes of precomputed components. The native implementation reconstructs only the required projections. In the timed checks, trigger masks matched the offline policy, target losses agreed within 0.00001 bits and there were no changes in whether the top prediction was correct.

Each launch interleaved methods over five full windows per book, 89,600 tokens per case on one pinned AMD EPYC 9V74 virtual CPU, start 8101. Timing covers lookup, gate, budget logic, deferred KV projection, neural work when dispatched, all 512 candidate scores, softmax and argmax. Measured whole-book BPE time per token is added to each book's timings. Model loading, file reads, compilation and process launch are excluded. This is warm teacher-forced CPU inference. No vocabulary search speedup is claimed.

## 4 · Computable-real follow-up for greedy decisions

This separate experiment applies the supplied report's precision-budget idea to the last affine readout of the selected calls. Treat the finite float32 hidden state, output weights, log priors and mixture coefficients as exact dyadic inputs. Enclose each candidate's real-valued score using an int8 dot product and a conservative bound on the discarded residuals. If one lower bound beats every other upper bound, that winner is certified for those inputs. Otherwise evaluate the overlapping candidates in binary64 with a numerical guard. Remaining ties go to exact rational arithmetic, or return unresolved when the requested budget ends. PRECISION.md gives the domain, bounds and fallback.

| Result over three starts | Observation |
|---|---:|
| Routed predictions checked | 355,059 |
| Winners decided at int8 precision | 76.58% |
| Mean original rows reevaluated per call | 0.548 of 512 |
| Disagreements with exhaustive bounded scoring | 0 |
| Disagreements with the float32 comparison | 0 |
| Exact fallback on literary inputs | 0 |

On the first routed batch of 826 positions, the median native readout time over 12 interleaved repetitions was **2.67 µs** for adaptive scoring, **3.46 µs** for direct float32 and **6.24 µs** for exhaustive bounded binary64. The independent replay measured 2.77, 3.82 and 6.62 µs respectively. The coarse pass still visits every candidate. Logical weight data read fell from 128 KiB to about 40.1 KiB per called position, including refinement. This estimates payload reads, while physical cache traffic was unmeasured. The adaptive reader holds a 40 KiB coarse array and its own 128 KiB frozen copy of the original weights.

**Whole greedy decoder.** In two separate launches, the standard PyTorch greedy path averaged 21.55 and 22.08 µs/token. Adaptive scoring took 20.48 and 21.16 µs/token, reductions of 4.9% and 4.2%. These comparisons use ordinary local projections on both paths, 53,760 input positions per case per launch, and include all selective dispatch and history costs. Against the native direct float32 path, the second launch's paired interval included a tie. No measured greedy winners changed. Treat the small time savings as implementation-dependent.

The numerical guarantee concerns the final ranking given the supplied finite inputs. Earlier attention, logarithms and calibration are outside the bound. A certified winner alone does not give normalized probabilities for sampling or loss. This greedy path contributed nothing to the main probability-quality or latency results.

## 5 · Study boundaries and reproduction

We froze the plan locally before development scoring, then the selected threshold and compiled table before test scoring. The vocabulary, network checkpoints 8101–8103 and count table come from the two QTP-08 source works, *Sense and Sensibility* and *The Parent's Assistant*. The ten new books are whole source files with archive wrappers removed and normalized line endings. The fixed tokenizer encodes each book independently. Scoring uses complete 64-target blocks with a fresh neural context per block. The first token and final incomplete target block are unscored. No book identity enters the predictions.

Bits per byte divides summed negative log₂ probability by the byte length of true target tokens within each book. Top-1 is token-weighted within books. Quality intervals are percentiles of 10,000 paired draws over books, shared starts and contiguous budget windows within each drawn book. The denominator of retention stayed positive. These intervals condition on the chosen development rule. Timing intervals resample matched windows on this host. Seven English-language works and one tiny model family give limited evidence about other domains, open-ended generation or larger systems.

**Decision.** For a tight compute budget where log probabilities matter, use the compiled disagreement gate. It gives up about 78% of the always-on gain while running more than five times as fast on the standard path. Use suffix alone for minimum latency. Reserve the full hybrid for settings where the remaining 0.07668 bits per byte matter. Keep the greedy adaptive precision option separate from any sampling pipeline.

The code, raw measurements, checkpoints, pilot and fixtures are pinned to local commit `62201a5bbeec0f20260beadcad5953983abcc8c2` under `research/quantum_token_prediction/qtp10`. README.md describes the commands and file layout. Nine tests passed. A fresh replay exactly reproduced the threshold, gate bytes, per-window statistics, matched random draws, paired intervals and precision counts. No retraining or quantum hardware was used.
