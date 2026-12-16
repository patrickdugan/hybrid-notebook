# CBS-20: Certified Compositional Stochastic Compression — Final Qualification Report

**Status:** Closeout complete (`CBS20_CLOSEOUT_QUALIFIED`). Five mathematical, exact-replay, bounded-cache, policy-lifting, and formal-core gates **PASS**. The runtime and storage amortization gate (`AMORTIZATION_BENEFIT_PASS`) is recorded as an explicit **negative diagnostic result**: exact arithmetic sharing, mutual-star stochastic quotients, and fresh action pruning compose cleanly and are mathematically sound, but additional quotient relation proofs grow transmitted payloads in every measured case, cold-process timing shows high variance and decode overhead, and small fixed rational caches saturate under multi-price eight-qubit schedules. This report concludes the CBS proof-compression line.

Supporting deep-dive notes:
- Composed quotient architecture and five-controller audit: [COMPOSITION.md](COMPOSITION.md)
- Formal Lean 4.34.1 mathematical core: [FORMAL.md](FORMAL.md)
- Wider finite-cache probe on `cap4-full`: [WIDE-CACHE.md](WIDE-CACHE.md)
- Machine-checked closeout gate summary: [GATES.json](GATES.json) (verified by [gates.py](gates.py))

---

## 1. Decision Gates

