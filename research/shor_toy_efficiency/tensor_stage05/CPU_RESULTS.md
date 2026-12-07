# TG-SHOR-05: hosted phase-feedback CPU gate passed

[CPU run](https://github.com/patrickdugan/hybrid-notebook/actions/runs/47842677425), source 7ff013b124ad6b25829eefccc46f3ddf657543f3. Original archived block2 signatures matched, including both measured-prefix sites and the larger conditional RZ pair. All 64 forced-prefix analytic branch distributions matched (max absolute error 8.8818e-16), all 16 physical QPY round trips passed, and all four analyzer controls passed. The download's original SHA-256, ZIP CRC, all four file hashes, all 16 recursive instruction fingerprints and summary consistency were independently checked. [Original frozen artifact](https://github.com/patrickdugan/hybrid-notebook/actions/runs/47842677425/artifacts/16069172697). See hosted-preflight.json and verify_payload.py. The compact exact CPU receipts are committed; original artifact bytes remain in Actions until the recorded expiry and should be retained with hardware receipts.

## Planning sensitivity

Two registered aggregate mean contrasts, X and Y dynamic minus static, with simultaneous Hoeffding halfwidth 0.092513 in expectation units. 2,500 independent multinomial synthetic trials per scenario, 15,000 total. Models contain illustrative 2% independent prefix flips where stated, static gain .96, and specified dynamic gain or phase perturbation. No parameters were fitted to predict actual Fez behavior.

| Scenario | Population X difference | Population Y difference | X-loss detection | Y-bias detection |
|---|---:|---:|---:|---:|
| contrast_loss_0p10 | -0.1221 | -0.0000 | 98.44% | 0.36% |
| contrast_loss_0p15 | -0.1708 | -0.0000 | 100.00% | 0.40% |
| matched_null | 0.0000 | 0.0000 | 0.00% | 0.56% |
| phase_bias_0p10rad | -0.0294 | 0.0934 | 0.00% | 51.44% |
| phase_bias_0p15rad | -0.0352 | 0.1398 | 0.00% | 93.16% |
| prefix_only_0p02 | -0.0247 | 0.0000 | 0.00% | 0.24% |

This fixture has power for sizeable discrepancies. The 0.10 rad phase alternative is only about 51% detected; a null result cannot establish absence of smaller phase errors. The prefix-only alternative has a nonzero expected X loss even with perfectly executed feedback, so recorded-prefix residuals remain descriptive rather than a calibrated correction. A positive contrast is an effect of the matched diagnostic implementation, including scheduling; it is not isolation of a physical RZ error or full work-register behavior.

## Execution decision
One frozen job, sixteen PUBs x512 shots, conditional cap 9 seconds. Last verified balance 84 s; if billing stays within cap at least 75 s remains, above the earlier 74 s reserve. Fresh dynamic timing and support gates remain unresolved. No previous timing override carried forward. No job authorized or submitted by CPU preparation. Do not advance the original five-wire circuit from this calibration alone.

Use `python verify_payload.py /path/to/original.zip` to check exact artifact provenance. The actual payload is pure calibration on two sites, no modular arithmetic. Do not rerun or recompile for submission.
