# ARITH-RAM-DIAGONAL-01 — Campaign Report, Counterexamples, and Negative Results

**Study:** `ARITH-RAM-DIAGONAL-01` (signed bounded RAM, trivalent tensor compilation, resource-accounted self-application, exact rational two-error diagonal ledger, Lean 4 formal companion, and matched-interface verifiable RAM compilation)
**Parent study:** [`ARITH-TENSOR-01`](../arith_tensor_01/README.md) (`1ff8e95eb4844cd72a0b5a16cf36fe30183ce84f`, left untouched)
**Pinned primary source:** OpenAI, *Arithmetic tensor geometry* (folder Dec 11, 2026; internal `\date{December 9, 2026}`), `openai/math` @ `2c4c41bc28c6b9ea621a8ca587988cfff55c269c`, `build/main.tex` blob `0a77d073455e0aad605714aed0fc009598b633a6` (SHA-256 `e2535996d9b9d318fd527f56fff8e0480a20027220c37a196bc02f98a44dee23`, 8,156 lines)
**Pinned predecessor:** `\cite{OGeometry}` (*Euclidean geometry in the asymptotic spectrum of tensors*, Nov 24, 2026), same commit, `paper.pdf` blob `454c78cb02f90e80dd10cfa59c3e46ea16a5b818` + 18 modular `.tex` files hashed in [`SOURCES.json`](SOURCES.json)

---

## 1. Epistemic Classification of Claims

Following the epistemic contract inherited from [`../arith_tensor_01/ASSUMPTIONS.md`](../arith_tensor_01/ASSUMPTIONS.md), every result in this study is explicitly classified:

| Claim / Component | Classification | Evidence & Scope |
|---|---|---|
| Chronological vs sorted-by-`(addr,time)` finite RAM memory consistency, read-only invariance, tamper rejection | **Kernel-verified (Lean 4.35.0)** + empirically cross-checked (G1) | 7 Lean theorems (`chron_iff_sorted_addr_chains`, `readonly_preserved`, etc.) using only `{propext, Quot.sound}`; G1 independent interpreter vs bitonic verifier + 22 mutations + 34 single-record controls |
| Witness bijection preserves signed integer sum; unconstrained auxiliary bit doubles counts (`2x`); pinning restores exact sum; asymmetric aux bit destroys signed cancellation | **Kernel-verified (Lean 4.35.0)** + exact tensor contraction (G2) | 7 Lean theorems (`signedSum_bijection`, `signedSum_unconstrained_aux_doubles`, etc.); G2 exact contraction of 11 compiled trivalent RAM verifiers (31 program/input evaluations) + brute-force $2^{\|I\|}$ checks |
| Batcher bitonic comparator count $n\log_2 n(\log_2 n + 1)/4$ and calibrated trivalent gate scaling over $n \in [16, 65536], W \in \{8,16,32,64\}$ | **Independently verified on finite models** (G3) | Verified by exact schedule iteration, 4 end-to-end literal `TrivalentBuilder` builds, and live NumPy sorting up to $n = 65536$; flags 8 $W=8$ timestamp-overflow points ($n \ge 512$) |
| Read-only self-initializer copy soundness, single-byte substitution rejection, exact selector identity $Z(u)=I+F(u)$ preserving repeated descriptor multiplicity, and unique two-copy message padding | **Kernel-verified (Lean 4.35.0)** + executable G1 RAM + exact `Fraction` model (G4) | 7 Lean theorems (`initRowsMatch_iff_eq`, `selector_identity_exact`, `repeated_descriptor_pair_preserved`, `two_copy_message_unique`, etc.); executable 52-word G1 RAM self-checker (2,938 accesses, 159,744 comparators) |
| Two-error combination $I-C=(G_1-G_2)+(L_1-L_2)$, low-before-high truncation ordering, exponential-denominator rank-1 sharpness ($A_{ij}=L^{i-j}$), and conditional elementary diagonal contradiction | **Kernel-verified algebra (Lean 4.35.0)** + exact `Fraction` audit (G5) | 5 Lean theorems (`two_error_combine_exact`, `elementary_diagonal_contradiction`, `multiplicity_two_escapes_isolation`, etc.); G5 exact rational rank-1 matrix check ($m=2,3,4$) + 6 premise-breaking negative controls |
| Verifiable RAM compilation: Batcher bitonic vs §14 Beneš vs $\mathbb{F}_{2^{127}-1}$ Fiat–Shamir Grand-Product vs online SHA-256 Merkle | **Measured matched-interface experiment** (G7) | Live execution on identical G1 32-bit RAM traces ($n=16..16384, M=65536$); **mixed & negative results preserved** (no speedup over STARK/WHIR grand-product; positive 5.8x–90.6x Boolean-gate reduction vs SHA-256 Merkle in whole-trace zero-randomness compilation) |
| Full modular-flat existence theorem (`modular:thm:flat`), uniform acceleration (`modular:thm:accelerate`), coordinate barrier (`modular:cor:coordinate-barrier`), $P \ne NP$, ECDLP, RH | **UNVERIFIED / EXTERNAL / NOT CLAIMED** | Depends on external CAT(0)/Kirszbraun/ultralimit/Grassmannian expander proofs in §§5–14; finite experiments and our finite Lean companion do **not** establish these theorems. Signed witness-preserving encoding does not yield an efficient algorithm for summing witnesses. |

