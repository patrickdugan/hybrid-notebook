# Fez D5 preregistration · Replication after a calibration update

## What counts as replication

Use one new job after ibm_fez reports a calibration timestamp strictly later than 2026-12-27 11:57:08 UTC. This timestamp is recorded in [D4 preflight](../d4/preflight.json) and was confirmed against the D4 job. Check the D5 job's own properties after collection. If the job epoch cannot be confirmed, report the comparisons and withhold any cross-epoch claim. No resubmission.

A later snapshot documents an update. It need not imply a measurable change in a specific path. For each layout separately, report which physical sites changed in the three IBM readout fields and test for changes in same-job all-zero and all-one error rates relative to D4. Call measured control drift only when at least one of that layout's eight intervals excludes zero. An epoch replication with unresolved control drift supports repeatability after an update, with no claim of resilience to measured readout drift. These controls include preparation, measurement and context. They cannot identify the cause of a change.

## Matched design

Rebuild and verify all 112 [D4 circuits](../d4/plan.json) and keep their layouts, native instruction hashes, shot counts, measurements and phase angles fixed. Reorder the 28 circuits in each block with seed 73113. Shuffle blocks 1 and 3 independently and reverse each for its successor. Device order is unknown. All 344,064 classified shots must be present. No tuning against the new calibration, automated twirling, dynamical decoupling, postselection or pooling with D4.

Each path uses the [D4 factorial design](../d4/PROTOCOL.md). Cross no phase adjustment, the D2 correction (−θ) and the opposite sign (+θ) with direct or symmetrized readout. Every science estimate uses its own 24,576 shots. Give each bitstring score 1 − popcount/2. For symmetrization reverse the sign on the half with terminal X gates. Each all-zero and all-one control has 12,288 shots per path. The [plan](plan.json) fixes historical D4 forecasts, ideal and phase-only predictions. Compare them descriptively.

## Locked decisions

The exact two-kick mean X is 0.264465030316032. Use tolerance 0.12. For each path, compare the combination (−θ with symmetrization) against each of the five controls. Gain is control absolute error minus combination absolute error. Preserve both path-specific outcomes, even if they reverse.

* **Recovery on either path** requires a fresh original failure, a combination pass and strictly positive lower gain bounds against all five controls. This is the D4 pattern for A (0–1–2–3).
* **The D4 pattern for B** (6–7–8–9) requires the original and combination both to pass, with the combination less accurate than the original and than symmetrization alone (both upper gain bounds negative). B had no D4 failure to recover.
* Report whether each pattern recurs after a confirmed update. Require both patterns to claim a full two-path replication. Additionally require resolved control drift on that same path for a replication across measured drift. Report any partial, negative or unresolved findings. No claim of general mitigation, causal channel identification or state recovery.

Use a single 95% Hoeffding family assuming independent shots. Include 12 D5 means, the 20 sums and differences of centered means behind 10 gains, and 16 D5 minus D4 basis error contrasts. The radius for each new mean is h = sqrt(2 log(2 × 48 / 0.05) / 24576). Use sqrt(2) h for gains by [D4's bound](../d3/PROTOCOL.md). Use sqrt(0.5 log(2 × 48 / 0.05) × (1/12288 + 1/12288)) for each basis probability change. For the mean, pass when absolute error plus h ≤ 0.12, fail when absolute error minus h > 0.12, otherwise unresolved. This wider family supersedes D4's numerical radii for D5 only. The control comparisons use the complete set of D4 basis rates. Their uncertainty is a repeated-sampling bound across both datasets. Correlated shots or data-dependent selection of runs may invalidate coverage.

## Budget and execution

Use the first eligible newer calibration seen while checking. Submit at most once on the unique, explicitly pinned IBM Open instance, active real ibm_fez only. No pending account jobs, no paid route or backend substitution. Verify supported healthy wires, nominal CZ and X durations of 68 ns and 24 ns, and duration matching within each layout and flip group. Require at least 120 free seconds and 2 RU at submission. Set max_execution_time to 110 s. Stop on a failed or incomplete attempt.

The generic 350 µs per shot estimate is 122.42 s including overhead, above the initial free time. Use the more specific live duration check for these exact circuits. D4 took 92 charged seconds with 88.88 s modeled and 89.24 s circuit execution. Require 2 s plus the sum of per-circuit (target duration + live repetition delay) × shots to be at most 95 s. This leaves 15 s between the model limit and the job cap, then at least 10 s between the cap and available time. Record modeled, circuit, elapsed and charged usage separately.

Run `python d5/design.py` and `python d5/test_d5.py` from the parent study directory without account access.
