# IX-42q · Fez matched native phase tomography

The IX-41q singleton anomaly **recurred**. The original 3π/4 X
sequence measured **−0.382812** on exact replay, against an ideal
of −0.707107 and the earlier result of −0.347656. The new
matched full sequence gave **−0.398438**, while the shallow
control gave **−0.679688**. The raw estimates and registered
contrast intervals support a full-circuit effect. Both
replay-minus-matched contrasts also include zero, leaving a
difference between the two full native sequences unresolved.

One Fez job, `dcb4qvq47qes73bm5oo0`, completed all **8,192
shots**, billed **4 QPU seconds**, and left **130 seconds**.
[Job and finalized billing](results/usage.json)

## Frozen circuits and live gates

The pinned independent CPU preflight checked all 14 new circuits.
Qiskit then verified all 16 compact statevectors, including the
two physical historical replays. The original mapping
`[136, 145, 123, 142, 144, 146, 143]` was retained, with
ancilla readout on 143. Each of the eight matched templates
has the same ordered operands and **30 CZs** at depth 147.
Each historical replay has 25 CZs. The shallow and Z readout
controls have zero CZs. The encoder preserved all registered
instructions, including the 40 zero-angle RZ instructions across
the eight matched templates. No reoptimization or rerouting
was performed. The installed Runtime client's executor conversion
preserved the ordered instruction fingerprints, with no assertion
about server pulse-level equivalence.

