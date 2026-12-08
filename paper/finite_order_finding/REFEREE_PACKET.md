# Referee packet: manuscript v0.6 (internal editorial review)

Evidence baseline: [87d321e5](https://github.com/patrickdugan/hybrid-notebook/tree/87d321e5cc564e095a1fe9ae6919ce8e2933a021); [draft PR #48](https://github.com/patrickdugan/hybrid-notebook/pull/48). Seven exact-head PR workflows completed successfully, including the [paper evidence audit](https://github.com/patrickdugan/hybrid-notebook/actions/runs/48040331305) and [controller replay](https://github.com/patrickdugan/hybrid-notebook/actions/runs/48040331978). No independent external reviewer has signed off. No new experiment was commissioned.

## Scientific disposition

| Claim | Disposition | Referee question |
|---|---|---|
| Finite ideal quantum-width reduction | Supported: 7 to 4 active sites, 42.86% reduction, same ideal 16-bin output distribution to numerical precision | Is the claimed task-equivalence restricted to the declared output, and is the known semiclassical technique credited? |
| Five-site hardware execution | 28.57% width saving, descriptive TV improvement; registered recovery gate failed | Are width, output quality, and extra dynamic-circuit costs reported separately? |
| Finite structured exact synthesis | Supported: 14.31 pp recovery gain, simultaneous interval [9.47,19.14] pp | Are the comparator, ideal acceptance event, route and window differences explicit? |
| Register recycling | Gate failed: 5-site lower recovery bound 24.61%, contrast lower endpoint -9.74 pp | Is the conjunction of width, recovery, noninferiority and feedback conditions reproduced? |
| Matched spectator exposure | Both transverse intervals exclude zero; norm-loss and extra dynamic loss intervals include zero | Are comparable-ensemble and independent-shot assumptions visible, and are physical mechanisms left open? |
| Signed Clifford authorization | Scoped finite correctness; dropping Z negative control distinguishes the sign | Does the presentation separate all-generator equality, concrete Lean checks and whole-circuit/hardware claims? |
| Specialized CPU reuse | Descriptive repeated-root and overlapping-cone gains under retained typed-byte caps | Are workload construction, eligible comparators, transient allocations and timing conditions clear? |
| Frozen online resource controller | Gate failed; 69.156 vs 52.839 ms; all six strata lose | Is the comparator retrospective, with costs and limitations visible? |

The proposed architecture prioritizes reducing quantum width at a fixed output contract. The demonstrated reduction comes from standard semiclassical register recycling; the classical record contract and exact evaluator studies are supporting components whose independent contribution to quantum-width reduction has not been measured. General priority or performance superiority over hybrid tensor-network runtimes needs a matched comparison, outside the completed campaign.

## Technical points for review

1. In the standard unitary argument, if U-dagger P U equals V-dagger P V for every single-wire signed X and Z generator P, V U-dagger commutes with all of them. Commutation with Z makes the operator diagonal in the computational basis, and commutation with X makes diagonal entries equal. Thus the operator is scalar; unitarity gives unit-modulus scalar. Review which parts of this general argument the Lean development establishes and which are conventional mathematics surrounding finite checked witnesses. Concrete matrix and embedding checks must retain their finite scope.
2. At a matched exposure, the determinant of two effective equatorial response vectors establishes noncollinearity when its interval excludes zero. Separate X/Y ensembles, drift and conditional shot independence limit that interpretation. A single endpoint permits multiple passive time laws; the illustrative extrapolations are mathematical examples, not inferred device parameters.
3. The published CPU timing comparator is the strongest feasible fixed policy per width/cap stratum, selected retrospectively. It includes a split policy and a prepared-state arm with fresh fallback. The 152-byte controller feature history reduces its usable cache budget. The logical work proxy is distinct from elapsed time. RSS is measured separately and is not a matched total-process-memory cap.
4. Inspect the TG05 prospective shot amendment and authorized timing overrides; retain the original registered family sizes and within-study coverage language. There is no across-campaign simultaneous coverage or across-device replication.
5. The original controller artifact ZIP digest is provider metadata. Structured receipts were recovered from the job log and committed; independently checking original ZIP bytes and comparing members remains open.
6. Bibliography review is still required: 35 entries are structurally audited. Check complete author lists, source texts, DOI/arXiv metadata, and novelty relative to qTPU, contraction-planning research and dynamic-circuit calibration. The companion Hadamard conjectural and asymptotic work is outside the proof of the finite empirical claims.

## Build and release

From a clean, committed checkout:

    node paper/finite_order_finding/audit.mjs
    node paper/finite_order_finding/check_literature.mjs
    python3 paper/finite_order_finding/build_publication.py --out /tmp/hybrid-publication

Dependencies: Python 3, Git, Pandoc, pdfLaTeX, Latin Modern, recommended LaTeX packages and longtable/booktabs. The builder preserves manual reference numbers and audited table cells, converts relative links to exact-HEAD GitHub links, emits standalone manuscript.tex and compiles a review-only manuscript.pdf. It fails on missing glyphs or horizontal overflow above 2 pt. The original local layout smoke used a synthetic front matter and all four hardware evidence tables, Pandoc 3.1.11.1 and TeX Live 2025/dev; it compiled with zero overfull hboxes. The full render and page-by-page human layout review are separate checks.

Before external release: confirm title, complete author list, affiliations, contributions, funding, conflict-of-interest, AI-assistance statement and permissions for raw device/provider data; review the full references; inspect all final rendered pages and links; obtain independent scientific review. No author or funding details have been inferred, no publication venue is selected, and no further QPU time is authorized. The existing working title is retained; a possible more focused title for human consideration is "The Hybrid Notebook: Quantum-Space Efficiency in Finite Order-Finding Experiments."

The v0.5 controller section adds the frozen ordered policy and a fifth evidence table. The paper audit reconstructs that table from raw timing samples; full PDF build and visual review must cover the new table.
