# HN-NEON-01 Local Replay & Negative Transfer Audit

Date: 2026-12-27. Scope: defensive formal verification, local Lean 4.28.0 / JS replay, protected-contract audit, and negative transfer obstruction ledger. No cryptanalytic circuit optimization, entrant edit, or challenge submission is included.

## Status Summary

- `BASELINE_REPLAY_PARTIAL`: Provisioned `leanprover/lean4:v4.28.0` and pinned Mathlib `fadcf92bfcfe7575bbdf04c6f83ab3ada53e3d42`, verified 9/9 frozen upstream blobs at both `eeb8bc5` and `97592d2`, and built the full protected baseline tree (`4022/4022` jobs, `889` `.olean` SHA-256 digests recorded via `./setup.sh`). Full official entrant replay and submission were not performed.
- `MATH_REPLAY_PASS`: Independently replayed **85/85** Lean 4.28.0 declarations under `-DwarningAsError=true` with strict allowlist `[propext, Classical.choice, Quot.sound]` (`RecordAudit`: 21, `BoundedCertificates`: 22 + `#eval`, `CertificateBridge`: 42 against live upstream), plus **4/4** exact byte-for-byte JS receipt checks and `preflight.mjs --self-test` (10 synthetic controls).
- `COVERAGE_EXTENSION_DEFERRED`: G3 periodic coverage extension for `BoundedCertificates` was not implemented in this pass.
- `OFFICIAL_SUBMISSION_NONE`: No challenge submission was made.

---

## G0 — Local Lean 4.28.0 & Exact JS Replay

The historical environment blockers recorded in `HN-ASTRA-01` and `source_ledger.json` (absent Lean/Lake, failed GitHub DNS, unprovisioned Mathlib) are now closed locally.

### Lean 4.28.0 Strict Replays (`-DwarningAsError=true`, allowlist `propext, Classical.choice, Quot.sound`)

| Module | Source Pin | Targets | Status | Wall Time | Executable Output / Notes |
|---|---|---:|---|---:|---|
| `RecordAudit.lean` (`hn_astra_01_audit_02`) | `d1782a8` | 21 / 21 | **PASS** | 36.58s | Rank-one Choi + 2x2 phase-anchor controls |
| `BoundedCertificates.lean` (`hn_math_06_constructive`) | `4dbc98a` | 22 / 22 | **PASS** | 5.46s | `"HN_MATH_06B_EXEC horizon=6 accepted=1 sparse=2"` |
| `CertificateBridge.lean` (`ecdsafail02`) | `73f3de4` | 42 / 42 | **PASS** | 23.61s | Replayed against live upstream `ECDSAAdd` (`RecordedPaths` + `EncodedBudget` in isolated overlay) |
| **Total** | — | **85 / 85** | **PASS** | 65.65s | 0 warnings, 0 non-standard axioms |

### Exact JS Receipt Replays (`node v22.24.0`)

| Check | Status | Bytes (LF) | SHA-256 | Wall Time |
|---|---|---:|---|---:|
| `preflight.mjs --self-test` | **PASS** (10 controls) | — | — | 0.344s |
| `hn_astra_01_audit/audit.mjs` vs `receipt.json` | **EXACT MATCH** | 1185 | `b98b2fac529f0c0aedc1abbca138dd399cbc9dfb1644783ef9c4e5670b0b4d0f` | 0.172s |
| `hn_astra_01_audit_02/complex_audit.mjs` vs `receipt.json` | **EXACT MATCH** | 344 | `bc23b066ab92cad84803b3c8c31abfd1f91b7655bef03f62ac23717a956215b7` | 0.578s |
| `hn_math_06_constructive/exact_regression.mjs` vs `receipt.json` | **EXACT MATCH** | 458 | `0ee074c4b4c059f55aa45236fb2795aae5036ef782ca68fe2caf38181ffd3a9f` | 3.281s |
| `ecdsafail02/encoding_memory_regression.mjs` vs receipt | **EXACT MATCH** | 325 | `7782538c07bafb62afac682265c51507b8b61f093533199a37c29b5b42690089` | 0.766s |

---

## G1 — Upstream Protected-Contract & Snapshot Audit (`Layr-Labs/ecdsafail-lean`)

All nine frozen protected blobs from `research/ecdsafail_astra/source_pins.json` (`5289f893ab3417c5c2c13ac1fe4710528181b444`, Dec 14) remain **byte-for-byte identical** across later public `master` commits, and all changes lie strictly inside `ECDSAAdd/Submission/Entrant/`:

