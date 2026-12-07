# TG-06: Rank-12 transfer across a process boundary

**Verdict: DIRECT_PRODUCER_CONDITIONAL_PASS; combined local-transfer advancement gate fails.**

Parent TG-05 ec79e53c9591d0ee930c9983fe9daddeb86e448e. Frozen source and protocol at [88b9fb6](https://github.com/patrickdugan/hybrid-notebook/tree/88b9fb663860452140248df17d4e91f6eff3e6c9/paper/strategy9/tensor_geometry_interface/tg06) before execution. Generic finite integer observable interface only. The TG-02 original twelve tile values and TG-04 signed dual coordinates both span the same exact rank-12 interface. The OpenAI placed tensor price concerns that abstract rank, not socket latency or the byte cost of a particular serialization. No cryptographic data, hardware quantum work, network deployment, or general simulation claim.

## Experiment

Run actual forked producer and receiver processes, pinned to logical CPUs 0 and 1, with AF_UNIX SOCK_STREAM socketpairs and exact read/write loops. Each record is an independent coefficient epoch. The receiver expands all 16 tile pairs and evaluates the same preshared query masks; the producer waits for one 8-byte batch result digest before sending the next batch. Two sender contracts:
- Materialized: all sixteen tile values already available. Charge extraction or signed transform.
- Direct: coefficient vector available. Construct sparse rows once within the wall clock and evaluate only the coordinates transmitted, then charge packing, transport, reconstruction and local service.

Four arms: full16 sends 16 pairs (256 bytes); basis12 sends TG-02 retained original tiles (192 bytes); basis12pad does the identical basis work but sends four extra zero pairs (256 bytes); signed12 sends TG-04 signed coordinates (192 bytes). All use native-endian signed 64-bit center and radius pairs. Receivers materialize the full vector, so the old rank-12 per-query signed decoder is absent from the service path. No query or coefficient requests are transferred; the workload is preshared via inherited immutable fixture state. No raw-mask recognition, endian conversion, external framing or authentication. This is a local batch transfer experiment, not a general RPC protocol or a remote-host benchmark.

AMD EPYC 9V74, Linux, g++ Debian 14.2.0-19, C++20 -O3 -march=native -Wall -Wextra; assertions enabled. Five logical CPUs visible, cgroup quota four CPUs; distinct producer/receiver pins 0/1. 48 configurations (N=16,64; two seeds; batches 1/32/256; 1/32 queries; two sender contracts), four arms, three shuffled repeats: 576 runs and 589,824 records. No completed runs discarded or changes to source after freeze. Whole timed campaign took 4.51 s elapsed, 1.13 user + 3.08 system seconds; /usr/bin/time max RSS 6700 KiB is not simultaneous producer-plus-receiver or arm-specific memory. Wall starts after readiness, includes direct row setup, packing, socket operations, expansion, service, digest acknowledgments, and parent verification. Fork, pinning, buffer allocation, shared roster/reference generation, expected digest preparation, final CPU-time report, waitpid, internal row destruction after clock stop, and serialization excluded. Parent and child process CPU clocks charged separately; child begins just after sending readiness. The source uses assertions for syscall execution; do not compile with NDEBUG.

## Timings

Sum of per-configuration median wall milliseconds (three repetitions, all results archived).

| Producer | Batch | full16 | basis12 | basis12pad | signed12 | basis12/full16 |
|---|---:|---:|---:|---:|---:|---:|
| Materialized | All | 134.619 | 135.554 | 137.647 | 149.202 | 1.006948 |
| Materialized | 1 | 120.006 | 122.435 | 122.713 | 133.178 | 1.020239 |
| Materialized | 32 | 10.464 | 8.813 | 10.204 | 11.206 | 0.842222 |
| Materialized | 256 | 4.148 | 4.306 | 4.730 | 4.819 | 1.037944 |
| Direct | All | 206.374 | 187.562 | 196.259 | 213.010 | 0.908846 |
| Direct | 1 | 168.162 | 155.746 | 163.797 | 175.068 | 0.926164 |
| Direct | 32 | 22.382 | 18.958 | 19.461 | 21.816 | 0.847003 |
| Direct | 256 | 15.830 | 12.859 | 13.001 | 16.126 | 0.812317 |

The frozen gate requires basis12 <=0.95 aggregate in **both** contracts and <=1.05 at every batch size in each. Direct passes aggregate and all batch conditions. Materialized passes the batch limits but fails the aggregate improvement target. Direct basis12 wins 21/24 case medians, median case-wise ratio 0.8554, range 0.679–1.077. Materialized wins 13/24, median case ratio 0.9871, range 0.514–1.244. Signed12 wins 11/24 direct and 7/24 materialized, with aggregate losses in both. Observed basis12pad/full16 is 0.950988 direct and 1.022497 materialized; basis12/basis12pad is 0.955687 direct and 0.984793 materialized (rounded). The padded control charges the same basis construction/reconstruction and padding stores; this provides descriptive evidence about payload versus arithmetic, not a causal cycle decomposition. With three repeats on one virtualized CPU host, no significance or confidence claim. No new independent host, WAN or bandwidth-limited measurements.

CPU sums of medians, milliseconds:

| Producer | Arm | Parent | Child |
|---|---|---:|---:|
| Materialized | full16 | 60.213 | 63.523 |
| Materialized | basis12 | 60.983 | 65.953 |
| Materialized | basis12pad | 60.289 | 64.972 |
| Materialized | signed12 | 65.985 | 73.063 |
| Direct | full16 | 120.994 | 72.850 |
| Direct | basis12 | 105.558 | 71.548 |
| Direct | basis12pad | 110.247 | 73.890 |
| Direct | signed12 | 120.999 | 79.220 |

CPU time includes syscalls and computation. In direct mode the producer CPU sum drops 12.8%; the child CPU sum drops 1.8%, within the limitations of noisy timing. These are measured sums, not pure reconstruction or socket costs.

## Exact traffic and structural costs

Each forward record contains 16 or 12 int64 pairs, exactly 256 or 192 application bytes. Each run transfers 262144 or 196608 forward bytes; batch digest bytes are 8192, 256, or 32 for batches 1,32,256. Two additional 8-byte readiness/CPU-stat messages are outside wall timing. The forward payload reduction is exactly 25%; with digest acks it is 64/(256+8/batch), or about 24.24%, 24.98%, 25.00% for the three batch sizes. Kernel/socket/network header traffic is not measured. Across 144 timed runs per arm, full and padded each send 37,748,736 forward bytes; compressed arms each send 28,311,552. Every arm sends 407,040 timed ack bytes. These are application bytes derived from successful exact read/write loops and fixed record sizes, not kernel telemetry.

For N=4k each original tile incidence row has 2*k axial and 2*(2*k-1) diagonal nonzeros, hence 6*k-2. Computing twelve original rows instead of sixteen reduces sparse encoder terms by 25% exactly. The receiver fills the four omitted tiles using 28 signed terms and copies twelve originals. Signed12 expands all sixteen via its fixed matrix. Independently recomputed encoder counts:

| Grid | full16 | basis12 | signed12 |
|---|---:|---:|---:|
| 16 | 352 | 264 | 362 |
| 64 | 1504 | 1128 | 1514 |

This helps explain the conditional direct-producer result. Signed12's uniform-mask decoder sparsity advantage from TG-04 is irrelevant after expanding to full tile coordinates. All representations have the same observable-interface rank. The local receiver still stores 16 values and the message buffer, with more producer/receiver metadata possible. No total-memory saving follows. In a simple serialized bandwidth model at R bytes/s, reducing 64 bytes saves 64/R seconds per record; if incremental local processing is delta seconds, compression breaks even when delta<64/R. The measured CPU differences include transport costs and cannot be substituted for a separately measured delta without additional calibration. No bandwidth threshold or remote performance claim.

## Validation

Timed runs check 203,520 batch digests against expected outputs; these are integrity checks, not exhaustive exact equalities. Two separate one-repeat campaigns (ordinary exact audit and UBSan) compare every receiver tile pair and query pair with direct pointwise tile reference and its independently summed mask answers. Each has 192 runs, 196608 records, 6,291,456 exact tile-component checks plus 6,488,064 query-component checks, total 12,779,520; both pass (25,559,040 exact component checks combined). Each has 67,840 verified batch digests. Ordinary audit 1.57 s elapsed; UBSan (-O2 -march=native -fsanitize=undefined -fno-sanitize-recover=all) 2.50 s elapsed, no diagnostics. Audit timing not used for performance. For all 192 case-arm keys, byte counters and output digests agree with all original repeats, and digest equality across the eight (n,seed,queries) roots holds across arms/batches/contracts. verify.py checks hashes, all roster keys/reps, exact bytes, digests, VE=W (192 entries) and exact matrix factorizations on both grid sizes (10,240 entries), and recalculates timings. Integer magnitude is safe for frozen coefficient limits: a full tile center is bounded by 4*k^2*1e9 <= 1.024e12; encoder-row L1 <=24 and reconstruction coefficients are small signed integers. Even conservative 16-term expansion and 16-tile query sum remain below int64 limits; UBSan confirms execution. No arbitrary-precision guarantee.

## Reproduce

From the tg06 directory:
```sh
g++ -std=c++20 -O3 -march=native -Wall -Wextra tg06.cpp -o /tmp/tg06
/tmp/tg06 1 audit > /tmp/tg06-audit.csv
g++ -std=c++20 -O2 -march=native -fsanitize=undefined -fno-sanitize-recover=all tg06.cpp -o /tmp/tg06-ubsan
/tmp/tg06-ubsan 1 audit > /tmp/tg06-ubsan.csv
python3 verify.py /tmp/tg06-audit.csv /tmp/tg06-ubsan.csv
/tmp/tg06 3 > /tmp/tg06-new-timing.csv
```
Requires Linux fork/socketpair and >=2 allowed logical CPUs. Source selects first two allowed CPUs. Frozen timings need not reproduce; archive hashes and exact receipts must. Raw CSVs are stored directly, not just summary statistics. SHA-256 values pinned in verify.py; Git blob identities timed 47448945ccf37f2ef07d04db19c119d035cbab57, audit 95baa94308030875e5f5cf20bcfedb42978192d6, UBSan ea235b222ea0c073aeaa598e4b8cc3402c2938ae, source edbad2b98b84f21ad60c411a7c76657c7d8749d3, verifier 26afb1d196df0d8d9f94dad7034d3c847fa6aa69. All local blob hashes match remote. Local git network access failed DNS resolution; connector writes succeeded. No applicable AGENTS.md found at ancestor paths. Hosted CI not run.

## TG-07 proposed

Keep lazy16 local service. For a direct producer with a known fixed rank-12 interface, advance basis12 to an independent second-host experiment. Separate transport-only control from producer work with precomputed payloads and measure expansion/packing cost without socket traffic. Freeze independent roots and an adaptive policy with known sender materialization state, batch size and declared bandwidth contract; compare full16, basis12, padded control and actual TCP loopback/two-host transport. Consider an explicitly bounded-width endian-stable encoding for centers and radii; charge framing, validation, serialization and expansion, and retain a matched packed full16 baseline. Test fanout to multiple receivers with producer builds charged once, backpressure and total payload/CPU/memory accounting. Treat WAN or constrained-link benefit as unmeasured until tested. No GPU/QPU work needed.
