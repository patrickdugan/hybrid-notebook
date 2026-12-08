# FINAL10-PERIOD-CONFIRM — independent replication

The ten-qubit registered order-recovery gate failed. The subsequent exploratory period diagnostic ranked period five first on the 968 nonzero outcomes, with fitted conditional ideal-template fraction 4.16% against the conditional independent-bit background. This protocol freezes a model-limited confirmation test before accessing any fresh shot data. The pooled confirmation input contains only fresh shots.

## Fixed decision

One fresh job on Fez uses six PUBs at 1,024 shots each. The first four are exact copies of the frozen selected circuit, followed by the all-zero and all-one controls. The physical QPY, gates, path and readout map are frozen. Unique receipt labels identify the four selected positions in the job. Pool their fresh counts into 4,096 selected shots and retain each control independently at 1,024 shots. Condition on nonzero outcomes only for the new template statistic and require at least 3,072 such outcomes. Keep all shots for ordinary recovery and TV. Invalid identity, count or conditional-fit checks block a confirmation decision.

For every candidate period 2 through 31, compute the exact same finite Fourier template as the discovery scan. On the nonzero support, fit the independent-bit exponential-family background to the fresh five bit marginals, then hold it fixed for each nonnegative one-parameter template mixture. Compare twice log likelihood gain. The prespecified primary requires period five to strictly exceed every competitor by 1e-10 and the full max-of-30 bootstrap tail to be at most .05. Generate 8192 multinomial draws from the fresh fitted null with seed 26061210, refitting the null in each draw. Use (1+exceedances)/(8192+1). This is a fitted-null parametric bootstrap, not a distribution-free exact test. A positive result establishes replication of residual template alignment under the specified model, conditional on independent draws and stable measurement conventions. It cannot identify the hardware noise channel, certify reliable blind order recovery, reverse the original registered failure, or establish quantum speedup. Uniform sensitivity, fixed-target tail, new ordinary recovery, TV and readout controls are descriptive secondary results and cannot rescue the primary.

## Power and budget

The planning model uses the 968 historical nonzero shots to fit the nuisance background. Conditional sample size is round(total selected shots * 968/1024). Per setting, 1024 null histograms calibrate a 95th-percentile max-statistic and 1024 independent histograms per mixture (0,.02,.04,.06) estimate the probability of unique period-five win and passing the calibrated threshold. All 20,480 simulated histograms run on CPU. This is conditional planning power, not a hardware forecast.

| Selected shots | At 2% mixture | At 4% mixture | At 6% mixture |
|---:|---:|---:|---:|
| 1024 | 51/1024 | 321/1024 | 713/1024 |
| 2048 | 134/1024 | 636/1024 | 978/1024 |
| 4096 | 328/1024 | 965/1024 | 1023/1024 |
| 8192 | 668/1024 | 1018/1024 | 1024/1024 |

Choose 4096 as the smallest tested setting exceeding 90% modeled power at 4%. At 2% signal it has only 32% modeled power. The decision is fixed before fresh data. No adaptive shot escalation. The prior job's actual three-second charge is not a bound for a different shot allocation.

Total 6,144 shots including controls. The conditional model uses a 350 µs shot floor, two seconds per subjob and a 0.5 second contingency. It gives 4.6504 seconds for one subjob and 6.6504 for two. The provider has supplied no conservative bound. Before fresh data, the user waived the previous reserve, authorized the six-PUB amendment, and explicitly approved the timing override with a seven-second requested limit. The account must have at least seven seconds available before the sole submission.

## Replay

```sh
cd research/shor_toy_efficiency/shor_final10/period_confirmation
python confirm.py preflight
python confirm.py selftest
OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 python confirm.py power --verify --out /tmp/final10-confirm-power.json
```

Python 3.12, NumPy 2.3.5. The local power expectation was computed on Python 3.13.5 and NumPy 2.3.5; exact simulated exceedance counts and numerical threshold tolerances are replayed in CI. The preflight binds both old source blobs and archived QPY/ZIP hashes and checks prior execution identity. It has no provider access.

## Wire amendment and execution receipt

The archived physical QPY has SHA-256 `55b498da42198d2f05e2fce4a171215fa12120b56e4ecf4a0c6e7becff0c0276`. The [original three-PUB compatibility report](live_fez_gate/README.md) records why Runtime 0.52.0 rejected unequal shots. The amended envelope uses the same circuits with six ordered execution items and the common 1,024-shot setting. `execute_confirmation.py selftest` verifies the local wire. The guarded driver checks live Fez calibration, default repetition delay and allocation, then submits at most once with automatic retries and redirects disabled. It requests scheduler timing and preserves initialization with twirling and dynamical decoupling disabled.

The collector records each provider PUB in `pub-counts.json` and creates `counts.json` by summing only the four selected positions. The execution receipt binds both count files by SHA-256, preserves the six ordered PUB labels, and records the provider fingerprints and distinct fresh job ID. The analyzer replays the pooling and validates every raw PUB total before evaluating the frozen primary and descriptive results.

```sh
python confirm.py analyze --counts counts.json --execution execution.json --out confirmation.json
```

The primary result stands as a separate follow-up experiment. Preserve a failed or partial result. Never overwrite the historical registered analysis or claim ledger. Update manuscript and campaign accounting only after actual new execution and review.

## Hosted verification

All five workflows passed at executable commit `c4b8799f45bd8a097b318bd66442545d8aa96b81`, including seven analyzer self-tests, the frozen payload hash gate, and reproduction of every one of the 20,480 CPU planning histograms' aggregate decisions and thresholds within the registered tolerance. [Hosted preflight](https://github.com/patrickdugan/hybrid-notebook/actions/runs/48030379778) · [Power artifact](https://github.com/patrickdugan/hybrid-notebook/actions/runs/48030379778/artifacts/16154680535) · [Verification manifest](ci-verification.json). The downloaded artifact and its JSON member both match their logged SHA-256 digests and the ZIP CRC. The final archive commit changes documentation and the receipt only. No live provider access or QPU execution.
