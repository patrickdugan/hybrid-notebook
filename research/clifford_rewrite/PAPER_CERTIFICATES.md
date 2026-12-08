# SIGNED-CLIFFORD-01: exact paper certificate report

[Selected benchmark snapshot](https://github.com/patrickdugan/hybrid-notebook/tree/e208b65c4d676e5836b2d84ebba7a02b23ccf989/research/shor_toy_efficiency) · [Passing source CI](https://github.com/patrickdugan/hybrid-notebook/actions/runs/48001409988) at d40a87e80bfba5a496d2100625ec9ef776b03a57.

The verifier checks pinned archive Git blob hashes and exact literal top-level operation slices. The selected gates are unparameterized, unitary Clifford gates. Local wire order is sorted physical site number; other wires are implicit identities. The rewrite exchanges the two disjoint gates in each contiguous slice. Ranges are zero-based and half-open in the named registry row, not physical scheduler indices.

| Slice | PUB | Native indices | Local physical sites | Original operations | Signed generator comparisons | Kernel verdict |
|---|---|---|---|---|---:|---|
| shor01_generic_sx_commute | j1_generic_exact | [21, 23) | 145, 146 | sx(145); sx(146) | 4 | EQUIVALENT |
| shor01_structured_sx_commute | j1_structured_exact | [10, 12) | 142, 144 | sx(142); sx(144) | 4 | EQUIVALENT |
| shor01_structured_sx_cz_commute | j1_structured_exact | [58, 60) | 136, 143, 144 | sx(136); cz(144,143) | 6 | EQUIVALENT |
| tg04_coherent_sx_commute | j1_coherent4 | [41, 43) | 136, 143 | sx(136); sx(143) | 4 | EQUIVALENT |
| tg04_block2_sx_commute | j1_block2 | [41, 43) | 136, 143 | sx(136); sx(143) | 4 | EQUIVALENT |
| tg04_recycle1_cz_sx_commute | j1_recycle1 | [20, 22) | 123, 136, 143 | cz(136,123); sx(143) | 6 | EQUIVALENT |

Six slices, 12 source instructions, 28 signed generator comparisons. Both signed pullback tables and the exact normalized global-phase certificate are checked in Lean for each slice. No rotation angle is rounded, no source circuit is replaced or executed, and no other part of the benchmark is certified. All non-Clifford arithmetic, parameterized rotations, measurements, resets, delays, barriers, conditional control flow, physical scheduling and hardware performance are excluded. These certificates establish no end-to-end order-finding equivalence, mitigation or speedup. The registered recycling performance gate remains failed.

The required sign-flip negative control uses original Z and rewritten identity on |+>, with output X: exact expectation -1 versus +1. Both unsigned generator-support tables coincide. Lean separately rejects the forged all-positive image table and the incorrect +1 original expectation.

[Full computational receipt](receipt.json) · [Kernel fixture declarations](Fixtures.lean) · [CI provenance](ci-receipt.json) · [Source-selection manifest](archive_selection.json).
