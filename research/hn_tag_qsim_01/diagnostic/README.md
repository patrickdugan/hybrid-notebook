# Fez D1 · What went wrong on qubit 1?

27 December 2026 · [Frozen protocol](https://github.com/patrickdugan/hybrid-notebook/tree/a99a28de00fceb3819fcea0ff682bc8983e14480/research/hn_tag_qsim_01/diagnostic) · [All 62 comparisons](contrasts.csv) · [Block results](summary.csv) · [Spin replay](spin.csv)

**Qubit 1 had a large, asymmetric error even when measured alone.** Copying a known zero to either neighbor before measurement localized much of the discrepancy to the target side. A separate eight-CZ test produced large additional errors on both qubits 1 and 7. The tested spectator changes had much smaller point estimates and none cleared the simultaneous threshold. This combination supports a substantial local readout or preparation problem and a separate sequence-dependent effect. Terminal counts cannot uniquely distinguish readout from initialization, leakage, relaxation or faults during the copy.

![Zero-input error probabilities and changes from matched controls on Fez](diagnostic.png)

## Baseline and copy controls

All percentages below use 2,048 shots per target and condition, pooled equally over two blocks. A zero-input error is a reported one. A one-input error is a reported zero.

| Measurement | Physical 1 | Physical 7 |
|---|---:|---:|
| Zero input, measured alone | 472/2,048 (23.05%) | 13/2,048 (0.63%) |
| One input, measured alone | 54/2,048 (2.64%) | 57/2,048 (2.78%) |
| Zero input, all four sites measured | 24.95% | 0.49% |
| Zero input, all twelve sites measured | 21.78% | 0.49% |
| Calibration snapshot, zero to one | 2.17% | 0.85% |

The isolated zero-input gap was **+22.41 percentage points** (simultaneous interval +16.23 to +28.59). For the opposite input the gap was −0.15 points (−6.32 to +6.03). Qubit 1's two isolated zero-input blocks gave 21.48% and 24.61%. The largest block difference among all 68 basis conditions was 4.79 points. In the [previous replication](../replication/README.md) qubit 1 gave 45.21% on the twelve-site zero control. The asymmetry persisted while its magnitude changed substantially. The [calibration snapshot](calibration.json) did not predict either magnitude. Avoid transferring a fixed correction between jobs.

For each [copy circuit](joint.csv), a CNOT copied the target's computational basis value to a neighbor initialized at zero. Both bits were measured. For a zero input on qubit 1, the joint outcomes were:

| Reporter | Both correct | Only target wrong | Only reporter wrong | Both wrong | Target minus reporter error, points |
|---|---:|---:|---:|---:|---:|
| Qubit 0 | 1,510 | 455 | 50 | 33 | +19.78 [11.04, 28.51] |
| Qubit 2 | 1,528 | 460 | 38 | 22 | +20.61 [11.87, 29.34] |

A wrong basis value present before an otherwise ideal copy should also appear on the reporter. Instead, target-only disagreements dominated with both reporters. This makes an explanation based solely on incorrect initial basis values less plausible. The paired comparison uses every shot. No reporter-based postselection was used.

## Incremental gate effects and crosstalk

Both neighbors were prepared at one for the phase probe. The target received a Hadamard before and after a 544 ns window. Each row compares eight nominally cancelling CZs against an equal wait. Left means the lower-numbered neighbor. Only the target bit was requested.

| Target, input | Wait error | Left-edge error | Left minus wait, points | Right minus wait, points |
|---|---:|---:|---:|---:|
| 1, zero | 25.34% | 59.81% | +34.47 [28.29, 40.65] | +4.25 [−1.93, 10.43] |
| 1, one | 3.86% | 36.08% | +32.23 [26.05, 38.40] | +2.44 [−3.74, 8.62] |
| 7, zero | 3.76% | 33.69% | +29.93 [23.75, 36.11] | −0.49 [−6.67, 5.69] |
| 7, one | 5.71% | 37.16% | +31.45 [25.27, 37.62] | −0.68 [−6.86, 5.49] |

The excess on edges 1–0 and 7–6 appeared even though the latter target had a low isolated baseline. The design estimates the effect of inserting this entire sequence relative to waiting. It cannot assign a per-CZ rate, rule out interference during the sequence, or attribute the original spin discrepancy to a particular edge. The left and right comparisons against waiting were registered separately. A direct left-versus-right test was not registered.

For target 1, input zero, the following differences were unresolved:

| Intervention minus control | Change in error, percentage points |
|---|---:|
| 32 target X pulses minus equal wait | +3.61 [−2.56, 9.79] |
| Neighbor X drives minus equal wait | +1.90 [−4.27, 8.08] |
| Neighbor drives minus distant drives | +1.46 [−4.71, 7.64] |
| Also measuring the two neighbors prepared at one | −0.05 [−6.23, 6.13] |
| Twelve-site readout minus isolated | −1.27 [−7.45, 4.91] |

None of the registered spectator-drive or readout-context contrasts excluded zero on either target or input. Small crosstalk remains possible. The service may multiplex measurements internally even when the requested masks differ. No pulse-level isolation or general absence of crosstalk follows.

## Did the assignment model explain the four-spin X failure?

The exact four-spin two-kick mean X is 0.26447. The [frozen affine model](PROTOCOL.md) uses the four-site zero and one controls, separately for each site. The terminal flip adds X gates on all four wires. The half-difference of the direct and flipped answers cancels a constant additive offset under that model but leaves attenuation and any flip-gate errors. All values here are descriptive.

| Path | Direct | Control prediction | Direct minus prediction | Flipped | Half-difference |
|---|---:|---:|---:|---:|---:|
| 0–3 | 0.10205 | 0.18674 | −0.08469 | −0.21362 | 0.15784 |
| 6–9 | 0.26709 | 0.27072 | −0.00363 | −0.24268 | 0.25488 |

On qubit 1 the flip midpoint (−0.20557) was close to the control intercept (−0.22461). Its half-difference was 0.30518 against ideal 0.29684. Yet physical sites 2 and 3 gave half-differences of just 0.04297 and 0.01318 against ideals 0.29684 and 0.23209. **Removing a common offset on qubit 1 cannot recover the chain result.** The direct path means by block were 0.10449 and 0.09961 on 0–3, and 0.28516 and 0.24902 on 6–9. There was no correction, re-selection or retest.

## Execution and audit

The [design](design.py), [ordered circuit hashes](plan.json) and [analysis](analyze.py) were committed and pushed at `a99a28d` before the job. One IBM Open Plan SamplerV2 job on ibm_fez completed all 140 PUBs in one returned chunk, 1,024 shots each. The [quick estimate](plan.json) was 52.176 s and the [live instruction estimate](preflight.json) 38.13093 s. IBM reported **40 charged seconds, 0.658271 resource units**, 37.11545 s of circuit execution and 84.78 s elapsed. The server limit was 75 seconds of usage. No paid fallback, extra runs, twirling or mitigation.

Seven of 62 registered intervals excluded zero. They cover the isolated zero-input comparison, two copy comparisons and four left-edge comparisons. The other 55 were unresolved. The [protocol](PROTOCOL.md) uses simultaneous 95% Hoeffding bounds assuming independent shots. Different PUBs can share hardware drift, and repeated shots may be correlated. Nominal intervals then require caution. The two blocks reverse submission order. The analysis does not assume a guaranteed physical execution order.

Run from the parent study directory with [the pinned dependencies](../requirements.txt):

```sh
python diagnostic/test_analysis.py
python diagnostic/replay.py
python diagnostic/plot.py
```

The replay rebuilds the circuit signatures, unpacks [the returned measurement buffers](measurements.json) and compares all 143,360 shots as histograms against [SDK counts](counts.json). It reproduces the [locked analysis](analysis.json), including block frequencies and all four tables. The [receipt](receipt.json) includes job and raw-response hashes. Private identifiers remain local. Offline checks verify internal consistency and do not authenticate the private IBM record.
