# CBC02: suffix-character memory compiler

CPU-only public graph-state generation; fixed CBC01 graph suite. Outputs are emitted permanently to a quantum receiver, which retains them. The processor cannot access emitted wires. Working memory counts quantum wires inside the processor during each isometry; receiver storage remains n quantum outputs. All-to-all logical H, CX, CZ counts only. No cryptographic computation, hardware performance or general quantum advantage claim.

## Exact construction

For remaining vertex set T, let the suffix state be the graph state on T with additional Z phases specified by a binary character s on T. The possible s are the row space of the cut adjacency A_ST, where S is the emitted prefix. Choose an independent basis for that row space and encode s as r binary coordinates. Distinct suffix states are orthonormal because their phases differ by a nonzero character.

At the next output v, write T'=T minus v. The recursion is

    |psi_s(T)> = (|0> |psi_{s restricted T'}(T')>
      + (-1)^{s_v}|1> |psi_{s restricted T' XOR A_v,T'}(T')>)/sqrt(2).

This defines an isometry on r memory qubits, with one emitted output and r' new memory qubits. The restriction map on the old character space can lose at most one dimension. If it has a one-dimensional kernel, use its basis coordinate as the Hadamard input, so that its phase becomes the next output. Otherwise append a fresh zero wire and apply H. Controlled Z phases from the remaining coordinates implement s_v. A reversible binary change of coordinates gives the new memory and output. Extend the independent columns to an invertible binary matrix, then synthesize the map by reversed elementary row elimination (swaps count as three CX). This gives an explicit Clifford gate list for every boundary, using r'+1 working wires. Zero padding is used as needed. At each boundary the persistent memory is exactly r'. The rank-optimal order reaches the CBC01 minimized boundary-rank lower bound; peak working width is rank plus one in this construction.

This is an implementation of established sequential Schmidt/MPS preparation ideas, not a claim of a new quantum algorithm. The certificate includes every stage basis, kernel, gate list and dimensions. Independently propagate every computational-basis memory input through the synthesized gate sequence (one H, signed two-term outputs) and compare against the recurrence. Independently check every complete graph-state amplitude sign against its original edge-phase polynomial; magnitudes follow from one normalized H branch per output. No approximate truncation. No hidden storage or receiver-side operation.

## Resource results

Compare the exact direct-edge schedule from CBC01 with this representation at its actual emission order (matched) and at the optimized rank output order. Neither comparison assumes that the direct-edge introduction and emission orders coincide.

| Graph | Direct width | Rank-optimal width | Matched output width | Direct CZ | Rank-optimal CX+CZ | Matched CX+CZ |
|---|---:|---:|---:|---:|---:|---:|
| path4 | 2 | 2 | 2 | 3 | 6 | 6 |
| ring4 | 3 | 2 | 3 | 4 | 4 | 9 |
| star4 | 2 | 2 | 2 | 3 | 4 | 5 |
| complete4 | 4 | 2 | 2 | 6 | 6 | 6 |
| path8 | 2 | 2 | 2 | 7 | 14 | 14 |
| ring8 | 3 | 3 | 3 | 8 | 44 | 38 |
| star8 | 2 | 2 | 2 | 7 | 8 | 9 |
| complete8 | 8 | 2 | 2 | 28 | 14 | 14 |
| path12 | 2 | 2 | 2 | 11 | 22 | 22 |
| ring12 | 3 | 3 | 3 | 12 | 76 | 70 |
| star12 | 2 | 2 | 2 | 11 | 12 | 13 |
| complete12 | 12 | 2 | 2 | 66 | 22 | 22 |
| path16 | 2 | 2 | 2 | 15 | 30 | 30 |
| ring16 | 3 | 3 | 3 | 16 | 108 | 102 |
| star16 | 2 | 2 | 2 | 15 | 16 | 17 |
| complete16 | 16 | 2 | 2 | 120 | 30 | 30 |
| grid2x4 | 3 | 3 | 3 | 10 | 31 | 31 |
| grid3x4 | 4 | 4 | 4 | 17 | 78 | 65 |
| grid4x4 | 5 | 5 | 5 | 24 | 144 | 142 |
| random8_0 | 5 | 3 | 4 | 14 | 24 | 24 |
| random8_1 | 3 | 3 | 3 | 10 | 30 | 19 |
| random8_2 | 3 | 3 | 3 | 10 | 33 | 33 |
| random12_0 | 6 | 5 | 6 | 26 | 82 | 100 |
| random12_1 | 6 | 4 | 5 | 28 | 71 | 76 |
| random12_2 | 5 | 5 | 5 | 25 | 118 | 81 |
| random16_0 | 7 | 5 | 7 | 43 | 92 | 141 |
| random16_1 | 6 | 6 | 6 | 37 | 150 | 121 |
| random16_2 | 6 | 5 | 6 | 36 | 102 | 122 |

Verification: 28 graphs, 608 isometries, 3496 exact synthesized-column checks, 1118336 complete amplitude-sign checks. The two arms per graph can share an output order; checks count both executions. The classical coordinate search and linear elimination are charged in code, not measured in time; the receipt stores gate lists and dimensions but no full hardware routing, reset timing, or classical RAM benchmark. Output storage is excluded from working width but not from total quantum storage.

Reproduce with `node study.mjs`. The exact study function was executed against the pinned CBC01 receipt in an ECMAScript isolate. The standalone Node wrapper and hosted CI are separate checks. Full [receipt](receipt.json). No QPU expenditure.
