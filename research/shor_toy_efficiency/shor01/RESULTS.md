# SHOR-01 hardware result: exact structural synthesis passes

Source [hardware receipt commit 3f23558a69f278530d11ae82cec83b521797c5ae](https://github.com/patrickdugan/hybrid-notebook/tree/3f23558a69f278530d11ae82cec83b521797c5ae/research/shor_toy_efficiency/shor01/results). The frozen primary comparison passed: 398/2048 generic vs 691/2048 structured verified-order samples. Gain 14.3066 percentage points, simultaneous 95% interval [9.4717,19.1416] pp; relative recovery 1.73618x. Two jobs, 4096 shots each including readout controls; 4096 algorithm-arm shots in aggregate. IBM finalized 6 QPU seconds for SHOR-01 (3 each). Balance 92 s after the combined R3 and SHOR-01 sequence.

| Arm | Job 1 accepted /1024 | Job 2 accepted /1024 | Pooled recovery | Simultaneous 95% interval | Native CZ | Depth |
|---|---:|---:|---:|---:|---:|---:|
| Generic exact | 200 | 198 | 19.4336% | [16.0148%,22.8524%] | 340 | 1223 |
| Structured exact | 318 | 373 | 33.7402% | [30.3214%,37.1590%] | 143 | 348 |

Registered family of three linear comparisons (two arm means and difference), equal-weighted job means, fixed accepted bins 5,6,10,11. Hoeffding coverage conditional on independent bounded shots. Both jobs favor structured by 11.5234 and 17.0898 pp respectively. No independent device-noise or across-host inference.

Both exact arms share ideal order recovery 57.6768%. The structured arm also improves descriptive total variation from the ideal distribution, 0.6212013 to 0.4119394. The fixed accepted-bin uniform distribution reference is 25%; generic's interval lies below and structured's above that number. This is a reference comparison rather than a randomized uniform hardware arm. Readout controls had correct entire four-bit outputs 999/1024, 998/1024, 1000/1024, 985/1024. Those controls use the structured arm's measurement map, and raw success estimates are uncorrected. Gate reduction 57.9412%, depth reduction 71.5454%; native gate count is not billed runtime. The two arms share a processor graph but may have different compiled routing and measurement mappings, so the recovery gain cannot be assigned to gate count alone.

The benchmark is order finding on the prime toy modulus 7, a=2, period 3, seven active wires. This is neither a composite factorization result nor a general Shor scaling result. The full reversible table was verified before synthesis, which recognizes special-form wire permutations; the generic comparison uses dense-unitary synthesis rather than best-in-class modular arithmetic. Both approximate QFT cuts were rejected in CPU preflight and never submitted. An appropriate next CPU study compares exact structure-aware synthesis against optimized reversible arithmetic on held-out public toy cases, with resource and ideal recovery gates fixed before hardware. Preserve the remaining budget until a candidate passes.

## Replay
All eight PUBs and their count union were independently validated. Run the unchanged analyzer and new receipt verifier through CI; the verifier checks all 23 archived SHA-256 hashes, archived registry and original payload digests, provider fingerprints, count union, and numeric equality to the registered result. No new hardware usage.

[Registered analysis](results/registered-analysis.json) · [Analysis receipt](results/analysis-receipt.json)
