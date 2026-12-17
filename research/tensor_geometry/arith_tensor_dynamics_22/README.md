# Local prime variance and certified Toeplitz repair

[Manuscript](paper.pdf) · [Summary](summary.md) · [Theorem dependencies](dependencies.md) · [Research ledger](ledger.md) · [Source audit](sources.md)

This is the local ATD-20 through ATD-22 research package. It extends the unmodified baseline `patrickdugan/hybrid-notebook` at `5ff0657f8816bf9cb0b2e6b9b147c253ccd06865`. No upload or submission is part of this work. The paper is an AI-assisted research draft, with authorship left for the human contributor. Independent model reviews are included. No independent proof of global subexponential repair is claimed.

## Replay

Use Python 3.10 or later with assertions enabled and Node.js 24 on the path. The numerical workflow needs only their standard libraries and runs locally. Preserve the relative layout of the phase directories and LF line endings. From the root of the source archive or repository run

```sh
python research/tensor_geometry/arith_tensor_dynamics_22/verify.py
```

This command uses a new temporary cache. It checks the manifest and budgets, regenerates the LaTeX table source in memory and compares it byte for byte, runs small adversarial controls, replays the inherited boundary certificate and seven ATD-19 calculations, then rebuilds the ATD-21 campaigns, ATD-20 factorization results and ATD-22 terminal enclosures. The inherited boundary replay starts with the pinned ATD-17 stencils and ATD-18 inputs. It does not regenerate the entire earlier research lineage. A fresh run compares the calculated payloads with SHA-256 identifiers and the smaller final records with their exact JSON values. Files in receipts/ are read-only inputs to the comparisons. Error bounds are integers divided by the recorded scale, except where a different denominator is explicit.

For an interrupted or repeated run use the same command with `--cache ./cache`. Start with an empty directory for an independent arithmetic run. Index files in an existing cache must be trusted. The verifier checks pinned digests, including the list of prime blocks. A completed ATD-21 campaign in the cache is reused. Both large factorizations and the inherited calculations are still executed. An incomplete or damaged cache can fail verification. Use a fresh directory when diagnosing a mismatch.

### Shorter checks

- `--quick` checks the manifest, stage links in the summaries, arithmetic budgets and all table values. It also runs dense Gram and FFT controls, a small two-precision sieve example, and corruption and resumption checks. It skips the expensive large runs.
- `--quick --cache ./cache` adds payload and prime-block checks, all T = 13 intersections with the inherited coefficients, regeneration of the five terminal bounds, and independent rational folded-tail and curvature checks. Unzip the optional ATD-checkpoints archive at the root to obtain this cache. It contains exactly the referenced payloads and prime-block pointers. Rebuild the archive with `python research/tensor_geometry/arith_tensor_dynamics_22/export-cache.py ./cache new-checkpoints.zip`.
- `--lean` adds a Lean 4.35.0 build and axiom comparison to any mode. This needs Git and elan with network access for initial setup. See [the formal library](formal/README.md) for the offline alternative using `--packages` and `--lean-bin` on the main verifier. No numerical run requires Lean.

For the paper run `python research/tensor_geometry/arith_tensor_dynamics_22/build.py` with pdfLaTeX and BibTeX. On MiKTeX add `--miktex` to disable installation. It checks the table macros, compiles in a temporary directory and replaces the local PDF. Use `--output new-paper.pdf` to retain the supplied copy. PDF metadata and font embedding may vary. The bibliography uses refs.bib and extra.bib.

## Workloads and evidence

The [reconstruction](../arith_tensor_dynamics_20/README.md) and [arithmetic engine](../arith_tensor_dynamics_21/README.md) have separate algorithm notes. For direct replication, the ATD-21 runs at 13, 14, 15 and 16 start at cutoffs 16,384, 32,768, 32,768 and 65,536. All use target 21 and mesh denominator 64. All end at cutoff 65,536. The strict tests synthesize their own denominator-128 grid. The tighter T = 12 results use the arithmetic period at 13.

Allow several GB of RAM and at least 1 GB of free working space for numerical replay. The optional Lean dependency tree needs additional storage. The four original ATD-21 wall times sum to about 58 minutes, with shared blocks and concurrent jobs. The verifier also incurs inherited recomputation, the two large Gram runs, and grid work. A complete replay can take well over an hour. Timings are observations from the recorded Windows machine. Their exact values are not expected to replay.

The reported phases were generated locally from enumeration and then checked together using verified ATD-21 checkpoints. The inherited calculations, both Gram reconstructions, strict matrices, terminal receipts and the offline Lean audit passed that combined replay. Further controls independently checked the final prime blocks, folding and terminal bounds. A second cold execution of the entire workflow in one invocation was not performed. The original timings cover the parameter choices reported in the manuscript. Added input guards restrict invalid calls without changing the reported arithmetic.

## Reading the checks

- [Analytical audit](analytic-audit.md) and [second proof review](theorem-review.md) examine the spectral and mesh arguments.
- [Complexity appendix](complexity.md) and [finite-filter review](filter-review.md) cover the alternative proof of polynomial evaluation and the support versus sample tradeoff.
- [Numerical audit](numerical-audit.md) and [folded-tail review](grid-review.md) give the error contracts and controls. Failure to prove a positive margin never establishes a negative eigenvalue.
- The 41 references are identified in the [source audit](sources.md). The external proof reports are contextual. The numerical results in the tables use no zeta zero list.
- The independent research frontier is the uniform local prime estimate described in [the ledger](ledger.md). No extrapolation from horizons through 16 establishes it.
