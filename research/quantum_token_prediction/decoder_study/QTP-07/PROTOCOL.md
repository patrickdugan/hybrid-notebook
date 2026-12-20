# QTP-07 · Conditional log pooling with one-qubit observables

Prospective follow-up to QTP-06. The two-weight product beat the two-path
probability decoder. Test whether interference features add information
once context already controls the powers. Evaluate on two new works,
Moby Dick and The Wisdom of Father Brown from NLTK Gutenberg. Apply the same
ASCII alphabet, chronological boundaries, suffix notebook, neural base, paired
initializations and data isolation as QTP-06. Use CPU only. No backend queries.

## Fixed study design
From each book's decoder training partition sample 16,384 positions without
replacement, PCG64 seed 70107, shared by all fits. Standardize the same 13
context features on that sample. Use all dev and test positions for evaluation.
Train linear conditional logits z_j = x W f_j on the frozen two expert
distributions p (neural) and q (notebook), followed by softmax over 98 symbols.
The input x includes an intercept. Fit the following alternatives.

1. Static product, two scalar exponents constrained to [0,2].
2. Adaptive product, token features ln p_j, ln q_j. 26 weights.
3. Bloch, adding Z=(p−q)/(p+q) and X=2√(pq)/(p+q), elementwise. 52 weights.
   These are the Z and X observables of the normalized real qubit with
   amplitudes proportional to √p and √q. X equals the difference of the two
   outcome probabilities after a Hadamard. Evaluate both features classically.
4. Polynomial matched control, adding Z and Z². 52 weights.
5. Periodic matched control, adding sin θ and cos θ with
   θ = (π/8) log₂(p/q), one revolution per 16 bits of disagreement. 52 weights.
6. Ablation of X, retaining Z and the two logs, 39 weights. Refit.

Minimize mean NLL with L-BFGS-B, L2 coefficient 0.001 on the conditional
weights (penalty 0.0005 times sum of squares), no penalty for static. Start
with both intercept exponents at 0.35 and all other weights zero. Limit 180
iterations. Keep finite iteration-limited fits and report. All models use
the same cached quantities. Report the two bare experts. No development-set
selection. Compare full normalized distributions and top-1.

The primary difference in test BPC is adaptive minus Bloch, averaged equally
across the two books. Use QTP-06's paired 10,000-draw block bootstrap with
seed 707013, retaining partial blocks. Require a pooled lower 95% endpoint
above 0.005 BPC with positive mean savings on both works. Also report the
matched controls and refitted ablation using marginal intervals. Do not
attribute a benefit specifically to X if the ablation or polynomial control
matches it. No universal novelty or quantum speedup claim. The static model
uses fewer decoder-training examples than QTP-06 because every arm shares
the same fixed subsample. These two experiments should not be pooled.
