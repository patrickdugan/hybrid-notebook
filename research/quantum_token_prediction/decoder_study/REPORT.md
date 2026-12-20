# Learning when to trust a token notebook

**QTP-05 to QTP-07 · CPU experiments in phase transport and next-character pretraining**

**Recommendation.** Start with a context-dependent weighted product of a neural predictor and a suffix-count notebook. This 26-weight readout captured **88% of the loss reduction** between a static product and our best 52-weight readout. The extra quantum-inspired features helped on both follow-up books, with an average gain of **0.00397 bits per character**. That fell short of the 0.005 threshold we set before fitting.

The most useful training optimization was computational. A small exact-curvature solver fit the 52-weight readout in **5–8 updates**. The median paired ratio of L-BFGS-B time to Newton time was **6.33×** on cached data. The hybrid took about **188 µs** to predict one character, versus **34 µs** for its neural component alone. Model quality and latency favor different choices here.

The studies use classical CPU arithmetic, ideal statevector checks and public literary text. They demonstrate small-model results under a two-stage next-character training procedure. No live quantum processor, hardware shots or external inference service was used.

## 1 · The most promising decoder

For each candidate character j, let p be the neural prediction and q the smoothed suffix-table prediction. Both assign positive mass to every character. The decoder uses a vector x of 13 context features describing confidence, agreement and suffix evidence. It learns four scalar functions a, b, c and d, each linear in x. It then scores every character and normalizes once.

    Zⱼ = (pⱼ − qⱼ) / (pⱼ + qⱼ)
    Xⱼ = 2 √(pⱼ qⱼ) / (pⱼ + qⱼ)
    scoreⱼ = a(x) ln pⱼ + b(x) ln qⱼ + c(x) Zⱼ + d(x) Xⱼ
    prediction = softmax(score)

**Why these features?** Z measures which expert favors the character. X peaks when they agree. For a real qubit with amplitudes proportional to (√pⱼ, √qⱼ), these are the computational-basis and Hadamard-basis probability differences. The formula evaluates them exactly up to floating-point rounding. Because X = √(1−Z²), it adds a nonlinear basis function without introducing new information. A classical polynomial can approximate it. This is the reason for including a matched polynomial control.

**Cheaper variant.** Fix c and d to zero and refit a and b. The result adapts both the relative weight of the experts and the sharpness of the distribution. A convex average of probabilities cannot always do that. If resources are tight, this is the first variant to test. Both variants require the neural network, the notebook and complete candidate distributions.

### QTP-07 · Two books held out from decoder development

We used *Moby-Dick* and *The Wisdom of Father Brown* only after selecting the design from the earlier Shakespeare and Austen study. Each book received its own model and chronological train/test split. The test contained 124,287 and 40,651 scored characters respectively. **Lower bits per character (BPC) is better.** Pooled statistics weight each book equally.

| Decoder | Head weights | Moby-Dick BPC | Father Brown BPC | Mean BPC | Mean top-1 |
|---|---:|---:|---:|---:|---:|
| Neural alone | — | 2.56293 | 2.67479 | 2.61886 | 46.91% |
| Suffix notebook alone | — | 2.68073 | 2.76654 | 2.72363 | 55.40% |
| Static product | 2 | 2.10984 | 2.13553 | 2.12268 | 56.31% |
| Adaptive product | 26 | 2.08007 | 2.10570 | 2.09288 | 56.62% |
| Adaptive + Z | 39 | 2.07737 | 2.10259 | 2.08998 | 56.70% |
| Periodic | 52 | 2.07691 | 2.10253 | 2.08972 | 56.74% |
| Polynomial | 52 | 2.07622 | 2.10196 | 2.08909 | **56.76%** |
| Bloch (Z and X) | 52 | **2.07607** | **2.10177** | **2.08892** | 56.76% |

Head weights exclude the 38,914 neural parameters and the count table. The polynomial head led top-1 by only 0.0033 percentage points. This study optimized log loss. The neural-only and notebook-only models received less training text than the combined models, so the fair test of the head uses the other combined models.

