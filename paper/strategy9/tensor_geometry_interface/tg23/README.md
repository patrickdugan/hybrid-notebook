# TG-23: Exact signed-shift orbit prefilter and combined dispatch

**All five registered gates pass; mixed-mechanism negative control retained.** The normalized absolute-moment screen preserves all original orbit reuse while avoiding most canonicalizations. Aggregate service differences relative to guard are small. The combined dispatcher loses substantial rank reuse when both mechanisms occur in one batch. Keep explicit mechanism choices available. Generic bounded synthetic signed-shift observables, no cryptographic workload, hardware, production or arbitrary-circuit claim.

Parent TG-22 `ce8e63ea874c6dcbb96a21fd589d9aef9254229e`. [Frozen source/protocol](https://github.com/patrickdugan/hybrid-notebook/tree/eef7fc0239a67ddd9a94fd11688c833804f56a66/paper/strategy9/tensor_geometry_interface/tg23). Ancestor AGENTS.md checked in preceding TG22 branch, none found. New prepare.py verifies parent source hashes, strips only benchmark entry point. Ordinary/UBSan builds clean; no pre-freeze execution, no discarded samples.

## Exact invariant and dispatch

Signed shift and nonzero scalar multiplication preserve the number of nonzero entries, sum |h|/max |h|, and sum h^2/(max |h|)^2. Proportional groups are established by exact sparse cross-products before signature evaluation. For distinct classes sharing support cardinality, compute the first normalized moment, optionally the second; compare using integer cross-products under the original bounded coefficient/size contract. A mismatch proves distinct orbit classes. A match is only a necessary condition and can be a collision. Canonicalize only members of non-singleton signature groups using the exact parent doubled-antisymmetric rotation key, retaining exact canonical key equality before sharing a convolution. All other classes contract directly. Scale duplicate proportional outputs exactly, including absolute radius. No probabilistic reuse decision. Invariants preserve every true orbit equivalence. The auto arm uses the two-moment prefilter; if any candidate exists, serves the batch with orbit/direct, otherwise the TG22 screen8 mechanism. It can lose rank reuse on mixed batches. No claim of cost-optimal dispatch. Original frames and exact directed scalar contract unchanged.

## Timing

Original 71 IX cases (16840 queries), 16 fresh dependent/short cases, 8 fresh collision/mixed cases; 95 cases x6 arms x3 reps=1710 timed solves. Original TG21 requests and JS reference pinned by parent manifest. Fresh seeds 230801/230802. Collision fixture has sixteen rows with same absolute multiset up to scaling, two planted shifted pairs. Mixed fixture has one true shifted pair and a rank-two family of other rows. Independent schoolbook references for fresh controls. Linux EPYC9V74, g++ C++20 O3 native, CPU0. Service construction, destruction, framing validation, conversion, plan/signature work, canonicalization, rank work and all exact output handling charged. Common fixtures/oracle and outer exact checks excluded. Three shuffled reps on one host, no significance or cross-host claim. Service23 sizeof=7536, Run23=608; inherited 48*d convolution scratch, 16*d payload in screen8/auto; conversion, orbit and response capacities recorded. Local fixed-array plan/signature scratch, compiler stack/temporaries, input/basis, allocator/runtime excluded from accounted workspace; no whole-process-memory equality. All resources and samples retained.

Sum of case median elapsed ms:

| Stratum | Guard | Orbit_all | Screen8 | Moment1 | Moment2 | Auto |
|---|---:|---:|---:|---:|---:|---:|
| All | 1065.809 | 1322.669 | 1049.439 | 1050.086 | 1052.429 | 1047.871 |
| Original | 1023.644 | 1269.929 | 1016.383 | 1006.476 | 1009.181 | 1010.160 |
| Original orbit | 34.686 | 19.621 | 34.584 | 19.079 | 19.457 | 19.560 |
| Original proportional | 12.378 | 22.737 | 12.009 | 12.269 | 12.054 | 12.720 |
| Fresh dependent target | 24.817 | 30.724 | 18.408 | 24.379 | 24.032 | 18.370 |
| Signature collision | 7.535 | 9.300 | 7.678 | 9.271 | 9.375 | 9.565 |
| Mixed orbit/rank | 6.029 | 7.900 | 3.226 | 6.030 | 6.017 | 6.020 |

Gates moment2 original/guard=0.985872 (<=1.05), orbit-family/guard=0.560946 (<=0.65), orbit-family contractions=72 matches orbit_all; auto original/guard=0.986828 (<=1.05), fresh target/screen8=0.997914 (<=1.05). All pass. Original guard performs 15898 contractions; all orbit paths perform 15472, avoiding 426 after proportional grouping. Original orbit_all canonicalizes 16840 queries; moment1 658, moment2 500 (only two outside original orbit family). Both moment scans visit 7115200 nonzero coefficients; canonicalization savings do not eliminate signature cost. Original auto builds 24 certificates; no nonproportional hits. Fresh target auto preserves 352 span hits and 416 contractions, with zero signature candidates. On collision controls, all 256 representatives become candidates, 32 orbit hits and 224 contractions; overhead exceeds guard. On mixed controls auto and moment paths use 176 contractions and no span hits versus screen8 48 and 144 span hits. This is a real opportunity-cost failure despite exact outputs. Keep guard, screen8 and orbit screen as separate options. The combined selector should not be promoted as universally preferable. Aggregate gains over guard are within descriptive timing variation; original orbit-family improvement is the specific evidence. Further synthetic selector variants have limited application relevance until an observable workload from an actual finite circuit is specified.

## Verification

Every invocation checks 20480 signed shift/scale invariant and canonical-key equalities, 1024 distinct-orbit same-moment collisions, 1024 parent modular screens plus determinant-251 collision, 90 parser rejections and 15 valid transitions. 1710 timed and 1140 audit/UBSan solves, 1653840 scalar equalities against exact original or schoolbook reference. Each replay audits 900096 convolution coefficients (first/last archived cases and new controls, all study21 batches), combined 1800192. All 570 deterministic ledgers and diagnostic output digests match. Exact equality precedes FNV. Verifier checks source pins, complete raw CSV archive hashes, original/fresh ledgers, all gates and negative mixed control. UBSan clean. No Lean, hosted CI, second physical host or QPU/GPU expenditure. Raw per-query result vectors not archived, regenerate via parent fixtures and fresh generator.

From tg23:

    python3 prepare.py
    node ../tg21/export.js ../tg21/fixtures
    g++ -std=c++20 -O3 -march=native -Wall -Wextra tg23.cpp -o /tmp/tg23
    g++ -std=c++20 -O2 -march=native -Wall -Wextra -fsanitize=undefined -fno-sanitize-recover=all tg23.cpp -o /tmp/tg23-ubsan
    for d in 128 512 1024; do
      /tmp/tg23 1 audit "$d" ../tg21/fixtures > /tmp/tg23-audit$d.csv
      /tmp/tg23-ubsan 1 audit "$d" ../tg21/fixtures > /tmp/tg23-ubsan$d.csv
    done
    python3 verify.py

Run three reps for new timings; elapsed values need not reproduce. Archive is lossless JSON/gzip/base64 of nine original CSVs with raw SHA256 manifest. Deterministic replay fields exclude rep/ns/cpu_ns/cold_ns/warm_ns. Source, verifier, receipts, logs committed. Next research priority: connect to finite Shor application benchmarks and paper PR38, instead of further synthetic rank expansion.
