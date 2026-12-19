# Three-body forward simulation: a deferred QPU pilot

**Status:** protocol note only. No circuit compiled, simulator run, hardware job submitted, or compute reserved.

## Question

On small, benign planar three-body fixtures, can a finite quantum simulation reproduce a predeclared final-distance gap after encoding, discretization, and measurement error are counted?

[Doron-Arad and Mossel, *The Three-Body Problem is Computationally Hard*, v1](https://arxiv.org/abs/2612.22767v1) prove PSPACE-hardness of forward distance prediction on their promised input family. This pilot does not attempt those hardness instances. A fixed physical evolution time does not make preparation or readout cheap. The paper does not establish one-wayness, preimage hardness, quantum advantage, or the security of a primitive. This lane has no cryptographic targets.

## CPU-first baseline

1. Freeze a small panel of bounded, collision-free Newtonian trajectories with comparable initial scales. Include a nearly decoupled two-body control and a genuinely coupled three-body pair with the same measurement time and clearly separated endpoint distances. Include an intentionally ambiguous case near the decision threshold; require abstention when error bars straddle it. Record masses, rational initial conditions, units, measurement time, minimum separation, and the predeclared threshold and error budget.
2. Compute reference trajectories using step refinement and an independent numerical cross-check. Record endpoint agreement, changes under finer precision, and energy and angular-momentum drift. Report convergence evidence as numerical evidence, not an interval proof.
3. Freeze a minimal finite representation and compare its ideal output with the continuous reference. Separate state-encoding, finite-domain/discretization, and readout errors. If measuring a quantum distribution, predeclare the scalar distance statistic and uncertainty interval; do not substitute a different observable after inspecting outcomes.
4. Gate any later hardware trial on all unambiguous cases preserving their expected side of the threshold in ideal simulation and the ambiguous control abstaining. Noisy simulation must leave enough margin for a useful hardware result within an explicitly approved shot and time cap. Record compiled width/depth, two-qubit gates, preparation and readout costs, shots, and uncertainty. If that margin or budget fails, keep the negative result and stop.

## Later hardware handoff

Check the then-available backend, calibration, and budget before submitting anything. If separately authorized, run only the frozen controls and minimal panel, record circuit and configuration hashes, and compare with the same classical reference and simulator outputs. Report measurement fidelity and total resource use, not speedup unless measured against a competitive end-to-end classical baseline.

## Separate numerical-linear-algebra cross-reference

For a PCA-based optimizer, [Tropp’s subsampled randomized Hadamard transform](https://arxiv.org/abs/1011.1595) is the relevant control. An orthogonal mixer alone preserves the singular spectrum; any computational savings come from sketching or a cheaper structured transform, not from improved exact PCA. Compare a candidate native-width sign transform with padded Walsh–Hadamard, a Gaussian sketch, and exact PCA at equal target rank and sketch budget. Record total transform and basis-lift cost, subspace error, and the resulting update-direction error. The existence of a Hadamard matrix at a given order does not supply a fast multiply; this experiment does not require the general conjecture.

This is a methodological comparison, not a proposed speedup for three-body evolution.
