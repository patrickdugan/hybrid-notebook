# QTP-06 · Can interference improve next-character training?

Frozen before fitting. CPU only. The target is lower held-out autoregressive cross-entropy.
A positive result would apply to a small two-stage language model, without implying
improved large-model scaling, a decoding speedup or hardware advantage.

## Fixed inputs
Use the bytes in inputs.sha256, ASCII characters of Tiny Shakespeare (char-rnn)
and Jane Austen's Emma (NLTK Gutenberg). Independently split each in order at
floor(60%,80%,90%) into base pretraining, decoder pretraining, development and
test. Derive vocabulary from the base only, stop on unseen symbols. Reset context
at every boundary and omit the first 12 targets of every segment. Condition on
previous true characters within a segment. Never update the base model or count
table using later splits. No label-dependent inclusion criteria. The base can
legitimately remember overlapping strings from earlier text.

## Models
Fit separate next-character networks for seeds 6001,6002,6003. Twelve 16-wide
character embeddings concatenated into a 128 ReLU hidden layer and softmax.
Adam, minibatch 512, four shuffled epochs, learning rate 0.003 (last epoch
0.001), final checkpoint. Use the same network distribution p across every
decoder. A persistent exact suffix notebook built from the same base segment
returns q via order-0 additive half counts followed by interpolated Witten–Bell
updates at orders 1–8. For counts n, total N, distinct T, update q to
(n + T q)/(N + T) for an observed context. No OOV escape is needed.

Use only past-context and expert-distribution features, never the target, to
produce two real outputs u and v by linear projection. Features are intercept,
the two entropies, maxima and top gaps, greedy agreement, Bhattacharyya overlap,
total variation, deepest observed order and log1p of that order's total and
distinct counts. Standardize nonconstant features on decoder training data,
clip to ±5. All comparisons share these features and the expert predictions.

* Primary decoder. Form two normalized amplitude vectors sqrt(p) and sqrt(q).
  Mix with amplitude ratio exp(u/2) and relative phase θ = π sigmoid(v).
  Use c = 0.98 cos θ. For each symbol j use p_j + exp(u) q_j +
  2 exp(u/2) c sqrt(p_j q_j), divided by 1 + exp(u) +
  2 exp(u/2) c sum_j sqrt(p_j q_j). This is a partially coherent, normalized
  two-path readout. The overlap term can be cached. Predict classically.
* Matched classical gate. Same 26 weights, normalized linear pool with log odds
  u + 2 tanh(v). The two predictors can change relative trust in the experts.
* Ablation. Remove interference by setting c = 0, first holding fitted u fixed,
  then refitting u alone. Also report 50/50 arithmetic, 50/50 geometric,
  and both base experts. Compare with a two-scalar optimized log-linear
  product p^a q^b normalized across symbols, a,b in [0,2].
* Train the heads with mean teacher-forced NLL (natural logs), plus 0.0001
  times half the squared norm for feature gates. L-BFGS-B, maxiter 100, no
  penalty on the two product exponents. Same small Gaussian initialization
  for matched weights, standard deviation 0.02, using base seed plus 900.
  Keep finite iteration-limited runs. No selection on development or test.

## Decision
For each corpus take the test bits per character (BPC) difference, classical
matched gate minus coherent, paired at every start and position. Average over
starts, then equally across corpora. Pair the seeds across corpora and
resample them together. Independently within each corpus resample contiguous
nonoverlapping 1,024-token blocks with replacement, retaining the trailing
partial block and dividing by actual sampled length. Use the same block
draw for every seed and decoder. Report marginal percentile intervals from
10,000 draws, PCG64 seed 606013. Support a useful gain over the matched gate
only if both corpus means are positive and the pooled lower 95% endpoint
exceeds 0.005 BPC. Otherwise classify as unresolved or below the threshold
if the upper endpoint is below 0.005. Report any stronger comparator honestly.
Secondary metrics include refit and frozen differences, top-1, probability
normalization, phase statistics, CPU costs and memory. Three starts and two
works are limited evidence. No choice of grid or corpus based on outcomes.
