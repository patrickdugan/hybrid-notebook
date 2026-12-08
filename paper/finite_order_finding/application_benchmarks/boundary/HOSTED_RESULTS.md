# APP03B/C hosted native results

Exact frozen PR52 head `0f44b37507595a604077d70276c36977d5f69dd4`. All four workflows green: [boundary/spectral audit](https://github.com/patrickdugan/hybrid-notebook/actions/runs/48051794675), [parent CPU/native audit](https://github.com/patrickdugan/hybrid-notebook/actions/runs/48051794683), [paper evidence](https://github.com/patrickdugan/hybrid-notebook/actions/runs/48051794463), [notebook replay](https://github.com/patrickdugan/hybrid-notebook/actions/runs/48051794365). Boundary job 147427105057 completed both fresh CPU audits and native compile; original [artifact 16162659127](https://github.com/patrickdugan/hybrid-notebook/actions/runs/48051794675/artifacts/16162659127) downloaded and archived losslessly. Its ZIP SHA256 `f7140ae1d99a02a374ba5d31bef7a62fcfe0d7332bb5c996a58637589b1d3674` matches the provider-published digest. Both hosted CPU receipt bytes match local SHA256 exactly (2,769 floating fields and 8,004 other fields, zero difference). All 108 native variant rows (54 templates x2 synthetic phase binds) and two seeds verified, no failures, 10,368 branch probability comparisons and 216 QPY roundtrips reported by native runner, maximum error 2.886579864025407e-15. Local readback verifies the complete native receipt, not separate QPY objects or a second native compilation. Inner JSON hashes and selected seed/count ledger checked by `verify_hosted.py`.

## Native ledger

Qiskit 2.6.2 against the pinned historical local nested five-wire topology. Every selected circuit uses five active wires. Counts and depths identical at the two frozen nonzero phase binds; choose lowest CZ then worst-path native count then seed. All resources count the first block, reset/idle context, intervention and work readout. No live provider schedule or hardware run.

| Arm | Seven-setting CZ range per circuit | Seven-setting CZ sum per bind | Projected spectral CZ/depth | Full spectral CZ/depth |
|---|---:|---:|---:|---:|
| Reference |70–71|496|107/383|107/383|
| Idle |70–71|496|107/384|107/384|
| Uncorrected |70–71|496|107/384|107/384|
| Full-word corrected |88–89|622|125/467|125/467|
| Compact corrected |70–71|496|107/385|107/385|
| Full-word sign-reversed sham |88–89|622|125/467|125/467|

The general spectral readout increases per-circuit CZ compared with a pairwise measurement; projected and full basis variants have equal observed native counts. Compact correction removes 18 CZ and 82 depth layers relative to full-word correction, and adds no CZ (one depth layer) versus its matched uncorrected spectral witness. This is an offline resource comparison; local basis measurement itself may introduce physical errors or mix W and leakage sectors, breaking the ideal score/leakage interpretation. No equivalence of physical channels or measured coherence established.

At the registered 8192 shots per setting/arm comparison, the **hypothetical** holdout CZ-shot count proxy is 26,443,776 for the seven-setting roster versus 5,554,176 for the one-setting roster (sum selected CZ times shot count, excludes train and any hardware controls). This is arithmetic on offline compiled counts and proposed diagnostic shots, not actual execution time, error exposure, billing, shot savings for Shor or an end-to-end runtime claim. The former gate had zero stable-phase joint passes at that sample size; the latter full spectral gate 231/256, independent synthetic training cohorts. At 8192 full spectral shots per arm, 49,152 holdout + 28,672 training shots = 77,824, before real readout, feedback and schedule validation. Actual device design requires current resource authorization. Historical balance 66 s and reserve 64 s, live unverified. No QPU use.

## Decision

Retain the seven-setting pair readout for independent phase training and diagnostics, and the full spectral score as a compact ideal-continuation holdout candidate. Its observed cost is higher than a single computational/pair readout and lower than the older complete compact recycling circuit's 140 CZ, but these are different observables and circuits, so the latter comparison is descriptive. The strongest next offline experiment is a leakage-sensitive validation of the spectral measurement itself (including arbitrary coherent input states, observed readout/mapping errors, and full versus projected eigenbasis compilation) or a matched actual application recovery benchmark only after the live scheduling, calibration and budget gates pass. No manuscript hardware evidence or registered APP03/04 outcomes changed.

Reproduce local receipt verification with `python verify.py` and `python verify_hosted.py`. Fresh CPU runs and the offline compiler are defined in the two protocols; archived hosted timings are not forecasts.
