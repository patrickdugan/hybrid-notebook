# ARITH-RAM-CANONICAL-BENES-01 — local certificates for parsimonious routing

Follow-up to G7 of [ARITH-RAM-DIAGONAL-01](https://github.com/patrickdugan/hybrid-notebook/blob/27e3ac6ee3b37507c572bd306ea588130e063bc5/research/tensor_geometry/arith_ram_diagonal_01/REPORT.md). G7 showed that an existential Beneš witness can be cheaper than bitonic sorting, but four switch vectors realize the identity on four wires. Signed tensor contraction needs one witness per execution. This preflight isolates the missing constraint. The earlier router already generates a canonical coloring; it lacked a circuit enforcing that choice.

## Proposition (finite recursive Beneš)

For a power-of-two size m, a permutation can be realized by exactly one recursive Beneš switch vector and exactly one collection of the fixed-width auxiliary labels below. Every internal deterministic Boolean signal also has a unique extension if compiled with deterministic gates and canonical copies. All free label and switch bits must be explicitly constrained; there is no unconstrained padding. This proposition concerns the specified recursive network and distinct input positions. It does not assert uniqueness when the network's output record order is ambiguous.

Proof: at a node of size m=2h, each input pair p has one top and one bottom edge by its first switch. Each output pair q meets one top and one bottom edge before its final switch. For fixed permutation, the input/output pairs form a degree-two bipartite multigraph, including parallel edges. Its components are alternating cycles. Traversing the top edge from input pair p to output pair q, then the bottom edge backwards gives a bijection T on the input pairs. Its cycles are exactly the graph components. Reversing every top/bottom choice in a component reverses that traversal; there are exactly two proper colorings.

At each input pair supply root r and rank d, each exactly log2(h) bits. Copy the same pair of labels onto both outgoing packets after the first switch. Enforce 0 <= r <= p, 0 <= d < h, d=0 iff p=r, and if p=r the switch is straight (even input goes top). Route the labels using the same inner switching network as the data. Immediately before each final output switch, check that the top and bottom root labels agree, and that the bottom rank is zero or equals top rank plus one (as integers, not unchecked modular arithmetic).

These checks make r constant around each T-cycle. A finite cycle with no zero rank would have a strictly increasing rank around the cycle, impossible. A zero rank occurs exactly at p=r, so the component contains r. The input inequality forces r to be its minimum input pair. Forcing the even edge at r to be top selects exactly one of the two colorings. The rank of every pair is then its directed distance from r, forced by the output checks. Conversely those choices satisfy all checks; a cycle of length one, corresponding to parallel edges, has rank zero and works as well. The first and last switches are uniquely determined by the coloring and the demanded permutation. Each half is itself a permutation of h inputs onto h outputs. Induct on the network size; a single switch at m=2 has a unique setting. This proves existence and uniqueness.

For sorting uniquely timestamped records, strict order of the (address,timestamp) keys fixes the permutation. Padding records must have distinct canonical tags or otherwise have a fixed order; ties break the implication. The local certificate travels through the actual switches, so the verifier does not need an independently guessed endpoint matching or global graph traversal. The producer may compute cycles in conventional RAM. The verifier uses local arithmetic, exact switch routing, and output checks.

## Executable preflight

```sh
node preflight.js > replay.json
diff -u PREFLIGHT.json replay.json
```

Receipt generated in V8. n=4: enumerate all 64 switch vectors and all 16 possible fixed-width root/rank assignments per vector. Each of the 24 permutations has exactly one accepted combined witness. Identity multiplicity changes from 4 to 1. n=8: enumerate all 40,320 permutations, construct certificates and check routing, plus reject every single-bit mutation of the top-level root/rank labels (645,120 controls). The n=8 test does not enumerate all switch or label assignments. The JS model does not enforce canonical serialization of arbitrary object properties; the proposition uses a fixed binary field schema, not JSON syntax.

## Cost ledger

For n=2^k, the original switch count is n(2k-1)/2. At a node of size m=2^l, attach 2(l-1) bits per packet only between first/last switches. Each node has m(2l-3)/2 inner switches; there are n/m nodes of that size. Thus total additional switched-bit units (one bit across one 2-to-2 switch) are
M = n sum_{l=2}^k (2l-3)(l-1) = n(k-1)k(4k-5)/6.
The number of free label bits is n k(k-1)/2. Input/output local checks use O(n k^2) bit gates with ordinary ripple arithmetic; include their exact constants, copying, and padding in an actual compiler.

At n=16384, k=14, M=25,346,048. The parent G7 data-switch baseline is 221,184 switches * 96 record bits = 21,233,664 bit-switch units. The certificate adds about 119.37% of that payload-switch budget. This is a modeled structural count, not a measured gate budget. In particular the parent 4.427x gate advantage over bitonic is existential; whether canonical routing retains it requires literal TrivalentBuilder compilation. With growing k and fixed record width the cubic log overhead can overwhelm the savings; no asymptotic improvement is claimed.

## Next gate

Compile the local root/rank constraints and shared-switch metadata routing in the parent's trivalent compiler. Audit every internal bit and fan-out for unique extension, verify exact signed sums including asymmetric branch multiplicities and ties/padding controls. Calibrate gate costs directly against G7 record widths, exact-copy costs and local checks; report crossover points and all negative results. Formalize the component/inductive proof in Lean separately. No claim of an advantage for randomized algebraic memory arguments, single-step disputes, or an efficient algorithm for signed contraction.
