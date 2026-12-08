# Hybrid notebook

Finite generic dyadic-grid observables, certified spectral contraction, persistent spatial fields, and a CPU-gated hardware experiment.

Start with the [research guide](research/dyadic_observables/README.md) and [executable notebook](research/dyadic_observables/observable_results.ipynb). The generic CPU source and selected historical verification receipts are included. The corrected IX-43b replay supersedes the original IX-42 and IX-43 process-wall timings.

The public import excludes private recovery fixtures, unrelated cryptographic material, credentials, and raw hardware submissions. The destination smoke workflow is separate from the historical upstream full runs.

## Application

[Quantum Experiment Debugger](apps/quantum-debugger/README.md): local circuit reference, measurement planning, hardware-count comparison and HTML reporting. Includes an Ising-model demo and optional Qiskit bridge.

[Spin Materials Lab](apps/spin-lab/README.md): exact finite variational spin-chain sweeps, correlation maps, independent ground-state reference and export to the quantum experiment debugger.

## Strategy IX archive

Generic certified finite arithmetic, persistent adjoint contraction, and online resource admission.

## Imported research

The original folder names and Git tree identities are preserved under [paper/strategy9](paper/strategy9). This public import contains 27 complete source directories (213 files): IX-16, IX-21, IX-23–25, IX-27–48. The historical source, archived receipts, conditional gains and negative results are preserved byte-for-byte. See [import provenance](provenance/notebook-import.json) for the pinned source commit, all tree hashes, excluded stages and separately retained raw archive hashes.

- [IX-16 hybrid notebook](paper/strategy9/ix16_hybrid_notebook): information-interface limits and residual-estimation contracts.
- [IX-21 nonlinear notebook](paper/strategy9/ix21_nonlinear_notebook) and [IX-23 quotient](paper/strategy9/ix23_linear_quotient): exact restricted Boolean controls.
- [IX-24 Hadamard residual](paper/strategy9/ix24_hadamard_residual) through [IX-34 weight symmetry](paper/strategy9/ix34_weight_symmetry): directed certificates, spectral contraction and finite synthetic comparisons.
- [IX-35 cached adjoint](paper/strategy9/ix35_cached_adjoint) through [IX-44 bitmask history](paper/strategy9/ix44_bitmask_history): persistent arithmetic and maintenance, with charged cost controls.
- [IX-45 admission](paper/strategy9/ix45_calibrated_admission): preparation fails to amortize over the tested horizon.
- [IX-46 batching](paper/strategy9/ix46_batch_sharing): conditional fixed-operator reuse gains.
- [IX-47 stable admission](paper/strategy9/ix47_stable_admission): rent-or-buy and prefix safety under structural prices.
- [IX-48 lifetime admission](paper/strategy9/ix48_lifetime_admission): negative aggregate runtime result.
- [IX-49 stopping-risk frontier](paper/strategy9/ix49_stopping_risk): new sharp deterministic excess-cost bound under a forward prefix cap, exact audits and a retrospective structural-cost replay.

- [IX-50 interval admission](paper/strategy9/ix50_interval_admission): certified prefix safety, charged probes, excess bound under uncertainty, and an exact structural sensitivity replay.

- [IX-51 decision-sensitive probes](paper/strategy9/ix51_decision_probes): exact local information gate, conditional dominance, credit-only counterexample and matched charged structural replay.

- [IX-52 persistent information notebook](paper/strategy9/ix52_information_notebook): certified drift-limited transfer, bounded records, amortized fresh calls, and charged sensitivity replay.

- [IX-53 feature-metric transfer](paper/strategy9/ix53_feature_transfer): sharp Lipschitz envelopes, packing bounds, false-metric witness and charged structural/latent replays.

- [IX-54 decision-sensitive credit compression](paper/strategy9/ix54_credit_compression): dual ledgers, zero-debt decision preservation, observable excess certificate, and matched replays.

- [IX-55 retrospective credit tightening](paper/strategy9/ix55_retro_credit): causal historical interval replacement, immutable stopping ledger, stationary recovery theorem and charged replays.

- [IX-56 hybrid quantum observable notebook](paper/strategy9/ix56_quantum_observable_notebook): noncommuting Pauli queries, exact truncated Heisenberg certificates, persistent grouped simulated shots and retrospective confidence intervals.

- [IX-57 adaptive quantum/classical budget](paper/strategy9/ix57_adaptive_quantum_budget): charged refinement, certified fallback reservation, historical and fresh simulated shot replays.

- [IX-58 resumable Heisenberg frontier](paper/strategy9/ix58_resumable_heisenberg): exact residual continuation, traffic-charged quotes, retention stress and matched hybrid replays.

- [IX-59 shared Heisenberg prefixes](paper/strategy9/ix59_shared_prefix): exact memoized prefix contraction, matched cache controls and charged hybrid allocation.

## Reproduction