---

## 2. Gate-by-Gate Summary & Preserved Negative Results

### G0 — Source Pinning, Predecessor Audit, and Quantifier Ledger ([`LEDGER.md`](LEDGER.md), [`SOURCES.json`](SOURCES.json))
- Pinned `Arithmetic tensor geometry` (`build/main.tex` blob `0a77d073455e0aad605714aed0fc009598b633a6`, 8,156 lines) and predecessor `OGeometry` (18 `.tex` modules + `paper.pdf` blob `454c78cb02f90e80dd10cfa59c3e46ea16a5b818`).
- Mapped 30 theorems/lemmas/corollaries across §§1–2 and §§5–15 with exact line ranges, dependencies, and quantifier-ordering audits.
- Replayed baseline `preflight.js` in Node with byte-exact match (`1603 B`) to `PREFLIGHT.json` (27/27 tests) and verified `BUNDLE.json` against `BUNDLE.sha256`.

### G1 — Independent Bounded Signed RAM Interpreter & Verifier ([`ram_interpreter.py`](ram_interpreter.py), [`ram_verifier.py`](ram_verifier.py), [`receipts/g1_ram_verifier.json`](receipts/g1_ram_verifier.json))
- Built two strictly decoupled modules (`ram_verifier.py` does not import `ram_interpreter.py`): direct operational semantics + DFS signed-path enumerator vs independent relational step checker + Batcher bitonic sorting network + chronological oracle.
- Verified exact match to `PREFLIGHT.json` (signed count `-2`, 34 accesses, 672 comparators across 4 paths) and 9 additional corpus programs covering extended §9 opcodes (`SUB`, `XOR`, `AND`, `SHL`, `SHR`, `CMP_LT`), read-only inputs, read-only write rejection, signed cancellation to `0`, explicit `HALT 0`, cap exhaustion, invalid opcodes, and OOB PC.
- **Exhaustive candidate witness enumeration** (up to `200,705` candidate witnesses on 4-bit `ADD+SIGN`) confirmed **exact multiplicity 1** for every legal run and **0** for illegal read-only writes.
- **Fail-closed mutation suite:** 22 distinct structural/value/timestamp/padding/guess/sign mutations + 34 single-record memory tamper controls: 100% rejected, with 100% sorted-vs-chronological agreement.

### G2 — Exact Trivalent Signed Tensor Compiler ([`trivalent_compiler.py`](trivalent_compiler.py), [`receipts/g2_trivalent_compiler.json`](receipts/g2_trivalent_compiler.json))
- Compiled Boolean gates, `COPY3` fan-out trees, equality, conditional reject, signed terminals, bounded RAM transitions, fixed-bit memory records, and Batcher compare-and-swap networks strictly into $\le 3$-leg binary tables with entries in $\{-1, 0, +1\}$ and exact degree-2 internal wires (1-degree open pins).
- Verified a RAM-agnostic exact signed tensor contractor against literal $2^{|I|}$ brute-force summation on primitive gadgets, then against independent G1 direct RAM counts across **11 compiled 4-bit RAM verifiers** (up to `102,443` trivalent gates, `152,411` wires, `240` bitonic comparators) and **31 program/input evaluations** — 31/31 exact matches.
- **Witness-multiplicity counterexamples (preserved):**
  - Injecting 1 unconstrained auxiliary bit (`ONE(aux)`) deliberately doubled exact counts (`-2 -> -4`, `-4 -> -8`); pinning `CONST0(aux)` restored exact counts (`-2`, `-4`).
  - Injecting 1 asymmetric unconstrained auxiliary bit active only on the `+1` branch destroyed exact signed cancellation (`0 -> +2`).

