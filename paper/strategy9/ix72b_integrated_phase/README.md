# IX-72b: integrated original-gauge phase tables

Parent IX-72a at 1d5e7ae336e08497133684d2a5e39846a8ee1244; IX-69 journal and fixed schedule are preserved in their original directories. The fork changes only descriptor generation, atomic opt-in phase table preparation, circuit identity binding and setup telemetry. No change to cache keys, leaf arithmetic, eviction, publication, fallback or evaluation quote. The two compiled modes are `orbit-compact` and `orbit-wide`. The default remains IX-69.

The table uses 8 or 16 retained typed bytes per gate. The conservative setup charge is 8+(2*stride+5)*depth traffic units (stride 2 or 4); setup is debited incrementally, with atomic publication after full charge and zero additional charge on reuse. Circuit identity is pinned by the frozen gate array reference, including during interrupted preparation. The legacy per-visit work meter does not price saved within-visit CPU arithmetic. Typed byte accounting excludes transient arrays, JS overhead and scratch.

## Deterministic results

- 128 fixed sessions, 6720 exact statevector comparisons, 6752 matched visit/cache/arrival field checks, 320 setup/byte checks. Every compiled fixed session preserves the exact IX-69 schedule; its only charged-work delta is its setup quote.
- 90 reserved sessions, 2700 exact comparisons, 540 reserve checks, 360 setup checks; 351 state purchases, 189 demand purchases, 177 state purchases after paid incomplete probes.
- 26 interrupted discovery retries, 130 retry comparisons, 34 partial-publication checks, 16 atomic completion/idempotence checks, 2 cross-circuit refusals and 2 zero-fee checks.
- All exact comparisons passed in the V8 replay. The test grid is exploratory, largely matched to IX-71, with seeded mixed-axis cases; it is not an independent confirmation cohort.

## Replay

```sh
p=paper/strategy9/ix72b_integrated_phase
node "$p/study.js" > /tmp/ix72b.json
cmp /tmp/ix72b.json "$p/receipt.json"
```

The setup cost model, capacities and grid are experimental choices. Physical timing, process memory and accelerator performance are not measured by the deterministic receipt. Zero QPU seconds.

## Physical benchmark protocol

The final source checks frozen gate records only on initial circuit binding; subsequent checks compare the same gate-array identity. A dedicated hosted Node 22 job replays both IX-72 receipts and runs 528 full-journal timing samples (12 fixed cases, four arms, 11 interleaved repetitions, three warm-ups per arm). Garbage collection occurs before the timer. Statevector reference computation and exact value/ledger checks are outside the timer. Each sample's work, visits, typed bytes and hits must match the fixed receipt. Four cases also run each arm in a fresh Node subprocess with a checked output hash and before/after RSS, heap, arrayBuffers and whole-process maximum RSS; the high-water mark includes process startup and fixture/module construction. It is not an allocation-level scratch peak.

Run `node --expose-gc paper/strategy9/ix72b_integrated_phase/timing.js > /tmp/ix72b-timing.json`. The exploratory performance gate is at least a 20% reduction in setup-inclusive median elapsed time relative to IX-69 on **both** 15q paired and common round-2 cases. Timing gate is reported, not enforced as a CI failure. Generated/disjoint results and memory are diagnostics. No physical speed claim before verified timing; no TPU/GPU or QPU run.

## Hosted result and decision

The dedicated IX-72b job passed at executable head bae1a748b68fc9fd2f54945b826bf73bebc97091 ([job](https://github.com/patrickdugan/hybrid-notebook/actions/runs/47984622625/job/147201919719), [original artifact](https://github.com/patrickdugan/hybrid-notebook/actions/runs/47984622625/artifacts/16133467800)). Both IX-72 receipts matched in Node. The offline replay passed. Stopping-risk workflow status at archive: completed / success.

Downloaded ZIP and uncompressed JSON both matched SHA-256 in the job log. The compact `timing-hosted.json` archives every one of the 528 durations rounded to integer nanoseconds, all 48 checked ledger rows and all 16 memory snapshots. Its blob SHA matches the independently generated local compact file. The original exact floating-point timing data remain in the linked artifact.

| Fixture | Fresh ms | IX-69 ms | Compact ms | Wide ms |
|---|---:|---:|---:|---:|
| paired-10-2 | 7.346716 | 4.312794 | 4.013393 | 4.423721 |
| common-10-2 | 4.578644 | 3.313044 | 4.952700 | 2.710047 |
| disjoint-10-2 | 4.109324 | 6.308926 | 5.288388 | 4.545419 |
| alternating-10-2 | 4.547042 | 5.606954 | 4.939646 | 5.796989 |
| paired-15-2 | 8.144939 | 4.308195 | 3.893940 | 5.645666 |
| common-15-2 | 5.950346 | 2.843437 | 2.484746 | 2.177061 |
| disjoint-15-2 | 5.134771 | 8.033643 | 5.132958 | 5.632253 |
| alternating-15-2 | 5.271117 | 5.585526 | 5.741397 | 4.854527 |
| generated-8-72 | 3.495249 | 3.564709 | 3.740619 | 3.475402 |
| generated-8-84 | 2.483754 | 2.092150 | 2.208979 | 1.793811 |
| generated-10-72 | 1.210147 | 1.458502 | 1.313210 | 1.515880 |
| generated-10-84 | 2.111566 | 2.038018 | 3.254277 | 3.578425 |

Both phase variants win 7/12 median comparisons against IX-69. The primary compact gate fails on both 15q fixtures: paired 9.62% median reduction; common 12.61%, versus the prespecified 20% reduction. Wide is slower on paired and 23.44% faster on common. Compact matches fresh timing on disjoint 15q, and costs more than IX-69 on generated 10q root 84. The 15q paired peak whole-process RSS is 61352 KiB for IX-69, 61484 KiB compact, 61308 KiB wide, versus 64024 KiB fresh. Timing is dispersed and comes from a single hosted machine; memory is one subprocess per arm per case, includes runtime overhead, and cannot establish allocation-level savings.

Keep IX-69 default. Retain compact as a verified arithmetic kernel and optional ablation. Next IX-73: measure discovery, evaluation and separator-group costs in matched runs and use a separate profile to motivate one change to scratch-node representation. Do not fit another phase table or claim accelerator performance on these results. Zero QPU seconds.
