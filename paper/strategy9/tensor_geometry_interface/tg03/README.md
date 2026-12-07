# TG-03: Matched tile-cache comparison and decoder fill-in

Parent TG-02: 48f5cf6f0117e399883e085156c652a717550401. Frozen protocol and exact benchmark source: 7a32459a88e4ff4e7edbc24be595cc89f08cbf45. No applicable AGENTS.md at the four ancestor paths. Generic synthetic arithmetic only. No hardware submission, GPU, cryptographic workload, or complexity-class claim.

## Verdict: REDESIGN_DECODER

The preregistered gate fails on both timing criteria. All 338,688 exact center/radius comparisons pass (42 cases x seven arms x three repetitions x 192 queries x two coordinates). Both gated representations buy at exactly the same 60 epochs. Rank-12 uses 720 basis-coordinate builds instead of 960, but the decoder and immutable metadata offset this saving. Lazy 16-tile memoization is the strongest fixed aggregate baseline.

### Timings

Intel Xeon Platinum 8573C, Linux, Python 3.13.5, affinity pinned to logical CPU 0. One process, 882 timed solves; outer elapsed 15.25 s, user 14.88 s, system 0.36 s, maximum whole-process RSS 101128 KiB. No completed runs dropped. The initial streaming launch was rejected by the execution interface before execution; ordinary launch completed. Shared input generation and independent pointwise reference excluded from each solve; per-solve clock includes setup, decode, all cache construction, certificate, invalidation, result retention and deterministic counter construction. Excludes launch/exit, shared validation, final JSON serialization and post-return cleanup. All source frozen before first execution; no tuning on observed timings.

Sum of per-case median solve wall milliseconds, lower is better:

| Stratum | Forward | Tile-forward | Grid | Lazy16 | Gate16 | Gate12 | Gate12-cert |
|---|---:|---:|---:|---:|---:|---:|---:|
| All | 1005.500 | 416.851 | 1021.646 | 242.652 | 315.445 | 315.277 | 372.158 |
| Stable + burst | 441.143 | 130.094 | 372.468 | 28.882 | 38.090 | 52.403 | 82.141 |
| Stable | 226.223 | 65.732 | 174.131 | 13.725 | 15.480 | 23.000 | 40.035 |
| Burst | 214.920 | 64.363 | 198.338 | 15.156 | 22.610 | 29.402 | 42.107 |
| Churn | 227.623 | 54.713 | 290.861 | 23.411 | 54.932 | 53.458 | 63.598 |
| Sparse | 7.310 | 9.763 | 31.989 | 9.977 | 10.376 | 10.270 | 9.586 |
| Repeat | 4.619 | 6.118 | 16.282 | 4.696 | 4.610 | 4.914 | 4.273 |
| Mixed | 204.454 | 81.704 | 215.738 | 50.124 | 66.015 | 67.403 | 75.918 |
| Random | 120.351 | 134.458 | 94.309 | 125.563 | 141.422 | 126.829 | 136.642 |

Gate12 / strongest fixed baseline: 1.2993 aggregate (gate <=1.05); 1.8144 stable+burst (gate <=0.85). Gate12 / matched gate16: 0.9995 aggregate and 1.3758 stable+burst; no isolated speedup claim. Gate12 / retrospective per-case best baseline: 1.5150 aggregate and 1.8186 stable+burst. Gate12-cert / gate16: 1.1798 aggregate and 2.1565 stable+burst. Churn, sparse, repeat and random strata trigger no gated acquisitions; timing variation among the gated arms there is not evidence of a rank effect. All three gated arms use the same decode and pre-acquisition service, and acquire only in stable, burst and mixed. On repeat workloads, the fixed baseline happens to be gate16 rather than generic forward; the difference is small and descriptive. Three repeats on one host; no confidence intervals or independent-host confirmation. The irregular random stratum uses seeded cell masks, but this roster's rank was not independently measured. The previous TG-01 measured rank is a separate experiment.

| Counter (sum of 42 deterministic case records) | Lazy16 | Gate16 | Gate12 |
|---|---:|---:|---:|
| Basis or tile pair builds | 3907 | 960 | 720 |
| Paired dot terms (including builds) | 308055 | 359048 | 353938 |
| Acquisitions | N/A | 60 | 60 |
| Tile-cache services | 4730 | 2706 | 2706 |
| Retained tile-row terms | 19584 | 19584 | 19584 |
| Retained direct-plan terms | 139797 | 292857 | 292857 |
| Retained signed weight terms | 0 | 0 | 24681 |
| Maximum live cache pairs | 16 | 16 | 12 |
| Maximum live result memo entries | 192 | 192 | 192 |

Gate12 uses 25% fewer acquisition coordinates but only 1.42% fewer paired arithmetic terms than gate16, before compiler/metadata costs. The 24,681 additional stored weight entries are summed over cases, not simultaneously resident. These are structural counts, not byte estimates, and no whole-memory saving follows. Grid has a different addition-only counter. The cache holds two arbitrary-precision integers per pair. Deferred certification runs 18 times (once in each case with an acquisition). The trusted gate12 path uses TG-02 fixed identities; certificate variant checks them during the first acquisition. The gate is a heuristic, not the IX-49 cap.