### G3 — Access-Count & Word-Width Scaling Sweep ([`g3_scaling.py`](g3_scaling.py), [`receipts/g3_scaling_sweep.json`](receipts/g3_scaling_sweep.json), [`TIMING_G3.json`](TIMING_G3.json))
- Swept all 52 power-of-two grid points ($n \in \{16, \dots, 65536\}$, $W \in \{8, 16, 32, 64\}$) plus 14 non-power-of-two padding controls ($n \in \{17, 34, 65, 257, 1000, 4097, 32769\}$).
- Calibrated trivalent gate counts directly from `TrivalentBuilder` and verified **exact single-gate agreement** against 4 literal end-to-end bitonic network builds (`n=16, 32`, `W=8, 16`).
- Verified `C(n) = n * log2(n) * (log2(n) + 1) / 4` up to `n = 65536` (`4,456,448` comparators; live vectorized NumPy bitonic sort matched `np.argsort` in `152.0 ms` median, `59 MiB` RSS).
- **Explicit negative / caveat findings:**
  - **Timestamp word-width overflow:** For $W = 8$, all 8 sizes $n \in \{512, \dots, 65536\}$ overflow an 8-bit timestamp word ($\lceil\log_2 n\rceil \in [9, 16] > 8$), requiring separate timestamp width accounting.
  - **Padding sawtooth jump:** Crossing $2^k \to 2^k + 1$ causes an immediate `2.12x–2.50x` jump in comparators and trivalent gates.

### G4 — Resource-Accounted Self-Application & Selector Identity ([`g4_self_application.py`](g4_self_application.py), [`receipts/g4_self_application.json`](receipts/g4_self_application.json))
- Fixed finite resource budget and independent advice $Y$ (`1128` bits $\le D = 2048$, SHA-256 identical across distinct programs $u, u_{\mathrm{alt}}$) *before* finalizing controller program $u$.
- Built and executed a genuine **52-word G1 bounded RAM self-initializer** that reads its own instruction words via indirect `LOAD`, verifies them against read-only proposed initializer rows (`2,938` memory accesses, `159,744` bitonic comparators, accepts `+1`), and rejects (`0`) every single-byte code substitution (`idx = 0, 20, 51`).
- Verified exact `Fraction` identity $Z(u) = I + F(u)$ with repeated descriptor pin collisions, dyadic exponents $j_0 \in [-3, 2]$, internal signed cancellation across two-copy messages $w \in \{0,1\}^\ell$, and out-of-window high/low separation.
- **Negative controls:** Deduplicating repeated descriptor pairs with identical `pin_vector` corrupted $F_{00}$ (`1 -> 1/2`) and destroyed cancellation on $F_{11}$ (`0 -> 2`), breaking $Z(u) = I + F(u)$. All 5 malformed two-copy message/padding controls and malformed program-padding / substituted-code controls failed closed.

### G5 — Exact Rational Two-Error Ledger & Conditional Diagonal ([`g5_diagonal_ledger.py`](g5_diagonal_ledger.py), [`receipts/g5_diagonal_ledger.json`](receipts/g5_diagonal_ledger.json))
- **Exact rational rank-1 exponential-denominator counterexample (§6 L1506–1511):** Constructed $A_{ij} = 2^{m^2(i-j)}$ for $J = 2^m$ ($m = 2, 3, 4$): exact Gaussian elimination over $\mathbb{Q}$ gives $\operatorname{rank}(A) = 1$, exact diagonal match to $I_J$, congruence $2^{m^2}\mathbb{Z}$ below diagonal, absolute error $\le 2^{-m^2}$ above diagonal, and clearing denominator height $B = m^2(2^m - 1)$ — demonstrating why sub-exponential $B$ is essential.
- **Exact low-before-high truncation audit (`lem:digits`, §9 L2776–2856):** Verified exact 4-factor product with $|G_i| = 2^{120}$: grouping $Z_i + G_i = X_i - L_i$ first yields $|L_{\mathrm{disc}}| \le 2^{-20}$ and $2^{20} \mid G_{\mathrm{disc}}$, whereas naive ungrouped expansion explodes to $\approx 2^{211.6}$ and insufficient $c_H = 20 \le 3 c_L$ loses integrality of the high error (`denom = 2^{28}`).
- **Sharp entropy vs loose $\log_2 3 / \theta$ barrier (§8 L2496–2523):** At $h=24, B = E^2 / h, Q = 4E$, keeping $\mathsf{h}(\theta,\alpha,\beta)/\theta$ improves the lower-bound deficit by **`14,688.6x`** over naive $\log_2(3)/\theta$.
- **Six premise-breaking negative controls:** Independently breaking (1) sub-exponential $B$, (2) congruence precision $Q$, (3) absolute error $\|L\|_\infty$, (4) uniform gap $d_* > 0$, (5) witness multiplicity 1 ($Z = I + 2F$ with $F = \widehat{Z} = -I \implies C = 0 \ne I$), and (6) $u$-independent acceleration each neutralized the diagonal contradiction.

