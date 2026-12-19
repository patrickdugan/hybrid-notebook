# QTP-04 | Does the single RZZ gate improve top-1 accuracy?

Freeze this protocol and the actual confirmation rows before any new fit.
Start at 9d20a13512fb98426ac525bee3def50916238619. Use only the original
synthetic compass task. CPU ideal probabilities only, one BLAS thread per
fit, no GPU, backend lookup, shots or hardware. An unrelated synthetic
reconstruction was tried before the branch became available. It supplies no
inputs, fitted parameters or estimates to this study.

## Design

Use the unchanged QTP-02 train (2,048) and dev (512) data, labels, scaling
and tie order. Retain QTP-03's 32 seeds 3001 through 3032 to pair the
new ablation to the same initializations. This is a new confirmation test
conditional on that design, not a new set of random starts.

Each of 1,536 held-out six-token roots has exactly one seventh step left after
QTP-02 and QTP-03. Shuffle these roots with NumPy seed 417007, divide them
without replacement into three panels of 512 and take that unused step.
Randomly permute the 64 three-step suffixes per root, taking the first two
with distinct eighth steps and globally unused recurrent states. Exclude all
7,168 historical states. This gives 1,024 length-ten sequences per panel,
with two siblings sharing the same previously unseen seven-token prefix.
Keep both together. The root sets, seven-token prefixes, full sequences and
states are disjoint across panels. Do not tune on dev or confirmation.

Fit on train using the pinned QTP-03 functions and the same 31 initial
numbers per seed. Use the first 30 for the local-only refit.

* Full phase uses RY, RZ, RZZ, RX, six learned affine angles and one scalar ZZ.
* Frozen deletion removes only RZZ from each fitted full circuit. Preserve all
  30 other coefficients exactly. This measures reliance of a particular fit.
* Local refit omits RZZ from the start and trains all 30 remaining parameters,
  retaining both RZ gates. Implement the constrained objective by appending a
  fixed zero angle and discarding its gradient. Check against gate-free
  Qiskit construction and independent single-qubit probability products.
* Matched classical sine is QTP-03's 31-parameter 4→3→4 sine network.

Use the original full-batch NLL, epsilon 1e-12, 0.001 times squared L2 norm
divided by two, analytic gradients and L-BFGS-B capped at 200 iterations.
Retain finite nonconverged fits and report all stops. No seed selection.
Refit full and sine locally. As a portability check also score QTP-03's
archived full and sine weights on these new cases, including frozen deletion.

## Decision and uncertainty

Primary effect is full minus local refit in top-1 percentage points, equally
averaged across the 32 paired starts and three panels. Require a positive mean
on each panel and pooled lower 95% endpoint above zero for evidence of benefit.
A negative mean on each and upper endpoint below zero supports harm. Otherwise
call it unresolved. A loss from frozen deletion alone does not establish an
incremental benefit after refitting. Report full minus deletion, full minus
sine, local refit minus sine, deletion minus sine and local refit minus
deletion as secondary comparisons. Report two-sided, marginal intervals,
without familywise or equivalence claims. No claim that the scalar gate's
effect proves a quantum advantage.

Use QTP-03's 10,000 crossed percentile bootstrap draws (seed 33091), resampling
32 starts and 512 root pairs per panel with replacement. Share the same seed
draw across panels and the same draws for every head. Report a paired t
interval over starts holding cases fixed, panel means, wins/ties/losses and
signed true-class probability margins on disagreements. Record pure-state
concurrence to check that the full gate can generate entanglement. Include
warm CPU times from ten-token prefix through all four scores and choice,
including recurrence and encoding. The teacher evaluates every direction.
There is no decoding speedup claim.
