# CBC03: memory/gate Pareto compiler with local Clifford representations

CBC01 and CBC02 supply the exact direct-edge and suffix-character baselines. This experiment adds a bounded local-complementation search over the same 28 public graph states. It is a CPU comparison of known graph-state equivalences and exact scheduling, not a new general memory theorem or hardware claim.

## Construction and correctness

For graph G and vertex v, local complementation toggles edges among its neighbors. The standard local Clifford mapping from the old graph state to the new one is a positive quarter-turn about X at v and a negative quarter-turn about Z at its neighbors, up to a global phase. We reverse those operations at emission. The local correction is shortened by breadth-first enumeration of the 24 signed one-qubit Cliffords under the four quarter-turn generators. The correction acts on each output only after its last CZ; it commutes with subsequent operations on other wires. Every retained graph representation is independently checked by conjugating each signed Pauli stabilizer generator through the actual correction words and comparing it with the uniquely determined product of original graph generators. A sign-flip mutation is rejected. This verifies the full pure output up to global phase, rather than just unsigned graph equivalence.

For each selected representation, exact subset DP finds the minimum peak width among direct-edge introduction/release schedules. A separate fixed-output schedule introduces each vertex at the earliest output time among itself and its neighbors, as late as possible subject to incident edge completion. This is optimal for the restricted direct-edge model with that emission order: all vertices whose first required output time has arrived must be prepared. Both schedulers check every CZ once, forbid access after emission, charge each H and each correction rotation, verify actual emitted-cut ranks against live memory and track peak processor-plus-receiver storage. Emitted qubits remain quantum at the receiver.

The original graph plus every distinct one-step local complement is evaluated exactly. A bounded beam visits at most three local-complement steps, using the four rankers in protocol.json. Two candidates per ranker are retained for expansion; after the first layer only these beam finalists receive exact scheduling. Graph deduplication uses first encountered sequence, so correction count and LC-orbit optimum are not guaranteed. We retain the complete evaluated resource list, free/fixed-output two- and three-resource frontiers, width-budget choices and selected gate certificates. The prior portfolio includes both CBC02 schedules in free-order mode and only its matched schedule in fixed-order mode. The single-qubit alphabet counts ideal H and quarter turns individually; it is not a hardware basis or calibrated duration.

## Results

The best entangling count at the minimum observed working width is shown below. The matched column uses the original direct-edge emission order, not its introduction order. The prior column is the best previous portfolio arm at the same free-order width budget.

| Graph | Original width/CZ | Min width | Prior entangling | New entangling | New 1Q | Fixed-order min width/entangling |
|---|---:|---:|---:|---:|---:|---:|
| path4 | 2/3 | 2 | 3 | 3 | 4 | 2/3 |
| ring4 | 3/4 | 2 | 4 | 3 | 14 | 3/3 |
| star4 | 2/3 | 2 | 3 | 3 | 4 | 2/3 |
| complete4 | 4/6 | 2 | 6 | 3 | 8 | 2/3 |
| path8 | 2/7 | 2 | 7 | 7 | 8 | 2/7 |
| ring8 | 3/8 | 3 | 8 | 8 | 8 | 3/8 |
| star8 | 2/7 | 2 | 7 | 7 | 8 | 2/7 |
| complete8 | 8/28 | 2 | 14 | 7 | 16 | 2/7 |
| path12 | 2/11 | 2 | 11 | 11 | 12 | 2/11 |
| ring12 | 3/12 | 3 | 12 | 12 | 12 | 3/12 |
| star12 | 2/11 | 2 | 11 | 11 | 12 | 2/11 |
| complete12 | 12/66 | 2 | 22 | 11 | 24 | 2/11 |
| path16 | 2/15 | 2 | 15 | 15 | 16 | 2/15 |
| ring16 | 3/16 | 3 | 16 | 16 | 16 | 3/16 |
| star16 | 2/15 | 2 | 15 | 15 | 16 | 2/15 |
| complete16 | 16/120 | 2 | 30 | 15 | 32 | 2/15 |
| grid2x4 | 3/10 | 3 | 10 | 9 | 18 | 3/9 |
| grid3x4 | 4/17 | 4 | 17 | 17 | 12 | 4/17 |
| grid4x4 | 5/24 | 5 | 24 | 24 | 16 | 5/24 |
| random8_0 | 5/14 | 3 | 24 | 24 | 8 | 4/10 |
| random8_1 | 3/10 | 3 | 10 | 9 | 11 | 3/9 |
| random8_2 | 3/10 | 3 | 10 | 8 | 15 | 3/8 |
| random12_0 | 6/26 | 5 | 82 | 82 | 12 | 6/25 |
| random12_1 | 6/28 | 4 | 71 | 71 | 12 | 5/76 |
| random12_2 | 5/25 | 5 | 25 | 22 | 23 | 5/22 |
| random16_0 | 7/43 | 5 | 92 | 92 | 16 | 7/36 |
| random16_1 | 6/37 | 6 | 37 | 37 | 16 | 6/37 |
| random16_2 | 6/36 | 5 | 102 | 102 | 16 | 6/33 |

14/28 graphs improve the two-metric prior width-budget portfolio at some free-order budget. 14/28 improve at some fixed-order budget. Width is working quantum memory inside the generator, not total device+receiver memory. The frontier is only over these evaluated candidates.

Verification: 1450 distinct graph representations generated or seen, 415 exact scheduling evaluations, 11321200 DP subset states, 5079 successful signed generator comparisons (includes three triangle checks), 830 direct schedule checks. The single-qubit group has 24 members. The signed stabilizer mutation control rejected an incorrect correction. CPU evaluator executed in an ECMAScript isolate. No hardware routing, timing or quantum advantage claim. No QPU use.

## Reproduction

Run `node study.mjs > /tmp/cbc03.json` then `diff -u receipt.json /tmp/cbc03.json`. Input receipts have pinned Git blob identities. The dedicated hosted workflow runs this exact replay. The complete JSON receipt preserves the two prior portfolios, all selected comparisons and the executable certificates for frontier schedules.

Prior art: Van den Nest, Dehaene, De Moor, *Graphical description of the action of local Clifford transformations on graph states*, Phys. Rev. A 69, 022316 (2004), https://doi.org/10.1103/PhysRevA.69.022316. Sequential Schmidt preparation and graph-state cut rank are established. The bounded search and measurements here are a comparative compiler baseline, with no originality claim for local complementation or its use in graph-state preparation.