### G6 — Lean 4.35.0 Formal Companion ([`DiagonalCompanion.lean`](DiagonalCompanion.lean), [`AXIOMS.txt`](AXIOMS.txt), [`receipts/g6_lean_audit.json`](receipts/g6_lean_audit.json))
- **26 named public theorems** compiled cleanly with zero warnings/errors under pinned Lean `4.35.0` (commit `eb6cafb7290e8bd5f2937522d8d804f58f02bafc`, flags `-j1 -M 2400`, zero external Mathlib dependency).
- **Constructive axiom footprint:** Only `propext` and `Quot.sound` (not even `Classical.choice`!); 3 theorems depend on **no axioms at all**. Zero `sorry`, `admit`, `axiom`, `unsafe`, `native_decide`, `implemented_by`, or `extern`.

### G7 — Matched-Interface Verifiable RAM Compilation Investigation ([`g7_verifiable_ram.py`](g7_verifiable_ram.py), [`receipts/g7_verifiable_ram_bench.json`](receipts/g7_verifiable_ram_bench.json), [`TIMING_G7.json`](TIMING_G7.json))

Executed four complete, runnable memory-consistency arguments on identical G1 32-bit RAM traces ($M = 65536$, $n \in \{16, 64, 256, 1024, 4096, 16384\}$), verifying honest acceptance and stale-read tamper rejection across all four:

| $n$ | Bitonic §9 (triv. gates / comm) | Beneš §14 + linear (triv. gates / comm) | Grand-Product $\mathbb{F}_{2^{127}-1}$ (field mults / verify ms) | SHA-256 Merkle $d=16$ (cons. gates / comm) | Beneš vs Bitonic | Beneš vs Merkle |
|---:|---:|---:|---:|---:|---:|---:|
| 16 | 112,240 / 172 B | 76,238 / 179 B | 160 / 0.06 ms | 6.91M / 8.36 KB | 1.47x | 90.60x |
| 64 | 896,960 / 704 B | 446,874 / 748 B | 640 / 0.22 ms | 27.63M / 33.47 KB | 2.01x | 61.83x |
| 256 | 6.15M / 2.88 KB | 2.38M / 3.12 KB | 2,560 / 1.11 ms | 110.90M / 133.95 KB | 2.58x | 46.62x |
| 1,024 | 38.12M / 11.78 KB | 11.98M / 12.99 KB | 10,240 / 7.89 ms | 443.22M / 536.06 KB | 3.18x | 37.01x |
| 4,096 | 220.88M / 48.13 KB | 58.15M / 54.02 KB | 40,960 / 32.17 ms | 1.77B / 2.15 MB | 3.80x | 30.50x |
| 16,384 | 1.22B / 196.61 KB | 275.13M / 224.26 KB | 163,840 / 138.82 ms | 7.09B / 8.59 MB | 4.43x | 25.78x |

**Verdict & Preserved Negative Results:**
1. **No speedup in algebraic STARK / WHIR compilation (Negative):** Over prime fields, $O(n)$ Fiat–Shamir Grand-Product / LogUp checking (`163,840` mults, `138.8 ms` verify at $n=16384$ vs `1031.6 ms` Bitonic verify) strictly dominates $O(n\log^2 n \cdot W)$ bitonic and $O(n\log n \cdot W)$ Beneš Boolean networks. In addition, our audit of local `stark-bridge-feasibility` (`GOATNetwork/bitcoin-stark-verifier`) confirmed it verifies standalone WHIR multilinear polynomial openings with no RAM AIR. Opening an external branch to splice bitonic sorting into WHIR/BitVM is **not justified by the evidence**.
2. **No single-step bisection advantage over online Merkle (Negative):** Online SHA-256 Merkle verification needs only `34` hashes per disputed RAM step independent of trace length $n$; whole-trace sorting couples all $n$ accesses globally.
3. **Beneš switch non-uniqueness breaks signed RAM multiplicity (Negative):** Enumerating all 64 switch settings of a 4-element Beneš network found **4 distinct settings realizing the identity permutation**, proving unconstrained Beneš switches cannot drop-in replace Batcher sorting inside §9 signed RAM counting without canonical edge-coloring verification.
4. **Measured improvement in pure zero-randomness Boolean / whole-trace garbled-circuit compilation (Positive):** Within the pure deterministic Boolean whole-trace regime ($W=32, M=65536, n \le 16384$), Batcher bitonic sorting uses **5.82x–61.54x** fewer gates than conservative SHA-256 Merkle checking, and §14 Beneš routing + linear scan further beats Batcher bitonic by **1.47x–4.43x** (beating SHA-256 Merkle by **25.78x–90.60x** in gates and **38.28x–46.73x** in witness bytes) with zero hash assumptions and zero soundness error.
