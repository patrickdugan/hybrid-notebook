# IX-43q-R2: registered analysis of two independent execution windows

Hardware input: [commit 61b440c9c7027fa90eaad12b3ae059a222eb216d](https://github.com/patrickdugan/hybrid-notebook/tree/61b440c9c7027fa90eaad12b3ae059a222eb216d/paper/strategy9/ix43q_r2_attenuation/results). The fixed eight-contrast analyzer returns **attenuation=true, clockwise=true, counterclockwise=false**. Both jobs completed, 28,672 total shots, 12 QPU seconds billed, 110 seconds remaining. No new hardware use in this analysis.

## Registered simultaneous 95% region

| Contrast | Estimate | Interval |
|---|---:|---:|
| x0 | 0.9883 | [0.9352, 1.0414] |
| y0 | 0.0083 | [-0.0448, 0.0614] |
| x1 | 0.8550 | [0.8019, 0.9081] |
| y1 | -0.1055 | [-0.1585, -0.0524] |
| x2 | 0.6162 | [0.5631, 0.6693] |
| y2 | -0.1797 | [-0.2328, -0.1266] |
| dx | -0.2388 | [-0.3138, -0.1637] |
| dy | -0.0742 | [-0.1493, 0.0008] |

| Derived quantity | Estimate | Registered bound |
|---|---:|---:|
| Raw visibility 60–30 CZ | -0.2196 | [-0.3295, -0.1156] |
| Phase 30–0 CZ (deg) | -7.51 | [-14.9379, -0.5617] |
| Phase 60–30 CZ (deg) | -9.22 | [-19.1540, 0.0000] |
| Cross product x1*y2-y1*x2 | -0.0886 | [-0.1853, -0.0078] |

The primary attenuation gate passes. The secondary clockwise direction gate passes because the cross interval is strictly negative and both x rectangles lie in the positive half-plane. The frozen phase interval clamps its upper endpoint to zero on a negative cross bound; this is a deliberately conservative bound, not rounding. A tighter deterministic projection of the same region uses sin(delta)=cross/(|A1||A2|) and the maximum rectangle norms. Because the entire phase interval is within [-90,0] degrees, delta <= arcsin(cross_upper/(maxnorm1*maxnorm2)) = -0.6859 degrees. This is an additional projection, not a new registered criterion. Coverage is conditional on the fixed linear family and independent bounded shots; correlated draws and hardware systematics are outside it.

## Job-specific estimates (descriptive)

| Set | CZ | X | Y | Raw visibility | Angle (deg) |
|---|---:|---:|---:|---:|---:|
| Pooled | 0 | 0.9883 | 0.0083 | 0.9883 | 0.48 |
| Pooled | 30 | 0.8550 | -0.1055 | 0.8615 | -7.03 |
| Pooled | 60 | 0.6162 | -0.1797 | 0.6419 | -16.26 |
| Job 1 | 0 | 0.9873 | 0.0107 | 0.9874 | 0.62 |
| Job 1 | 30 | 0.8584 | -0.0957 | 0.8637 | -6.36 |
| Job 1 | 60 | 0.6797 | -0.1650 | 0.6994 | -13.65 |
| Job 2 | 0 | 0.9893 | 0.0059 | 0.9893 | 0.34 |
| Job 2 | 30 | 0.8516 | -0.1152 | 0.8593 | -7.71 |
| Job 2 | 60 | 0.5527 | -0.1943 | 0.5859 | -19.37 |

Both jobs show attenuation and clockwise rotation. Incremental visibility drops -0.1643 and -0.2734, phases -7.29 and -11.66 degrees. The pooled visibility multipliers for successive blocks are 0.8716 and 0.7451; they are descriptive, and not evidence for a constant scalar noise channel. Job 2 at 60 CZ is -0.1135 below job 1. Reported numerical instruction and qubit properties are identical across the two archived calibration snapshots even though their timestamps differ. Job and calibration timing are in the hardware receipts. Readout gains 0.9844 and 0.9902 are close; raw antipodal anchors cancel a common offset, with no assumption that an affine readout correction identifies channel noise. The two job-specific means are not independent replications of all device systematics. They do not isolate drift from differing circuit phase schedules or other time-varying noise.

The earlier IX-43q and R1 point estimates had smaller clockwise increments. R2 confirms the effect for its two-job mean under the sampling model, not a stationary historical -15.23 degrees per block or a general channel. No pooling of earlier jobs for confirmation. No pulse-level, cryptographic, or speedup claim.

## Next diagnostic recommendation

Preserve the 110-second budget. The informative next design is two-axis antipodal tomography (0, pi and pi/2, 3pi/2 inputs) on matched 0/30/60-CZ templates. That measures two independent columns of the effective in-plane response, allowing direct checks of isotropic complex multiplication versus anisotropic response. Freeze a separate prospective model comparison and power calculation before hardware; no new jobs requested by this report. A single input direction and two depths cannot identify a channel.

## Replay

Run from repository root: `node paper/strategy9/ix43q_r2_attenuation/analyze.mjs analyze paper/strategy9/ix43q_r2_attenuation/results/counts.json /tmp/ix43q-r2-analysis.json`. Compare JSON to results/registered-analysis.json. The frozen functions were executed in the JS runtime; the workflow will run the actual CLI and independently verify raw receipt hashes and job count union. See [analysis receipt](results/analysis-receipt.json). No changes to the frozen manifest or analyzer.