![QTP-07 paired uncertainty](gains.png)

**Primary test.** The Bloch head saved 0.00397 BPC against the adaptive product (95% paired interval 0.00337–0.00459). It improved all six book/start pairs. The full interval falls below our 0.005 minimum useful gain. The mean lead over the matched polynomial head was just 0.000177 BPC (0.000041–0.000312). These are conditional, marginal intervals. We would not pay a large implementation cost to reproduce this difference.

**Controls.** The ablation removes X and refits the remaining weights. The polynomial arm replaces X with Z². The periodic arm replaces both Z and X with sine and cosine of (π/8) log₂(pⱼ/qⱼ), which wraps every 16 bits of disagreement. All use the same frozen inputs. The results are compatible with a useful nonlinear correction for disagreement. They provide little reason to privilege a particular quantum interpretation.

### Optimization and serving

For the conditional readouts, the context is fixed and the logits are linear in the weights. With token feature vector fⱼ, the Hessian per example is the Kronecker product of x xᵀ and the softmax covariance of f, plus the regularization contribution after averaging. We accumulated these small covariance blocks without building a token-by-parameter Jacobian. A damped Newton step with backtracking then solves a 52 × 52 system. This technique generalizes to other small log-linear heads.

All 24 QTP-07 fits with three or four token features hit the 180-iteration L-BFGS-B cap. We kept them in the primary analysis. We independently refit all 30 conditional heads with Newton from the same initialization. The Bloch mean changed from 2.088916 to 2.088906 BPC. Its advantage over the adaptive product remained below 0.005. Finite differences checked the curvature calculation.

| Paired solver check | L-BFGS-B | Newton |
|---|---:|---:|
| Median single-thread time, six Bloch fits | 2.050 s | 0.338 s |
| Updates | 180 | 5–8 |
| Training objective | Reference | Lower in all six |

The median of six individual time ratios is 6.33× (range 4.80–7.51×). We alternated solver order, starting from identical weights and cached features on 16,384 positions. This is a post hoc comparison of these implementations. Timings exclude expert training, indexing, feature construction and test scoring. The optimizer endpoints differ, and no end-to-end training speedup has been measured.

For inference we compiled counts into a read-only sparse index with integer suffix keys, row offsets and packed symbol/count entries. This lets the predictor map a compact file on demand. The indexes occupy 21,075,592 bytes and 8,590,264 bytes. The training dictionary and cached expert predictions consume additional storage.

| Warm CPU time per prediction, µs | Moby-Dick p50 / p95 | Father Brown p50 / p95 |
|---|---:|---:|
| Neural only | 33.6 / 64.8 | 33.9 / 59.0 |
| Static product | 150.6 / 223.0 | 150.4 / 231.1 |
| Adaptive product | 190.5 / 294.8 | 187.3 / 282.5 |
| Bloch | 188.3 / 286.5 | 187.5 / 294.1 |
| Polynomial | 191.2 / 316.8 | 187.5 / 277.9 |

One thread, seed 6001, 64 warmups and 1,024 timed calls per arm and book in shuffled order. Each call covers input indexing, applicable expert predictions and lookup, fusion, full normalization and argmax. Initial compilation and index building are excluded. Similar hybrid latencies should be treated as ties. These are Python and NumPy measurements on one AMD EPYC 9V74 cloud host.

## 2 · How the language experiment evolved

### QTP-06 · Interfering probability amplitudes

We started by translating the two-write overlap problem into two expert distributions. Mixing √p and √q with amplitude ratio t = exp(u/2) and relative phase π sigmoid(v) gives a normalized readout with a cross term. We used visibility 0.98. Let c = 0.98 cos(π sigmoid(v)) and ρ = Σⱼ √(pⱼqⱼ).

    Pⱼ = (pⱼ + t² qⱼ + 2t c √(pⱼ qⱼ)) / (1 + t² + 2t c ρ)

