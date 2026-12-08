# FINAL10-PERIOD-CONFIRM — independent replication proposal

The ten-qubit registered order-recovery gate failed. The subsequent exploratory period diagnostic ranked period five first on the 968 nonzero outcomes, with fitted conditional ideal-template fraction 4.16% against the conditional independent-bit background. This protocol freezes a new, model-limited confirmation test before accessing any fresh shot data. Historical counts are used only for planning and never pooled with confirmation counts. The existing manuscript and ledger remain unchanged.

## Fixed decision

One fresh job on Fez, same physical QPY, native circuit, path and readout map, 4096 selected shots and 1024 shots for each original readout control. No recompilation, routing change, optional extra circuits, or interim analysis. Raw selected counts must total 4096; all control counts must total 1024 each. Condition on nonzero outcomes for the new template statistic only; require at least 3072 such outcomes. Keep all shots for ordinary recovery and TV. Invalid identity, count or conditional-fit checks block a confirmation decision.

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

Total 6144 shots including controls. Under the old conditional model (350us/shot floor, 2s per subjob, .5s contingency), one/two subjobs give 4.6504/6.6504 seconds. These are historical model proxies only. Proposed cap 7s, protected reserve 60s, last documented balance 63s. Live remaining must be at least 67s under that contract. No new reserve revision or timing override has been authorized. No submission is authorized by this protocol. The agent must stop after read-only checks if allocation or conservative timing is insufficient. A separate explicit user decision is required for any override.

## Replay

```sh
cd research/shor_toy_efficiency/shor_final10/period_confirmation
python confirm.py preflight
python confirm.py selftest
OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 python confirm.py power --verify --out /tmp/final10-confirm-power.json
```

Python 3.12, NumPy 2.3.5. The local power expectation was computed on Python 3.13.5 and NumPy 2.3.5; exact simulated exceedance counts and numerical threshold tolerances are replayed in CI. The preflight binds both old source blobs and archived QPY/ZIP hashes and checks prior execution identity. It has no provider access.

## Read-only agent handoff

Use the archived physical QPY from the original execution, SHA256 55b498da42198d2f05e2fce4a171215fa12120b56e4ecf4a0c6e7becff0c0276. The three original circuits have names selected, selected_readout_zero, selected_readout_one in that order. Recheck fresh target support and fault status on the frozen ten-site path, calibrated reset/gate/readout durations and default repetition delay. Do not select another path. Use installed Qiskit 2.6.2 / Runtime 0.52.0. Verify the actual local serialized Runtime request and decoder, specifically the unequal per-PUB shot counts 4096/1024/1024; if the installed API cannot preserve them, stop. Do not silently expand all PUBs to the largest shot count. No new calibration jobs. Return live usage, timing model, provider bound availability, and verified wire digest. Request separate authorization before submission. One job, no automatic retries/redirects or replacement, no mitigation/twirling/DD, preserve initialization and default repetition delay. If a future authorized run completes, archive raw counts, provider-stored inputs, native identities, scheduler traces, billing, current balance and all failure reasons. For analysis, construct a fresh execution JSON with job_id, backend=ibm_fez, status=DONE, physical_qpy_sha256, physical_path, pub_order, shots_per_pub (mapping names to integers), total_shots, provider_fingerprints_verified, provider_parameters_equal_submitted, counts_verified, and counts_sha256. Bind these fields to actual provider receipts. The analyzer requires the new job ID to differ from the pilot and validates raw shot totals; a user-supplied receipt is not independent provider attestation.

```sh
python confirm.py analyze --counts counts.json --execution execution.json --out confirmation.json
```

The primary result stands as a separate follow-up experiment. Preserve a failed or partial result. Never overwrite the historical registered analysis or claim ledger. Update manuscript and campaign accounting only after actual new execution and review.

## Hosted verification

All five workflows passed at executable commit `c4b8799f45bd8a097b318bd66442545d8aa96b81`, including seven analyzer self-tests, the frozen payload hash gate, and reproduction of every one of the 20,480 CPU planning histograms' aggregate decisions and thresholds within the registered tolerance. [Hosted preflight](https://github.com/patrickdugan/hybrid-notebook/actions/runs/48030379778) · [Power artifact](https://github.com/patrickdugan/hybrid-notebook/actions/runs/48030379778/artifacts/16154680535) · [Verification manifest](ci-verification.json). The downloaded artifact and its JSON member both match their logged SHA-256 digests and the ZIP CRC. The final archive commit changes documentation and the receipt only. No live provider access or QPU execution.
