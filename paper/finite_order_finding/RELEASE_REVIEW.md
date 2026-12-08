# Publication release review — v0.5

Evidence head: [62558ac67a74a1cf2cc6e9bac2a9f0d06bc0b220](https://github.com/patrickdugan/hybrid-notebook/tree/62558ac67a74a1cf2cc6e9bac2a9f0d06bc0b220/paper/finite_order_finding). Prior CI at this head: five passed, including the [evidence audit](https://github.com/patrickdugan/hybrid-notebook/actions/runs/48035553118). Frozen hardware: nine jobs, 74,752 shots, 39 billed QPU seconds; 59 seconds last reported available. Release review consumes no QPU time.

## Scientific review

| Issue | Resolution and remaining boundary |
|---|---|
| Abstract and table ended at the original five studies | Include seven hardware study families, nine jobs and the later failures in main text and Table 1 |
| Dense-unitary baseline | Label as a generic compiler route on a special-form prime toy, not optimized arithmetic |
| Recovery improvement | State observed +14.31 pp, familywise interval [9.47,19.14] pp; avoid causal attribution to CZ count |
| Recycling | Preserve failed 5-site noninferiority and recovery gates |
| Spectator data | Transverse-response intervals resolve; aggregate magnitude loss unresolved; no microscopic mechanism |
| Ten-wire feasibility | Single-arm selected design, 210/1024, registered failure |
| Retrospective period search | Label post hoc; separate the fixed-target diagnostic from full-scan inference |
| Fresh confirmation | Preserve all 4096 selected shots in ordinary recovery; conditional nonzero statistic, full-scan fitted-null bootstrap, failed replication |
| Amendment and resources | Six equal-shot PUBs fixed before fresh data; disclose prior reserve revision, later waiver and timing overrides |
| Architecture | Avoid integrated acceleration, per-arm billed-time savings or general Shor superiority claims |

## Companion implementation context (separate experiments)

These are distinct CPU workloads and proof artifacts; the Shor experiment is not an integrated performance comparison. A defensible paper can cite these as companion implementations while limiting the central empirical claim to the hardware study.

* [Exact Ising debugger timing receipt](https://github.com/patrickdugan/hybrid-notebook/blob/451f4b6971d76f2572f5d5ea3ae72dfcfc6616b5/apps/quantum-debugger/example/benchmark-hosted.json) (blob `4d396cb97a673fbec4acd84a2f2e3923cbad3a9b`): seven repetitions, 46 terms, internal statevector 29.072 ms vs fresh demand 3.169 ms median (9.18x); host and workload specific.
* [Eight-spin materials workflow](https://github.com/patrickdugan/hybrid-notebook/actions/runs/47995952492): 2,900 exact expectations; median state 62.377 ms vs fresh 82.858 ms and orbit 99.312 ms, three repetitions. Reducing modeled work did not reduce wall time here. Independent numerical references agree within 2.67e-15.
* [Clifford verifier proof receipt](https://github.com/patrickdugan/hybrid-notebook/blob/41dd28912368fc2d051e600972528444ddaa3971/apps/clifford-verifier/ci/verification.json) (blob `21cf53be20c9ca5a74daaeda5f991a23949674c5`): seven positive, three counterexample and two unsupported fixtures. Three toy Clifford fragments certified. Explicit matrix certificates are bounded, and no end-to-end order-finding equivalence is established.

The companion numerical receipts were checked against their pinned Git blobs or hosted job log during review. They are outside the hardware accounting and the manuscript's principal evidence audit.

## Author-controlled release gates

- [ ] Confirm author names/order, affiliations, ORCID, correspondence and contributor roles.
- [ ] Confirm funding, conflict-of-interest, acknowledgments and accurate AI-assistance disclosure, including any relevant TradeLayer relationship identified by the reviewer.
- [ ] Review the full text and exact metadata of all 43 references, especially recent preprints and priority/novelty relative to qTPU, compiler and dynamic-circuit studies. Existing citation audit verifies internal consistency, not correctness of all external claims.
- [ ] Confirm license and publication rights for source, figures, provider execution receipts and raw counts; review for account identifiers and protected material. Publish an approved archive rather than uploading the whole working repository.
- [ ] Review final figure captions, formatting and venue policies, approve abstract and title.
- [ ] Select venue and approve the exact submission files. No submission performed in this review.

See REFEREE_RESPONSE.md for the revised comparator, diagnostics, references and title decision. The source and figures are prepared for author/referee review. Do not describe an author-pending draft as an accepted paper. Preserve the complete negative record and current allocation.

