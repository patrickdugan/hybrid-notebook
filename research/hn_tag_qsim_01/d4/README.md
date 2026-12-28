# Fez D4 · Combined treatment recovered four-spin mean X on the original path

28 December 2026 UTC · [Pre-execution freeze](https://github.com/patrickdugan/hybrid-notebook/tree/932e02cf310c61b7d1f78d1bffe78e8fc9b28199/research/hn_tag_qsim_01/d4) · [Protocol](PROTOCOL.md) · [Measurements and predictions](comparison.csv) · [Decisions](analysis.json)

**On qubits 0–3, readout symmetrization with phase compensation raised mean X from 0.02336 to 0.18785.** The exact target was 0.26447. The combined result still fell short by 0.07662, but its simultaneous upper error bound was 0.10075, inside the frozen 0.12 tolerance. All five controls failed. The combination beat each control on absolute error.

**On qubits 6–9 the combination made accuracy worse.** Mean X moved from 0.27523 to 0.32705. Both passed, but the increase in absolute error was resolved. The recovery applies to the original path and this observable in this run.

![D4 estimates on the original and control paths with joint intervals, the exact target, tolerance band and D3 forecasts](comparison.png)

## Equal-shot comparisons

[D3](../d3/README.md) suggested a possible recovery in a secondary analysis. D4 promoted that estimate to a prespecified endpoint and used new samples for each condition. Each estimate uses 24,576 shots across four blocks. Direct readout uses all shots as measured. Symmetrization uses 12,288 direct shots and 12,288 with a terminal X on every qubit, reversing the sign of each inverted shot's score. The two estimates share no samples.

Phase −θ applies the [D2](../d2/README.md) compensation at supported CZ gates. Phase +θ reverses the sign at the same positions. D3 forecasts were locked before submission and play no part in D4 decisions.

| Path | Condition | D3 forecast | D4 mean X | Absolute error bounds | Decision |
|---|---|---:|---:|---:|---|
| A | Original | 0.08911 | 0.02336 | [0.21698, 0.26524] | Fail |
| A | Symmetrization | 0.15271 | 0.11025 | [0.13009, 0.17834] | Fail |
| A | Phase −θ | 0.13542 | 0.09894 | [0.14140, 0.18966] | Fail |
| A | **Phase −θ + symmetrization** | 0.20083 | 0.18785 | [0.05249, 0.10075] | Pass |
| A | Phase +θ | 0.02364 | -0.05693 | [0.29726, 0.34552] | Fail |
| A | Phase +θ + symmetrization | 0.08266 | 0.02690 | [0.21344, 0.26170] | Fail |
| B | Original | 0.26591 | 0.27523 | [0.00000, 0.03489] | Pass |
| B | Symmetrization | 0.25977 | 0.26520 | [0.00000, 0.02486] | Pass |
| B | Phase −θ | 0.33590 | 0.34224 | [0.05365, 0.10191] | Pass |
| B | **Phase −θ + symmetrization** | 0.31891 | 0.32705 | [0.03845, 0.08671] | Pass |
| B | Phase +θ | 0.18953 | 0.19230 | [0.04803, 0.09629] | Pass |
| B | Phase +θ + symmetrization | 0.18549 | 0.18416 | [0.05617, 0.10443] | Pass |

## How much did the combination help?

Gain is the control's absolute error minus the combination's absolute error. Positive gain favors the combination. Recovery required a failing original, a passing combination and positive lower bounds for all five gains. Only path A met all three criteria.

| Control | A gain [bounds] | B gain [bounds] |
|---|---:|---:|
| Original | +0.16449 [+0.13037, +0.19861] | -0.05182 [-0.08594, -0.01769] |
| Symmetrization | +0.07760 [+0.04347, +0.11172] | -0.06185 [-0.09597, -0.02772] |
| Phase −θ | +0.08891 [+0.05478, +0.12303] | +0.01520 [-0.01893, +0.04932] |
| Phase +θ | +0.24477 [+0.21065, +0.27890] | +0.00958 [-0.02454, +0.04371] |
| Phase +θ + symmetrization | +0.16095 [+0.12683, +0.19507] | +0.01772 [-0.01640, +0.05184] |

The joint 95% Hoeffding screen covers 12 means and the sums and differences used in 10 comparisons. Radii are 0.02413 for means and 0.03412 for gains. The bounds assume independent shots. Correlated samples could compromise coverage. Submission blocks need not reflect actual execution order. The four A combination estimates were 0.18758, 0.19897, 0.17879 and 0.18604.

## What changed at each site?

| Condition on A | Site 0 | Site 1 | Site 2 | Site 3 |
|---|---:|---:|---:|---:|
| Exact | 0.23209 | 0.29684 | 0.29684 | 0.23209 |
| Original | 0.20964 | -0.19035 | 0.03109 | 0.04305 |
| Symmetrization | 0.17725 | 0.19295 | 0.04321 | 0.02759 |
| Phase −θ | 0.20418 | -0.24080 | 0.22168 | 0.21069 |
| **Phase −θ + symmetrization** | 0.18913 | 0.14811 | 0.22868 | 0.18547 |

In all-zero controls, physical qubit 1 returned one in **42.07%** of shots, compared with 0.74% for qubit 7. On all-one inputs they returned zero in 3.39% and 2.29%, respectively. These observations include preparation and measurement errors. Symmetrization shifted site 1 upward. Phase compensation raised sites 2 and 3, which remained low under symmetrization alone. Site estimates and basis checks are descriptive.

These changes are consistent with complementary effects. They do not establish synergy or identify a unique error mechanism. A stable additive readout offset cancels in the half-difference, while attenuation and flip errors can remain. The full state and individual sites have no recovery guarantee.

The phase-only model predicted 0.26447 for the combination on both paths. It overpredicted A by 0.07662 and underpredicted B by 0.06258. The D3 forecasts missed those two values by only 0.01298 and 0.00814. The correction also changes the noiseless observable to 0.33735 on A and 0.33636 on B. The hardware result gives no general license to apply the correction on a new layout. The [CSV](comparison.csv) records all residuals, site estimates, raw part means by site and block results.

## Resources and independent replay

One Open Plan SamplerV2 job on ibm_fez returned **344,064 shots** from 112 circuits. The 96 science circuits used 12 CZs each. The other 16 were basis controls. The [live timing model](preflight.json) gave 2.636 µs per direct science circuit and 2.660 µs per inverted circuit, plus a 250 µs repetition delay. The phase choices matched at fixed readout. No paid fallback, second submission, automatic twirling, dynamical decoupling, postselection or fitted correction was used.

| Quick estimate | Live estimate | Circuit execution | Charged time | Cap | Elapsed |
|---:|---:|---:|---:|---:|---:|
| 122.42 s | 88.88 s | 89.24 s | 92 s (1.526114 RU) | 135 s | 107.73 s |

From the study directory with [pinned dependencies](../requirements.txt), run

```sh
python d4/design.py
python d4/test_d4.py
python d4/replay.py
python d4/plot.py
```

The replay rebuilds the [ordered plan](plan.json), checks native circuit signatures against D3, decodes [packed samples](measurements.json), checks [SDK histograms](counts.json), independently scores the bitstrings by population count and reproduces the decisions and CSV. The [receipt](receipt.json) includes job timing and private-record hashes. [Calibration fields](calibration.json) are ordered by physical sites 0–11. Offline verification establishes internal consistency. Authenticating the IBM record requires account access.
