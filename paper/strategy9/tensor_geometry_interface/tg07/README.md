# TG-07: Framed TCP fanout with packed rank-12 transfer

**Verdict: PASS_CONTROLLED_LINK_PILOT.** All seven prospectively declared timing conditions pass, and both exact audit campaigns pass. The result is conditional on the declared interface and synthetic paced link, not a WAN or deployment performance claim.

Parent [TG-06](https://github.com/patrickdugan/hybrid-notebook/tree/afe62422f25e92c6415b3a64542a7ff39caf79ec/paper/strategy9/tensor_geometry_interface/tg06). [Frozen protocol and source](https://github.com/patrickdugan/hybrid-notebook/tree/b90d4da6b46507e3202c33fc34a22abd975682f6/paper/strategy9/tensor_geometry_interface/tg07) committed before executing the benchmark. Source includes the unchanged TG-06 fixture and reference functions; its hash is verified. No applicable AGENTS.md at repository root, paper, paper/strategy9, or tensor_geometry_interface. Generic synthetic bounded integer observables only. No GPU, QPU, cryptographic workload or complexity-class claim.

## Exact codec and fanout contract

At N=4k, each tile has k^2 points and four incidence contributions per point. The center magnitude is at most 4*k^2*10^9; the nonnegative radius is at most 4*k^2*999999. A 16-grid tile needs at most 64,000,000,000 absolute center and 63,999,936 radius; a 64-grid tile needs at most 1,024,000,000,000 absolute center and 1,023,998,976 radius. These bounds fit signed 5/6-byte centers and unsigned 4-byte radii respectively. The codec encodes all widths explicitly little-endian; signed centers are two's-complement. Negative decoding uses sign extension. All transmitted and reconstructed tile values are checked against the appropriate bounds. Receiver expansion uses the TG-02 exact integer relations, with intermediate sums conservatively bounded by 12 times the tile bound, well inside int64. The final query sums no more than 16 tile values, also within int64. This is a bounded-width format, not arbitrary-precision arithmetic or a hostile-input-hardened RPC protocol. All asserts enabled; never use -DNDEBUG.

| Arm | N=16 payload/record | N=64 payload/record | Sender values |
|---|---:|---:|---:|
| full64 | 256 B | 256 B | 16 |
| basis64 | 192 B | 192 B | 12 |
| packedfull | 144 B | 160 B | 16 |
| packedbasis | 108 B | 120 B | 12 |
| packedpad | 144 B | 160 B | 12 plus zero padding |

One 16-byte header per batch and per receiver: magic, version, encoding, widths, frame offset, count. The receiver validates these fields, checks padding is zero, expands the full tile vector and evaluates eight receiver-specific query masks. The 16-byte batch ACK contains checked offset/count and an output digest. Producer computes each batch once, sends the identical message to all workers, then waits for every ack before preparing the next batch. Coefficient vectors, masks and reference are inherited immutable fixtures; only encoded values and protocol metadata cross TCP. No query requests, coefficients, authentication or external metadata cost included. Exact check references are independent pointwise tile enumeration followed by original-mask summation, sharing the pinned direction function. This benchmark deliberately isolates this fixed interface.

At N=4k the original tile row has 6k-2 nonzeros. Direct rank-12 evaluates 12*(6k-2) terms per record versus 16*(6k-2) in full, a 25% reduction independent of fanout. A worker expands once and queries full16 locally. Producer term counts include each record only once regardless of number of receivers. The rank price of the bipartite placed tensor is the same for both encodings; arithmetic, value widths and wire bytes are separate resources. Relative to packedfull, packedbasis reduces payload by 25%; relative to full64, the saving is 57.8125% (N=16) or 53.125% (N=64). This does not prove optimal bits for bounded coefficient distributions. Forward header and reverse ack reduce the percentage slightly. Excluding ready/stat messages, total application bytes per record per receiver are payload+32/batch. Across the frozen batches and sizes, packedbasis vs packedfull saves about 24.66–24.92% of these bytes. TCP/IP overhead and physical packets are not measured.

## Executed protocol and host

AMD EPYC 9V74 Linux, g++ Debian 14.2.0-19, affinity logical CPUs 0–4, cgroup quota four CPUs. Producer CPU0, one receiver CPU1 or four receivers CPUs1–4. Five runnable processes can exceed the four-CPU quota; results include scheduling effects. Actual IPv4 TCP loopback, TCP_NODELAY, five-second socket send/receive timeouts. The experiment uses the same host type as TG-06; independent physical-host confirmation is absent. At the declared 2,000,000 application bytes/s rate the producer sleeps before each send for ceil(message_bytes*1e9/rate) ns, serially charging all fanout copies and forward headers. This is a software-imposed forward serialization delay with scheduler overhead. It does not limit kernel link throughput, simulate propagation loss or measure real bandwidth, and reverse acknowledgments are unpaced. Pacing deliberately dominates many elapsed times. Unpaced controls use the same socket paths without sleep.

Three sender modes: prebuilt wire buffers generated outside the timer, materialized full tile values available (encoding charged), direct coefficient vectors available (row setup, sparse evaluation and encoding charged). The shared reference fixture generates 1024 records; only first 128 are used per run. N=16,64, seeds 20261225/26, batches 16/64, fanout 1/4, unpaced/2MB/s, three modes, five arms, three repeats: 96 configurations, 480 unique config-arm keys, 1440 timed trials. Randomized arm order determined by frozen seeds. 184,320 producer records, 460,800 receiver records, 18,000 checked batch acks. No completed trials discarded, no post-freeze timing-source changes. One streamed launch rejected by tool before execution; ordinary bounded launch completed. Timed campaign elapsed 22.87 s, user 1.83 s, system 1.13 s, maximum reported RSS 6812 KiB. RSS is a whole-process execution statistic, not concurrent sum or per-arm memory. Compilation emits a control-reaches-end warning on the renamed, unused TG-06 main function; no call is made to that function. No sanitizer errors in actual executed paths.

Wall includes direct row setup, packing as applicable, software pacing, TCP writes/reads, reconstruction, validation, local queries and acknowledgment verification. Excluded: fixture/reference/expected digest, prebuilt buffers in that control, pre-ready buffers/fork/connect/pin, final CPU reports, waitpid, post-timer local destruction and outer serialization. Parent and child process CPU clocks recorded; child begins clock after own readiness, potentially before parent's wall start. No separate kernel or CPU cycle attribution. No isolated codec microbenchmark or transport-only measurement without receiver reconstruction/query work. Prebuilt is a controlled sender-exclusion experiment. No per-arm total memory measurement; each receiver expands to all 16 values.

## Timing results

Sum of configuration median wall ms, three repeats; lower is better. Each row aggregates both sizes, seeds and batches.

| Rate B/s | Sender | Fanout | Full64 | Basis64 | Packedfull | Packedbasis | Packedpad | Packedbasis/full |
|---:|---|---:|---:|---:|---:|---:|---:|---:|
| 0 | prebuilt | 1 | 1.430 | 1.375 | 1.219 | 1.233 | 1.307 | 1.011881 |
| 0 | prebuilt | 4 | 2.427 | 4.581 | 2.677 | 2.932 | 2.829 | 1.095204 |
| 0 | materialized | 1 | 1.621 | 1.543 | 1.487 | 1.337 | 1.562 | 0.899012 |
| 0 | materialized | 4 | 7.175 | 3.608 | 3.375 | 3.322 | 3.737 | 0.984292 |
| 0 | direct | 1 | 3.783 | 2.947 | 3.389 | 2.738 | 2.915 | 0.808039 |
| 0 | direct | 4 | 5.056 | 4.526 | 4.717 | 4.736 | 5.130 | 1.004074 |
| 2000000 | prebuilt | 1 | 137.765 | 104.705 | 84.059 | 64.580 | 84.324 | 0.768265 |
| 2000000 | prebuilt | 4 | 544.490 | 412.894 | 330.959 | 252.854 | 330.371 | 0.764003 |
| 2000000 | materialized | 1 | 138.561 | 105.220 | 84.230 | 65.176 | 84.600 | 0.773791 |
| 2000000 | materialized | 4 | 545.868 | 413.734 | 330.754 | 252.741 | 331.095 | 0.764136 |
| 2000000 | direct | 1 | 140.090 | 107.861 | 86.926 | 66.247 | 85.912 | 0.762114 |
| 2000000 | direct | 4 | 547.861 | 414.847 | 333.979 | 255.155 | 333.459 | 0.763985 |

All six paced strata pass <=0.90. Direct unpaced aggregate 0.922118 passes <=1.05. Unpaced packedbasis/full aggregate by sender: 1.069137 prebuilt, 0.958215 materialized, 0.922118 direct. Paced aggregate by sender: 0.764867, 0.766095, 0.763599. Paced packedpad/full ratios across the six strata range 0.9883–1.0044; padding reinstates the serialized-byte burden and largely removes the observed improvement. This supports the controlled-link mechanism and does not isolate a pure kernel transfer speedup. Under unpaced conditions the absolute sums are small, and scheduling/CPU noise can be substantial.

Matched sum-of-median CPU ratios, packedbasis / packedfull:

| Rate | Sender | Parent | Sum of receiver CPU |
|---|---|---:|---:|
| unpaced | prebuilt | 0.9421 | 1.1310 |
| unpaced | materialized | 0.9312 | 1.0580 |
| unpaced | direct | 0.8540 | 0.9832 |
| paced | prebuilt | 0.9089 | 0.9507 |
| paced | materialized | 0.9661 | 0.9325 |
| paced | direct | 0.8373 | 0.8578 |

CPU timings include syscalls, validation and pacing wakeups; ratios are descriptive rather than isolated arithmetic costs. Three repetitions, one host, no confidence interval, significance or tail-latency claim.

The prospectively fixed metadata policy selects packedbasis for paced OR direct, packedfull otherwise. Its aggregate ratio to always packedfull is 0.7674776722 (dominated by deliberately paced cases). Over the 96 configuration medians: 62 wins, 32 exact ties because the policy chooses the comparator itself, two losses. Worst ratio 1.7280664490 (N=16, seed 20261226, batch64, fan4, unpaced direct), best 0.6778210467. This is a matched selection of already-executed arms, not a separately timed dispatcher. The policy gate has no per-case latency guarantee. No fit or retuning.

## Raw traffic and verification

Across the 288 timed trials for each arm:

| Arm | Forward application bytes including headers |
|---|---:|
| full64 | 23,650,560 |
| basis64 | 17,752,320 |
| packedfull | 14,065,920 |
| packedbasis | 10,563,840 |
| packedpad | 14,065,920 |

All arms have 57,600 timed ack bytes each. Ready/stat traffic is 11,520 additional bytes per arm outside wall. Traffic counts are exact protocol application bytes, not packet-level telemetry. With a fanout f and serialized application link rate R, the incremental payload savings per producer record are f*36/R seconds for N=16 or f*40/R for N=64, before extra packing/reconstruction cost and scheduler/network effects. Since the measured paced link uses this very delay by construction, this is a model check, not an independent demonstration of WAN throughput. A real break-even rate needs independently measured incremental compute cost and transport behavior.

Timed campaign verifies 18,000 batch result digests. These are integrity diagnostics, not exact output proofs. Exact audit and UBSan audit each cover all 480 keys once, rate labels retained but sleeps disabled. Both complete, no UBSan diagnostics. Each audit has 153,600 receiver records, 4,915,200 reconstructed tile-component checks, 2,457,600 query-component checks, total 7,372,800 exact comparisons, plus 6000 batch digests. Across both audits 14,745,600 exact comparisons. Boundary codec tests run each campaign: 2 sizes x5 formats x5 center extremes/zero/one x3 radius extremes/zero/one x2 scalar comparisons=300. Additional per-value range, header, padding and byte-cursor assertions are active. Ordinary audit wall 0.62 s; UBSan audit wall 0.89 s, not timing evidence. The archive verifier independently checks every raw file hash, all 480 keys/repetitions, exact application bytes, planned pacing, producer term counts, digest equality across arms and conditions and all seven frozen gates. Digest/byte/term ledgers agree with the exact and sanitized replays.

## Reproduction

From tg07 (requires sibling tg06/tg06.cpp, Linux TCP/fork and five allowed logical CPUs):

```sh
g++ -std=c++20 -O3 -march=native -Wall -Wextra tg07.cpp -o /tmp/tg07
/tmp/tg07 1 audit > /tmp/tg07-audit.csv
g++ -std=c++20 -O2 -march=native -fsanitize=undefined -fno-sanitize-recover=all tg07.cpp -o /tmp/tg07-ubsan
/tmp/tg07-ubsan 1 audit > /tmp/tg07-ubsan.csv
python3 verify.py /tmp/tg07-audit.csv /tmp/tg07-ubsan.csv
/tmp/tg07 3 > /tmp/tg07-new-timing.csv
```

Original CSVs included in full. Timing values need not match; replay checks deterministic keys and ledgers, not elapsed-time equality. SHA-256 hashes in verify.py. Remote Git blob identities: source 2a1ea607f60bea49ef409cb62965b077240e0b17; timed 18cd4f5cb1fbeb40f7e40daad54a7c9f402c6707; audit 26299fe6175cc98b95a7e090b6b44b98b619c09c; UBSan 48294b3dada7f21c324eeb999808bb75cb4534be; verifier 96c2df1920091ef55a0122ec5c4442b225a6d1e3. Local hashes match remote readback. Hosted CI not executed in this campaign.

## TG-08 proposed

Advance a bounded, versioned rank-interface protocol to two independent hosts or genuine network shaping, with explicit query requests, producer setup/invalidation, link-rate variation and queue/backpressure. Freeze byte-equivalent full16 and basis12 baselines. Include independent measurements of codec-only and pure transport costs and a prospective policy that takes a known bandwidth contract and fanout. Compare fixed representations with adaptive choice and quantify latency distributions, receiver memory and sender CPU; add strict malformed-frame rejection and portable serialization tests. The existing paced result warrants testing distributed exact observables, not claiming broad quantum advantage. For the same fixed interface, keep full16 as local query representation. No QPU run warranted yet.
