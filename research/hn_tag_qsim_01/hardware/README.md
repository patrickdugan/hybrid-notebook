# HN-TAG-QSIM-01 · Fez hardware results

27 December 2026 · [Frozen design](../PILOT.md) · [All estimates](comparison.csv) · [Job metrics](receipt.json) · [Counts](counts.json) · [Replay](verify.py)

**The job completed within budget and the experiment failed its bias screen.** Of 12 registered estimates, one was outside the limit, 11 were unresolved and none were certified inside. Mean X on four spins after two kicks was 0.03369 against the exact 0.26447. The simultaneous interval for the absolute bias was [0.15313, 0.30842], entirely above 0.12.

![Absolute errors and simultaneous intervals for all 12 hardware measurements, compared with the frozen snapshot sample](bias.png)

## Predictions and observations

The exact expectation is the primary target. The FakeFez column is the single noisy simulation sample frozen before hardware on a February 2025 snapshot. It provides a secondary comparison. The signed difference is hardware minus exact. All decisions use unrounded values.

| Spins | Kicks | Mean | Exact | FakeFez | Live Fez | Difference | Absolute bias interval | Decision |
|---:|---:|:---|---:|---:|---:|---:|:---|:---|
| 4 | 1 | Z | 0.28000 | 0.27466 | 0.10522 | −0.17478 | [0.09713, 0.25242] | Unresolved |
| 4 | 1 | ZZ | 0.07840 | 0.07975 | −0.05892 | −0.13732 | [0.05967, 0.21497] | Unresolved |
| 4 | 1 | X | 0.20128 | 0.19995 | 0.01953 | −0.18175 | [0.10410, 0.25939] | Unresolved |
| 4 | 2 | Z | −0.05346 | −0.04639 | −0.15747 | −0.10401 | [0.02637, 0.18166] | Unresolved |
| 4 | 2 | ZZ | 0.25463 | 0.23079 | 0.13574 | −0.11889 | [0.04124, 0.19654] | Unresolved |
| 4 | 2 | X | 0.26447 | 0.25293 | **0.03369** | **−0.23077** | **[0.15313, 0.30842]** | **Outside** |
| 6 | 1 | Z | 0.28000 | 0.27360 | 0.17090 | −0.10910 | [0.03145, 0.18675] | Unresolved |
| 6 | 1 | ZZ | 0.07840 | 0.07480 | −0.00234 | −0.08074 | [0.00310, 0.15839] | Unresolved |
| 6 | 1 | X | 0.18235 | 0.17741 | 0.05518 | −0.12718 | [0.04953, 0.20483] | Unresolved |
| 6 | 2 | Z | −0.01139 | −0.01807 | −0.07373 | −0.06234 | [0, 0.13999] | Unresolved |
| 6 | 2 | ZZ | 0.23061 | 0.20273 | 0.14492 | −0.08569 | [0.00804, 0.16334] | Unresolved |
| 6 | 2 | X | 0.25206 | 0.23454 | 0.13184 | −0.12023 | [0.04258, 0.19787] | Unresolved |

All 12 live point estimates fell below their exact means. Mean absolute discrepancy was **0.12773** on Fez and **0.00979** for the frozen snapshot sample. Both offline rehearsals had passed all 12 checks. The snapshot substantially understated the discrepancies observed in this job. These averages are descriptive. Z and ZZ share shots, and all eight circuits share the device and execution window.

**Decision rule.** The [original analysis](../pilot.py) treats each whole shot as one bounded observation. With independent shots, Hoeffding's inequality and a union bound give simultaneous coverage of at least 95% across 12 means with radius 0.0776472021. For an absolute gap $g$ and radius $h$, the interval is $[\max(0,g-h),\min(2,g+h)]$. The screen fails if any lower endpoint exceeds 0.12. An unresolved interval crosses the limit. The experiment does not independently establish shot independence. Temporal correlation or drift could undermine nominal coverage.

## Resource predictions and execution

One real SamplerV2 job on `ibm_fez` used the explicitly selected IBM Open Plan with no alternate instance or paid fallback. The live check found no pending jobs on that instance and sufficient remaining free capacity immediately before submission. The service received a 15-second maximum execution time. No duplicate submissions, retries, mitigation, twirling, dynamical decoupling, postselection or extra calibration runs were used.