Fez's calibration timestamp was **2026-12-07 12:59:50 UTC+08:00**.
All frozen target instructions were supported. The live estimates
were **4.0893 s** from the dependency schedule, **4.0930 s** with
serial gate time, and **5.3672 s** conservatively. The last
estimate uses the 350 µs per-shot floor, two seconds of modeled
single-subjob overhead and 0.5 seconds of contingency. The
pre-submission balance was 134 seconds. The one submission
used the six-second limit, default repetition delay and
initialization, with no twirling or dynamical decoupling. The
submission transport allowed one POST with retries and redirects
disabled. [Native hashes and timings](results/preparation.json) ·
[Calibration](results/calibration.json) · [Frozen QPY](results/frozen/selected.qpy) ·
[IBM estimation method](https://quantum.cloud.ibm.com/docs/en/ibm-quantum-compute/estimate-job-run-time)

## Raw and affine-adjusted quadratures

The Z controls gave 0/512 readout errors on prepared zero and
7/512 on prepared one. Their point-estimate offset was
**+0.013672** and gain was **0.986328**. The affine entries apply
`(observed − offset) / gain` without clipping or fitting an
additional interval. Residual phase is observed angle minus the
target angle. Visibility is the length of the X/Y vector.
Values above one are possible for these unclipped finite-sample
estimates. [Per-circuit point estimates](results/diagnostics.json)

| Arm and phase | Raw X, Y | Raw visibility | Raw phase residual | Adjusted X, Y | Adjusted visibility | Adjusted phase residual |
| --- | --- | ---: | ---: | --- | ---: | ---: |
| Matched 0 | +0.7773, −0.2734 | 0.8240 | −19.38° | +0.7743, −0.2911 | 0.8272 | −20.60° |
| Matched π/4 | +0.6914, +0.3945 | 0.7961 | −15.29° | +0.6871, +0.3861 | 0.7882 | −15.67° |
| Matched 3π/4 | −0.3984, +0.6680 | 0.7778 | −14.18° | −0.4178, +0.6634 | 0.7840 | −12.80° |
| Matched π | −0.7422, +0.1680 | 0.7610 | −12.75° | −0.7663, +0.1564 | 0.7821 | −11.54° |
| Shallow π/4 | +0.7656, +0.6875 | 1.0290 | −3.08° | +0.7624, +0.6832 | 1.0237 | −3.14° |
| Shallow 3π/4 | −0.6797, +0.7422 | 1.0064 | −2.52° | −0.7030, +0.7386 | 1.0197 | −1.42° |

| Historical X sequence | IX-41q raw | IX-42q raw | IX-42q adjusted | IX-42q raw residual |
| --- | ---: | ---: | ---: | ---: |
| π/4 | +0.644531 | +0.644531 | +0.639604 | −0.062576 |
| 3π/4 | −0.347656 | −0.382812 | −0.401980 | +0.324294 |

## All 25 registered comparisons

The 95% simultaneous Hoeffding intervals apply to the raw tests
under independent shot and circuit draws. The readout-adjusted
common-rotation residual uses the registered linear contrast.
These intervals include neither drift nor calibration-model error.
**14 of 25** intersected their registered references.
[Raw counts at 512 shots per circuit](results/counts.json) ·
[Unrounded registered analysis](results/analysis.json)

| Comparison | Ideal | Observed | Simultaneous interval | Intersects |
| --- | ---: | ---: | --- | --- |
| Matched π/4 X | +0.707107 | +0.691406 | [+0.527140, +0.855673] | Yes |
| Matched π/4 Y | +0.707107 | +0.394531 | [+0.230265, +0.558798] | **No** |
| Matched 3π/4 X | −0.707107 | −0.398438 | [−0.562704, −0.234171] | **No** |
| Matched 3π/4 Y | +0.707107 | +0.667969 | [+0.503702, +0.832235] | Yes |
| Matched 0 X | +1 | +0.777344 | [+0.613077, +0.941610] | **No** |
| Matched 0 Y | 0 | −0.273438 | [−0.437704, −0.109171] | **No** |
| Matched π X | −1 | −0.742188 | [−0.906454, −0.577921] | **No** |
| Matched π Y | 0 | +0.167969 | [+0.003702, +0.332235] | **No** |
| Shallow π/4 X | +0.707107 | +0.765625 | [+0.601359, +0.929891] | Yes |
| Shallow π/4 Y | +0.707107 | +0.687500 | [+0.523234, +0.851766] | Yes |
| Shallow 3π/4 X | −0.707107 | −0.679688 | [−0.843954, −0.515421] | Yes |
| Shallow 3π/4 Y | +0.707107 | +0.742188 | [+0.577921, +0.906454] | Yes |
| Replay π/4 X | +0.707107 | +0.644531 | [+0.480265, +0.808798] | Yes |
| Replay 3π/4 X | −0.707107 | −0.382812 | [−0.547079, −0.218546] | **No** |
| Readout Z0 | +1 | +1 | [+0.835734, +1.164266] | Yes |
| Readout Z1 | −1 | −0.972656 | [−1.136923, −0.808390] | Yes |
| Matched − shallow π/4 X | 0 | −0.074219 | [−0.306526, +0.158089] | Yes |
| Matched − shallow π/4 Y | 0 | −0.292969 | [−0.525276, −0.060661] | **No** |
| Matched − shallow 3π/4 X | 0 | +0.281250 | [+0.048942, +0.513558] | **No** |
| Matched − shallow 3π/4 Y | 0 | −0.074219 | [−0.306526, +0.158089] | Yes |
| Matched X sum | 0 | +0.292969 | [+0.060661, +0.525276] | **No** |
| Matched Y difference | 0 | +0.273438 | [+0.041130, +0.505745] | **No** |
| Replay − matched π/4 X | 0 | −0.046875 | [−0.279183, +0.185433] | Yes |
| Replay − matched 3π/4 X | 0 | +0.015625 | [−0.216683, +0.247933] | Yes |
| Common-rotation residual with readout offset | 0 | −0.007812 | [−0.410181, +0.394556] | Yes |

## Interpretation

- **Phase rotation.** The two matched phase pairs have negative
  angle residuals before and after readout adjustment. Matched X
  sum and Y difference are both positive with intervals that
  exclude zero. The readout-adjusted common-rotation residual
  includes zero. The pattern is consistent with a clockwise
  rotation component, but this residual has a wide interval.
- **Visibility loss.** The matched phase-pair visibilities are
  about 0.78 after readout adjustment. Both raw registered phase
  pairs still admit unit length in their simultaneous X/Y
  rectangles. The matched π anchor gives a **raw** length upper
  endpoint of 0.9654 from its X/Y rectangle. This supports
  attenuation in that measured anchor under the sampling model.
  The affine point estimates do not identify a physical noise
  channel.
- **Readout bias.** The measured offset and gain change the
  estimates modestly. They leave the replicated 3π/4 feature
  and the clockwise matched residuals in place. An affine bias
  inferred from the two shallow Z controls is insufficient on its
  own, while readout behavior conditional on the full circuit
  remains unresolved.
- **Sequence dependence.** All four shallow quadratures
  intersect their ideals. The matched-minus-shallow π/4 Y and
  3π/4 X contrasts exclude zero. The anomaly survives both
  full sequences, and the two replay-minus-matched X intervals
  include zero. This supports association with the full routed
  circuits and leaves variation between their exact sequences,
  coherent gate error, correlated noise, and drift unresolved.

This is one finite CPU-checked, synthetic hardware experiment.
Run `python verify_results.py results` with Qiskit 2.6.2 to
rebuild the compact statevectors and independently replay the
frozen hashes, registered counts, and finalized billing offline.
