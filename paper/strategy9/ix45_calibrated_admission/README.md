# IX-45: Prospective admission for known current batches

Parent IX-44 d052040c291c6cf856f65542639284d0abf22438; both hosted parent checks passed. Generic synthetic signed-shift scalar contractions only. No recovery data, cryptographic-size input, paid inference, or QPU use.

## Arrival and calibration contract

Each arrival provides the current epoch's changed coefficients and complete current query batch. The controller sees no future epoch, future support, or remaining stream length. It prices admission before allocating a new history, looking at the union of currently requested coordinates. The estimate of a stale coordinate's changed-index support uses the sum of retained transition counts, capped at d; cap the refresh term count at current kernel support because recomputation is available. Exact net differences are subsequently reconstructed only on the chosen path. History and cached coordinates are retired whenever the gate chooses forward, so subsequent admission starts at a fresh epoch. Dense changes (at least d/4 coefficients) force forward. All history starts, advances, discarded entries, refresh/build work, planning and generation are inside timed solve. The old IX-44 structural rule is ported to this batch contract; it is not a byte-identical single-query policy.

The calibrated gate uses per-dimension empirical rates (upper-middle median of observed nanoseconds per modeled work unit), independently measured on synthetic calibration primitives for forward, coordinate construction, full adjoint, cached service, history construction/advance and historical range retrieval. It selects a cache action only when its quoted cost is at most 0.8 of the forward quote. The margin, seeds, and rate model were fixed before confirmation. Quotes are empirical estimates, not deterministic upper/lower bounds or a spending-cap certificate. In particular warmed microkernels and the modeled operation counts do not faithfully capture whole-batch planning, allocation, cold code, map writes or GC. Whole-batch cost errors are preserved.

Six arms: persistent optimized forward, unconditional fresh full adjoint per epoch, unconditional typed snapshot history with exact refresh/rebuild dispatch, batch structural word-mask gate, calibrated snapshot gate, calibrated word-mask gate. All use unchanged IX-44 exact signed-shift kernels extracted by prepare.py and its typed history implementations. The cached normalized directed radius encloses the forward interval by the parent triangle inequality. The denominator is the synthetic scalar normalization, not a quantum acceptance probability.

## Data and verification

Dimensions 128, 512, 1024, windows 32 or 64, six shapes (persistent reuse, sparse drift, alternating reversal, dense churn, shifting support, single-query short stream). Three independent primitive-calibration seeds. A separate 18-case calibration-transfer split is checked arithmetically; it is not used to refit rates. The disjoint 18-case confirmation split has 360 batches and 1920 queries. Exact audits on both splits passed 38,454 checks each, including prefix nonanticipation replay on the three gated policies. The calibration file was frozen before these audits and timing. No policy retuning on confirmation.

324 sequential fresh Node workers (three repetitions, six modes, 18 confirmation cases), dimension-stratified randomized order, all successful. The driver performed 138,240 paired arithmetic comparisons including forward self-comparisons. Midpoints and denominators agree exactly, cached intervals contain the forward interval and meet normalized radius 0.005. All 18 forward output digests were independently regenerated. Node v22.16.0, Linux AMD EPYC 9V74, five CPUs in affinity mask, cgroup CPU quota four CPUs, cgroup memory limit 4 GiB. Max observed worker RSS 98,316 KiB. The 512 MiB Node heap option is not a hard RSS cap. A streaming-launch request was rejected before execution; the ordinary subprocess invocations completed. Timed confirmation tranche wall total 30.006 s.

## Results

Ratios of sums of case medians (three repetitions per case); calibration excluded from the ratios here, charged below.

