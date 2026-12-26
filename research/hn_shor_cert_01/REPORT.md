# HN-SHOR-CERT-01 — ShorECDLP Certificate Transfer and Multidimensional Resource Assurance

**Date:** 2026-12-26  
**Branch:** `research/hn-shor-cert-01` (isolated from `patrickdugan/hybrid-notebook` `main`)  
**Status:** `HN_SHOR_CERT_01_COMPLETE_VERIFIED` — 92 standalone Lean 4.34.1 theorems (`leanchecker`-replayed, zero `sorry`, zero warnings, standard axioms only), 8 exact synthetic negative controls byte-replayed with measured CPU/RAM.  
**Scope boundary:** Defensive mathematical verification and contract audit only. No modification to any frozen judge or upstream file, no weakening of assumptions, no target-specific key-recovery circuit development, no execution against actual keys, no paid compute, and no challenge submission.

---

## 1. Executive Verdict: What the ShorECDLP Leaderboard Actually Establishes

The Yukon **ShorECDLP** leaderboard (`https://www.yukon.org/shorecdlp`, pinned to `Layr-Labs/shor-ecdlp-lean@7d85a524c6054b1f89f8dcff41a95cfce51cd339`) establishes a **strong, genuinely machine-checked mathematical certificate within a specific abstract ideal-quantum model**:

- For the same `Q`-independent straight-line program term `entry : StraightEntry`, the Lean 4.28.0 kernel (`leanchecker` + Expr-level `scripts/challenge/judge.lean` with `loadExts := false`, restricted to `{propext, Classical.choice, Quot.sound}`) proves that for every nonzero secp256k1 point `Q = d • G`, running the ideal noiseless adaptive quantum instrument `e.instantiate Q` from the single all-zero computational basis state `ket zeroBasisState` produces measurement histories whose protected candidate generator `verifiedCandidate layout Q history` recovers `(d : ZMod order)` with Born mass `≥ 99/100`, while respecting uniform upper bounds `bounds.qubits`, `bounds.tModel`, `bounds.measurements`, and four hard organizer limits `officialLimits` (`gateSlots`, `measurements`, `coefficientRows`, `candidateChecks`).

**What the public `Q×T` score (`182,056,142,079` at `@7d85a52`, a `1.012×10¹⁰×` reduction over the `Naive` baseline `1,842,680,969,632,432,996,352`) does NOT establish:**

1. **It is NOT a physical fault-tolerant spacetime volume or attack cost.** `bounds.qubits` is the static distinct wire-label union (`wires.dedup.length`), not live peak width or time-integrated qubit-time area `∫ m(t) dt`; `bounds.tModel` charges `CCX = 7`, every dyadic phase gate `P(dir, k) = 1` regardless of precision `k` (omitting Clifford+T synthesis gates and synthesis approximation error), and `{X, H, CX, xMeasureReset} = 0`; quantum error correction, surface-code distance, magic-state distillation, routing, physical noise, and wall-clock time are completely unmodelled.
2. **It hides massive shifts onto unpriced, limit-gated classical and measurement axes.** Compared to certified `Naive`, the certified `@7d85a52` record entrant (`a6675ce5-7d54-4cb9-8a6f-0383e1c33054`) reduces `Q×T` by `1.012×10¹⁰×`, while simultaneously **increasing**:
   - mid-circuit X-basis measurements by **1,467×** (`5,385,536 → 7,900,000,000`, which is **57.4×** its `tModel` and **401.9×** its derived Toffoli upper bound),
   - classical candidate checks by **1.21×10¹⁵×** (`26 → 31,525,197,391,593,528`, saturating **99.99999999999982%** of `officialLimits.candidateChecks = budget55`, only `56` candidates below the ceiling, using **1** quantum run paired with **28** virtual readout offsets), and
   - `Q`-dependent classical precomputation rows by **1,920×** (`512 → 983,040`, hitting **100.0%** of `officialLimits.coefficientRows`, while compiling an additional `1,048,576` `G`-only rows into `Straight` literals).
