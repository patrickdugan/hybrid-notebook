# HN-NEON-01: public challenge certificate audit and mathematical continuation

## Goal

Take ownership of Hybrid Notebook's formal mathematics and independently
audit the public ECDSA.fail Lean baseline and its resource-model claims.
Use this handoff to consolidate and reproduce existing evidence, resolve
remaining proof obligations, and identify exactly what the protected
certificate establishes. Work on abstract mathematical verification and
defensive assessment. Keep any benchmark work to the existing public
baseline and its published evaluator, without cryptanalytic circuit
optimization, real key material, key recovery, or efforts to bypass
agent safeguards. Do not submit a challenge entry.

The accompanying source_ledger.json is the machine-readable index of
pinned sources, declaration counts, and CI runs. Work with immutable
commit pins, and keep the independent research branches intact. A
successful proof target may be a definition as well as a theorem.
Do not count recompiled dependencies again.

## G0. Environment and evidence

Read AGENTS.md wherever present. Confirm authorized repository access,
Lean 4.28.0 and Mathlib fadcf92bfcfe7575bbdf04c6f83ab3ada53e3d42.
Use a clean local workspace; use CPU first. For each study you replay,
record the exact commit, source blob identities, commands, exit status
and axiom reports. Verify only the standard allowlist:
propext, Classical.choice, Quot.sound. Record lint failures and admissions
as failures rather than accepting partial compiler output.

Start from the constructive certificate branch referenced in the ledger.
Confirm its strict gate before counting its new declarations. Execute
the exact JS regression and compare its receipt byte-for-byte; the
Lean gate also checks the executable fixture. Reproduce the prior
verified finite-horizon proof. Report actual replay results rather than
assuming CI conclusions from a stale manifest.

## G1. Public baseline audit

Use the dated source snapshot and immutable protected contract from the
pinned HN-ASTRA-01 preparation packet:

https://github.com/patrickdugan/hybrid-notebook/blob/626a716ea3e32c1926d874eddc741a3e95f3df7b/research/ecdsafail_astra/source_pins.json

Read the audit of that baseline:

https://github.com/patrickdugan/hybrid-notebook/blob/b4136515bb9143ce29771a7a14fddf9a5509f430/research/ecdsafail_astra/hn_astra_01_audit/REPORT.md

The original local environment lacked Lean/Lake, failed GitHub DNS
resolution, and lacked the evaluator-managed external checkout and
deployment adapter. These facts are historical; measure the current
environment independently. If the official published runner is
available with all required dependencies and trusted isolation, perform
one independent read-only replay of the already published baseline.
Preserve the organizer's checker, trusted source tree, axioms, and
evaluator boundary. Do not create an alternative judge, edit entrant
code, or reinterpret a source-only check as an accepted evaluator result.
If a dependency or permission is missing, report the exact blocker.
No official entrant replay or score improvement is established by the
existing research packet.

Record the protected certificate fields and their quantifiers. Report
its published static support and operation-count metrics separately from
actual live width, coherence, memory-time, or hardware timing. Inspect
the source identities against the frozen ledger. Treat the upstream
pin as a dated comparison, not a claim about the live leaderboard.

## G2. Reconcile verified mathematical models

Read the corresponding pinned reports and receipts in source_ledger.json.
Create a theorem-to-assumption matrix with independent evidence for each
row:

- Coherent signed-record lifting: faithful encoding and ideal linear
  semantics, all records, relative phases, and workspace cleanup.
- Rank-one Choi and ensemble stability: explicit normalization and
  nonzero anchors, distinction between averaged channel and strict record
  amplitudes. Preserve the phase counterexamples.
- Memory and stopping-time bounds: every counted cut must include the
  complete quantum state; duration and no-bypass premises are essential.
  Static support and elapsed area are separate metrics.
- Weighted transcript and serial-cut bounds: supplied orthonormal
  spectral data, nonnegative normalized weights, all-vector encoder and
  decoder identities, and the full retained public prefix. These are
  necessary bounds. The top-set certificate supplies the spectral mass.
- Tensor and signed witness audits: actual witness multiplicity and
  coupling, rather than cancellation or marginal equality alone.
- Finite certificate theory: explicitly Boolean tests, a finite class,
  and separately proved coverage for the constructive result.

For every attempted mathematical transfer record the source theorem,
the actual hypotheses, the matched interface and missing implications.
Keep generic counterexamples and negative results. Do not assume that
a theorem about a different resource model changes the benchmark's
protected bounds.

## G3. One bounded standalone mathematical extension

If G0 succeeds, formalize a sufficient coverage condition for generic
periodic Boolean predicates:

    for c in S, 0 < period(c) <= B
    and for all n, P(c,n) = P(c,n mod period(c)).

Prove that every failing test has a failing witness below B using the
remainder inequality. Compose it with bounded_complete,
horizon_exact, and sparse_complete from BoundedCertificates.
Use small synthetic predicates, including period one, empty classes,
zero bounds, and an uncovered delayed-failure control. Distinguish a
proved period premise from empirical periodicity. The mathematical
goal is completeness for a restricted, independently justified class
of predicates; no general decision procedure for arbitrary programs
or application-specific search strategy follows.

Use the prior successful toolchain, strict lint and axiom gate. An
optional separate model may help with a standalone lemma within its
permitted scope; its output must pass independent checking. Do not
delegate a restricted task to another agent.

## Exit and handoff

Make one reproducible report with independently checked source pins,
actual test statuses, the theorem-to-assumption matrix, and one precise
remaining obligation. Publish shareable artifacts on a dedicated
research branch and verify the remote commit and receipt hashes.
Keep secrets and protected evaluation data out of Git. Do not merge
the existing draft PRs without review.

Report separate statuses:

- BASELINE_REPLAY_PASS / PARTIAL / BLOCKED
- MATH_REPLAY_PASS / PARTIAL / FAIL
- COVERAGE_EXTENSION_VERIFIED / PARTIAL / FAIL
- OFFICIAL_SUBMISSION_NONE

A baseline replay, generic theorem, or negative result is a valid
deliverable. No hardware launch is necessary. Return commit-pinned
GitHub links, strict CI results, exact regression receipt, resource
scope and any blockers.
