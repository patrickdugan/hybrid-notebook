# Referee response and disposition (v0.5)

The v0.4 review recomputed the core outcomes correctly. Historical datasets, protocols, decisions and billing are unchanged. The revised title is proposed for author approval: **The Hybrid Notebook: Finite Order-Finding and Resource-Aware Quantum Experiments on IBM Fez**. The previous architecture-level title is preserved in Git history. The paper describes a proposed research architecture and explicitly distinguishes component tests from an integrated systems benchmark.

| Review item | Disposition |
|---|---|
| Tensor-geometry lineage and retention | Explained the conceptual interface-cost motivation; exact wire recognition is independent of tensor prices. Added the existing IX-66 matched fresh/retained and disjoint controls as a separate companion citation. No new integrated benchmark. |
| Weak comparator | Full table has eight work encodings, 16 controlled columns. Added matched generic basis-permutation and stock Qiskit wire-permutation CPU arms. Stock has 140 CZ and depth 387 versus 143 and 348. Acknowledge mixed result and lack of hardware comparison. |
| Shot accounting, duplicate CZ, family sizes, job-level gains | Explicit per-job roster, family sizes 3/7/2/2/8, both 157-CZ rows verified, gains +11.52/+17.09 pp. |
| Power and tied ranks | Disclose selection bias, foreground 32.03% power at 2% mixture, document shared rank 14 (17 zero-gain templates) and unique-winner requirement. |
| Uniform reference and period eight | Both TVs to uniform and fresh bit marginals reported. Acceptance-rate compatibility with uniform does not establish full-distribution equality. Multiples-of-four conditional mass 24.56%, bit model 24.45%; period-eight gain 0.02807 under the bit model. Causal attribution remains unresolved. |
| dt and time units | Pinned live receipt has backend, configuration, target dt all 4 ns; IBM SchedulerTiming documentation defines the tick unit. |
| Literature | Added Smolin et al., Beauregard, Vandersypen et al., Martín-López et al., Amico et al., Skosana–Tame, Strategy IX and IBM timing API. Amico is direct prior art for template-based period inference. Hashim's Appendix E directly supports its spectator-dephasing citation. Corrected formal polynomial arithmetic model and Valiant terminology. All six institutional OpenAI author/citation keys and pinned README hashes confirmed. Renumbered by first use. Metadata/abstract review is not full-text/proof verification; several direct source opens failed, so complete literature review remains pending. |
| Voice and formatting | Converted imperative methods to descriptive methods; captioned earlier controls and four-site arm. Replaced trailing pinned evidence links with punctuation. PDF extraction hyphen losses require render-level review; source retains the intended hyphens. |
| Disclosures | Author-approved metadata, funding, contributions, AI assistance, rights and conflicts are required. The reviewer flagged TradeLayer; any relevant role, financial interest or support must be explicitly confirmed/disclosed by the author. No invented declaration. |

New evidence: [CPU comparator workflow](https://github.com/patrickdugan/hybrid-notebook/actions/runs/48041780856). New references and source-scope verification are in literature.json/LITERATURE_MAP.md. No hardware experiment added, no changed primary thresholds, no external submission.