3. **Record `@7d85a52` does NOT Pareto-dominate `Naive` on the certified 5D resource vector.** On `(qubits, tModel, measurements, candidateChecks, coefficientRows)`, `Naive` and `Record @7d85a52` are **Pareto-incomparable** (formally proved in `ShorCertTransfer.lean: naive_record_pareto_incomparable`). Tightening `candidateChecks` from `budget55` to `Contract.lean`'s alternate named policy `budget48 = 2^48` **flips admissibility** from `{Naive, Record}` to `{Naive}` alone (`budget48_flips_admissibility`).
4. **The 2-hour (`120 min`) GitHub Actions verifier ceiling (`blacksmith-32vcpu-ubuntu-2404`) and runner RAM are separate hard feasibility boundaries**, unrecorded in `scripts/score.json` and non-compensatory with `Q×T` (`verifier_ceiling_blocks_lower_qt`).

---

## 2. Frozen Specification and Exact Source Pins

All upstream, leaderboard, Notebook, and EvalMath inputs are cryptographically pinned in [SOURCE_PINS.json](SOURCE_PINS.json):

- **Yukon ShorECDLP page:** `https://www.yukon.org/shorecdlp` (snapshot SHA-256 `ff103da89043489f7a6030c7d381af5a972eca356bf837f3494cda1433de9664`, `1,644,886` bytes, observed `sourceRef = 7d85a524c6054b1f89f8dcff41a95cfce51cd339`, `218` promoted submissions, `30` solvers, record updated `2026-12-26T06:06:58.594Z`).
- **Official Lean repository:** `Layr-Labs/shor-ecdlp-lean` @ `7d85a524c6054b1f89f8dcff41a95cfce51cd339` (`leanprover/lean4:v4.28.0`, Mathlib `fadcf92bfcfe7575bbdf04c6f83ab3ada53e3d42`; 34 frozen contract, framework, judge, script, and entrant files hashed by both Git blob SHA-1 and SHA-256).
- **Prior Hybrid Notebook foundations:** `HN-ASTRA-01` (`b4136515`), `ECDSAFAIL-02` (`73f3de46`, 42 verified decls), `ECDSAFAIL-04/-05` (`634dcac1`, 36 verified decls), `ECDSAFAIL-06` (`e363254c`, 12 verified decls), `ECDSAFAIL-07` (`fefcfbd3`, **failed 55-target CI gate — unqualified**), `TGB-02` (`f47641c2`), and `TGB-07` (`6ea3513a`).
- **EvalMath MAM-01/MAM-02:** `MoralityLabAI/EvalMath` @ `dc5a0d28b731c2d25cfff02d5b08ec0062767577` (`docs/multivariate_assurance_maxima.md`).

**Contract audit catch (`declaredScore` vs runner score):** `ShorECDLP/Challenge/Contract.lean:74` defines `declaredScore bounds := bounds.tModel`, whereas `benchmark.sh:265` and the Yukon leaderboard compute and rank `score = bounds.qubits * bounds.tModel` (`Q×T`). Additionally, when an entrant omits optional `extendedBounds`/`extendedCertificate` (as `@7d85a52` does), `scripts/challenge/judge.lean` falls back to `Certificate.extend`, emitting `toffoli_derived_upper_bound = floor(tModel / 7)` (`19,658,367`) and `nonClifford_derived_upper_bound = officialLimits.gateSlots` (`4 × 10^15`, `29 million × tModel`).

---

## 3. Exact Limits of Mathematical Transfer

Full premise-by-premise details reside in [TRANSFER_MATRIX.md](TRANSFER_MATRIX.md). The central structural finding is the **asymmetry between `ECDSAAdd` and `ShorECDLP`**:

- In **`ECDSAAdd`**, `Challenge.Certificate` was a signed-basis permutation triple (`Triple`) on an unknown `D = 2·|Point| ≈ 2^{257}`-dimensional input register, without native quantum-channel semantics inside `Contract.lean`.
- In **`ShorECDLP`**, `Challenge.Certificate` already lives natively inside finite-support complex quantum instrument semantics (`AdaptiveCircuit.run`), **but** `Certificate.success` evaluates the instantiated circuit **only on the 1-dimensional fixed input ket `ket zeroBasisState`** (with the target `Q = d • G` supplied solely via classical template instantiation `e.instantiate Q`).

