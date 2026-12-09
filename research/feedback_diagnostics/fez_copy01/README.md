# FEZ-COPY01: feedback and preparation diagnostics

A standalone noncryptographic follow-up to NATIVE05's instrument-control instability. No algorithmic circuit, curve, key, or ciphertext input. Preserve the published-width experiment and its registered decisions.

## Archived observation

On the same ordered four sites [3,4,16,2], copy-one exact recovery fell from 856/1024 to 661/1024. At the seventh measurement (the second visit to physical site 16), adjacent-record transitions rose from 22 to 222. Conditioning descriptively on the preceding bit being correct, new errors rose from 20/902 (2.22%) to 201/894 (22.48%). For the copy-zero control the corresponding counts were 3/964 and 3/968. The archived single-site measurement error for site 16 changed from 0.5981% to 0.6836%. These are distinct observables; the static calibration is not an explanation or bound on the dynamic-chain error. The earlier data selected the focal site and position retrospectively; do not reuse them for the fresh diagnostic intervals.

## Fresh experiment

Use all four cyclic rotations of the original four physical sites, each starting bit (0 or 1), and three policies. Each circuit measures the sites in order twice, with the original eight used bits (0,1,2,3,5,6,7,8). Copy resets the next site then conditionally copies the preceding record, with a known starting bit. Reprepare resets and unconditionally prepares the known bit on every visit. Repeat-read resets and prepares each site on its first visit, then measures the same site again without another reset or X. The circuits use no two-qubit gates. All have the same deterministic ideal outcome; the copy arm tests error propagation, while repeat-read includes measurement backaction, idling and state retention. The comparisons cannot uniquely identify physical noise sources. Rotation balances each site at each position and changes the starting/ending sites.

24 PUBs × 768 shots per window; two windows with reverse full roster, 36,864 shots total. Preserve all per-PUB counts, including bad diagnostic outcomes. Report per-position and per-site/visit absolute bit error rates and descriptive transitions conditional on the previous record. The preregistered family of 64 contrasts covers two policy differences, both starting bits, and all eight positions or eight site/visit pairs. Each contrast uses one observation per shot per stratum. With two windows each pooled arm has 6144 observations, with two-sided Bonferroni/Hoeffding halfwidth sqrt(log(2*64/.05)/6144), about 3.57 percentage points. Report every interval, with particular attention to site 16 visit 2 and position 7 for prepared one. Window-specific outcomes are descriptive, and the intervals rely on independent bounded shots. An incomplete campaign has descriptive results only. No arbitrary success or practical-effect threshold; a control failure is a measured outcome.

## CPU commands

```sh
cd research/feedback_diagnostics/fez_copy01
python -m pip install qiskit==2.6.2 numpy==2.3.5
python historical.py --out /tmp/copy-historical.json
python analyze.py selftest
python build.py --out /tmp/fez-copy01
```

## Operator handoff

On the credentialed machine, verify the exact frozen CPU artifact, recursively map compact sites to [3,4,16,2], and verify the current target, fault state, actual dynamic instruction and classical condition support. No remapping: if the selected physical sites are unavailable, stop and report. Verify all 24 identities and both reversed roster envelopes in the pinned Runtime 0.52.0, no twirling, DD or mitigation, default initialization and repetition delay. No new algorithmic circuits are included. Capture fresh calibration and scheduler traces. Keep each window's circuit identities and finalized bills separate.

Last recorded balance 29s. Proposed cap 13s per job, two jobs maximum, 3s contingency; require live balance >=29 before first and >=16 before second. Historical timing proxy 8.9512s/10.9512s/12.9512s for one/two/three chunks at 350us per shot, plus nominal chunk overhead and 0.5s contingency. It is not a provider bound. Live timing and explicit approval of the plan and any override are required before execution. After the first job, check the balance before the second, with primary outcomes sealed until both finish. No retries or extra jobs; do not chase a threshold. If only one completes, analyze it descriptively. The operator must independently verify the provider inputs and counts, bind them to the frozen receipt, and preserve the raw evidence.

```sh
python analyze.py analyze --bundle /tmp/fez-copy01 --counts window1/counts.json window2/counts.json --execution window1/execution.json window2/execution.json --out analysis.json
```

Execution receipt fields: backend, status, job_id, physical_sites, compact_qpy_sha256, counts_sha256, pub_order, shots_per_pub, total_shots, actual_billed_qpu_seconds, provider_fingerprints_verified, provider_parameters_equal_submitted, counts_verified, one_guarded_submission. These are operator-verified claims; the analyzer cannot authenticate a provider independently. Publish the diagnostic separately as device-specific instrument evidence. It cannot retroactively repair the failed NATIVE05 quality gate.

## Archived replay

From this directory, verify the original archive and replay the full campaign offline. The replay checks the archive and receipt hashes, both ordered Runtime payloads, provider input fingerprints, raw count decoding and every registered statistical result.

```sh
python -m pip install qiskit==2.6.2 numpy==2.3.5 qiskit-ibm-runtime==0.52.0
python analyze.py selftest
python audit_archive.py artifacts/fez-copy01-original.zip
python replay_receipts.py --bundle artifacts
```

The [instrument diagnostics](INSTRUMENT_DIAGNOSTICS.md) accompany the [complete registered contrasts](artifacts/contrasts.csv), [window-specific estimates and transitions](artifacts/analysis.json) and [provider receipts](artifacts/live).