| Mode | Wins /18 | Median case solve ratio | Aggregate solve wall | Aggregate CPU | Aggregate full process wall |
|---|---:|---:|---:|---:|---:|
| Forward | 0 | 1.0000 | 1.0000 | 1.0000 | 1.0000 |
| Epoch full rebuild | 0 | 2.1958 | 2.8688 | 2.3160 | 2.1136 |
| Snapshot | 13 | 0.8309 | 1.0313 | 1.0514 | 1.0243 |
| Structural bitgate | 10 | 0.9523 | 0.9598 | 0.9738 | 0.9899 |
| Calibrated snapshot | 12 | 0.9753 | 0.9411 | 0.9327 | 0.9791 |
| Calibrated mask | 11 | 0.9731 | 1.0131 | 0.9845 | 1.0057 |

Calibrated snapshot serves 140 of 360 batches via cache (220 forward), starts 10 histories, retires 4, discards 468 entries, builds 3 full adjoints, and applies 28,096 coordinate terms. Mask serves 130, starts 9, retires 4, discards 436, builds 3 full adjoints and applies 25,360 terms. These deterministic counts refer to one confirmation pass. Snapshot's admitted batches cost more than their predicted cost in 417/420 timed observations, and exceed separately measured forward batch time in 68/420; mask exceeds its prediction in 390/390 and forward in 60/390. These are descriptive paired comparisons, not statistical independent samples, guarantees of savings, or certified cost violations. Although measured full-stream cost sometimes falls, the empirical calibration substantially underquotes the chosen cache path.

Calibration cost: 1.964193 seconds supervised driver wall including worker startup, plus a preliminary three-dimension probe costing 1.607968 seconds of measured worker solve time (the preliminary launch overhead was not measured). Both used distinct synthetic vectors from confirmation; definitive rate fit uses only the second calibration campaign. At the observed mean saving per comparable stream, the formal calibration alone projects recovery after 734 streams against forward on solve wall, or 1,216 on full process wall. Including the preliminary measured work gives lower-bound projections 1,335 and 2,211 streams respectively. The projection assumes stable host, model and workload mix, no recalibration; it is not observed break-even. Even one formal calibration exceeds savings in the entire measured confirmation run. Calibrated mask has no wall-time break-even under these point estimates. No robust all-in general CPU or memory advantage demonstrated.

## Reproduction and receipt scope

    python3 prepare.py
    python3 verify_repo.py

The repository's receipt.json.gz contains frozen empirical rates, hashes of full quotes and raw timing files, source hashes, per-case timing medians, aggregate statistics and all 18 forward digests. The hosted verifier replays both exact audits using frozen rates and verifies aggregate ratios from the archived medians. It does not assert new-host timing equality or independently reconstruct the quoted timing errors from medians. The full per-worker and per-batch raw logs, calibration samples (including preliminary probes), both full deterministic audits, complete compact archive, source and independent verify_receipt.py are supplied as a separate downloadable IX45_full_receipts.zip. Their hashes link the summary to the raw records. Full local verification passed before publication. Full compact archive SHA-256 82ab452762c816253ce59bc41f59b3c1bffedd56e8b29d1c367a8aec2ed230a5. Repository receipt SHA-256 (decompressed bytes) 7beabac4825e49101d4e41d1609d895a07785c0efbe7f2e9c667407c2e40858a.

For fresh calibration and timing, do not overwrite historical artifacts:

    python3 run.py calibrate /tmp/ix45-quotes.json
    python3 run.py measure /tmp/ix45-128.jsonl --quotes /tmp/ix45-quotes.json --dim 128 --reps 3
    python3 run.py measure /tmp/ix45-512.jsonl --quotes /tmp/ix45-quotes.json --dim 512 --reps 3
    python3 run.py measure /tmp/ix45-1024.jsonl --quotes /tmp/ix45-quotes.json --dim 1024 --reps 3

Fresh measurements have a new calibration and are not a replay of the old elapsed times. Preserve all failures. No new Lean theorem or manuscript edit.

Next direction: stop tuning tiny lookup kernels. Compare a cheaper calibration-free batching rule and a stronger batch-forward shared-work comparator; then test a genuinely reusable operator over enough independent streams to pay preparation. Measure actual savings, and keep the single-request, churn, and support-shift failures as controls.
