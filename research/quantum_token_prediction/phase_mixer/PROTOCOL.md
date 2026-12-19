# QTP-02 | Frozen protocol

Base [QTP-01](https://github.com/patrickdugan/hybrid-notebook/tree/d5f5f7d4d39b508b0c85f8d3c3fd98caee7f8cab/research/quantum_token_prediction) proposed exhaustive greedy-token agreement. This is a smaller independent readout experiment. There is no native model, transfer test, cryptographic task or search oracle.

## Question fixed before fitting

Does a single diagonal phase layer improve **confirmation top-1** over both learned classical predictors and a separately trained circuit without phases? Require positive paired differences with lower endpoints above zero for all three comparisons (two-sided 95% percentile intervals, 10,000 resamples of common held-out rows with replacement). Report unadjusted intervals for each comparison. The claim requires their conjunction. Dev chooses one fit per family by highest top-1, breaking ties by lower dev cross-entropy then lower seed. No confirmation tuning. Report all seed pairs as a stability check, not independent data. The extra long-prefix split is descriptive only.

## Data contract

* Four possible next tokens in order east, north, south, west. This cyclic geometry puts opposite directions at opposite corners of the two-bit square. First maximum wins every tie. Each prefix starts from zero. Add each unit step to (x,y) and update (u,v) by halving toward zero and adding 64 times the step. The frozen 4-integer state is sufficient.
* Forecast motion with inertia and a restoring force that strengthens away from the origin. Let (a,b) = (u,v) − (x²+y²)(x,y). The integer teacher evaluates all four directional projections (a,b,−b,−a). Gap is the largest minus second-largest score. Report ties, gaps 1–8 and larger gaps separately. This cheap exhaustive teacher is also an exact timed reference. No learned head gets its scores, gap, prefix, root or target as features.
* One prefix per six-token root, globally unique states. Train/dev/confirmation use 2048/512/1024 length-10 prefixes, with a separate 512 length-14 stress set. The CSV, digest and generator are committed before training. No added examples. Model inputs are (x/4,y/4,u/128,v/128). No fitted preprocessing.

## Readouts

1. **Phase**, 31 parameters. A 4→6 affine map gives two angles each for RY, RZ and RX. Start in |00⟩, apply both RY, both RZ, a learned scalar RZZ, then both RX. Measure both bits in Z, ordering the four outcomes by 2q1+q0. Score by Born probability.
2. **Classical mixer**, 31 parameters. Affine 4→3, tanh, affine 3→4, softmax. **Cheap scorer**, 20 parameters. Affine 4→4, softmax. Both compute all candidate logits. Equal parameter count does not equalize computation.
3. **No phase** removes the entire diagonal block (RZ and RZZ), leaving RY and RX. Evaluate both a surgical deletion with the other fitted angles held fixed (paired physical control), and a fresh 20-parameter fit (capacity of the reduced family). No replacement gates.
4. Train on labels only by exact mean negative log likelihood with an additive 1e−12 probability floor and L2 penalty 0.001 × ||weights||²/2, biases included. L-BFGS-B with analytic gradients, at most 200 iterations, independent initial coordinates N(0,0.45²), seeds 11, 23, 37, 41, 53, 67, 79, 97. Use the corresponding slices of phase initialization for the reduced model. Record convergence. No shot noise during fitting.

## Measurements and gate

* Run exact statevectors first. For each disagreement with phase, report both signed margins p(target) − max p(other), predicted top-two gaps, teacher gap, wins and both-wrong counts. Uncertainty is conditional on the chosen fits and fixture sampling design. Separately simulate 512 shots per input over 256 fresh repetitions to measure sampling sensitivity. Record full support costs including prefix update, encoding, four scores, selection, shots, fitting and controls. No decoding speedup claim.
* A **physical contrast** is distinct from a predictive win. Query the live backend and remaining free allowance for a reproducible phase versus held-angles deletion effect in either direction. Require the same nonzero sign on selected dev and confirmation, a paired confirmation 95% interval excluding zero, and that direction on confirmation for at least 6/8 initializations. Also check the same criterion versus the refit as a secondary trigger. Report both and keep the two tests distinct.
* If triggered, plan one batch on one physical pair. Use the first 16 confirmation disagreements with the triggering control in file order (held angles first if both trigger), or all if fewer. Run both circuits and four computational-basis readout checks, 512 shots each. This is a conditional contrast probe only. Compare mean target-probability difference with the ideal value and quantify sampling uncertainty. Preserve physical mapping, backend and job receipts. No retries, paid fallback or other QPU use. Require a verified upper bound on **total** usage ≤30 QPU s and ≤80% of verified free balance, with an active free instance. A point estimate or client timeout is insufficient. If any guard fails, stop at simulation and report unavailable fields explicitly.
