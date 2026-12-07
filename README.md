# Hybrid notebook

Generic certified finite arithmetic, persistent adjoint contraction, and online resource admission.

## Research line

The original folder names are preserved under [paper/strategy9](paper/strategy9). IX-35–48 are verified copies of the pinned source research. Their existing compact receipts, executed sources, limitations and negative results are retained. Historical timing is specific to the recorded workloads and hosts.

- [IX-35 cached adjoint](paper/strategy9/ix35_cached_adjoint): directed scalar contraction.
- [IX-38 runtime preparation/results](paper/strategy9/ix38_runtime_prep): the first measured controller failure.
- [IX-39 through IX-44](paper/strategy9): persistent, deferred, dyadic and indexed maintenance.
- [IX-45 admission](paper/strategy9/ix45_calibrated_admission): calibration fails to amortize over the tested horizon.
- [IX-46 batching](paper/strategy9/ix46_batch_sharing): conditional fixed-operator reuse gains.
- [IX-47 stable admission](paper/strategy9/ix47_stable_admission): modeled rent-or-buy and prefix safety.
- [IX-48 lifetime admission](paper/strategy9/ix48_lifetime_admission): negative aggregate runtime result.
- [IX-49 stopping-risk frontier](paper/strategy9/ix49_stopping_risk): sharp deterministic excess-cost bound under prefix safety, with exact finite checks and retrospective structural-cost replay.

See [import provenance](provenance/notebook-import.json) for the original tree hashes and archive boundaries. Separate open research branches/PRs are preserved rather than overwritten. Archived source reports may contain references to their original private repository; those references establish provenance and may require source access. This repository contains no new QPU submission or unrestricted circuit-simulation result.

## Replay

`node paper/strategy9/ix49_stopping_risk/frontier.js` and `node paper/strategy9/ix49_stopping_risk/replay.js` regenerate the new exact receipts. Individual study READMEs give their historical replay requirements. The new CI is CPU-only.

The source branch remains the original private record; imported content does not imply that unrelated private materials are published. Separate full worker archives for IX-45–48 are retained outside this Git tree and linked by hashes in the study reports.