| Prior Foundation | Transfer Verdict to `ShorECDLP` | Core Mathematical Reason |
|---|---|---|
| **HN-ASTRA-01** — Rank-one Choi criterion, 3-tier phase separation, witness multiplicity, static-support vs interval-area separation (`TM-01`–`TM-04`) | **PROVEN** | Transfers unconditionally. Discharges `HN-ASTRA-01-AUDIT-02` in pure Lean 4.34.1: `rankOne_choi_iff_collinear` proves `ShorECDLP.Quantum.CoherentlyImplementsOn` (`K_h = c_h U, ∑|c_h|² = 1`) is necessary and sufficient for exact averaged-channel equality, strictly between strict sign restoration (`+√p_h U`) and branch Gram + label preservation. Validates list-indexed `Instrument` multiplicity and separates `qubitCount` from live peak/area. |
| **ECDSAFAIL-02** (42 decls) — `ECDSAAdd` bridge & `2·card(Point) ≤ 2^m` (`TM-05`) | **INVALID** (top-level contract) | `ShorECDLP` has no `Triple`/514-wire `Bool × Point` contract, already uses native complex `AdaptiveCircuit`, and tests only `D = 1` fixed `|0⟩` at the contract boundary. |
| **ECDSAFAIL-02** (42 decls) — abstract linear core `gram_injective`, `linear_factor_card` (`TM-06`) | **CONDITIONAL** | Transfers only to internal `D ≥ 2` coherent sub-blocks with a separately proved exact linear no-bypass factorization `A = D ∘ E`. |
| **ECDSAFAIL-04/-05** (36 decls) — rank/fidelity & integer-qubit lower bounds (`TM-07a`/`TM-07b`) | **INVALID** (top-level) / **CONDITIONAL** (internal `D ≥ 2` sub-block) | At top-level `D = 1`, `f_1(0) = min(1, 2^0/1) = 1` collapses the bound to `m ≥ 0` (`cap_one_vacuous`, `fixed_input_zero_memory_cut_achieves_one`). Transfers conditionally to internal `D ≥ 2` isometric sub-blocks given explicit no-bypass cut factorization, trace preservation, and entanglement fidelity `F ≥ 1 - ε`. Cyclic-projector achievability remains analytic/non-Lean. |
| **ECDSAFAIL-06** (12 decls) — stopped-time & integral bounds (`TM-08a`/`TM-08b`) | **INVALID** (top-level) / **CONDITIONAL** (timed `D ≥ 2` sub-block) | Top-level has `D = 1`, no physical clock/stopping measure `μ_h`, and at `ε = 1/100 > 0` mean duration without a hard cap `T` yields zero universal area lower bound. Transfers conditionally only when a physical timing model supplies `μ_h`, integrability, cut factorization, and duration cap `T`. |
| **ECDSAFAIL-07** (55 targets) — formal cyclic achievability (`TM-09`) | **UNQUALIFIED** | **Not promoted.** Full 55-target Lean gate failed in CI (`workflow_run 49308774740`, `reportsAccepted = 0`). |
| **TGB-02** — finite-transcript compression (`TM-10a`/`TM-10b`) | **INVALID** (top-level) / **CONDITIONAL** (internal cut) | Top-level has no mixed source with inaccessible reference (`R = 1`) and `Z = 2^{7.9×10⁹}` makes finite-`Z` bottlenecks vacuous. Conditionally valid only for internal compression cuts; non-Lean. |
| **TGB-07** — budgeted allocation-state accounting (`TM-11a`/`TM-11b`) | **INVALID** (concrete `G*(Q)` optimality) / **CONDITIONAL** (accounting discipline) | TGB-07 assumes purely unitary `{X, CX, CCX}` checkpoint toggles (`O(2^L)` search on toy curves), excluding `xMeasureReset` and `recordGate`. Charging live wires + retained readout bits `O` separately from static wire union transfers conditionally when an allocation schedule is supplied. |
| **EvalMath MAM-01 / MAM-02** (`TM-12`) | **PROVEN** | Transfers directly: establishes scalar nonidentifiability of omitted/limit-only axes from `Q×T`, 5D Pareto incomparability of `Naive` vs `Record @7d85a52`, `budget55 → budget48` admissibility flip, and the 2-hour verifier ceiling as a hard feasibility predicate. |

