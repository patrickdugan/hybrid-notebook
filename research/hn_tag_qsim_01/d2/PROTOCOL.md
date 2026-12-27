# Fez D2 · conditional CZ phase versus loss of contrast

[Motivating D1 result](../diagnostic/README.md) · [Circuit generator](design.py) · [Ordered manifest](plan.json) · [Decision code](analyze.py)

D1 found an excess error after eight consecutive CZ gates with the lower-index neighbor on each path. A single real-valued measurement cannot tell a phase rotation from loss of amplitude. D2 measures both quadratures, predicts unused depths and asks whether a midpoint inversion reduces the phase. This is a conditional Ramsey test of the whole sequence. It does not identify a unique gate error channel.

## Frozen execution

Use physical targets 1 and 7. Left pairs are (1,0) and (7,6), right pairs (1,2) and (7,8). Use a single existing non-billable IBM Open Plan instance, Fez only, job mode, no other outstanding job on that instance. Require at least 135 seconds on both usage counters and cap the job at 135 seconds. No fallback, paid routing, session, resubmission, adaptive stopping, twirling, mitigation, dynamical decoupling or postselection. Require supported instructions, no faulty wires or edges, 4 ns ticks, X at 24 ns, CZ at 68 ns, matched modeled durations within every target/mode/depth group, all circuit fingerprints intact, and estimate below cap. One SamplerV2 job, 784 PUBs × 384 shots = 301,056. Quick estimate 107.3696 seconds. Incomplete data yield no primary result.

- **Plain.** Initialize the target in zero and prepare both adjacent line neighbors in one, matching D1. Use H and a virtual Z phase of zero or π to prepare opposite equatorial states. For each of 2, 4, 6, 8, 12, 16, 24 and 32 CZs, compare left, right and a wait on the target lasting the same number of ticks. Include a common zero-depth baseline without CZ or wait. Even depths return the input ideally.
- **Echo.** At 4, 8, 16 and 32, insert target X halfway through and again at the end, including in the wait control. This should cancel a stable target Z phase accumulated equally in each half. These sequences have two additional X pulses. A recovery could also reflect other refocused Hamiltonian terms.
- **Ground.** At those same four depths keep both neighbors in zero, replacing their X preparation with equal delays. State dependence can help distinguish conditional interactions from a common target phase. Both neighbors change together.
- **Readout.** X uses H before Z readout. Y uses RZ(−π/2) then H. Only the target is read. In each block randomize matched groups and their component circuits with seed 73110. Reverse the full submission order in block two. Each signed setting therefore has 768 shots. The service's physical order is not guaranteed. Report both blocks.

## Inference fixed before collection

For each quadrature form half the difference of the two sign means, using outcomes +1 for zero and −1 for one. This removes a common additive readout offset while retaining attenuation. Save the half-sums and both block estimates. Use the complex pair S=X+iY for the selected edge and W for its matched wait. Report the argument of S times conjugate(W) and the ratio of magnitudes when W is nonzero. Treat angles near vanishing contrast as unstable.

Across 196 real coordinates use simultaneous Hoeffding rectangles. Under independent shots, each signed difference has radius sqrt(log(2·196/0.05)/768) = 0.108055 rounded upward. Clip component intervals to [−1,1]. Evaluate all corner pairs for real (dot) and imaginary (cross) parts of S times conjugate(W). A **phase hit** requires the cross interval to exclude zero or the dot interval to be negative throughout. This excludes an unknown nonnegative attenuation of W. A **loss hit** requires the largest possible edge magnitude below the smallest possible matched wait magnitude. Hits may overlap. Shared controls are allowed. Correlated shots or drift can invalidate nominal familywise 95% coverage.

For each edge, fit unweighted complex least squares to the plain sweep at depths 2, 4, 8 and 16. Use W(d) exp(−γd) and W(d) exp[(−γ+iθ)d]. Grid γ=0 to 1 in steps of 0.001 and θ=kπ/1024 for k=−512 through 511. Even depths identify θ modulo π. Evaluate complex RMSE on 6, 12, 24 and 32, using the measured wait at each test depth. Report signed phase per CZ and effective decay. These coefficients describe a simple model, without gate fidelity or confidence interpretations.

1. **Rotation supported** requires at least two plain phase hits and held-out rotation RMSE below half the attenuation-only RMSE.
2. **Attenuation compatible** requires zero plain phase hits, at least two plain loss hits, attenuation-only test RMSE ≤0.12 and no more than 0.03 above rotation RMSE.
3. **Mixed or unresolved** covers all remaining outcomes. These model thresholds are diagnostic choices. The simultaneous guarantee applies to coordinate intervals.

Report an echo recovery at a depth when the echo dot is strictly positive throughout and either the plain dot is strictly negative throughout or the smallest absolute plain cross exceeds the largest absolute echo cross. Echo and ground probes are separate checks, excluded from both fits. A damped oscillation can include both coherent and stochastic contributions. Stochastic mixtures, leakage, neighbor relaxation, drift and control errors can mimic features of these models. No per-gate noise decomposition or unique cause will be claimed.
