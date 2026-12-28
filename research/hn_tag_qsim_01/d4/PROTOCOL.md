# Fez D4 preregistration · Phase compensation with readout symmetrization

Can the descriptive [D3](../d3/README.md) half-difference result for the compensated circuit replicate as a primary endpoint with independent, equal-shot controls? Use fresh samples only. Layout A (0–1–2–3) is primary. B (6–7–8–9) checks transfer and possible harm on the previously successful path. B cannot substitute for A.

## Six conditions per path

Cross the original two-kick [circuit](../pilot/strong-4-2-X.qasm), compensation and opposite sign with direct and symmetrized readout. Reuse [D3's native circuits](../d3/design.py), verified by full instruction signatures. On logical site 1 insert virtual RZ(−θ) for compensation or RZ(+θ) for the sign control immediately after each supported CZ. Use [D2's frozen slopes](../d2/models.csv) on A left and right (0.196350 and 0.058291 rad) and B left (0.174874 rad). Skip unresolved B right. All science circuits have 12 CZs. No fitting, echo or routing.

Each cell has two separately sampled parts per block. Direct uses two unflipped parts. Symmetrized uses one unflipped part and one with X on all four sites before measurement, adding 24 ns. Score each bitstring as 1 − popcount/2 and negate that score only for the flipped part. Equivalently take half the difference of the two raw means for symmetrization, half their sum for direct. No sample reuse across cells. This removes a stable additive offset under an affine readout model. Attenuation, drift, context dependence and flip errors can remain. The intervention includes the terminal pulse cost.

The [plan](plan.json) includes historical D3 estimates as fixed forecasts, exact noiseless values and D2 phase-only predictions. Ideal terminal inversion followed by sign reversal leaves predictions unchanged. Phase corrections themselves change the noiseless circuit. Report all residuals descriptively. Record per-site and block estimates plus separate all-zero and all-one controls on each path. No inversion of an assignment matrix, postselection, data-dependent weights or replacement of the primary estimator.

## Decision rule

Compare all 12 new means with the original exact X target 0.264465030316032 and tolerance 0.12. For each path separately compare minus.sym with all five alternatives (original, symmetrization alone, phase alone and both opposite-sign controls). Gain equals absolute error of the control minus absolute error of the combination.

Use one simultaneous 95% Hoeffding family over the 12 means and both sums and differences of centered means for 10 comparisons. With independent bounded shots, n = 24,576 per cell and h = sqrt(2 log(2 × 32 / 0.05) / n), use h for each mean and sqrt(2) h for each gain. As in [D3](../d3/PROTOCOL.md), |a| − |b| is max(min(a+b,a−b), min(−a−b,−a+b)), so joint bounds on the two linear forms suffice. Overlapping comparisons are allowed. Correlated shots could compromise coverage.

* Pass when absolute error plus h ≤ 0.12. Fail when absolute error minus h > 0.12. Otherwise unresolved.
* Threshold crossing requires fresh original direct failure and a combination pass. Recovery additionally requires strictly positive lower gain bounds versus **all five** controls on that path. Report any crossing without full recovery. No historical substitution if the baseline fails to reproduce.
* The claim concerns this mean only. No inference of synergy, calibrated CZ error, general state recovery or readout-only causation.

## Execution guard

Four blocks each contain 24 science circuits plus four basis controls. Shuffle the first and third with one seeded generator (73112), reverse each for its successor. Actual device ordering is unknown. Submit all 112 circuits at 3,072 shots each (344,064 total) once on active ibm_fez, with compatible live instructions, 68 ns CZ, 24 ns X and equal durations across phase choices at fixed layout and flip. Reject incomplete data. Disable automatic twirling and dynamical decoupling. Require a unique pinned Open instance, no pending account jobs, at least 135 free seconds and 2.25 RU, both quick and live estimates within the 135-second job cap. No resubmission or paid fallback.

From the parent study directory run `python d4/design.py` and `python d4/test_d4.py` to verify the plan offline.