| Quantity | Forecast or requirement | Observed |
|:---|:---|:---|
| QPU usage | 7.7344 s quick estimate, 15 s cap | **7 charged seconds** and **0.106061 RU** |
| Circuits and sampling | 8 × 2,048 shots | 16,384 shots in a single returned chunk |
| CZ counts for (4,1), (4,2), (6,1), (6,2) | 6, 12, 10, 20 per basis | 6, 12, 10, 20 in compiled circuits |
| CZ depths in the same order | 4, 8, 4, 8 | 4, 8, 4, 8 in compiled circuits |
| Active-wire instructions and readout | Exact match to frozen QASM | 8 of 8 matched |
| Maximum phase-aligned ideal vector error | Below 0.0000000001 | $7.63\times10^{-15}$ |

The [preflight](preflight.json) records each active circuit hash, gate count and live target duration. Using the current target durations of 2.148–2.636 microseconds, 250-microsecond default repetition delay and a two-second overhead gave a second, pre-submission estimate of 6.13519 seconds. The frozen quick estimate was 0.7344 seconds high and this second estimate was 0.86481 seconds low relative to IBM's integer seconds field. The service also reported 4.247522048 seconds in `circuits_execution_time_ns`. Creation to completion took 9.235519 seconds, including the queue. These represent different clocks. IBM reports [service usage](https://quantum.cloud.ibm.com/docs/en/ibm-quantum-compute/estimate-job-run-time) and [resource units](https://quantum.cloud.ibm.com/docs/en/ibm-quantum-platform/plans-overview) separately. Both usage fields are transcribed directly.

The compiler cost predictions held here, while compactness and small ideal simulation errors provided no guarantee of small hardware bias. The primary reference is an exact discrete circuit, with no MPS or Trotter error. The residual includes sampling and physical execution effects. The data cannot assign a unique contribution to state preparation, specific gates, readout or drift.

### Exploratory site check

For one kick, every site's ideal Z is 0.28 because the final diagonal interactions commute with Z. In the four-site measurement the means in physical order were [0.2881, −0.3955, 0.2412, 0.2871]. At six sites they were [0.2773, −0.4277, 0.2871, 0.3125, 0.2754, 0.3008]. Site 1 stands out on both chains. This post hoc observation cannot diagnose the device or explain the two-kick X failure on its own. All sites were retained. There was no follow-up job.

## Evidence and replay

The [frozen study](https://github.com/patrickdugan/hybrid-notebook/tree/16fbe177f36fb669d680932fd83f685721366b4a/research/hn_tag_qsim_01) remains byte-for-byte intact. The offline status in its plan describes the earlier freeze. This directory records the subsequent authorized execution. The live compiler used the same seed, optimization level zero, no routing, physical labels starting at zero, no fractional gates and full 156-wire ISA circuits. Each compact export matched the corresponding frozen file before submission. These are compiler checks, independent of any internal device transformations.

The service marked the job done at 15:04:57 UTC. Local serialization of the SDK result object failed after completion. A read-only retrieval of that same job provided the original packed measurement buffers and decoded results. The [receipt](receipt.json) retains hashes of the job identifier and raw response. Account identifiers, the job identifier and private service records remain local. The released [measurement buffers](measurements.json) preserve all shots in returned circuit order without credentials. Their decoded histograms matched Qiskit's output and every bitstring matched the SDK's shot list locally.

From the parent study directory, the first command uses only Python 3.12's standard library. The other commands use the [study dependencies](../requirements.txt). None submits a job.

```sh
python hardware/verify.py
python pilot.py analyze --counts hardware/counts.json
python audit.py
```

The independent decoder expands the packed bits, checks all eight histograms against [counts.json](counts.json), reconstructs means from exact rational expressions, and compares all estimates, intervals and classifications with [analysis.json](analysis.json). It also checks frozen QASM digests and the published table. These checks establish internal consistency. They do not independently authenticate IBM's private service records. [plot.py](plot.py) renders the figure from the CSV.