---

## 4. Multidimensional Resource Assurance Audit

Full machine-readable accounting across all 14 resource dimensions (`R01`–`R14`) and 9 non-impliable claims (`C1`–`C9`) is recorded in [RESOURCE_LEDGER.json](RESOURCE_LEDGER.json).

### Published `ShorECDLP` Frontier Comparison (`@7d85a52`)

| Axis | Pricing in `Q×T` | `Naive` (Certified) | `Streaming 2607_13816` (Legacy Ref Only) | `Record @7d85a52` (Certified) | Official Limit |
|---|---|---:|---:|---:|---:|
| `qubits` (`Q`, static distinct wires) | Ranked (`Q`) | 206,624 | **854** | 1,323 | — |
| `tModel` (`T`, `CCX=7`, `P=1`) | Ranked (`T`) | 8,918,039,383,771,648 | 800,005,504,760 | **137,608,573** | — |
| **`Q × T`** (primary Yukon score) | **Primary scalar** | 1,842,680,969,632,432,996,352 | 683,204,701,065,040 | **182,056,142,079** | — |
| `measurements` (`M`, X-measure/reset) | **0** (limit-gated) | **5,385,536** | 47,471,340,504 | 7,900,000,000 | 47,471,340,504 |
| `candidateChecks` (classical `c•G=Q`) | **0** (limit-gated) | **26** (`nearestPair`, 26 trials) | 31,525,197,391,593,584 (`256/208`, 56 trials) | 31,525,197,391,593,528 (`256/207`, 1 run / 28 offsets) | 31,525,197,391,593,584 (`budget55`) |
| `coefficientRows` (16-field `aG+bQ`) | **0** (limit-gated) | **512** | 983,040 | 983,040 (+1,048,576 compiled `G`-rows) | 983,040 |
| `gateSlots` (incl. Cliffords/optional) | **0** (limit-gated) | 3,620,864,829,523,968 | UNRECORDED | proved `≤ 10¹²` (judge reports limit `4×10¹⁵`) | `4 × 10¹⁵` |
| `toffoli` (derived `⌊T/7⌋`) | Diagnostic only | 1,274,005,626,253,092 | 114,286,067,336 | 19,658,367 | — |
| `nonClifford` (derived fallback) | Diagnostic only | `4 × 10¹⁵` (Naive ext: `3.62×10¹⁵`) | UNRECORDED | `4 × 10¹⁵` (`ExtendedCertificate` omitted) | `4 × 10¹⁵` |
| Admissible under `budget48 = 2⁴⁸`? | Hard floor | **YES** (`26 ≤ 2⁴⁸`) | **NO** | **NO** (`3.15×10¹⁶ > 2⁴⁸`) | `281,474,976,710,656` |
| Verifier CI timeout / RAM | Hard feasibility | UNRECORDED in `score.json` | N/A | Passed within 120 min (unrecorded in `score.json`) | `7,200 s` (`blacksmith-32vcpu-ubuntu-2404`) |
| Rotation synthesis / QEC / Noise / Live area / Classical runtime | **UNMEASURED** | UNMEASURED | UNMEASURED | UNMEASURED | Unmodelled |

---

## 5. Standalone Lean 4 Formalization and Independent Replay

### Formal Core (`ShorCertTransfer.lean`)

All generic mathematical obligations are formalized from scratch in pure Lean `4.34.1` (zero Mathlib dependency, zero `sorry`, zero warnings, zero custom axioms) in [ShorCertTransfer.lean](ShorCertTransfer.lean) and verified via [formal_audit.py](formal_audit.py):

