# Appendix A: CPU-only closeout

Status: **closed for the scoped synthetic diagnostic program**. The working manuscript remains a draft for human review. No new quantum hardware, distributed execution, cryptographic computation, or resource forecast was performed.

The question is which fidelity statements follow from restricted observations of generic bipartite states. The sequence establishes exact dephasing identities, sparse witness inequalities, population/leakage-aware bounds, conservative finite-shot confidence intervals, and sharp exact-input identifiability bounds. It also preserves the failure of finite-shot positive certification and explicit ambiguity controls.

| Stage | Executable | Receipt | Scope and result |
|---|---|---|---|
| A.1 | [source](audit.mjs) | [receipt](receipt.json) | 18 cases; 229,320 outcome comparisons; 32,760 reduced-matrix entry comparisons. |
| A.2 | [source](nonuniform_audit.mjs) | [receipt](nonuniform_receipt.json) | 162 cases; 324 witness inequalities; 45 single-pair false passes. |
| A.3 | [source](leakage_audit.mjs) | [receipt](leakage_receipt.json) | 1,440 corrected intervals; 283 invalid old lower bounds, eight invalid old upper bounds in 648 misuse evaluations. |
| A.4 | [source](finite_shot_audit.mjs) | [receipt](finite_shot_receipt.json) | 18,144 seeded trials; 0/5,472 high-fidelity certifications; 151,732,224 simulated sparse-witness outcomes. |
| A.5 | [source](identifiability_audit.mjs) | [receipt](identifiability_receipt.json) | 88 fixtures; 176 endpoint constructions; sharp exact-data decisions 15 accept, 38 reject, 10 ambiguous on the 63 matched fixtures. |

At 2,048 shots per setting, A.4's mean sparse interval width was 0.59324949; the ideal global-projector comparator was 0.01767400 at matched simulated shot counts. Physical costs are unspecified. A.5 found that 15 of 19 high-fidelity matched fixtures can be certified with exact inputs, while four remain ambiguous; six of 44 low-fidelity fixtures are also ambiguous. The fixture roster is synthetic, contains duplicate conditions, and does not represent a population-level estimate. Exact-input and finite-shot results are separate. The endpoint theorem is analytical; numerical endpoint checks have tolerance 3e-7.

## Replay and provenance

From the repository root, using Node.js 22:

```sh
node paper/finite_order_finding/audit.mjs
node paper/finite_order_finding/check_literature.mjs
```

The paper audit replays all five appendix receipts and checks the original hardware evidence. The literature audit independently checks the bibliography roster. The final experimental snapshot is [19241e894280dd335b0f89367dac89373db57aa4](https://github.com/patrickdugan/hybrid-notebook/tree/19241e894280dd335b0f89367dac89373db57aa4/paper/finite_order_finding); both hosted checks passed at that snapshot:

- [Finite order-finding paper evidence audit](https://github.com/patrickdugan/hybrid-notebook/actions/runs/48306733995): success.
- [Hybrid notebook offline replay](https://github.com/patrickdugan/hybrid-notebook/actions/runs/48306734005): success.

The following Git blob IDs identify the exact source and receipt files from that snapshot. No source or receipt changes are required for this closeout.

| File | Git blob SHA |
|---|---|
| `audit.mjs` | `7d49d76aa5f9e4da9f0c64366b7fa0f4465482ee` |
| `receipt.json` | `fe1d53dc7e7c810b868ac7bfd550a31181f9a977` |
| `nonuniform_audit.mjs` | `038d1070221eb7878f54a10b8e36ff8bf770fb6e` |
| `nonuniform_receipt.json` | `62a6b4b5b8b2c91da65b5e7f39e40237dfb016da` |
| `leakage_audit.mjs` | `15e8a42f8e0a573d0e6f5df68cac72f08cefb4fa` |
| `leakage_receipt.json` | `a95a834c165240985fecfd039de90abcde67f13b` |
| `finite_shot_audit.mjs` | `f29d808bbfa097bd66ffc964d96f75fc61fdedff` |
| `finite_shot_receipt.json` | `603e62a41c9112604441a6bd4a63cd90e8ecf000` |
| `identifiability_audit.mjs` | `0a9b3b4c4487f5d5cb26e34a0eab14813c640ff2` |
| `identifiability_receipt.json` | `7e6ec2b644ee3a356b8acc2b24a3cc687621252c` |

## Boundaries and disposition

The diagnostic concerns stipulated measurements on generic finite states, exact expectations or ideal independent synthetic shots. It does not establish a physical measurement protocol, hardware cost, network implementation, cryptographic-scale quantum width reduction, or a runtime advantage. The earlier A.4 literature check failure arose from interval notation being parsed as a citation and was repaired in A.5 without weakening the checker. The hardware evidence and all registered decisions are unchanged. Further experiments are outside this closeout; review the manuscript, claims and existing evidence before deciding whether to start a separately scoped project.

Additional billed QPU seconds: 0.
