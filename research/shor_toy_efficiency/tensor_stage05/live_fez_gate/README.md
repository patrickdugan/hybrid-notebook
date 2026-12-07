# TG-SHOR-05 live Fez gate

**Stopped before submission.** IBM Fez was operational on 7 December 2026 at 22:40 UTC+08:00. The Open instance reported 84 QPU seconds remaining (516 of 600 used). The full nine-second request would leave 75 seconds, one second above the 74-second reserve. The TG-SHOR-04 override was not applied. This check made zero submission attempts and spent zero QPU seconds.

## Frozen payload and compatibility

The [original Actions ZIP](tg-shor-05-original.zip) matches GitHub's archive SHA-256 `20a2f926781bbfc88d18ced85e3a47d7ea33a33988709b5c796310dd9f3d29f7`. `job1.qpy` matches SHA-256 `6e02ab7e97a750dc4f6f9db9bf8bf736cc3e4c6336174894ccb93537adcf7e3d`. The verifier checked the original [hosted artifact](https://github.com/patrickdugan/hybrid-notebook/actions/runs/47842677425/artifacts/16069172697), and the live check loaded the original QPY and compared all 16 recursive native fingerprints and PUB order with its registry. The [pinned CPU preflight](https://github.com/patrickdugan/hybrid-notebook/actions/runs/47843249583) and [offline replay](https://github.com/patrickdugan/hybrid-notebook/actions/runs/47843249575) passed.

All 16 PUBs passed local validation against the live Fez target, including ordinary intermediate `measure`, reset, single-bit `if_else` and the conditional RZ operands on physical 136. The prefix measurement map is physical 123 to classical bit 0 and physical 136 to bit 1. Physical 136 supplies Ramsey readout bit 2. Bit 3 is unused. There are two unconditional prefix resets per circuit, and two nonnested single-bit branches per dynamic circuit. The backend advertised dynamic circuits and the modern conditional instruction. The raw configuration also preserves the `conditional=false` field. Server-side compilation of this payload remains unverified. [IBM dynamic-circuit restrictions](https://quantum.cloud.ibm.com/docs/en/ibm-quantum-compute/execute-dynamic-circuits)

The [local analyzer replay](local-power-numpy235.json) passed all four controls and reproduced the hosted simulation's detection and quality frequencies across 15,000 trials with pinned NumPy 2.3.5. One analytic mean differed from the hosted JSON by about 1.39e-17. The [NumPy 2.5.4 replay](local-power-numpy254.json) passed the controls and produced slightly different simulated frequencies.

## Timing blocker

For 16 PUBs × 512 shots, the calibrated serial instruction, initialization and 250 µs repetition-delay components sum to **2.130772 seconds**. This uses the 22:26:25 UTC+08:00 calibration, including 1.660 µs ordinary measurement and 1.684 µs explicit reset durations per pulse. There are 16 feedforward decisions, 32 intermediate measurements and 32 explicit resets per shot across the ordered set of PUBs.

At IBM's nominal two seconds of overhead per executor chunk, the modeled total before unmeasured dynamic scheduling costs is **4.131 s** for one chunk, **6.131 s** for two and **8.131 s** for three. These scenarios leave about **118.88 µs**, **70.05 µs** and **21.22 µs** of additional time per counted event, respectively, if spread evenly. Four chunks would exceed the cap in this model even before adding unmeasured latency. The account's Open plan does not provide the documented dry-run estimator. The live data provide neither a provider-backed chunk estimate nor a bound for additional measurement, reset and feedforward scheduling. Consequently, the nine-second gate remains unverified for this payload. [IBM workload usage guidance](https://quantum.cloud.ibm.com/docs/en/ibm-quantum-compute/estimate-job-run-time) · [IBM dynamic scheduler timing guidance](https://quantum.cloud.ibm.com/docs/en/tutorials/profiling-tools)

The [machine-readable gate receipt](live-gate-receipt.json) and [compressed calibration snapshot](fez-backend-properties.json.gz) preserve the account observation, exact circuit checks and timing assumptions. Fresh calibration data can be queried with the read-only `check_fez.py` script.

```sh
python verify_payload.py live_fez_gate/tg-shor-05-original.zip
python check_fez.py live_fez_gate/tg-shor-05-original.zip /tmp/tg-shor05-live
```
