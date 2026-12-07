# TG-SHOR-05 Fez calibration execution

IBM Fez completed job `dcbcdisaia7s73esnr40` on 7 December 2026. The user authorized a TG-SHOR-05-only timing override and approved the increase from 512 to **2,048 shots per PUB** with an **11-second requested execution limit**. The account reported 84 seconds before submission and **73 seconds remaining** after the **11-second finalized charge**.

The [original Actions ZIP](../live_fez_gate/tg-shor-05-original.zip) preserves the QPY at SHA-256 `6e02ab7e97a750dc4f6f9db9bf8bf736cc3e4c6336174894ccb93537adcf7e3d`. The single job used all 16 native circuits in the frozen order, with the original conditional phase branches and measurement maps. The provider's stored Executor parameters exactly match the submitted parameters. All recursive fingerprints verified. The [raw counts](counts.json) contain 32,768 shots across 16 PUBs, with 2,048 shots per PUB, four-bit keys and zero shots with the unused padding bit set.

Fez accepted one guarded POST and executed one provider chunk. Its chunk wall time was 9.695203 seconds and the provider's reported circuit execution time was 8.629818368 seconds. The [billing receipt](billing.json) carries the actual charge. The Fez calibration was timestamped 22:26:25 UTC+08:00. [Execution summary](execution-summary.json) · [Chunk timing](execution-chunks.json) · [Receipt hashes](artifact-sha256.json)

The coordinating assistant receives the full counts for statistical analysis. The frozen analyzer validates the original 512-shot contract, so its hardware-count validation and sample-size calculation require the authorized 2,048 shots per PUB before applying it to this dataset. The original analyzer, power controls and circuit registry remain available in the source bundle.

## Offline verification

With Qiskit 2.6.2 and qiskit-ibm-runtime 0.52.0, from the bundle directory:

```sh
python verify_payload.py live_fez_gate/tg-shor-05-original.zip
python run_fez.py selftest
```
