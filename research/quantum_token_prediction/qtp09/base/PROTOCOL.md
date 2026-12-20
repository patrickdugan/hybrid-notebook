# QTP-08 · When should a Transformer read a suffix table?

Frozen before any fit. Train one shared language model on two previously
unused literary works from the NLTK Gutenberg archive, Sense and Sensibility
and The Parent's Assistant. CPU only. No shots, backend or external model.

The first 70% of each byte stream trains the vocabulary, backbone and suffix
counts. The next 10% supplies calibration inputs, the following 10% is dev
for reporting and the final 10% is test. Fit 256 byte-pair merges on training
text only. Tokenize each split independently. Predict all complete blocks of
64 next tokens from a context that resets at each block. Exclude the first
token and final incomplete targets from scoring. Use the same examples for
all methods. Teacher forcing, no dynamic updates on held-out material.
Use the correct book's separate frozen table. Book identity is side
information available to hybrids. The neural backbone is shared.

Four methods per seed (8101, 8102, 8103), each with the same 36 process-CPU
second ceiling, including table construction, preparation of training and
calibration priors where used, optimization and head calibration. Reserve two
seconds for calibration. Exclude common BPE, compilation/import, input file
I/O, evaluation, warmup and serialization. Record actual times, updates and
tokens. Round to whole minibatches. Charge shared preprocessing anew to
every using arm. This is a time budget on one CPU thread, not FLOP matching.
Replay using recorded step counts to separate training from timing noise.

* Deep and small use three or one pre-LN causal Transformer blocks, width 64,
  four heads, 2x feed-forward expansion, learned positions, tied token output
  weights, no dropout. Fit a scalar logit temperature on calibration.
* Late uses the same small neural loss. Build the suffix index without dense
  training priors. Add a calibrated conditional log product after training.
* Residual uses the small model with training logits s + 0.55 ln q. Compute
  q before inserting its own label in a single chronological training scan.
  Reuse that causal prior on later passes. Use the same calibration as late.
  Also report the raw 0.55 rule and removal of q without refit.

Use CPU AdamW at 0.003, betas (0.9,0.95), weight decay 0.01, gradient norm
cap 1. Linear warmup over 75 updates then constant rate. Sample 16 blocks per
step with replacement from pooled training blocks using the same sequence
per seed. No early selection. Table q is order 0 through 5 interpolated
Witten–Bell plus a 2% unigram floor. Half-count unigram smoothing.
Hybrid logits are a(x)s + b(x) ln q, x based only on the suffix counts:
intercept, order/5, ln(1+count)/10, ln(1+distinct)/6 and count/(count+distinct).
Use two context-dependent coefficients with 10 parameters total. Both
plain and hybrid calibrators use the same 2,048 positions per book (seed
80117). Minimize mean cross entropy with 0.001 L2 around unit network
weight and zero prior weight, using exact Newton curvature and backtracking.
No reference or model predictions from dev or test inform calibration.

Primary contrast is residual versus deep. Report test bits per original
scored byte, token accuracy and costs. Positive savings favor residual.
Require mean savings above 0.01 bits/byte with a pooled lower 95% endpoint
above zero, positive book means and lower median warm latency than deep
on each book to support a joint gain. Report all comparisons including
late vs residual regardless. Use 10,000 paired draws (PCG64 seed 808017),
resampling three seeds across books and independent adjacent groups of
16 complete blocks per book, retaining partial groups, weighted by actual
scored bytes. Books contribute equally. Treat other comparisons as
descriptive. Report variability with only three starts as a limitation.

Time single-stream teacher-forced incremental inference with KV caching
including suffix lookup, calibration, all 512 probabilities and argmax.
Use seed 8101, warmup and interleaved identical prefixes. Exclude offline
table build and file load. Compare uncached and compiled suffix lookups.
No extrapolation to sublinear vocabulary cost or hardware advantage.
