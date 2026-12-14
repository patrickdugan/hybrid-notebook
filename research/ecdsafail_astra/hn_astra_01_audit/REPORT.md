# HN-ASTRA-01 audit: exact certificate transfer obstructions

Date: 2026-12-14. Status: PARTIAL / SOURCE_AUDIT / GENERIC_NEGATIVE_CONTROLS_PASS.
Parent: 626a716ea3e32c1926d874eddc741a3e95f3df7b. This is a defensive mathematical verification study. Its new examples use only generic signed permutation matrices, finite signed lists and abstract resource labels. There is no target-specific circuit improvement, cryptographic computation, entrant edit, or submission.

## G0 — Reproducibility

The pinned launch prompt, README and manifest were read. The applicable AGENTS.md lookups returned 404 (see source_audit.json). The upstream master still resolves to the pinned commit. All nine frozen blob IDs and the entrant blob ID agree with the packet at the pinned ref. These are remote metadata comparisons rather than a trusted local filesystem check. The public leaderboard still shows 3,071,685,144 at the dated record (09:50 UTC on Dec 14). The source identity and prior CI run conclusions were checked through GitHub. The pinned pure preflight selfTest function was executed in V8 and passed 10 synthetic controls and the strict-score arithmetic control. The actual filesystem baseline mode was not run.

Local Git network probe failed with "Could not resolve host: github.com"; lean and lake were not on PATH. The documented external source checkout and organizer-owned deployment adapter are not provisioned. The official evaluator requires these and an isolated trusted controller. No substitute evaluator or sandbox was constructed. There is no new baseline wall time, RAM, acceptance, or score measurement. G0 remains partial.

## G1 — Resource and certificate ledger

The public comparison uses Q=1518, T=2023508, M=1514570 and the packet's slots=72000000, with Q*T=3071685144. These are upper bounds over every public addend, not per-instance samples. Source lines 112572–112574 of the pinned Main.lean export entry, bounds and certificate via N1CertRung4. The protected Certificate has six fields: correct (Triple for all addends, controls and inputs), physical (instruction validity), and four inequalities for toffoli, measurements, qubits and gateSlots on that same entry. Triple covers phase restoration and all-workspace cleanup for every record. The fixed I/O support has 514 wires; qubits counts its union with program wires. Slots count both measurement correction lists. Source inspection only: internal proof dependencies were not independently elaborated or traced.

| Quantity | Meaning | Evidence |
|---|---|---|
| Q | Static distinct named support incl. fixed I/O | protected definition; published bound |
| T | Static CCX bound | published bound |
| M | Measurement bound | published bound |
| Slots | Static syntax, both corrections | protected definition; packet value |
| Q*T | Product of certified uniform bounds | exact arithmetic; published score |
| Live width and area | Need explicit allocation intervals, timing and charged state | absent for entrant |
| Coherent dimension | Requires a faithful counted cut with no uncharged quantum bypass | prior generic theorem only |
| Wall time / physical fault-tolerant cost | Separate implementation model | unmeasured |

The signed-basis contract and ideal coherent instrument lifting are different layers. Lifting uses the supplied valid encoding and ideal linear semantics, including the full record and reference support. The protected contract itself does not certify physical noise, timing or a quantum channel. The three receipt pins have 42, 36 and 12 reports with the standard allowlist, and the corresponding GitHub runs succeeded at their recorded verified commits. These receipts describe the previous proofs, not this entrant replay. The 55-target ECDSAFAIL-07 extension failed its full gate; no new accepted theorem is inferred from its partial reports.

## G2 — Two reduced exact investigations

### A. Signed maps and witness cancellation

Let U be an isometry, and K_h the finite family of actual linear maps of a trace-preserving instrument. Vectorize the maps and write its Choi matrix as the sum of outer products J = sum_h vec(K_h) vec(K_h)*. If the averaged channel equals the channel of U, then J = vec(U) vec(U)*. For any vector w orthogonal to vec(U), w*Jw = sum_h |w*vec(K_h)|^2 = 0. Each summand vanishes, so every K_h = c_h U. Trace preservation gives sum_h |c_h|^2 = 1. Conversely these conditions imply channel equality. This is a generic analytic linear-algebra lemma, not a new Lean result.

The coefficients c_h can have arbitrary phases. The strict signed contract requires phase restoration for each record, and a branch Gram identity by itself only checks inner products. Two dimension-two examples with equiprobable signed permutations:

- I and diag(1,-1) both preserve basis labels and have Gram I. The average channel removes off-diagonal coherences. It fails channel equality.
- I and -I yield the exact identity channel and preserve the Gram matrix. The second record violates strict sign restoration.

The integer Choi checker enumerated all 2,368 ordered pairs of signed permutations in dimensions two and three. Eight pairs passed exact identity-channel equality; two passed strict per-record identity. Six exact-channel pairs violate the latter. All pairs passed their branch Gram checks. The rank-one criterion was compared to exact entrywise Choi equality in each case. No floating point tolerance is used.

For signed lists, adding an independent two-valued auxiliary coordinate duplicates each witness, doubling the signed sum. When the original sum is zero the erroneous duplication is invisible to a scalar sum check. An asymmetric duplicate of (+1,-1) gives (+1,+1,-1), changing the sum to +1. All 126 nonempty signed lists of lengths one through six were checked; 28 zero-sum lists hide symmetric duplication. This independently illustrates the need to retain record and witness multiplicities. It does not establish a circuit implementation or efficient witness summation.

### B. Static support and interval accounting

For a fixed trace of resource labels and reserved labels, the static union is independent of annotations specifying when the resources are live. This follows immediately from the definition of set union. A finite example uses A, B, C once each at times 0, 1, 2, with two extra reserved labels R, S. Enumerate all closed integer intervals inside [0,2] containing the required use of each temporary. Across the 36 assignments, the static support stays five and the trace length stays three, while the temporary live peak ranges from one to three and the temporary discrete area from three to nine. Reserved labels contribute a constant if charged at every time. The intervals are accounting annotations of a toy trace, with no claimed equivalence to a legal hardware schedule.

### Transfer ledger

| Source lead | Required premise | Finding |
|---|---|---|
| Signed-basis bridge / prefix Gram | Fixed faithful encoding, valid ideal semantics, all records and reference support | Phase controls reject weaker label/Gram substitutes. |
| Arbitrary linear memory bound | Every live branch factors through all counted quantum state | Generic rank lower bound supplies a check; no implementation is established. |
| Fidelity and stopping results | Defined channel, Born weights, counted cuts, duration cap for approximate bound | Approximate/average statements do not discharge exact sign restoration. |
| TGB-07 | Same declared public allocation graph and feasible schedules | Toy interval audit separates static support from live metrics; no matched physical interface. |
| TGB-02 | Bounded actual transcript alphabet and correct reference-aware fidelity model | Finite-error evidence does not prove exact all-record equivalence. |
| Fixed-H carry obstruction | Specific tensor family, specified cut, coherent contraction | A common kernel of that family does not certify any other circuit's memory or legal cost. |
| ARITH-RAM-DIAGONAL-01 | Signed witness relation, exact multiplicity | Symmetric and asymmetric duplication controls show why aggregate sums are insufficient. |
| ROUTED-FIBER | Isolated certificate plane and stated dirty-module model | No matched graph premise was established. |

These are negative transfer controls, not proof that all possible transfers fail. The strongest new audit result is the explicit separation between branch Gram, averaged channel and strict record signs, with the rank-one proof explaining the separation.

## G3 / G4 — Handoff and next gate

The bounded pass used two generic prototype investigations. There was no target-specific optimization or candidate qualification. The source identities, arithmetic and generic negative controls are reproducible; a formal replay of the new generic lemma remains open. No candidate score is claimed. The official baseline and candidate gates are unrun. No upstream file was changed, no challenge submission was made. Research bundle only.

Next gate: HN-ASTRA-01-AUDIT-02 (generic instrument verification). Formalize the rank-one positive-semidefinite sum criterion and the exact two-dimensional counterexamples in a standalone Lean/mathlib module; require all declarations to elaborate, axiom reports limited to propext, Classical.choice, Quot.sound, and byte-for-byte reproduction of the generic receipt. Keep it independent of any target circuit and retain the failed controls. A public score or any physical resource claim remains outside this gate.

## Reproduction

With Node 22 or newer, from the repository root:

```sh
node research/ecdsafail_astra/preflight.mjs --self-test
node research/ecdsafail_astra/hn_astra_01_audit/audit.mjs > /tmp/hn_astra_01_receipt.json
cmp /tmp/hn_astra_01_receipt.json research/ecdsafail_astra/hn_astra_01_audit/receipt.json
```

The new script and its standalone function were executed in V8 in this run; the local Node command above is supplied for independent reproduction. Prior successful Lean workflows and the failed extension are linked by run IDs in source_audit.json. The source pins and reports reside in the unchanged parent packet. No new Lean check or CI is claimed.