- **92 public theorems**, **0 `sorry`**, **0 warnings**, **independent `leanchecker --verbose ShorCertTransfer` kernel replay passed**, axioms strictly within `{propext, Quot.sound, Classical.choice}` (see [lean_receipt.json](lean_receipt.json) and [formal_axioms.txt](formal_axioms.txt)).
- Key verified results include:
  - `HNSHOR01.PosStarField.rankOne_choi_iff_collinear` (axioms: `propext`, `Quot.sound` only — constructive over any `PosStarField`), `isometry_vecNormSq_ne_zero`, and concrete instantiations `rankOne_choi_iff_collinear_Q`, `rankOne_choi_iff_collinear_QGauss`, `rankOne_choi_isometry_QGauss`.
  - Exact 2D `Q[i]` and integer sign-restoration / branch-Gram counterexamples: `counterexample_IZ_gram_and_tp`, `counterexample_IZ_fails_channel_eq`, `counterexample_InegI_channel_eq_not_strict`, `counterexample_IiI_channel_eq_complex_phase`, `int_equiprobable_counterexamples`.
  - Signed witness multiplicity: `signedSum_dup`, `length_dup`, `signedSum_zero_hides_dup`, `witness_symm_and_asymm_duplication`.
  - Static support vs live peak/area: `staticSupport_invariant_of_intervals`, `interval_peak_and_area_separated`.
  - Toy adaptive cost model: `toy_toffoli_mul_seven_le_tModel`, `toy_nonClifford_le_gateSlots`, `qt_invariant_under_unpriced_inflation`, `qt_blind_to_rotation_synthesis`.
  - Fixed-input `D = 1` vs unknown-code `D = 2` cut obstruction: `cap_one_vacuous`, `cap_two_requires_one_qubit`, `fixed_input_zero_memory_cut_achieves_one`.
  - EvalMath MAM-01/MAM-02 ShorECDLP frontier theorems: `scalar_projection_nonidentifiable`, `published_qt_scores_exact`, `naive_record_pareto_incomparable`, `budget48_flips_admissibility`, `verifier_ceiling_blocks_lower_qt`.

### Independent Replay, Synthetic Negative Controls, and Measured CPU/RAM

[replay.py](replay.py) independently verifies all 8 exact synthetic negative controls (`NC-01`–`NC-08`, zero floating point), cross-checks `SOURCE_PINS.json`, `RESOURCE_LEDGER.json`, and `TRANSFER_MATRIX.md`, executes `formal_audit.py`, and compares its deterministic JSON output byte-for-byte against [replay_receipt.json](replay_receipt.json) (`SHA-256: 2c0d4a561f6e183eb568247b2342d0563182c8231df77c643a8a0198aa57c8d8`).

Measured local replay telemetry ([telemetry_receipt.json](telemetry_receipt.json), Windows AMD64, Python 3.12.10, Lean 4.34.1):

| Replay Stage | Wall Time | CPU Time (User / Sys) | Peak RSS RAM | Status |
|---|---:|---:|---:|---|
| Python 8 exact negative controls (`NC-01`–`NC-08`) | `38.61 ms` | `0.047 s` (process) | `19.64 MiB` | PASS (byte-identical) |
| Lean 4.34.1 `.olean` compile (`ShorCertTransfer.lean`, 92 theorems) | `25.38 s` | `15.67 s` / `7.63 s` | `405.31 MiB` | PASS (0 warnings, 0 `sorry`) |
| `leanchecker --verbose ShorCertTransfer` kernel replay | `7.42 s` | `2.55 s` / `3.13 s` | `231.22 MiB` | PASS |
| `#print axioms` 92-theorem audit | `5.02 s` | `0.98 s` / `1.77 s` | `261.67 MiB` | PASS (allowlist only) |

### Reproduction

From the repository root with Python 3.10+ and `leanprover/lean4:v4.34.1`:

```sh
cd research/hn_shor_cert_01
python3 formal_audit.py > /tmp/hn-shor-cert-01-lean.json
diff -u lean_receipt.json /tmp/hn-shor-cert-01-lean.json
python3 replay.py > /tmp/hn-shor-cert-01-replay.json
diff -u replay_receipt.json /tmp/hn-shor-cert-01-replay.json
```

Automated CI verification is configured in [.github/workflows/hn-shor-cert-01.yml](../../.github/workflows/hn-shor-cert-01.yml) (read-only permissions, no secrets).
