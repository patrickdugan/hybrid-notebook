# CBC01: coherent memory certificates for streaming graph states

## Model and scope

Generate a fixed, pure graph state on n output qubits, emitting each qubit permanently to an external receiver in an ordered stream. The receiver stores the output and never sends quantum information back. Working width counts internal live qubits, including the next qubit during preparation; emitted quantum outputs are excluded from this metric and still require physical storage at the receiver. Classical scheduling and record storage are allowed. No external quantum resource is supplied. This is a public noncryptographic workload. It does not measure arithmetic, factoring, discrete logs, fault tolerance or general quantum advantage.

At each output cut S|T, the graph state's Schmidt rank equals 2^rank_GF(2)(A_ST). To see this, remove phase factors internal to S and T by local diagonal unitaries. The coefficient matrix has entries proportional to (-1)^(x^T A_ST y). Its distinct row characters are orthogonal, with exactly 2^rank(A_ST) distinct characters. Any exact sequential pure-state generation using internal memory of dimension D must have D at least this rank at that boundary, since the already emitted system can only be correlated with later output through that memory. The same bound applies branchwise to exact deterministic protocols with classical outcomes, provided each branch has the same final pure target, and no external shared quantum resource or feedback from the receiver. This is a boundary bound, not a bound on the extra output wire needed during a step.

A constructive restricted schedule introduces each graph vertex once, applies each incident CZ when its second endpoint is introduced, and emits a vertex immediately after its final incident edge is applied. The boundary frontier is the set of introduced vertices adjacent to future vertices. Its maximum plus one is the exact peak working width of this schedule (for a nonempty graph). Its CZ count is exactly the number of edges. This schedule does not change the phase polynomial. The certificate checks each edge and forbids premature release. Its emission order can differ from the introduction order; therefore cut ranks in this benchmark are lower bounds for the *introduced-vertex partition*, and a lower bound for the best output-order boundary rank when minimized over all orders. Do not equate the rank trace of a given introduction order with its actual emission trace. The two optimizations have distinct semantics.

## Exact finite comparison

Enumerate every subset using bottleneck DP: B(S)=min over v in S of max(B(S\\{v}),cost(S)). Cost is either frontier size or GF(2) cut rank. This exhaustively optimizes the respective ordering metric for n<=16. Compare natural order and a deterministic local greedy frontier heuristic with the exact restricted schedule. Independently enumerate row spaces for all cuts of the small graphs (n<=8). Complete graphs are a deliberate negative control for interpreting frontier as fundamental quantum memory: they have cut rank 1 but frontier n-1. This gap motivates studying alternative state representations; no such compiler is implemented.

| Family | n | Min boundary rank | Natural working width | Greedy working width | Exact direct-edge working width |
|---|---:|---:|---:|---:|---:|
| path4 | 4 | 1 | 2 | 2 | 2 |
| ring4 | 4 | 1 | 3 | 3 | 3 |
| star4 | 4 | 1 | 2 | 2 | 2 |
| complete4 | 4 | 1 | 4 | 4 | 4 |
| path8 | 8 | 1 | 2 | 2 | 2 |
| ring8 | 8 | 2 | 3 | 3 | 3 |
| star8 | 8 | 1 | 2 | 2 | 2 |
| complete8 | 8 | 1 | 8 | 8 | 8 |
| path12 | 12 | 1 | 2 | 2 | 2 |
| ring12 | 12 | 2 | 3 | 3 | 3 |
| star12 | 12 | 1 | 2 | 2 | 2 |
| complete12 | 12 | 1 | 12 | 12 | 12 |
| path16 | 16 | 1 | 2 | 2 | 2 |
| ring16 | 16 | 2 | 3 | 3 | 3 |
| star16 | 16 | 1 | 2 | 2 | 2 |
| complete16 | 16 | 1 | 16 | 16 | 16 |
| grid2x4 | 8 | 2 | 5 | 3 | 3 |
| grid3x4 | 12 | 3 | 5 | 4 | 4 |
| grid4x4 | 16 | 4 | 5 | 5 | 5 |
| random8_0 | 8 | 2 | 5 | 5 | 5 |
| random8_1 | 8 | 2 | 5 | 4 | 3 |
| random8_2 | 8 | 2 | 5 | 3 | 3 |
| random12_0 | 12 | 4 | 8 | 7 | 6 |
| random12_1 | 12 | 3 | 10 | 7 | 6 |
| random12_2 | 12 | 4 | 8 | 7 | 5 |
| random16_0 | 16 | 4 | 11 | 9 | 7 |
| random16_1 | 16 | 5 | 11 | 7 | 6 |
| random16_2 | 16 | 4 | 11 | 9 | 6 |

CPU: 28 graphs, 559168 subset states, 2112 independent small-cut row-space checks; all certificate assertions passed in an ECMAScript isolate. No wall-time or hardware speedup claim. The standalone Node wrapper is supplied but not separately executed. The JSON receipt includes every graph, exact orders and cut traces. No QPU expenditure.

## Prior work and novelty boundary

- Bisio, D'Ariano, Perinotti, Sedlák (2012), *Memory cost of quantum protocols*, https://doi.org/10.1103/PhysRevA.85.032333 — global quantum ancillary memory with classical assistance.
- DeCross et al. (2023), *Qubit-reuse compilation with mid-circuit measurement and reset*, https://doi.org/10.1103/PhysRevX.13.041057 — exact and greedy reuse compilation, causal cones and hardware evidence.
- Hua et al. (2023), *CaQR*, https://doi.org/10.1145/3582016.3582030 — tradeoffs among width, fidelity, gate count and duration.
- Graph-state cut-rank and sequential state preparation are established techniques. CBC01 is a reference implementation and a research baseline, not a novelty or quantum advantage claim.

Next: define explicit output order, compare actual emitted-cut ranks with restricted scheduler usage, and include measurement/reset latency, classical transcript bytes and physical receiver storage in the cost ledger. Evaluate any proposed alternative against existing state preparation methods, without claiming broad memory savings from direct-edge scheduling alone.
