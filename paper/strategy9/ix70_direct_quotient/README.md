# IX-70: direct quotient propagation (CPU pilot)

Parent: [IX-69](../ix69_separator_blocks), pinned at 5f6aa1ea19fc107ed208e1576b31e7c47d250466.

The direct arm carries a lossless numeric pair (raw Pauli, coset coordinate) during the suffix, XORs the precomputed coordinate delta on right branches, and reconstructs the reduced representative only at the separator. The physical label still determines the signed Pauli product. The LUT arm computes the coordinate from precomputed pivot-byte chunks at the separator. Both use the same block tags, bitmap, capacity, and publication path as IX-69. All additional typed mask/delta/LUT bytes are counted in retainedBytes; JS metadata, maps and scratch are excluded. Setup and propagation are charged to the original traffic meter. Setup is precharged and can resume without publishing incomplete typed state.

## Reproduction

From repository root, run `node paper/strategy9/ix70_direct_quotient/study.js > /tmp/ix70.json` and `cmp /tmp/ix70.json paper/strategy9/ix70_direct_quotient/receipt.json`. No packages, credentials or QPU required. The deterministic receipt was generated in a JavaScript V8 isolate from the exact pinned parent modules and the committed candidate sources. The pilot was executed once; independent Node replay and hosted timings are pending.

## Results

224 fixed sessions, 16 budget-reserved sessions, 12580 exact fixed/retry comparisons, 480 hybrid comparisons, 96 reserve checks. Coordinate audit: 8192 checks, 4096 linearity checks, 64 partial setup checks and 20 low-budget checks. Every alternative preserves baseline contraction visits, cache hits, rank and separator offset in fixed sessions.

| cohort | arm | charged work | index traffic | retained typed bytes |
|---|---|---:|---:|---:|
| paired | fresh | 4114620 | 0 | 0 |
| paired | orbit | 2665932 | 219408 | 2096 |
| paired | orbit-direct | 2762652 | 316128 | 2358 |
| paired | orbit-lut | 2658924 | 212400 | 2488 |
| common | fresh | 4114620 | 0 | 0 |
| common | orbit | 1287012 | 230568 | 2096 |
| common | orbit-direct | 1383732 | 327288 | 2358 |
| common | orbit-lut | 1280004 | 223560 | 2488 |
| disjoint | fresh | 4114620 | 0 | 0 |
| disjoint | orbit | 4320636 | 206016 | 2096 |
| disjoint | orbit-direct | 4417356 | 302736 | 2358 |
| disjoint | orbit-lut | 4313628 | 199008 | 2488 |
| alternating | fresh | 4114620 | 0 | 0 |
| alternating | orbit | 3493284 | 212712 | 2096 |
| alternating | orbit-direct | 3590004 | 309432 | 2358 |
| alternating | orbit-lut | 3486276 | 205704 | 2488 |
| generated | fresh | 20714276 | 0 | 0 |
| generated | orbit | 20735559 | 22263 | 2096 |
| generated | orbit-direct | 20743570 | 30274 | 2359 |
| generated | orbit-lut | 20741249 | 27953 | 2546 |

The fixed fixtures include paired, common, disjoint and alternating cones with 8/10/12/15 qubits and one to three rounds; generated roots are 72/74/84/86. The reserved pilot uses roots 72/84 at 10/15 qubits. These choices are an exploratory subset, not an independent confirmation cohort. Timing, accelerator execution, full process memory and production fallback performance are unmeasured. No QPU seconds consumed. The direct arm deliberately retains raw labels to avoid altering the Hermitian phase convention. Do not interpret coordinate linearity as a signed-Pauli multiplication law.

## Gate

A candidate is eligible for further timing only if it lowers total charged work against the original orbit arm on paired cones and generated circuits, and passes exactness and reserve checks. This pilot is a same-schedule cost screen rather than a claim of asymptotic classical simulation improvement.

Pilot advancement gate: neither candidate eligible; keep IX-69 as the default.
