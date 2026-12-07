# Hybrid notebook

This repository collects the classical certified spectral-contraction and quantum hardware diagnostic research from the IX-39a–IX-43q thread. All imported source files, reports, and available receipts retain their original relative paths under `paper/strategy9`. See [the provenance manifest](provenance/manifest.json) for source commit pins, Git blob hashes, and omissions.

## Research index

| Study | Bundle | Recorded result |
| --- | --- | --- |
| IX-37a / IX-38a | [Native precision](paper/strategy9/ix37a_native_precision) · [Dyadic Radon](paper/strategy9/ix38a_dyadic_radon) | Required classical dependencies |
| IX-38 eager reuse | [Benchmark](paper/strategy9/ix38_eager_reuse) · [Runtime dependency](paper/strategy9/ix38_runtime_prep) | Dense fixed-operator crossover at 973 epochs; 2.15x all-in acceleration at 2048 epochs |
| IX-39a | [Integrated pipeline](paper/strategy9/ix39a_integrated_pipeline) | 60 archived toy intervals; 11,172 timed checks; 4.27x aggregate vs best direct |
| IX-40a | [Stages A–C](paper/strategy9/ix40a_fused_adjoint_pilot) | Stage C dense 1.4501x, overall median ratio 0.9665, 1,503 interval checks; gate passed |
| IX-41q | [Fez results](paper/strategy9/ix41q_fez_observable/RESULTS.md) | 19/21 intervals intersected; 7,680 shots, 4 QPU seconds |
| IX-42 | [Persistent fusion](paper/strategy9/ix42_persistent_fusion) | 33,792 interval checks; 206-epoch median crossover after new calibration; adaptive gate passed, eager faster overall |
| IX-42q | [Matched phase tomography](paper/strategy9/ix42q_matched_phase/RESULTS.md) | 14/25 intervals intersected; historical anomaly replicated; 8,192 shots, 4 QPU seconds |
| IX-43q | [Depth diagnostic](paper/strategy9/ix43q_phase_depth) | 8,192 shots, 4 QPU seconds; registered clockwise criterion failed; see [results](paper/strategy9/ix43q_phase_depth/RESULTS.md) |
| IX-43q posthoc | [Lab-frame reanalysis](paper/strategy9/ix43q_phase_depth/posthoc_lab_frame) | Exploratory visibility interval [-0.3340,-0.0094]; phase unresolved |
| IX-43q-R1 | [Replicated depth pilot](paper/strategy9/ix43q_r1_replicated) | CPU CI passed; 28 PUBs prepared, no hardware submission; limited power |

Original pull requests and exact source commits are listed in the provenance manifest. Original CI definitions are preserved as inactive files in [provenance/workflows](provenance/workflows). The source repository was private; source links may require access.

## Verify offline

From the repository root:

```sh
python provenance/verify_import.py
node paper/strategy9/ix40a_fused_adjoint_pilot/pilot.mjs > /tmp/ix40a.json
diff -u paper/strategy9/ix40a_fused_adjoint_pilot/receipt.json /tmp/ix40a.json
python -m pip install 'qiskit==2.6.2'
python paper/strategy9/ix41q_fez_observable/verify_results.py paper/strategy9/ix41q_fez_observable/results
python paper/strategy9/ix42q_matched_phase/verify_results.py paper/strategy9/ix42q_matched_phase/results
python paper/strategy9/ix43q_phase_depth/run.py build --out /tmp/ix43q-frozen
```

No credentials or live device access are required by these checks. The Fez submission scripts are archived for reproducibility; this repository's CI never invokes them. Live hardware work needs separate authorization and calibration gates.

## Snapshot completeness

All 166 imported files matched the original Git blobs, including the completed quantum QPY and Stage C ZIP receipts. Two large IX-38 compressed logs (6913753 and 5139403 bytes) could not be transferred through the available interface. Their precise source URLs and blob hashes are in the manifest. IX-42's full raw hosted receipts remain in the linked source run. Imported summaries and verification scripts are retained; an IX-38 full raw-receipt replay needs the two omitted logs. This is a scoped snapshot, not a complete mirror of the source repository.

Finite synthetic pilot evidence and device diagnostics establish no cryptographic-scale advantage or complexity-class separation.

### IX-43q-R1 CPU replay

```sh
python paper/strategy9/ix43q_r1_replicated/build.py preflight
node paper/strategy9/ix43q_r1_replicated/analyze.mjs selftest
node paper/strategy9/ix43q_r1_replicated/analyze.mjs power
python paper/strategy9/ix43q_r1_replicated/build.py build --out /tmp/ix43q-r1-frozen
```
Source CI passed both checks at `7195e886481ff7d8ea5a844f287933f2c7425da9`. No hardware authorization transfers with this mirror.
