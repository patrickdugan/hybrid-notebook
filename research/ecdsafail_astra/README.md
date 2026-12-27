# HN-ASTRA-01: ECDSA.fail Lean research launch packet

Prepared 2026-12-14. Status: PREPARATION_ONLY. No Astra job, official
evaluation, submission, or cryptographic key-recovery experiment has
been launched. The source is a public formal arithmetic benchmark.

## Pinned starting point

Read source_pins.json. The promoted public entrant at
Layr-Labs/ecdsafail-lean commit 5289f893ab3417c5c2c13ac1fe4710528181b444
exports entry, bounds, and certificate through N1CertRung4. The
published leaderboard and the exported bounds agree:

| Metric | Uniform bound |
| --- | ---: |
| Distinct logical wires including I/O | 1,518 |
| Static CCX | 2,023,508 |
| X-basis measurements | 1,514,570 |
| Syntax slots | 72,000,000 |
| Q x T | 3,071,685,144 |

The upstream protected contract and key verifier blobs match the
previous audit. The public score is independently cross-checked
arithmetically, not independently replayed here. Refresh the public
leaderboard and promotion source before beginning a new score attempt.
Keep the original pin as a reproducibility anchor.

The fixed interface is 514 I/O wires and zero initial/final workspace;
every valid input, control, public addend, sign and measurement record
is covered. The protected score multiplies uniform upper bounds on
static distinct wires and CCX count. Q is not a live-qubit clock.
The protected contract requires exact correctness. The approximate
channel and stopped-time results belong to a separate research model.

## What to bring from Hybrid Notebook

The verified core is 90 declarations: 42 for the protected encoding,
ideal coherent bridge, prefix Gram and linear memory rank bound;
36 for the fidelity and integer-qubit lower bounds; 12 for stopped
affine/integral bounds. The fully verified receipts are pinned in
source_pins.json. The ECDSAFAIL-07 full gate failed at the inspected
checkpoint; its cyclic module emitted 27 clean axiom reports, but the
entire 55-target extension remains unaccepted.

Read the TGB-07 public allocation-state scheduling report, the exact
fixed-H carry obstruction, the signed arithmetic RAM tensor report,
and the finite-transcript study as transfer leads. These have different
interfaces, assumptions and proof status. Re-establish a matched
interface before claiming applicability. In particular a low operator
Schmidt rank for a special tensor is not a proof of an exact memory
reduction for this benchmark, and a lower bound on memory is not a
construction. Unverified external mathematical breakthrough claims
have no role as accepted axioms.

## Launch procedure

1. Read ASTRA_PROMPT.md and source_pins.json in a separate research
   workspace. Read AGENTS.md wherever present in both repositories.
2. Check out the public upstream pin in an isolated workspace, then
   run the local sanity check:
   
       node research/ecdsafail_astra/preflight.mjs --baseline /path/to/upstream

   Run this script from Hybrid Notebook. The runner is read-only.
   It checks ancestry, changed paths and selected frozen blob hashes.
   It ignores ignored build artifacts and does not replace the
   organizer's complete filesystem policy checker.
3. Use the official Lean track workflow and its immutable evaluator.
   Obtain the evaluator-managed external source checkout and
   deployment adapter through the documented route. The public
   runner docs explicitly leave deployment isolation to the organizer.
4. Work in an authorized candidate workspace or fork. Publish only
   reviewable research materials to the user's repository. Local
   evaluation may proceed after baseline verification; a public
   challenge submission requires separate user approval.

## Budget and deliverables

Default first-pass budget: one baseline qualification, a small
bounded theory/diagnostic campaign, and at most one end-to-end
candidate qualification if the proof and local checks support it.
Prefer an evidence-backed research result to an unsubstantiated
leaderboard claim. The prompt records more detailed gates and
a continuation format.

The local preparation receipt covers ten synthetic path/hash controls
and strict score arithmetic. It does not cover a real upstream Git
checkout, full entrant kernel replay, or hardware timing. Upstream
writes are unavailable to the current connector (read access only);
the preparation branch belongs to Hybrid Notebook.

Reproduce the pure preflight controls with:

    node research/ecdsafail_astra/preflight.mjs --self-test

See preflight_receipt.json for the recorded synthetic result.
