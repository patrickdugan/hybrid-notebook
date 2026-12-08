# TG-SHOR-07: spectator exposure loss resolved in both phase paths

[Hardware source commit](https://github.com/patrickdugan/hybrid-notebook/tree/5668ba61fed51610f168047f57ca3ab853c2133a/research/shor_toy_efficiency/tensor_stage07/hardware_execution), IBM Fez job `dcbl754aia7s73et4hf0`, 8,192 shots across 16 unchanged PUBs. The independent calculation below uses the original frozen estimands and full count roster. Both registered exposure-loss contrasts resolve in the negative direction and both quality flags pass.

| Path | Early X | Late X | Early minus late | Simultaneous 95% interval |
|---|---:|---:|---:|---:|
| static | 0.500977 | 0.996094 | -0.495117 | [-0.587630, -0.402604] |
| dynamic | 0.391602 | 0.993164 | -0.601563 | [-0.694075, -0.509050] |

The registered two-contrast Hoeffding radius is 0.092513. Coverage is conditional on independent bounded shots; only one hardware execution window. Every PUB passes the prefix agreement threshold (minimum 97.656%). Both late spectator X means exceed .85. The spectator is independent of the target in the intended circuit. This is a positive exposure diagnostic, not a new order-finding result or a demonstration of preservation of an entangled register.

## Counts and actual scheduler exposure

| Arm | Spectator errors / 2048 | Target X | Target X given correct prefix (equal command weights) | Mean prefix agreement | Between spectator SX pulses, ticks |
|---|---:|---:|---:|---:|---:|
| static_early | 511 | 0.960938 | 0.960666 | 0.991699 | 854, 854, 848, 848 |
| static_late | 4 | 0.975586 | 0.975290 | 0.986328 | 0, 0, 0, 0 |
| dynamic_early | 623 | 0.939453 | 0.958295 | 0.983398 | 1018, 1024, 1024, 1024 |
| dynamic_late | 7 | 0.958984 | 0.971153 | 0.982422 | 0, 0, 0, 0 |

The archived provider schedules place the first spectator SX before prefix measurement for all eight early circuits, and after the prefix resets and target gates for all eight late circuits. The two conditional branches occur in each dynamic schedule. All 16 preserve the intended ordering and all 48 stored directives match. Pulse separation here is the gap from first spectator SX end to second SX start in provider scheduler ticks, not an independently calibrated wall-clock duration. Static early gap averages 851 ticks; dynamic early averages 1022.5, or 20.153% longer. Late gap is zero (adjacent SX pulses) in the recorded schedules.

The dynamic-minus-static exposure contrast is -10.645 percentage points. Projecting the original simultaneous rectangle gives [-29.147, 7.858] pp, which includes zero. This is a derived descriptive comparison, not a separately registered interaction test. The stronger point loss on the dynamic path is confounded by longer exposure. A simple illustrative exponential envelope fitted to the static normalized mean at its average gap predicts dynamic early X 0.434896, compared with 0.391602 observed; residual -0.043295. This one-point envelope and its residual do not identify an additional dynamic penalty. The X-only experiment cannot distinguish coherent phase accumulation, dephasing, relaxation, crosstalk, or other scheduling effects; a phase rotation can reduce X while retaining equatorial magnitude. The late pulse pair is a different preparation/readout timing context.

Target X remains relatively high in all groups. The spectator loss occurs with strong measured prefix agreement and target readout. This is evidence of vulnerability of a retained unentangled state during these measured sequences, and supports studying work-register exposure. Transfer to the entangled TG-SHOR-04 circuit, any causal attribution to work-register decoherence, and its recovery improvement remain untested. The previous five-wire advancement gate is unchanged.

## Execution accounting and next step

The archived pre-submission intent records user approval of a 9-second request and revised 64-second reserve, with an explicit override of the unavailable conservative timing/scheduling estimate. Actual finalized charge 4 s, balance 69 s, 5 s above the revised reserve. One guarded submission, one execution chunk; 6.236440 s chunk wall and 2.148737280 s provider-reported circuit execution. These aggregate figures do not resolve per-arm billed cost. The realized schedule does not retroactively establish a conservative pre-submission bound.

Next CPU-only work: fit and stress-test exposure models using the actual time ordering; design a matched-duration, X/Y quadrature synthetic calibration that can distinguish phase rotation from attenuation. Preserve the registered negative order-finding result and the remaining quantum budget. A new QPU experiment requires its own authorization.

## Reproduction

`python research/shor_toy_efficiency/tensor_stage07/verify_results.py` verifies the original payload and all 15 archived receipt hashes, input fingerprints and measurement mappings, stored request equality, provider trace extraction and ordering, authorization and billing, then runs the unchanged frozen analyzer CLI and compares the registered result. The offline audit checks archived fingerprint records; it does not independently contact IBM or reconstruct raw SDK bit arrays. `hardware_execution/registered-analysis.json` and `hardware_execution/analysis-receipt.json` contain the independent calculations.