| Gate | Verdict | Authoritative Evidence |
|---|---|---|
| `EXACT_REPLAY_PASS` | **PASS** | All 5 registered controllers pass exact parity with frozen CBS-17/18/19 receipts across 41 configuration pairs (82 coupled/direct arm replays), plus 27,648 synthetic cache-equality checks, 36 rejection controls, 6 byte-identical legacy CBS-18/19 receipts, 13 integrity-control rejections, and matched wide-cache parity on `cap4-full`. |
| `BOUNDED_CACHE_PASS` | **PASS** | All 44 bounded-cache arm replays (`0, 64, 256, 512, 2048` across 4 controllers, `512` on `cap4-strict-full`, and `16384/65536/131072` on `cap4-full`) respect every entry cap (`values`, `nodes`, `objectInsertions`), pass exact call accounting, and match plain replay digests bit-for-bit. **Scope limit:** entry caps do not bound rational bit-lengths, graph storage, temporary allocations, or total process RSS (`globalMemoryBound: false`). |
| `COMPOSED_QUOTIENT_PASS` | **PASS** | Both reduction orders (`stationary -> mutual -> prune` and `stationary -> prune -> mutual`) pass independent stage-by-stage verification on all 5 controllers (10 primary arms, 613,634 original-state label tuples, 60/60 threshold claims, 11 negative composition controls, and 9/9 byte-identical fresh-archive checkpoint replays). **Negative finding preserved:** relation certificates increase transmitted payload size in every measured case, so composition stays optional. |
| `CONCRETE_POLICY_LIFT_PASS` | **PASS** | Explicit composed action lifts \(L'(u,j) = L(u, K(P(u), j))\) and original all-state proper continuations at horizon 0 pass independent evaluation on the original graphs across **1,064,960 selected concrete actions** and all 60 sharp/infeasible threshold claims, including horizon-0 continuation-omission and tied-face controls. |
| `FORMAL_CORE_PASS` | **PASS** | [CompositionalCompression.lean](CompositionalCompression.lean) compiles cleanly with Lean 4.34.1 (`5045d0056413266e57c625dcd7c365b10e377c52`): **43 theorems**, zero `sorry`/`admit`, and only `propext`, `Classical.choice`, and `Quot.sound` ([formal-receipt.json](formal-receipt.json), [formal-axioms.txt](formal-axioms.txt)). **Scope limit:** verifies the finite integer-scaled mathematical core, not the JS checker or rational scaling bridge. |
| `AMORTIZATION_BENEFIT_PASS` | **NEGATIVE (DIAGNOSTIC)** | Deterministic work savings are substantial (73.4–85.5% Bellman visit reduction for coupled vs direct; 3.23–37.04% additional visit reduction for `mutual -> prune`; 96.23–99.36% weighted-term reduction under non-saturating exact DAG; 55.56% Bellman visit savings under incremental horizon extension `H = 8 -> 12 -> 16`). However, universal runtime and storage amortization is **not qualified**: paired serial composed timings reverse direction across rounds, `cap4-full` composed timing is a single concurrent sample, composed payloads grow in every measured case, packing-only decode overhead slows small-file replay, and 512-value bounded caching saturates heavily on multi-price eight-qubit schedules. |

---

## 2. Phase A: Full Five-Controller Compression Qualification

All five registered CBS-17/18/19 controllers were built into lossless packed artifacts (`packed-*.json`) and independently replayed against externally frozen CBS-17/18 results (`qualify.js`). The four controllers `cap3-serial`, `cap3-full`, `phase-two-slot`, and `cap4-full` completed the full 9-configuration matrix (`plain`, `packing-only`, `dag-only`, `packed-dag`, and `packed-bounded-{0, 64, 256, 512, 2048}`); the second large controller `cap4-strict-full` completed the full 5-way encoding/arithmetic factorial (`plain`, `packing-only`, `dag-only`, `packed-dag`, `packed-bounded-512`). Every configuration on every controller produced byte-identical canonical replay digests (excluding expectation diagnostics) on both `coupled` and `direct` arms.

### 2.1 Graph Sizes, Bellman Visits, and Payload Compression

| Controller | Original (states / actions) | Coupled (states / actions) | Direct visits | Coupled visits (saved) | Distinct prices | Combined raw JSON (orig → packed) | Combined gzip-9 (orig → packed) |
|---|---:|---:|---:|---:|---:|---:|---:|
| `cap3-serial` | 189 / 4,169 | 85 / 1,026 | 133,408 | 32,832 (-75.4%) | 1 | 946,504 → 178,425 B (-81.1%) | 44,605 → 38,021 B (-14.8%) |
| `cap3-full` | 245 / 5,681 | 100 / 1,190 | 181,792 | 38,080 (-79.1%) | 1 | 1,223,798 → 233,483 B (-80.9%) | 56,416 → 48,739 B (-13.6%) |
| `phase-two-slot` | 209 / 2,246 | 106 / 598 | 71,872 | 19,136 (-73.4%) | 1 | 659,722 → 149,184 B (-77.4%) | 36,683 → 34,140 B (-6.9%) |
| `cap4-full` | 785 / 25,840 | 233 / 3,929 | 4,961,280 | 754,368 (-84.8%) | 17 | 22,395,167 → 4,184,570 B (-81.3%) | 1,381,110 → 996,014 B (-27.9%) |
| `cap4-strict-full` | 785 / 25,648 | 213 / 3,708 | 3,693,312 | 533,952 (-85.5%) | 8 | 18,889,229 → 3,324,506 B (-82.4%) | 1,003,145 → 758,494 B (-24.4%) |

Packed serialization consistently shrinks raw JSON by **77.4%–82.4%** across all five controllers. After gzip level 9, savings are **6.9%–14.8%** on the three smaller controllers and **24.4%–27.9%** on the two eight-qubit controllers (where the dictionary-deduplicated rational stream compresses substantially better than repeated string literals).

### 2.2 Exact Arithmetic Sharing and Bounded Cache Capacity Sweep

Weighted arithmetic terms evaluated across the exact DAG (`packed-dag`) and bounded cache caps (`maxValues`, with `maxNodes = 2048`, `maxObjects = 8192` except `0/0/0` at cap `0`, and `16384 / 65536 / 131072` in the wide probe):

| Controller (arm) | Naive weighted terms | Unbounded DAG (`vals`) | Cap 0 | Cap 64 | Cap 256 | Cap 512 (`fb`) | Cap 2,048 (`fb` / `unc`) | Wide `16k` (`fb`) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| `cap3-serial` (C) | 119,790 | 1,599 (-98.67%, 362) | 111,419 | 21,750 | 1,835 | 1,599 (0) | 1,599 (0 / 0) | — |
| `cap3-serial` (D) | 410,490 | 1,686 (-99.59%, 365) | 369,049 | 70,241 | 2,503 | 1,686 (0) | 1,686 (0 / 0) | — |
| `cap3-full` (C) | 140,194 | 2,382 (-98.30%, 522) | 131,089 | 38,611 | 19,667 | 2,382 (0) | 2,382 (0 / 0) | — |
| `cap3-full` (D) | 549,716 | 2,401 (-99.56%, 526) | 491,873 | 140,756 | 69,081 | 2,401 (0) | 2,401 (0 / 0) | — |
| `phase-two-slot` (C) | 56,995 | 1,287 (-97.74%, 334) | 47,396 | 14,596 | 4,156 | 1,287 (0) | 1,287 (0 / 0) | — |
| `phase-two-slot` (D) | 179,169 | 1,363 (-99.24%, 353) | 138,144 | 42,202 | 7,399 | 1,363 (0) | 1,363 (0 / 0) | — |
| `cap4-full` (C) | 2,984,683 | 112,619 (-96.23%, 9,467) | 2,840,848 | 1,785,799 | 1,646,103 | 1,602,823 (384,464) | 1,512,260 (310,092 / 53,886) | **112,619** (0) |
| `cap4-full` (D) | 16,350,603 | 120,343 (-99.26%, 10,692) | 15,091,054 | 9,214,958 | 8,602,574 | 8,369,612 (2,211,066) | 7,878,558 (1,802,926 / 287,910) | **120,343** (0) |
| `cap4-strict-full` (C) | 2,244,580 | 72,921 (-96.75%, 8,026) | — | — | — | 1,169,997 (277,458) | — | — |
| `cap4-strict-full` (D) | 12,744,666 | 81,595 (-99.36%, 8,607) | — | — | — | 6,325,765 (1,663,085) | — | — |

Key empirical finding on cache sizing:
- On all three single-price schedules (`cap3-serial`, `cap3-full`, `phase-two-slot`), `maxValues = 512` eliminates all value-cap fallbacks and matches the unbounded exact DAG's **97.7%–99.6%** weighted-term reduction.
- On the multi-price eight-qubit schedules (`cap4-full`: 17 supporting prices, 13,750 distinct rational strings; `cap4-strict-full`: 8 prices, 10,424 strings), `maxValues = 512` saturates early, cutting weighted-term savings roughly in half (~46%–50%). Even `maxValues = 2,048` on `cap4-full` hits both value and node caps (`53,886` coupled / `287,910` direct uncached evaluations).
- Raising the fixed budget to `maxValues = 16,384, maxNodes = 65,536, maxObjects = 131,072` on `cap4-full` ([wide-cap4-full.json](wide-cap4-full.json), [WIDE-CACHE.md](WIDE-CACHE.md)) eliminates all value and node fallbacks and restores full **96.23% (coupled) / 99.26% (direct)** weighted-term savings at **446,836 KiB (~436.36 MiB)** whole-process peak RSS while matching plain replay digests exactly (`111f3563...` coupled, `3b762433...` direct).

### 2.3 Factorial Timing and Memory Breakdown (`cap3-serial`, 3 Cold-Process Paired Rounds)

From [benchmarks-cap3-serial.json](benchmarks-cap3-serial.json) (Node `v24.24.0`, fresh process per sample, alternating configuration order, concurrent qualification active):

| Configuration | Median total wall (ms) | Median total CPU (ms) | Parse (ms) | Decode (ms) | Coupled setup / Bellman / pol (ms) | Direct setup / Bellman / pol (ms) | Peak RSS (KiB) | Max observed heap (MiB) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| A. `plain` | 3,526.0 | 5,608.7 | 17.5 | 0.1 | 648.7 / 915.4 / 92.1 | 73.1 / 1,869.0 / 54.2 | 151,132 | 60.9 |
| B. `packing-only` | 4,009.0 | 6,591.7 | 2.1 | 97.9 | 520.6 / 807.3 / 103.8 | 108.8 / 2,047.0 / 74.8 | 155,732 | 65.9 |
| C. `dag-only` | 2,473.6 | 4,903.2 | 12.7 | 0.1 | 503.8 / 396.6 / 93.0 | 163.5 / 1,213.3 / 104.3 | 153,332 | 62.2 |
| D. `packed-dag` | 3,060.9 | 5,414.7 | 1.9 | 113.4 | 453.1 / 438.7 / 52.7 | 105.3 / 1,169.4 / 76.7 | 156,472 | 64.0 |
| E. `packed-bounded-512` | 3,164.5 | 6,398.2 | 3.9 | 160.1 | 785.8 / 695.6 / 69.4 | 106.7 / 1,089.6 / 88.3 | 155,740 | 67.4 |

Packing reduces JSON parse time (17.5 → 1.9 ms), but packed decoding adds ~98–160 ms, making `packing-only` slower than `plain` on `cap3-serial`. Exact expectation sharing (`dag-only`) achieves the lowest wall (2,473.6 ms) and CPU (4,903.2 ms) times; adding bounded-cache accounting overhead (`packed-bounded-512`) raises CPU time above `plain` (6,398.2 vs 5,608.7 ms) despite identical weighted-term counts.

---

## 3. Phase B: Compositional Stochastic Quotient and Policy Lifting

Both reduction orders were integrated into an independently checked proof session ([compose.js](compose.js), [session.js](session.js), [compose-audit.js](compose-audit.js)) where every stage reconstructs its output graph from checked witnesses on its actual input graph:

1. `mutual_prune`: \(G \to Q_{\text{stationary}} \to Q_{\text{mutual}} \to Q_{\text{pruned}}\)
2. `prune_mutual`: \(G \to Q_{\text{stationary}} \to Q_{\text{pruned}} \to Q_{\text{mutual}}\)

| Controller | Stationary (st / act / visits) | Coupled baseline (st / act / visits) | `mutual_prune` (st / act / visits, vs coupled) | `prune_mutual` (st / act / visits, vs coupled) | `mutual_prune` ctx+table raw / gzip |
|---|---:|---:|---:|---:|---:|
| `cap3-serial` | 85 / 1,263 / 40,416 | 85 / 1,026 / 32,832 | 59 / 646 / 20,672 (-37.04%) | 61 / 684 / 21,888 (-33.33%) | 137,943 / 23,006 B |
| `cap3-full` | 100 / 1,456 / 46,592 | 100 / 1,190 / 38,080 | 71 / 769 / 24,608 (-35.38%) | 73 / 815 / 26,080 (-31.51%) | 182,473 / 30,533 B |
| `phase-two-slot` | 106 / 813 / 26,016 | 106 / 598 / 19,136 | 89 / 476 / 15,232 (-20.40%) | 97 / 554 / 17,728 (-7.36%) | 110,566 / 21,596 B |
| `cap4-full` | 233 / 4,710 / 904,320 | 233 / 3,929 / 754,368 | 215 / 3,802 / 729,984 (-3.23%) | 215 / 3,804 / 730,368 (-3.18%) | 1,990,684 / 481,050 B |
| `cap4-strict-full` | 213 / 4,625 / 666,000 | 213 / 3,708 / 533,952 | 179 / 2,931 / 422,064 (-20.95%) | 195 / 3,351 / 482,544 (-9.63%) | 1,655,263 / 373,149 B |

Key Phase B findings (full details in [COMPOSITION.md](COMPOSITION.md)):
- **Order dominance:** Merging mutually equivalent states before pruning (`mutual_prune`) outperforms `prune_mutual` on every controller, saving **3.23%–37.04%** of Bellman action visits over the coupled baseline.
- **Concrete policy lifting & boundary preservation:** Across the 10 primary arms, independent replay compared **613,634 original-state label tuples**, matched all **60/60** sharp/infeasible claims, and independently evaluated **1,064,960 selected concrete actions** on the original graphs. At horizon 0, policy leaves return to the original all-state proper continuation checked by `risk.verifySSP`, even when finite-horizon pruning omits the original continuation action (`composed-controls.json` verifies this directly).
- **Idempotence probe (`cap3-serial`):** Repeating `mutual_prune` yields zero further reduction. Repeating `prune_mutual` removes 5 additional actions and merges 2 states, converging to the exact byte-identical 59-state / 646-action graph produced by `mutual_prune`. This is an empirical probe, not a general idempotence theorem.
- **CBS-17 counterexample preserved:** Fixed-basis order intersection still yields no general switching invariant; every reduction requires complete transition couplings on the concrete graph.
- **Negative payload cost:** Additional relation certificates increase complete operational payloads in every measured case (`cap3-serial`: 118,460 → 139,484 B raw, 21,745 → 23,686 B gzip; `cap4-full`: 1,898,461 → 1,997,789 B raw, 473,958 → 483,555 B gzip).

---

## 4. Phase C: Lean 4.34.1 Formalization & Theorem Inventory

[CompositionalCompression.lean](CompositionalCompression.lean) compiles cleanly under official Lean **4.34.1** (`5045d0056413266e57c625dcd7c365b10e377c52`, SHA-256 `c72569f7190f128835ca0870dc7f54794fda121bfa7f830b2efa1d371c226c4a`) with **43 theorems**, zero `sorry`/`admit`, no Mathlib dependency, and only `propext`, `Classical.choice`, and `Quot.sound` ([formal-receipt.json](formal-receipt.json), [formal-axioms.txt](formal-axioms.txt), [FORMAL.md](FORMAL.md)).

| Group | Count | Theorem Names (`CBS20.*`) |
|---|---:|---|
| Finite expectations & canonicalization | 7 | `wsum_congr`, `wsum_mono`, `wsum_eq_support`, `wsum_permute`, `wsum_merge`, `wsum_scale`, `expression_scale_exact` |
| Cache-independent evaluation | 4 | `memo_exact`, `remember_sound`, `bounded_remember_sound`, `capacity_independent_result` |
| Scalar minimizing-face extrema | 7 | `face_refines_refl`, `face_refines_antisymm`, `coupled_face_refines`, `face_bellman_simulation`, `face_unique`, `matched_low_attains`, `matched_high_attains` |
| Max-reliability lexicographic endpoints | 6 | `reach_refines_refl`, `reach_refines_antisymm`, `coupled_reach_refines`, `reach_bellman_simulation`, `max_unique`, `matched_max_attains` |
| Action couplings, boundaries & induction | 9 | `coupling_mass_equal`, `matched_face_action`, `matched_reach_action`, `terminal_face_boundary`, `continuation_face_boundary`, `terminal_reach_boundary`, `continuation_reach_boundary`, `coupled_face_simulation`, `coupled_reach_simulation` |
| Representative mutual-star quotient | 7 | `wsum_pushforward`, `face_action_push`, `reach_action_push`, `face_rows_push`, `reach_rows_push`, `mutual_star_face_quotient`, `mutual_star_reach_quotient` |
| Composed concrete lifts & replay | 3 | `policy_lift_composes`, `composed_action_valid`, `finite_witness_replay` |

**Formal vs executable boundary (explicit in `formal-receipt.json`):** The Lean theorems prove the finite integer-scaled mathematical core (`finiteIntegerScaledMathematics`, `coupledBellmanInduction`, `explicitRepresentativePushforward`). They do **not** verify the JavaScript checker implementation (`javascriptCheckerVerified: false`), mechanize the rational-to-integer scaling bridge (`rationalScalingBridgeMechanized: false`), import concrete JSON benchmark graphs into Lean (`concreteGraphArtifactsImportedIntoLean: false`), or establish a global memory bound (`globalMemoryBound: false`).

---

## 5. Phase D: Scaling, Break-Even Amortization, and Negative Diagnostics

The break-even condition for amortizing a reduced graph proof over \(N\) independent query batches is:

\[
N(T_{\mathrm{direct}} - T_{\mathrm{reduced}}) > T_{\mathrm{setup,reduced}} - T_{\mathrm{setup,direct}}.
\]

### 5.1 Coupled vs Direct Break-Even (`cap3-serial`, Median of 3 Paired Cold Samples)

From [benchmarks-cap3-serial.json](benchmarks-cap3-serial.json), measuring \(T_{\text{batch}} = T_{\text{bellman}} + T_{\text{claims}} + T_{\text{concretePolicies}}\):

| Configuration | \(\Delta T_{\text{setup}}\) (ms) | \(\Delta T_{\text{batch}} = T_{\text{direct}} - T_{\text{coupled}}\) (ms) | Break-even \(N\) |
|---|---:|---:|---:|
| `plain` | +575.6 | +915.6 | 0.63 |
| `packing-only` | +411.8 | +1,210.1 | 0.34 |
| `dag-only` | +340.3 | +827.2 | 0.41 |
| `packed-dag` | +347.8 | +754.5 | 0.46 |
| `packed-bounded-512` | +679.1 | +412.1 | 1.65 |

On single-price `cap3-serial`, the CBS-17 coupled reduction already breaks even within **1–2 batches** against the unreduced direct verifier (and even faster on the 8-qubit controllers where coupled verification cuts visits by ~85%).

### 5.2 Incremental Horizon Extension and Supporting-Price Diversity

- **Incremental horizon extension** ([benchmarks-amortization-cap3-serial.json](benchmarks-amortization-cap3-serial.json), `H = 8 -> 12 -> 16`, `packed-bounded-512`): Reusing one append-only verified prefix instead of reopening cold sessions at each horizon cuts cumulative Bellman visits by **55.56%** on both arms (coupled: 73,872 → 32,832 actions, setup 1,046.0 → 281.1 ms; direct: 300,168 → 133,408 actions, setup 189.9 → 79.2 ms). Repeated reads on an accepted prefix perform **0** Bellman actions (100 full schedule reads in ~30–38 ms). Because incremental horizon extension scales linearly with the per-layer state/action count while repeating the same supporting prices, **graph reduction** (cutting per-layer actions by 75–85%) and **exact arithmetic sharing** (cutting weighted terms by 96–99%) are complementary — provided the rational cache does not saturate.
- **Supporting-price diversity:** Single-price schedules (`cap3-serial`, `cap3-full`, `phase-two-slot`) need only 263–526 distinct interned rational values, fitting comfortably inside `maxValues = 512`. Multi-price eight-qubit schedules (`cap4-strict-full`: 8 prices, 8,607 values; `cap4-full`: 17 prices, 10,692–13,750 values) overwhelm small caches, making cache budget proportional to price diversity rather than graph size alone.

### 5.3 Why `AMORTIZATION_BENEFIT_PASS` Is Negative (Diagnostic)

Even though the mathematical reductions and exact arithmetic savings are verified, the combined composed-quotient + packed + bounded-cache architecture fails qualification as a universal runtime/storage win:
1. **Unstable composed timing on `cap3-serial`:** Across 3 paired cold-process rounds ([composed-benchmark-cap3-serial.json](composed-benchmark-cap3-serial.json)), `coupled` spanned 1,283–2,276 ms, `mutual_prune` spanned 1,043–2,502 ms, and `prune_mutual` spanned 913–1,875 ms, reversing sign in one matched round. No serial prefix curve stayed faster across all three paired samples.
2. **Single-sample large composed timing:** On `cap4-full` ([composed-benchmark-cap4-full.json](composed-benchmark-cap4-full.json), 1 concurrent sample per arm), `mutual_prune` took 45.70 s vs 50.75 s for `coupled` while removing only 3.23% of Bellman visits and increasing peak RSS (288.6 → 329.4 MiB).
3. **Payload inflation:** Composed stage proofs increase both raw and gzip payloads on every measured controller.
4. **Decode and bounded-cache overhead:** Packing slows small-file replay when decoded on every cold run (`packing-only` 4,009 ms vs `plain` 3,526 ms), and bounded-cache accounting overhead raises CPU cost on `cap3-serial`.

**Operational conclusion:** Use the CBS-17 stationary+coupled reduction plus unbounded/price-sized exact expectation DAG (`dag-only` or `packed-dag` when wire size matters). Keep composed mutual-star+pruning stages **optional** (beneficial only when many distinct queries reuse a single verified context and mutual reduction is substantial, as in `cap4-strict-full` at -20.95% visits rather than `cap4-full` at -3.23%).

---

## 6. Reproducibility Bundle, Independent Replay Commands, and Consolidated Limitations

### 6.1 Exact Replay Commands

From `research/tensor_geometry/compactness_bound_synthesis_20` (Node 22+, Python 3.10+, and Lean 4.34.1 for formal audit):

```sh
# 1. Bundle integrity, manifest, and decision gates
python3 manifest.py
python3 integrity-controls.py > /tmp/cbs20-integrity.json && diff -u integrity-controls.json /tmp/cbs20-integrity.json
python3 gates.py

# 2. Synthetic cache controls, legacy CBS-18/19 parity, wide-helper and composition controls
node controls.js > /tmp/cbs20-controls.json && diff -u controls.json /tmp/cbs20-controls.json
node legacy-check.js > /tmp/cbs20-legacy.json && diff -u legacy-receipt.json /tmp/cbs20-legacy.json
node wide-cache.js compare-controls > /tmp/cbs20-wide-controls.json && diff -u wide-controls.json /tmp/cbs20-wide-controls.json
node compose-audit.js controls > /tmp/cbs20-composed-controls.json && diff -u composed-controls.json /tmp/cbs20-composed-controls.json

# 3. Lean 4.34.1 formal core audit (43 theorems, allowlisted axioms only)
python3 formal-audit.py > /tmp/cbs20-formal.json && diff -u formal-receipt.json /tmp/cbs20-formal.json

# 4. Five-controller composed quotient + concrete policy lift replay (both reduction orders)
for c in cap3-serial cap3-full phase-two-slot cap4-full cap4-strict-full; do
  node compose-audit.js replay "$c" > "/tmp/cbs20-composed-$c.json"
  python3 compare-receipt.py "composed-$c.json" "/tmp/cbs20-composed-$c.json"
done

# 5. Five-controller exact arithmetic qualification matrices (ignore only zlib-version gzip counts)
for c in cap3-serial cap3-full phase-two-slot cap4-full cap4-strict-full; do
  node qualify.js replay "$c" > "/tmp/cbs20-qual-$c.json"
  python3 compare-receipt.py "qualification-$c.json" "/tmp/cbs20-qual-$c.json"
done
```

### 6.2 Consolidated Limitations

1. **Formal-to-executable gap:** Lean verifies the integer-scaled mathematical core (43 theorems); it does not verify the JavaScript parser, verifier, rational arithmetic library, or JSON-to-Lean import.
2. **Entry caps are not memory bounds:** Bounded-cache limits count stored values, DAG nodes, and WeakMap insertions only. BigInt rational bit-lengths, graph storage, temporary decoder allocations, and V8 heap/RSS remain unbounded by those caps.
3. **Timing diagnostics are non-authoritative:** Wall-clock and CPU timings were collected under shared-host concurrency (`v24.24.0`) with 3 paired cold reps on `cap3-serial` and 1 observation on `cap4-full`; they establish variance and negative caveats rather than a universal speedup guarantee.
4. **Heuristic discovery and non-global minimality:** Mutual-class and pruning discovery uses the conservative candidate limit (12) and guarantees soundness via independent checking, not global quotient minimality.
5. **Horizon and input hardening:** The verifier caps horizon at 64 (registered schedules use 8, 12, 16); adversarial JSON parser hardening and arbitrary stage-sequence depth limits remain outside this scope.
6. **Synthetic controller scope:** All five controllers are synthetic reliability and scheduling benchmarks (`0` GPU/QPU expenditure). General equality of non-extremal policies and fixed-basis intersection invariants (CBS-17 counterexample) remain outside the guarantee.
7. **Research direction closed:** All six CBS-20 decision gates are resolved. No further research cycle is opened for marginal runtime or payload tuning.
