# ARITH-RAM-DIAGONAL-01: signed RAM, self-application and spectral diagonalization

Complete CPU-only study of Sections 9–15 of OpenAI's *Arithmetic tensor geometry* (December 11, 2026) through gates **G0–G7**. Stacked on [`ARITH-TENSOR-01`](../arith_tensor_01/README.md) (`1ff8e95eb4844cd72a0b5a16cf36fe30183ce84f`, unchanged) on independent branch `research/arith-ram-diagonal-01` (leaving `ARITH-TENSOR-02` untouched).

[Campaign Report & Negative Results](REPORT.md) · [G0 Source & Dependency Ledger](LEDGER.md) · [Pinned Sources](SOURCES.json) · [Lean 4.35.0 Formal Companion](DiagonalCompanion.lean) · [Lean Axioms](AXIOMS.txt) · [Deterministic Replay](replay.py) · [Manifest](SHA256SUMS) · [Offline Archive](arith_ram_diagonal_01.zip) · [Archive SHA-256](ARCHIVE.sha256)

## Source contract

OpenAI, *Arithmetic tensor geometry*, December 11, 2026 (internal `\date{December 9, 2026}`). Exact TeX commit `2c4c41bc28c6b9ea621a8ca587988cfff55c269c`; blob `0a77d073455e0aad605714aed0fc009598b633a6`; SHA-256 `e2535996d9b9d318fd527f56fff8e0480a20027220c37a196bc02f98a44dee23`.
https://github.com/openai/math/blob/2c4c41bc28c6b9ea621a8ca587988cfff55c269c/preprints/Arithmetic-tensor-geometry-December-11-2026/build/main.tex

Predecessor `\cite{OGeometry}` (*Euclidean geometry in the asymptotic spectrum of tensors*, November 24, 2026) pinned at the same commit (`paper.pdf` blob `454c78cb02f90e80dd10cfa59c3e46ea16a5b818`, 18 `.tex` modules hashed in [`SOURCES.json`](SOURCES.json)). Neither external manuscript is bundled in the offline archive.

## Gate completion ledger (G0–G7)

| Gate | Deliverable | Key Outcome | Receipt |
|---|---|---|---|
| G0 | Full source & predecessor pin, theorem DAG, uniform quantifier audit | 30 theorems mapped across §§1–2 & §§5–15; 18 predecessor `.tex` modules pinned; baseline preflight replayed byte-identically | [`g0_source_ledger.json`](receipts/g0_source_ledger.json) |
| G1 | Independent Python RAM interpreter + decoupled bitonic witness verifier | 9 corpus programs + preflight exact match; up to 200,705 exhaustive witness candidates (exact multiplicity 1); 22 mutations + 34 single-record controls 100% rejected | [`g1_ram_verifier.json`](receipts/g1_ram_verifier.json) |
| G2 | Exact trivalent signed tensor compiler ($\le 3$-leg `{-1,0,+1}`, degree-2 wires) | 11 compiled 4-bit RAM verifiers (up to 102,443 gates / 240 bitonic comparators), 31/31 exact contractions; aux-bit doubling (`-2 -> -4`) & asymmetric cancellation break (`0 -> +2`) | [`g2_trivalent_compiler.json`](receipts/g2_trivalent_compiler.json) |
| G3 | Scaling sweep $n \in [16, 65536]$, $W \in \{8,16,32,64\}$ + separate timing/RSS | 52 grid points + 14 non-pow2 padding controls; exact single-gate calibration vs 4 literal builds; 8 $W=8$ timestamp-overflow points flagged; $n=65536$ bitonic sort (4,456,448 comps) verified | [`g3_scaling_sweep.json`](receipts/g3_scaling_sweep.json) · [`TIMING_G3.json`](TIMING_G3.json) |
| G4 | Self-application, executable RAM self-initializer, two-copy messages, selector pairs | 52-word G1 RAM self-checker (2,938 accesses, 159,744 comps) accepts honest copy & rejects single-byte substitution; exact `Fraction` $Z(u)=I+F(u)$ with repeated pins & independent advice $Y$ | [`g4_self_application.json`](receipts/g4_self_application.json) |
| G5 | Exact rational two-error ledger & conditional diagonal negative controls | Rank-1 exponential-denominator counterexample $A_{ij}=L^{i-j}$ ($m=2,3,4$); low-first truncation audit; sharp entropy beats $\log_2(3)/\theta$ by 14,688.6x; 6 premise-breaking negative controls | [`g5_diagonal_ledger.json`](receipts/g5_diagonal_ledger.json) |
| G6 | Self-contained Lean 4.35.0 formal companion & axiom audit | 26 constructive theorems kernel-verified (`lean -j1 -M 2400`), axioms $\subseteq \{\texttt{propext}, \texttt{Quot.sound}\}$, zero `sorry`/escape tokens | [`g6_lean_audit.json`](receipts/g6_lean_audit.json) · [`AXIOMS.txt`](AXIOMS.txt) |
| G7 | Matched-interface verifiable RAM compilation experiment | Bitonic vs §14 Beneš vs $\mathbb{F}_{2^{127}-1}$ Grand-Product vs SHA-256 Merkle on identical G1 traces ($n=16..16384$): negative vs STARK/WHIR & single-step BitVM; Beneš 4x multiplicity counterexample; positive 25.8x–90.6x Boolean-gate reduction vs SHA-256 Merkle | [`g7_verifiable_ram_bench.json`](receipts/g7_verifiable_ram_bench.json) · [`TIMING_G7.json`](TIMING_G7.json) |

## Reproduce on CPU

Use CPython 3.12 (standard library only for deterministic replay) and Node 18+ in this directory:

```sh
python -B replay.py --parent
```

To also run live Lean 4.35.0 kernel verification (commit `eb6cafb7290e8bd5f2937522d8d804f58f02bafc`, zero Mathlib required):

```sh
python -B replay.py --parent --lean
```

To verify offline from the deterministic archive:

```sh
sha256sum -c ARCHIVE.sha256
mkdir replay-check && cd replay-check
unzip ../arith_ram_diagonal_01.zip
python -B replay.py --payload --lean
```

## Baseline portable preflight bundle (preserved byte-identical)

The original preflight baseline (`preflight.js`, `PREFLIGHT.json`, `BUNDLE.json`, `BUNDLE.sha256` from starting commit `938b0fbc330b48817e65bdbd14536bc5629a17f4`) remains untouched:

```sh
sha256sum -c BUNDLE.sha256
node -e 'const fs=require("fs"),c=require("crypto"),b=JSON.parse(fs.readFileSync("BUNDLE.json","utf8"));fs.mkdirSync("preflight-replay");for(const f of b.files){if(!["README.md","PREFLIGHT.json","preflight.js"].includes(f.name)||c.createHash("sha256").update(f.content,"utf8").digest("hex")!==f.sha256)throw Error(f.name);fs.writeFileSync("preflight-replay/"+f.name,f.content,{flag:"wx"});}'
cd preflight-replay && node preflight.js > replay.json && diff -u PREFLIGHT.json replay.json
```

## Scope and epistemic limits

CPU-only throughout; no GPU, QPU, or Colab used. No inference of $P \ne NP$ separation, ECDLP algorithms, RH, or the full CAT(0)/ultralimit modular-flat existence theorem (`modular:thm:flat`) from these finite experiments or the finite Lean companion. Signed witness-preserving compilation preserves exact signed counts but does not provide an efficient method for summing witnesses.
