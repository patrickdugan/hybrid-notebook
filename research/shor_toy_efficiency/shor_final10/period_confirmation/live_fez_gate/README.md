# FINAL10-PERIOD-CONFIRM read-only Fez preparation

**Hardware admission blocked.** Runtime 0.52.0 rejected the exact frozen shot roster before serialization. No probe or execution job was submitted. No fresh counts exist, so the primary confirmation decision is unevaluated.

## Frozen input and wire check

`confirm.py preflight` verified the original physical QPY with SHA-256 `55b498da42198d2f05e2fce4a171215fa12120b56e4ecf4a0c6e7becff0c0276`, the original compact archive, and the prior execution binding. All seven local analyzer controls and all five [pinned hosted workflows](https://github.com/patrickdugan/hybrid-notebook/actions/runs/48030689303) passed. The three physical circuits reproduce the complete ordered frozen native instruction sequences, global phases, and measurement map. The unchanged path is `105,117,125,124,123,136,143,144,145,146`. The physical readout map in bit order is `146,145,136,144,143`.

The installed client-side Sampler rejected the 4,096/1,024/1,024 shots with `All pubs must have the same number of shots`. The installed server-side Sampler also rejected the exact roster with a guard installed on its submission method. The guard was never called. The current Executor schema has one program-level `shots` field and no per-circuit-item shot field. The requested three-PUB envelope has no digest because the installed APIs reject it before producing a payload. [Local errors and schema fields](live-gate-receipt.json) · [IBM Runtime release notes](https://quantum.cloud.ibm.com/docs/en/api/qiskit-ibm-runtime/release-notes)

## Fez calibration and allocation

The original three circuits passed exact live ISA and fault checks on the frozen path. The model used live calibrated gate, reset and measurement durations and the default 250 µs repetition delay. The snapshot is from 8 December 2026 at 16:59:38 UTC+08:00. [Fez calibration snapshot](fez-backend-properties.json.gz)

The Open instance reported **63 QPU seconds remaining** at 17:42 UTC+08:00. The seven-second request and 60-second reserve require 67 seconds. A seven-second charge would leave 56 seconds at the observed balance. The conditional estimates reproduce **4.6504 seconds for one subjob** and **6.6504 for two**. Provider chunk count and a conservative billing bound remain unverified. [Live timing and allocation receipt](live-gate-receipt.json)

## Replay

From the confirmation bundle with Qiskit 2.6.2 and qiskit-ibm-runtime 0.52.0:

```sh
python confirm.py preflight
python confirm.py selftest
python prepare_confirmation.py --out /tmp/final10-confirm-live
```

The last command reads live Fez calibration and allocation. It tests the local client validation path and guards the server-side Sampler against submission. Hardware spend was **zero**.
