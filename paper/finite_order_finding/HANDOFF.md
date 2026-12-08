# Hybrid Notebook: closed evidence and publication review

The campaign closed at nine jobs, 74,752 shots, 39 billed QPU seconds; last reported account balance 59 seconds. All five workflows passed on the frozen evidence head `62558ac67a74a1cf2cc6e9bac2a9f0d06bc0b220`. The confirmation job was separately authorized with a waived reserve and timing override. No new experiment, account action or additional QPU use is authorized by this handoff.

Read MANUSCRIPT.md, CLAIMS.md, TABLES.md, sources.json and RELEASE_REVIEW.md. Run from repository root:

```sh
node paper/finite_order_finding/audit.mjs
node paper/finite_order_finding/check_literature.mjs
```

The evidence audit checks 32 pinned blobs, raw counts, registered intervals, decisions and complete campaign accounting; the original Python replay checks the confirmation bootstrap. The publication review consolidates the later negative results into the abstract, methods, results and table. The underlying experiments and decisions remain frozen.

Review author metadata, funding, conflicts, contributions, AI assistance, bibliography/full text, publication rights and data disclosures before submission. Keep the user-approved architecture title and finite evidence scope. See RELEASE_REVIEW.md for the reviewer packet and outstanding gates. No journal or preprint submission has been made.


## Layout

Verify the two vector figures with `node paper/finite_order_finding/review_figures.mjs --check` from the repository root. Build the review PDF with `bash paper/finite_order_finding/render_review.sh /tmp/hybrid-review` using Pandoc and WeasyPrint. The hosted paper workflow archives the review source and evidence, citation and figure replay logs. Author metadata remains pending.

Referee revision: read REFEREE_RESPONSE.md, COMPARATOR.md and review-comparator.json. The stronger CPU comparator and the additional raw-count diagnostics are included; no new QPU jobs. The revised title is proposed for author approval. The original v0.4 PDF build receipt remains historical; render v0.5 separately.
