# Fez D2 · The eight-CZ signal largely rotated into Y

27 December 2026 · [Pre-execution freeze](https://github.com/patrickdugan/hybrid-notebook/tree/5faa3b3080f89edd72d189e20ec829944716a453/research/hn_tag_qsim_01/d2) · [Protocol](PROTOCOL.md) · [Depth sweep](depths.csv) · [Fits](models.csv) · [Contrasts](contrasts.csv)

**Three of four edges showed a reproducible phase rotation.** The strongest effects were on 1–0 and 7–6, the left edges implicated in [D1](../diagnostic/README.md). After eight CZ gates the signals were 87.3° and 77.3° from their equal-duration waits. A midpoint echo reduced those angles to 6.1° and −1.8°. Edge 1–2 rotated more slowly. The result for 7–8 was unresolved.

![Pooled Ramsey X and Y components and magnitudes on both targets, with matched waits and left-edge echoes](sweep.png)

## What D1 could not distinguish

D1 read a single component after eight nominally cancelling CZs. A small X projection can occur because a signal shrinks or because it changes direction. D2 measured X and Y independently, taking half the difference between opposite preparations to suppress a shared readout offset. With both neighbors prepared at one, the eight-CZ measurements were:

| Target | Equal wait (X, Y) | Left edge (X, Y) | Left magnitude / wait | Right edge (X, Y) |
|---|---:|---:|---:|---:|
| 1 | (0.689, −0.055) | (0.082, 0.648) | 0.946 | (0.661, 0.284) |
| 7 | (0.901, −0.048) | (0.250, 0.887) | 1.021 | (0.924, −0.046) |

The left-edge vectors retained most of their length as X fell. At 16 gates their X components were negative. At 32 gates both returned to positive X, with phase relative to waiting of −0.3° and −12.8°. Angles wrap at ±180°. A simple monotone loss of amplitude cannot reproduce this sequence. The small ratio above one is a sample estimate relative to a noisy reference.

## Frozen prediction test

We fitted the complex signal relative to each measured wait at depths 2, 4, 8 and 16. We then predicted depths 6, 12, 24 and 32 using their waits. The decay model permits a nonnegative exponential attenuation. The rotation model also permits a constant phase increment. Test RMSE is the root mean squared complex prediction error over the four unused depths. A rotation call required at least two resolved phase departures and an RMSE below half that of the decay model.

| Target–partner | Phase hits / 8 | Fitted rad per CZ | Decay RMSE | Rotation RMSE | Echo recovery depths | Frozen decision |
|---|---:|---:|---:|---:|---|---|
| 1–0 left | 7 | +0.19635 | 0.650 | 0.077 | 8, 16 | Rotation supported |
| 1–2 right | 6 | +0.05829 | 0.541 | 0.049 | 32 | Rotation supported |
| 7–6 left | 6 | +0.17487 | 0.864 | 0.227 | 8, 16 | Rotation supported |
| 7–8 right | 0 | −0.00614 | 0.099 | 0.041 | None | Mixed or unresolved |

**Limits and negative results.** The better numerical fit on 7–8 did not meet the phase-hit requirement. No edge met the separate attenuation-only criterion. Across 64 edge-versus-wait comparisons, no magnitude-loss interval excluded zero under the conservative simultaneous rule. Smaller stochastic losses remain possible. The constant rotation model missed the 7–6 signal at depths 24 and 32 by 0.270 and 0.355 respectively. Its relative improvement over decay does not establish a precise constant error angle.

## Echo, neighbor state and repeatability

Each echo applies target X at the midpoint and again at the end, including for its own wait. The ideal signal returns to its starting direction. Echo arms were excluded from fitting. The frozen recovery test used bounds on cross and dot products, independently of the fitted angles.

| Edge | Plain 8 | Echo 8 | Neighbors at zero, 8 | Plain 16 | Echo 16 | Plain 32 | Echo 32 |
|---|---:|---:|---:|---:|---:|---:|---:|
| 1–0 | 87.3° | 6.1° | 130.1° | −179.0° | 9.5° | −0.3° | 5.3° |
| 1–2 | 27.8° | 3.0° | 41.2° | 49.7° | 8.3° | 102.8° | 4.1° |
| 7–6 | 77.3° | −1.8° | 98.5° | 167.4° | 0.4° | −12.8° | −0.7° |
| 7–8 | 0.2° | 3.1° | −2.9° | −4.3° | 2.6° | −11.3° | 2.6° |

These angles describe each sequence relative to its own wait. The two submission blocks gave left-edge plain eight-gate angles of 83.5° and 91.0° on target 1, and 77.5° and 77.2° on target 7. Corresponding echoes gave 8.9° and 3.4°, and −0.2° and −3.4°. The effect persisted with the submission order reversed. Actual device order is not guaranteed. Changing both neighbors to zero changed the phase profiles. This comparison is descriptive because both neighbors changed together.

## Interpretation

A repeatable, refocusable phase component is a better explanation of the large D1 left-edge response than the tested attenuation model. The effective slopes are conditional sequence parameters modulo π because the sweep used even depths. They cannot be interpreted directly as calibrated two-qubit overrotation angles. The measurement also includes local phases, spectator interactions, neighbor relaxation, leakage and pulse scheduling. An echo can refocus several of these contributions. A mixture of coherent and stochastic processes is still plausible. D2 does not identify a unique noise channel, estimate gate infidelity, or account for the entire spin-chain discrepancy.

The [analysis](analyze.py) uses a 95% simultaneous Hoeffding rectangle over 196 signed coordinates with half-width 0.108055, assuming independent shots. Cross and dot extrema use all corner pairs. This bounds the hit tests. Angle point estimates, model selection cutoffs and RMSEs carry no separate 95% guarantee. Correlated samples or time-dependent drift can impair coverage.

## Execution and replay

One Open Plan SamplerV2 job ran on ibm_fez with 784 PUBs of 384 shots, 301,056 shots in total. The [preflight](preflight.json) matched all 34 timing groups, with 68 ns CZs and 24 ns X pulses. The quick estimate was 107.37 s and the live model estimated 78.07 s. IBM reported **82 charged seconds and 1.363466 resource units**, 78.138 s of circuit execution and 277.80 s from creation through completion. The configured limit was 135 usage seconds. No paid route, repeat submission, mitigation, twirling or postselection was used.

From the parent study directory with its [pinned dependencies](../requirements.txt), run:

```sh
python d2/test_d2.py
python d2/replay.py
python d2/plot.py
```

The offline audit rebuilds the [ordered circuit hashes](plan.json), decodes [packed buffers](measurements.json), checks [SDK counts](counts.json), and reruns the [frozen analysis](analysis.json) and held-out prediction checks. The [component table](measurements.csv) includes both blocks and sign offsets. The [depth table](depths.csv) includes individual prediction errors. The [receipt](receipt.json) records timings and hashes without private identifiers. The [snapshot](calibration.json) records readout fields in physical order for sites 0–11. Offline replay verifies internal consistency. Authentication of the IBM record requires private account access.
