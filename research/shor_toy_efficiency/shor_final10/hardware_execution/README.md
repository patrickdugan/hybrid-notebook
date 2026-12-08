# SHOR-FINAL10 Fez result

**The registered hardware feasibility gate failed.** The frozen order-finding circuit recovered the accepted order in **210 of 1,024 shots (20.51%)**, 26 short of the required 236. The prespecified two-sided 95% Hoeffding interval is **[16.26%, 24.75%]**. Its lower endpoint is below the 18.75% uniform reference. Total variation from the independently verified ideal distribution is **0.62636**. The ideal accepted-order probability is 68.4955%. [Registered analysis](analysis.json) · [Unmodified raw counts](counts.json)

| Readout control | Exact expected outcome | Observed exact matches |
| --- | --- | ---: |
| All-zero | `00000` | 1,006 / 1,024 (98.24%) |
| All-one | `11111` | 964 / 1,024 (94.14%) |

The analysis includes every shot. The controls describe the shared measurement map. The inference uses the registered independent-shot model for one execution window.

## Execution and accounting

IBM Fez completed job `dcbsfdko36ts73d69h4g` on 8 December 2026. The user approved one frozen job, a six-second requested limit, a 60-second reserve, and the timing override. The provider charged **3 QPU seconds**, leaving **63 seconds** from the verified 66-second starting balance.

The single guarded submission ran the selected circuit, all-zero control and all-one control in registered order at 1,024 shots each. The provider returned all 3,072 shots and stored parameters identical to those submitted. The physical path was `105,117,125,124,123,136,143,144,145,146`. The readout map was `146,145,136,144,143` in classical-bit order. The selected circuit retained **372 CZ gates and depth 746**. The paired compiler improvement gate had already failed on CPU, so the executed design was single-arm. [Original ZIP and physical QPY](../live_fez_gate) · [Provider input fingerprints](provider-input-fingerprints.json) · [Submission intent](submission-intent.json)

The provider supplied scheduler traces for all three PUBs and one executor chunk spanning 5.146382 wall seconds. Its reported circuit execution time was 0.819248640 seconds. The calibration snapshot is from 16:30:10 UTC+08:00. [Execution summary](execution-summary.json) · [Scheduler traces](scheduler-timing.json.gz) · [Chunk timing](execution-chunks.json) · [Calibration](fez-backend-properties.json.gz) · [Finalized billing](billing.json) · [Receipt hashes](artifact-sha256.json)

## Replay and scope

From the benchmark directory:

```sh
python -m zipfile -e live_fez_gate/shor-final10-original.zip /tmp/final10-frozen
python analyze.py --selftest
python analyze.py --receipt /tmp/final10-frozen/receipt.json --counts hardware_execution/counts.json --out /tmp/final10-analysis.json
```

The result is limited to the finite public prime toy N=31, base 2, with five counting and five work wires. The existing Lean certificates cover selected Clifford fragments. The complete reversible table and finite CPU distribution checks supply the evidence for the ten-wire circuit. The campaign ended after the single authorized job.
