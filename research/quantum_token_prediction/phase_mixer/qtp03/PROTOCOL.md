# QTP-03 · Paired replication protocol

Frozen before any QTP-03 fit. Start from QTP-02 commit `910e5b464931c56799ab3f9f023da0447e95a729`. Use only the synthetic compass task and exact CPU inference. No shots, network, backend query, GPU or hardware job.

## Estimand and decision

For each seed and comparator, subtract its confirmation top-1 accuracy from phase accuracy on exactly the same examples. Average equally over three equally sized splits and 32 seeds. Estimate the typical difference between random starts under the fixed training procedure. Do not ensemble predictions, pick a winning seed or discard failed optimizer starts. Report nonconvergence. Abort on nonfinite outputs.

Call the phase advantage replicated only if the pooled two-sided 95% interval is wholly positive **and** the point estimate is positive on every split, separately against both 31-parameter classical mixers and the retrained no-phase circuit. All three comparisons must pass. Report individual intervals, with no simultaneous coverage claim. The cheap affine scorer and held-angle deletion are additional controls. Report a secondary comparison using a single fit selected by QTP-02's dev rule on the new seeds, without using this result for the decision.

## Frozen observations

The four directions, tie order, state, feature scaling, teacher and 2,048 training and 512 dev rows are identical to QTP-02. Verify the existing file digest. A held-out root is one of the 1,536 first-six-token sequences outside train and dev. QTP-02 already used all 4,096 possible roots. We reuse only the held-out root identifiers and exclude every prior seven-token prefix, full prefix and state.

Shuffle eligible roots using NumPy seed 317007 and partition them without replacement among A, B and C. For each root sample two distinct seventh steps other than its old seventh step, then three independent uniform steps, redrawing the last three on state collision. This yields 1,024 length-ten cases per split. No root crosses splits. The two descendants of a root stay together for inference. Freeze the actual rows and digest before fitting. The target population is fresh continuations of held-out roots under this sampling rule.

## Paired fitting

* Use all 32 new seeds 3001 through 3032 inclusive. Fit once per head and seed on train only. Every fit is evaluated on all three splits. Record train, dev and split hits. A dev-selected fit maximizes dev hits, then minimizes dev cross-entropy, then takes the lowest seed. Held-angle deletion inherits the phase seed.
* Reuse QTP-02's 31-parameter RY / RZ / RZZ / RX circuit, 31-parameter tanh mixer, 20-parameter affine scorer, 20-parameter no-phase refit and deletion of RZ and RZZ from each fitted circuit. The new classical **sine mixer** uses three learned projections with sine activations and four linear readouts followed by softmax. Its 4→3→4 map has (4+1)×3 + (3+1)×4 = 31 trainable scalars. The bias inside sine is a learned phase. No pretrained frequencies or extra features.
* For each seed the three full heads receive the same 31 initial numbers drawn from N(0,0.45²). Keep QTP-02's initial slices for the smaller controls. All five trained heads use exact full-batch NLL with 1e−12 added to the target probability and L2 penalty 0.001 × ||w||²/2 including biases, analytic gradients and L-BFGS-B up to 200 iterations. No hyperparameter search.

## Uncertainty

Use 10,000 crossed bootstrap replicates (NumPy seed 33091). Resample 32 paired seeds with replacement and independently resample 512 six-token roots with replacement within each split. Keep each root's two examples together. Use the same sampled seeds for every split and head, and the same root draws for all seeds and heads. Take percentile endpoints at 2.5% and 97.5% for the equally weighted pooled difference. Also report per-split differences, paired seed wins/ties/losses on pooled accuracy and a two-sided Student t interval over the 32 paired differences with cases fixed (31 degrees of freedom). Neither the 96 seed-by-split cells nor individual repeated predictions are independent starts. Inference conditions on the fixed train/dev data, task and optimization choices.
