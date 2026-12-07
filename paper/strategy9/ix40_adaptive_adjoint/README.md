# IX-40: Adaptive persistent adjoint maintenance

Parent IX-39 25f39472ab67eb4c99d1787a81d9f865601e8e2c (both hosted checks passed). Synthetic signed-shift scalar contractions only. The goal is to choose a maintenance representation for a persistent cached terminal observable; neither dispatcher solves the earlier general cache-admission problem. No QPU or paid inference.

## Exact maintenance and dispatch rule

For a fixed midpoint vector m of length d and signed shift T, T^d=-I, cache b=A^t m where A=sum_i f_i T^i. Replacing coefficients by delta changes b_j by sum_i delta_i sign(i+j) m[(i+j) mod d], with a minus sign on wrap. A full incremental update therefore touches d*k terms for k actual nonzero replacements. Partial maintenance touches L*k terms for L cached coordinates. Both preserve exact integer midpoints and use the same directed uniform root-error bound as IX-39. Recompute the coefficient l1 mass after each replacement by the signed difference of absolute values.

The full dispatcher builds its cache once, then selects update if 3*d*k <= the full rebuild score and rebuild otherwise. The rebuild quote is min(3*s*d+d,K(d)+3*d)+6*d+2*s, where s is current kernel support, K(d)=3*d*d+2*d for d<=16, and K(d)=3*K(d/2)+14*d otherwise. These are fixed illustrative arithmetic scores, not measured time quotes or a theorem bounding elapsed runtime. Among the two modeled maintenance options the full dispatcher minimizes this score at each change, conditional on a full cache already being maintained. It does not decide whether to acquire that initial full cache.

The hybrid begins with an empty lazy cache. On each observed query it promotes to full if the rebuild quote is no greater than the cost score of constructing the currently missing coordinates. Once promoted it uses full dispatch. Before promotion it updates stored coordinates if k<=s and invalidates them otherwise. This is a simple heuristic: it does not optimize future support or allow demotion after promotion. Invalidations were not exercised in the 18-case suite; the branch is retained but needs a dedicated test. No future query support enters either policy. The full-cache and lazy-only fixed comparators remain unchanged in arithmetic.

## Frozen arithmetic audit

18 cases using seeds distinct from IX-39, three dimensions (128,512,1024), six shapes per dimension, eight epochs each, 128 or 256 queries. Shapes include sparse reused support, dense weak/mid/full-density changes, support shift, and mixed change density. All arms receive identical inputs. Forward uses bounded exact Number convolution and BigInt directed dots, with the original IX-39 helpers. The audit performed 76,925 checks over 3,840 query instances. Every cached midpoint and normalizing denominator matched forward exactly; every cached interval contained the forward interval and met radius 0.005 in the synthetic scalar normalization. This is not a probability denominator. Full dispatch chooses 27 rebuilds and 98 updates across 125 actual change epochs. Hybrid chooses 27 rebuilds, 56 full updates and 42 lazy updates. The receipt retains exact dispatch events, setup/update/build counts, and all losing cases.

## Measured exploratory timing

AMD EPYC 9V74, Linux, Node v22.16.0; affinity to five logical CPUs, cgroup CPU quota four CPUs, cgroup memory limit 4 GiB. Sequential fresh Node worker processes; each worker retains its roots and cache for its entire query stream. The original three-repeat all-dimension driver was interrupted by the outer execution limit (45 seconds) before writing its final receipt. Its individual worker completion status could not be recovered. A corrected streaming driver then ran the 512-dimensional tranche twice per arm, followed by the other two dimension tranches with the same two-repeat protocol. The only driver change between the mid and other tranches was adding dimension filter options (both versions retained). These are separately randomized dimension blocks, not the original three-repeat all-case experiment. All 216 completed workers succeeded and performed 184,320 paired checks, including comparisons of forward against itself. Corrected tranche wall time totaled 27.876 s, maximum observed worker VmHWM 61,492 KiB. No per-worker timeout or failure in the corrected campaign. Heap option 512 MiB is not a hard RSS cap.

| Arm | Solve wins /18 | Median case ratio | Aggregate solve wall / forward | Aggregate CPU / forward | Aggregate process wall / forward |
|---|---:|---:|---:|---:|---:|
| Persistent forward | 0 | 1 | 1 | 1 | 1 |
| Rebuild | 12 | 0.87048 | 0.96225 | 1.01441 | 0.98314 |
| Incremental | 15 | 0.67807 | 1.01596 | 1.02129 | 1.01896 |
| Lazy | 11 | 0.87164 | 1.50022 | 1.54876 | 1.44541 |
| Full dispatch | 17 | 0.61169 | 0.69019 | 0.76983 | 0.76746 |
| Hybrid dispatch | 16 | 0.70250 | 0.73781 | 0.80471 | 0.82760 |

Ratios of sums of case medians for aggregate columns. Median worker RSS KiB: forward 35,832; rebuild 38,264; incremental 35,482; lazy 35,684; full dispatch 36,378; hybrid 34,150. No uniform RSS saving is claimed.

The dense-change d=1024 control is still a loss versus forward: 181.272 ms forward, 191.568 ms rebuild, 557.884 ms incremental, 802.830 ms lazy, 188.598 ms full dispatch, 189.091 ms hybrid. Full dispatch avoids the costly incremental update but pays for cache maintenance that may be unnecessary for a short stream. The sparse-reuse and support-shift cases illustrate remaining selection limitations, particularly for hybrid promotion. All six arms include initialization, input generation, updates and query work. Build and update timing overlap; do not add them. The worker's solve wall includes recording query outputs and per-query validation. Process wall includes startup and serialization. Timing samples are exploratory (two repeats per case, one host); no confidence interval, universal speed guarantee, or independent family-level generalization.

## Archive and replay

The three compressed tranche receipts preserve every completed worker's measured timing and counter columns, host metadata, seed/case specification, failure records, and one common output digest per case. The deterministic event traces and exact query outputs can be regenerated from the committed source; repeated raw integer arrays are not included in the compressed receipt. The local arithmetic audit and both timing source revisions were transferred byte-for-byte (Git blob hashes checked). The verifier independently regenerates exact forward digests and checks receipt structure and counts. It recomputes medians and aggregate ratios, not elapsed times on the new host.

    node adaptive.js verify > /tmp/ix40-verify.json
    cmp /tmp/ix40-verify.json verify.json
    python verify_receipts.py

To run new timing trials, using new output directories:

    python benchmark.py /tmp/ix40-lo --tranche lo --reps 2
    python benchmark.py /tmp/ix40-mid --tranche mid --reps 2
    python benchmark.py /tmp/ix40-high --tranche high --reps 2

The original mid run used benchmark_mid.py. The driver writes workers.jsonl as workers complete so later interruptions preserve completed rows. This bundle retains all completed replacement-tranche measurements; the interrupted initial attempt's unavailable timings are not represented as successes. No new Lean proof, manuscript edit, cryptographic workload or hardware experiment.

Next: test demand-driven cache maintenance and retirement with a forward fallback, on disjoint support sequences including actual invalidation and promotion failures. For a runtime guarantee, measure costs and charge any calibration or abandoned work. The current result supports adaptive maintenance in a persistent synthetic workload, not unrestricted quantum simulation.
