# Signed Clifford rewrite verifier (CPU only)

Source: MathCan's pinned QuantumDiamond.lean at 8664c6bac3ddbd96582542653f3833b3477f8422, blob 495a64d2c0db4b61ae5ee6f1cbd0460d935651ba. The original source is included unchanged with attribution. The signed bridge extends its support-only result by using Weyl labels i^k X^x Z^z. CX updates the X and Z masks with the original support rule while retaining k; H/S/SDG/X/Y/Z update phase. The finite Lean theorem checks the unsigned projection against the full 256-support domain of MathCan's diamond.

## Run

```sh
cd apps/clifford-verifier
lake build
node cli.js check input.json Certificate.lean
node cli.js fixtures /tmp/clifford-certificates
```

JSON: `{"n":1,"original":[["z",0]],"rewritten":[]}`. Gate order is execution order, q0 is least significant. Supported gates: h,s,sdg,x,y,z,cx,cz,swap,sx,sxdg,id and rz90 with **integer** quarter turns. CZ, SWAP, SX and quarter-turn RZ use documented Clifford decompositions up to scalar phase. No floating-angle recognition; arbitrary gates, measurement, reset, conditionals, delay and unsupported sizes return UNSUPPORTED (malformed known gates are input errors). Cap: 1–5 qubits, at most 128 primitive gates per circuit, because this release independently verifies matrix semantics in Lean. Polynomial signed image search alone is not a claim of polynomial Lean certification.

The discovery code checks all 2n signed Pauli generator pullbacks. For each concrete circuit Lean recomputes the signed signature and independently verifies the exact Gaussian-integer matrix intertwining relation P U = U P' on every basis column. H is represented unnormalized with squared scale 2. Each positive certificate also proves nonzero pivots p,q, A*q=B*p entrywise and |p|²*sB=|q|²*sA, which is normalized equality up to a scalar of modulus one. Lean checks those finite integer conditions. The dimension-independent relative-commutation lemma and scalar commutant lemma explicitly prove the mathematical bridge at the function and coefficient levels. They are not a fully formalized general complex matrix library or proof that the scalable tableau implementation alone suffices without the independent finite check.

The negative witness uses a concrete product of Pauli eigenstates. Lean evaluates the actual circuit matrices on its preparation and checks differing output expectations. Dropped Z on |+> gives X expectations -1 and +1. The CLI only reports EQUIVALENT/NOT_EQUIVALENT after a successful Lean process and axiom-log gate; missing Lean, timeout or rejected theorem yields UNCERTIFIED. No native_decide, sorry or reduction axiom accepted. The generated source and log remain on disk.

## Toy-benchmark scope

Pinned source e208b65c4d676e5836b2d84ebba7a02b23ccf989. Three fixture rewrites cover only the m=3 Clifford preparation in shor01/build.py lines 95–98 (active four-wire subset, spectator wires are identity), the stage08 native H helper lines 80–81, and its unitary Y-readout suffix lines 108–110 using that helper. These are source-derived logical rewrites, not claims that a historical transpiler actually emitted the proposed replacements. No modular exponentiation, controlled non-Clifford gates, inverse QFT, approximate QFT, measurements, resets, dynamic feedforward, noise, timing, routing or full Shor equivalence/speedup is certified. No QPU use.

## Verification status

The deterministic discovery receipt records all 12 fixture outcomes and 96 seeded random cancellation/phase checks. Both hosted workflows passed at executable commit 6dcb1c26af53a2c2fc3975d06e12e7abb772278d. [Lean job](https://github.com/patrickdugan/hybrid-notebook/actions/runs/48001085559/job/147256073950) · [offline replay](https://github.com/patrickdugan/hybrid-notebook/actions/runs/48001085574) · [original CI artifact](https://github.com/patrickdugan/hybrid-notebook/actions/runs/48001085559/artifacts/16141033947).

| Fixture | Lean-gated result |
|---|---|
| Clifford cancellation | EQUIVALENT |
| Valid commutation | EQUIVALENT |
| X/Z global phase | EQUIVALENT |
| CNOT/CZ transformation | EQUIVALENT |
| Dropped Z | NOT_EQUIVALENT: plus-state X expectations -1 / +1 |
| Reversed CNOT | NOT_EQUIVALENT |
| Dropped S | NOT_EQUIVALENT |
| T gate | UNSUPPORTED |
| Noninteger quarter turn | UNSUPPORTED |
| Toy m=3 prep reorder | EQUIVALENT |
| Toy native H helper | EQUIVALENT |
| Toy unitary Y-readout suffix | EQUIVALENT |

[Exact hosted kernel receipt](ci/kernel-receipt.json) and [verification manifest](ci/verification.json) are archived here. The downloaded artifact ZIP matched the published SHA-256; every generated Lean certificate matched its committed Git blob. All seven positive logs are byte-identical to the archived positive log; all three negative logs match the archived negative log. The bridge log is also archived byte-for-byte. The ten fixture proofs print 60 declaration-level axiom reports; the bridge adds four. Axioms used are limited to propext, Classical.choice and Quot.sound. Two deprecation warnings remain in the bridge. No admitted proof or native-reduction axiom.

The initial hosted workflow failed because Lake required its manifest; the next build exposed a tactic unavailable in Std. Both were corrected and the final executable replay passed. The local runtime lacks Lean; the kernel results come from hosted CI. The current domain is capped at five qubits by the finite matrix checker; hosted fixtures exercise at most four qubits. The primitive alias normalization is part of the trusted input convention; exact matrix checks cover the normalized gate lists. The abstract commutant theorem proves the relative coefficient argument; the application does not claim a general formalized complex-matrix semantics library or polynomial certificate runtime.

The archive-only commit does not alter the executable sources, proof fixtures, or CI workflow.