Both u and v are linear in the same 13 context features. The denominator accounts for interference across the entire vocabulary. We cached the overlap and the target probabilities. This makes repeated head-training loss evaluations independent of vocabulary size once the features are built. Computing those features and serving a full distribution still require all candidates.

| Decoder | Tiny Shakespeare BPC | Emma BPC | Mean BPC | Mean top-1 |
|---|---:|---:|---:|---:|
| Neural alone | 3.04230 | 2.29995 | 2.67112 | 48.26% |
| Notebook alone | 3.42564 | 2.28731 | 2.85648 | 55.42% |
| Equal arithmetic mix | 2.63813 | 1.89681 | 2.26747 | 56.34% |
| Equal geometric mix | 2.76602 | 1.88681 | 2.32641 | 56.33% |
| Matched classical gate | 2.59694 | 1.82587 | 2.21141 | **56.59%** |
| Remove interference, frozen | 2.61647 | 1.83637 | 2.22642 | 56.45% |
| Remove interference, refit | 2.61256 | 1.83271 | 2.22264 | 56.55% |
| Two-path phase | 2.58108 | 1.81638 | 2.19873 | 56.58% |
| Optimized static product | **2.49613** | **1.79658** | **2.14636** | 56.38% |

The 26-weight phase arm met its primary criterion against a 26-weight classical probability gate, saving 0.01267 BPC (95% interval 0.00954–0.01644). The matched gate used log odds u + 2 tanh(v). All six matched gate fits hit 100 iterations. Continuing all six to convergence changed individual test BPC by at most 0.00020, leaving the result intact.

**The stronger control changed the direction of the work.** A static normalized product with two learned powers beat the phase arm by 0.05238 BPC (0.04601–0.05897). This motivated QTP-07's context-dependent powers. No claim is made that a QTP-07 score on different books beats a QTP-06 score directly.

The readout has an ideal two-path circuit interpretation with effective phase arccos(c) followed by a Hadamard and postselection. Qiskit checks used small synthetic distributions to verify the algebra. The language experiments evaluated classical arithmetic with zero physical shots. Preparing amplitudes and retrieving probabilities from a physical device could be costly. There is no evidence of a quantum runtime advantage.

### Shared language protocol

* Forecast the next ASCII character using the previous 12. The alphabet contains printable ASCII, tab, line feed and carriage return. Each book is split chronologically into 60% base training, 20% decoder training, 10% development and 10% test. Context resets at every boundary. The first 12 targets in each segment are omitted. Teacher forcing supplies earlier observed characters only.
* Train one neural expert per book and start. Concatenate twelve 16-dimensional embeddings, use a 128-unit ReLU layer, then a 98-way softmax. Use Adam, four epochs, batch size 512 and seeds 6001–6003. Build a separate order-0 through order-8 suffix predictor on the base text only, with half-count smoothing and interpolated Witten–Bell probabilities. Freeze both experts for decoder fitting and evaluation.
* The model inputs include entropies, maxima, gaps between the top two probabilities, greedy agreement, distribution overlap, total variation, deepest matching suffix length, and log counts and distinct continuation counts. Standardize with decoder training statistics and clip at five standard deviations. No teacher scores or future characters enter the feature calculation.
* QTP-06 uses the entire decoder segment. QTP-07 uses the same fixed random sample of 16,384 decoder positions per book for every arm and start. Full development and test segments are scored. No development selection was used. Test sizes are 111,528 characters for Shakespeare and 88,696 for Emma. Total scored test positions across the four distinct works are 365,162 before repeating starts.
* For each study independently, average within book over the three starts, then equally over the two works. Use 10,000 paired bootstrap draws, sharing each draw of starts across books. Resample 1,024-character contiguous blocks within each book, sharing the sampled blocks across models and starts. Keep partial blocks with their actual length. Percentile intervals are conditional on the fixed books, contexts, starts and fitting procedures. They do not estimate generalization across books or large language models.
* **Recorded adjustments.** A vocabulary check before fitting QTP-06 detected an unseen dollar sign. We adopted the common 98-symbol alphabet and kept all text. The first QTP-07 export encountered 26 float32 underflows on one Moby-Dick model. All QTP-07 neural softmax caches were regenerated in float64 from float32 logits. Checksums confirmed unchanged base weights across all six runs. No case was dropped.

