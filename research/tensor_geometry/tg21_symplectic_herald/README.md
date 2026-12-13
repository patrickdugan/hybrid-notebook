# TGB-21: phase-safe symplectic herald geometry

Parent: [TGB-20, 9ddff75](https://github.com/patrickdugan/hybrid-notebook/tree/9ddff75fadc1575f7de7a7e359ac2e4455e42c78/research/tensor_geometry/tg20_herald_hoisting). Its archive SHA-256 and internal manifest matched and all six parent tests passed. `parent.py` is a byte-identical copy of that study.py (Git blob f09e35e8f696cfa95d3797757d78dd082ef68f1c), used as both a reference and an independent state-column oracle. No changes to earlier compilers.

## 1. Polynomial locality, including phase

The contract is the TGB-20 fixed Clifford itinerary, initialized stabilizer code, one Hermitian signed Pauli filter and a fixed suffix, with 0 < epsilon < 1. Let p be its pulled-back Pauli label in binary symplectic coordinates (x|z), and let S have the labels of independent commuting signed stabilizer generators as columns. The binary label ignores the phase. For a chosen physical site A, an exact code-equivalent site-local signed Hermitian Pauli exists iff

    Pi_out S c = Pi_out p,
    p^T J S c = 0,                    (1)

where Pi_out selects both coordinates of each wire outside A, and J is the standard symplectic form. The second row is essential for the Hermitian filter contract. A product of commuting Hermitian generators S(c) is Hermitian; P S(c) is Hermitian iff P commutes with S(c). The first row removes the outside support. Conversely, if a signed Hermitian Q agrees with P on the code, P Q fixes the code pointwise, hence is in the signed stabilizer group by the TGB-20 projector argument. Thus Q = P S(c) and (1) follows. The precise sign of Q is recovered by signed Pauli multiplication. Equality on the code preserves both instrument maps and extends to arbitrary reference entanglement. At epsilon = 1 the canonical identity suffices.

The extra row prevents a false positive even on two wires. Take S = <ZZ> on A,B and P = XZ. The outside-only system at A has c=1, giving P ZZ = -i YI, which is not Hermitian. With the commutation row, the last two constraints demand c=1 and c=0 simultaneously. Their XOR is the explicit contradiction 0=1. A signed phase cannot be freely chosen: +YI and -YI fail to agree with P on this code. The obstruction is for the exact two-map Pauli-filter contract; it does not rule out general instruments, new entangled resources or a different suffix.

`solve` returns an affine particular solution and nullspace basis or a contradiction certificate, i.e. a combination of input rows whose coefficients vanish and whose right-hand side is one. Certificates are checked against original equations. Elimination takes polynomial time (O((2n+1) k^2) binary operations up to conventional row implementation, k generators and n wires; packed Python integers). It avoids materializing 2^k stabilizers. `itinerary` propagates generators and the target independently, and `probability` uses commutation and linear membership with exact signed reconstruction to recover the parent worst-input probability. For full candidate/physical Pareto enumeration, only free coefficients of feasible systems are enumerated (Gray order). This costs exponentially in local nullity; the explicit default cap is 20. An over-cap case raises a named blocker rather than emitting a misleading partial frontier.

## 2. Fixed-site physical cost is NP-hard

For a binary parity-check matrix H, reachable syndrome s, and weight threshold w, use a particular solution v to H v = s (via elimination). Construct positive Z-only stabilizers from a basis of ker H and use P=Z(v). Place every wire at one site. The stabilizers commute, are independent, and their signed group excludes -I. Such a code is reachable from initialized Z ancillas using CNOTs/SWAPs implementing an invertible binary transformation; extend the kernel basis to a basis of the full binary space. The possible exact representatives are exactly Z(v+ker H). Thus existence of a representative of weight <=w is precisely syndrome decoding. A witness is checkable in polynomial time. An inconsistent syndrome can be handled by a fixed no-instance, so reachable-syndrome restriction does not evade hardness.

Berlekamp, McEliece and van Tilborg, *On the Inherent Intractability of Certain Coding Problems* (1978), established NP-completeness of general decoding (DOI: [10.1109/TIT.1978.1055873](https://doi.org/10.1109/TIT.1978.1055873)). The reduction above shows NP-completeness of the bounded representative-weight decision problem already for this restricted valid fixed-site code family. Under the TGB-20 gadget prices, work and duration strictly increase with nonzero support for positive Z-only Paulis. The positive identity is free. With a fixed boundary and site, common prefix/suffix and success probability, minimizing the scalar physical cost therefore minimizes support. This does not prove global itinerary optimization hardness: unrestricted recompilation may change the problem.

## 3. Exact dual-rank algorithm for positive Z-only filters

Let b+L be the affine space of feasible local Z support vectors obtained from (1) after projection to the selected site. Build H with a basis of L-perp as rows. Then H z = H b is an equivalent description of the affine space. Write r=rank(H), and h_i for column i. For a syndrome y, initialize D_0(0)=0 and D_0(y!=0)=infinity. The recursion is

    D_{i+1}(y) = min(D_i(y), 1 + D_i(y XOR h_i)).

Induction over columns proves exactness: each column is used zero or one time. Tracking a word recovers an attaining representative. The implementation also solves for and checks stabilizer coefficients of that representative. Time O(m 2^r) state transitions and O(2^r) retained states, with m local wires; stored word masks cost m bits each. The state count is independent of large affine nullity. The default rank cap is 16. This method applies to positive Z-only generators and target; signed and X/Y physical gadget costs require a richer solver. It optimizes the fixed-site support objective, not a full multi-boundary Pareto set above the enumeration cap.

## 4. Exact CPU results

All nine parent fixtures and 96 seeded three-wire circuits were compared at epsilon=1/4 and epsilon=1. Every legal local representative, signed label, cost vector and success probability matches the previous exhaustive implementation, and candidate keys match the independent exact state-column oracle. The existing TGB-20 physical results and crossover are unchanged.

A planted paired-Z stabilizer code with half of the wires at each of two sites yields a unique local representative, and a second target has a certified obstruction at both sites. These are single-boundary tests, not entire 256-wire circuits.

| Wires | Generators | Naive coset | Feasible nullity |
| ---: | ---: | ---: | ---: |
| 32 | 16 | 2^16 | 0 |
| 64 | 32 | 2^32 | 0 |
| 128 | 64 | 2^64 | 0 |
| 256 | 128 | 2^128 | 0 |

For the dual-rank benchmark the parity-check matrix includes all unit columns and repeated weight-two columns. The target syndrome is all ones, so every selected column can cover at most two ones; its optimal weight is at least ceil(r/2). The pair columns realize the bound. These deliberately structured cases certify the optimum independently of DP.

| Wires | Nullity | Dual rank | DP states | Particular weight | Optimal weight |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 32 | 26 | 6 | 64 | 6 | 3 |
| 128 | 120 | 8 | 256 | 8 | 4 |
| 256 | 244 | 12 | 4096 | 12 | 6 |

A further 270 random small Z-only code instances, each at two sites, match exhaustive minimum support. 700 small binary systems match all brute force solutions and their linear certificates. Seven test methods cover these cases, signed phase, over-cap rejection, parent fixed/random oracles and deterministic receipt. No QPU, GPU, external data or hardware timing claims. These synthetic cases are selected for structure; they are not distributional evidence of typical compression. No Lean executable was available, so the arguments are conventional proofs only. Applicable AGENTS.md paths returned 404 at the pinned parent.

## 5. Reproduce

Python 3.11+ standard library, with assertions enabled. From this directory or a clean extraction:

    sha256sum -c SHA256SUMS
    python study.py -v

`python study.py --write` intentionally regenerates the deterministic receipt. The archive contains this report, both Python sources, receipt and manifest. Previous study's six-test regression is separate (run from its original bundle with its own receipt). No QPU seconds consumed. No new hosted workflow was added.

A useful next stage is cost-aware decoding for general signed Pauli cosets using the symplectic constraints and an exact branch-and-bound/trellis oracle. Retain sign, basis rotations, notification and the physical interface contract; use explicit optimality gaps for large instances and compare against low-nullity enumeration.
