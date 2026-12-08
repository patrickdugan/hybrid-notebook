# NATIVE04 Fez result

The registered gate failed on the fixed seven-point synthetic group. The retained arm had more accepted outcomes than the reset-work arm in all six paired cases. Neither primary count threshold was reached. Both feedback controls passed.

| Registered criterion | Observed | Required | Decision |
| --- | ---: | ---: | --- |
| Retained-work accepted outcomes | 635 / 4,608 (13.78%) | 838 | Fail |
| Added accepted outcomes over reset work | 194 (4.21 percentage points) | 373 | Fail |
| Copy-zero exact outcomes | 729 / 768 (94.92%) | 615 | Pass |
| Copy-one exact outcomes | 654 / 768 (85.16%) | 615 | Pass |

Reset work accepted 441 / 4,608 (9.57%). The average uniform reference was 11.00%. The registered simultaneous 95% Hoeffding interval was **[0.60, 4.96] percentage points** for retained work minus uniform and **[1.13, 7.29] percentage points** for retained work minus reset work. Neither lower bound reached the preregistered five-point margin. The intervals assume independent bounded shots. Case-level counts are descriptive.

The feedback controls test elementary dynamic copying on this star. They do not isolate whether feedforward latency, accumulated gates, readout or other noise contributed to the primary failure. The coherence-breaking reset control is a sham. The comparison establishes no performance claim about an optimized alternative or any larger group.

## Execution and QPU accounting

IBM Fez job `dcc0gc4o36ts73d6io6g` used the preselected physical mapping `[3, 4, 16, 2]`, with qubit 3 as the center. One guarded POST submitted all fourteen PUBs in frozen order, each with 768 shots. The actual envelope requested a nine-second execution limit, initialization, default repetition delay and scheduler timing. Twirling and dynamical decoupling were disabled. The user explicitly approved the timing override and waived the proposed reserve for this job. The preflight timing scenarios were conditional estimates.

IBM reported one execution chunk of 4.588 seconds and 3.525 seconds for circuit execution. Finalized allocation charge was **6 QPU seconds**, from **59** available before submission to **53** remaining at collection. The provider parameters matched the submitted parameters exactly. All fourteen recursive fingerprints matched the frozen physical QPY, all shot totals matched, and scheduler traces were present for every PUB.

## Offline replay

Use Python with Qiskit 2.6.2, NumPy 2.3.5 and Qiskit Runtime 0.52.0. From the NATIVE04 directory, run the checks without account access.

```sh
tmp=$(mktemp -d)
python audit_archive.py live_fez_gate/native04-original.zip
python prepare_review.py --archive live_fez_gate/native04-original.zip --out "$tmp/admission"
python run_fez.py selftest
python analyze.py selftest
python -m zipfile -e live_fez_gate/native04-original.zip "$tmp/cpu"
python analyze.py analyze --bundle "$tmp/cpu" \
  --counts hardware_execution/counts.json --execution hardware_execution/execution.json \
  --out "$tmp/analysis.json"
diff -u hardware_execution/analysis.json "$tmp/analysis.json"
```

The original CPU ZIP remains in `../live_fez_gate/`. This directory includes unmodified provider results, raw ten-bit counts, submitted and provider-stored parameters, the physical QPY, recursive fingerprints, calibration, timing, submitted-job identity, finalized billing and registered analysis. The SHA-256 manifest covers each execution receipt except the manifest itself.