From the root of a Git checkout:

    python3 provenance/verify_notebook_tree_import.py
    node paper/strategy9/ix49_stopping_risk/frontier.js
    node paper/strategy9/ix49_stopping_risk/replay.js
    node paper/strategy9/ix50_interval_admission/interval.js
    node paper/strategy9/ix50_interval_admission/interval.js replay
    node paper/strategy9/ix51_decision_probes/decision.js
    node paper/strategy9/ix51_decision_probes/decision.js replay
    node paper/strategy9/ix52_information_notebook/notebook.js
    node paper/strategy9/ix52_information_notebook/notebook.js replay
    node paper/strategy9/ix53_feature_transfer/feature.js
    node paper/strategy9/ix53_feature_transfer/feature.js structural
    node paper/strategy9/ix53_feature_transfer/feature.js latent
    node paper/strategy9/ix54_credit_compression/credit.js
    node paper/strategy9/ix54_credit_compression/credit.js structural
    node paper/strategy9/ix54_credit_compression/credit.js latent
    node paper/strategy9/ix55_retro_credit/retro.js
    node paper/strategy9/ix55_retro_credit/retro.js structural
    node paper/strategy9/ix55_retro_credit/retro.js latent
    node paper/strategy9/ix56_quantum_observable_notebook/quantum.js
    node paper/strategy9/ix56_quantum_observable_notebook/quantum.js replay
    node paper/strategy9/ix57_adaptive_quantum_budget/adaptive.js
    node paper/strategy9/ix57_adaptive_quantum_budget/adaptive.js historical
    node paper/strategy9/ix57_adaptive_quantum_budget/adaptive.js fresh
    node paper/strategy9/ix58_resumable_heisenberg/frontier.js
    node paper/strategy9/ix58_resumable_heisenberg/frontier.js ladder
    node paper/strategy9/ix58_resumable_heisenberg/frontier.js historical
    node paper/strategy9/ix58_resumable_heisenberg/frontier.js fresh
    node paper/strategy9/ix59_shared_prefix/engine.js
    node paper/strategy9/ix59_shared_prefix/engine.js ladder
    node paper/strategy9/ix59_shared_prefix/engine.js exact
    node paper/strategy9/ix59_shared_prefix/online.js
    node paper/strategy9/ix59_shared_prefix/online.js historical
    node paper/strategy9/ix59_shared_prefix/online.js fresh

The new CPU-only CI checks the archival tree identities and regenerates both IX-49 receipts. Historical study READMEs describe their original replay conditions; some require upstream fixtures, other repositories, Lean or Qiskit. Historical hosted pass status does not imply that all historical replays are self-contained here. No live hardware work is scheduled by the new workflow.

The source remains the original private record. Earlier foundations IX-07–15 and hardware-related IX-17–20, IX-22 and IX-26 were not bulk published. Full raw ZIPs for IX-45–48 are retained separately; their hashes and the corresponding repository compact receipts are preserved. The three parallel destination research PRs remain independent. No unrelated private manuscript or protected account records are intentionally included. This is restricted finite arithmetic research, with no unrestricted quantum simulation or general runtime advantage claim.

## Spectral pipeline and archived Fez diagnostics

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
python provenance/verify_spectral_blob_import.py
node paper/strategy9/ix40a_fused_adjoint_pilot/pilot.mjs > /tmp/ix40a.json
diff -u paper/strategy9/ix40a_fused_adjoint_pilot/receipt.json /tmp/ix40a.json
python -m pip install 'qiskit==2.6.2'
python paper/strategy9/ix41q_fez_observable/verify_results.py paper/strategy9/ix41q_fez_observable/results
python paper/strategy9/ix42q_matched_phase/verify_results.py paper/strategy9/ix42q_matched_phase/results
python paper/strategy9/ix43q_phase_depth/run.py build --out /tmp/ix43q-frozen
```

No credentials or live device access are required by these checks. The Fez submission scripts are archived for reproducibility; this repository's CI never invokes them. Live hardware work needs separate authorization and calibration gates.

## Snapshot completeness

The imported files matched the original Git blobs, including the completed quantum QPY and Stage C ZIP receipts. Two large IX-38 compressed logs (6913753 and 5139403 bytes) could not be transferred through the available interface. Their precise source URLs and blob hashes are in the manifest. IX-42's full raw hosted receipts remain in the linked source run. Imported summaries and verification scripts are retained; an IX-38 full raw-receipt replay needs the two omitted logs. This is a scoped snapshot, not a complete mirror of the source repository.

Finite synthetic pilot evidence and device diagnostics establish no cryptographic-scale advantage or complexity-class separation.

### IX-43q-R1 CPU replay

```sh
python paper/strategy9/ix43q_r1_replicated/build.py preflight
node paper/strategy9/ix43q_r1_replicated/analyze.mjs selftest
node paper/strategy9/ix43q_r1_replicated/analyze.mjs power
python paper/strategy9/ix43q_r1_replicated/build.py build --out /tmp/ix43q-r1-frozen
```
Source CI passed both checks at `7195e886481ff7d8ea5a844f287933f2c7425da9`. No hardware authorization transfers with this mirror.
