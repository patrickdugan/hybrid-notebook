# HN-SHOR-CERT-01 Addendum — Proof-Feasibility Engineering & Multi-Gate Lean 4 Verifier Assurance

**Date:** 2026-12-27  
**Branch:** `research/hn-shor-cert-01` (`patrickdugan/hybrid-notebook`, PR #219)  
**Scope boundary:** Defensive formal-verification methodology, Lean 4 kernel proof-feasibility telemetry, and multidimensional resource-accounting assurance only. This addendum intentionally excludes quantum cryptanalytic circuit design, qubit/T-gate optimization recipes, and sieving or key-recovery algorithm development.

---

## 1. Purpose

In [REPORT.md](REPORT.md), we separated three distinct limits governing formal quantum resource benchmarks:

1. **Formal admissibility** (frozen syntax, success criterion, and hard multi-axis ceilings),
2. **Proof feasibility** (the 120-minute Lean verifier wall-time ceiling and runner RAM envelope), and
3. **Physical feasibility** (fault-tolerant QEC overhead, magic-state distillation, routing, noise, classical search, and interconnect costs omitted by logical `Q × T`).

While `HNSHOR01.verifier_ceiling_blocks_lower_qt` proves structurally that a hard verifier ceiling can reject mathematically valid certificates, operational assurance requires documenting **what actually governs Lean 4 kernel replay feasibility in practice** and **which multi-gate verification controls prevent silent trusted-base drift**.

---

## 2. Empirical Proof-Feasibility Bottlenecks in Lean 4 Kernel Replay

Large formally verified numerical/combinatorial certificates in Lean 4 (`v4.28.0` / `v4.34.1`) face a sharp operational cliff between *mathematical provability* and *kernel replayability* inside fixed CI time (`7,200 s`) and RAM (`128 GiB`) envelopes. Four pure proof-engineering factors dominate verifier cost:

### 2.1 Offline Witness Precomputation vs. In-Kernel Quadratic Reduction
Evaluating recursive aggregation functions (such as `O(N²)` suffix minima or dynamic tables) directly inside `decide +kernel` forces the Lean kernel's weak-head normal form (WHNF) reducer to re-expand deep nested arithmetic expressions repeatedly. In multi-hundred-step numerical certificates, naive in-kernel `O(N²)` recomputation causes WHNF memory blowups (`> 12.5 GiB` peak RSS and `> 15 min` kernel stalls on a single certificate module).

**Mitigation pattern (checker separation):**
- Precompute the static lookup table offline as a balanced decision-tree / piecewise-constant Lean definition with `O(1)` evaluation depth.
- Prove soundness of a single linear `O(N)` boolean checker verifying the table against its defining recurrence in one pass (`decide +kernel`).
- Replace in-kernel recomputation with `O(1)` table lookups inside every downstream slice lemma.

### 2.2 Fine-Grained Sliced `decide +kernel` Composition
A monolithic `decide +kernel` proof over hundreds of independent evaluation terms accumulates a single giant kernel reduction trace in memory. Partitioning the evaluation domain into fine-grained slices—each discharged by an isolated `private theorem` via `decide +kernel` and assembled via a linear cons-chain induction lemma (`slices_all_cons` / `slices_all_nil`)—caps peak kernel heap allocation and allows early short-circuiting on negligible branches.

In practice, combining `O(1)` checked lookup tables, early threshold short-circuiting, and fine-grained slice composition reduces standalone `leanchecker` replay on a multi-slice arithmetic certificate from `> 12.5 GiB` / timeout down to `~3.8–5.7 GiB` peak RSS and `~6 min` standalone kernel replay.

### 2.3 Wall-Time vs. Peak-RAM Asymmetry Under CI Ceilings
Standalone `leanchecker` peak RSS (`~5.7 GiB` locally on sequential single-module replay) can appear comfortably below runner RAM limits (`128 GiB`), while end-to-end clean CI compilation plus full-environment kernel replay still approaches the `120 min` hard timeout (`~85–90 min` on a 32-vCPU CI runner). Furthermore, unpruned legacy `decide +kernel` certificate namespaces left inside imported modules add unnecessary compile time, `.olean` size, and full-environment replay RSS without changing any top-level theorem.

**Engineering rule:** Keep heavy `decide +kernel` certificates strictly in isolated leaf modules and prune superseded certificate namespaces from shared mathematical libraries so verifier footprint scales only with live proof obligations.

### 2.4 Elaboration Determinism and Sequential Memory Hygiene
Setting `set_option Elab.async false` on heavy kernel-checked certificate files and building memory-intensive modules sequentially prevents parallel worker contention and non-deterministic elaboration stalls on memory-constrained hosts.

---

## 3. Nine-Gate Defensive Verification Protocol

When auditing or replaying a formal Lean 4 certificate against a frozen benchmark contract, passing `lake build` alone is insufficient. Reliable assurance requires all nine independent gates:

| Gate | Check | Threat Mitigated |
|---|---|---|
| **G1** | Protected base `.olean` SHA-256 verification (100% immutable match) | Tampering with frozen contract, framework, or judge artifacts |
| **G2** | Forbidden-token & symlink scan (`sorry`, `admit`, `axiom`, `native_decide`, `unsafe`, `implemented_by`, `extern`) | Proof bypasses, unsound kernel escapes, or out-of-tree symlinks |
| **G3** | Source-only policy check & untracked-file verification (`git status`) | Packaging drift or unreviewed untracked source files |
| **G4** | Clean zero-warning compilation (`lake --wfail build`, `Elab.async false`) | Hidden deprecation/linter issues or asynchronous elaboration races |
| **G5** | Clean overlay staging into an isolated temporary tree | Stale `.olean` cache contamination from prior local builds |
| **G6** | Frozen framework & judge module replay | Interface drift between entrant definitions and challenge types |
| **G7** | Standalone `leanchecker --verbose` kernel replay on all modified/added modules with wall-time & RSS telemetry | Elaborator/environment-extension bugs not caught by `lake build` |
| **G8** | Expr-level judge contract check (`loadExts := false`) | Unsound environment extensions or mismatched declaration types |
| **G9** | Exhaustive `#print axioms` audit (strict allowlist `{propext, Classical.choice, Quot.sound}`) | Hidden classical/custom axioms or `Lean.ofReduceBool` / `Lean.trustCompiler` leakage |

---

## 4. Three-Limit Defensive Synthesis and Post-Quantum Takeaway

These verifier observations reinforce the central conclusion of [REPORT.md](REPORT.md):

- **Proof feasibility is a genuine, independent boundary.** Even when a logical statement is mathematically true, kernel reduction complexity, slice granularity, and dead-code pruning determine whether a certificate clears fixed verifier wall-time and RAM ceilings.
- **Logical `Q × T` certificates do not establish physical feasibility.** A machine-checked logical `Q × T` bound certifies an ideal noiseless abstract circuit under fixed classical limits (`officialLimits`); it leaves unmeasured physical QEC code distance, magic-state factory footprint, lattice-surgery routing, physical gate error rates, classical post-processing hardware, and real-time control bandwidth across billions of mid-circuit measurements.
- **Defensive engineering implication:** Cryptographic migration planning should track standardized post-quantum cryptography (PQC) deployment timelines (e.g., NIST FIPS 203/204/205) and full fault-tolerant physical resource analyses rather than extrapolating directly from ideal-model scalar `Q × T` leaderboards.
