# IX-43q-R1 · Fez pilot results

Pooled raw visibility fell from **0.8695 at 30 CZ** to **0.7320 at 60 CZ**. Both replicates showed the decrease. The registered incremental visibility interval **[−0.3001, +0.0302]** spans zero. The incremental phase estimate was **−2.00°**, with interval **[−19.81°, +15.20°]**. The pilot left the incremental attenuation and phase direction unresolved.

## Eight registered primary contrasts

These are the simultaneous 95% Hoeffding intervals from the frozen lab-frame analyzer on the equally weighted replicate means. The frozen family assumes independent bounded draws. The phase and visibility summaries below project the same region. [Raw counts](results/counts.json) · [Frozen analyzer output](results/analysis.json)

| Contrast | Estimate | Simultaneous interval |
| --- | ---: | ---: |
| x0 | +0.9902 | [+0.8841, +1.0964] |
| y0 | −0.0996 | [−0.2058, +0.0065] |
| x1 | +0.8691 | [+0.7630, +0.9753] |
| y1 | −0.0254 | [−0.1315, +0.0808] |
| x2 | +0.7305 | [+0.6243, +0.8366] |
| y2 | −0.0469 | [−0.1530, +0.0593] |
| d_x | −0.1387 | [−0.2888, +0.0114] |
| d_y | −0.0215 | [−0.1716, +0.1286] |

## Pooled and replicate-specific estimates

Visibility is the length of the antipodal X/Y response. For each pooled depth, the table gives the minimum and maximum length over its simultaneous X/Y rectangle. The incremental bound below uses the tighter registered construction. Replicate-specific estimates are descriptive.

| Set | CZ | X | Y | Raw visibility | Angle | Pooled visibility interval |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Pooled | 0 | +0.9902 | −0.0996 | 0.9952 | −5.74° | [0.8841, 1.1155] |
| Pooled | 30 | +0.8691 | −0.0254 | 0.8695 | −1.67° | [0.7630, 0.9841] |
| Pooled | 60 | +0.7305 | −0.0469 | 0.7320 | −3.67° | [0.6243, 0.8505] |
| Replicate 1 | 0 | +0.9844 | −0.1055 | 0.9900 | −6.12° | — |
| Replicate 1 | 30 | +0.8711 | −0.0352 | 0.8718 | −2.31° | — |
| Replicate 1 | 60 | +0.7383 | −0.0586 | 0.7406 | −4.54° | — |
| Replicate 2 | 0 | +0.9961 | −0.0938 | 1.0005 | −5.38° | — |
| Replicate 2 | 30 | +0.8672 | −0.0156 | 0.8673 | −1.03° | — |
| Replicate 2 | 60 | +0.7227 | −0.0352 | 0.7235 | −2.79° | — |

| Derived comparison | Estimate | Simultaneous interval |
| --- | ---: | ---: |
| Visibility, 60 minus 30 CZ | −0.1375 | [−0.3001, +0.0302] |
| Phase, 30 minus 0 CZ | +4.07° | [−10.20°, +19.14°] |
| Phase, 60 minus 30 CZ | −2.00° | [−19.81°, +15.20°] |
| Cross product, 60 vs 30 CZ | — | [−0.2053, +0.1488] |

The pooled data put raw visibility below one at both routed depths. The difference interval still permits either sign for the additional block. The cross-product interval also permits either sign, so neither registered phase-direction call passed. The readout-control offset and gain were 0 and 1 for replicate 1, and +0.00391 and 0.98828 for replicate 2. The frozen primary analysis uses raw antipodal differences, which cancel a shared offset.

The replayed 10,000 synthetic trials gave 21.20% detection for clockwise rotation in the historical scenario and 50.08% detection for attenuation in the recent scenario. These rates characterize the pilot under the frozen shot model. The measured intervals leave the size of the incremental visibility and phase changes unresolved, and the design leaves channel mechanism and drift unresolved. [Synthetic power replay](results/synthetic-power.json)

## Execution and verification

The frozen input was `7195e886481ff7d8ea5a844f287933f2c7425da9`. CPU replay verified 14 unique templates and all five analyzer assertions. Qiskit 2.6.2 passed 28 statevector checks and 28 ordered QPY round trips. The Windows replay used the original Git blob bytes for the byte-sensitive parent checks. [CPU preflight](results/cpu-preflight.json) · [Qiskit build](results/cpu-build.jsonl) · [Analyzer self-tests](results/analyzer-selftest.json) · [Hosted frozen CPU check](https://github.com/patrickdugan/semaev-index-calculus/actions/runs/47789761632)

The single authorized `ibm_fez` job, `dcb7veg6hquc73a8modg`, completed 28 PUBs × 256 shots. IBM finalized **4 billed QPU seconds**, with **122 seconds remaining**. A single guarded POST used no retries or redirects. The execution limit was six seconds, with qubit initialization and the backend default 250 μs repetition delay. Gate twirling, measurement twirling and dynamical decoupling were disabled. [Job and submission intent](results/submission-intent.json) · [Completed billing](results/usage.json)

The live Fez snapshot was published at 17:18:53 UTC+8 on December 7, 2026. It supported every instruction on the original layout `[136,145,123,142,144,146,143]`, including readout on 143. The dependency-scheduled estimate was 3.8336 s, the serial estimate was 3.8401 s, and the conservative estimate was 5.0088 s. The latter used 2 s overhead, 0.5 s contingency and a 350 μs shot floor above the 261.112 μs maximum modeled serial shot time. The pre-submission allocation was 126 s. [Calibration snapshot](results/calibration.json) · [Live durations, options and hashes](results/live-preflight.json)

The IBM-stored inputs matched all 28 registered instruction sequences, including 304 zero-angle RZ operations. Re-encoding the provider circuits produced a QPY byte-identical to the frozen export. The registry is archived losslessly as `registry.json.gz`, with its uncompressed SHA-256 in the live receipt. [Provider inputs and instruction fingerprints](results/provider-inputs.json) · [Frozen QPY and registry](results/frozen/) · [Archive checksums](results/receipt-sha256.json)

IBM reported a single executor chunk spanning **18:02:47.302–18:02:50.283 UTC+8** and containing all 28 PUBs from both replicates. Total circuit execution time was **1.8706 s**. The chunk bounds provide a shared time window, and within-chunk PUB ordering remains unresolved. [Provider timing](results/execution-timing.json)
