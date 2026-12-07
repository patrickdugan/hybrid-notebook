# Hybrid notebook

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

## Reproduction

From the root of a Git checkout:

    python3 provenance/verify_import.py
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

The new CPU-only CI checks the archival tree identities and regenerates both IX-49 receipts. Historical study READMEs describe their original replay conditions; some require upstream fixtures, other repositories, Lean or Qiskit. Historical hosted pass status does not imply that all historical replays are self-contained here. No live hardware work is scheduled by the new workflow.

The source remains the original private record. Earlier foundations IX-07–15 and hardware-related IX-17–20, IX-22 and IX-26 were not bulk published. Full raw ZIPs for IX-45–48 are retained separately; their hashes and the corresponding repository compact receipts are preserved. The three parallel destination research PRs remain independent. No unrelated private manuscript or protected account records are intentionally included. This is restricted finite arithmetic research, with no unrestricted quantum simulation or general runtime advantage claim.