## Post-run exact decoder diagnostic

This was added after the frozen timings; no change to timed source or gates. Let W be the 16-by-12 integer matrix of TG-02 row coordinates (each row expresses an original tile in the 12-tile basis). For uniform binary tile selection s in {0,1}^16, unreduced decoder weights are s; reduced weights are W^T s. Exhaust all 65,536 masks, including empty:

- Unreduced nonzero terms: 524288 (mean 8).
- Reduced nonzero terms: 598016 (mean 9.125); absolute-weight sum 917504 (mean 14); 253952 terms have magnitude >1, max magnitude 4.
- Fewer/equal/more nonzero terms: 11933/14391/39212.

This metric is the number of nonzero coefficients in a single dot-product decoder, not a lower bound on general arithmetic circuits. It does not account for memo hits, shared additions, specialized decoding, build cost, memory hierarchy or arithmetic bit complexity.

### Exhaustive restricted basis optimum

Take the four independent relations K from W: each row is e_d minus the signed basis expression of a discarded tile d. Their block on the four discarded indices is identity, so rank(K)=4. KW=0 and rank(W)=12 imply im(W)=ker(K) over Q.

For any four omitted indices O and remaining indices J, the retained tiles are a basis iff the square block K_O is invertible. Indeed, projection onto J is injective on ker(K) iff no nonzero vector supported on O lies in ker(K); dimensions then imply bijectivity. In that case missing tile values are M times retained values, where M=-K_O^{-1}K_J. Exact Fraction elimination checks all 1820 choices and verifies each recovered row in the original W coordinates (44544 equality checks).

For uniform independent Bernoulli mask bits, each decoder coordinate j has value s_j + sum_{i in O} s_i M_ij. Its expected nonzero indicator is calculated exactly by enumerating just the 32 equally likely assignments to those five bits. Summing over 12 coordinates gives a denominator-32 mean, no need to enumerate 65536 masks per basis.

| Mean nonzero terms (numerator /32) | Valid tile-row bases |
|---:|---:|
| 272 /32 = 8.500 | 192 |
| 277 /32 = 8.65625 | 256 |
| 291 /32 = 9.09375 | 192 |
| 292 /32 = 9.125 | 192 |
| 302 /32 = 9.4375 | 16 |
| 304 /32 = 9.500 | 16 |
| 317 /32 = 9.90625 | 64 |

928 valid, 892 singular. 896 valid bases have entirely integer reconstruction matrices; all 192 optimal bases are integer, first lexicographic omission (0,1,6,8). Thus every basis made of 12 original tiles increases expected direct decoder term count relative to storing all 16, for uniform masks. This does not constrain arbitrary linear combinations of tiles or a distribution other than uniform Bernoulli, and does not establish a universal runtime lower bound. The rank spectral price from the OpenAI paper is unchanged by any basis; the decoder sparsity is not.

## Reproduce

From repository root:

    p=paper/strategy9/tensor_geometry_interface
    PYTHONPATH="$p" python3 "$p/tg03/tg03.py" > /tmp/tg03-timing.json
    python3 "$p/tg03/verify.py"

The second command replays the original raw archive, checks hashes, reruns all cases/arms in audit mode, compares every deterministic counter, enumerates masks and bases, and asserts the exact diagnostic histogram. Local full replay passed: 112896 center/radius comparisons and all counters equal, 44544 rational reconstruction equalities. Audit excludes matching elapsed times. No hosted CI has run for TG-03. Source uses stdlib only and imports the pinned TG-02 tile_cache.py. In the nested repository directory, run with PYTHONPATH as shown.

Raw JSON SHA-256: 12c95d05747faf8cc1ea0ecdc4aba322ec74e66e70c3a1892e4d09f556422986.
Gzip SHA-256: fb25c0bee87b0f13b69f1bd3a4d30b2ee07f0ed7d7e10eb601a084529d9b7253.
Base64 archive Git blob: d464b1307a224e93b4412bcadce08441b48f5296.
Timed source Git blob: 4692b5f14d47503bb38165c2d38b5812393c3b07.
Replay source Git blob: 0f3aad255fa924c65f20945bcd040cc4c8e562eb.
All blob identities matched local files and remote readback.

## Next protocol suggestion

Keep lazy16 as production default for this family. Search beyond original tile-row bases: rational or integer linear combinations, a dictionary of cheap dual decoder vectors and an independence certificate, or a redundant representation between ranks 12 and 16. For uniform masks optimize exact expected decoder sparsity and coefficient magnitudes under a fixed bit-width/build budget. Consider a matroid greedy choice over a finite frozen set of candidate independent dual forms, with explicit scope of optimality. Charge transformed encoder, decoder compilation, repeated uses, metadata, invalidation, exact center and radius tests; compare matched lazy admission and native implementations on independently frozen roots. A geometric rank price is an interface resource measure; arithmetic and actual latency must be tested separately. No new QPU work warranted by TG-03.
