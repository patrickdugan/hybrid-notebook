# APP04G: mapped control and conditional scheduling preflight

**Decision: HOLD_DEVICE; CPU control preflight passed.** Parent PR56 final exact head [d871f746](https://github.com/patrickdugan/hybrid-notebook/tree/d871f74622408f5b3c537beb20989e2311a6d4a8/paper/finite_order_finding/application_benchmarks/direct_acceptance) passes all four hosted workflows: 48093556262 (direct acceptance and invariant sector), 48093556255 (notebook), 48093555809 (paper), 48093555862 (parent application). The original failed seven-to-five hardware decision remains unchanged. No live Fez balance or schedule verified and no new QPU use.

Frozen source at 6f699e337e69ea454af2eff4ff3eb2aefa15e5e5 and protocol at 5fba01ea742f3d29df64e5ee1008b8d9e46bba0a precede CPU execution. No applicable AGENTS.md in checked ancestor paths. Two independent local CPU runs of controls.py produce byte-identical planning.json, SHA256 b2cb51d311f58c5ee5512aa71f9bd9a7b080d3832102504d5776dd755d4f878e. All 2352 analytic cases pass, including 576 mixed-prefix swapped-broadcast negatives. Worst detection probability among those negative controls .17893305096599443. This is an ideal analytic control, not measured fault coverage.

## Controls and native gate

For each of four uncorrected public finite designs use the original four-bit output and the same native compiler/selection rules as the parity-sector audit. Derive physical measurement sites from the actual selected native circuit's measurement instructions; preserve classical bit labels. Coherent designs receive two endpoint preparations. Recycled designs receive two deterministic copy controls (00,11 repeated after reset), and separately four Ramsey-style phase controls with known prefix commands and inverse nominal compensation. A swapped broadcast is invisible to the basic endpoint pair and detectable on mixed commands in the analytic model. The phase tests omit work-register operations, controlled multiplication and the QFT, so they are not physically exposure-matched tests of the actual dynamic algorithm. The simplified resets use the terminal count sites; actual algorithm reset locations and branch operand mappings are separately recorded. They cannot establish general channel identification or latent ideal acceptance.

Hosted run [48226403470](https://github.com/patrickdugan/hybrid-notebook/actions/runs/48226403470) at c6779897a5c86c51d57d98bb6db0383a9205d5b9 was queued at the local handoff. It is credential-free, verifies the CPU replay and then compiles the four algorithm circuits and sixteen mapped controls with two fixed seeds each. The roster includes eight deliberate mixed-prefix negative controls. Native compilation, mapped site qualification and provider scheduling must not be claimed complete from this queued run. Qiskit and IBM Runtime are absent from the local environment, no configured IBM token or local Qiskit IBM configuration found. No provider request made.

## Conditional scheduling arithmetic

Original TG04 job1 and TG08 submission-intent receipts both record rep_delay=.00025 s. Original TG04 two device_circuit_seconds values 1.684808704 and 1.68480896 for 6144 shots each, billed 4 seconds each; TG08 1.074951168 for 4096 shots, billed 3 seconds. These are observations on different historical circuits, not charge rates for the proposed experiment. Source pins and URIs are in PROTOCOL.md.

Conditional model: serial shots within each PUB, no subdivision of the PUB into separate sequences, at least the historical repetition delay between shots. Two windows with eight algorithm PUBs, sixteen basic control PUBs of 1024 shots and optionally sixteen phase PUBs of 1024 shots. Delay-only arithmetic (total shots - PUB count)*250 us omits operation duration, readout, reset, feedback, initialization and provider overhead. It is neither a provider guarantee nor a bound on actual charge.

| n per algorithm arm | Basic total shots | Basic delay-only s | With phase controls total | With phase delay-only s |
|---:|---:|---:|---:|---:|
|512|18432|4.602|34816|8.694|
|2048|24576|6.138|40960|10.230|
|8192|49152|12.282|65536|16.374|
|16384|81920|20.474|98304|24.566|

All fourteen frozen roster conditions exceed two seconds under this model. That is the last archived headroom (66s balance, 64s reserve), not a current balance. Do not treat this as a proof that another current repetition-delay setting cannot be used, or a billed-time lower/upper bound. Actual live balance, current schedule and support, conservative complete charge cap and explicit new authorization are prerequisites. Given the current evidence, do not submit any jobs or weaken the original power/quality gate to fit an unverified budget.

## Replay

`python controls.py --out /tmp/planning.json`; `python verify.py --fresh /tmp/planning.json`. For offline native verification on the pinned SDK, `python controls.py --native --out /tmp/native.json`; `python verify.py --native /tmp/native.json`. All new source, protocol and exact CPU receipt are committed and verified. The original four-arm raw acceptance protocol and all manuscript evidence remain untouched.
