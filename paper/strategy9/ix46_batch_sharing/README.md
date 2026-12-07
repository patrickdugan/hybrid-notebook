# IX-46: Exact batch-forward sharing and persistent adjoint reuse

Stacked on IX-45 6fca7c22eb5ac1420e4807a2e06eae1f6db53d9a, both hosted parent checks passed. Synthetic bounded signed-shift scalar contractions only. No recovery or cryptographic-scale workload, arbitrary-circuit simulation claim, QPU work or paid inference.

## Method and scope

Let T be a signed cyclic shift, T^d=-I, and A=sum_i f_i T^i. Since A commutes with T, A(alpha T^s h)=alpha T^s Ah. Group query vectors by their primitive signed coefficient vector, or by its signed-shift orbit. The orbit canonicalizer takes the least circular rotation of the primitive doubled antisymmetric vector [h,-h]. It records the positive gcd scale and inverse rotation; proportional grouping uses signed gcd and sparse keys. These are detected from the actual current query vectors. A zero vector has a separate key. One representative convolution gives every grouped output by exact shifts and scales. The dot and directed radius use the shifted result and absolute scale, retaining the original forward interval exactly. The orbit audit checks 3,584 canonical-key and reconstruction identities on small random/zero vectors and all shifts (same audit repeated in two dimension runs, counted once).

Seven arms: optimized direct forward, proportional forward, signed-shift orbit forward, fresh batch-local coordinate union/full adjoint, calibration-free batch dispatcher comparing proportional forward and batch-local cache costs, persistent dispatcher retaining valid lazy/full cache across unchanged operator epochs, eager full adjoint rebuilt on any change. All see the same current batch; no future queries or horizon informs the policies. Cost dispatch uses fixed illustrative work weights, not a timing certificate. Persistent arm discards cache on any coefficient change. All setup, canonicalization, cache construction, query generation, planning and selected work are charged in solve wall. Full process wall includes startup and serialization. The parent exact bounded Number convolution and BigInt dots are unchanged; kernel.js adds only the export of conv. Cache radii use the parent conservative global bound. The synthetic normalization is not a quantum probability.

## Frozen workloads and tests

26 cases (d=128,512,1024), eight shapes per dimension plus two separate long fixed-dense seeds. 8-epoch changing streams, single-query short control, 64-epoch fixed streams, and 256-epoch long streams (2,048 queries). Shared-support, proportional and orbit controls intentionally have known structure; unrelated, shifting and churn workloads retain losses. 8,152 queries total. Exact audit: 212,060 arithmetic/prefix comparisons, plus 3,584 unique orbit checks. 364 timed workers, two fresh processes per arm and case, separately randomized dimension tranches, all workers completed, 505,424 paired arithmetic checks. The raw logs preserve every exact integer output and every timed prefix. The independent local analyzer checks all raw intervals and each worker's deterministic counters against the untimed audit. Source and receipt Git blob hashes match local bytes.

## Measured timing

AMD EPYC 9V74, Linux, Node v22.16.0, 5 CPUs in affinity, cgroup 4 CPU quota, 4 GiB memory limit. Sequential workers. 512 MiB Node heap option is not a hard RSS cap. Peak observed worker maxRSS 119,604 KiB. Two repetitions per case and one host are exploratory measurements. Ratios are sums of per-case medians vs persistent optimized forward; lower is better.

| Arm | Wins/26 | Aggregate solve wall | Aggregate CPU | Aggregate process wall |
|---|---:|---:|---:|---:|
| Forward | 0 | 1 | 1 | 1 |
| Proportional | 4 | 1.1997 | 1.2618 | 1.1760 |
| Orbit | 7 | 1.2114 | 1.2903 | 1.1791 |
| Union | 12 | 1.6991 | 1.6164 | 1.5919 |
| Batch dispatcher | 7 | 1.8783 | 1.8532 | 1.7438 |
| Persistent dispatcher | 15 | 0.6861 | 0.7960 | 0.7462 |
| Eager | 12 | 0.5261 | 0.5947 | 0.6007 |

Proportional sharing wins on the deliberately proportional family (aggregate 0.5731 of forward); orbit sharing achieves 0.7974 on the deliberately orbit-related family. Across all queries, proportional uses 7,958 convolutions and orbit 7,816, versus 8,152 forward. Grouping overhead loses on unrelated inputs. Batch-local cache builds 760 full adjoints; batch dispatcher 752; persistent dispatcher 53; eager 152. The two long fixed-dense workloads dominate aggregate savings. On churn all six alternatives lose in aggregate to forward (eager 1.6004, persistent 1.6226). No universal admission, CPU or memory gain follows.

| Long fixed-dense case | Forward solve ms | Eager solve ms | Persistent solve ms | Forward process ms | Eager process ms | Persistent process ms |
|---|---:|---:|---:|---:|---:|---:|
| d=512, 2048 queries | 747.314 | 211.318 | 428.859 | 787.778 | 252.290 | 478.751 |
| d=1024, 2048 queries | 1999.527 | 412.099 | 860.991 | 2048.639 | 453.352 | 923.364 |

Sustained crossing of median paired cumulative in-worker wall differences: eager at epoch 2 (16 queries) for d512 and epoch 3 (24 queries) for d1024, individual crossings [3,2] and [4,2]; persistent dispatcher epochs 9 and 6 (72 and 48 queries), individual [10,6] and [7,5]. This charges root and adjoint preparation, query generation and solve instrumentation from the start, but cannot apportion process startup to each prefix. Full-process endpoint savings separately shown. No calibration or future-reuse assumption needed for eager, whose fixed acquisition rule is favorable only with repeated stable operators. These are observed finite crossings, not a guaranteed future break-even.

## Provenance and replay

Initial all-dimension audit and later 1024-dimension audit exceeded the outer 45-second tool timeout before output; split replay completed. A combined 512 audit/timing call was interrupted after 71 completed workers; preserved those rows and resumed 55 in the original seeded order. The 1024 timing ran in four bounded chunks, 20+40+36+30. Streaming process launch was rejected before execution. One preliminary diagnostic worker on long case 25 preceded the timing protocol, used no policy tuning, retained only in provenance. The group-hit counter was corrected before recorded timing; no executed arm changed afterward. No completed timing record discarded. The raw archive and full local verification are supplied separately as IX46_full_receipts.zip (SHA-256 7bacddde270e8aa30a7c63a5e9a8a863aba68fc86b29be3f315385e9bfe78dad). It includes all scripts, raw JSONL with exact outputs, paired prefixes, independent audits, interruption records and full summary. Repository retains the byte-identical main kernel and exact audit code, compressed receipt with all 182 per-case timing medians (wall/CPU/process), arithmetic counters, raw log hashes, and 26 reference output digests. It does not include all raw worker arrays; check the separate archive for complete historical timing and memory records. Local archive and summary integrity passed. Hosted replay checks exact outputs and recomputes aggregate summary arithmetic; historical timing is not reproduced.

    python3 verify_receipt.py

For fresh timing use benchmark.py and resume.py in the full archive, fresh directories and matching frozen dimension order. No new Lean proof or paper modification.

Next: a low-overhead fixed-operator admission rule that avoids repeated grouping/union planning once a valid full adjoint exists. Preserve churn, short-stream, and group-sharing controls, with new independent seeds and more repetitions.