## 3 · QTP-05 and the limits of a phase grid

The motivating report proposed comparing uniform, geometric and golden-ratio-detuned phase schedules. The frozen QTP-05 test wrote two synthetic compass states into eight complex four-vector channels. It reused all 32 QTP-04 fitted local heads, 1,536 held-out roots, two new states per root and 64 delays. The primary comparison excludes the two exact uniform repeats and the first 16 delays. The earlier review in the package contains the mathematical assessment and frozen design.

![Uniform versus geometric and detuned phase grids](delays.png)

| Frozen local decoder | Long gaps excluding 32 and 64 | All long gaps | Only 32 and 64 |
|---|---:|---:|---:|
| Uniform | 83.46% | 82.00% | 48.46% |
| Geometric | 82.01% | 82.00% | 81.63% |
| Detuned | 81.19% | 81.34% | 84.76% |
| Average of 32 random schedules | 81.55% | 81.52% | 80.94% |
| Identity | 48.46% | 48.46% | 48.46% |

**The useful-gain hypothesis failed.** Away from exact repeats, detuning lost **2.27 points** versus uniform (95% interval −2.58 to −1.95). It lost all 32 starts. The three panel differences were −2.10, −2.40 and −2.30. The seed-only interval was −2.49 to −2.04. On 580,385 prediction disagreements, mean signed true-class margins were +0.0649 for uniform and −0.0559 for detuned. The crossed bootstrap resampled paired starts and roots within panels, preserving both siblings and all delays. The corresponding full phase and sine head differences were −2.50 and −2.62 points.

At gaps 32 and 64 the detuned arm gained **36.29 points**. At gap 59 the detuned grid's overlap reached 0.895 and accuracy fell to **52.49%**. Under damping 0.94, its older-query primary accuracy dropped to 43.79% while the newer query retained 84.81%. These results concern the chosen finite schedules and a specific read rule. They do not show a universal ranking of irrational frequencies.

When absolute overlap was below one, the two-write linear inverse recovered both original states within 1e−10. Rounding back to the known integer lattice recovered the exact clean inputs, whose local heads scored 84.87%. Singular cases retained the uncorrected score. Direct storage uses eight real numbers, versus 64 in the phase memory. Median pair latency was 37.2 µs for direct storage, 120.7 µs for detuned transport with inversion and 14.7 µs for the exact teacher. The teacher scores all four candidates. The control shows why accounting for overlap matters more than selecting a special constant here.

## 4 · Evidence and limits

The reference code includes the frozen designs, archived inputs, model weights, per-block scores, optimizer records, CPU timings, integrity checks, an independent suffix-table implementation test and ideal quantum checks. See README.md to query a trained predictor or replay the studies. All figures use the original runs. The initial QTP-05 PDF was supplied by the user and is excluded from redistribution.

These are proposals and experimental implementations. We have not established priority over related methods. The apparent advantage of the Bloch basis over a polynomial of the same size is tiny. Its best application here is as a cheap, bounded representation of agreement. The stronger finding is the benefit of learning how much to trust each expert from the context. Whether that survives a larger tokenizer, a competitive Transformer, compute matching and end-to-end joint pretraining remains open.

**Independent execution check.** A clean replay on the same CPU environment, starting from the archived inputs, produced byte-identical QTP-05, QTP-06 and QTP-07 summary files. All 12 neural parameter sets, all fitted primary head coefficients and all held-out block arrays matched. Seven verification tests passed. The second median solver time ratio was 6.16×. Replaying on one machine establishes repeatability under those conditions. It does not add independent books or training starts.
