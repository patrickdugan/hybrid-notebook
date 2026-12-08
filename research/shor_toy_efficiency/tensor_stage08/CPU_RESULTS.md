# TG-SHOR-08 CPU planning result

Source [7b1cf3072af46d328325c9cc0b170ab4474c9306](https://github.com/patrickdugan/hybrid-notebook/tree/7b1cf3072af46d328325c9cc0b170ab4474c9306/research/shor_toy_efficiency/tensor_stage08), [successful hosted workflow](https://github.com/patrickdugan/hybrid-notebook/actions/runs/47963895318). All prospective CPU planning gates passed. The 32 settings (eight illustrative scenarios, four shot sizes, 2,500 trials per setting) contain 80,000 simulated trials. Full computational receipt extracted from hosted logs is committed unchanged except for JSON formatting. [Original Actions artifact](https://github.com/patrickdugan/hybrid-notebook/actions/runs/47963895318/artifacts/16125010978) has a provider-reported ZIP digest sha256:3599df70220aa4c1a660e6883e8fef4255193ced9a46f4763d44ffb8180c535e; archive bytes were not independently downloaded. This is simulation, not Fez measurement or circuit readiness.

## Repaired parent replay

The previous TG-SHOR-07 hosted result audit failed on a Python tuple versus JSON-array representation mismatch at the schedule comparison. The original frozen analyzer and schedule auditor remain unchanged, as do all raw observations. [Repair commit 7a8679113c910e5b8ac9a4bd7ad148d775d43cf0](https://github.com/patrickdugan/hybrid-notebook/commit/7a8679113c910e5b8ac9a4bd7ad148d775d43cf0) normalizes the auditor's output through JSON, then rejects a deliberate one-tick mutation. [Repaired hosted audit](https://github.com/patrickdugan/hybrid-notebook/actions/runs/47963624408) passed the 15 receipt hashes, 32 native/barrier fingerprints, 48 barriers, 16 scheduler orders and original analyzer replay. Both registered exposure losses remain positive; all three workflows on the repair commit passed.

## Exact ambiguity

The synthetic phase-only state has X=.50 and Y=0.842852300 with norm .98. The attenuation state has X=.50, Y=0, norm .50. Opposite coherent phases across two commands cancel Y in the aggregate. A random mixture of the same positive and negative phase within *each* command has the identical individual binary X and Y laws as the attenuation state. The latter ambiguity survives arbitrarily large sample size. Interpret any detected norm loss as loss of aggregate equatorial response, rather than a uniquely identified microscopic mechanism. The joint signs, target and prefix dependence in an entangled circuit are outside the model.

## Power and resource sensitivity

Both loss and both transverse are the rates of detecting the relevant effect in both modes with all quality flags passing. Null rates are any-mode detection. All are unconditional simulation frequencies, not confidence in a hardware result.

| Shots/PUB | Total shots | Illustrative cost (s) | Component radius | Large attenuation, both loss | Large coherent rotation, both transverse | Mixed, both loss | Mixed, both transverse |
|---:|---:|---:|---:|---:|---:|---:|---:|
| 128 | 2048 | 3.2168 | 0.21229 | 29.12% | 100.00% | 0.00% | 15.16% |
| 256 | 4096 | 3.9336 | 0.15011 | 100.00% | 100.00% | 3.92% | 97.56% |
| 512 | 8192 | 5.3672 | 0.10614 | 100.00% | 100.00% | 99.32% | 100.00% |
| 1024 | 16384 | 8.2344 | 0.07505 | 100.00% | 100.00% | 100.00% | 100.00% |

At the frozen 256-shot candidate the null produced zero loss or transverse detections in 2500 trials. Both large pure alternatives were detected in both modes in every trial. For the mixed alternative the corresponding rates are 3.92% for norm loss and 97.56% for transverse response. Thus the design is suitable for large pure effects in these scenarios, but has weak sensitivity to attenuation when both mechanisms coexist. Extra dynamic attenuation .10 was unresolved in all 2,500 trials at **each** shot size, including 1024. Do not use this experiment to establish a small residual dynamic penalty. The extra dynamic rotation .12 rad alternative also had poor transverse detection. The conservative simultaneous rectangle can be wide; neither a failed flag nor a null result proves equivalence.

## Matched timing target

| Mode | Command | Archived early gap (ticks) | Illustrative padding (ticks) |
|---|---|---:|---:|
| static | 00 | 848 | 176 |
| static | 11 | 854 | 170 |
| dynamic | 00 | 1018 | 6 |
| dynamic | 11 | 1024 | 0 |

Target early gap 1024 provider scheduler ticks; late gap zero. **No QPY exported.** A validated mapping between provider scheduler ticks and backend delay units, native delay alignment, barrier-preserving serialization and actual returned schedules is needed. The old instruction duration / reported tick ratio may be a lead but is not an independently established unit conversion. Do not choose new physical sites or perform a timing probe without authorization.

The single-chunk historical proxy at 256 shots/PUB is 3.9336 seconds, leaving about 65.07 seconds under its assumptions. Actual billed usage can exceed it; conservative live scheduling, provider overhead and fresh allocation remain unverified. The 512-shot proxy is 5.3672 seconds, greater than the last recorded 5-second discretionary margin. No QPU authorization, no QPU submission, no hardware readiness claim. Last recorded balance remains 69 s, revised reserve 64 s.

## Replay

Run `node research/shor_toy_efficiency/tensor_stage08/plan.mjs`. Compare against receipt.json with numeric tolerance (see the replay workflow). The complete original hosted log receipt includes all per-setting frequencies and truth vectors. No device connection required.