| Snapshot (`master`) | Commits Ahead of `5289f89` | Frozen Blobs Matched | Changed Files Outside Editable Prefix | Published Bounds (`Q`, `T`, `M`, `gateSlots`) | Published `Q x T` |
|---|---:|---:|---:|---|---:|
| `5289f89` (Dec 14 pin) | 0 | 9 / 9 | 0 | `1518, 2023508, 1514570, 72000000` | `3,071,685,144` |
| `eeb8bc5` (Dec 25) | 27 | 9 / 9 | 0 | `1518, 2020125, 1512600, 72000000` | `3,066,549,750` |
| `97592d2` (Dec 27) | 30 | 9 / 9 | 0 | `1518, 2018424, 1509772, 72000000` | `3,063,967,632` |

Protected contract facts verified directly from `ECDSAAdd/Challenge/Contract.lean` (`2bea1956fff77d24434217c043edb10c2f8ea936`):
- `ioWires = Finset.range 514` (`control = 0`, `finite = 1`, `x = 2..257`, `y = 258..513`); `qubits p = (ioWires ∪ wires p).card` (static distinct wire support, not peak live width).
- `Certificate` quantifies over all classical addends `C : Point` (including infinity), both controls `b : Bool`, all valid points `R : Point`, and all measurement tapes `m : List Bool`, requiring exact basis transformation, exact phase restoration, and full non-I/O workspace cleanup (`clean`).
- `.github/workflows/benchmark.yml` executes `./setup.sh` and `./benchmark.sh` on `blacksmith-32vcpu-ubuntu-2404` (`timeout-minutes: 360`), with `scripts/challenge/gate.py` enforcing a `600s` per-prefix `leanchecker` replay cap and `scripts/challenge/judge.lean` allowing only `[propext, Classical.choice, Quot.sound]`.

---

## G2 — Negative Transfer & Resource-Model Obstruction Summary

Full structured ledger: [`transfer_obstruction_matrix.json`](transfer_obstruction_matrix.json).

1. **Formal-assurance & lower-bound proofs (`ECDSAFAIL-02..07`, `HN-ASTRA-01-AUDIT-02`, `HN-MATH-01..06b`):** Provide independent outer coherent-channel lifting, phase-anchor separation, and memory/stopping-time lower bounds, with zero direct transfer to constructing or lowering static `Q x T` circuits under `Challenge.Certificate`.
2. **Constructive bounded certificates (`HN-MATH-06B`) vs `Math/Divsteps` `certEmpty`:** `BoundedCertificates` requires an externally proved coverage theorem and does not accelerate Lean kernel reduction of exact dyadic convex-hull certificates. An exact Python mirror of `ECDSAAdd/Math/Divsteps/Defs.lean:processDivstep` reaches an empty hull at `N = 590` for `Mstar` after **151,369 surviving rows**, **19,735,790 surviving hull vertices**, and **39,364,557 pre-hull vertices** (max 334-bit odd mantissa), confirming a severe kernel-replay obstruction without `native_decide` under the `600s` `leanchecker` timeout.
3. **Tensor geometry, pebbling, and class-group branches (`TGB-04/07`, `TGB-24..36`, `CARRY_OBSTRUCTION`, `CL-TENSOR-01..24`, `ATD-20..22`, `ATG-36`):** Operate on distinct models (outer multi-step live-peak pebbling, classical Pauli label-code contraction DAGs, fixed-Hadamard tensor kernels, analytic 7-torsion ideal-exponent geometry, and two-party Bell-pair SWAP communication) that do not transfer to static distinct wire counts of a single exact reversible point-addition circuit.
4. **Redundant-range reversibility counterexample:** On signed range `(-p, p)`, local parity-halving `Z -> (Z +- A + odd*p)/2` is non-bijective (`A = 0, Z1 = 1` with `odd = 1` and `Z2 = 1 - p` with `odd = 0` both map to `(1 - p)/2`), leaving unerasable parity bits that violate `Challenge.Contract.clean`.

---

## Artifacts Committed

- [`REPORT.md`](REPORT.md) — this closeout audit report.
- [`local_replay_receipt.json`](local_replay_receipt.json) — exact machine-readable Lean 4.28.0 (85 declaration axiom reports + wall times), JS (4 SHA-256 receipts + preflight self-test), and upstream frozen-blob audit receipt.
- [`transfer_obstruction_matrix.json`](transfer_obstruction_matrix.json) — structured negative-transfer and obstruction ledger.
- [`source_ledger.json`](source_ledger.json) — updated index linking the 2026-12-27 local replay receipt while preserving all prior pins unchanged.

## Next Gate (Optional)

Formalize the standalone periodic-coverage lemma specified in `NEON_HANDOFF.md` G3 (`for c in S, 0 < period(c) <= B` and `P(c, n) = P(c, n mod period(c))`) in Lean 4.28.0 against `BoundedCertificates.lean` and audit its axiom reports.
