# TG-10: Native progressive multiresolution observable transfer

**Verdict: PASS_CONTROLLED_LINK_PILOT.** Both prospective timing gates pass, as do timed exact output comparisons, full update audits and UBSan. Progressive rank transmission wins the controlled paced aggregate, while rank replacement is faster in the unpaced aggregate. The result does not establish an actual remote-network or general quantum-simulation advantage.

Parent [TG-09](https://github.com/patrickdugan/hybrid-notebook/tree/1ac4d25f83e5d736dc69dfdb4e44c3eb7015cef9/paper/strategy9/tensor_geometry_interface/tg09). [Frozen source hash and protocol](https://github.com/patrickdugan/hybrid-notebook/blob/6f45ef4d39935652220ca0b864c48120a3c21032/paper/strategy9/tensor_geometry_interface/tg10/PROTOCOL.md), committed before first execution; the source was compiled beforehand. No applicable AGENTS.md at repository root, paper, paper/strategy9, or tensor_geometry_interface. The experiment concerns the four-direction periodic integer observable interface. No QPU/GPU or cryptographic workload.

## Implementation

All arms use the same native sparse line-sum encoder. For N divisible by even dyadic m, with k=N/m, two axial line arrays use k terms per shift and two diagonal arrays use 2k-1 terms. The encoder evaluates exactly 6N-2m paired sparse terms at a newly requested scale, followed by the TG-09 gauge normalization. These counts exclude the arithmetic cost of gauge normalization, detail construction and receiver service, all of which are included in elapsed wall time. The normalized rank interface contains 4m-4 pairs. The tile encoders construct all m^2 tile values from the same normalized arrays, so they need not enumerate the underlying grid anew. No geometry precomputation is assumed free beyond the fixed analytic profile formula.

Five arms:

- `tile_replace`: transmit every tile pair at each higher requested resolution.
- `tile_progressive`: first send the requested tiles; at each refinement send three children per known parent and derive the fourth, including intermediate blocks for jumps.
- `rank_replace`: transmit the normalized line interface at each higher requested resolution.
- `rank_progressive`: first send the normalized interface at the requested level; on refinement send the exact rank difference using TG-09 details. Coarsen the newly encoded target arrays to obtain all necessary intermediate detail blocks. The receiver checks exact divisions by two and coarsening consistency at each step.
- `rank_eager`: transmit the finest N interface on the first aligned request of each epoch.

All arms keep only their finest acquired value representation in an epoch. Coarse revisits derive a temporary coarse representation locally, without sending new values. Every epoch has a new coefficient vector and resets the retained state; the fixed operator identifier denotes the same four projection directions. Shifted-origin requests use the identical exact direct square-sum fallback in every arm (including when a cached fine grid could answer them); a generated shifted origin may coincidentally be aligned. Thus this experiment tests the aligned hierarchy plus a conservative fallback, not an optimized shifted encoder. Each aligned request is a union of up to eight distinct tile IDs. Producer and receiver share an immutable seeded roster and the producer checks explicit request fields/indices against it.

Messages have 40-byte little-endian headers (magic, version, fixed operator ID, kind, epoch, sequence, resolution, format, count, payload bytes). Request payloads carry 32-bit tile IDs or two origin coordinates. Value messages contain signed int64 center/radius pairs (16 bytes), and include a header even for a zero-payload cache hit. Each ACK returns the exact requested center/radius pair, not a digest. Header kind/epoch/sequence/level and expected count/length are checked before reading the bounded payload, with maximum 65536 payload bytes. Transmitted and returned pairs are checked against a generous fixed absolute range; this is not a complete reconstructed-state provenance or hostile-input validation scheme. The integer decoder has exact parity and coarse-consistency checks. Signed intermediate radius coordinates are expected; the final query radius is checked nonnegative. Under the frozen bounds (|c|<=1e9, 0<=r<1e6, N<=64), even a whole-grid center is bounded by 4*N^2*1e9, or 1.6384e13, and all normalized coordinates/intermediates are safely within signed int64. UBSan independently tests the executed paths. No variable-width codec is used; this keeps all coordinate counts and payloads directly comparable. The service is not a production RPC or support for arbitrary external query rosters.

## Executed protocol

AMD EPYC 9V74, Linux, five allowed logical CPUs and four-CPU cgroup quota; producer and receiver pinned to CPUs 0 and 1. g++ Debian 14.2.0-19, C++20 `-O3 -march=native -Wall -Wextra`, assertions enabled. The included TG-06 renamed main produces an unused-function control-reaches-end warning; it is never called. Actual IPv4 TCP loopback, one forked receiver, TCP_NODELAY and five-second socket send/receive timeouts. At 10,000,000 application bytes/s the producer sleeps before each forward send for ceil(message_bytes*1e9/rate) ns, including the header; unpaced control uses the same path without sleep. Reverse requests and ACKs unpaced. This is explicit software serialization delay, not kernel shaping or a measured network bandwidth. No independent physical-host replay.

Two sizes N=16,64, two independent seeded roots 20270101/02, four shapes (ascending every level, jump/revisit, early stops, mixed aligned/shifted), four independent coefficient epochs per case, two rate conditions, five arms and three randomized repetitions: 32 cases, 160 case-arm keys, 480 completed timed solves. No timing-source changes or tuning after freeze, no completed runs discarded. The original seed values are literal deterministic fixture IDs, not calendar dates of experiments. Total timed process elapsed 1.88 s, user 0.30 s, system 0.28 s; reported max RSS 1792 KiB is whole-process accounting, not simultaneous producer+receiver or per-arm memory. Clock covers receipt of requests, all encoding, pacing, socket operations, receiver reconstruction, local service, exact ACK comparisons and counters. Excluded: shared independent pointwise reference, fixture generation, fork/connect/pin, final CPU/check report, waitpid and outer CSV serialization. Child CPU clock starts at receiver service entry, possibly before parent clock. Each timed solve has only 8–24 requests, so microsecond-scale differences are susceptible to scheduling noise. Three repeats, descriptive medians; no confidence interval or tail-latency inference.

## Timings

Sum of per-case median wall milliseconds, lower is better. All four shapes aggregate both sizes and both seeds.

| Rate | Shape | Tile replace | Tile progressive | Rank replace | Rank progressive | Eager rank | Rank prog / replace |
|---|---|---:|---:|---:|---:|---:|---:|
| unpaced | ascending | 4.380 | 4.224 | 2.303 | 2.434 | 2.334 | 1.057 |
| unpaced | jump | 4.646 | 4.777 | 2.834 | 2.899 | 2.783 | 1.023 |
| unpaced | early | 0.846 | 0.850 | 0.830 | 0.850 | 1.028 | 1.024 |
| unpaced | mixed shift | 4.392 | 3.945 | 2.380 | 2.499 | 2.403 | 1.050 |
| unpaced | all | 14.263 | 13.796 | 8.347 | 8.681 | 8.548 | 1.040 |
| 10 MB/s | ascending | 86.505 | 67.168 | 15.984 | 12.226 | 12.121 | 0.765 |
| 10 MB/s | jump | 71.252 | 69.941 | 14.856 | 13.768 | 13.624 | 0.927 |
| 10 MB/s | early | 3.443 | 3.414 | 3.482 | 3.531 | 7.984 | 1.014 |
| 10 MB/s | mixed shift | 39.094 | 37.983 | 10.702 | 10.386 | 12.201 | 0.970 |
| 10 MB/s | all | 200.294 | 178.507 | 45.024 | 39.911 | 45.930 | 0.886 |

Prospective gate 1: paced ascending+jump progressive/replacement = 0.842852, passes <=0.90. Gate 2: paced all progressive/strongest other fixed arm = 0.886425, passes <=1.10; best other fixed arm is rank replacement. Progressive wins 14/16 paced case medians versus replacement, worst 1.19325 (N=64 seed20270101 early), best 0.72054 (N=64 seed20270102 ascending). Unpaced progressive wins 5/16, worst 1.43662 (N=16 seed20270101 ascending), best 0.75629 (N=64 seed20270102 jump). Both frozen gates pass; there was no unpaced speed gate. Eager rank is slightly quicker on paced ascending/jump because it encodes the finest once, and has the same rank payload when all requests reach N. Its early-stop aggregate is 2.26x progressive. Early stops make eager unsuitable as a universal default. The software delays deliberately depend on bytes, so paced speedups are controlled-link results and not evidence of an independently measured network throughput.

## Structural and measured byte ledgers

Matched 16-byte pairs, all four coefficient epochs of one N=64 case (same pair counts for both seeds/rates):

| Shape | Tile replace | Tile progressive | Rank replace | Rank progressive | Eager rank |
|---|---:|---:|---:|---:|---:|
| ascending | 21840 | 16384 | 1920 | 1008 | 1008 |
| jump/revisit | 16656 | 16384 | 1136 | 1008 | 1008 |
| early | 48 | 40 | 40 | 32 | 1008 |
| mixed shift | 8360 | 8224 | 592 | 528 | 1008 |

These are aligned value pairs only. Shifted fallback adds one pair per shifted request equally to all arms. At N=64 ascending, progressive sends 252 pairs per epoch (4032 aligned payload bytes), versus 480 pairs for replacement and 4096 pairs for progressive tiles. A skipped level is included only as a detail block; no extra full intermediate interface. Early stopping sends just the reached rank. These exact counts attain the TG-09 linear-coordinate bound on this request family; bit-level optimality is unclaimed.

Sum of one median case record over all 32 cases for each arm (application bytes, not packet traffic; final 16-byte child CPU/check report per run excluded):

| Arm | Forward bytes | Reverse bytes | Paired encoder/fallback terms | Aligned pairs | Parent CPU ms | Receiver CPU ms |
|---|---:|---:|---:|---:|---:|---:|
| Tile replace | 3242496 | 69376 | 111040 | 201152 | 21.997 | 14.097 |
| Tile progressive | 2818560 | 69376 | 111040 | 174656 | 20.170 | 14.612 |
| Rank replace | 326144 | 69376 | 111040 | 18880 | 12.093 | 9.308 |
| Rank progressive | 230912 | 69376 | 111040 | 12928 | 12.352 | 9.506 |
| Eager rank | 343552 | 69376 | 48768 | 19968 | 12.180 | 9.427 |

Rank progressive reduces forward application bytes 29.2% versus rank replacement, total (including explicit requests and exact ACKs) by 24.1%. Same paired encoder/fallback count: the implementation recomputes at the requested target level; it does not reuse old producer arithmetic, only receiver information. Receiver refinement overhead, temporary arrays and local copies are charged but not separately profiled. No total-memory saving claimed. Every arm sends 64 shifted fallback pairs across these 32 median case records. Native full-tile progressive is a stronger byte baseline than naive tile replacement. It sends fewer bytes but costs more local work than retaining the compact line arrays.

## Validation and reproduction

Timed trials verify 8640 exact query pairs (17,280 integer-component comparisons), including all 960 shifted fallback responses. Two one-repeat campaigns, normal exact audit and UBSan (`-O2 -march=native -fsanitize=undefined -fno-sanitize-recover=all`), each complete all 160 keys with pacing disabled. Each compares every tile after each update against independent cell enumeration and every returned query pair, total 2,172,032 component comparisons per campaign (4,344,064 combined), including 320 shifted fallback pairs per campaign. No sanitizer diagnostics. No digest-only comparison. Audit clocks are excluded from performance. `verify.py` checks source/dependency/archive hashes, complete roster and all repetitions, independent formulas for exact forward/reverse bytes, pair counts, encoder/fallback terms, check counts, planned pacing, and both prospective timing gates. It does not infer elapsed-time equality or re-execute numerical kernels. `verify.log` records the successful replay. No new malformed-message fuzzing in TG-10; prior TG-08 parser tests do not establish this parser's hostile-input safety. No Lean formalization or hosted CI executed.

From tg10 directory, with sibling tg06/tg06.cpp from the pinned ancestor:

```sh
g++ -std=c++20 -O3 -march=native -Wall -Wextra tg10.cpp -o /tmp/tg10
/tmp/tg10 1 audit > /tmp/tg10-audit.csv
g++ -std=c++20 -O2 -march=native -fsanitize=undefined -fno-sanitize-recover=all tg10.cpp -o /tmp/tg10-ubsan
/tmp/tg10-ubsan 1 audit > /tmp/tg10-ubsan.csv
python3 verify.py /tmp/tg10-audit.csv /tmp/tg10-ubsan.csv
/tmp/tg10 3 > /tmp/tg10-new-timing.csv
```

Requires Linux with fork, TCP loopback and at least two allowed logical CPUs. Do not compile with -DNDEBUG because assertions include syscall checks. Original complete timed/audit/UBSan CSVs included; exact SHA-256 values pinned in verify.py. Local git network resolution for github.com failed; connector publication used. Test status is local, one virtualized host. No QPU or GPU expenditure.

## TG-11 proposed

Move from synthetic four-direction grids toward a real notebook workload. First construct a rank-revealing exact dictionary for a declared finite set of offset partitions or actual stored observable incidence matrices from IX-39–49, with certificate that every requested row lies in the retained span. Charge discovery and cache maintenance, prove bounded integer decoding and measure actual workloads with matched progressive/replacement and optimized forward comparators. A separate native all-translated-window encoder can exploit the Fourier zero structure from TG-09; the current fallback deliberately does not do this. Avoid further synthetic transport optimization until there is a demonstrated workload whose interface remains low rank. No QPU experiment warranted by TG-10 alone.
