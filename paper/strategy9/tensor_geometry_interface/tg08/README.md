# TG-08: bounded explicit-request protocol and adaptive rank-interface transfer

**Verdict: PASS_PROSPECTIVE_CONTROLLED_LINK_GATE.** The adaptive policy passes all frozen elapsed-time conditions. Fixed basis12 is marginally faster overall, so this study does not establish a need for adaptive selection. The experiment is single-host TCP loopback with explicit software delays, not a measurement of remote network bandwidth.

Parent [TG-07](https://github.com/patrickdugan/hybrid-notebook/tree/1f7edb72b3ad2fcf3d0953a07134dfcaa2f99fda/paper/strategy9/tensor_geometry_interface/tg07). [Protocol and source hashes frozen before execution](https://github.com/patrickdugan/hybrid-notebook/tree/0e4f322f42c481ade0923600e8b8d922c9c291fc/paper/strategy9/tensor_geometry_interface/tg08). `tg08.cpp` includes pinned TG-06 arithmetic. No applicable AGENTS.md found in the ancestor directories. Synthetic bounded integer observables only; no GPU/QPU or cryptographic workload.

## Interface and validation contract

The producer receives an explicit request from every receiver for each epoch of 16 records, eight nonempty uint16 tile-union masks per record. Requests are checked against the receiver-specific frozen roster. Each reply contains the same full16 or original basis12 vector for each record; receivers expand to sixteen exact tile values, evaluate their requested masks and acknowledge with a result digest. The producer waits for all ACKs before advancing the epoch; at most one values batch per receiver is issued at once. The requested masks and reference data remain inherited from the fixture, so this measures explicit framing, requests and validation, not a service supporting arbitrary externally provided query rosters. The digest is a consistency diagnostic, not authentication or an exact proof.

All three message types have a 24-byte little-endian header with magic/version/kind/format/grid/epoch/sequence/count/reserved/payload length. The header is checked against the expected state and bounded payload length before allocation. Values are signed 5-byte or 6-byte centers and unsigned 4-byte radii at N=16 or 64. A full16 reply is checked for consistency with the same four dependent-row identities used to expand basis12, and both representations validate range bounds on all received and reconstructed values. Reconstructed consistency is necessary, not sufficient to prove provenance or membership in the set of bounded producer coefficient vectors. The harness uses assertions on invalid incoming data; it is not a production, adversarially hardened RPC server. Socket timeouts are five seconds.

| Bytes per record | N=16 | N=64 |
|---|---:|---:|
| Full16 values payload | 144 | 160 |
| Basis12 values payload | 108 | 120 |
| Requests + ACKs + three headers, amortized at batch16 | 21 | 21 |
| Full16 total application bytes | 165 | 181 |
| Basis12 total application bytes | 129 | 141 |

The last two rows count both directions, excluding the 16-byte ready/CPU report per receiver outside timing. Producer preparation is shared across receivers, though forward bytes replicate. Direct mode builds sparse rows on first use of each format, retains geometry and charges evaluation for all records. Values are recomputed each epoch. Materialized mode starts with all tile values available. Full16 is retained as the local query representation. `peak_outstanding_bytes` counts the largest logical values batch multiplied by fanout, not measured concurrent socket-buffer occupancy or total memory.

## Frozen experiment

AMD EPYC 9V74, Linux, g++ Debian 14.2.0-19, C++20 -O3 -march=native -Wall -Wextra; five logical CPUs allowed, quota four CPUs; producer CPU0, receivers CPUs1–4. Actual TCP loopback with TCP_NODELAY. Creating an isolated network namespace for kernel shaping failed (`unshare: Operation not permitted`); no physical second host. Software delay before each forward send charges ceil(message_bytes*1e9/rate) ns. Reverse traffic unpaced. A slow-receiver control sleeps 500 us before ACK on the last receiver in epochs 0 and 2. No general network capacity or tail-latency claim.

N=16/64, seeds 20261227/28, fanout 1/4, sender mode materialized/direct, 3 schedules, stall off/on, 64 records and 4 batches of 16: 96 cases, 3 arms, 3 seeded shuffled repetitions, 864 trials. A schedule is one of unpaced, constant 2 MB/s, or [unpaced, 2 MB/s, 20 MB/s, 2 MB/s]. Adaptive chooses basis when current declared rate is positive and <=5,000,000*fanout B/s; otherwise full. Thus 20 MB/s chooses basis with fanout four, full with fanout one. No future rate or test timing used. Fixed heuristic, not a learned break-even estimate. The gate requires adaptive/full <=0.90 separately for constant and changing schedules and adaptive/strongest fixed <=1.05 overall, plus exact audits. Under unpaced schedule adaptive always chooses full; no timing gate for this control. No source changes or dropped completed trials after freezing. An attempted streamed launch failed before execution; ordinary bounded launch completed (6.50 s elapsed, 6836 KiB maximum reported RSS for timed process execution, not summed memory across workers). No timing comparison with earlier host runs.

## Results

Sum of per-case median elapsed milliseconds; all setup/encoding/request/reply/query/ACK, stalls and pacing charged inside wall interval; fixture/reference generation, fork/connect/pin, final CPU reports, waitpid, post-timer row destruction and receipt serialization excluded. Lower is better. One host, three repeats per case, no inferential uncertainty or independent samples claim.

| Schedule | Full16 | Basis12 | Adaptive | Basis/full | Adaptive/full |
|---|---:|---:|---:|---:|---:|
| Unpaced | 29.554130 | 29.379438 | 30.568010 | 0.994089 | 1.034306 |
| Constant 2 MB/s | 453.575226 | 353.739897 | 353.629555 | 0.779892 | 0.779649 |
| Changing budget | 256.947069 | 205.030516 | 205.829830 | 0.797948 | 0.801059 |
| Aggregate | 740.076425 | 588.149851 | 590.027395 | 0.794715 | 0.797252 |

Adaptive/strongest fixed = 1.003192. All three timing thresholds pass, but always basis12 has the best aggregate. Adaptive chooses basis in 624 of 1152 producer batches (54.17%). It wins 76/96 case medians versus full and 36/96 versus basis. Worst case ratios 1.308 vs full and 1.410 vs basis. No individual-case guarantee. Unpaced timing differences include scheduling noise despite identical adaptive/full representation. Paced totals dominate; a meaningful fraction of the gain follows mechanically from serial delay proportional to bytes. This is not an empirical WAN speedup.

### Batch completion and backpressure

| Schedule | Stall | Full p95 ms | Basis p95 ms | Adaptive p95 ms |
|---|---:|---:|---:|---:|
| Unpaced | 0 | 0.219 | 0.210 | 0.178 |
| Unpaced | 1 | 0.796 | 0.787 | 0.862 |
| 2 MB/s | 0 | 5.698 | 4.375 | 4.394 |
| 2 MB/s | 1 | 6.261 | 4.964 | 4.959 |
| Changing | 0 | 5.638 | 4.343 | 4.354 |
| Changing | 1 | 5.630 | 4.338 | 4.341 |

Percentiles are linear-interpolated pooled batch wall latencies from all three repetitions and all matched cases within each group. These are descriptive, not independent tail samples. Adaptive maximum batch latency over the campaign was 5.227 ms. Stall control imposes head-of-line blocking by design. Max logical values-batch bytes (fanout charged) are 10,336 full/adaptive and 7,776 basis. Per-connection window is exactly one batch; no measured OS queue occupancy or memory cap proof. Sum of case median post-send ACK wait is 73.369 ms full, 71.997 ms basis, 72.683 ms adaptive; overlapping producer/worker times are not a cycle breakdown.

### CPU and byte accounting

| Arm | Parent CPU median sum ms | Worker CPU median sum ms | Forward application bytes | Request bytes | ACK bytes | Producer sparse terms |
|---|---:|---:|---:|---:|---:|---:|
| Full | 32.527 | 29.422 | 7,073,280 | 806,400 | 92,160 | 8,552,448 |
| Basis | 30.624 | 27.843 | 5,322,240 | 806,400 | 92,160 | 6,414,336 |
| Adaptive | 31.368 | 28.445 | 6,081,024 | 806,400 | 92,160 | 7,394,304 |

Bytes and sparse terms sum all repetitions; CPU columns sum matched case medians. Forward bytes include header; requests/ACKs include their headers. Ready and final CPU report add 16 bytes per receiver outside timer. Total bidirectional application bytes (excluding ready/report) are 7,971,840 full, 6,220,800 basis, 6,979,584 adaptive. No TCP/IP packet or NIC telemetry. Direct basis evaluates 25% fewer original sparse row terms than direct full; geometry setup charged but not included in term count. Adaptive may build both row dictionaries, and setup counts in receipts expose this. No per-arm total-memory measurement.

### Independent diagnostic controls

Codec microbench uses disjoint seeds 20261230/31, 8192 record encodes/decodes per size/seed/mode/format cell, 131,072 total; direct rows prebuilt outside codec timing; encode includes allocation/header/validation and decode includes payload copy and full consistency check. No sockets or queries. Sum of recorded timings, ms:

| Producer | Format | Encode | Decode |
|---|---|---:|---:|
| Materialized | Full | 3.057 | 3.886 |
| Materialized | Basis | 2.336 | 3.160 |
| Direct | Full | 42.908 | 3.834 |
| Direct | Basis | 31.737 | 3.439 |

Basis costs less in this bounded codec with both arms paying relation validation. These are loop timings including allocations and instrumentation; no paired repeat confidence interval. They did not calibrate the policy. Prebuilt raw transport omits values decoding/query work, retains request validation, frame parsing and byte-count ACK. Unpaced/no stall; 48 trials. Sum of median wall ms: fanout1 full 0.415649 vs basis 0.460726 (1.108x); fanout4 full 1.269889 vs basis 1.236819 (0.974x). Raw transfer shows no stable, general unpaced transport advantage. The raw control uses byte-count ACK, not a result-integrity proof.

## Validation and reproduction

8,640 timed ACK checks and 138,240 receiver records. One-repetition audit and UBSan audit each cover all 288 case-arm keys with rate labels preserved, sleeps disabled: 46,080 receiver records, 1,474,560 reconstructed tile-component comparisons, 737,280 query-component comparisons, 2,211,840 exact comparisons per campaign, 4,423,680 combined. Both pass. Ordinary audit 0.42 s elapsed, sanitizer audit 0.73 s, no UBSan diagnostics. Each executable invocation reports 8,915 malformed-input rejection controls: high-bit flip in each header byte, all strict header truncations, wrong expected epoch, zero/short request, all strict values-payload truncations, out-of-bounds radii, inconsistent full vector and truncated-header socket EOF. These are enumerated controls, not comprehensive fuzzing or a security audit. Compile emitted a warning in unused renamed TG-06 main (control reaches end); actual executed code not affected. Assertions must remain enabled.

From tg08 directory, requires Linux, sibling tg06 source and five allowed logical CPUs:

```sh
g++ -std=c++20 -O3 -march=native -Wall -Wextra tg08.cpp -o /tmp/tg08
/tmp/tg08 1 audit > /tmp/tg08-audit.csv
g++ -std=c++20 -O2 -march=native -fsanitize=undefined -fno-sanitize-recover=all tg08.cpp -o /tmp/tg08-ubsan
/tmp/tg08-ubsan 1 audit > /tmp/tg08-ubsan.csv
python3 verify.py /tmp/tg08-audit.csv /tmp/tg08-ubsan.csv
/tmp/tg08 3 timed > /tmp/tg08-new-timing.csv
/tmp/tg08 3 raw > /tmp/tg08-new-raw.csv
/tmp/tg08 1 codec > /tmp/tg08-new-codec.csv
```

Original full timing, exact audit, UBSan, raw and codec CSVs are archived, and hashes are pinned in `verify.py`. Verifier checks complete roster keys, exact bytes, rates/pace, terms, setup rows, chosen formats, logical batch bounds, digests, codec roster and frozen gates. It does not require elapsed time to reproduce byte-identically. Local verifier passed; hosted CI untested. No GPU/QPU use.

## Next step

The matched basis12 baseline is the appropriate default for this exact validated transfer contract; adaptive adds no demonstrated aggregate benefit. TG-09 should test an independent, unpaced or externally rate-shaped two-host link with explicit independent query rosters and receiver-specific negotiated credit windows. Separate actual transport, queue occupancy, CPU and memory costs; preserve full16 as an equivalently checked control and report the fixed baseline before considering calibrated adaptation. Separately, broaden the interface beyond unions of sixteen fixed tiles before claiming more general distributed observable savings.
